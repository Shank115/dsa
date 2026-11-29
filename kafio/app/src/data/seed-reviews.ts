// First-hand reviews from the Kafio team's own cafe visits, bundled with the app so the beta isn't empty.
// When Supabase is connected, insert these into the `reviews` table (photos → `review-photos` bucket)
// and delete them from here (PROJECT.md → "Seed content").
import type { Review } from '@/lib/types';

export const SEED_USER_ID = 'kafio-team';

export const SEED_REVIEWS: Review[] = [
  {
    id: 'seed-now-boarding-1',
    cafe_id: 'node-10244979164', // Now Boarding Cafe, Jayanagar
    user_id: SEED_USER_ID,
    display_name: 'Kafio team',
    created_at: '2026-11-28T20:00:00+05:30',
    kind: 'full',
    overall: 5,
    ambience: null,
    staff: null,
    worth: 'yes',
    crowd: 'moderate',
    visit_again: true,
    went_with: 'friends',
    good_for: [],
    photos_match: null,
    category_answers: { explained: 'Yes', num_games: 'Huge' },
    text:
      '₹100 per person per hour (food and drinks extra, plus GST). Good food and price-friendly. ' +
      'Huge game collection: strategy games, a whole shelf of Indian board games, party and card games. ' +
      'Staff explained the rules for us.',
    photos: [
      require('@/assets/cafes/now-boarding-1.jpg'),
      require('@/assets/cafes/now-boarding-2.jpg'),
      require('@/assets/cafes/now-boarding-3.jpg'),
    ],
  },
];

export const isSeedReview = (r: Review) => r.user_id === SEED_USER_ID;
