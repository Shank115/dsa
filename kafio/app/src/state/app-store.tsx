import * as Location from 'expo-location';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import cafesData from '@/data/cafes.json';
import { SEED_REVIEWS } from '@/data/seed-reviews';
import { accountFromSession, type Account } from '@/lib/auth';
import * as backend from '@/lib/backend';
import { DEFAULT_LOCATION, isInBangalore } from '@/lib/geo';
import { loadJSON, saveJSON } from '@/lib/storage';
import { supabase } from '@/lib/supabase';
import type { Cafe, NewReview, Prefs, Review, SavedStatus, UserLocation } from '@/lib/types';

export const CAFES = cafesData as Cafe[];
export const CAFES_BY_ID = new Map(CAFES.map((c) => [c.id, c]));

const KEYS = {
  prefs: 'kafio.prefs',
  saved: 'kafio.saved',
  blocked: 'kafio.blocked',
  location: 'kafio.location',
};

const DEFAULT_PREFS: Prefs = { name: '', purposes: [], categories: [], vibe: 'any', budget: 'any', onboarded: false };

/** Average used for cafes with few/no reviews (Bayesian prior). */
const PRIOR_AVG = 3.8;

type LocationStatus = 'idle' | 'locating' | 'denied' | 'outside' | 'ok';

type Store = {
  ready: boolean;
  userId: string | null;
  /** signed-in Google/Apple account; null = guest */
  account: Account | null;
  /** true when posting needs sign-in first (server connected and user is a guest) */
  needsAccount: boolean;
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
  saved: Record<string, SavedStatus>;
  setSaved: (cafeId: string, status: SavedStatus | null) => void;
  location: UserLocation;
  locationStatus: LocationStatus;
  locate: () => Promise<LocationStatus>;
  setArea: (loc: UserLocation) => void;
  reviews: Review[];
  reviewsByCafe: Map<string, Review[]>;
  globalAvg: number;
  reviewsError: string | null;
  refreshReviews: () => Promise<void>;
  submitReview: (r: NewReview) => Promise<void>;
  deleteReview: (id: string) => Promise<void>;
  blocked: string[];
  blockUser: (userId: string) => void;
  deleteAccount: () => Promise<void>;
};

const Ctx = createContext<Store | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [ready, setReady] = useState(false);
  const [prefs, setPrefsState] = useState<Prefs>(() => ({ ...DEFAULT_PREFS, ...loadJSON(KEYS.prefs, {}) }));
  const [saved, setSavedState] = useState<Record<string, SavedStatus>>(() => loadJSON(KEYS.saved, {}));
  const [blocked, setBlocked] = useState<string[]>(() => loadJSON(KEYS.blocked, []));
  const [location, setLocation] = useState<UserLocation>(() => loadJSON(KEYS.location, DEFAULT_LOCATION));
  const [locationStatus, setLocationStatus] = useState<LocationStatus>('idle');
  const [allReviews, setAllReviews] = useState<Review[]>([]);
  const [reviewsError, setReviewsError] = useState<string | null>(null);

  const refreshReviews = useCallback(async () => {
    try {
      setAllReviews(await backend.fetchAllReviews());
      setReviewsError(null);
    } catch (e) {
      setReviewsError(e instanceof Error ? e.message : 'Could not load reviews');
    }
  }, []);

  // keep user id + account in sync with sign-in / sign-out / token refresh
  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) setUserId(session.user.id);
      setAccount(accountFromSession(session));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        setUserId(await backend.ensureSession());
      } catch (e) {
        setReviewsError(e instanceof Error ? e.message : 'Could not connect');
      }
      await refreshReviews();
      setReady(true);
    })();
  }, [refreshReviews]);

  const setPrefs = useCallback((p: Partial<Prefs>) => {
    setPrefsState((prev) => {
      const next = { ...prev, ...p };
      saveJSON(KEYS.prefs, next);
      return next;
    });
  }, []);

  const setSaved = useCallback((cafeId: string, status: SavedStatus | null) => {
    setSavedState((prev) => {
      const next = { ...prev };
      if (status) next[cafeId] = status;
      else delete next[cafeId];
      saveJSON(KEYS.saved, next);
      return next;
    });
  }, []);

  const setArea = useCallback((loc: UserLocation) => {
    setLocation(loc);
    saveJSON(KEYS.location, loc);
    setLocationStatus(loc.source === 'gps' ? 'ok' : 'idle');
  }, []);

  const locate = useCallback(async (): Promise<LocationStatus> => {
    setLocationStatus('locating');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationStatus('denied');
        return 'denied';
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const point = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      if (!isInBangalore(point)) {
        setLocationStatus('outside');
        return 'outside';
      }
      setArea({ ...point, label: 'Your location', source: 'gps' });
      return 'ok';
    } catch {
      setLocationStatus('denied');
      return 'denied';
    }
  }, [setArea]);

  const blockUser = useCallback(
    (blockedId: string) => {
      setBlocked((prev) => {
        const next = prev.includes(blockedId) ? prev : [...prev, blockedId];
        saveJSON(KEYS.blocked, next);
        return next;
      });
      if (userId) backend.blockUserRemote(userId, blockedId).catch(() => {});
    },
    [userId],
  );

  // bundled team reviews (until Supabase is connected) + everyone's reviews, minus blocked users
  const reviews = useMemo(
    () => [...allReviews, ...SEED_REVIEWS].filter((r) => !blocked.includes(r.user_id)),
    [allReviews, blocked],
  );

  const reviewsByCafe = useMemo(() => {
    const m = new Map<string, Review[]>();
    for (const r of reviews) {
      const list = m.get(r.cafe_id);
      if (list) list.push(r);
      else m.set(r.cafe_id, [r]);
    }
    return m;
  }, [reviews]);

  const globalAvg = useMemo(
    () => (reviews.length >= 20 ? reviews.reduce((s, r) => s + r.overall, 0) / reviews.length : PRIOR_AVG),
    [reviews],
  );

  const submitReview = useCallback(
    async (r: NewReview) => {
      if (!userId) throw new Error('Not connected yet — please try again in a moment.');
      const savedReview = await backend.submitReview(userId, r);
      setAllReviews((prev) => [savedReview, ...prev.filter((x) => x.id !== savedReview.id)]);
      setSaved(r.cafe_id, 'visited');
    },
    [userId, setSaved],
  );

  const deleteReview = useCallback(async (id: string) => {
    await backend.deleteReview(id);
    setAllReviews((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const deleteAccount = useCallback(async () => {
    await backend.deleteMyAccount(Object.values(KEYS));
    setPrefsState(DEFAULT_PREFS);
    setSavedState({});
    setBlocked([]);
    setLocation(DEFAULT_LOCATION);
    setUserId(await backend.ensureSession());
    await refreshReviews();
  }, [refreshReviews]);

  const value: Store = {
    ready,
    userId,
    account,
    needsAccount: !backend.isDemoMode && !account,
    prefs,
    setPrefs,
    saved,
    setSaved,
    location,
    locationStatus,
    locate,
    setArea,
    reviews,
    reviewsByCafe,
    globalAvg,
    reviewsError,
    refreshReviews,
    submitReview,
    deleteReview,
    blocked,
    blockUser,
    deleteAccount,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside AppStoreProvider');
  return s;
}
