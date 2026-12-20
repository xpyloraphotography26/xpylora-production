/**
 * Lightweight client-side helper to auto-translate between English and Sinhala
 * using the free MyMemory Translation API (no API key required for light admin usage).
 */
export async function autoTranslateText(
  text: string,
  from: 'en' | 'si',
  to: 'en' | 'si'
): Promise<string> {
  const cleaned = text.trim();
  if (!cleaned) return '';
  if (from === to) return cleaned;

  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    cleaned.slice(0, 480)
  )}&langpair=${from}|${to}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Translation request failed (${res.status})`);
  }
  const data = (await res.json()) as {
    responseData?: { translatedText?: string };
    responseStatus?: number;
  };
  const out = data?.responseData?.translatedText?.trim();
  if (!out) {
    throw new Error('No translation returned');
  }
  return out;
}

/**
 * Extracts a YouTube video ID from common youtube.com / youtu.be URLs
 * and returns the official high-quality thumbnail URL.
 */
export function extractYouTubeThumbnail(url: string): string | null {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.replace(/^www\./, '');
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = parsed.pathname.split('/').filter(Boolean)[0] || '';
    } else if (host.endsWith('youtube.com')) {
      if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/shorts/')[1]?.split('/')[0] || '';
      } else {
        videoId = parsed.searchParams.get('v') || '';
      }
    }
    if (videoId && /^[a-zA-Z0-9_-]{6,15}$/.test(videoId)) {
      return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
    }
    return null;
  } catch {
    return null;
  }
}
