import React, { useState } from 'react';
import { Bell } from 'lucide-react';
import { useStudio } from '../lib/store';

export const AnnouncementBar: React.FC = () => {
  const { announcement, lang } = useStudio();
  const [holding, setHolding] = useState(false);

  if (!announcement.enabled) return null;
  const message =
    lang === 'si'
      ? announcement.text_si || announcement.text_en
      : announcement.text_en || announcement.text_si;
  if (!message.trim()) return null;

  // Dynamic slow readable speed based on character count (supports up to 1500+ chars smoothly)
  const durationSec = Math.max(38, Math.min(220, Math.round(message.length * 0.22)));

  const tickerItem = (
    <span className="inline-flex items-center gap-3 pr-14 whitespace-nowrap">
      <Bell className="w-3.5 h-3.5 shrink-0" />
      <span>{message}</span>
      <span className="text-navy-950/45">•</span>
    </span>
  );

  return (
    <div
      className="relative z-20 bg-gradient-to-r from-gold-400 via-gold-300 to-gold-400 text-navy-950 border-y border-gold-500/40 text-xs sm:text-sm font-semibold py-2.5 overflow-hidden select-none no-print"
      onMouseEnter={() => setHolding(true)}
      onMouseLeave={() => setHolding(false)}
      onTouchStart={() => setHolding(true)}
      onTouchEnd={() => setHolding(false)}
      onTouchCancel={() => setHolding(false)}
      onPointerDown={() => setHolding(true)}
      onPointerUp={() => setHolding(false)}
      onPointerCancel={() => setHolding(false)}
      role="region"
      aria-label="Studio announcement ticker"
    >
      <div className="w-full overflow-hidden">
        <div
          className={`xpy-marquee-track ${holding ? 'is-paused' : ''}`}
          style={{ animationDuration: `${durationSec}s` }}
        >
          <div className="flex items-center">
            {tickerItem}
            {tickerItem}
          </div>
          <div className="flex items-center" aria-hidden="true">
            {tickerItem}
            {tickerItem}
          </div>
        </div>
      </div>
    </div>
  );
};
