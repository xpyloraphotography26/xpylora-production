import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  ActivityLogEntry,
  AnnouncementBarSettings,
  EquipmentItem,
  WatermarkSettings,
  AvailabilitySlot,
  BookingItem,
  ClientAlbum,
  CrewMember,
  Lang,
  OfferItem,
  PortfolioItem,
  QuoteItem,
  ReviewItem,
  SeasonalEffectSettings,
  TeamAccessEntry,
  VideoItem,
} from '../types';
import {
  INITIAL_AVAILABILITY,
  INITIAL_CREW,
  INITIAL_OFFERS,
  INITIAL_PORTFOLIO,
  INITIAL_REVIEWS,
  INITIAL_VIDEOS,
} from '../data/seed';
import { isSupabaseConfigured, supabase } from './supabase';
import { OWNER_EMAIL, makeId } from './utils';

const STORAGE_KEY = 'xpylora_studio_state_v1';

export type SyncStatus = 'local' | 'syncing' | 'live' | 'error';

type SyncKey =
  | 'seasonal'
  | 'watermark'
  | 'galleryWatermark'
  | 'announcement'
  | 'equipment'
  | 'portfolio'
  | 'videos'
  | 'offers'
  | 'crew'
  | 'reviews'
  | 'availability'
  | 'bookings'
  | 'quotes'
  | 'albums'
  | 'teamAccess'
  | 'activityLog';

interface StudioState {
  lang: Lang;
  setLang: (l: Lang) => void;
  isSupabaseLive: boolean;
  syncStatus: SyncStatus;
  syncError: string;
  lastSyncedAt: string | null;
  pushAllToCloud: () => Promise<boolean>;
  pullAllFromCloud: () => Promise<boolean>;

  seasonal: SeasonalEffectSettings;
  setSeasonal: (next: SeasonalEffectSettings) => void;

  watermark: WatermarkSettings;
  setWatermark: (next: WatermarkSettings) => void;
  galleryWatermark: WatermarkSettings;
  setGalleryWatermark: (next: WatermarkSettings) => void;

  announcement: AnnouncementBarSettings;
  setAnnouncement: (next: AnnouncementBarSettings) => void;

  equipment: EquipmentItem[];
  upsertEquipment: (item: EquipmentItem) => void;
  deleteEquipment: (id: string) => void;

  exportBackupJson: () => string;
  importBackupJson: (jsonText: string) => boolean;

  portfolio: PortfolioItem[];
  videos: VideoItem[];
  offers: OfferItem[];
  crew: CrewMember[];
  reviews: ReviewItem[];
  availability: AvailabilitySlot[];
  bookings: BookingItem[];
  quotes: QuoteItem[];
  albums: ClientAlbum[];
  teamAccess: TeamAccessEntry[];
  activityLog: ActivityLogEntry[];

  // CRUD helpers
  upsertPortfolio: (item: PortfolioItem) => void;
  deletePortfolio: (id: string) => void;

  upsertVideo: (item: VideoItem) => void;
  deleteVideo: (id: string) => void;

  upsertOffer: (item: OfferItem) => void;
  deleteOffer: (id: string) => void;

  upsertCrew: (item: CrewMember) => void;
  deleteCrew: (id: string) => void;

  upsertReview: (item: ReviewItem) => void;
  deleteReview: (id: string) => void;

  upsertAvailability: (item: AvailabilitySlot) => void;
  deleteAvailability: (id: string) => void;

  upsertBooking: (item: BookingItem) => void;
  deleteBooking: (id: string) => void;

  upsertQuote: (item: QuoteItem) => void;
  deleteQuote: (id: string) => void;

  upsertAlbum: (item: ClientAlbum) => void;
  deleteAlbum: (id: string) => void;

  upsertTeamAccess: (item: TeamAccessEntry) => void;
  deleteTeamAccess: (id: string) => void;
  logActivity: (action: string, detail: string, actor?: string) => void;
  clearActivityLog: () => void;
}

const DEFAULT_TEAM: TeamAccessEntry[] = [
  {
    id: 'team_owner',
    email: OWNER_EMAIL,
    display_name: 'Owner Account',
    role: 'owner',
    status: 'approved',
    updated_at: new Date().toISOString().slice(0, 10),
  },
];

