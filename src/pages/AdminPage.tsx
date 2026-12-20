import React, { useState } from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  Calendar,
  Image as ImageIcon,
  Film,
  Sparkles,
  Users,
  Star,
  FileText,
  FolderLock,
  ShieldCheck,
  Plus,
  Pencil,
  Trash2,
  X,
  MessageCircle,
  Printer,
  AlertTriangle,
  LogOut,
  Download,
  Languages,
  Upload,
  History,
  Clock,
  BellRing,
  Wrench,
  HardDrive,
  Link2,
  Check,
  FileDown,
} from 'lucide-react';
import { useStudio } from '../lib/store';
import { generateEventDescription } from '../lib/descriptionGen';
import {
  AvailabilitySlot,
  BookingItem,
  BookingStatus,
  ClientAlbum,
  CrewMember,
  OfferItem,
  PortfolioCategory,
  PortfolioItem,
  QuoteItem,
  ReviewItem,
  SlotStatus,
  SlotType,
  TeamAccessEntry,
  VideoItem,
} from '../types';
import {
  OWNER_EMAIL,
  detectVideoPlatform,
  detectVideoAspectRatio,
  WHATSAPP_MAIN,
  buildWhatsAppUrl,
  formatLKR,
  generateReferenceCode,
  getColomboToday,
  isValidSriLankanPhone,
  makeId,
  sanitizeSriLankanPhoneInput,
} from '../lib/utils';
import { supabase } from '../lib/supabase';
import { convertImageToWebP, uploadStudioImage } from '../lib/media';
import { SEASONAL_MONTH_LABELS } from '../components/SeasonalEffects';
import { autoTranslateText, extractYouTubeThumbnail } from '../lib/translate';
import { ImageUploadField } from '../components/ImageUploadField';
import { AnalyticsPanel } from '../components/AnalyticsPanel';
import { openDarkBlueQuotePdf, openDarkBlueReceiptPdf } from '../lib/pdf';

type TabKey =
  | 'dashboard'
  | 'bookings'
  | 'calendar'
  | 'portfolio'
  | 'videos'
  | 'offers'
  | 'crew'
  | 'reviews'
  | 'quotes'
  | 'albums'
  | 'team'
  | 'equipment'
  | 'activity';

const TABS: Array<{ key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'bookings', label: 'Bookings', icon: ClipboardList },
  { key: 'calendar', label: 'Calendar', icon: Calendar },
  { key: 'portfolio', label: 'Portfolio', icon: ImageIcon },
  { key: 'videos', label: 'Videos', icon: Film },
  { key: 'offers', label: 'Offers', icon: Sparkles },
  { key: 'crew', label: 'Crew', icon: Users },
  { key: 'reviews', label: 'Reviews', icon: Star },
  { key: 'quotes', label: 'Quotes', icon: FileText },
  { key: 'albums', label: 'Albums', icon: FolderLock },
  { key: 'team', label: 'Team Access', icon: ShieldCheck },
  { key: 'equipment', label: 'Equipment', icon: Wrench },
  { key: 'activity', label: 'Activity Log', icon: History },
];

