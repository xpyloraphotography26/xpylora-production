import React, { useState } from 'react';
import { Upload, Minimize2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { compressImageFile, formatBytes, uploadStudioImage } from '../lib/media';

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
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [isWarning, setIsWarning] = useState(false);

  const maxBytes = maxLimitKB * 1024;

  const finishUpload = async (fileToUpload: File, dataUrl: string) => {
    setBusy(true);
    try {
      const res = await uploadStudioImage(fileToUpload, folder, dataUrl);
      onChange(res.url);
      setPendingFile(null);
      setIsWarning(false);
      setStatusMsg(res.note || 'Image saved.');
      onUploaded?.({ source: res.source, note: res.note });
    } finally {
      setBusy(false);
    }
  };

  const handleSelectFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setStatusMsg('');

    if (file.size > maxBytes) {
      setPendingFile(file);
      setIsWarning(true);
      setStatusMsg(
        `File size is ${formatBytes(file.size)} (over ${maxLimitKB} KB limit). Click "Compress & Save" below.`
      );
      return;
    }

    // Within size limit — read & upload directly
    const reader = new FileReader();
    reader.onload = async () => {
      await finishUpload(file, String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handleCompressAndSave = async () => {
    if (!pendingFile) return;
    setBusy(true);
    try {
      const compressed = await compressImageFile(pendingFile, maxWidth, 0.76);
      const res = await uploadStudioImage(compressed.file, folder, compressed.dataUrl);
      onChange(res.url);
      setPendingFile(null);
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
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2 p-3 rounded-xl bg-navy-950/60 border border-gold-400/25">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-gold-300 font-medium">{label}</span>
        <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-400/20 border border-gold-400/40 text-gold-300 text-[11px] cursor-pointer hover:bg-gold-400/30">
          <Upload className="w-3 h-3" />
          <span>{busy ? 'Working...' : 'Upload Image'}</span>
          <input type="file" accept="image/*" onChange={handleSelectFile} className="hidden" disabled={busy} />
        </label>
      </div>

      <p className="text-[10px] text-mist">
        Recommended limit: <strong>{maxLimitKB} KB</strong> (keeps Supabase Free 1 GB storage safe &amp; site fast).
      </p>

      {pendingFile && (
        <div className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start gap-2 text-[11px] text-amber-200">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>{pendingFile.name}</strong> ({formatBytes(pendingFile.size)}) exceeds {maxLimitKB} KB.
            </span>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleCompressAndSave}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-gold-400 text-navy-950 font-semibold text-[11px] shrink-0 hover:bg-gold-300 disabled:opacity-60"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span>{busy ? 'Compressing...' : 'Compress & Save'}</span>
          </button>
        </div>
      )}

      {statusMsg && !pendingFile && (
        <p className={`text-[11px] flex items-center gap-1.5 ${isWarning ? 'text-amber-300' : 'text-emerald-300'}`}>
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{statusMsg}</span>
        </p>
      )}

      {value && (
        <img
          src={value}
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
