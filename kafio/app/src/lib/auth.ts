// Sign in with Google / Apple (Supabase Auth).
// Browsing works without an account (anonymous session); writing reviews / photos needs a real account (D28).
// • Google: OAuth in an in-app browser (iOS, Android, web). Converts the anonymous user via linkIdentity so
//   nothing is lost; if that Google account already exists (e.g. new phone), signs into it instead.
// • Apple: native "Sign in with Apple" sheet on iPhone (expo-apple-authentication), OAuth on web.
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import type { Session } from '@supabase/supabase-js';

import { supabase } from './supabase';

WebBrowser.maybeCompleteAuthSession();

export type Account = { provider: 'google' | 'apple'; email: string; name: string };

export class AuthCancelled extends Error {}

/** null = guest (anonymous or no session). */
export function accountFromSession(session: Session | null): Account | null {
  const u = session?.user;
  if (!u || u.is_anonymous) return null;
  const provider = (u.app_metadata?.provider as Account['provider']) ?? 'google';
  const meta = u.user_metadata ?? {};
  return { provider, email: u.email ?? '', name: (meta.full_name || meta.name || '').toString() };
}

function requireSupabase() {
  if (!supabase) throw new Error('Sign-in turns on once the Kafio server is connected. You can continue as a guest for now.');
  return supabase;
}

const redirectTo = () => (Platform.OS === 'web' ? window.location.origin + '/' : Linking.createURL('auth-callback'));

/** Native: open the provider page in an in-app browser and exchange the returned code for a session. */
async function runOAuth(provider: 'google' | 'apple', link: boolean) {
  const sb = requireSupabase();
  const options = { redirectTo: redirectTo(), skipBrowserRedirect: Platform.OS !== 'web' };
  const { data, error } = link
    ? await sb.auth.linkIdentity({ provider, options })
    : await sb.auth.signInWithOAuth({ provider, options });
  if (error) throw error;
  if (Platform.OS === 'web') return; // browser navigates away and comes back with ?code=… (detectSessionInUrl)
  if (!data?.url) throw new Error('Could not start sign-in');
  const res = await WebBrowser.openAuthSessionAsync(data.url, options.redirectTo);
  if (res.type !== 'success') throw new AuthCancelled('Sign-in cancelled');
  const { queryParams } = Linking.parse(res.url);
  const errDesc = queryParams?.error_description;
  if (errDesc) throw new Error(String(errDesc));
  const code = queryParams?.code;
  if (!code) throw new Error('Sign-in did not complete');
  const { error: exErr } = await sb.auth.exchangeCodeForSession(String(code));
  if (exErr) throw exErr;
}

async function isAnonymous() {
  const sb = requireSupabase();
  const { data } = await sb.auth.getSession();
  return Boolean(data.session?.user?.is_anonymous);
}

export async function signInWithGoogle() {
  if (await isAnonymous()) {
    try {
      return await runOAuth('google', true);
    } catch (e) {
      if (e instanceof AuthCancelled) throw e;
      // Google account already belongs to a Kafio user → sign into that account instead
      if (String((e as { code?: string })?.code ?? (e as Error)?.message).includes('identity_already_exists')) {
        return runOAuth('google', false);
      }
      throw e;
    }
  }
  return runOAuth('google', false);
}

export const appleSignInSupported = Platform.OS === 'ios' || Platform.OS === 'web';

/** Returns the full name Apple shares on the very first sign-in (null afterwards). */
export async function signInWithApple(): Promise<string | null> {
  const sb = requireSupabase();
  if (Platform.OS === 'web') {
    await runOAuth('apple', await isAnonymous());
    return null;
  }
  const rawNonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  let credential: AppleAuthentication.AppleAuthenticationCredential;
  try {
    credential = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
      nonce: hashedNonce,
    });
  } catch (e) {
    if ((e as { code?: string })?.code === 'ERR_REQUEST_CANCELED') throw new AuthCancelled('Sign-in cancelled');
    throw e;
  }
  if (!credential.identityToken) throw new Error('Apple did not return a sign-in token');
  const { error } = await sb.auth.signInWithIdToken({ provider: 'apple', token: credential.identityToken, nonce: rawNonce });
  if (error) throw error;
  const n = credential.fullName;
  const fullName = [n?.givenName, n?.familyName].filter(Boolean).join(' ');
  if (fullName) await sb.auth.updateUser({ data: { full_name: fullName } });
  return fullName || null;
}

/** Signs out and starts a fresh guest session so browsing keeps working. */
export async function signOut() {
  const sb = requireSupabase();
  await sb.auth.signOut();
  await sb.auth.signInAnonymously();
}
