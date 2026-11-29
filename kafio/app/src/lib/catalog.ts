// Static definitions: categories, moods, review questions. Mirrors PROJECT.md sections 3, 4 (F2) and 7.
import type { Ambience, Crowd, GoodFor, Staff, WentWith, Worth } from './types';

export const CATEGORIES: Record<string, { label: string; emoji: string }> = {
  coffee_shop: { label: 'Classic cafe', emoji: '☕' },
  chain: { label: 'Popular chain', emoji: '🏷️' },
  bakery_cafe: { label: 'Bakery & desserts', emoji: '🥐' },
  tea_cafe: { label: 'Tea / chai', emoji: '🍵' },
  gaming: { label: 'Gaming', emoji: '🎮' },
  board_game: { label: 'Board games', emoji: '🎲' },
  pet: { label: 'Pet cafe', emoji: '🐾' },
  book: { label: 'Books', emoji: '📚' },
  work: { label: 'Work-friendly', emoji: '💻' },
  art: { label: 'Art & pottery', emoji: '🎨' },
  music: { label: 'Music', emoji: '🎵' },
  themed: { label: 'Themed', emoji: '✨' },
  rooftop: { label: 'Rooftop / outdoor', emoji: '🌿' },
  unique: { label: 'Unique experience', emoji: '🌀' },
};

/** Categories users can pick in filters / onboarding. */
export const PICKABLE_CATEGORIES = Object.keys(CATEGORIES);

export type Mood = {
  key: string;
  label: string;
  emoji: string;
  categories: string[]; // cafe categories that match strongly
  goodFor: GoodFor[]; // review "good for" answers that match
  vibe?: Crowd;
  needsWifi?: boolean;
};

export const MOODS: Mood[] = [
  { key: 'board_games', label: 'Board games', emoji: '🎲', categories: ['board_game'], goodFor: ['groups', 'long_hangouts'] },
  { key: 'gaming', label: 'PC / console gaming', emoji: '🎮', categories: ['gaming'], goodFor: ['groups'] },
  { key: 'friends', label: 'Chill with friends', emoji: '🧑‍🤝‍🧑', categories: [], goodFor: ['groups', 'long_hangouts'] },
  { key: 'work', label: 'Work / study', emoji: '💻', categories: ['work'], goodFor: ['working'], vibe: 'quiet', needsWifi: true },
  { key: 'date', label: 'Date', emoji: '❤️', categories: [], goodFor: ['dates'] },
  { key: 'meet', label: 'Meet new people', emoji: '🤝', categories: ['board_game', 'music'], goodFor: ['meeting_people'], vibe: 'packed' },
  { key: 'coffee', label: 'Just good coffee', emoji: '☕', categories: ['coffee_shop', 'chain'], goodFor: ['quick_coffee'] },
  { key: 'read', label: 'Read quietly', emoji: '📚', categories: ['book'], goodFor: ['reading'], vibe: 'quiet' },
  { key: 'creative', label: 'Something creative', emoji: '🎨', categories: ['art'], goodFor: [] },
  { key: 'pets', label: 'Hang out with pets', emoji: '🐾', categories: ['pet'], goodFor: [] },
];

export const AMBIENCE: { value: Ambience; label: string }[] = [
  { value: 'poor', label: 'Poor' },
  { value: 'okay', label: 'Okay' },
  { value: 'good', label: 'Good' },
  { value: 'amazing', label: 'Amazing' },
];
export const STAFF: { value: Staff; label: string }[] = [
  { value: 'unfriendly', label: 'Unfriendly' },
  { value: 'okay', label: 'Okay' },
  { value: 'friendly', label: 'Friendly' },
];
export const WORTH: { value: Worth; label: string }[] = [
  { value: 'no', label: 'No' },
  { value: 'meh', label: 'Meh' },
  { value: 'yes', label: 'Yes' },
];
export const CROWD: { value: Crowd; label: string }[] = [
  { value: 'quiet', label: 'Quiet' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'packed', label: 'Packed' },
];
export const WENT_WITH: { value: WentWith; label: string }[] = [
  { value: 'solo', label: 'Solo' },
  { value: 'friends', label: 'Friends' },
  { value: 'date', label: 'Date' },
  { value: 'family', label: 'Family' },
  { value: 'work', label: 'Work' },
];
export const GOOD_FOR: { value: GoodFor; label: string }[] = [
  { value: 'working', label: 'Working' },
  { value: 'dates', label: 'Dates' },
  { value: 'groups', label: 'Groups' },
  { value: 'reading', label: 'Reading' },
  { value: 'meeting_people', label: 'Meeting people' },
  { value: 'quick_coffee', label: 'Quick coffee' },
  { value: 'long_hangouts', label: 'Long hangouts' },
];

/** Category-specific questions (PROJECT.md section 7). `options` empty → 1–5 rating. */
export type CategoryQuestion = { key: string; label: string; options: string[] };

export const CATEGORY_QUESTIONS: Record<string, CategoryQuestion[]> = {
  gaming: [
    { key: 'pc_quality', label: 'PC / console quality', options: [] },
    { key: 'ping', label: 'Internet / ping', options: ['Bad', 'Okay', 'Great'] },
    { key: 'peripherals', label: 'Peripherals quality', options: [] },
    { key: 'game_library', label: 'Game library', options: ['Small', 'Decent', 'Huge'] },
  ],
  board_game: [
    { key: 'num_games', label: 'Number of games', options: ['Few', 'Decent', 'Huge'] },
    { key: 'explained', label: 'Were games explained?', options: ['Yes', 'No', "Didn't need"] },
    { key: 'groups_ok', label: 'Good for groups?', options: ['Yes', 'No'] },
  ],
  work: [
    { key: 'wifi_speed', label: 'Wi-Fi speed', options: ['Slow', 'Okay', 'Fast'] },
    { key: 'charging', label: 'Charging points', options: ['Few', 'Enough', 'Plenty'] },
    { key: 'sit_long', label: 'OK to sit long?', options: ['Yes', 'No'] },
    { key: 'noise', label: 'Noise level', options: ['Quiet', 'Moderate', 'Loud'] },
  ],
  pet: [
    { key: 'animal_care', label: 'Animals well cared for?', options: ['Yes', 'No', 'Not sure'] },
    { key: 'hygiene', label: 'Hygiene', options: ['Poor', 'Okay', 'Good'] },
  ],
  book: [
    { key: 'collection', label: 'Book collection', options: ['Small', 'Decent', 'Huge'] },
    { key: 'quiet_read', label: 'Quiet enough to read?', options: ['Yes', 'No'] },
  ],
  art: [
    { key: 'instructor', label: 'Instructor quality', options: [] },
    { key: 'materials', label: 'Materials included?', options: ['Yes', 'No'] },
  ],
  music: [
    { key: 'performance', label: 'Performance quality', options: [] },
    { key: 'sound', label: 'Sound level', options: ['Too loud', 'Good', 'Too soft'] },
  ],
  coffee_shop: [
    { key: 'coffee_quality', label: 'Coffee quality', options: [] },
    { key: 'food_quality', label: 'Food quality', options: [] },
  ],
};

/** Which question sets apply to a cafe. Chains/tea/bakery cafes get the coffee-shop questions. */
export function questionSetsFor(categories: string[]): string[] {
  const sets = categories.filter((c) => CATEGORY_QUESTIONS[c]);
  if (!sets.includes('coffee_shop') && categories.some((c) => ['chain', 'tea_cafe', 'bakery_cafe'].includes(c))) {
    sets.push('coffee_shop');
  }
  return sets;
}