const DEFAULT_WATERMARK: WatermarkSettings = {
  enabled: false,
  size_pct: 18,
  opacity: 0.45,
  position: 'right_top',
  x_pct: 88,
  y_pct: 12,
};

const DEFAULT_ANNOUNCEMENT: AnnouncementBarSettings = {
  enabled: false,
  text_en: 'Now booking 2027 Weddings & Live Productions — Gampaha & Island-Wide!',
  text_si: '2027 විවාහ මංගල්‍ය සහ සජීවී විකාශන දැන් වෙන්කරවා ගන්න — ගම්පහ සහ දිවයින පුරා!',
  link_url: '/#inquiry',
};

const DEFAULT_EQUIPMENT: EquipmentItem[] = [
  { id: 'eq_1', name: 'Primary Mirrorless Camera Body', category: 'Camera', quantity: 2, assigned_to: 'Matheesha / Thinula', ready: true },
  { id: 'eq_2', name: 'Drone Kit + Spare Batteries', category: 'Drone', quantity: 1, assigned_to: 'Matheesha Mihiranga', ready: true },
  { id: 'eq_3', name: 'OBS Multi-Cam Capture & Switcher PC', category: 'Live / OBS', quantity: 1, assigned_to: 'Thinula Nethsuka', ready: true },
];

const DEFAULT_SEASONAL: SeasonalEffectSettings = {
  mode: 'auto',
  preview_month: null,
};

function sanitizePortfolio(list: PortfolioItem[]): PortfolioItem[] {
  return list
    .filter((p: PortfolioItem) => {
      const id = String(p.id || '').toLowerCase();
      const url = String(p.image_url || '').toLowerCase();
      if (p.category === 'bts' || p.category === 'drone') return false;
      if (id === 'pf_bts_photo' || id === 'pf_bts_video' || id === 'pf_drone') return false;
      if (url.includes('/portfolio/bts-') || url.includes('/portfolio/drone-aerial')) return false;
      return true;
    })
    .map((p: PortfolioItem) => ({
      ...p,
      image_url: p.image_url?.startsWith('/portfolio/')
        ? p.image_url.replace(/\.jpe?g$/i, '.webp')
        : p.image_url,
    }));
}

function sanitizeCrew(list: CrewMember[]): CrewMember[] {
  return list.map((c: CrewMember) => ({
    ...c,
    photo_url: c.photo_url?.startsWith('/crew/')
      ? c.photo_url.replace(/\.jpe?g$/i, '.webp')
      : c.photo_url,
  }));
}

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const StudioContext = createContext<StudioState | null>(null);

