// All server calls live here. If Supabase isn't configured (no .env), everything is stored
// on this device only ("demo mode") so the app still works for local testing.
import { loadJSON, removeKey, saveJSON } from './storage';
import { supabase } from './supabase';
import type { NewReview, Review } from './types';

export const isDemoMode = !supabase;

const LOCAL_REVIEWS = 'kafio.localReviews';
const LOCAL_USER = 'kafio.localUserId';

function randomId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/** Returns the current user id. Signs in anonymously on first launch (no signup needed to browse/review). */
export async function ensureSession(): Promise<string> {
  if (!supabase) {
    let id = loadJSON<string | null>(LOCAL_USER, null);
    if (!id) {
      id = 'local-' + randomId();
      saveJSON(LOCAL_USER, id);
    }
    return id;
  }
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user.id;
  const { data: anon, error } = await supabase.auth.signInAnonymously();
  if (error || !anon.user) throw error ?? new Error('Could not start session');
  return anon.user.id;
}

export async function fetchAllReviews(): Promise<Review[]> {
  if (!supabase) return loadJSON<Review[]>(LOCAL_REVIEWS, []);
  const { data, error } = await supabase
    .from('reviews')
    .select('*')
    .eq('hidden', false)
    .order('created_at', { ascending: false })
    .limit(5000);
  if (error) throw error;
  return (data ?? []) as Review[];
}

/** One review per user per cafe — submitting again updates it. */
export async function submitReview(userId: string, review: NewReview): Promise<Review> {
  if (!supabase) {
    const all = loadJSON<Review[]>(LOCAL_REVIEWS, []);
    const existing = all.find((r) => r.cafe_id === review.cafe_id && r.user_id === userId);
    const saved: Review = {
      ...review,
      id: existing?.id ?? randomId(),
      user_id: userId,
      created_at: new Date().toISOString(),
    };
    saveJSON(LOCAL_REVIEWS, [saved, ...all.filter((r) => r.id !== saved.id)]);
    return saved;
  }
  const { data, error } = await supabase
    .from('reviews')
    .upsert({ ...review, user_id: userId }, { onConflict: 'cafe_id,user_id' })
    .select()
    .single();
  if (error) throw error;
  return data as Review;
}

export type PickedPhoto = { uri: string; mimeType?: string | null; file?: Blob | null };

/**
 * Uploads review photos to Supabase Storage (bucket "review-photos", path <userId>/<cafeId>/<random>.jpg)
 * and returns their public URLs. Demo mode: returns the local URIs (visible on this device only).
 */
export async function uploadReviewPhotos(userId: string, cafeId: string, photos: PickedPhoto[]): Promise<string[]> {
  if (!supabase) return photos.map((p) => p.uri);
  const urls: string[] = [];
  for (const p of photos) {
    if (p.uri.startsWith('http')) {
      urls.push(p.uri); // already uploaded (editing a review)
      continue;
    }
    const contentType = p.mimeType || 'image/jpeg';
    const ext = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
    const path = `${userId}/${cafeId}/${randomId()}.${ext}`;
    const body = p.file ?? (await (await fetch(p.uri)).arrayBuffer());
    const { error } = await supabase.storage.from('review-photos').upload(path, body, { contentType, upsert: false });
    if (error) throw error;
    urls.push(supabase.storage.from('review-photos').getPublicUrl(path).data.publicUrl);
  }
  return urls;
}

export async function deleteReview(id: string) {
  if (!supabase) {
    saveJSON(LOCAL_REVIEWS, loadJSON<Review[]>(LOCAL_REVIEWS, []).filter((r) => r.id !== id));
    return;
  }
  const { error } = await supabase.from('reviews').delete().eq('id', id);
  if (error) throw error;
}

export async function reportReview(userId: string, reviewId: string, reason: string) {
  if (!supabase) return;
  const { error } = await supabase.from('reports').insert({ review_id: reviewId, reporter_id: userId, reason });
  if (error && error.code !== '23505') throw error; // 23505 = already reported by this user
}

export async function blockUserRemote(userId: string, blockedId: string) {
  if (!supabase) return;
  await supabase.from('blocks').upsert({ user_id: userId, blocked_id: blockedId });
}

export async function sendFeedback(userId: string, message: string) {
  if (!supabase) return;
  const { error } = await supabase.from('feedback').insert({ user_id: userId, message });
  if (error) throw error;
}

export type CafeSubmission = {
  name: string;
  area: string;
  categories: string[];
  lat: number | null;
  lon: number | null;
  maps_link: string;
  notes: string;
};

export async function submitCafe(userId: string, s: CafeSubmission) {
  if (!supabase) return;
  const { error } = await supabase.from('cafe_submissions').insert({ ...s, user_id: userId });
  if (error) throw error;
}

/** Deletes the user's account and all their reviews/reports/feedback (store requirement). */
export async function deleteMyAccount(keysToClear: string[]) {
  if (supabase) {
    const { error } = await supabase.rpc('delete_my_account');
    if (error) throw error;
    await supabase.auth.signOut();
  } else {
    removeKey(LOCAL_REVIEWS);
  }
  removeKey(LOCAL_USER);
  keysToClear.forEach(removeKey);
}
