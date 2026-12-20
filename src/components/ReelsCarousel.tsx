import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Volume2, VolumeX, Play, ExternalLink, Film } from 'lucide-react';
import { VideoItem } from '../types';
import { isSafeHttpsUrl, toGoogleDrivePreviewUrl } from '../lib/utils';

interface ReelsCarouselProps {
  videos: VideoItem[];
}

export const ReelsCarousel: React.FC<ReelsCarouselProps> = ({ videos }) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [muted, setMuted] = useState(true);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [speed, setSpeed] = useState<1 | 1.5 | 2>(1);

  if (videos.length === 0) return null;

  const total = videos.length;
  const safeIdx = ((activeIdx % total) + total) % total;

  const next = () => setActiveIdx((i) => (i + 1) % total);
  const prev = () => setActiveIdx((i) => (i - 1 + total) % total);
  const cycleSpeed = () => setSpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1));

  return (
    <div className="space-y-8">
      {/* Stacked 3D Vertical Card Stage */}
      <div className="relative h-[470px] sm:h-[520px] flex items-center justify-center overflow-hidden">
        {videos.map((vid, idx) => {
          let offset = idx - safeIdx;
          if (offset > total / 2) offset -= total;
          if (offset < -total / 2) offset += total;
          const abs = Math.abs(offset);
          if (abs > 2) return null;

          const isCenter = offset === 0;
          const translateX = offset * 170;
          const scale = isCenter ? 1 : abs === 1 ? 0.84 : 0.7;
          const opacity = isCenter ? 1 : abs === 1 ? 0.55 : 0.25;
          const zIndex = 30 - abs * 10;

          return (
            <div
              key={vid.id}
              onClick={() => !isCenter && setActiveIdx(idx)}
              style={{
                transform: `translateX(${translateX}px) scale(${scale})`,
                opacity,
                zIndex,
              }}
              className={`absolute w-[250px] sm:w-[290px] h-[440px] sm:h-[490px] rounded-3xl overflow-hidden border transition-all duration-500 shadow-2xl ${
                isCenter
                  ? 'border-gold-400/70 bg-navy-900 cursor-default'
                  : 'border-white/15 bg-navy-950 cursor-pointer'
              }`}
            >
              {/* Background Thumbnail */}
              {vid.thumbnail_url ? (
                <img
                  src={vid.thumbnail_url}
                  alt={vid.title}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  className="absolute inset-0 w-full h-full object-cover protected-photo"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-navy-800 to-navy-950 flex items-center justify-center">
                  <Film className="w-14 h-14 text-gold-400/40" />
                </div>
              )}

              {/* Gradient scrim */}
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/25 to-navy-950/35" />

              {/* Top Controls on Active Card */}
              {isCenter && (
                <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={cycleSpeed}
                    className="px-2.5 h-8 rounded-full bg-navy-950/75 border border-white/20 text-[11px] font-bold text-gold-300 hover:border-gold-400"
                    title="Playback speed"
                  >
                    {speed}x
                  </button>
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    className="w-8 h-8 rounded-full bg-navy-950/75 border border-white/20 flex items-center justify-center text-ivory hover:border-gold-400"
                    title={muted ? 'Unmute audio' : 'Mute audio'}
                  >
                    {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-gold-300" />}
                  </button>
                </div>
              )}

              {/* Inline Player for Google Drive / Direct Video */}
              {isCenter && playingId === vid.id && vid.platform === 'drive' && toGoogleDrivePreviewUrl(vid.url) && (
                <iframe
                  src={toGoogleDrivePreviewUrl(vid.url) || ''}
                  className="absolute inset-0 w-full h-full z-30 bg-navy-950"
                  allow="autoplay; fullscreen"
                  allowFullScreen
                  title={vid.title}
                />
              )}
              {isCenter && playingId === vid.id && vid.platform === 'direct' && isSafeHttpsUrl(vid.url) && (
                <video
                  src={vid.url}
                  controls
                  autoPlay
                  muted={muted}
                  playsInline
                  className="absolute inset-0 w-full h-full z-30 bg-black object-cover"
                />
              )}

              {/* Center Play Button */}
              {isSafeHttpsUrl(vid.url) && !(isCenter && playingId === vid.id) && (
                vid.platform === 'drive' || vid.platform === 'direct' ? (
                  <button
                    type="button"
                    onClick={() => setPlayingId(vid.id)}
                    className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 rounded-full flex items-center justify-center transition-transform ${
                      isCenter
                        ? 'w-14 h-14 bg-ivory text-navy-950 shadow-xl hover:scale-110'
                        : 'w-11 h-11 bg-navy-950/70 border border-white/30 text-ivory'
                    }`}
                    aria-label={`Play ${vid.title}`}
                  >
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  </button>
                ) : (
                  <a
                    href={vid.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 rounded-full flex items-center justify-center transition-transform ${
                      isCenter
                        ? 'w-14 h-14 bg-ivory text-navy-950 shadow-xl hover:scale-110'
                        : 'w-11 h-11 bg-navy-950/70 border border-white/30 text-ivory'
                    }`}
                    aria-label={`Watch ${vid.title}`}
                  >
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  </a>
                )
              )}

              {/* Bottom Caption */}
              <div className="absolute bottom-0 inset-x-0 p-5 z-20 space-y-2.5">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-navy-950/75 border border-gold-400/40 text-[10px] uppercase tracking-[0.16em] text-gold-300 font-semibold">
                  {vid.category}
                </span>
                <h3 className="font-serif text-xl text-ivory leading-snug line-clamp-2">{vid.title}</h3>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] uppercase tracking-widest text-mist">{vid.platform}</span>
                  {isSafeHttpsUrl(vid.url) && (
                    <a
                      href={vid.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-ivory text-navy-950 text-xs font-semibold hover:bg-gold-300 transition-colors"
                    >
                      <span>Watch</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Carousel Controls */}
      <div className="flex items-center justify-center gap-5">
        <button
          type="button"
          onClick={prev}
          className="w-10 h-10 rounded-full border border-white/25 bg-navy-950/70 hover:border-gold-400 flex items-center justify-center text-ivory transition-colors"
          aria-label="Previous reel"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="text-xs font-mono tracking-widest text-gold-300">
          {String(safeIdx + 1).padStart(2, '0')} <span className="text-mist">/ {String(total).padStart(2, '0')}</span>
        </div>
        <button
          type="button"
          onClick={next}
          className="w-10 h-10 rounded-full border border-white/25 bg-navy-950/70 hover:border-gold-400 flex items-center justify-center text-ivory transition-colors"
          aria-label="Next reel"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
