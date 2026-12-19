import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Globe, Phone, MessageCircle, X } from 'lucide-react';
import { useStudio } from '../lib/store';
import { t } from '../i18n/translations';
import { SOCIAL_LINKS } from '../data/seed';
import { PHONE_PRIMARY, PHONE_SECONDARY, STUDIO_EMAIL, WHATSAPP_MAIN, buildWhatsAppUrl } from '../lib/utils';

export const Footer: React.FC = () => {
  const { lang } = useStudio();
  const text = t(lang);
  const [modal, setModal] = useState<'privacy' | 'terms' | null>(null);

  return (
    <footer className="bg-navy-950 border-t border-gold-400/15 pt-16 pb-10 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
          {/* Brand */}
          <div className="space-y-4">
            <img
              src="/brand/logo-white.png"
              alt="XPYLORA Production"
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              className="h-14 w-auto object-contain protected-photo"
            />
            <p className="text-xs uppercase tracking-[0.22em] text-gold-400">{text.brandTagline}</p>
            <p className="text-sm text-mist leading-relaxed">{text.footer.desc}</p>
          </div>

          {/* Quick Links (No public Admin link) */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-widest text-gold-400 mb-4">
              {text.footer.quickLinks}
            </h3>
            <ul className="space-y-2.5 text-sm text-ivory/75">
              <li><a href="/#services" className="hover:text-gold-300 transition-colors">{text.nav.services}</a></li>
              <li><a href="/#portfolio" className="hover:text-gold-300 transition-colors">{text.nav.portfolio}</a></li>
              <li><a href="/#crew" className="hover:text-gold-300 transition-colors">{text.nav.crew}</a></li>
              <li><a href="/#calendar" className="hover:text-gold-300 transition-colors">{text.nav.calendar}</a></li>
              <li><a href="/#catalogues" className="hover:text-gold-300 transition-colors">{text.nav.catalogues}</a></li>
              <li><Link to="/albums" className="hover:text-gold-300 transition-colors">{text.nav.albums}</Link></li>
            </ul>
          </div>

          {/* Contact (Address & Service Area separated) */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-widest text-gold-400 mb-4">
              {text.footer.contact}
            </h3>
            <ul className="space-y-3 text-sm text-ivory/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold-400 mt-0.5 shrink-0" />
                <span>Gampaha, Sri Lanka</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-gold-400 shrink-0" />
                <span className="text-gold-300/95 font-medium">Island-Wide Service</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-gold-400 shrink-0" />
                <div className="flex flex-col">
                  <a href="tel:+94706888055" className="hover:text-gold-300">{PHONE_PRIMARY}</a>
                  <a href="tel:+94710357910" className="hover:text-gold-300">{PHONE_SECONDARY}</a>
                </div>
              </li>
              <li className="flex items-center gap-2.5">
                <MessageCircle className="w-4 h-4 text-gold-400 shrink-0" />
                <a
                  href={buildWhatsAppUrl(WHATSAPP_MAIN, 'Hello XPYLORA Production! I would like to inquire about event coverage.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-gold-300"
                >
                  +94 70 688 8055 (WhatsApp)
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-gold-400 shrink-0" />
                <a href={SOCIAL_LINKS.email} className="hover:text-gold-300 break-all">
                  {STUDIO_EMAIL}
                </a>
              </li>
            </ul>
          </div>

          {/* Socials with crisp brand SVG icons */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-widest text-gold-400 mb-4">
              {text.footer.socials}
            </h3>
            <ul className="space-y-3 text-sm text-ivory/85">
              <li>
                <a
                  href={SOCIAL_LINKS.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="inline-flex items-center gap-3 hover:text-gold-300 transition-colors group"
                >
                  <span className="w-8 h-8 rounded-lg bg-red-500/15 border border-red-400/25 flex items-center justify-center text-red-400 group-hover:bg-red-500/25 transition-colors">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.51A3.02 3.02 0 0 0 .5 6.2 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.24 3.6-6.24 3.6Z" />
                    </svg>
                  </span>
                  <span>@xpyloraproduction</span>
                </a>
              </li>
              <li>
                <a
                  href={SOCIAL_LINKS.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="inline-flex items-center gap-3 hover:text-gold-300 transition-colors group"
                >
                  <span className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-400/25 flex items-center justify-center text-blue-400 group-hover:bg-blue-500/25 transition-colors">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.9h2.54V9.85c0-2.52 1.49-3.91 3.77-3.91 1.1 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.88h2.78l-.45 2.9h-2.33V22c4.78-.76 8.44-4.92 8.44-9.94Z" />
                    </svg>
                  </span>
                  <span>Xpyloraproduction</span>
                </a>
              </li>
              <li>
                <a
                  href={SOCIAL_LINKS.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="inline-flex items-center gap-3 hover:text-gold-300 transition-colors group"
                >
                  <span className="w-8 h-8 rounded-lg bg-pink-500/15 border border-pink-400/25 flex items-center justify-center text-pink-400 group-hover:bg-pink-500/25 transition-colors">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23a3.7 3.7 0 0 1-.9 1.38 3.7 3.7 0 0 1-1.38.9c-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.16-.42-.36-1.06-.41-2.23C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41 1.27-.06 1.65-.07 4.85-.07Zm0 1.8c-3.15 0-3.52.01-4.76.07-.92.04-1.42.2-1.75.33-.44.17-.76.38-1.09.71-.33.33-.54.65-.71 1.09-.13.33-.29.83-.33 1.75-.06 1.24-.07 1.61-.07 4.76s.01 3.52.07 4.76c.04.92.2 1.42.33 1.75.17.44.38.76.71 1.09.33.33.65.54 1.09.71.33.13.83.29 1.75.33 1.24.06 1.61.07 4.76.07s3.52-.01 4.76-.07c.92-.04 1.42-.2 1.75-.33.44-.17.76-.38 1.09-.71.33-.33.54-.65.71-1.09.13-.33.29-.83.33-1.75.06-1.24.07-1.61.07-4.76s-.01-3.52-.07-4.76c-.04-.92-.2-1.42-.33-1.75a2.9 2.9 0 0 0-.71-1.09 2.9 2.9 0 0 0-1.09-.71c-.33-.13-.83-.29-1.75-.33-1.24-.06-1.61-.07-4.76-.07Zm0 3.07a4.97 4.97 0 1 1 0 9.94 4.97 4.97 0 0 1 0-9.94Zm0 1.8a3.17 3.17 0 1 0 0 6.34 3.17 3.17 0 0 0 0-6.34Zm6.33-1.99a1.16 1.16 0 1 1-2.32 0 1.16 1.16 0 0 1 2.32 0Z" />
                    </svg>
                  </span>
                  <span>@xpylora.production</span>
                </a>
              </li>
              <li>
                <a
                  href={SOCIAL_LINKS.tiktok}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok"
                  className="inline-flex items-center gap-3 hover:text-gold-300 transition-colors group"
                >
                  <span className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-400/25 flex items-center justify-center text-cyan-300 group-hover:bg-cyan-500/25 transition-colors">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29 0 .58.04.86.12V9.4a6.33 6.33 0 0 0-.86-.06A6.34 6.34 0 0 0 3 15.68a6.34 6.34 0 0 0 10.82 4.48 6.3 6.3 0 0 0 1.86-4.49V8.69a8.26 8.26 0 0 0 4.83 1.56V6.8a4.8 4.8 0 0 1-.92-.11Z" />
                    </svg>
                  </span>
                  <span>@xpylora.production</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-mist">
          <p>© {new Date().getFullYear()} {text.footer.rights}</p>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => setModal('privacy')} className="hover:text-gold-300">
              {text.footer.privacy}
            </button>
            <button type="button" onClick={() => setModal('terms')} className="hover:text-gold-300">
              {text.footer.terms}
            </button>
          </div>
        </div>
      </div>

      {/* Privacy / Terms Modal */}
      {modal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="editorial-card rounded-2xl max-w-lg w-full p-6 sm:p-8 relative">
            <button
              type="button"
              onClick={() => setModal(null)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 text-mist"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-serif text-2xl text-gold-300 mb-4">
              {modal === 'privacy' ? text.footer.privacy : text.footer.terms}
            </h3>
            {modal === 'privacy' ? (
              <div className="text-sm text-ivory/80 space-y-3 leading-relaxed">
                <p>XPYLORA Production collects inquiry details solely to prepare quotations and communicate about requested event coverage.</p>
                <p>Client contact details, payment records, reference uploads, and private photo albums are never publicly listed or sold to third parties.</p>
                <p>Private client selection albums remain active for a limited window (default 14 days) and are manually deleted after expiry. For removal requests, contact {STUDIO_EMAIL}.</p>
              </div>
            ) : (
              <div className="text-sm text-ivory/80 space-y-3 leading-relaxed">
                <p>Submitting an online inquiry or checking the calendar does not automatically reserve an event date.</p>
                <p>All coverage dates, delivery timelines, drone flights (subject to weather and CAASL/property permissions), and live broadcasts (subject to venue power/internet) are confirmed via official quotation and WhatsApp.</p>
                <p>For full details, message +94 70 688 8055 on WhatsApp.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </footer>
  );
};
