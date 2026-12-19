import React, { useState } from 'react';
import { Bell, X } from 'lucide-react';
import { useStudio } from '../lib/store';

export const AnnouncementBar: React.FC = () => {
  const { announcement, lang } = useStudio();
  const [dismissed, setDismissed] = useState(false);

  if (!announcement.enabled || dismissed) return null;
  const message = lang === 'si' ? announcement.text_si || announcement.text_en : announcement.text_en || announcement.text_si;
  if (!message.trim()) return null;

  return (
    <div className="relative z-50 bg-gradient-to-r from-gold-400 via-gold-300 to-gold-400 text-navy-950 text-xs sm:text-sm font-semibold py-2 px-4 no-print">
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 pr-6 text-center">
        <Bell className="w-3.5 h-3.5 shrink-0" />
        {announcement.link_url ? (
          <a
            href={announcement.link_url}
            className="hover:underline underline-offset-2 truncate sm:whitespace-normal"
          >
            {message}
          </a>
        ) : (
          <span className="truncate sm:whitespace-normal">{message}</span>
        )}
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Close announcement"
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-navy-950/15"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
