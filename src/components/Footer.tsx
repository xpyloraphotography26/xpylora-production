import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, MessageCircle, X } from 'lucide-react';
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

          {/* Contact */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-widest text-gold-400 mb-4">
              {text.footer.contact}
            </h3>
            <ul className="space-y-3 text-sm text-ivory/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold-400 mt-0.5 shrink-0" />
                <span>{text.locationBadge}</span>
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

          {/* Socials */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-widest text-gold-400 mb-4">
              {text.footer.socials}
            </h3>
            <ul className="space-y-2.5 text-sm text-ivory/80">
              <li>
                <a href={SOCIAL_LINKS.youtube} target="_blank" rel="noopener noreferrer" className="hover:text-gold-300 transition-colors">
                  YouTube · @xpyloraproduction
                </a>
              </li>
              <li>
                <a href={SOCIAL_LINKS.facebook} target="_blank" rel="noopener noreferrer" className="hover:text-gold-300 transition-colors">
                  Facebook · Xpyloraproduction
                </a>
              </li>
              <li>
                <a href={SOCIAL_LINKS.instagram} target="_blank" rel="noopener noreferrer" className="hover:text-gold-300 transition-colors">
                  Instagram · @xpylora.production
                </a>
              </li>
              <li>
                <a href={SOCIAL_LINKS.tiktok} target="_blank" rel="noopener noreferrer" className="hover:text-gold-300 transition-colors">
                  TikTok · @xpylora.production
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
