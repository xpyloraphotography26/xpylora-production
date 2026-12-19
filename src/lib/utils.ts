export const WHATSAPP_MAIN = '94706888055';
export const PHONE_PRIMARY = '070 688 8055';
export const PHONE_SECONDARY = '071 035 7910';
export const STUDIO_EMAIL = 'xpyloraphotography26@gmail.com';
export const OWNER_EMAIL = 'thirubaba67hi@gmail.com';

export function normalizeSriLankanPhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.startsWith('94') && digits.length === 11) return digits;
  if (digits.startsWith('0') && digits.length === 10) return '94' + digits.slice(1);
  if (digits.length === 9) return '94' + digits;
  return digits;
}

export function isValidSriLankanPhone(input: string): boolean {
  const norm = normalizeSriLankanPhone(input);
  return /^947\d{8}$/.test(norm) || /^94\d{9}$/.test(norm);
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
