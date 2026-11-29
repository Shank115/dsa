// Recommendation score v1 (PROJECT.md section 6):
//   Score = 0.30·R + 0.25·P + 0.20·C + 0.15·D + 0.10·A   (each component 0–1)
import type { Mood } from './catalog';
import { distanceKm } from './geo';
import { bayesianRating, statsFor } from './tags';
import type { Cafe, LatLon, Prefs, Review } from './types';

export const WEIGHTS = { R: 0.3, P: 0.25, C: 0.2, D: 0.15, A: 0.1 };

export type ScoreContext = {
  prefs: Prefs;
  mood: Mood | null;
  origin: LatLon;
  radiusKm: number;
  reviewsByCafe: Map<string, Review[]>;
  globalAvg: number;
};

export type Scored = { cafe: Cafe; score: number; distance: number; parts: Record<keyof typeof WEIGHTS, number> };

function categoryScore(cafe: Cafe, ctx: ScoreContext): number {
  const wanted = ctx.mood?.categories.length ? ctx.mood.categories : ctx.prefs.categories;
  if (!wanted.length) return 0.5;
  if (cafe.categories.some((c) => wanted.includes(c))) return 1;
  // regular cafes are a partial match for most experiences
  return cafe.categories.includes('coffee_shop') ? 0.3 : 0.1;
}

function preferenceScore(cafe: Cafe, reviews: Review[], ctx: ScoreContext): number {
  const goodFor = new Set<string>(ctx.mood?.goodFor ?? []);
  // map user's usual company to "good for" answers
  for (const p of ctx.prefs.purposes) {
    if (p === 'friends') goodFor.add('groups');
    if (p === 'date') goodFor.add('dates');
    if (p === 'work') goodFor.add('working');
  }
  // an explicit vibe filter on Discover wins over the mood's default vibe
  const chosen = ctx.prefs.vibe === 'lively' ? 'packed' : ctx.prefs.vibe === 'any' ? undefined : ctx.prefs.vibe;
  const vibe = chosen ?? ctx.mood?.vibe;
  const needsWifi = ctx.mood?.needsWifi ?? false;

  const signals: number[] = [];
  const full = reviews.filter((r) => r.kind !== 'quick');
  if (full.length) {
    const s = statsFor(full);
    if (goodFor.size) signals.push(s.share((r) => r.good_for?.some((g) => goodFor.has(g))));
    if (vibe) signals.push(s.share((r) => r.crowd === vibe));
  }
  if (needsWifi) signals.push(cafe.wifi ? 1 : 0.3);
  if (!signals.length) return 0.5; // no evidence either way
  return signals.reduce((a, b) => a + b, 0) / signals.length;
}

export function scoreCafe(cafe: Cafe, ctx: ScoreContext): Scored {
  const reviews = ctx.reviewsByCafe.get(cafe.id) ?? [];
  const s = statsFor(reviews);
  const distance = distanceKm(ctx.origin, cafe);
  const parts = {
    R: bayesianRating(s.count, s.avg, ctx.globalAvg) / 5,
    P: preferenceScore(cafe, reviews, ctx),
    C: categoryScore(cafe, ctx),
    D: Math.max(0, 1 - distance / ctx.radiusKm),
    A: 0.5, // no price data yet — neutral until cafes/users add prices
  };
  const score = (Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).reduce((t, k) => t + WEIGHTS[k] * parts[k], 0);
  return { cafe, score, distance, parts };
}

export function rankCafes(
  cafes: Cafe[],
  ctx: ScoreContext,
  opts: { category?: string | null; onlyReviewed?: boolean } = {},
): Scored[] {
  return cafes
    .filter((c) => !opts.category || c.categories.includes(opts.category))
    .map((c) => scoreCafe(c, ctx))
    .filter((s) => s.distance <= ctx.radiusKm)
    .filter((s) => !opts.onlyReviewed || (ctx.reviewsByCafe.get(s.cafe.id)?.length ?? 0) > 0)
    .sort((a, b) => b.score - a.score);
}

/** "Surprise me": random pick weighted towards the top 15 results. */
export function surprise(ranked: Scored[]): Scored | null {
  const pool = ranked.slice(0, 15);
  if (!pool.length) return null;
  const total = pool.reduce((t, s) => t + s.score, 0);
  let r = Math.random() * total;
  for (const s of pool) {
    r -= s.score;
    if (r <= 0) return s;
  }
  return pool[0];
}
