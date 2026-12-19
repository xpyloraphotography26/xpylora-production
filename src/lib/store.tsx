import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  ActivityLogEntry,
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
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>(saved?.portfolio ?? INITIAL_PORTFOLIO);
  const [videos, setVideos] = useState<VideoItem[]>(saved?.videos ?? INITIAL_VIDEOS);
  const [offers, setOffers] = useState<OfferItem[]>(saved?.offers ?? INITIAL_OFFERS);
  const [crew, setCrew] = useState<CrewMember[]>(saved?.crew ?? INITIAL_CREW);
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
          activityLog,
        })
      );
    } catch {
      // Ignore storage quota errors in restricted browsers
    }
  }, [lang, seasonal, portfolio, videos, offers, crew, reviews, availability, bookings, quotes, albums, teamAccess, activityLog]);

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
