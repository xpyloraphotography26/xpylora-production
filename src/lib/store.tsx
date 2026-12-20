import React, { createContext, useContext, useEffect, useState } from 'react';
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
import { isSupabaseConfigured } from './supabase';
import { OWNER_EMAIL, makeId } from './utils';

const STORAGE_KEY = 'xpylora_studio_state_v1';

interface StudioState {
  lang: Lang;
  setLang: (l: Lang) => void;
  isSupabaseLive: boolean;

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
  const [seasonal, setSeasonal] = useState<SeasonalEffectSettings>(
    saved?.seasonal ?? DEFAULT_SEASONAL
  );
  const [watermark, setWatermark] = useState<WatermarkSettings>(
    saved?.watermark ?? DEFAULT_WATERMARK
  );
  const [galleryWatermark, setGalleryWatermark] = useState<WatermarkSettings>(
    saved?.galleryWatermark ?? DEFAULT_WATERMARK
  );
  const [announcement, setAnnouncement] = useState<AnnouncementBarSettings>(
    saved?.announcement ?? DEFAULT_ANNOUNCEMENT
  );
  const [equipment, setEquipment] = useState<EquipmentItem[]>(
    saved?.equipment ?? DEFAULT_EQUIPMENT
  );
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>(() => {
    const raw: PortfolioItem[] = saved?.portfolio ?? INITIAL_PORTFOLIO;
    return raw.filter((p: PortfolioItem) => {
      const id = String(p.id || '').toLowerCase();
      const url = String(p.image_url || '').toLowerCase();
      if (p.category === 'bts' || p.category === 'drone') return false;
      if (id === 'pf_bts_photo' || id === 'pf_bts_video' || id === 'pf_drone') return false;
      if (url.includes('/portfolio/bts-') || url.includes('/portfolio/drone-aerial')) return false;
      return true;
    }).map((p: PortfolioItem) => ({
      ...p,
      image_url: p.image_url?.startsWith('/portfolio/') ? p.image_url.replace(/\.jpe?g$/i, '.webp') : p.image_url,
    }));
  });
  const [videos, setVideos] = useState<VideoItem[]>(saved?.videos ?? INITIAL_VIDEOS);
  const [offers, setOffers] = useState<OfferItem[]>(saved?.offers ?? INITIAL_OFFERS);
  const [crew, setCrew] = useState<CrewMember[]>(() => {
    const raw: CrewMember[] = saved?.crew ?? INITIAL_CREW;
    return raw.map((c: CrewMember) => ({
      ...c,
      photo_url: c.photo_url?.startsWith('/crew/') ? c.photo_url.replace(/\.jpe?g$/i, '.webp') : c.photo_url,
    }));
  });
  const [reviews, setReviews] = useState<ReviewItem[]>(saved?.reviews ?? INITIAL_REVIEWS);
  const [availability, setAvailability] = useState<AvailabilitySlot[]>(saved?.availability ?? INITIAL_AVAILABILITY);
  const [bookings, setBookings] = useState<BookingItem[]>(saved?.bookings ?? []);
  const [quotes, setQuotes] = useState<QuoteItem[]>(saved?.quotes ?? []);
  const [albums, setAlbums] = useState<ClientAlbum[]>(saved?.albums ?? []);
  const [teamAccess, setTeamAccess] = useState<TeamAccessEntry[]>(saved?.teamAccess ?? DEFAULT_TEAM);
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>(saved?.activityLog ?? []);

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
  }, [lang, seasonal, watermark, galleryWatermark, announcement, equipment, portfolio, videos, offers, crew, reviews, availability, bookings, quotes, albums, teamAccess, activityLog]);

  const upsert = <T extends { id: string }>(
    setter: React.Dispatch<React.SetStateAction<T[]>>,
    item: T
  ) => {
    setter((prev) => {
      const id = item.id || makeId('item');
      const next = { ...item, id };
      const idx = prev.findIndex((p) => p.id === id);
      if (idx === -1) return [next, ...prev];
      const copy = [...prev];
      copy[idx] = next;
      return copy;
    });
  };

  const remove = <T extends { id: string }>(
    setter: React.Dispatch<React.SetStateAction<T[]>>,
    id: string
  ) => setter((prev) => prev.filter((p) => p.id !== id));

  return (
    <StudioContext.Provider
      value={{
        lang,
        setLang,
        isSupabaseLive: isSupabaseConfigured,
        seasonal,
        setSeasonal,
        watermark,
        setWatermark,
        galleryWatermark,
        setGalleryWatermark,
        announcement,
        setAnnouncement,
        equipment,
        upsertEquipment: (item) => upsert(setEquipment, item),
        deleteEquipment: (id) => remove(setEquipment, id),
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
            if (Array.isArray(parsed.equipment)) setEquipment(parsed.equipment);
            if (Array.isArray(parsed.portfolio)) setPortfolio(parsed.portfolio);
            if (Array.isArray(parsed.videos)) setVideos(parsed.videos);
            if (Array.isArray(parsed.offers)) setOffers(parsed.offers);
            if (Array.isArray(parsed.crew)) setCrew(parsed.crew);
            if (Array.isArray(parsed.reviews)) setReviews(parsed.reviews);
            if (Array.isArray(parsed.availability)) setAvailability(parsed.availability);
            if (Array.isArray(parsed.bookings)) setBookings(parsed.bookings);
            if (Array.isArray(parsed.quotes)) setQuotes(parsed.quotes);
            if (Array.isArray(parsed.albums)) setAlbums(parsed.albums);
            if (Array.isArray(parsed.teamAccess)) setTeamAccess(parsed.teamAccess);
            if (Array.isArray(parsed.activityLog)) setActivityLog(parsed.activityLog);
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
        upsertPortfolio: (item) => upsert(setPortfolio, item),
        deletePortfolio: (id) => remove(setPortfolio, id),
        upsertVideo: (item) => upsert(setVideos, item),
        deleteVideo: (id) => remove(setVideos, id),
        upsertOffer: (item) => upsert(setOffers, item),
        deleteOffer: (id) => remove(setOffers, id),
        upsertCrew: (item) => upsert(setCrew, item),
        deleteCrew: (id) => remove(setCrew, id),
        upsertReview: (item) => upsert(setReviews, item),
        deleteReview: (id) => remove(setReviews, id),
        upsertAvailability: (item) => upsert(setAvailability, item),
        deleteAvailability: (id) => remove(setAvailability, id),
        upsertBooking: (item) => upsert(setBookings, item),
        deleteBooking: (id) => remove(setBookings, id),
        upsertQuote: (item) => upsert(setQuotes, item),
        deleteQuote: (id) => remove(setQuotes, id),
        upsertAlbum: (item) => upsert(setAlbums, item),
        deleteAlbum: (id) => remove(setAlbums, id),
        upsertTeamAccess: (item) => upsert(setTeamAccess, item),
        deleteTeamAccess: (id) => {
          // Owner account cannot be accidentally removed
          setTeamAccess((prev) => prev.filter((t) => t.id !== id || t.role === 'owner'));
        },
        logActivity: (action, detail, actor = 'Admin Studio') => {
          const entry: ActivityLogEntry = {
            id: makeId('log'),
            action,
            detail,
            actor,
            created_at: new Date().toISOString(),
          };
          setActivityLog((prev) => [entry, ...prev].slice(0, 150));
        },
        clearActivityLog: () => setActivityLog([]),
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
