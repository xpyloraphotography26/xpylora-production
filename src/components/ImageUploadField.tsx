import React, { useState } from 'react';
import { Upload, Minimize2, Sparkles, CheckCircle2, AlertTriangle } from 'lucide-react';
import { compressImageFile, convertImageToWebP, formatBytes, uploadStudioImage } from '../lib/media';

interface ImageUploadFieldProps {
  label: string;
  value: string;
  folder: 'portfolio' | 'crew' | 'offers' | 'videos';
  maxLimitKB?: number;
  maxWidth?: number;
  onChange: (url: string) => void;
  onUploaded?: (info: { source: 'supabase' | 'local'; note?: string }) => void;
}

export const ImageUploadField: React.FC<ImageUploadFieldProps> = ({
  label,
  value,
  folder,
  maxLimitKB = 500,
  maxWidth = 1400,
  onChange,
  onUploaded,
}) => {
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [busy, setBusy] = useState<'idle' | 'webp' | 'compress' | 'upload'>('idle');
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [isWarning, setIsWarning] = useState(false);

  const maxBytes = maxLimitKB * 1024;
  const isBusy = busy !== 'idle';

  const handleSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setStatusMsg('');
    setPendingFile(file);

    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(String(reader.result || ''));
    reader.readAsDataURL(file);

    if (file.size > maxBytes) {
      setIsWarning(true);
      setStatusMsg(
        `File size is ${formatBytes(file.size)} (over ${maxLimitKB} KB limit). Click "Convert to WebP" or "Compress & Save".`
      );
    } else if (file.type !== 'image/webp') {
      setIsWarning(false);
      setStatusMsg(
        `Selected ${file.name} (${formatBytes(file.size)}). Click "Convert to WebP" for smaller, faster mobile loading or save directly.`
      );
    } else {
      setIsWarning(false);
      setStatusMsg(`Selected WebP image (${formatBytes(file.size)}). Ready to save!`);
    }
  };

  const handleConvertWebP = async () => {
    if (!pendingFile) return;
    setBusy('webp');
    try {
      const converted = await convertImageToWebP(pendingFile, maxWidth, 0.82);
      const res = await uploadStudioImage(converted.file, folder, converted.dataUrl);
      onChange(res.url);
      setPendingFile(null);
      setPreviewUrl('');
      setIsWarning(false);
      setStatusMsg(
        `WebP converted: ${formatBytes(converted.originalSize)} → ${formatBytes(
          converted.compressedSize
        )} (${converted.savedPct}% smaller). ${res.source === 'supabase' ? 'Uploaded to Supabase!' : 'Saved!'}`
      );
      onUploaded?.({ source: res.source, note: res.note });
    } catch {
      setIsWarning(true);
      setStatusMsg('Could not convert to WebP in this browser. Try "Compress & Save".');
    } finally {
      setBusy('idle');
    }
  };

  const handleCompressAndSave = async () => {
    if (!pendingFile) return;
    setBusy('compress');
    try {
      const compressed = await compressImageFile(pendingFile, maxWidth, 0.76);
      const res = await uploadStudioImage(compressed.file, folder, compressed.dataUrl);
      onChange(res.url);
      setPendingFile(null);
      setPreviewUrl('');
      setIsWarning(false);
      setStatusMsg(
        `Compressed ${formatBytes(compressed.originalSize)} → ${formatBytes(
          compressed.compressedSize
        )} (${compressed.savedPct}% smaller). ${res.source === 'supabase' ? 'Uploaded to Supabase!' : 'Saved!'}`
      );
      onUploaded?.({ source: res.source, note: res.note });
    } catch {
      setIsWarning(true);
      setStatusMsg('Could not compress this image. Try another JPG/PNG.');
    } finally {
      setBusy('idle');
    }
  };

  const handleSaveOriginal = async () => {
    if (!pendingFile || !previewUrl) return;
    setBusy('upload');
    try {
      const res = await uploadStudioImage(pendingFile, folder, previewUrl);
      onChange(res.url);
      setPendingFile(null);
      setPreviewUrl('');
      setIsWarning(false);
      setStatusMsg(res.note || 'Image saved.');
      onUploaded?.({ source: res.source, note: res.note });
    } finally {
      setBusy('idle');
    }
  };

  const displayPreview = previewUrl || value;

  return (
    <div className="space-y-2 p-3 rounded-xl bg-navy-950/60 border border-gold-400/25">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-gold-300 font-medium">{label}</span>
        <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-400/20 border border-gold-400/40 text-gold-300 text-[11px] cursor-pointer hover:bg-gold-400/30">
          <Upload className="w-3 h-3" />
          <span>{isBusy ? 'Working...' : 'Upload Image'}</span>
          <input type="file" accept="image/*" onChange={handleSelectFile} className="hidden" disabled={isBusy} />
        </label>
      </div>

      <p className="text-[10px] text-mist">
        Recommended limit: <strong>{maxLimitKB} KB</strong>. Use <strong>Convert to WebP</strong> after choosing a photo for the fastest mobile loading.
      </p>

      {pendingFile && (
        <div
          className={`p-2.5 rounded-lg border space-y-2 ${
            isWarning ? 'bg-amber-500/15 border-amber-400/40' : 'bg-emerald-500/10 border-emerald-400/35'
          }`}
        >
          <div className={`flex items-start gap-2 text-[11px] ${isWarning ? 'text-amber-200' : 'text-emerald-200'}`}>
            {isWarning ? (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>
              <strong>{pendingFile.name}</strong> ({formatBytes(pendingFile.size)})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={handleConvertWebP}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500 text-navy-950 font-semibold text-[11px] hover:bg-emerald-400 disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{busy === 'webp' ? 'Converting...' : 'Convert to WebP & Save'}</span>
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={handleCompressAndSave}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-gold-400 text-navy-950 font-semibold text-[11px] hover:bg-gold-300 disabled:opacity-60"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>{busy === 'compress' ? 'Compressing...' : 'Compress JPG'}</span>
            </button>

            {pendingFile.size <= maxBytes && (
              <button
                type="button"
                disabled={isBusy}
                onClick={handleSaveOriginal}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full border border-white/25 text-ivory text-[11px] hover:border-gold-400 disabled:opacity-60"
              >
                <span>{busy === 'upload' ? 'Saving...' : 'Save As-Is'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {statusMsg && !pendingFile && (
        <p className={`text-[11px] flex items-center gap-1.5 ${isWarning ? 'text-amber-300' : 'text-emerald-300'}`}>
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{statusMsg}</span>
        </p>
      )}

      {displayPreview && (
        <img
          src={displayPreview}
          alt="Preview"
          className="w-full h-32 object-cover rounded-lg border border-white/10"
        />
      )}

      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Or paste image URL (https://... or /portfolio/...)"
        className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-1.5 text-[11px] text-ivory focus:border-gold-400 focus:outline-none"
      />
    </div>
  );
};
