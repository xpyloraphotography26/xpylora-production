import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Globe, Lock } from 'lucide-react';
import { useStudio } from '../lib/store';
import { t } from '../i18n/translations';

export const Header: React.FC = () => {
  const { lang, setLang } = useStudio();
  const text = t(lang);
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isHome = location.pathname === '/';

  const navItems = [
    { href: isHome ? '#services' : '/#services', label: text.nav.services },
    { href: isHome ? '#portfolio' : '/#portfolio', label: text.nav.portfolio },
    { href: isHome ? '#crew' : '/#crew', label: text.nav.crew },
    { href: isHome ? '#calendar' : '/#calendar', label: text.nav.calendar },
    { href: isHome ? '#catalogues' : '/#catalogues', label: text.nav.catalogues },
    { href: isHome ? '#faq' : '/#faq', label: text.nav.faq },
  ];

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled || !isHome
          ? 'bg-navy-900/90 backdrop-blur-md border-b border-gold-400/15 py-2.5 shadow-card'
          : 'bg-gradient-to-b from-navy-950/85 via-navy-950/40 to-transparent py-4'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-3 shrink-0" aria-label="XPYLORA Production Home">
          <img
            src="/brand/logo-white.png"
            alt="XPYLORA Production"
            className="h-10 sm:h-11 w-auto object-contain"
          />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-6" aria-label="Primary Navigation">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-ivory/80 hover:text-gold-300 transition-colors whitespace-nowrap"
            >
              {item.label}
            </a>
          ))}
          <Link
            to="/albums"
            className="text-sm font-medium text-ivory/80 hover:text-gold-300 transition-colors whitespace-nowrap"
          >
            {text.nav.albums}
          </Link>
        </nav>

        {/* Right Controls */}
        <div className="hidden sm:flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setLang(lang === 'en' ? 'si' : 'en')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gold-400/30 text-xs font-medium text-gold-300 hover:bg-gold-400/10 transition-colors"
            aria-label="Toggle Language"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'සිංහල' : 'EN'}</span>
          </button>

          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/10 text-xs font-medium text-mist hover:text-ivory hover:border-gold-400/40 transition-colors"
            aria-label="Admin Studio"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{text.nav.admin}</span>
          </Link>

          <a
            href={isHome ? '#inquiry' : '/#inquiry'}
            className="px-4 py-2 rounded-full bg-gold-400 text-navy-950 text-xs sm:text-sm font-semibold hover:bg-gold-300 transition-colors shadow-gold whitespace-nowrap"
          >
            {text.nav.quoteBtn}
          </a>
        </div>

        {/* Mobile Controls */}
        <div className="flex sm:hidden items-center gap-2">
          <button
            type="button"
            onClick={() => setLang(lang === 'en' ? 'si' : 'en')}
            className="px-2.5 py-1.5 rounded-full border border-gold-400/30 text-xs font-medium text-gold-300"
          >
            {lang === 'en' ? 'සිං' : 'EN'}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="p-2 rounded-lg border border-white/10 text-ivory"
            aria-label="Open menu"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="sm:hidden bg-navy-900/98 backdrop-blur-xl border-t border-gold-400/15 px-4 pt-4 pb-6 space-y-3">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className="block py-2 text-base font-medium text-ivory/90 border-b border-white/5"
            >
              {item.label}
            </a>
          ))}
          <Link
            to="/albums"
            onClick={() => setMenuOpen(false)}
            className="block py-2 text-base font-medium text-ivory/90 border-b border-white/5"
          >
            {text.nav.albums}
          </Link>
          <Link
            to="/admin"
            onClick={() => setMenuOpen(false)}
            className="block py-2 text-base font-medium text-gold-300 border-b border-white/5"
          >
            {text.nav.admin}
          </Link>
          <a
            href={isHome ? '#inquiry' : '/#inquiry'}
            onClick={() => setMenuOpen(false)}
            className="block text-center mt-4 px-5 py-3 rounded-full bg-gold-400 text-navy-950 font-semibold"
          >
            {text.nav.quoteBtn}
          </a>
        </div>
      )}
    </header>
  );
};
