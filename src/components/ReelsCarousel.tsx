import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Volume2, VolumeX, Play, ExternalLink, Film } from 'lucide-react';
import { VideoItem } from '../types';
import {
  detectVideoAspectRatio,
  isSafeHttpsUrl,
  toGoogleDrivePreviewUrl,
  toYouTubeEmbedUrl,
} from '../lib/utils';

interface ReelsCarouselProps {
  videos: VideoItem[];
}

export const ReelsCarousel: React.FC<ReelsCarouselProps> = ({ videos }) => {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);

  const verticalReels = videos.filter(
    (v) => (v.aspect_ratio || detectVideoAspectRatio(v.url)) === '9:16'
  );
  const wideVideos = videos.filter(
    (v) => (v.aspect_ratio || detectVideoAspectRatio(v.url)) === '16:9'
  );

  const [activeIdx, setActiveIdx] = useState(0);
  const [muted, setMuted] = useState(true);
  const [speed, setSpeed] = useState<1 | 1.5 | 2>(1);
  const [activePlayId, setActivePlayId] = useState<string | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => setInView(entry.isIntersecting));
      },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (videos.length === 0) return null;

  const prev = () => {
    setActivePlayId(null);
    setActiveIdx((i) => (i - 1 + verticalReels.length) % verticalReels.length);
  };
  const next = () => {
    setActivePlayId(null);
    setActiveIdx((i) => (i + 1) % verticalReels.length);
  };
  const cycleSpeed = () => setSpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1));

  return (
    <div ref={sectionRef} className="space-y-12">
      {/* 1. WIDESCREEN 16:9 FULL FILMS (YouTube Long Videos, Facebook, Google Drive) */}
      {wideVideos.length > 0 && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-serif text-xl sm:text-2xl text-ivory">
              Full Films &amp; Event Coverage <span className="text-gold-400 text-sm font-sans">(16:9)</span>
            </h3>
          </div>
          <div
            className={`grid gap-6 ${
              wideVideos.length === 1 ? 'grid-cols-1 max-w-4xl mx-auto' : 'grid-cols-1 md:grid-cols-2'
            }`}
          >
            {wideVideos.map((vid) => {
              const ytEmbed = vid.platform === 'youtube' ? toYouTubeEmbedUrl(vid.url, muted) : null;
              const driveEmbed = vid.platform === 'drive' ? toGoogleDrivePreviewUrl(vid.url) : null;
              const isPlaying = activePlayId === vid.id;
              const autoDirect = vid.platform === 'direct' && inView && isSafeHttpsUrl(vid.url);

              return (
                <div
                  key={vid.id}
                  className="editorial-card rounded-2xl overflow-hidden border border-gold-400/20 flex flex-col"
                >
                  <div className="relative aspect-video bg-navy-950 overflow-hidden">
                    {autoDirect ? (
                      <video
                        src={vid.url}
                        controls
                        autoPlay
                        loop
                        muted={muted}
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    ) : isPlaying && ytEmbed ? (
                      <iframe
                        src={ytEmbed}
                        className="w-full h-full"
                        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                        allowFullScreen
                        title={vid.title}
                      />
                    ) : isPlaying && driveEmbed ? (
                      <iframe
                        src={driveEmbed}
                        className="w-full h-full"
                        allow="autoplay; fullscreen"
                        allowFullScreen
                        title={vid.title}
                      />
                    ) : (
                      <>
                        {vid.thumbnail_url ? (
                          <img
                            src={vid.thumbnail_url.includes('img.youtube.com') ? vid.thumbnail_url.replace('/hqdefault.jpg', '/maxresdefault.jpg') : vid.thumbnail_url}
                            onError={(e) => {
                              const img = e.currentTarget;
                              if (img.src.includes('/maxresdefault.jpg')) {
                                img.src = img.src.replace('/maxresdefault.jpg', '/hqdefault.jpg');
                              }
                            }}
                            alt={vid.title}
                            loading="lazy"
                            draggable={false}
                            onContextMenu={(e) => e.preventDefault()}
                            className="w-full h-full object-cover protected-photo"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-navy-800 to-navy-950">
                            <Film className="w-12 h-12 text-gold-400/40" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-navy-950/35" />
                        {(ytEmbed || driveEmbed || vid.platform === 'direct') ? (
                          <button
                            type="button"
                            onClick={() => setActivePlayId(vid.id)}
                            aria-label={`Play ${vid.title}`}
                            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-ivory text-navy-950 shadow-2xl flex items-center justify-center hover:scale-110 transition-transform"
                          >
                            <Play className="w-6 h-6 fill-current ml-0.5" />
                          </button>
                        ) : isSafeHttpsUrl(vid.url) ? (
                          <a
                            href={vid.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Watch ${vid.title}`}
                            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-ivory text-navy-950 shadow-2xl flex items-center justify-center hover:scale-110 transition-transform"
                          >
                            <Play className="w-6 h-6 fill-current ml-0.5" />
                          </a>
                        ) : null}
                      </>
                    )}
                  </div>
                  <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-gold-400/15 border border-gold-400/35 text-[10px] uppercase tracking-[0.14em] text-gold-300 font-semibold mb-1.5">
                        {vid.category}
                      </span>
                      <h4 className="font-serif text-lg text-ivory truncate">{vid.title}</h4>
                      <span className="text-[11px] uppercase tracking-widest text-mist">{vid.platform}</span>
                    </div>
                    {isSafeHttpsUrl(vid.url) && (
                      <a
                        href={vid.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-ivory text-navy-950 text-xs font-semibold hover:bg-gold-300 transition-colors"
                      >
                        <span>Watch</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. VERTICAL 9:16 REELS & SHORTS CAROUSEL */}
      {verticalReels.length > 0 && (
        <div className="space-y-6">
          {wideVideos.length > 0 && (
            <h3 className="font-serif text-xl sm:text-2xl text-ivory text-center">
              Reels &amp; Shorts <span className="text-gold-400 text-sm font-sans">(9:16)</span>
            </h3>
          )}
          <div className="relative flex items-center justify-center min-h-[470px] sm:min-h-[540px] overflow-hidden">
            {verticalReels.map((vid, idx) => {
              const offset = idx - activeIdx;
              const wrapped =
                verticalReels.length > 2
                  ? offset > verticalReels.length / 2
                    ? offset - verticalReels.length
                    : offset < -verticalReels.length / 2
                    ? offset + verticalReels.length
                    : offset
                  : offset;

              if (Math.abs(wrapped) > 2) return null;

              const isCenter = wrapped === 0;
              const translateX = wrapped * 210;
              const scale = isCenter ? 1 : Math.abs(wrapped) === 1 ? 0.84 : 0.7;
              const opacity = isCenter ? 1 : Math.abs(wrapped) === 1 ? 0.65 : 0.3;
              const zIndex = 30 - Math.abs(wrapped) * 10;

              const ytEmbed = vid.platform === 'youtube' ? toYouTubeEmbedUrl(vid.url, muted) : null;
              const driveEmbed = vid.platform === 'drive' ? toGoogleDrivePreviewUrl(vid.url) : null;
              const autoDirect = isCenter && vid.platform === 'direct' && inView && isSafeHttpsUrl(vid.url);
              const autoYouTube = isCenter && vid.platform === 'youtube' && inView && ytEmbed && activePlayId === vid.id;
              const playDrive = isCenter && vid.platform === 'drive' && driveEmbed && activePlayId === vid.id;

              return (
                <div
                  key={vid.id}
                  onClick={() => {
                    if (!isCenter) {
                      setActivePlayId(null);
                      setActiveIdx(idx);
                    }
                  }}
                  style={{
                    transform: `translateX(${translateX}px) scale(${scale})`,
                    opacity,
                    zIndex,
                  }}
                  className={`absolute w-[270px] sm:w-[300px] aspect-[9/16] rounded-3xl overflow-hidden border transition-all duration-500 ease-out shadow-2xl ${
                    isCenter
                      ? 'border-gold-400/70 shadow-gold/20'
                      : 'border-white/15 cursor-pointer hover:border-gold-400/40'
                  }`}
                >
                  {autoDirect ? (
                    <video
                      src={vid.url}
                      autoPlay
                      loop
                      muted={muted}
                      playsInline
                      className="w-full h-full object-cover bg-black"
                    />
                  ) : autoYouTube ? (
                    <iframe
                      src={ytEmbed || ''}
                      className="w-full h-full bg-navy-950"
                      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                      allowFullScreen
                      title={vid.title}
                    />
                  ) : playDrive ? (
                    <iframe
                      src={driveEmbed || ''}
                      className="w-full h-full bg-navy-950"
                      allow="autoplay; fullscreen"
                      allowFullScreen
                      title={vid.title}
                    />
                  ) : (
                    <>
                      {vid.thumbnail_url ? (
                        <img
                          src={vid.thumbnail_url.includes('img.youtube.com') ? vid.thumbnail_url.replace('/hqdefault.jpg', '/maxresdefault.jpg') : vid.thumbnail_url}
                            onError={(e) => {
                              const img = e.currentTarget;
                              if (img.src.includes('/maxresdefault.jpg')) {
                                img.src = img.src.replace('/maxresdefault.jpg', '/hqdefault.jpg');
                              }
                            }}
                          alt={vid.title}
                          loading="lazy"
                          draggable={false}
                          onContextMenu={(e) => e.preventDefault()}
                          className="w-full h-full object-cover protected-photo"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-navy-800 to-navy-950 flex items-center justify-center">
                          <Film className="w-12 h-12 text-gold-400/40" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/25 to-navy-950/35" />

                      {/* Center Play Button */}
                      {isSafeHttpsUrl(vid.url) && (
                        ytEmbed || driveEmbed || vid.platform === 'direct' ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActivePlayId(vid.id);
                            }}
                            aria-label={`Play ${vid.title}`}
                            className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 rounded-full flex items-center justify-center transition-transform ${
                              isCenter
                                ? 'w-14 h-14 bg-ivory text-navy-950 shadow-xl hover:scale-110'
                                : 'w-11 h-11 bg-navy-950/70 border border-white/30 text-ivory'
                            }`}
                          >
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          </button>
                        ) : (
                          <a
                            href={vid.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`Watch ${vid.title}`}
                            className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 rounded-full flex items-center justify-center transition-transform ${
                              isCenter
                                ? 'w-14 h-14 bg-ivory text-navy-950 shadow-xl hover:scale-110'
                                : 'w-11 h-11 bg-navy-950/70 border border-white/30 text-ivory'
                            }`}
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
                        <h4 className="font-serif text-xl text-ivory leading-snug line-clamp-2">{vid.title}</h4>
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] uppercase tracking-widest text-mist">{vid.platform}</span>
                          {isSafeHttpsUrl(vid.url) && (
                            <a
                              href={vid.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-ivory text-navy-950 text-xs font-semibold hover:bg-gold-300 transition-colors"
                            >
                              <span>Watch</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </>
                  )}

                  {/* Top Controls on Active Card */}
                  {isCenter && (
                    <div className="absolute top-4 right-4 z-30 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          cycleSpeed();
                        }}
                        className="px-2.5 h-8 rounded-full bg-navy-950/75 border border-white/20 text-[11px] font-bold text-gold-300 hover:border-gold-400"
                        title="Playback speed"
                      >
                        {speed}x
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMuted((m) => !m);
                        }}
                        className="w-8 h-8 rounded-full bg-navy-950/75 border border-white/20 flex items-center justify-center text-ivory hover:border-gold-400"
                        title={muted ? 'Unmute audio' : 'Mute audio'}
                      >
                        {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-gold-300" />}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {verticalReels.length > 1 && (
            <div className="flex items-center justify-center gap-5">
              <button
                type="button"
                onClick={prev}
                className="w-11 h-11 rounded-full border border-white/20 hover:border-gold-400 bg-navy-900/80 flex items-center justify-center text-ivory transition-colors"
                aria-label="Previous reel"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-xs font-mono text-mist">
                {String(activeIdx + 1).padStart(2, '0')} / {String(verticalReels.length).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={next}
                className="w-11 h-11 rounded-full border border-white/20 hover:border-gold-400 bg-navy-900/80 flex items-center justify-center text-ivory transition-colors"
                aria-label="Next reel"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
