// Cafe personality tags + rating stats. Rules from PROJECT.md section 8.
import type { Review } from './types';

export const MIN_REVIEWS_FOR_TAGS = 5;

export type CafeStats = {
  count: number;
  avg: number; // raw average overall rating, 0 if no reviews
  share: (pred: (r: Review) => boolean) => number; // fraction of reviews matching
  avgOf: (key: string) => number | null; // average of a numeric category answer
};

export function statsFor(reviews: Review[]): CafeStats {
  const count = reviews.length;
  const avg = count ? reviews.reduce((s, r) => s + r.overall, 0) / count : 0;
  return {
    count,
    avg,
    share: (pred) => (count ? reviews.filter(pred).length / count : 0),
    avgOf: (key) => {
      const vals = reviews
        .map((r) => r.category_answers?.[key])
        .filter((v): v is number => typeof v === 'number');
      return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    },
  };
}

/** Bayesian average (PROJECT.md section 6): stops 1×5★ beating 200×4.6★. */
export function bayesianRating(count: number, avg: number, globalAvg: number, m = 10): number {
  if (count === 0) return globalAvg;
  return (count / (count + m)) * avg + (m / (count + m)) * globalAvg;
}

export type Tag = { key: string; label: string };

/** Full reviews only — quick ratings don't answer the detail questions. */
export const detailed = (reviews: Review[]) => reviews.filter((r) => r.kind !== 'quick');

export function personalityTags(allReviews: Review[]): Tag[] {
  const reviews = detailed(allReviews);
  if (reviews.length < MIN_REVIEWS_FOR_TAGS) return [];
  const s = statsFor(reviews);
  const good = (g: string) => s.share((r) => r.good_for?.includes(g as never));
  const tags: Tag[] = [];
  const add = (cond: boolean, key: string, label: string) => cond && tags.push({ key, label });

  add(good('working') >= 0.6 || s.share((r) => r.category_answers?.wifi_speed === 'Fast') >= 0.6, 'laptop', '💻 Laptop-friendly');
  add(good('dates') >= 0.6, 'date', '❤️ Date spot');
  add(good('groups') >= 0.6, 'groups', '🎲 Great for groups');
  add(s.share((r) => r.crowd === 'quiet') >= 0.6, 'quiet', '🔇 Quiet');
  add(s.share((r) => r.crowd === 'packed') >= 0.6, 'lively', '🎉 Lively');
  add(s.share((r) => r.worth === 'yes') >= 0.7, 'value', '💸 Value for money');
  add(statsFor(allReviews).share((r) => r.visit_again) >= 0.85, 'regulars', '🔁 Regulars love it');
  add(good('reading') >= 0.6, 'reading', '📖 Reading nook');
  add(good('meeting_people') >= 0.6, 'meet', '🤝 Meet new people');
  const photoAnswers = reviews.filter((r) => r.photos_match !== null);
  add(
    photoAnswers.length >= MIN_REVIEWS_FOR_TAGS &&
      photoAnswers.filter((r) => r.photos_match).length / photoAnswers.length >= 0.8,
    'photos',
    '📸 Photos match reality',
  );
  add((s.avgOf('coffee_quality') ?? 0) >= 4.3, 'coffee', '☕ Great coffee');
  add(
    (s.avgOf('pc_quality') ?? 0) >= 4.3 && s.share((r) => r.category_answers?.ping === 'Great') >= 0.6,
    'pro_gaming',
    '🎮 Pro gaming setup',
  );
  return tags;
}

/** Hidden gem (PROJECT.md section 6): 3–15 reviews, avg ≥ 4.5, ≥ 80% would visit again. */
export function isHiddenGem(reviews: Review[]): boolean {
  const s = statsFor(reviews);
  return s.count >= 3 && s.count <= 15 && s.avg >= 4.5 && s.share((r) => r.visit_again) >= 0.8;
}
