import React, { useState } from 'react';
import { Bell, Pause, Play, X } from 'lucide-react';
import { useStudio } from '../lib/store';

export const AnnouncementBar: React.FC = () => {
  const { announcement, lang } = useStudio();
  const [dismissed, setDismissed] = useState(false);
  const [paused, setPaused] = useState(false);

  if (!announcement.enabled || dismissed) return null;
  const message =
    lang === 'si'
      ? announcement.text_si || announcement.text_en
      : announcement.text_en || announcement.text_si;
  if (!message.trim()) return null;

  const tickerItem = (
    <span className="inline-flex items-center gap-3 pr-12 whitespace-nowrap">
      <Bell className="w-3.5 h-3.5 shrink-0" />
      <span>{message}</span>
      <span className="text-navy-950/50">•</span>
    </span>
  );

  return (
    <div
      className="relative z-20 bg-gradient-to-r from-gold-400 via-gold-300 to-gold-400 text-navy-950 border-y border-gold-500/40 text-xs sm:text-sm font-semibold py-2.5 overflow-hidden select-none cursor-pointer no-print"
      onClick={() => setPaused((p) => !p)}
      title={paused ? (lang === 'si' ? 'නැවත ධාවනය කිරීමට ක්ලික් කරන්න' : 'Click to resume') : (lang === 'si' ? 'නැවැත්වීමට ක්ලික් කරන්න' : 'Click to pause')}
      role="region"
      aria-label="Studio announcement ticker"
    >
      <div className="max-w-full overflow-hidden pr-20 pl-2">
        <div className={`xpy-marquee-track ${paused ? 'is-paused' : ''}`}>
          <div className="flex items-center">
            {tickerItem}
            {tickerItem}
            {tickerItem}
          </div>
          <div className="flex items-center" aria-hidden="true">
            {tickerItem}
            {tickerItem}
            {tickerItem}
          </div>
        </div>
      </div>

      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 bg-gradient-to-l from-gold-400 via-gold-400 to-transparent pl-6">
        {announcement.link_url && (
          <a
            href={announcement.link_url}
            onClick={(e) => e.stopPropagation()}
            className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full bg-navy-950 text-gold-300 text-[11px] font-semibold hover:bg-navy-900 transition-colors"
          >
            {lang === 'si' ? 'වෙන්කරන්න' : 'Book'}
          </a>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setPaused((p) => !p);
          }}
          aria-label={paused ? 'Resume ticker' : 'Pause ticker'}
          className="p-1 rounded-full hover:bg-navy-950/15 transition-colors"
        >
          {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setDismissed(true);
          }}
          aria-label="Close announcement"
          className="p-1 rounded-full hover:bg-navy-950/15 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
