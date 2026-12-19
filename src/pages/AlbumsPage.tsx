import React, { useState } from 'react';
import { Lock, ShieldCheck, AlertCircle, MessageCircle } from 'lucide-react';
import { useStudio } from '../lib/store';
import { t } from '../i18n/translations';
import { WHATSAPP_MAIN, buildWhatsAppUrl } from '../lib/utils';

export const AlbumsPage: React.FC = () => {
  const { lang } = useStudio();
  const text = t(lang);
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    if (!code.trim() || pin.trim().length < 6) {
      setStatusMsg(
        lang === 'si'
          ? 'කරුණාකර නිවැරදි ඇල්බම් කේතය සහ අවම වශයෙන් ඉලක්කම් 6ක PIN අංකය ඇතුළත් කරන්න.'
          : 'Please enter a valid album code and at least a 6-character PIN.'
      );
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/album/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim(), pin: pin.trim() }),
      });
      if (!res.ok) {
        setStatusMsg(
          lang === 'si'
            ? 'ඇල්බම් ප්‍රවේශය තහවුරු කළ නොහැක. කේතය හෝ PIN අංකය පරීක්ෂා කරන්න (නැතිනම් Supabase Backend සම්බන්ධ කර තිබේදැයි බලන්න).'
            : 'Unable to unlock album. Please verify your code and PIN, or contact XPYLORA Production if your link has expired.'
        );
      } else {
        setStatusMsg(
          lang === 'si'
            ? 'සත්‍යාපනය සාර්ථකයි. ආරක්ෂිත ඇල්බමය පූරණය වෙමින් පවතී.'
            : 'Verified. Loading your private gallery.'
        );
      }
    } catch {
      setStatusMsg(
        lang === 'si'
          ? 'පෞද්ගලික ඇල්බම් සේවාව සඳහා Cloudflare Pages Functions සහ Supabase සම්බන්ධ කිරීම අවශ්‍ය වේ.'
          : 'Private album backend endpoint (/api/album/session) is not connected in this preview environment.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-navy-900 pt-32 pb-24 px-4">
      <div className="max-w-md mx-auto editorial-card rounded-3xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gold-400/15 border border-gold-400/30 flex items-center justify-center text-gold-300 mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="font-serif text-3xl text-ivory">{text.albumPage.title}</h1>
          <p className="text-sm text-mist">{text.albumPage.subtitle}</p>
        </div>

        <form onSubmit={handleUnlock} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gold-300 mb-1.5">
              {text.albumPage.codeLabel}
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. XPY-ALB-..."
              className="w-full rounded-xl bg-navy-950/80 border border-white/15 px-4 py-3 text-sm text-ivory focus:border-gold-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gold-300 mb-1.5">
              {text.albumPage.pinLabel}
            </label>
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="••••••"
              className="w-full rounded-xl bg-navy-950/80 border border-white/15 px-4 py-3 text-sm text-ivory focus:border-gold-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-gold-400 text-navy-950 font-semibold text-sm hover:bg-gold-300 transition-colors disabled:opacity-60"
          >
            {loading ? '...' : text.albumPage.unlockBtn}
          </button>
        </form>

        {statusMsg && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-200 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{statusMsg}</span>
          </div>
        )}

        <div className="pt-4 border-t border-white/10 space-y-3 text-xs text-mist leading-relaxed">
          <div className="flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-gold-400 shrink-0 mt-0.5" />
            <span>{text.albumPage.note}</span>
          </div>
          <a
            href={buildWhatsAppUrl(WHATSAPP_MAIN, 'Hello XPYLORA Production! I need help accessing my private client album.')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-gold-300 hover:text-gold-400 font-medium"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>{lang === 'si' ? 'උදව් සඳහා WhatsApp අමතන්න' : 'Need help? Message on WhatsApp'}</span>
          </a>
        </div>
      </div>
    </main>
  );
};