export const AdminPage: React.FC = () => {
  const studio = useStudio();
  const { isSupabaseLive } = studio;

  // Auth gate (real Supabase email/password when connected; explicit Preview Mode button when not yet configured)
  const [signedIn, setSignedIn] = useState<boolean>(!isSupabaseLive ? false : false);
  const [authEmail, setAuthEmail] = useState('');
  const isOwner = authEmail.trim().toLowerCase() === OWNER_EMAIL.toLowerCase();
  const [authPass, setAuthPass] = useState('');
  const [authMsg, setAuthMsg] = useState('');

  const [tab, setTab] = useState<TabKey>('dashboard');
  const [editingQuote, setEditingQuote] = useState<QuoteItem | null>(null);
  const [printQuote, setPrintQuote] = useState<QuoteItem | null>(null);

  // Generic quick modal editor state
  const [editingBooking, setEditingBooking] = useState<BookingItem | null>(null);
  const [editingSlot, setEditingSlot] = useState<AvailabilitySlot | null>(null);
  const [editingPortfolio, setEditingPortfolio] = useState<PortfolioItem | null>(null);
  const [editingVideo, setEditingVideo] = useState<VideoItem | null>(null);
  const [editingOffer, setEditingOffer] = useState<OfferItem | null>(null);
  const [editingCrew, setEditingCrew] = useState<CrewMember | null>(null);
  const [editingReview, setEditingReview] = useState<ReviewItem | null>(null);
  const [editingAlbum, setEditingAlbum] = useState<ClientAlbum | null>(null);
  const [editingTeam, setEditingTeam] = useState<TeamAccessEntry | null>(null);
  const [batchStatus, setBatchStatus] = useState<string>('');
  const [batchBusy, setBatchBusy] = useState(false);

  const handleBatchPortfolioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return;
    setBatchBusy(true);
    let uploaded = 0;
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      setBatchStatus(`Converting & uploading ${i + 1} / ${files.length}...`);
      try {
        const webp = await convertImageToWebP(f, 1920, 0.90);
        const res = await uploadStudioImage(webp.file, 'portfolio', webp.dataUrl);
        const baseName = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || `Photo ${i + 1}`;
        studio.upsertPortfolio({
          id: makeId('pf'),
          title_en: baseName,
          title_si: baseName,
          category: 'wedding',
          image_url: res.url,
          alt_text: `${baseName} — XPYLORA Production`,
          sort_order: studio.portfolio.length + i + 1,
          published: true,
        });
        uploaded += 1;
      } catch {
        // skip invalid file and continue batch
      }
    }
    setBatchBusy(false);
    setBatchStatus(`✓ Uploaded ${uploaded} / ${files.length} photos as high-quality WebP!`);
    e.target.value = '';
  };
  const [newPayment, setNewPayment] = useState({ amount: '', note: '' });
  const [rawSelectedText, setRawSelectedText] = useState('');
  const [inviteForm, setInviteForm] = useState({ name: '', phone: '', eventType: 'Wedding', venue: '' });
  const [newEq, setNewEq] = useState({ name: '', category: 'Camera' as 'Camera' | 'Lens' | 'Drone' | 'Lighting' | 'Live / OBS' | 'Audio' | 'Other', quantity: 1, assigned_to: '' });
  const [backupMsg, setBackupMsg] = useState('');

  const handleCreateVerifiedReviewLink = () => {
    if (!inviteForm.name.trim() || !isValidSriLankanPhone(inviteForm.phone)) {
      alert('Please enter client name and a valid 10-digit Sri Lankan phone number (e.g. 0706888055).');
      return;
    }
    const token = Math.random().toString(36).slice(2, 9).toUpperCase();
    const link = `${window.location.origin}/?review_invite=${token}`;
    const msg = `Hello ${inviteForm.name.trim()}! Thank you for choosing XPYLORA Production for your ${inviteForm.eventType}${inviteForm.venue ? ` at ${inviteForm.venue}` : ''}. Could you kindly share a quick verified review using this link? ${link}`;
    window.open(buildWhatsAppUrl(inviteForm.phone, msg), '_blank', 'noopener,noreferrer');
    studio.logActivity('Verified Review Link', `${inviteForm.name} (${inviteForm.eventType})`, authEmail || 'Owner');
    setInviteForm({ name: '', phone: '', eventType: 'Wedding', venue: '' });
  };

  const handleExportJsonBackup = () => {
    const json = studio.exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xpylora-backup-${getColomboToday()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    studio.logActivity('Backup JSON', 'Downloaded full studio backup JSON', authEmail || 'Owner');
    setBackupMsg('Backup JSON downloaded successfully!');
  };

  const handleRestoreJsonBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = studio.importBackupJson(String(reader.result || ''));
      setBackupMsg(ok ? 'Backup restored successfully!' : 'Invalid backup JSON file.');
      if (ok) studio.logActivity('Restore JSON', `Restored from ${file.name}`, authEmail || 'Owner');
    };
    reader.readAsText(file);
  };
  const [translatingKey, setTranslatingKey] = useState<string | null>(null);
  const [translateError, setTranslateError] = useState<string>('');

  const getCountdownBadge = (dateStr: string) => {
    if (!dateStr) return null;
    const today = getColomboToday();
    const d1 = new Date(`${today}T00:00:00+05:30`).getTime();
    const d2 = new Date(`${dateStr}T00:00:00+05:30`).getTime();
    const diff = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
    if (diff === 0) return { label: 'TODAY', cls: 'bg-red-500/20 text-red-200 border-red-400/40' };
    if (diff === 1) return { label: 'TOMORROW', cls: 'bg-amber-500/20 text-amber-200 border-amber-400/40' };
    if (diff > 1 && diff <= 7) return { label: `D-${diff}`, cls: 'bg-amber-500/15 text-amber-300 border-amber-400/30' };
    if (diff > 7) return { label: `In ${diff}d`, cls: 'bg-sky-500/15 text-sky-300 border-sky-400/30' };
    return { label: 'Past', cls: 'bg-slate-500/20 text-slate-300 border-white/10' };
  };

  const exportBookingsCsv = () => {
    const headers = ['Ref', 'Client', 'Phone', 'Event', 'Package', 'Date', 'Location', 'Status', 'Total (LKR)', 'Paid (LKR)', 'Balance (LKR)'];
    const escapeCsv = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = studio.bookings.map((b) => {
      const paid = b.payments.reduce((s, p) => s + p.amount, 0);
      const bal = Math.max(0, b.total_amount - paid);
      return [
        b.reference_code,
        b.client_name,
        b.phone,
        b.event_type,
        b.package_tier || '',
        b.event_date,
        b.location,
        b.status,
        b.total_amount,
        paid,
        bal,
      ]
        .map(escapeCsv)
        .join(',');
    });
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xpylora-bookings-${getColomboToday()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    studio.logActivity('Export CSV', `Exported ${studio.bookings.length} booking(s) to CSV`, authEmail || 'Owner');
  };

  const exportBookingsPdf = () => {
    const esc = (s: unknown) =>
      String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const origin = window.location.origin;
    let grandTotal = 0;
    let grandPaid = 0;
    const rowsHtml = studio.bookings
      .map((b) => {
        const paid = b.payments.reduce((s, p) => s + p.amount, 0);
        const bal = Math.max(0, b.total_amount - paid);
        grandTotal += b.total_amount || 0;
        grandPaid += paid;
        return `<tr>
          <td class="mono">${esc(b.reference_code)}</td>
          <td>${esc(b.client_name)}<br><small>${esc(b.phone)}</small></td>
          <td>${esc(b.event_type)}${b.package_tier ? `<br><small>${esc(b.package_tier)}</small>` : ''}</td>
          <td>${esc(b.event_date)}</td>
          <td>${esc(b.status.toUpperCase())}</td>
          <td class="num">${(b.total_amount || 0).toLocaleString()}</td>
          <td class="num">${paid.toLocaleString()}</td>
          <td class="num"><strong>${bal.toLocaleString()}</strong></td>
        </tr>`;
      })
      .join('');
    const html = `<!doctype html>
<html><head><meta charset="utf-8" /><title>XPYLORA Bookings Report</title>
<style>
  body { font-family: Arial, sans-serif; color: #0f172a; padding: 24px; }
  .head { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #D3AF70; padding-bottom: 12px; margin-bottom: 16px; }
  .head img { height: 46px; background: #0B1A30; padding: 6px 10px; border-radius: 8px; }
  h1 { margin: 0; font-size: 18px; color: #0B1A30; }
  .sum { display: flex; gap: 18px; margin-bottom: 14px; font-size: 12px; background: #f8fafc; padding: 10px 14px; border: 1px solid #e2e8f0; border-radius: 8px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; }
  .num { text-align: right; white-space: nowrap; }
  .mono { font-family: monospace; }
</style></head>
<body>
  <div class="head">
    <img src="${origin}/brand/logo-white.png" alt="XPYLORA" />
    <div style="text-align:right;">
      <h1>BOOKINGS &amp; PAYMENTS REPORT</h1>
      <div style="font-size:11px;color:#475569;">Generated: ${esc(getColomboToday())} · Gampaha, Sri Lanka</div>
    </div>
  </div>
  <div class="sum">
    <span><strong>Total Bookings:</strong> ${studio.bookings.length}</span>
    <span><strong>Total Value:</strong> LKR ${grandTotal.toLocaleString()}</span>
    <span><strong>Collected:</strong> LKR ${grandPaid.toLocaleString()}</span>
    <span><strong>Balance Due:</strong> LKR ${Math.max(0, grandTotal - grandPaid).toLocaleString()}</span>
  </div>
  <table>
    <thead><tr><th>Ref</th><th>Client</th><th>Event / Package</th><th>Date</th><th>Status</th><th class="num">Total</th><th class="num">Paid</th><th class="num">Balance</th></tr></thead>
    <tbody>${rowsHtml || '<tr><td colspan="8">No bookings found.</td></tr>'}</tbody>
  </table>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body></html>`;
    const win = window.open('', '_blank', 'width=1024,height=720');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
    }
    studio.logActivity('Export PDF', `Generated PDF report for ${studio.bookings.length} booking(s)`, authEmail || 'Owner');
  };

  const runTranslate = async (
    key: string,
    text: string,
    from: 'en' | 'si',
    to: 'en' | 'si',
    onResult: (translated: string) => void
  ) => {
    if (!text.trim()) return;
    setTranslateError('');
    setTranslatingKey(key);
    try {
      const result = await autoTranslateText(text, from, to);
      onResult(result);
    } catch {
      setTranslateError('Auto-translate failed. Check internet connection or type manually.');
    } finally {
      setTranslatingKey(null);
    }
  };

  const handleVideoThumbUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingVideo) return;
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 960;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          setEditingVideo((prev) => (prev ? { ...prev, thumbnail_url: dataUrl } : prev));
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const getUniqueSortedFiles = (album: ClientAlbum) =>
    Array.from(new Set((album.selected_filenames || []).map((f) => f.trim()).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b)
    );

  const shareSelectedWhatsApp = (album: ClientAlbum) => {
    const files = getUniqueSortedFiles(album);
    const msg = [
      `XPYLORA PRODUCTION — Selected Album Photos`,
      `Album: ${album.title} (${album.slug})`,
      `Client: ${album.client_name}`,
      `Unique Photos: ${files.length}`,
      ``,
      files.length > 0 ? files.join('\n') : '(No files selected yet)',
    ].join('\n');
    window.open(buildWhatsAppUrl(WHATSAPP_MAIN, msg), '_blank', 'noopener,noreferrer');
  };

  const printSelectedPdf = (album: ClientAlbum) => {
    const files = getUniqueSortedFiles(album);
    const esc = (s: string) =>
      String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const origin = window.location.origin;
    const rows =
      files.length > 0
        ? files.map((f, i) => `<tr><td>${i + 1}</td><td class="mono">${esc(f)}</td></tr>`).join('')
        : `<tr><td colspan="2">No files selected yet.</td></tr>`;
    const html = `<!doctype html>
<html><head><meta charset="utf-8" /><title>${esc(album.slug)} Selected Photos</title>
<style>
  body { font-family: Arial, sans-serif; color: #0f172a; padding: 30px; }
  .head { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #D3AF70; padding-bottom: 14px; margin-bottom: 18px; }
  .head img { height: 48px; background: #0B1A30; padding: 6px 10px; border-radius: 8px; }
  h1 { margin: 0; font-size: 18px; color: #0B1A30; }
  .meta { font-size: 12px; color: #475569; margin-bottom: 14px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 10px; text-align: left; }
  th { background: #f1f5f9; }
  .mono { font-family: monospace; }
</style></head>
<body>
  <div class="head">
    <img src="${origin}/brand/logo-white.png" alt="XPYLORA" />
    <div style="text-align:right;">
      <h1>SELECTED PRINT PHOTOS</h1>
      <div style="font-size:11px;color:#475569;">${esc(album.slug)} · ${esc(getColomboToday())}</div>
    </div>
  </div>
  <div class="meta">
    <strong>Album:</strong> ${esc(album.title)} &nbsp;|&nbsp;
    <strong>Client:</strong> ${esc(album.client_name)} &nbsp;|&nbsp;
    <strong>Total Unique Files:</strong> ${files.length}
  </div>
  <table><thead><tr><th style="width:52px;">#</th><th>Filename (No Duplicates)</th></tr></thead><tbody>${rows}</tbody></table>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body></html>`;
    const win = window.open('', '_blank', 'width=850,height=700');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
    }
  };

  const downloadSelectedTxt = (album: ClientAlbum) => {
    const uniqueSorted = Array.from(
      new Set((album.selected_filenames || []).map((f) => f.trim()).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));
    const header = [
      `XPYLORA PRODUCTION — SELECTED ALBUM PHOTOS FOR PRINTING`,
      `Album: ${album.title} (${album.slug})`,
      `Client: ${album.client_name}`,
      `Total Unique Photos: ${uniqueSorted.length}`,
      `Generated: ${getColomboToday()}`,
      `----------------------------------------`,
    ].join('\n');
    const content = uniqueSorted.length > 0 ? `${header}\n${uniqueSorted.join('\n')}\n` : `${header}\n(No files selected yet)\n`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${album.slug}-selected-files.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMsg('');
    if (!isSupabaseLive || !supabase) {
      setSignedIn(true);
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({ email: authEmail, password: authPass });
    if (error) {
      setAuthMsg(error.message);
    } else {
      setSignedIn(true);
    }
  };

  if (!signedIn) {
    return (
      <main className="min-h-screen bg-navy-900 pt-32 pb-24 px-4">
        <div className="max-w-md mx-auto editorial-card rounded-3xl p-8 space-y-6">
          <div className="text-center space-y-2">
            <img src="/brand/logo-white.png" alt="XPYLORA" className="h-12 mx-auto object-contain" />
            <h1 className="font-serif text-2xl text-ivory">Admin Studio</h1>
            <p className="text-xs text-mist">
              {isSupabaseLive
                ? 'Sign in with your approved Supabase staff account.'
                : 'Preview Mode: Supabase environment variables are not connected yet.'}
            </p>
          </div>

          {isSupabaseLive ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <input
                type="email"
                required
                placeholder="Email address"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="w-full rounded-xl bg-navy-950/80 border border-white/15 px-4 py-3 text-sm text-ivory"
              />
              <input
                type="password"
                required
                placeholder="Password"
                value={authPass}
                onChange={(e) => setAuthPass(e.target.value)}
                className="w-full rounded-xl bg-navy-950/80 border border-white/15 px-4 py-3 text-sm text-ivory"
              />
              {authMsg && <p className="text-xs text-red-300">{authMsg}</p>}
              <button
                type="submit"
                className="w-full py-3 rounded-full bg-gold-400 text-navy-950 font-semibold text-sm hover:bg-gold-300"
              >
                Sign In
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200 flex gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Local browser preview only. Configure <code>VITE_SUPABASE_URL</code> &amp;{' '}
                  <code>VITE_SUPABASE_ANON_KEY</code> and run SQL migrations before production use.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSignedIn(true)}
                className="w-full py-3 rounded-full bg-gold-400 text-navy-950 font-semibold text-sm hover:bg-gold-300"
              >
                Open Admin Studio Preview
              </button>
            </div>
          )}
        </div>
      </main>
    );
  }

  // Printable A4 Quote View
  if (printQuote) {
    const sub = printQuote.lines.reduce((s, l) => s + l.qty * l.unit_price, 0);
    const total = Math.max(0, sub - printQuote.discount);
    return (
      <main className="min-h-screen bg-navy-900 pt-8 pb-16 px-4">
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="no-print flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setPrintQuote(null)}
              className="px-4 py-2 rounded-full border border-white/20 text-xs text-ivory hover:bg-white/10"
            >
              ← Back to Quotes
            </button>
            <div className="flex gap-2">
              <a
                href={buildWhatsAppUrl(
                  printQuote.client_phone || WHATSAPP_MAIN,
                  `Hello ${printQuote.client_name}! Your XPYLORA Production Quotation (${printQuote.quote_number}, v${printQuote.version}) total is ${formatLKR(total)}. Valid until ${printQuote.valid_until}.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-500 text-navy-950 text-xs font-semibold"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp Draft</span>
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gold-400 text-navy-950 text-xs font-semibold"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          </div>

          <div className="print-area bg-white text-slate-900 rounded-2xl p-8 sm:p-10 shadow-2xl space-y-6">
            <div className="flex items-start justify-between border-b-2 border-amber-600/50 pb-5">
              <div>
                <h1 className="font-serif text-2xl font-bold text-slate-950">XPYLORA PRODUCTION</h1>
                <p className="text-xs text-slate-600">Where Creativity Meets the Lens · Gampaha, Sri Lanka</p>
                <p className="text-xs text-slate-600 mt-1">070 688 8055 / 071 035 7910 · xpyloraphotography26@gmail.com</p>
              </div>
              <div className="text-right">
                <p className="text-xs uppercase tracking-widest text-amber-700 font-semibold">Quotation</p>
                <p className="font-mono font-bold text-slate-950">{printQuote.quote_number}</p>
                <p className="text-xs text-slate-500">Version {printQuote.version} · {printQuote.status.toUpperCase()}</p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-slate-500 uppercase font-semibold">Prepared For</p>
                <p className="text-sm font-semibold text-slate-900">{printQuote.client_name}</p>
                <p className="text-slate-600">{printQuote.client_phone}</p>
              </div>
              <div className="sm:text-right">
                <p className="text-slate-500 uppercase font-semibold">Event Details</p>
                <p className="font-medium">{printQuote.event_type} · {printQuote.event_date}</p>
                <p className="text-slate-600">{printQuote.venue} ({printQuote.coverage_hours})</p>
              </div>
            </div>

            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-left">
                  <th className="p-2.5 border-b">Description</th>
                  <th className="p-2.5 border-b text-right">Qty</th>
                  <th className="p-2.5 border-b text-right">Unit (LKR)</th>
                  <th className="p-2.5 border-b text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {printQuote.lines.map((ln) => (
                  <tr key={ln.id} className="border-b border-slate-100">
                    <td className="p-2.5">{ln.description}</td>
                    <td className="p-2.5 text-right">{ln.qty}</td>
                    <td className="p-2.5 text-right">{ln.unit_price.toLocaleString()}</td>
                    <td className="p-2.5 text-right font-medium">{(ln.qty * ln.unit_price).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-end">
              <div className="w-64 space-y-1.5 text-xs">
                <div className="flex justify-between"><span>Subtotal</span><span>{formatLKR(sub)}</span></div>
                <div className="flex justify-between text-slate-600"><span>Discount</span><span>- {formatLKR(printQuote.discount)}</span></div>
                <div className="flex justify-between text-base font-bold border-t pt-2"><span>Total</span><span>{formatLKR(total)}</span></div>
              </div>
            </div>

            {printQuote.notes && (
              <div className="text-xs text-slate-600 bg-slate-50 rounded-lg p-3">
                <p className="font-semibold text-slate-800 mb-1">Terms & Notes</p>
                <p className="whitespace-pre-line">{printQuote.notes}</p>
              </div>
            )}

            <p className="text-[11px] text-slate-500 pt-2 border-t">
              Valid until: {printQuote.valid_until || '14 days from issue'}. Browser print saves as PDF — WhatsApp draft sends text only.
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-navy-950 pt-24 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gold-400/15 pb-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.24em] text-gold-400">XPYLORA Studio</p>
            <h1 className="font-serif text-3xl text-ivory">Admin Management Panel</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span
              title={studio.syncError || (studio.lastSyncedAt ? `Last synced: ${new Date(studio.lastSyncedAt).toLocaleTimeString()}` : '')}
              className={`px-3 py-1 rounded-full text-xs font-medium ${
                studio.syncStatus === 'live'
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                  : studio.syncStatus === 'syncing'
                  ? 'bg-sky-500/15 text-sky-300 border border-sky-400/30'
                  : studio.syncStatus === 'error'
                  ? 'bg-rose-500/15 text-rose-300 border border-rose-400/30'
                  : 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
              }`}
            >
              {studio.syncStatus === 'live'
                ? 'Live Sync Active'
                : studio.syncStatus === 'syncing'
                ? 'Syncing...'
                : studio.syncStatus === 'error'
                ? 'Sync Error'
                : isSupabaseLive
                ? 'Supabase Connected'
                : 'Local Preview Mode'}
            </span>
            {isSupabaseLive && (
              <button
                type="button"
                onClick={async () => {
                  const ok = await studio.pushAllToCloud();
                  if (ok) {
                    window.alert('Synced! All local data is now pushed live to Supabase.');
                  }
                }}
                className="px-3 py-1 rounded-full border border-gold-400/40 bg-gold-400/10 text-gold-300 text-xs font-medium hover:bg-gold-400/20"
              >
                Push Local → Cloud
              </button>
            )}
            <button
              type="button"
              onClick={() => setSignedIn(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/15 text-xs text-mist hover:text-ivory"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Exit</span>
            </button>
          </div>
        </div>

        {/* Visible Sync Error Banner (readable on Mobile & Desktop) */}
        {studio.syncStatus === 'error' && studio.syncError && (
          <div className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-3.5 text-xs text-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="break-words">
              <strong className="text-rose-300">Sync Error Details: </strong>
              <span className="font-mono text-[11px]">{studio.syncError}</span>
            </div>
            <button
              type="button"
              onClick={() => void studio.pullAllFromCloud()}
              className="shrink-0 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-100 hover:bg-rose-500/30"
            >
              Retry Sync
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-nowrap overflow-x-auto sm:flex-wrap gap-2 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {TABS.filter((t) => (t.key === 'team' ? isOwner : true)).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`shrink-0 whitespace-nowrap inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-all ${
                tab === key
                  ? 'bg-gold-400 text-navy-950 font-semibold shadow-gold'
                  : 'bg-navy-900 border border-white/10 text-ivory/80 hover:border-gold-400/40'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* TAB: DASHBOARD */}
        {tab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Bookings / Inquiries', value: studio.bookings.length, target: 'bookings' as TabKey },
                { label: 'Portfolio Photos', value: studio.portfolio.length, target: 'portfolio' as TabKey },
                { label: 'Crew Members', value: studio.crew.length, target: 'crew' as TabKey },
                { label: 'Active Offers', value: studio.offers.filter((o) => o.published).length, target: 'offers' as TabKey },
                { label: 'Videos / Reels', value: studio.videos.length, target: 'videos' as TabKey },
                { label: 'Reviews', value: studio.reviews.length, target: 'reviews' as TabKey },
                { label: 'Quotations', value: studio.quotes.length, target: 'quotes' as TabKey },
                { label: 'Client Albums', value: studio.albums.length, target: 'albums' as TabKey },
              ].map((stat) => (
                <button
                  key={stat.label}
                  type="button"
                  onClick={() => setTab(stat.target)}
                  className="editorial-card editorial-card-hover rounded-2xl p-5 text-left"
                >
                  <p className="text-xs text-mist">{stat.label}</p>
                  <p className="font-serif text-3xl text-gold-300 mt-1">{stat.value}</p>
                </button>
              ))}
            </div>

            <AnalyticsPanel bookings={studio.bookings} />

            {/* Storage Usage Meter + Cleanup Alerts + Backup/Restore */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="editorial-card rounded-2xl p-6 space-y-3">
                <div className="flex items-center gap-2 text-gold-300">
                  <HardDrive className="w-4 h-4" />
                  <h3 className="font-serif text-lg">Supabase Storage Meter (1 GB Free)</h3>
                </div>
                {(() => {
                  const usedMb = studio.albums.reduce((s, a) => s + (a.estimated_mb || 0), 0);
                  const pct = Math.min(100, Math.round((usedMb / 1024) * 100));
                  const expired = studio.albums.filter((a) => a.expires_at < getColomboToday() && a.status === 'active');
                  return (
                    <>
                      <div className="flex justify-between text-xs text-mist">
                        <span>Estimated Album Usage: <strong className="text-ivory">{usedMb} MB</strong> / 1024 MB</span>
                        <span className="text-gold-300 font-mono">{pct}%</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-navy-950 overflow-hidden border border-white/10">
                        <div className={`h-full rounded-full ${pct > 80 ? 'bg-red-400' : 'bg-gold-400'}`} style={{ width: `${pct}%` }} />
                      </div>
                      {expired.length > 0 && (
                        <div className="p-2.5 rounded-lg bg-red-500/15 border border-red-400/35 text-xs text-red-200 flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>{expired.length} album(s) expired! Please delete unused files to free storage.</span>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>

              <div className="editorial-card rounded-2xl p-6 space-y-3">
                <h3 className="font-serif text-lg text-gold-300">One-Click Backup &amp; Restore (JSON)</h3>
                <p className="text-xs text-mist">Save all studio data safely to your device, or restore anytime.</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleExportJsonBackup}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gold-400 text-navy-950 text-xs font-semibold hover:bg-gold-300"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Backup JSON
                  </button>
                  <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/20 bg-navy-950/60 text-ivory/85 text-xs cursor-pointer hover:bg-white/10">
                    <Upload className="w-3.5 h-3.5" /> Restore JSON
                    <input type="file" accept="application/json" onChange={handleRestoreJsonBackup} className="hidden" />
                  </label>
                </div>
                {backupMsg && <p className="text-xs text-emerald-300">{backupMsg}</p>}
              </div>
            </div>

            {/* Announcement Top Bar Editor */}
            <div className="editorial-card rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif text-lg text-gold-300">Top Announcement Bar (Notification)</h3>
                  <p className="text-xs text-mist">Show a gold banner at the very top of the public website.</p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-ivory cursor-pointer">
                  <input
                    type="checkbox"
                    checked={studio.announcement.enabled}
                    onChange={(e) => studio.setAnnouncement({ ...studio.announcement, enabled: e.target.checked })}
                    className="accent-gold-400"
                  />
                  <span>{studio.announcement.enabled ? 'ON' : 'OFF'}</span>
                </label>
              </div>
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <label className="block">
                  <span className="text-gold-300 flex justify-between mb-1">
                    <span>Text (English)</span>
                    <span className="text-[10px] text-mist">{studio.announcement.text_en.length}/1500</span>
                  </span>
                  <textarea
                    rows={3}
                    maxLength={1500}
                    value={studio.announcement.text_en}
                    onChange={(e) => studio.setAnnouncement({ ...studio.announcement, text_en: e.target.value })}
                    className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory text-xs focus:border-gold-400 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-gold-300 flex justify-between mb-1">
                    <span>Text (Sinhala)</span>
                    <span className="text-[10px] text-mist">{studio.announcement.text_si.length}/1500</span>
                  </span>
                  <textarea
                    rows={3}
                    maxLength={1500}
                    value={studio.announcement.text_si}
                    onChange={(e) => studio.setAnnouncement({ ...studio.announcement, text_si: e.target.value })}
                    className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory text-xs focus:border-gold-400 focus:outline-none"
                  />
                </label>
              </div>
            </div>

            {/* Auto Watermark Studio (Gallery + Client Albums) */}
            <div className="editorial-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif text-lg text-gold-300">Auto Watermark Controls (Logo Overlay)</h3>
                  <p className="text-xs text-mist">Toggle watermark ON/OFF, adjust size, opacity, and position (Right Top / Bottom Right / Center / X-Y).</p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-ivory cursor-pointer">
                  <input
                    type="checkbox"
                    checked={studio.galleryWatermark.enabled}
                    onChange={(e) => studio.setGalleryWatermark({ ...studio.galleryWatermark, enabled: e.target.checked })}
                    className="accent-gold-400"
                  />
                  <span>Gallery: {studio.galleryWatermark.enabled ? 'ON' : 'OFF'}</span>
                </label>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <label className="block">
                  <span className="text-gold-300 block mb-1">Position</span>
                  <select
                    value={studio.galleryWatermark.position}
                    onChange={(e) => studio.setGalleryWatermark({ ...studio.galleryWatermark, position: e.target.value as 'right_top' | 'bottom_right' | 'center' | 'custom' })}
                    className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory"
                  >
                    <option value="right_top">Right Top</option>
                    <option value="bottom_right">Bottom Right</option>
                    <option value="center">Center</option>
                    <option value="custom">Custom X/Y</option>
                  </select>
                </label>
                <Input label="Size (%)" type="number" value={String(studio.galleryWatermark.size_pct)} onChange={(v) => studio.setGalleryWatermark({ ...studio.galleryWatermark, size_pct: Math.min(60, Math.max(8, Number(v) || 18)) })} />
                <Input label="Opacity (0.1–1)" type="number" value={String(studio.galleryWatermark.opacity)} onChange={(v) => studio.setGalleryWatermark({ ...studio.galleryWatermark, opacity: Math.min(1, Math.max(0.1, Number(v) || 0.45)) })} />
                <div className="grid grid-cols-2 gap-1.5">
                  <Input label="X %" type="number" value={String(studio.galleryWatermark.x_pct)} onChange={(v) => studio.setGalleryWatermark({ ...studio.galleryWatermark, x_pct: Math.min(100, Math.max(0, Number(v) || 88)) })} />
                  <Input label="Y %" type="number" value={String(studio.galleryWatermark.y_pct)} onChange={(v) => studio.setGalleryWatermark({ ...studio.galleryWatermark, y_pct: Math.min(100, Math.max(0, Number(v) || 12)) })} />
                </div>
              </div>
            </div>

            {/* Seasonal Monthly Effects Control */}
            <div className="editorial-card rounded-2xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif text-xl text-gold-300">Seasonal Monthly Effects (මාස 12 Effect පාලනය)</h3>
                  <p className="text-xs text-mist mt-0.5">
                    Auto mode turns ON each month&apos;s theme on the 1st and OFF at month end (Asia/Colombo).
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['auto', 'on', 'off'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => studio.setSeasonal({ ...studio.seasonal, mode: m })}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase border transition-colors ${
                        studio.seasonal.mode === m
                          ? 'bg-gold-400 text-navy-950 border-gold-300'
                          : 'bg-navy-950/60 text-mist border-white/15 hover:text-ivory'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2 border-t border-white/10">
                <label className="text-xs text-gold-300 shrink-0">Preview / Lock Month (when ON):</label>
                <select
                  value={studio.seasonal.preview_month ?? ''}
                  onChange={(e) =>
                    studio.setSeasonal({
                      ...studio.seasonal,
                      preview_month: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-xs text-ivory"
                >
                  <option value="">Current Month (Auto)</option>
                  {Object.entries(SEASONAL_MONTH_LABELS).map(([num, info]) => (
                    <option key={num} value={num}>
                      {num} — {info.en} ({info.effect})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="editorial-card rounded-2xl p-6 text-xs sm:text-sm text-mist space-y-2">
              <p className="text-gold-300 font-semibold">Supabase Free Plan Storage Note</p>
              <p>
                Supabase Free includes <strong>1 GB Storage</strong>, <strong>500 MB DB</strong>, and{' '}
                <strong>5 GB egress</strong>. Client albums default to <strong>14 days</strong> (recommended 7–14 days).
                Remember to manually delete expired album objects to free up storage.
              </p>
            </div>
          </div>
        )}

        {/* TAB: BOOKINGS CRUD */}
        {tab === 'bookings' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="font-serif text-2xl text-ivory">Bookings & Inquiries</h2>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={exportBookingsPdf}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-gold-400/40 bg-gold-400/15 text-gold-300 text-xs font-semibold hover:bg-gold-400/25"
                >
                  <Printer className="w-3.5 h-3.5" /> Export PDF
                </button>
                <button
                  type="button"
                  onClick={exportBookingsCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-white/20 bg-navy-900 text-ivory/85 text-xs font-medium hover:bg-white/10"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </button>
                <button
                  type="button"
                  onClick={() =>
                  setEditingBooking({
                    id: '',
                    reference_code: generateReferenceCode(),
                    client_name: '',
                    phone: '',
                    event_type: 'Wedding Day',
                    event_date: getColomboToday(),
                    start_time: '08:00',
                    duration: 'Full Day',
                    location: '',
                    venue_type: 'Hotel / Indoor',
                    services: ['Photography'],
                    status: 'new',
                    total_amount: 0,
                    payments: [],
                    created_at: new Date().toISOString(),
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gold-400 text-navy-950 text-xs font-semibold"
              >
                <Plus className="w-4 h-4" /> Add Booking
                </button>
              </div>
            </div>

            {studio.bookings.length === 0 ? (
              <div className="editorial-card rounded-2xl p-10 text-center text-sm text-mist">
                No bookings or inquiries yet. Public form submissions and manually added bookings appear here.
              </div>
            ) : (
              <div className="grid gap-4">
                {studio.bookings.map((b) => {
                  const paid = b.payments.reduce((s, p) => s + p.amount, 0);
                  const balance = Math.max(0, b.total_amount - paid);
                  const cd = getCountdownBadge(b.event_date);
                  return (
                    <div key={b.id} className="editorial-card rounded-2xl p-5 flex flex-col md:flex-row justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs text-gold-400">{b.reference_code}</span>
                          <span className="px-2.5 py-0.5 rounded-full bg-gold-400/15 text-gold-300 text-[11px] uppercase font-semibold">
                            {b.status}
                          </span>
                          {cd && (
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${cd.cls}`}>
                              <Clock className="w-2.5 h-2.5" />
                              {cd.label}
                            </span>
                          )}
                        </div>
                        <p className="font-serif text-lg text-ivory">{b.client_name}</p>
                        <p className="text-xs text-mist">{b.event_type}{b.package_tier ? ` · ${b.package_tier}` : ''} · {b.event_date} · {b.location} · {b.phone}</p>
                        <p className="text-xs text-ivory/80">
                          Total: <strong>{formatLKR(b.total_amount)}</strong> · Paid:{' '}
                          <span className="text-emerald-300">{formatLKR(paid)}</span> · Balance:{' '}
                          <span className="text-amber-300">{formatLKR(balance)}</span>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 self-start">
                        <a
                          href={buildWhatsAppUrl(
                            b.phone,
                            `Hello ${b.client_name}! Regarding your XPYLORA Production booking (${b.reference_code}) on ${b.event_date} at ${b.location}.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-lg bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                          title="Open WhatsApp Draft"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                        <a
                          href={buildWhatsAppUrl(
                            b.phone,
                            balance > 0
                              ? `Hello ${b.client_name}! Friendly reminder from XPYLORA Production regarding your ${b.event_type} (${b.reference_code}) on ${b.event_date}. Pending balance is ${formatLKR(balance)}. Please let us know when convenient. Thank you!`
                              : `Hello ${b.client_name}! Your XPYLORA Production event (${b.reference_code}) on ${b.event_date} at ${b.location} is coming up soon. We are excited to capture your moments!`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-lg bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
                          title="One-Click Payment Reminder / Countdown WhatsApp"
                        >
                          <BellRing className="w-4 h-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => openDarkBlueReceiptPdf(b)}
                          className="p-2 rounded-lg bg-sky-500/15 text-sky-300 hover:bg-sky-500/25"
                          title="Download Dark-Blue Payment Receipt PDF"
                        >
                          <FileDown className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => setEditingBooking(b)} className="p-2 rounded-lg bg-white/10 text-ivory hover:bg-white/20">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => studio.deleteBooking(b.id)} className="p-2 rounded-lg bg-red-500/15 text-red-300 hover:bg-red-500/25">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB: CALENDAR CRUD */}
        {tab === 'calendar' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="font-serif text-2xl text-ivory">Availability Calendar</h2>
              <button
                type="button"
                onClick={() =>
                  setEditingSlot({ id: '', event_date: getColomboToday(), slot: 'full_day', start_time: '08:00', end_time: '20:00', status: 'booked', private_note: '' })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gold-400 text-navy-950 text-xs font-semibold"
              >
                <Plus className="w-4 h-4" /> Add Slot
              </button>
            </div>
            <div className="grid gap-3">
              {studio.availability.length === 0 ? (
                <div className="editorial-card rounded-2xl p-8 text-center text-sm text-mist">No calendar slots added yet.</div>
              ) : (
                studio.availability.map((s) => (
                  <div key={s.id} className="editorial-card rounded-xl p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-ivory">{s.event_date} · <span className="text-gold-300 uppercase text-xs">{s.slot}</span>{s.start_time || s.end_time ? <span className="text-xs text-ivory/75 ml-2">({s.start_time || '--:--'} – {s.end_time || '--:--'})</span> : null}</p>
                      <p className="text-xs text-mist">Status: {s.status} {s.private_note ? `· Note: ${s.private_note}` : ''}</p>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setEditingSlot(s)} className="p-2 rounded-lg bg-white/10 text-ivory"><Pencil className="w-4 h-4" /></button>
                      <button type="button" onClick={() => studio.deleteAvailability(s.id)} className="p-2 rounded-lg bg-red-500/15 text-red-300"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB: PORTFOLIO CRUD */}
        {tab === 'portfolio' && (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <h2 className="font-serif text-2xl text-ivory">Portfolio Gallery</h2>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-emerald-400/50 bg-emerald-500/15 text-emerald-300 text-xs font-semibold cursor-pointer hover:bg-emerald-500/25">
                  <Upload className="w-4 h-4" />
                  <span>{batchBusy ? 'Uploading...' : 'Batch Upload (10+ Photos)'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={batchBusy}
                    onChange={handleBatchPortfolioUpload}
                    className="hidden"
                  />
                </label>
                <button
                type="button"
                onClick={() =>
                  setEditingPortfolio({
                    id: '',
                    title_en: '',
                    title_si: '',
                    category: 'wedding',
                    image_url: '',
                    alt_text: '',
                    sort_order: studio.portfolio.length + 1,
                    published: true,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gold-400 text-navy-950 text-xs font-semibold"
              >
                <Plus className="w-4 h-4" /> Add Photo
              </button>
              </div>
            </div>
            {batchStatus && (
              <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-xs text-emerald-200">{batchStatus}</div>
            )}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {studio.portfolio.map((p) => (
                <div key={p.id} className="editorial-card rounded-2xl overflow-hidden flex flex-col">
                  <img src={p.image_url} alt={p.alt_text} className="w-full h-44 object-cover object-top" />
                  <div className="p-4 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ivory truncate">{p.title_en}</p>
                      <p className="text-xs text-gold-400">{p.category} · {p.published ? 'Published' : 'Hidden'}</p>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button type="button" onClick={() => setEditingPortfolio(p)} className="p-2 rounded-lg bg-white/10 text-ivory"><Pencil className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => studio.deletePortfolio(p.id)} className="p-2 rounded-lg bg-red-500/15 text-red-300"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: VIDEOS CRUD */}
        {tab === 'videos' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="font-serif text-2xl text-ivory">Films & Reels</h2>
              <button
                type="button"
                onClick={() =>
                  setEditingVideo({
                    id: '',
                    title: '',
                    category: 'Wedding',
                    platform: 'youtube',
                    url: '',
                    thumbnail_url: '',
                    sort_order: studio.videos.length + 1,
                    published: true,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gold-400 text-navy-950 text-xs font-semibold"
              >
                <Plus className="w-4 h-4" /> Add Video
              </button>
            </div>
            {studio.videos.length === 0 ? (
              <div className="editorial-card rounded-2xl p-8 text-center text-sm text-mist">No videos added yet.</div>
            ) : (
              <div className="grid gap-3">
                {studio.videos.map((v) => (
                  <div key={v.id} className="editorial-card rounded-xl p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-ivory">{v.title}</p>
                      <p className="text-xs text-mist">{v.platform} · {v.category} · {v.published ? 'Published' : 'Hidden'}</p>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setEditingVideo(v)} className="p-2 rounded-lg bg-white/10 text-ivory"><Pencil className="w-4 h-4" /></button>
                      <button type="button" onClick={() => studio.deleteVideo(v.id)} className="p-2 rounded-lg bg-red-500/15 text-red-300"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: OFFERS CRUD */}
        {tab === 'offers' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="font-serif text-2xl text-ivory">Offers & Announcements</h2>
              <button
                type="button"
                onClick={() =>
                  setEditingOffer({
                    id: '',
                    title_en: '',
                    title_si: '',
                    description_en: '',
                    description_si: '',
                    highlight_tag: 'Special Offer',
                    start_date: getColomboToday(),
                    end_date: '',
                    show_banner: true,
                    published: true,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gold-400 text-navy-950 text-xs font-semibold"
              >
                <Plus className="w-4 h-4" /> Add Offer
              </button>
            </div>
            {studio.offers.length === 0 ? (
              <div className="editorial-card rounded-2xl p-8 text-center text-sm text-mist">No offers added yet. Published offers appear automatically on the home page until expired.</div>
            ) : (
              <div className="grid gap-3">
                {studio.offers.map((o) => (
                  <div key={o.id} className="editorial-card rounded-xl p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-ivory">{o.title_en || o.title_si}</p>
                      <p className="text-xs text-mist">{o.published ? 'Published' : 'Hidden'} {o.end_date ? `· Ends ${o.end_date}` : ''}</p>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setEditingOffer(o)} className="p-2 rounded-lg bg-white/10 text-ivory"><Pencil className="w-4 h-4" /></button>
                      <button type="button" onClick={() => studio.deleteOffer(o.id)} className="p-2 rounded-lg bg-red-500/15 text-red-300"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: CREW CRUD */}
        {tab === 'crew' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="font-serif text-2xl text-ivory">Crew & Leadership</h2>
              <button
                type="button"
                onClick={() =>
                  setEditingCrew({
                    id: '',
                    name: '',
                    title_en: '',
                    title_si: '',
                    roles: [],
                    bio_en: '',
                    bio_si: '',
                    photo_url: '',
                    phone: '',
                    instagram: '',
                    sort_order: studio.crew.length + 1,
                    published: true,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gold-400 text-navy-950 text-xs font-semibold"
              >
                <Plus className="w-4 h-4" /> Add Member
              </button>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {studio.crew.map((c) => (
                <div key={c.id} className="editorial-card rounded-2xl p-4 flex items-center gap-4">
                  {c.photo_url && <img src={c.photo_url} alt={c.name} className="w-16 h-16 rounded-xl object-cover object-top shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <p className="font-serif text-lg text-ivory truncate">{c.name}</p>
                    <p className="text-xs text-gold-300 truncate">{c.title_en}</p>
                    <p className="text-xs text-mist">{c.published ? 'Visible publicly' : 'Hidden'}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => setEditingCrew(c)} className="p-2 rounded-lg bg-white/10 text-ivory"><Pencil className="w-4 h-4" /></button>
                    <button type="button" onClick={() => studio.deleteCrew(c.id)} className="p-2 rounded-lg bg-red-500/15 text-red-300"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: REVIEWS CRUD */}
        {tab === 'reviews' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="font-serif text-2xl text-ivory">Reviews Moderation</h2>
              <button
                type="button"
                onClick={() =>
                  setEditingReview({
                    id: '',
                    client_name: '',
                    event_type: 'Wedding Day',
                    rating: 5,
                    comment: '',
                    source: 'manual',
                    approved: false,
                    created_at: new Date().toISOString(),
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gold-400 text-navy-950 text-xs font-semibold"
              >
                <Plus className="w-4 h-4" /> Add Review
              </button>
            </div>
            <div className="editorial-card rounded-2xl p-5 space-y-3 border border-gold-400/25">
              <div className="flex items-center gap-2 text-gold-300">
                <Link2 className="w-4 h-4" />
                <h3 className="font-serif text-lg">Send a Verified Review Link</h3>
              </div>
              <p className="text-xs text-mist">Creates a one-time link &amp; opens WhatsApp. Submitted reviews wait for your approval and receive a ✓ Verified Client badge.</p>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <Input label="Client Name *" value={inviteForm.name} onChange={(v) => setInviteForm({ ...inviteForm, name: v })} />
                <Input label="WhatsApp (10 digits) *" value={inviteForm.phone} onChange={(v) => setInviteForm({ ...inviteForm, phone: sanitizeSriLankanPhoneInput(v) })} />
                <Input label="Event Type" value={inviteForm.eventType} onChange={(v) => setInviteForm({ ...inviteForm, eventType: v })} />
                <Input label="Venue (Optional)" value={inviteForm.venue} onChange={(v) => setInviteForm({ ...inviteForm, venue: v })} />
              </div>
              <button type="button" onClick={handleCreateVerifiedReviewLink} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gold-400 text-navy-950 text-xs font-semibold hover:bg-gold-300">
                <MessageCircle className="w-3.5 h-3.5" /> Create Link &amp; Open WhatsApp
              </button>
            </div>
            {studio.reviews.length === 0 ? (
              <div className="editorial-card rounded-2xl p-8 text-center text-sm text-mist">No reviews yet. Only approved genuine reviews appear publicly.</div>
            ) : (
              <div className="grid gap-3">
                {studio.reviews.map((r) => (
                  <div key={r.id} className="editorial-card rounded-xl p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-ivory">{r.client_name} · {r.rating}★</p>
                      <p className="text-xs text-mist">{r.comment}</p>
                      <p className="text-[11px] text-gold-400 mt-1">{r.approved ? 'Approved' : 'Pending Approval'} · {r.source}</p>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setEditingReview(r)} className="p-2 rounded-lg bg-white/10 text-ivory"><Pencil className="w-4 h-4" /></button>
                      <button type="button" onClick={() => studio.deleteReview(r.id)} className="p-2 rounded-lg bg-red-500/15 text-red-300"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: QUOTES CRUD */}
        {tab === 'quotes' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="font-serif text-2xl text-ivory">Private Quotations</h2>
              <button
                type="button"
                onClick={() =>
                  setEditingQuote({
                    id: '',
                    quote_number: `QT-${Date.now().toString().slice(-5)}`,
                    client_name: '',
                    client_phone: '',
                    event_type: 'Wedding Day',
                    event_date: getColomboToday(),
                    venue: '',
                    coverage_hours: '8–10 Hours',
                    version: 1,
                    status: 'draft',
                    valid_until: '',
                    lines: [{ id: makeId('ln'), description: 'Photography & Cinematography Coverage', qty: 1, unit_price: 95000 }],
                    discount: 0,
                    notes: '30% advance required to confirm the event date. Final terms confirmed via WhatsApp.',
                    created_at: new Date().toISOString(),
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gold-400 text-navy-950 text-xs font-semibold"
              >
                <Plus className="w-4 h-4" /> New Quotation
              </button>
            </div>
            {studio.quotes.length === 0 ? (
              <div className="editorial-card rounded-2xl p-8 text-center text-sm text-mist">No quotations created yet.</div>
            ) : (
              <div className="grid gap-3">
                {studio.quotes.map((q) => {
                  const total = Math.max(0, q.lines.reduce((s, l) => s + l.qty * l.unit_price, 0) - q.discount);
                  return (
                    <div key={q.id} className="editorial-card rounded-xl p-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-mono text-xs text-gold-400">{q.quote_number} (v{q.version}) · {q.status}</p>
                        <p className="font-medium text-ivory">{q.client_name} — {formatLKR(total)}</p>
                        <p className="text-xs text-mist">{q.event_type} · {q.event_date}</p>
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => openDarkBlueQuotePdf(q, 'QUOTATION')} className="p-2 rounded-lg bg-gold-400/20 text-gold-300" title="Dark-Blue Quotation PDF"><Printer className="w-4 h-4" /></button>
                        <button type="button" onClick={() => openDarkBlueQuotePdf(q, 'INVOICE')} className="px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 text-[11px] font-semibold" title="Dark-Blue Invoice PDF">INV</button>
                        <button type="button" onClick={() => setEditingQuote(q)} className="p-2 rounded-lg bg-white/10 text-ivory"><Pencil className="w-4 h-4" /></button>
                        <button type="button" onClick={() => studio.deleteQuote(q.id)} className="p-2 rounded-lg bg-red-500/15 text-red-300"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB: ALBUMS CRUD */}
        {tab === 'albums' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="font-serif text-2xl text-ivory">Private Client Albums</h2>
                <p className="text-xs text-mist">Default expiry: <strong>14 days</strong> (recommended 7–14 days for Supabase Free 1 GB storage).</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRawSelectedText('');
                  const exp = new Date();
                  exp.setDate(exp.getDate() + 14);
                  setEditingAlbum({
                    id: '',
                    slug: `XPY-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
                    title: '',
                    client_name: '',
                    event_date: getColomboToday(),
                    expiry_days: 14,
                    expires_at: exp.toISOString().slice(0, 10),
                    selection_cap: 150,
                    downloads_allowed: true,
                    selection_open: true,
                    asset_count: 0,
                    estimated_mb: 0,
                    status: 'active',
                  });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gold-400 text-navy-950 text-xs font-semibold"
              >
                <Plus className="w-4 h-4" /> Create Album
              </button>
            </div>
            {studio.albums.length === 0 ? (
              <div className="editorial-card rounded-2xl p-8 text-center text-sm text-mist">No client albums created yet.</div>
            ) : (
              <div className="grid gap-3">
                {studio.albums.map((a) => (
                  <div key={a.id} className="editorial-card rounded-xl p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-xs text-gold-400">{a.slug} · {a.status.toUpperCase()}</p>
                      <p className="font-medium text-ivory">{a.title} ({a.client_name})</p>
                      <p className="text-xs text-mist">Expires: {a.expires_at} ({a.expiry_days}d) · Selected: {new Set(a.selected_filenames || []).size} unique / Cap: {a.selection_cap} · ~{a.estimated_mb} MB</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => shareSelectedWhatsApp(a)}
                        className="p-2 rounded-lg bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                        title="Send Selected List via WhatsApp"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => printSelectedPdf(a)}
                        className="p-2 rounded-lg bg-sky-500/15 text-sky-300 hover:bg-sky-500/25"
                        title="Print / Save Selected List as PDF"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadSelectedTxt(a)}
                        className="p-2 rounded-lg bg-gold-400/20 text-gold-300 hover:bg-gold-400/30"
                        title="Download Selected Filenames (.txt, no duplicates)"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRawSelectedText((a.selected_filenames || []).join('\n'));
                          setEditingAlbum(a);
                        }}
                        className="p-2 rounded-lg bg-white/10 text-ivory"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => studio.deleteAlbum(a.id)} className="p-2 rounded-lg bg-red-500/15 text-red-300"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: EQUIPMENT & CREW CHECKLIST */}
        {tab === 'equipment' && (
          <div className="space-y-4">
            <h2 className="font-serif text-2xl text-ivory">Equipment &amp; Crew Checklist</h2>
            <div className="editorial-card rounded-2xl p-5 grid sm:grid-cols-4 gap-3 text-xs items-end">
              <Input label="Gear / Item Name" value={newEq.name} onChange={(v) => setNewEq({ ...newEq, name: v })} />
              <label className="block">
                <span className="text-gold-300 block mb-1">Category</span>
                <select value={newEq.category} onChange={(e) => setNewEq({ ...newEq, category: e.target.value as any })} className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory">
                  {['Camera', 'Lens', 'Drone', 'Lighting', 'Live / OBS', 'Audio', 'Other'].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <Input label="Assigned To" value={newEq.assigned_to} onChange={(v) => setNewEq({ ...newEq, assigned_to: v })} />
              <button
                type="button"
                onClick={() => {
                  if (!newEq.name.trim()) return;
                  studio.upsertEquipment({ id: makeId('eq'), name: newEq.name.trim(), category: newEq.category, quantity: 1, assigned_to: newEq.assigned_to, ready: true });
                  setNewEq({ name: '', category: 'Camera', quantity: 1, assigned_to: '' });
                }}
                className="py-2.5 px-4 rounded-full bg-gold-400 text-navy-950 font-semibold text-xs hover:bg-gold-300"
              >
                + Add Item
              </button>
            </div>
            <div className="grid gap-2.5">
              {studio.equipment.length === 0 && (
                <div className="editorial-card rounded-xl p-6 text-center text-xs text-mist">
                  No equipment items yet. Add your gear above to build your shoot checklist.
                </div>
              )}
              {studio.equipment.map((item) => (
                <div key={item.id} className="editorial-card rounded-xl p-4 flex items-center justify-between gap-4 text-xs">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => studio.upsertEquipment({ ...item, ready: !item.ready })}
                      className={`w-6 h-6 rounded-md border flex items-center justify-center ${item.ready ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300' : 'border-white/20 text-transparent'}`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <div>
                      <p className={`font-medium ${item.ready ? 'text-ivory' : 'text-mist'}`}>{item.name} <span className="text-gold-400 ml-1">({item.category})</span></p>
                      <p className="text-mist">{item.assigned_to || 'Unassigned'} · {item.ready ? 'Ready for Event' : 'Needs Check / Charging'}</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => studio.deleteEquipment(item.id)} className="p-2 rounded-lg bg-red-500/15 text-red-300"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: ACTIVITY LOG */}
        {tab === 'activity' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="font-serif text-2xl text-ivory">Activity Log</h2>
                <p className="text-xs text-mist">Tracks recent admin actions, uploads, exports, and edits.</p>
              </div>
              {studio.activityLog.length > 0 && (
                <button
                  type="button"
                  onClick={() => studio.clearActivityLog()}
                  className="px-3.5 py-2 rounded-full border border-red-400/30 bg-red-500/10 text-red-300 text-xs font-medium hover:bg-red-500/20"
                >
                  Clear Log
                </button>
              )}
            </div>
            {studio.activityLog.length === 0 ? (
              <div className="editorial-card rounded-2xl p-8 text-center text-sm text-mist">
                No activity recorded yet. Edits, uploads, and exports will appear here automatically.
              </div>
            ) : (
              <div className="editorial-card rounded-2xl divide-y divide-white/10 overflow-hidden">
                {studio.activityLog.map((entry) => (
                  <div key={entry.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="space-y-0.5">
                      <span className="inline-block px-2 py-0.5 rounded bg-gold-400/15 text-gold-300 font-semibold mr-2">
                        {entry.action}
                      </span>
                      <span className="text-ivory/90">{entry.detail}</span>
                    </div>
                    <div className="text-mist shrink-0 font-mono text-[11px]">
                      {entry.actor} · {new Date(entry.created_at).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: TEAM ACCESS */}
        {tab === 'team' && isOwner && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="font-serif text-2xl text-ivory">Team Access Approval</h2>
                <p className="text-xs text-mist">Only owner (<code>{OWNER_EMAIL}</code>) can approve or revoke staff accounts.</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setEditingTeam({
                    id: '',
                    email: '',
                    display_name: '',
                    role: 'staff',
                    status: 'pending',
                    updated_at: getColomboToday(),
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gold-400 text-navy-950 text-xs font-semibold"
              >
                <Plus className="w-4 h-4" /> Add Staff
              </button>
            </div>
            <div className="grid gap-3">
              {studio.teamAccess.map((m) => (
                <div key={m.id} className="editorial-card rounded-xl p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium text-ivory">{m.display_name} <span className="text-xs text-gold-400 uppercase ml-2">{m.role}</span></p>
                    <p className="text-xs text-mist">{m.email} · Status: {m.status}</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setEditingTeam(m)} className="p-2 rounded-lg bg-white/10 text-ivory"><Pencil className="w-4 h-4" /></button>
                    {m.role !== 'owner' && (
                      <button type="button" onClick={() => studio.deleteTeamAccess(m.id)} className="p-2 rounded-lg bg-red-500/15 text-red-300"><Trash2 className="w-4 h-4" /></button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* MODALS */}
      {editingBooking && (
        <Modal title="Edit Booking" onClose={() => setEditingBooking(null)}>
          <div className="space-y-3 text-xs">
            <Input label="Client Name" value={editingBooking.client_name} onChange={(v) => setEditingBooking({ ...editingBooking, client_name: v })} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Phone (10 digits, 0–9)" value={editingBooking.phone} onChange={(v) => setEditingBooking({ ...editingBooking, phone: sanitizeSriLankanPhoneInput(v) })} />
              <Input label="Event Date" type="date" value={editingBooking.event_date} onChange={(v) => setEditingBooking({ ...editingBooking, event_date: v })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Event Type" value={editingBooking.event_type} onChange={(v) => setEditingBooking({ ...editingBooking, event_type: v })} />
              <Input label="Location" value={editingBooking.location} onChange={(v) => setEditingBooking({ ...editingBooking, location: v })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-gold-300 block mb-1">Status</span>
                <select
                  value={editingBooking.status}
                  onChange={(e) => setEditingBooking({ ...editingBooking, status: e.target.value as BookingStatus })}
                  className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory"
                >
                  {['new', 'contacted', 'quoted', 'confirmed', 'completed', 'cancelled'].map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </label>
              <Input
                label="Total Amount (LKR)"
                type="number"
                value={String(editingBooking.total_amount)}
                onChange={(v) => setEditingBooking({ ...editingBooking, total_amount: Number(v) || 0 })}
              />
            </div>

            {/* Payment Ledger */}
            <div className="pt-3 border-t border-white/10 space-y-2">
              <p className="text-gold-300 font-semibold">Payments Received</p>
              {editingBooking.payments.map((p) => (
                <div key={p.id} className="flex justify-between items-center bg-navy-950/60 px-3 py-2 rounded-lg">
                  <span>{formatLKR(p.amount)} · {p.received_date} ({p.note})</span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingBooking({
                        ...editingBooking,
                        payments: editingBooking.payments.filter((x) => x.id !== p.id),
                      })
                    }
                    className="text-red-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="Amount"
                  value={newPayment.amount}
                  onChange={(e) => setNewPayment({ ...newPayment, amount: e.target.value })}
                  className="w-28 rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory"
                />
                <input
                  type="text"
                  placeholder="Note (e.g. Advance)"
                  value={newPayment.note}
                  onChange={(e) => setNewPayment({ ...newPayment, note: e.target.value })}
                  className="flex-1 rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory"
                />
                <button
                  type="button"
                  onClick={() => {
                    const amt = Number(newPayment.amount);
                    if (amt > 0) {
                      setEditingBooking({
                        ...editingBooking,
                        payments: [
                          ...editingBooking.payments,
                          { id: makeId('pay'), booking_id: editingBooking.id, amount: amt, received_date: getColomboToday(), note: newPayment.note || 'Payment' },
                        ],
                      });
                      setNewPayment({ amount: '', note: '' });
                    }
                  }}
                  className="px-3 rounded-lg bg-gold-400/20 text-gold-300 font-semibold"
                >
                  + Add
                </button>
              </div>
            </div>

            <SaveButton onClick={() => { studio.upsertBooking(editingBooking); studio.logActivity('Save Booking', `${editingBooking.reference_code} — ${editingBooking.client_name}`, authEmail || 'Owner'); setEditingBooking(null); }} />
          </div>
        </Modal>
      )}

      {editingSlot && (
        <Modal title="Availability Slot" onClose={() => setEditingSlot(null)}>
          <div className="space-y-3 text-xs">
            <Input label="Date (Asia/Colombo)" type="date" value={editingSlot.event_date} onChange={(v) => setEditingSlot({ ...editingSlot, event_date: v })} />
            <label className="block">
              <span className="text-gold-300 block mb-1">Slot Preset</span>
              <select
                value={editingSlot.slot}
                onChange={(e) => {
                  const val = e.target.value as SlotType;
                  const preset =
                    val === 'morning'
                      ? { start_time: '08:00', end_time: '13:00' }
                      : val === 'evening'
                      ? { start_time: '14:00', end_time: '20:00' }
                      : val === 'full_day'
                      ? { start_time: '08:00', end_time: '22:00' }
                      : {};
                  setEditingSlot({ ...editingSlot, slot: val, ...preset });
                }}
                className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory"
              >
                <option value="morning">Morning (08:00–13:00)</option>
                <option value="evening">Evening (14:00–20:00)</option>
                <option value="full_day">Full Day</option>
                <option value="custom">Custom Time (Start – End)</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Start Time (Clock)"
                type="time"
                value={editingSlot.start_time || ''}
                onChange={(v) => setEditingSlot({ ...editingSlot, start_time: v, slot: 'custom' })}
              />
              <Input
                label="End Time (Clock)"
                type="time"
                value={editingSlot.end_time || ''}
                onChange={(v) => setEditingSlot({ ...editingSlot, end_time: v, slot: 'custom' })}
              />
            </div>
            <label className="block">
              <span className="text-gold-300 block mb-1">Status</span>
              <select value={editingSlot.status} onChange={(e) => setEditingSlot({ ...editingSlot, status: e.target.value as SlotStatus })} className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory">
                <option value="available">Available</option>
                <option value="booked">Booked</option>
                <option value="tentative">Tentative</option>
                <option value="unavailable">Unavailable</option>
              </select>
            </label>
            <Input label="Private Note (never public)" value={editingSlot.private_note || ''} onChange={(v) => setEditingSlot({ ...editingSlot, private_note: v })} />
            <SaveButton onClick={() => { studio.upsertAvailability(editingSlot); setEditingSlot(null); }} />
          </div>
        </Modal>
      )}

      {editingPortfolio && (
        <Modal title="Portfolio Item" onClose={() => { setTranslateError(''); setEditingPortfolio(null); }}>
          <div className="space-y-3 text-xs">
            <TranslateRow
              busy={translatingKey === 'pf_en'}
              label="EN → සිංහල"
              onClick={() =>
                runTranslate('pf_en', editingPortfolio.title_en, 'en', 'si', (res) =>
                  setEditingPortfolio({ ...editingPortfolio, title_si: res })
                )
              }
              busyReverse={translatingKey === 'pf_si'}
              onReverse={() =>
                runTranslate('pf_si', editingPortfolio.title_si, 'si', 'en', (res) =>
                  setEditingPortfolio({ ...editingPortfolio, title_en: res })
                )
              }
              error={translateError}
            />
            <Input label="Title (English)" value={editingPortfolio.title_en} onChange={(v) => setEditingPortfolio({ ...editingPortfolio, title_en: v })} />
            <Input label="Title (Sinhala)" value={editingPortfolio.title_si} onChange={(v) => setEditingPortfolio({ ...editingPortfolio, title_si: v })} />
            <label className="block">
              <span className="text-gold-300 block mb-1">Category</span>
              <select value={editingPortfolio.category} onChange={(e) => setEditingPortfolio({ ...editingPortfolio, category: e.target.value as PortfolioCategory })} className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory">
                {['wedding', 'preshoot', 'engagement', 'homecoming', 'cultural', 'religious', 'drone', 'bts', 'birthday', 'corporate', 'music_video', 'live'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <ImageUploadField
              label="Portfolio Photo (Supabase Upload + Auto Compress)"
              folder="portfolio"
              maxLimitKB={500}
              maxWidth={1400}
              value={editingPortfolio.image_url}
              onChange={(v) => setEditingPortfolio({ ...editingPortfolio, image_url: v })}
              onUploaded={(info) => studio.logActivity('Upload Image', `Portfolio photo (${info.source})`, authEmail || 'Owner')}
            />
            <Input label="Custom Category Name (Optional — overrides dropdown)" value={editingPortfolio.custom_category || ''} onChange={(v) => setEditingPortfolio({ ...editingPortfolio, custom_category: v })} />
            <Input label="Alt Text" value={editingPortfolio.alt_text} onChange={(v) => setEditingPortfolio({ ...editingPortfolio, alt_text: v })} />
            <label className="flex items-center gap-2 text-ivory">
              <input type="checkbox" checked={editingPortfolio.published} onChange={(e) => setEditingPortfolio({ ...editingPortfolio, published: e.target.checked })} className="accent-gold-400" />
              <span>Published publicly</span>
            </label>
            <SaveButton onClick={() => { studio.upsertPortfolio(editingPortfolio); studio.logActivity('Save Portfolio', editingPortfolio.title_en || 'Untitled', authEmail || 'Owner'); setEditingPortfolio(null); }} />
          </div>
        </Modal>
      )}

      {editingVideo && (
        <Modal title="Video / Reel" onClose={() => setEditingVideo(null)}>
          <div className="space-y-3 text-xs">
            <div className="grid sm:grid-cols-2 gap-3">
              <Input label="Title (English)" value={editingVideo.title} onChange={(v) => setEditingVideo({ ...editingVideo, title: v })} />
              <Input label="Title (Sinhala)" value={editingVideo.title_si || ''} onChange={(v) => setEditingVideo({ ...editingVideo, title_si: v })} />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="text-gold-300 block mb-1">Category</span>
                <select
                  value={editingVideo.category}
                  onChange={(e) => setEditingVideo({ ...editingVideo, category: e.target.value })}
                  className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory"
                >
                  {['Wedding', 'Pre-Shoot', 'Homecoming', 'Engagement', 'Cultural', 'Religious / Katina', 'Birthday', 'Corporate', 'Live Broadcast', 'Drone Aerial', 'Music Video'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
              <Input
                label="Custom Category (Optional — overrides dropdown)"
                value={editingVideo.custom_category || ''}
                onChange={(v) => setEditingVideo({ ...editingVideo, custom_category: v })}
              />
            </div>
            <div className="p-3 rounded-xl bg-navy-950/60 border border-gold-400/20 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-gold-300 font-medium">Description (EN / SI)</span>
                <button
                  type="button"
                  onClick={() => {
                    const idea = editingVideo.title_si || editingVideo.title || editingVideo.custom_category || editingVideo.category;
                    const gen = generateEventDescription({
                      prompt: idea,
                      category: editingVideo.custom_category || editingVideo.category,
                      eventDate: editingVideo.event_date,
                    });
                    setEditingVideo({
                      ...editingVideo,
                      title_si: editingVideo.title_si || gen.title_si,
                      title: editingVideo.title || gen.title_en,
                      description_si: gen.description_si,
                      description_en: gen.description_en,
                    });
                  }}
                  className="px-3 py-1 rounded-full bg-gold-400/20 border border-gold-400/40 text-gold-300 text-[11px] font-semibold hover:bg-gold-400/30"
                >
                  ✨ Auto Generate Description (Free)
                </button>
              </div>
              <textarea
                rows={2}
                placeholder="Description (English) — or click Auto Generate above"
                value={editingVideo.description_en || ''}
                onChange={(e) => setEditingVideo({ ...editingVideo, description_en: e.target.value })}
                className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory text-xs focus:border-gold-400 focus:outline-none"
              />
              <textarea
                rows={3}
                placeholder="විස්තරය (සිංහල) — කෙටි නමක් ගහලා Auto Generate ඔබන්න"
                value={editingVideo.description_si || ''}
                onChange={(e) => setEditingVideo({ ...editingVideo, description_si: e.target.value })}
                className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory text-xs focus:border-gold-400 focus:outline-none"
              />
            </div>
            <label className="block">
              <span className="text-gold-300 block mb-1">Platform</span>
              <select value={editingVideo.platform} onChange={(e) => setEditingVideo({ ...editingVideo, platform: e.target.value as VideoItem['platform'] })} className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory">
                <option value="youtube">YouTube</option>
                <option value="facebook">Facebook</option>
                <option value="tiktok">TikTok</option>
                <option value="instagram">Instagram</option>
                <option value="drive">Google Drive (Auto-Embed)</option>
                <option value="direct">Direct Video (.mp4 / .webm)</option>
              </select>
            </label>
            <label className="block">
              <span className="text-gold-300 block mb-1">Video Format / Size</span>
              <select
                value={editingVideo.aspect_ratio || detectVideoAspectRatio(editingVideo.url)}
                onChange={(e) => setEditingVideo({ ...editingVideo, aspect_ratio: e.target.value as '9:16' | '16:9' })}
                className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory"
              >
                <option value="9:16">9:16 Vertical (Reels / Shorts / TikTok)</option>
                <option value="16:9">16:9 Widescreen (YouTube Long / Full Films)</option>
              </select>
            </label>
            <Input
              label="Video Link (YouTube, TikTok, IG, FB, Google Drive, or .mp4)"
              value={editingVideo.url}
              onChange={(v) => {
                const detected = detectVideoPlatform(v);
                const autoThumb = detected === 'youtube' ? extractYouTubeThumbnail(v) : null;
                setEditingVideo({
                  ...editingVideo,
                  url: v,
                  platform: v.trim() ? detected : editingVideo.platform,
                  aspect_ratio: v.trim() ? detectVideoAspectRatio(v) : (editingVideo.aspect_ratio || '9:16'),
                  thumbnail_url: autoThumb && !editingVideo.thumbnail_url ? autoThumb : editingVideo.thumbnail_url,
                });
              }}
            />
            {editingVideo.url.trim() && (
              <p className="text-[11px] text-emerald-300">
                ✓ Auto-detected platform: <strong className="uppercase">{editingVideo.platform}</strong>
                {editingVideo.platform === 'drive' ? ' (Google Drive link will auto-embed inside the website player!)' : ''}
              </p>
            )}
            <div className="space-y-2 p-3 rounded-xl bg-navy-950/60 border border-gold-400/25">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-gold-300 font-medium">Thumbnail Image</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const yt = extractYouTubeThumbnail(editingVideo.url);
                      if (yt) setEditingVideo({ ...editingVideo, thumbnail_url: yt });
                    }}
                    className="px-2.5 py-1 rounded-full bg-red-500/15 border border-red-400/30 text-red-300 text-[11px] hover:bg-red-500/25"
                  >
                    Auto YouTube
                  </button>
                  <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gold-400/20 border border-gold-400/40 text-gold-300 text-[11px] cursor-pointer hover:bg-gold-400/30">
                    <Upload className="w-3 h-3" />
                    <span>Upload Image</span>
                    <input type="file" accept="image/*" onChange={handleVideoThumbUpload} className="hidden" />
                  </label>
                </div>
              </div>
              {editingVideo.thumbnail_url && (
                <img
                  src={editingVideo.thumbnail_url}
                  alt="Thumbnail preview"
                  className="w-full h-36 object-cover rounded-lg border border-white/10"
                />
              )}
              <Input
                label="Or paste Thumbnail URL"
                value={editingVideo.thumbnail_url}
                onChange={(v) => setEditingVideo({ ...editingVideo, thumbnail_url: v })}
              />
            </div>
            <Input label="Category" value={editingVideo.category} onChange={(v) => setEditingVideo({ ...editingVideo, category: v })} />
            <label className="flex items-center gap-2 text-ivory">
              <input type="checkbox" checked={editingVideo.published} onChange={(e) => setEditingVideo({ ...editingVideo, published: e.target.checked })} className="accent-gold-400" />
              <span>Published publicly</span>
            </label>
            <SaveButton onClick={() => { studio.upsertVideo(editingVideo); studio.logActivity('Save Video', editingVideo.title || 'Untitled', authEmail || 'Owner'); setEditingVideo(null); }} />
          </div>
        </Modal>
      )}

      {editingOffer && (
        <Modal title="Offer / Announcement" onClose={() => { setTranslateError(''); setEditingOffer(null); }}>
          <div className="space-y-3 text-xs">
            <TranslateRow
              busy={translatingKey === 'of_title_en'}
              label="Translate Title EN → SI"
              onClick={() =>
                runTranslate('of_title_en', editingOffer.title_en, 'en', 'si', (res) =>
                  setEditingOffer({ ...editingOffer, title_si: res })
                )
              }
              busyReverse={translatingKey === 'of_title_si'}
              onReverse={() =>
                runTranslate('of_title_si', editingOffer.title_si, 'si', 'en', (res) =>
                  setEditingOffer({ ...editingOffer, title_en: res })
                )
              }
              error={translateError}
            />
            <Input label="Title (English)" value={editingOffer.title_en} onChange={(v) => setEditingOffer({ ...editingOffer, title_en: v })} />
            <Input label="Title (Sinhala)" value={editingOffer.title_si} onChange={(v) => setEditingOffer({ ...editingOffer, title_si: v })} />
            <TranslateRow
              busy={translatingKey === 'of_desc_en'}
              label="Translate Desc EN → SI"
              onClick={() =>
                runTranslate('of_desc_en', editingOffer.description_en, 'en', 'si', (res) =>
                  setEditingOffer({ ...editingOffer, description_si: res })
                )
              }
              busyReverse={translatingKey === 'of_desc_si'}
              onReverse={() =>
                runTranslate('of_desc_si', editingOffer.description_si, 'si', 'en', (res) =>
                  setEditingOffer({ ...editingOffer, description_en: res })
                )
              }
              error=""
            />
            <Input label="Description (English)" value={editingOffer.description_en} onChange={(v) => setEditingOffer({ ...editingOffer, description_en: v })} />
            <Input label="Description (Sinhala)" value={editingOffer.description_si} onChange={(v) => setEditingOffer({ ...editingOffer, description_si: v })} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Start Date" type="date" value={editingOffer.start_date || ''} onChange={(v) => setEditingOffer({ ...editingOffer, start_date: v })} />
              <Input label="End Date" type="date" value={editingOffer.end_date || ''} onChange={(v) => setEditingOffer({ ...editingOffer, end_date: v })} />
            </div>
            <Input label="Highlight Badge" value={editingOffer.highlight_tag || ''} onChange={(v) => setEditingOffer({ ...editingOffer, highlight_tag: v })} />
            <ImageUploadField
              label="Offer Banner Image (Optional)"
              folder="offers"
              maxLimitKB={450}
              maxWidth={1200}
              value={editingOffer.image_url || ''}
              onChange={(v) => setEditingOffer({ ...editingOffer, image_url: v })}
              onUploaded={(info) => studio.logActivity('Upload Image', `Offer banner (${info.source})`, authEmail || 'Owner')}
            />
            <label className="flex items-center gap-2 text-ivory">
              <input type="checkbox" checked={editingOffer.published} onChange={(e) => setEditingOffer({ ...editingOffer, published: e.target.checked })} className="accent-gold-400" />
              <span>Published publicly</span>
            </label>
            <SaveButton onClick={() => { studio.upsertOffer(editingOffer); studio.logActivity('Save Offer', editingOffer.title_en || editingOffer.title_si || 'Untitled', authEmail || 'Owner'); setEditingOffer(null); }} />
          </div>
        </Modal>
      )}

      {editingCrew && (
        <Modal title="Crew Member" onClose={() => { setTranslateError(''); setEditingCrew(null); }}>
          <div className="space-y-3 text-xs">
            <Input label="Name" value={editingCrew.name} onChange={(v) => setEditingCrew({ ...editingCrew, name: v })} />
            <TranslateRow
              busy={translatingKey === 'cr_t_en'}
              label="Title EN → SI"
              onClick={() =>
                runTranslate('cr_t_en', editingCrew.title_en, 'en', 'si', (res) =>
                  setEditingCrew({ ...editingCrew, title_si: res })
                )
              }
              busyReverse={translatingKey === 'cr_t_si'}
              onReverse={() =>
                runTranslate('cr_t_si', editingCrew.title_si, 'si', 'en', (res) =>
                  setEditingCrew({ ...editingCrew, title_en: res })
                )
              }
              error={translateError}
            />
            <Input label="Title (English)" value={editingCrew.title_en} onChange={(v) => setEditingCrew({ ...editingCrew, title_en: v })} />
            <Input label="Title (Sinhala)" value={editingCrew.title_si} onChange={(v) => setEditingCrew({ ...editingCrew, title_si: v })} />
            <Input label="Roles (comma-separated)" value={editingCrew.roles.join(', ')} onChange={(v) => setEditingCrew({ ...editingCrew, roles: v.split(',').map((s) => s.trim()).filter(Boolean) })} />
            <TranslateRow
              busy={translatingKey === 'cr_b_en'}
              label="Bio EN → SI"
              onClick={() =>
                runTranslate('cr_b_en', editingCrew.bio_en, 'en', 'si', (res) =>
                  setEditingCrew({ ...editingCrew, bio_si: res })
                )
              }
              busyReverse={translatingKey === 'cr_b_si'}
              onReverse={() =>
                runTranslate('cr_b_si', editingCrew.bio_si, 'si', 'en', (res) =>
                  setEditingCrew({ ...editingCrew, bio_en: res })
                )
              }
              error=""
            />
            <Input label="Bio (English)" value={editingCrew.bio_en} onChange={(v) => setEditingCrew({ ...editingCrew, bio_en: v })} />
            <Input label="Bio (Sinhala)" value={editingCrew.bio_si} onChange={(v) => setEditingCrew({ ...editingCrew, bio_si: v })} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Phone (Optional)" value={editingCrew.phone || ''} onChange={(v) => setEditingCrew({ ...editingCrew, phone: v })} />
              <Input label="Instagram Handle" value={editingCrew.instagram || ''} onChange={(v) => setEditingCrew({ ...editingCrew, instagram: v })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Facebook FULL URL (Paste https://www.facebook.com/...)" value={editingCrew.facebook || ''} onChange={(v) => setEditingCrew({ ...editingCrew, facebook: v })} />
              <Input label="TikTok Handle / URL (e.g. @thinula_nethsuka)" value={editingCrew.tiktok || ''} onChange={(v) => setEditingCrew({ ...editingCrew, tiktok: v })} />
            </div>
            <ImageUploadField
              label="Crew Member Photo"
              folder="crew"
              maxLimitKB={400}
              maxWidth={1000}
              value={editingCrew.photo_url || ''}
              onChange={(v) => setEditingCrew({ ...editingCrew, photo_url: v })}
              onUploaded={(info) => studio.logActivity('Upload Image', `Crew photo (${info.source})`, authEmail || 'Owner')}
            />
            <label className="flex items-center gap-2 text-ivory">
              <input type="checkbox" checked={editingCrew.published} onChange={(e) => setEditingCrew({ ...editingCrew, published: e.target.checked })} className="accent-gold-400" />
              <span>Visible publicly</span>
            </label>
            <SaveButton onClick={() => { studio.upsertCrew(editingCrew); studio.logActivity('Save Crew', editingCrew.name || 'Member', authEmail || 'Owner'); setEditingCrew(null); }} />
          </div>
        </Modal>
      )}

      {editingReview && (
        <Modal title="Client Review" onClose={() => setEditingReview(null)}>
          <div className="space-y-3 text-xs">
            <Input label="Client Name" value={editingReview.client_name} onChange={(v) => setEditingReview({ ...editingReview, client_name: v })} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Event Type" value={editingReview.event_type} onChange={(v) => setEditingReview({ ...editingReview, event_type: v })} />
              <Input label="Rating (1–5)" type="number" value={String(editingReview.rating)} onChange={(v) => setEditingReview({ ...editingReview, rating: Math.min(5, Math.max(1, Number(v) || 5)) })} />
            </div>
            <Input label="Review Comment" value={editingReview.comment} onChange={(v) => setEditingReview({ ...editingReview, comment: v })} />
            <label className="flex items-center gap-2 text-ivory">
              <input type="checkbox" checked={editingReview.approved} onChange={(e) => setEditingReview({ ...editingReview, approved: e.target.checked })} className="accent-gold-400" />
              <span>Approved for public display</span>
            </label>
            <label className="flex items-center gap-2 text-emerald-300">
              <input type="checkbox" checked={Boolean(editingReview.verified)} onChange={(e) => setEditingReview({ ...editingReview, verified: e.target.checked })} className="accent-emerald-400" />
              <span>✓ Verified Client Badge</span>
            </label>
            <label className="flex items-center gap-2 text-sky-300">
              <input
                type="checkbox"
                checked={editingReview.source === 'google'}
                onChange={(e) => setEditingReview({ ...editingReview, source: e.target.checked ? 'google' : 'manual' })}
                className="accent-sky-400"
              />
              <span>Google Review Badge (Posted on Google)</span>
            </label>
            <SaveButton onClick={() => { studio.upsertReview(editingReview); setEditingReview(null); }} />
          </div>
        </Modal>
      )}

      {editingQuote && (
        <Modal title="Quotation" onClose={() => setEditingQuote(null)}>
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <Input label="Client Name" value={editingQuote.client_name} onChange={(v) => setEditingQuote({ ...editingQuote, client_name: v })} />
              <Input label="Client Phone (10 digits, 0–9)" value={editingQuote.client_phone} onChange={(v) => setEditingQuote({ ...editingQuote, client_phone: sanitizeSriLankanPhoneInput(v) })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Event Type" value={editingQuote.event_type} onChange={(v) => setEditingQuote({ ...editingQuote, event_type: v })} />
              <Input label="Event Date" type="date" value={editingQuote.event_date} onChange={(v) => setEditingQuote({ ...editingQuote, event_date: v })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Venue" value={editingQuote.venue} onChange={(v) => setEditingQuote({ ...editingQuote, venue: v })} />
              <Input label="Valid Until" type="date" value={editingQuote.valid_until} onChange={(v) => setEditingQuote({ ...editingQuote, valid_until: v })} />
            </div>
            <div className="space-y-2 pt-2 border-t border-white/10">
              <p className="text-gold-300 font-semibold">Line Items</p>
              {editingQuote.lines.map((ln, i) => (
                <div key={ln.id} className="grid grid-cols-12 gap-2">
                  <input value={ln.description} onChange={(e) => { const lines = [...editingQuote.lines]; lines[i] = { ...ln, description: e.target.value }; setEditingQuote({ ...editingQuote, lines }); }} className="col-span-6 rounded bg-navy-950 border border-white/15 px-2 py-1.5 text-ivory" placeholder="Service" />
                  <input type="number" value={ln.qty} onChange={(e) => { const lines = [...editingQuote.lines]; lines[i] = { ...ln, qty: Number(e.target.value) || 1 }; setEditingQuote({ ...editingQuote, lines }); }} className="col-span-2 rounded bg-navy-950 border border-white/15 px-2 py-1.5 text-ivory" />
                  <input type="number" value={ln.unit_price} onChange={(e) => { const lines = [...editingQuote.lines]; lines[i] = { ...ln, unit_price: Number(e.target.value) || 0 }; setEditingQuote({ ...editingQuote, lines }); }} className="col-span-3 rounded bg-navy-950 border border-white/15 px-2 py-1.5 text-ivory" />
                  <button type="button" onClick={() => setEditingQuote({ ...editingQuote, lines: editingQuote.lines.filter((x) => x.id !== ln.id) })} className="col-span-1 text-red-300"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
              <button type="button" onClick={() => setEditingQuote({ ...editingQuote, lines: [...editingQuote.lines, { id: makeId('ln'), description: '', qty: 1, unit_price: 0 }] })} className="text-gold-300 font-medium">+ Add Line</button>
            </div>
            <Input label="Discount (LKR)" type="number" value={String(editingQuote.discount)} onChange={(v) => setEditingQuote({ ...editingQuote, discount: Number(v) || 0 })} />
            <Input label="Terms / Notes" value={editingQuote.notes} onChange={(v) => setEditingQuote({ ...editingQuote, notes: v })} />
            <SaveButton onClick={() => { studio.upsertQuote(editingQuote); studio.logActivity('Save Quote', `${editingQuote.quote_number} — ${editingQuote.client_name}`, authEmail || 'Owner'); setEditingQuote(null); }} />
          </div>
        </Modal>
      )}

      {editingAlbum && (
        <Modal title="Private Client Album" onClose={() => setEditingAlbum(null)}>
          <div className="space-y-3 text-xs">
            <Input label="Album Title" value={editingAlbum.title} onChange={(v) => setEditingAlbum({ ...editingAlbum, title: v })} />
            <Input label="Client Name" value={editingAlbum.client_name} onChange={(v) => setEditingAlbum({ ...editingAlbum, client_name: v })} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Expiry Days (Default 14)" type="number" value={String(editingAlbum.expiry_days)} onChange={(v) => {
                const days = Math.max(1, Number(v) || 14);
                const exp = new Date();
                exp.setDate(exp.getDate() + days);
                setEditingAlbum({ ...editingAlbum, expiry_days: days, expires_at: exp.toISOString().slice(0, 10) });
              }} />
              <Input label="Selection Cap" type="number" value={String(editingAlbum.selection_cap)} onChange={(v) => setEditingAlbum({ ...editingAlbum, selection_cap: Number(v) || 150 })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Estimated Size (MB)" type="number" value={String(editingAlbum.estimated_mb)} onChange={(v) => setEditingAlbum({ ...editingAlbum, estimated_mb: Number(v) || 0 })} />
              <label className="block">
                <span className="text-gold-300 block mb-1">Status</span>
                <select value={editingAlbum.status} onChange={(e) => setEditingAlbum({ ...editingAlbum, status: e.target.value as ClientAlbum['status'] })} className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory">
                  <option value="active">Active</option>
                  <option value="expired">Expired</option>
                  <option value="revoked">Revoked</option>
                </select>
              </label>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <Input
                label="Google Drive Download URL (Optional — shown to client)"
                value={editingAlbum.drive_url || ''}
                onChange={(v) => setEditingAlbum({ ...editingAlbum, drive_url: v })}
              />
              <label className="block">
                <span className="text-gold-300 block mb-1">Delivery Progress Stage</span>
                <select
                  value={editingAlbum.delivery_stage || 'selection_open'}
                  onChange={(e) => setEditingAlbum({ ...editingAlbum, delivery_stage: e.target.value as ClientAlbum['delivery_stage'] })}
                  className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory"
                >
                  <option value="booked">1. Booked</option>
                  <option value="shoot_done">2. Shoot Done</option>
                  <option value="selection_open">3. Selection Open</option>
                  <option value="editing">4. Editing</option>
                  <option value="printing">5. Printing</option>
                  <option value="delivered">6. Ready / Delivered</option>
                </select>
              </label>
            </div>
            <label className="block">
              <span className="text-gold-300 block mb-1">Selected Print Filenames (1 per line — duplicates auto-removed)</span>
              <textarea
                rows={4}
                value={rawSelectedText}
                onChange={(e) => setRawSelectedText(e.target.value)}
                placeholder="IMG_0012.jpg&#10;IMG_0045.jpg"
                className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory font-mono text-[11px] focus:border-gold-400 focus:outline-none"
              />
            </label>
            <p className="text-[11px] text-amber-200/90">Note: PINs must be hashed server-side via Supabase / Cloudflare Pages Functions — never store plaintext PINs.</p>
            <SaveButton
              onClick={() => {
                const uniqueFiles = Array.from(
                  new Set(rawSelectedText.split(/[\r\n,]+/).map((s) => s.trim()).filter(Boolean))
                ).sort((a, b) => a.localeCompare(b));
                studio.upsertAlbum({ ...editingAlbum, selected_filenames: uniqueFiles });
                setEditingAlbum(null);
              }}
            />
          </div>
        </Modal>
      )}

      {editingTeam && isOwner && (
        <Modal title="Staff Access" onClose={() => setEditingTeam(null)}>
          <div className="space-y-3 text-xs">
            <Input label="Display Name" value={editingTeam.display_name} onChange={(v) => setEditingTeam({ ...editingTeam, display_name: v })} />
            <Input label="Email" type="email" value={editingTeam.email} onChange={(v) => setEditingTeam({ ...editingTeam, email: v })} />
            <label className="block">
              <span className="text-gold-300 block mb-1">Status</span>
              <select value={editingTeam.status} onChange={(e) => setEditingTeam({ ...editingTeam, status: e.target.value as TeamAccessEntry['status'] })} className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory">
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="revoked">Revoked</option>
              </select>
            </label>
            <SaveButton onClick={() => { studio.upsertTeamAccess({ ...editingTeam, updated_at: getColomboToday() }); setEditingTeam(null); }} />
          </div>
        </Modal>
      )}
    </main>
  );
};

const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({
  title,
  onClose,
  children,
}) => (
  <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true">
    <div className="editorial-card rounded-2xl max-w-lg w-full max-h-[88vh] overflow-y-auto p-6 relative">
      <button type="button" onClick={onClose} className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-white/10 text-mist">
        <X className="w-5 h-5" />
      </button>
      <h3 className="font-serif text-xl text-gold-300 mb-4">{title}</h3>
      {children}
    </div>
  </div>
);

const Input: React.FC<{ label: string; value: string; onChange: (v: string) => void; type?: string }> = ({
  label,
  value,
  onChange,
  type = 'text',
}) => (
  <label className="block">
    <span className="text-gold-300 block mb-1">{label}</span>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory focus:border-gold-400 focus:outline-none"
    />
  </label>
);

const SaveButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="w-full mt-2 py-2.5 rounded-full bg-gold-400 text-navy-950 font-semibold text-xs hover:bg-gold-300"
  >
    Save Changes
  </button>
);

const TranslateRow: React.FC<{
  busy: boolean;
  busyReverse: boolean;
  label: string;
  onClick: () => void;
  onReverse: () => void;
  error: string;
}> = ({ busy, busyReverse, label, onClick, onReverse, error }) => (
  <div className="space-y-1">
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={onClick}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gold-400/15 border border-gold-400/35 text-gold-300 text-[11px] hover:bg-gold-400/25 disabled:opacity-60"
      >
        <Languages className="w-3 h-3" />
        <span>{busy ? 'Translating...' : label}</span>
      </button>
      <button
        type="button"
        disabled={busyReverse}
        onClick={onReverse}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-ivory/85 text-[11px] hover:bg-white/15 disabled:opacity-60"
      >
        <Languages className="w-3 h-3" />
        <span>{busyReverse ? 'Translating...' : 'සිංහල → EN'}</span>
      </button>
    </div>
    {error && <p className="text-[11px] text-red-300">{error}</p>}
  </div>
);
