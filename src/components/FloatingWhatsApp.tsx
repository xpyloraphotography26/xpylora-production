import React from 'react';
import { MessageCircle } from 'lucide-react';
import { WHATSAPP_MAIN, buildWhatsAppUrl } from '../lib/utils';

export const FloatingWhatsApp: React.FC = () => {
  return (
    <a
      href={buildWhatsAppUrl(
        WHATSAPP_MAIN,
        'Hello XPYLORA Production! I would like to inquire about event coverage and packages.'
      )}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-emerald-500 text-navy-950 font-semibold text-sm shadow-2xl hover:bg-emerald-400 hover:scale-105 transition-all no-print"
    >
      <MessageCircle className="w-5 h-5 fill-current" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
};
