export type Lang = 'en' | 'si';

export type PortfolioCategory =
  | 'wedding'
  | 'preshoot'
  | 'engagement'
  | 'homecoming'
  | 'religious'
  | 'cultural'
  | 'birthday'
  | 'corporate'
  | 'music_video'
  | 'drone'
  | 'live'
  | 'bts';

export interface SeasonalEffectSettings {
  mode: 'auto' | 'on' | 'off';
  preview_month: number | null; // 1–12 when Admin wants to preview/lock a specific month
}

export interface PortfolioItem {
  id: string;
  title_en: string;
  title_si: string;
  category: PortfolioCategory;
  custom_category?: string;
  image_url: string;
  alt_text: string;
  sort_order: number;
  published: boolean;
}

export interface VideoItem {
  id: string;
  title: string;
  title_si?: string;
  description_en?: string;
  description_si?: string;
  category: string;
  custom_category?: string;
  platform: 'youtube' | 'facebook' | 'tiktok' | 'instagram' | 'drive' | 'direct';
  aspect_ratio?: '9:16' | '16:9';
  url: string;
  thumbnail_url: string;
  event_date?: string;
  sort_order: number;
  published: boolean;
}

export interface OfferItem {
  id: string;
  title_en: string;
  title_si: string;
  description_en: string;
  description_si: string;
  highlight_tag?: string;
  image_url?: string;
  start_date?: string;
  end_date?: string;
  show_banner: boolean;
  published: boolean;
}

export interface CrewMember {
  id: string;
  name: string;
  title_en: string;
  title_si: string;
  roles: string[];
  bio_en: string;
  bio_si: string;
  photo_url?: string;
  phone?: string;
  instagram?: string;
  facebook?: string;
  tiktok?: string;
  sort_order: number;
  published: boolean;
}

export interface ReviewItem {
  id: string;
  client_name: string;
  event_type: string;
  rating: number;
  comment: string;
  source: 'invite' | 'manual' | 'google';
  approved: boolean;
  verified?: boolean;
  created_at: string;
}

export type SlotType = 'morning' | 'evening' | 'full_day' | 'custom';
export type SlotStatus = 'available' | 'booked' | 'tentative' | 'unavailable';

export interface AvailabilitySlot {
  id: string;
  event_date: string; // YYYY-MM-DD (Asia/Colombo)
  slot: SlotType;
  start_time?: string; // HH:MM (manual clock selection)
  end_time?: string; // HH:MM (manual clock selection)
  status: SlotStatus;
  private_note?: string;
}

export type BookingStatus = 'new' | 'contacted' | 'quoted' | 'confirmed' | 'completed' | 'cancelled';

export interface PaymentEntry {
  id: string;
  booking_id: string;
  amount: number;
  received_date: string;
  note: string;
}

export interface BookingItem {
  id: string;
  reference_code: string;
  client_name: string;
  phone: string;
  email?: string;
  event_type: string;
  package_tier?: string;
  event_date: string;
  start_time: string;
  duration: string;
  location: string;
  venue_type: string;
  guest_count?: string;
  services: string[];
  deliverables?: string;
  notes?: string;
  attachment_name?: string;
  status: BookingStatus;
  total_amount: number;
  payments: PaymentEntry[];
  created_at: string;
}

export interface QuoteLine {
  id: string;
  description: string;
  qty: number;
  unit_price: number;
}

export interface QuoteItem {
  id: string;
  quote_number: string;
  client_name: string;
  client_phone: string;
  event_type: string;
  event_date: string;
  venue: string;
  coverage_hours: string;
  version: number;
  status: 'draft' | 'issued' | 'confirmed';
  doc_type?: 'quotation' | 'invoice';
  valid_until: string;
  lines: QuoteLine[];
  discount: number;
  notes: string;
  created_at: string;
}

export interface ClientAlbum {
  id: string;
  slug: string;
  title: string;
  client_name: string;
  event_date: string;
  expiry_days: number;
  expires_at: string;
  selection_cap: number;
  downloads_allowed: boolean;
  selection_open: boolean;
  asset_count: number;
  estimated_mb: number;
  status: 'active' | 'expired' | 'revoked';
  pin_hint_only?: string; // NEVER stores plaintext PIN in production backend
  selected_filenames?: string[]; // Deduplicated list of selected print photo filenames
  drive_url?: string; // Optional manual Google Drive full-res delivery link
  delivery_stage?: 'booked' | 'shoot_done' | 'selection_open' | 'editing' | 'printing' | 'delivered';
}

export interface TeamAccessEntry {
  id: string;
  email: string;
  display_name: string;
  role: 'owner' | 'admin' | 'staff';
  status: 'approved' | 'pending' | 'revoked';
  updated_at: string;
}

export interface ActivityLogEntry {
  id: string;
  action: string;
  detail: string;
  actor: string;
  created_at: string;
}

export interface WatermarkSettings {
  enabled: boolean;
  size_pct: number; // 10 - 60
  opacity: number; // 0.1 - 1.0
  position: 'right_top' | 'bottom_right' | 'center' | 'custom';
  x_pct: number; // 0 - 100
  y_pct: number; // 0 - 100
}

export interface AnnouncementBarSettings {
  enabled: boolean;
  text_en: string;
  text_si: string;
  link_url?: string;
}

export interface EquipmentItem {
  id: string;
  name: string;
  category: 'Camera' | 'Lens' | 'Drone' | 'Lighting' | 'Live / OBS' | 'Audio' | 'Other';
  quantity: number;
  assigned_to?: string;
  ready: boolean;
}
