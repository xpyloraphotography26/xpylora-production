import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { PortfolioItem } from '../types';
import { useStudio } from '../lib/store';

interface LightboxProps {
  items: PortfolioItem[];
  activeIndex: number | null;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

export const Lightbox: React.FC<LightboxProps> = ({ items, activeIndex, onClose, onNavigate }) => {
  const { lang } = useStudio();

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onNavigate((activeIndex + 1) % items.length);
      if (e.key === 'ArrowLeft') onNavigate((activeIndex - 1 + items.length) % items.length);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [activeIndex, items.length, onClose, onNavigate]);

  if (activeIndex === null || !items[activeIndex]) return null;
  const current = items[activeIndex];

  return (
    <div
      className="fixed inset-0 z-50 bg-navy-950/96 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      onContextMenu={(e) => e.preventDefault()}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute top-5 right-5 z-20 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-ivory transition-colors"
        aria-label="Close lightbox"
      >
        <X className="w-6 h-6" />
      </button>

      {items.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate((activeIndex - 1 + items.length) % items.length);
            }}
            className="absolute left-3 sm:left-6 z-20 p-3 rounded-full bg-white/10 hover:bg-gold-400/30 text-ivory transition-colors"
            aria-label="Previous image"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate((activeIndex + 1) % items.length);
            }}
            className="absolute right-3 sm:right-6 z-20 p-3 rounded-full bg-white/10 hover:bg-gold-400/30 text-ivory transition-colors"
            aria-label="Next image"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </>
      )}

      <div
        className="relative max-w-5xl max-h-[86vh] flex flex-col items-center"
        onClick={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div className="relative rounded-lg overflow-hidden shadow-2xl">
          <img
            src={current.image_url}
            alt={current.alt_text}
            draggable={false}
            onContextMenu={(e) => e.preventDefault()}
            className="max-h-[75vh] w-auto object-contain protected-photo"
          />
          {/* Transparent shield blocks direct right-click / drag-save */}
          <div
            className="absolute inset-0 z-10"
            onContextMenu={(e) => e.preventDefault()}
            aria-hidden="true"
          />
        </div>
        <div className="mt-4 text-center">
          <p className="font-serif text-lg sm:text-xl text-ivory">
            {lang === 'si' ? current.title_si : current.title_en}
          </p>
          <p className="text-xs uppercase tracking-widest text-gold-400 mt-1">
            {current.category} · {activeIndex + 1} / {items.length}
          </p>
        </div>
      </div>
    </div>
  );
};
