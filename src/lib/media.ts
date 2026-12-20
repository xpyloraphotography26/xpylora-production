import { supabase, isSupabaseConfigured } from './supabase';

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export interface CompressedImageResult {
  file: File;
  dataUrl: string;
  originalSize: number;
  compressedSize: number;
  savedPct: number;
  format: 'webp' | 'jpeg';
}

async function renderImageToCanvas(file: File, maxWidth: number): Promise<HTMLCanvasElement> {
  const dataSrc = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image file'));
    el.src = dataSrc;
  });

  const scale = Math.min(1, maxWidth / img.width);
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.drawImage(img, 0, 0, w, h);
  return canvas;
}

/**
 * Converts any image file client-side directly into WebP via HTML5 Canvas.
 * Ideal for fast mobile loading and keeping Supabase Free 1 GB storage minimal.
 */
export async function convertImageToWebP(
  file: File,
  maxWidth = 1920,
  quality = 0.90
): Promise<CompressedImageResult> {
  const originalSize = file.size;
  const canvas = await renderImageToCanvas(file, maxWidth);

  const outputMime = 'image/webp';
  const dataUrl = canvas.toDataURL(outputMime, quality);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('WebP conversion failed'))),
      outputMime,
      quality
    );
  });

  const safeBase = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  const outFile = new File([blob], `${safeBase}.webp`, { type: outputMime });
  const compressedSize = outFile.size;
  const savedPct =
    originalSize > 0 ? Math.max(0, Math.round(((originalSize - compressedSize) / originalSize) * 100)) : 0;

  return { file: outFile, dataUrl, originalSize, compressedSize, savedPct, format: 'webp' };
}

/**
 * Compresses an image file client-side via HTML5 Canvas to stay well within
 * Supabase Free 1 GB storage limits and keep page loads fast on Sri Lankan mobile data.
 */
export async function compressImageFile(
  file: File,
  maxWidth = 1400,
  quality = 0.78
): Promise<CompressedImageResult> {
  const originalSize = file.size;
  const canvas = await renderImageToCanvas(file, maxWidth);

  const outputMime = 'image/jpeg';
  const dataUrl = canvas.toDataURL(outputMime, quality);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Compression failed'))),
      outputMime,
      quality
    );
  });

  const safeBase = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  const outFile = new File([blob], `${safeBase}.jpg`, { type: outputMime });
  const compressedSize = outFile.size;
  const savedPct =
    originalSize > 0 ? Math.max(0, Math.round(((originalSize - compressedSize) / originalSize) * 100)) : 0;

  return { file: outFile, dataUrl, originalSize, compressedSize, savedPct, format: 'jpeg' };
}

export interface UploadResult {
  url: string;
  source: 'supabase' | 'local';
  note?: string;
}

/**
 * Attempts to upload directly to Supabase Storage bucket `studio-media`.
 * If Supabase is not configured or the bucket/policy is not created yet,
 * gracefully returns the compressed DataURL so the preview still saves cleanly.
 */
export async function uploadStudioImage(
  file: File,
  folder: 'portfolio' | 'crew' | 'offers' | 'videos',
  fallbackDataUrl: string
): Promise<UploadResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      url: fallbackDataUrl,
      source: 'local',
      note: 'Saved locally (Supabase not connected).',
    };
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'webp';
  const path = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;

  try {
    const { error } = await supabase.storage.from('studio-media').upload(path, file, {
      cacheControl: '31536000',
      upsert: false,
      contentType: file.type || 'image/webp',
    });

    if (error) {
      return {
        url: fallbackDataUrl,
        source: 'local',
        note: `Supabase bucket notice: ${error.message}. Saved inline preview instead.`,
      };
    }

    const { data } = supabase.storage.from('studio-media').getPublicUrl(path);
    return {
      url: data.publicUrl,
      source: 'supabase',
      note: 'Uploaded directly to Supabase Storage (studio-media).',
    };
  } catch {
    return {
      url: fallbackDataUrl,
      source: 'local',
      note: 'Upload fell back to local preview.',
    };
  }
}
