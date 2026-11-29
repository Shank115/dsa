export type Cafe = {
  id: string; // e.g. "node-123456" (OSM type-id)
  name: string;
  lat: number;
  lon: number;
  categories: string[];
  area: string;
  address: string;
  hours: string; // raw OSM opening_hours string, often empty
  phone: string;
  website: string;
  instagram: string;
  wifi: boolean;
  outdoor: boolean;
  wheelchair: boolean;
  veg: boolean;
  brand: string;
  src: 'osm' | 'overture' | 'osm+overture' | 'manual';
  /** hand-verified price, e.g. "₹100 per person per hour · food & drinks extra · + GST" */
  price?: string;
  priceShort?: string;
};

export type Ambience = 'poor' | 'okay' | 'good' | 'amazing';
export type Staff = 'unfriendly' | 'okay' | 'friendly';
export type Worth = 'no' | 'meh' | 'yes';
export type Crowd = 'quiet' | 'moderate' | 'packed';
export type WentWith = 'solo' | 'friends' | 'date' | 'family' | 'work';
export type GoodFor =
  | 'working'
  | 'dates'
  | 'groups'
  | 'reading'
  | 'meeting_people'
  | 'quick_coffee'
  | 'long_hangouts';

export type Review = {
  id: string;
  cafe_id: string;
  user_id: string;
  display_name: string;
  created_at: string;
  kind: 'quick' | 'full'; // quick = stars + "go again?" only
  overall: number; // 1–5
  ambience: Ambience | null;
  staff: Staff | null;
  worth: Worth | null;
  crowd: Crowd | null;
  visit_again: boolean;
  went_with: WentWith | null;
  good_for: GoodFor[];
  photos_match: boolean | null;
  category_answers: Record<string, string | number>;
  text: string;
  /** public URLs (Supabase Storage) / local URIs in demo mode / bundled image modules (seed reviews) */
  photos: (string | number)[];
};

export type NewReview = Omit<Review, 'id' | 'user_id' | 'created_at'>;

export type Vibe = 'quiet' | 'moderate' | 'lively' | 'any';
export type Budget = 'low' | 'mid' | 'high' | 'premium' | 'any';

export type Prefs = {
  name: string;
  purposes: WentWith[];
  categories: string[];
  vibe: Vibe;
  budget: Budget;
  onboarded: boolean;
};

export type SavedStatus = 'want_to_go' | 'visited';

export type LatLon = { lat: number; lon: number };

export type UserLocation = LatLon & { label: string; source: 'gps' | 'area' };
