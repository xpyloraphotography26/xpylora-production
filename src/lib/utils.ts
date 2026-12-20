export const WHATSAPP_MAIN = '94706888055';
export const PHONE_PRIMARY = '070 688 8055';
export const PHONE_SECONDARY = '071 035 7910';
export const STUDIO_EMAIL = 'xpyloraphotography26@gmail.com';
export const OWNER_EMAIL = 'thirubaba67hi@gmail.com';

/**
 * Enforces digits-only Sri Lankan mobile formatting:
 * - Converts +94 / 94 prefix to leading 0
 * - Strips all non-digit characters
 * - Caps at 10 digits (e.g. 0706888055)
 */
export function sanitizeSriLankanPhoneInput(raw: string): string {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('94')) {
    digits = '0' + digits.slice(2);
  }
  return digits.slice(0, 10);
}

export function normalizeSriLankanPhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.startsWith('94') && digits.length === 11) return digits;
  if (digits.startsWith('0') && digits.length === 10) return '94' + digits.slice(1);
  if (digits.length === 9) return '94' + digits;
  return digits;
}

/**
 * Validates Sri Lankan phone numbers:
 * - Must be 10 digits starting with 0 (e.g. 07XXXXXXXX or landline 0XXXXXXXXX)
 * - Rejects dummy repeated sequences like 0000000000, 1111111111, etc.
 */
export function isValidSriLankanPhone(input: string): boolean {
  const clean = sanitizeSriLankanPhoneInput(input);
  if (!/^0\d{9}$/.test(clean)) return false;
  if (/^(\d)\1{9}$/.test(clean)) return false; // reject 0000000000, 1111111111
  if (/^0(\d)\1{8}$/.test(clean)) return false; // reject 0777777777 etc.
  return true;
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const clean = normalizeSriLankanPhone(phoneDigits || WHATSAPP_MAIN);
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

export function isSafeHttpsUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getColomboToday(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

export function getColomboPlusDays(days: number): string {
  const todayStr = getColomboToday();
  const [y, m, d] = todayStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function formatLKR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `LKR ${safe.toLocaleString('en-LK', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

export function makeId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function formatDisplayDate(dateStr: string, lang: 'en' | 'si' = 'en'): string {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00+05:30`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat(lang === 'si' ? 'si-LK' : 'en-GB', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(d);
}

export function isOfferActive(startDate?: string, endDate?: string): boolean {
  const today = getColomboToday();
  if (startDate && startDate > today) return false;
  if (endDate && endDate < today) return false;
  return true;
}

export function generateReferenceCode(): string {
  const d = getColomboToday().replace(/-/g, '').slice(2);
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `XPY-${d}-${rand}`;
}

export type DetectedVideoPlatform = 'youtube' | 'facebook' | 'tiktok' | 'instagram' | 'drive' | 'direct';

/**
 * Automatically detects the video platform from any pasted link,
 * including Google Drive shared links and direct .mp4/.webm files.
 */
export function detectVideoPlatform(url: string): DetectedVideoPlatform {
  const lower = String(url || '').trim().toLowerCase();
  if (lower.includes('drive.google.com') || lower.includes('docs.google.com/file')) return 'drive';
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube';
  if (lower.includes('tiktok.com')) return 'tiktok';
  if (lower.includes('instagram.com') || lower.includes('instagr.am')) return 'instagram';
  if (lower.includes('facebook.com') || lower.includes('fb.watch') || lower.includes('fb.com')) return 'facebook';
  if (/\.(mp4|webm|mov|m4v)(\?|$)/i.test(lower)) return 'direct';
  return 'youtube';
}

/**
 * Converts a Google Drive share/view link into an embeddable /preview URL.
 * Supports: /file/d/<ID>/view, /file/d/<ID>/edit, ?id=<ID>, /open?id=<ID>
 */
export function toGoogleDrivePreviewUrl(url: string): string | null {
  const s = String(url || '').trim();
  const matchFile = s.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (matchFile && matchFile[1]) {
    return `https://drive.google.com/file/d/${matchFile[1]}/preview`;
  }
  const matchId = s.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (matchId && matchId[1]) {
    return `https://drive.google.com/file/d/${matchId[1]}/preview`;
  }
  return null;
}

/**
 * Detects whether a video URL should render in 9:16 (Reels/Shorts/TikTok/IG)
 * or 16:9 (YouTube long videos, Facebook, Google Drive full films).
 */
export function detectVideoAspectRatio(url: string): '9:16' | '16:9' {
  const lower = String(url || '').trim().toLowerCase();
  if (lower.includes('tiktok.com')) return '9:16';
  if (lower.includes('instagram.com/reel') || lower.includes('instagram.com/reels') || lower.includes('instagram.com/p/')) return '9:16';
  if (lower.includes('youtube.com/shorts/')) return '9:16';
  if (lower.includes('facebook.com/reel')) return '9:16';
  return '16:9';
}

/**
 * Extracts a YouTube video ID and returns a muted, inline-playable embed URL.
 */
export function toYouTubeEmbedUrl(url: string, autoplayMuted = true): string | null {
  const s = String(url || '').trim();
  let vid: string | null = null;
  const m1 = s.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/);
  const m2 = s.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{6,})/);
  const m3 = s.match(/[?&]v=([a-zA-Z0-9_-]{6,})/);
  const m4 = s.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{6,})/);
  if (m1) vid = m1[1];
  else if (m2) vid = m2[1];
  else if (m3) vid = m3[1];
  else if (m4) vid = m4[1];
  if (!vid) return null;
  const params = autoplayMuted
    ? 'autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1&loop=1&playlist=' + vid
    : 'playsinline=1&rel=0&modestbranding=1';
  return `https://www.youtube.com/embed/${vid}?${params}`;
}
