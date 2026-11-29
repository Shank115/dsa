import { useMemo } from 'react';

import type { Mood } from '@/lib/catalog';
import type { Vibe } from '@/lib/types';
import { rankCafes, type Scored } from '@/lib/recommend';
import { CAFES, useStore } from '@/state/app-store';

/** Experience moods search wider: board game / gaming / pet cafes are rare, so look up to this far. */
export const SPECIAL_RADIUS_KM = 25;
const BROAD_MOODS = new Set(['coffee', 'friends', 'date']);

export function useRanked(mood: Mood | null, category: string | null, radiusKm: number) {
  const { prefs, location, reviewsByCafe, globalAvg } = useStore();
  return useMemo(
    () => rankCafes(CAFES, { prefs, mood, origin: location, radiusKm, reviewsByCafe, globalAvg }, { category }),
    [prefs, mood, location, radiusKm, reviewsByCafe, globalAvg, category],
  );
}

/**
 * Discover list: for experience moods (board games, gaming, pets, books, art, work…) show the matching
 * cafes within the chosen distance first, then other good cafes nearby. Only if there is NO match within
 * the chosen distance, fall back to the nearest matches up to 25 km (`widened` = true, so the UI says so).
 */
export function useDiscover(mood: Mood | null, category: string | null, radiusKm: number, vibe: Vibe = 'any') {
  const { prefs: basePrefs, location, reviewsByCafe, globalAvg } = useStore();
  return useMemo(() => {
    // vibe is chosen per visit on Discover (it 'depends on the day'), so it overrides the saved preference
    const prefs = { ...basePrefs, vibe };
    const ctx = { prefs, mood, origin: location, radiusKm, reviewsByCafe, globalAvg };
    const nearby = rankCafes(CAFES, ctx, { category });
    const special = mood && mood.categories.length > 0 && !BROAD_MOODS.has(mood.key) && !category;
    if (!special) return { list: nearby, matched: 0, matchedRadius: radiusKm, widened: false };
    const isMatch = (s: Scored) => s.cafe.categories.some((c) => mood.categories.includes(c));
    let matchedList = nearby.filter(isMatch);
    let matchedRadius = radiusKm;
    let widened = false;
    if (!matchedList.length && radiusKm < SPECIAL_RADIUS_KM) {
      matchedRadius = SPECIAL_RADIUS_KM;
      matchedList = rankCafes(CAFES, { ...ctx, radiusKm: matchedRadius }, {}).filter(isMatch);
      widened = matchedList.length > 0;
    }
    matchedList.sort((a, b) => a.distance - b.distance);
    const ids = new Set(matchedList.map((s) => s.cafe.id));
    const list: Scored[] = [...matchedList, ...nearby.filter((s) => !ids.has(s.cafe.id))];
    return { list, matched: matchedList.length, matchedRadius, widened };
  }, [basePrefs, vibe, mood, location, radiusKm, reviewsByCafe, globalAvg, category]);
}