export const StudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const saved = loadSaved();
  const [lang, setLang] = useState<Lang>(saved?.lang === 'si' ? 'si' : 'en');
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(isSupabaseConfigured ? 'syncing' : 'local');
  const [syncError, setSyncError] = useState<string>('');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const currentUserEmailRef = useRef<string>('');

  const [seasonal, setSeasonalState] = useState<SeasonalEffectSettings>(
    saved?.seasonal ?? DEFAULT_SEASONAL
  );
  const [watermark, setWatermarkState] = useState<WatermarkSettings>(
    saved?.watermark ?? DEFAULT_WATERMARK
  );
  const [galleryWatermark, setGalleryWatermarkState] = useState<WatermarkSettings>(
    saved?.galleryWatermark ?? DEFAULT_WATERMARK
  );
  const [announcement, setAnnouncementState] = useState<AnnouncementBarSettings>(
    saved?.announcement ?? DEFAULT_ANNOUNCEMENT
  );
  const [equipment, setEquipment] = useState<EquipmentItem[]>(
    saved?.equipment ?? DEFAULT_EQUIPMENT
  );
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>(() =>
    sanitizePortfolio(saved?.portfolio ?? INITIAL_PORTFOLIO)
  );
  const [videos, setVideos] = useState<VideoItem[]>(saved?.videos ?? INITIAL_VIDEOS);
  const [offers, setOffers] = useState<OfferItem[]>(saved?.offers ?? INITIAL_OFFERS);
  const [crew, setCrew] = useState<CrewMember[]>(() =>
    sanitizeCrew(saved?.crew ?? INITIAL_CREW)
  );
  const [reviews, setReviews] = useState<ReviewItem[]>(saved?.reviews ?? INITIAL_REVIEWS);
  const [availability, setAvailability] = useState<AvailabilitySlot[]>(
    saved?.availability ?? INITIAL_AVAILABILITY
  );
  const [bookings, setBookings] = useState<BookingItem[]>(saved?.bookings ?? []);
  const [quotes, setQuotes] = useState<QuoteItem[]>(saved?.quotes ?? []);
  const [albums, setAlbums] = useState<ClientAlbum[]>(saved?.albums ?? []);
  const [teamAccess, setTeamAccess] = useState<TeamAccessEntry[]>(
    saved?.teamAccess ?? DEFAULT_TEAM
  );
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>(
    saved?.activityLog ?? []
  );

  // Mirror latest values in a ref so pushAllToCloud always uses fresh state
  const latestRef = useRef({
    seasonal,
    watermark,
    galleryWatermark,
    announcement,
    equipment,
    portfolio,
    videos,
    offers,
    crew,
    reviews,
    availability,
    bookings,
    quotes,
    albums,
    teamAccess,
    activityLog,
  });

  useEffect(() => {
    latestRef.current = {
      seasonal,
      watermark,
      galleryWatermark,
      announcement,
      equipment,
      portfolio,
      videos,
      offers,
      crew,
      reviews,
      availability,
      bookings,
      quotes,
      albums,
      teamAccess,
      activityLog,
    };
  }, [
    seasonal,
    watermark,
    galleryWatermark,
    announcement,
    equipment,
    portfolio,
    videos,
    offers,
    crew,
    reviews,
    availability,
    bookings,
    quotes,
    albums,
    teamAccess,
    activityLog,
  ]);

  // Apply a single key received from Supabase without echoing back
  const applyRemoteKey = useCallback((key: string, value: unknown) => {
    if (value === undefined || value === null) return;
    switch (key as SyncKey) {
      case 'seasonal':
        setSeasonalState(value as SeasonalEffectSettings);
        break;
      case 'watermark':
        setWatermarkState(value as WatermarkSettings);
        break;
      case 'galleryWatermark':
        setGalleryWatermarkState(value as WatermarkSettings);
        break;
      case 'announcement':
        setAnnouncementState(value as AnnouncementBarSettings);
        break;
      case 'equipment':
        if (Array.isArray(value)) setEquipment(value as EquipmentItem[]);
        break;
      case 'portfolio':
        if (Array.isArray(value)) setPortfolio(sanitizePortfolio(value as PortfolioItem[]));
        break;
      case 'videos':
        if (Array.isArray(value)) setVideos(value as VideoItem[]);
        break;
      case 'offers':
        if (Array.isArray(value)) setOffers(value as OfferItem[]);
        break;
      case 'crew':
        if (Array.isArray(value)) setCrew(sanitizeCrew(value as CrewMember[]));
        break;
      case 'reviews':
        if (Array.isArray(value)) setReviews(value as ReviewItem[]);
        break;
      case 'availability':
        if (Array.isArray(value)) setAvailability(value as AvailabilitySlot[]);
        break;
      case 'bookings':
        if (Array.isArray(value)) setBookings(value as BookingItem[]);
        break;
      case 'quotes':
        if (Array.isArray(value)) setQuotes(value as QuoteItem[]);
        break;
      case 'albums':
        if (Array.isArray(value)) setAlbums(value as ClientAlbum[]);
        break;
      case 'teamAccess':
        if (Array.isArray(value)) setTeamAccess(value as TeamAccessEntry[]);
        break;
      case 'activityLog':
        if (Array.isArray(value)) setActivityLog(value as ActivityLogEntry[]);
        break;
      default:
        break;
    }
  }, []);

  // Push a single key up to Supabase (only works when authenticated as staff/owner)
  const pushKeyToCloud = useCallback(async (key: SyncKey, value: unknown) => {
    if (!supabase) return;
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData?.session?.user;
      if (!user) return; // Anonymous visitors use RPCs for bookings/reviews

      const actorEmail = user.email || currentUserEmailRef.current || 'admin';
      currentUserEmailRef.current = actorEmail;

      const { error } = await supabase.from('studio_sync').upsert(
        {
          key,
          value,
          updated_at: new Date().toISOString(),
          updated_by: actorEmail,
        },
        { onConflict: 'key' }
      );
      if (error) {
        setSyncStatus('error');
        setSyncError(error.message);
      } else {
        setSyncStatus('live');
        setSyncError('');
        setLastSyncedAt(new Date().toISOString());
      }
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Sync failed');
    }
  }, []);

  const pullAllFromCloud = useCallback(async (): Promise<boolean> => {
    if (!supabase) {
      setSyncStatus('local');
      return false;
    }
    try {
      setSyncStatus('syncing');
      const { data, error } = await supabase.from('studio_sync').select('key, value');
      if (error) {
        setSyncStatus('error');
        setSyncError(error.message);
        return false;
      }
      if (Array.isArray(data)) {
        for (const row of data) {
          if (row && typeof row.key === 'string') {
            applyRemoteKey(row.key, row.value);
          }
        }
      }
      setSyncStatus('live');
      setSyncError('');
      setLastSyncedAt(new Date().toISOString());
      return true;
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Failed to load live data');
      return false;
    }
  }, [applyRemoteKey]);

  const pushAllToCloud = useCallback(async (): Promise<boolean> => {
    if (!supabase) {
      setSyncStatus('local');
      setSyncError('Supabase env variables are missing on this deployment.');
      return false;
    }
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData?.session?.user;
      if (!user) {
        setSyncStatus('error');
        setSyncError('No active Supabase session. Please sign in again.');
        return false;
      }
      setSyncStatus('syncing');
      const now = new Date().toISOString();
      const actor = user.email || 'admin';
      const cur = latestRef.current;
      const keys = Object.keys(cur) as SyncKey[];
      const failures: string[] = [];

      for (const key of keys) {
        const { error } = await supabase
          .from('studio_sync')
          .upsert(
            {
              key,
              value: cur[key],
              updated_at: now,
              updated_by: actor,
            },
            { onConflict: 'key' }
          );
        if (error) {
          failures.push(`${key}: ${error.message}`);
        }
      }

      if (failures.length > 0) {
        setSyncStatus('error');
        setSyncError(failures.join(' | '));
        return false;
      }
      setSyncStatus('live');
      setSyncError('');
      setLastSyncedAt(now);
      return true;
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Push failed');
      return false;
    }
  }, []);

  // Initial pull + Auth change listener + Supabase Realtime WebSocket + window focus refresh
  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      currentUserEmailRef.current = data?.session?.user?.email || '';
      pullAllFromCloud();
    });

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      currentUserEmailRef.current = session?.user?.email || '';
      // Re-pull so newly signed-in admin immediately receives private keys too
      pullAllFromCloud();
    });

    const channel = supabase
      .channel('xpylora-studio-live-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'studio_sync' },
        (payload) => {
          const row = payload.new as { key?: string; value?: unknown } | undefined;
          if (row && typeof row.key === 'string') {
            applyRemoteKey(row.key, row.value);
            setSyncStatus('live');
            setLastSyncedAt(new Date().toISOString());
          }
        }
      )
      .subscribe();

    const onFocus = () => {
      pullAllFromCloud();
    };
    window.addEventListener('focus', onFocus);

    return () => {
      authSub?.subscription?.unsubscribe();
      supabase?.removeChannel(channel);
      window.removeEventListener('focus', onFocus);
    };
  }, [applyRemoteKey, pullAllFromCloud]);

  // Persist local cache so refreshes and offline opens stay instant
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          lang,
          seasonal,
          watermark,
          galleryWatermark,
          announcement,
          equipment,
          portfolio,
          videos,
          offers,
          crew,
          reviews,
          availability,
          bookings,
          quotes,
          albums,
          teamAccess,
          activityLog,
        })
      );
    } catch {
      // Ignore storage quota errors in restricted browsers
    }
  }, [
    lang,
    seasonal,
    watermark,
    galleryWatermark,
    announcement,
    equipment,
    portfolio,
    videos,
    offers,
    crew,
    reviews,
    availability,
    bookings,
    quotes,
    albums,
    teamAccess,
    activityLog,
  ]);

  const setSeasonal = (next: SeasonalEffectSettings) => {
    setSeasonalState(next);
    void pushKeyToCloud('seasonal', next);
  };

  const setWatermark = (next: WatermarkSettings) => {
    setWatermarkState(next);
    void pushKeyToCloud('watermark', next);
  };

  const setGalleryWatermark = (next: WatermarkSettings) => {
    setGalleryWatermarkState(next);
    void pushKeyToCloud('galleryWatermark', next);
  };

  const setAnnouncement = (next: AnnouncementBarSettings) => {
    setAnnouncementState(next);
    void pushKeyToCloud('announcement', next);
  };

  const upsert = <T extends { id: string }>(
    key: SyncKey,
    setter: React.Dispatch<React.SetStateAction<T[]>>,
    item: T
  ) => {
    setter((prev) => {
      const id = item.id || makeId('item');
      const next = { ...item, id };
      const idx = prev.findIndex((p) => p.id === id);
      const updated = idx === -1 ? [next, ...prev] : prev.map((p, i) => (i === idx ? next : p));
      void pushKeyToCloud(key, updated);
      return updated;
    });
  };

  const remove = <T extends { id: string }>(
    key: SyncKey,
    setter: React.Dispatch<React.SetStateAction<T[]>>,
    id: string
  ) => {
    setter((prev) => {
      const updated = prev.filter((p) => p.id !== id);
      void pushKeyToCloud(key, updated);
      return updated;
    });
  };

  const upsertBooking = (item: BookingItem) => {
    const id = item.id || makeId('bkg');
    const next: BookingItem = { ...item, id };
    setBookings((prev) => {
      const idx = prev.findIndex((p) => p.id === id);
      const updated = idx === -1 ? [next, ...prev] : prev.map((p, i) => (i === idx ? next : p));
      if (supabase && currentUserEmailRef.current) {
        void pushKeyToCloud('bookings', updated);
      } else if (supabase) {
        // Public inquiry submission via security-definer RPC
        void supabase.rpc('submit_public_booking', { booking: next }).then(({ error }) => {
          if (error) {
            setSyncError(error.message);
          } else {
            setLastSyncedAt(new Date().toISOString());
          }
        });
      }
      return updated;
    });
  };

  const upsertReview = (item: ReviewItem) => {
    const id = item.id || makeId('rev');
    const next: ReviewItem = { ...item, id };
    setReviews((prev) => {
      const idx = prev.findIndex((p) => p.id === id);
      const updated = idx === -1 ? [next, ...prev] : prev.map((p, i) => (i === idx ? next : p));
      if (supabase && currentUserEmailRef.current) {
        void pushKeyToCloud('reviews', updated);
      } else if (supabase) {
        // Public visitor review submission via security-definer RPC (forced approved = false)
        void supabase.rpc('submit_public_review', { review: next }).then(({ error }) => {
          if (error) {
            setSyncError(error.message);
          } else {
            setLastSyncedAt(new Date().toISOString());
          }
        });
      }
      return updated;
    });
  };

  return (
    <StudioContext.Provider
      value={{
        lang,
        setLang,
        isSupabaseLive: isSupabaseConfigured,
        syncStatus,
        syncError,
        lastSyncedAt,
        pushAllToCloud,
        pullAllFromCloud,
        seasonal,
        setSeasonal,
        watermark,
        setWatermark,
        galleryWatermark,
        setGalleryWatermark,
        announcement,
        setAnnouncement,
        equipment,
        upsertEquipment: (item) => upsert('equipment', setEquipment, item),
        deleteEquipment: (id) => remove('equipment', setEquipment, id),
        exportBackupJson: () =>
          JSON.stringify(
            {
              exported_at: new Date().toISOString(),
              lang,
              seasonal,
              watermark,
              galleryWatermark,
              announcement,
              equipment,
              portfolio,
              videos,
              offers,
              crew,
              reviews,
              availability,
              bookings,
              quotes,
              albums,
              teamAccess,
              activityLog,
            },
            null,
            2
          ),
        importBackupJson: (jsonText: string) => {
          try {
            const parsed = JSON.parse(jsonText);
            if (!parsed || typeof parsed !== 'object') return false;
            if (parsed.seasonal) setSeasonal(parsed.seasonal);
            if (parsed.watermark) setWatermark(parsed.watermark);
            if (parsed.galleryWatermark) setGalleryWatermark(parsed.galleryWatermark);
            if (parsed.announcement) setAnnouncement(parsed.announcement);
            if (Array.isArray(parsed.equipment)) {
              setEquipment(parsed.equipment);
              void pushKeyToCloud('equipment', parsed.equipment);
            }
            if (Array.isArray(parsed.portfolio)) {
              const clean = sanitizePortfolio(parsed.portfolio);
              setPortfolio(clean);
              void pushKeyToCloud('portfolio', clean);
            }
            if (Array.isArray(parsed.videos)) {
              setVideos(parsed.videos);
              void pushKeyToCloud('videos', parsed.videos);
            }
            if (Array.isArray(parsed.offers)) {
              setOffers(parsed.offers);
              void pushKeyToCloud('offers', parsed.offers);
            }
            if (Array.isArray(parsed.crew)) {
              const cleanCrew = sanitizeCrew(parsed.crew);
              setCrew(cleanCrew);
              void pushKeyToCloud('crew', cleanCrew);
            }
            if (Array.isArray(parsed.reviews)) {
              setReviews(parsed.reviews);
              void pushKeyToCloud('reviews', parsed.reviews);
            }
            if (Array.isArray(parsed.availability)) {
              setAvailability(parsed.availability);
              void pushKeyToCloud('availability', parsed.availability);
            }
            if (Array.isArray(parsed.bookings)) {
              setBookings(parsed.bookings);
              void pushKeyToCloud('bookings', parsed.bookings);
            }
            if (Array.isArray(parsed.quotes)) {
              setQuotes(parsed.quotes);
              void pushKeyToCloud('quotes', parsed.quotes);
            }
            if (Array.isArray(parsed.albums)) {
              setAlbums(parsed.albums);
              void pushKeyToCloud('albums', parsed.albums);
            }
            if (Array.isArray(parsed.teamAccess)) {
              setTeamAccess(parsed.teamAccess);
              void pushKeyToCloud('teamAccess', parsed.teamAccess);
            }
            if (Array.isArray(parsed.activityLog)) {
              setActivityLog(parsed.activityLog);
              void pushKeyToCloud('activityLog', parsed.activityLog);
            }
            return true;
          } catch {
            return false;
          }
        },
        portfolio,
        videos,
        offers,
        crew,
        reviews,
        availability,
        bookings,
        quotes,
        albums,
        teamAccess,
        activityLog,
        upsertPortfolio: (item) => upsert('portfolio', setPortfolio, item),
        deletePortfolio: (id) => remove('portfolio', setPortfolio, id),
        upsertVideo: (item) => upsert('videos', setVideos, item),
        deleteVideo: (id) => remove('videos', setVideos, id),
        upsertOffer: (item) => upsert('offers', setOffers, item),
        deleteOffer: (id) => remove('offers', setOffers, id),
        upsertCrew: (item) => upsert('crew', setCrew, item),
        deleteCrew: (id) => remove('crew', setCrew, id),
        upsertReview,
        deleteReview: (id) => remove('reviews', setReviews, id),
        upsertAvailability: (item) => upsert('availability', setAvailability, item),
        deleteAvailability: (id) => remove('availability', setAvailability, id),
        upsertBooking,
        deleteBooking: (id) => remove('bookings', setBookings, id),
        upsertQuote: (item) => upsert('quotes', setQuotes, item),
        deleteQuote: (id) => remove('quotes', setQuotes, id),
        upsertAlbum: (item) => upsert('albums', setAlbums, item),
        deleteAlbum: (id) => remove('albums', setAlbums, id),
        upsertTeamAccess: (item) => upsert('teamAccess', setTeamAccess, item),
        deleteTeamAccess: (id) => {
          setTeamAccess((prev) => {
            const updated = prev.filter((t) => t.id !== id || t.role === 'owner');
            void pushKeyToCloud('teamAccess', updated);
            return updated;
          });
        },
        logActivity: (action, detail, actor) => {
          const entry: ActivityLogEntry = {
            id: makeId('log'),
            action,
            detail,
            actor: actor || currentUserEmailRef.current || 'Admin Studio',
            created_at: new Date().toISOString(),
          };
          setActivityLog((prev) => {
            const updated = [entry, ...prev].slice(0, 150);
            void pushKeyToCloud('activityLog', updated);
            return updated;
          });
        },
        clearActivityLog: () => {
          setActivityLog([]);
          void pushKeyToCloud('activityLog', []);
        },
      }}
    >
      {children}
    </StudioContext.Provider>
  );
};

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used inside StudioProvider');
  return ctx;
}
