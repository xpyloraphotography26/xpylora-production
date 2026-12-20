import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Film, Plane, Radio, ArrowRight, ChevronLeft, ChevronRight, MessageCircle, Download, ChevronDown, MapPin, Instagram, Phone, CheckCircle2, AlertCircle, ExternalLink, Star, Sparkles, Upload, RotateCcw, Printer, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useStudio } from '../lib/store';
import { t } from '../i18n/translations';
import { PortfolioCategory } from '../types';
import {
  WHATSAPP_MAIN,
  buildWhatsAppUrl,
  formatDisplayDate,
  generateReferenceCode,
  getColomboPlusDays,
  isOfferActive,
  isSafeHttpsUrl,
  isValidSriLankanPhone,
  sanitizeSriLankanPhoneInput,
  makeId,
} from '../lib/utils';
import { SOCIAL_LINKS } from '../data/seed';
import { Lightbox } from '../components/Lightbox';
import { MonthlyCalendar } from '../components/MonthlyCalendar';
import { ReelsCarousel } from '../components/ReelsCarousel';
import { AnnouncementBar } from '../components/AnnouncementBar';

const SERVICE_ICONS = {
  photography: Camera,
  cinematography: Film,
  drone: Plane,
  live: Radio,
};

const SERVICE_IMAGES: Record<string, string> = {
  photography: '/services/photography.webp',
  cinematography: '/services/videography.webp',
  drone: '/services/drone.webp',
  live: '/services/live-production.webp',
};

const HERO_SLIDES = [
  { base: '/hero/slide-1-photo',    alt: 'Wedding photography Gampaha Sri Lanka & event photography Sri Lanka — XPYLORA Production' },
  { base: '/hero/slide-2-video',    alt: 'Event videography Gampaha & cinematography — XPYLORA Production' },
  { base: '/hero/slide-3-drone',    alt: 'Drone videography services Sri Lanka & drone photography — XPYLORA Production' },
  { base: '/hero/slide-4-live',     alt: 'Multi-camera live production & broadcasting' },
  { base: '/hero/slide-5-gear',     alt: 'Sony Alpha cameras & DJI Ronin cinema gear — XPYLORA Production' },
];

const PACKAGE_TIER_OPTIONS = [
  'Silver Package',
  'Gold Package',
  'Platinum Package',
  'Custom / Discuss on WhatsApp',
];

const FILTER_CATEGORIES: Array<'all' | PortfolioCategory> = [
  'all',
  'wedding',
  'preshoot',
  'engagement',
  'homecoming',
  'cultural',
  'religious',
  'birthday',
  'corporate',
  'music_video',
  'live',
];

const EVENT_TYPE_OPTIONS = [
  'Wedding Day',
  'Homecoming',
  'Pre-Shoot',
  'Engagement',
  'Cultural / Religious Event',
  'School / Academic Event',
  'Birthday / Family Event',
  'Corporate / Live Production',
  'Music Video / Drone Only',
  'Other Event',
];

const SERVICE_CHOICES = ['Photography', 'Cinematography / Video', 'Drone Coverage', 'Live Broadcasting'];

export const HomePage: React.FC = () => {
  const { lang, portfolio, videos, offers, crew, reviews, availability, galleryWatermark, upsertBooking, upsertReview, isSupabaseLive } =
    useStudio();
  const text = t(lang);

  // Full-bleed Hero carousel
  const [heroIdx, setHeroIdx] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  // Portfolio filtering & lightbox
  const [activeCategory, setActiveCategory] = useState<'all' | PortfolioCategory>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [offerLightbox, setOfferLightbox] = useState<{ src: string; alt: string } | null>(null);
  const [offerZoom, setOfferZoom] = useState(1);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);
  const handleOfferTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDistRef.current = Math.hypot(dx, dy);
      pinchStartZoomRef.current = offerZoom;
    }
  };
  const handleOfferTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const next = pinchStartZoomRef.current * (dist / pinchStartDistRef.current);
      setOfferZoom(Math.max(1, Math.min(4, +next.toFixed(2))));
    }
  };
  const handleOfferTouchEnd = () => {
    pinchStartDistRef.current = null;
  };

  useEffect(() => {
    if (!offerLightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOfferLightbox(null);
        setOfferZoom(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [offerLightbox]);

  const visiblePortfolio = useMemo(() => {
    const pub = portfolio.filter((p) => p.published).sort((a, b) => a.sort_order - b.sort_order);
    return activeCategory === 'all' ? pub : pub.filter((p) => p.category === activeCategory);
  }, [portfolio, activeCategory]);

  const activeOffers = useMemo(
    () => offers.filter((o) => o.published && isOfferActive(o.start_date, o.end_date)),
    [offers]
  );

  const publishedCrew = useMemo(
    () => crew.filter((c) => c.published).sort((a, b) => a.sort_order - b.sort_order),
    [crew]
  );

  const publishedVideos = useMemo(
    () => videos.filter((v) => v.published).sort((a, b) => a.sort_order - b.sort_order),
    [videos]
  );

  const approvedReviews = useMemo(() => reviews.filter((r) => r.approved), [reviews]);


  const minEventDate = useMemo(() => getColomboPlusDays(2), []);

  // FAQ state
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [revForm, setRevForm] = useState({ name: '', contact: '', eventType: 'Wedding Day', rating: 5, comment: '' });
  const [revSubmitted, setRevSubmitted] = useState(false);
  const [revError, setRevError] = useState('');

  // Inquiry form state
  const initialFormState = {
    name: '',
    phone: '',
    email: '',
    eventType: 'Wedding Day',
    otherEventType: '',
    packageTier: 'Gold Package',
    eventDate: '',
    startTime: '',
    duration: 'Full Day',
    location: '',
    venueType: 'Indoor / Hotel',
    guests: '',
    services: ['Photography', 'Cinematography / Video'] as string[],
    deliverables: '',
    notes: '',
    consent: false,
  };
  const [form, setForm] = useState(initialFormState);
  const [attachmentName, setAttachmentName] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [formError, setFormError] = useState<string>('');
  const [submittedRef, setSubmittedRef] = useState<{
    code: string;
    waUrl: string;
    snapshot: {
      name: string;
      phone: string;
      email: string;
      eventType: string;
      packageTier: string;
      eventDate: string;
      startTime: string;
      duration: string;
      location: string;
      guests: string;
      services: string[];
      notes: string;
      attachmentName: string;
      createdAt: string;
    };
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleClearForm = () => {
    setForm(initialFormState);
    setAttachmentName('');
    setFormError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDownloadInquiryPdf = (data: NonNullable<typeof submittedRef>) => {
    const { code, snapshot } = data;
    const esc = (s: string) =>
      String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const origin = window.location.origin;
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>XPYLORA Inquiry ${esc(code)}</title>
<style>
  @page { size: A4; margin: 10mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { margin: 0; padding: 28px; background: #050D1C !important; color: #F7F2E9 !important; font-family: 'Segoe UI', Arial, sans-serif; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; border-bottom: 2px solid rgba(211,175,112,0.5); padding-bottom: 18px; margin-bottom: 22px; }
  .brand { display: flex; gap: 14px; align-items: center; }
  .brand img { height: 58px; width: auto; object-fit: contain; }
  .brand h1 { margin: 0; font-size: 20px; letter-spacing: 0.08em; color: #E5CA95; }
  .brand p { margin: 2px 0; font-size: 11px; color: #94A3B8; }
  .ref-box { text-align: right; background: #0B1A30; border: 1px solid rgba(211,175,112,0.45); border-radius: 10px; padding: 10px 14px; }
  .ref-box .label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.14em; color: #D3AF70; font-weight: bold; }
  .ref-box .code { font-family: monospace; font-size: 16px; font-weight: bold; color: #F7F2E9; margin-top: 2px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 18px; }
  .card { border: 1px solid rgba(211,175,112,0.28); border-radius: 12px; padding: 16px; background: #0B1A30 !important; }
  .card h3 { margin: 0 0 10px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.14em; color: #D3AF70; }
  .row { font-size: 13px; margin: 5px 0; color: #F7F2E9; }
  .row strong { color: #E5CA95; }
  .badge { display: inline-block; background: #D3AF70 !important; color: #050D1C !important; padding: 5px 12px; border-radius: 99px; font-size: 12px; font-weight: bold; }
  .notes { border: 1px solid rgba(211,175,112,0.28); border-radius: 12px; padding: 14px 16px; margin-top: 16px; font-size: 13px; white-space: pre-line; background: #0B1A30 !important; color: #F7F2E9; }
  .footer { margin-top: 28px; padding-top: 14px; border-top: 1px solid rgba(211,175,112,0.3); font-size: 11px; color: #94A3B8; display: flex; justify-content: space-between; gap: 12px; }
  @media print { html, body { background: #050D1C !important; padding: 14px; } }
</style>
</head>
<body>
  <div class="header">
    <div class="brand">
      <img src="${origin}/brand/logo-white.png" alt="XPYLORA Logo" />
      <div>
        <h1>XPYLORA PRODUCTION</h1>
        <p>Where Creativity Meets the Lens</p>
        <p>Gampaha, Sri Lanka · Island-Wide Service</p>
        <p>070 688 8055 / 071 035 7910 · xpyloraphotography26@gmail.com</p>
      </div>
    </div>
    <div class="ref-box">
      <div class="label">Quotation Request</div>
      <div class="code">${esc(code)}</div>
      <div style="font-size:11px;color:#64748b;margin-top:4px;">${esc(snapshot.createdAt)}</div>
    </div>
  </div>

  <div class="grid">
    <div class="card">
      <h3>Client Details</h3>
      <div class="row"><strong>Name:</strong> ${esc(snapshot.name)}</div>
      <div class="row"><strong>Phone:</strong> ${esc(snapshot.phone)}</div>
      ${snapshot.email ? `<div class="row"><strong>Email:</strong> ${esc(snapshot.email)}</div>` : ''}
    </div>
    <div class="card">
      <h3>Selected Package</h3>
      <div class="row"><span class="badge">${esc(snapshot.packageTier)}</span></div>
      <div class="row" style="margin-top:8px;"><strong>Event:</strong> ${esc(snapshot.eventType)}</div>
    </div>
  </div>

  <div class="card">
    <h3>Event Details</h3>
    <div class="grid" style="margin-bottom:0;">
      <div>
        <div class="row"><strong>Event Date:</strong> ${esc(snapshot.eventDate)}</div>
        <div class="row"><strong>Start Time:</strong> ${esc(snapshot.startTime || 'TBD')}</div>
        <div class="row"><strong>Duration:</strong> ${esc(snapshot.duration)}</div>
      </div>
      <div>
        <div class="row"><strong>Location:</strong> ${esc(snapshot.location)}</div>
        ${snapshot.guests ? `<div class="row"><strong>Guests:</strong> ${esc(snapshot.guests)}</div>` : ''}
        <div class="row"><strong>Services:</strong> ${esc(snapshot.services.join(', ') || 'To discuss')}</div>
      </div>
    </div>
    ${snapshot.attachmentName ? `<div class="row" style="margin-top:8px;"><strong>Reference File:</strong> ${esc(snapshot.attachmentName)}</div>` : ''}
  </div>

  ${snapshot.notes ? `<div class="notes"><strong>Additional Notes:</strong>
${esc(snapshot.notes)}</div>` : ''}

  <div class="footer">
    <span>Note: Submitting an inquiry does not automatically reserve a date. Final pricing & confirmation via WhatsApp (+94 70 688 8055).</span>
    <span>xpyloraproduction.pages.dev</span>
  </div>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body>
</html>`;
    const win = window.open('', '_blank', 'width=900,height=700');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
    } else {
      window.print();
    }
  };

  const toggleService = (svc: string) => {
    setForm((prev) => ({
      ...prev,
      services: prev.services.includes(svc)
        ? prev.services.filter((s) => s !== svc)
        : [...prev.services, svc],
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setAttachmentName('');
      return;
    }
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type) || file.size > 10 * 1024 * 1024) {
      setFormError(text.inquiry.errorFile);
      e.target.value = '';
      setAttachmentName('');
      return;
    }
    setFormError('');
    setAttachmentName(file.name);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim() || !form.location.trim() || !form.eventDate) {
      setFormError(
        lang === 'si'
          ? 'කරුණාකර නම, දිනය සහ ස්ථානය සම්පූර්ණ කරන්න.'
          : 'Please fill in your name, event date, and location.'
      );
      return;
    }
    if (form.eventType === 'Other Event' && !form.otherEventType.trim()) {
      setFormError(
        lang === 'si'
          ? 'කරුණාකර "Other Event" වර්ගය අනිවාර්යයෙන්ම ටයිප් කරන්න.'
          : 'Please specify your event type in the "Other Event" field.'
      );
      return;
    }
    if (form.eventDate < minEventDate) {
      setFormError(
        lang === 'si'
          ? `කරුණාකර අවම වශයෙන් දින 2කට පෙර දැනුම් දෙන්න. (${minEventDate} හෝ ඊට පසු දිනයක් තෝරන්න.)`
          : `Bookings require at least 2 days advance notice. Please select ${minEventDate} or later.`
      );
      return;
    }
    if (!isValidSriLankanPhone(form.phone)) {
      setFormError(text.inquiry.errorPhone);
      return;
    }
    if (!form.consent) {
      setFormError(text.inquiry.errorConsent);
      return;
    }

    const finalEventType =
      form.eventType === 'Other Event' ? `Other: ${form.otherEventType.trim()}` : form.eventType;

    setSubmitting(true);
    try {
      const refCode = generateReferenceCode();
      upsertBooking({
        id: makeId('bkg'),
        reference_code: refCode,
        client_name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        event_type: finalEventType,
        package_tier: form.packageTier,
        event_date: form.eventDate,
        start_time: form.startTime || 'TBD',
        duration: form.duration,
        location: form.location.trim(),
        venue_type: form.venueType,
        guest_count: form.guests.trim() || undefined,
        services: form.services,
        deliverables: form.deliverables.trim() || undefined,
        notes: form.notes.trim() || undefined,
        attachment_name: attachmentName || undefined,
        status: 'new',
        total_amount: 0,
        payments: [],
        created_at: new Date().toISOString(),
      });

      const waMessage = [
        `Hello XPYLORA Production!`,
        `Inquiry Ref: ${refCode}`,
        `Name: ${form.name.trim()}`,
        `Phone: ${form.phone.trim()}`,
        `Event: ${finalEventType}`,
        `Package: ${form.packageTier}`,
        `Date: ${form.eventDate}`,
        `Location: ${form.location.trim()}`,
        `Services: ${form.services.join(', ') || 'To discuss'}`,
        form.notes.trim() ? `Notes: ${form.notes.trim()}` : '',
        `Please confirm availability and share quotation details.`,
      ]
        .filter(Boolean)
        .join('\n');

      setSubmittedRef({
        code: refCode,
        waUrl: buildWhatsAppUrl(WHATSAPP_MAIN, waMessage),
        snapshot: {
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          eventType: finalEventType,
          packageTier: form.packageTier,
          eventDate: form.eventDate,
          startTime: form.startTime || 'TBD',
          duration: form.duration,
          location: form.location.trim(),
          guests: form.guests.trim(),
          services: [...form.services],
          notes: form.notes.trim(),
          attachmentName,
          createdAt: new Date().toLocaleDateString('en-GB'),
        },
      });
    } catch {
      setFormError(text.inquiry.errorServer);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="bg-navy-900 text-ivory overflow-x-hidden">
      {/* FULL-BLEED CINEMATIC HERO CAROUSEL */}
      <section className="relative min-h-[82svh] sm:min-h-[92vh] flex items-center pt-24 pb-14 sm:pb-16 overflow-hidden img-shield">
        {HERO_SLIDES.map((slide, idx) => (
          <div
            key={slide.base}
            className={`absolute inset-0 transition-opacity duration-1000 ${
              idx === heroIdx ? 'opacity-100 z-0' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            <picture className="block w-full h-full">
              <source media="(max-width: 640px)" srcSet={`${slide.base}-mobile.webp`} type="image/webp" />
              <source media="(min-width: 1920px)" srcSet={`${slide.base}-tv.webp`} type="image/webp" />
              <img
                src={`${slide.base}-desktop.webp`}
                alt={slide.alt}
                width={1600}
                height={900}
                loading={idx === 0 ? 'eager' : 'lazy'}
                decoding="async"
                fetchPriority={idx === 0 ? 'high' : 'low'}
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                className="w-full h-full object-cover object-center protected-photo"
              />
            </picture>
            <div className="absolute inset-0 bg-navy-950/30 sm:bg-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-navy-950/85 via-navy-950/55 to-navy-950/15" />
            <div className="absolute inset-0 bg-gradient-to-t from-navy-900 via-transparent to-navy-950/40" />
          </div>
        ))}

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-gold-400/35 bg-navy-950/60 backdrop-blur-sm">
              <MapPin className="w-3.5 h-3.5 text-gold-400" />
              <span className="text-xs font-medium tracking-wide text-gold-300">
                {text.locationBadge}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="h-px w-10 bg-gold-400" />
              <p className="text-xs uppercase tracking-[0.26em] text-gold-300 font-medium">
                XPYLORA PRODUCTION
              </p>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.08] tracking-tight">
              <span className="block text-ivory">{lang === 'si' ? 'ඔබේ සුවිශේෂී මොහොත.' : 'Every Moment.'}</span>
              <span className="block italic gold-gradient-text mt-1">
                {lang === 'si' ? 'සදාකාලික සිනමාත්මක මතකයක්.' : 'Forever Framed.'}
              </span>
            </h1>

            <p className="text-base sm:text-lg text-ivory/85 max-w-xl leading-relaxed">
              {text.hero.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <a
                href="#inquiry"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-gold-400 text-navy-950 font-semibold text-sm hover:bg-gold-300 transition-colors shadow-gold"
              >
                <span>{text.hero.primaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="#portfolio"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-gold-400/50 bg-navy-950/40 backdrop-blur-sm text-ivory hover:bg-gold-400/15 font-medium text-sm transition-colors"
              >
                <span>{text.hero.secondaryCta}</span>
              </a>
              <a
                href={buildWhatsAppUrl(
                  WHATSAPP_MAIN,
                  'Hello XPYLORA Production! I would like to inquire about event coverage.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full border border-white/20 bg-navy-950/40 backdrop-blur-sm text-ivory/90 hover:border-emerald-400/60 hover:text-emerald-300 font-medium text-sm transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{text.hero.whatsappCta}</span>
              </a>
            </div>

            {/* Carousel Controls */}
            <div className="flex items-center gap-4 pt-6">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setHeroIdx((heroIdx - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
                  className="w-11 h-11 rounded-full border border-white/25 bg-navy-950/60 hover:border-gold-400 flex items-center justify-center text-ivory transition-colors"
                  aria-label="Previous slide"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setHeroIdx((heroIdx + 1) % HERO_SLIDES.length)}
                  className="w-11 h-11 rounded-full border border-white/25 bg-navy-950/60 hover:border-gold-400 flex items-center justify-center text-ivory transition-colors"
                  aria-label="Next slide"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono text-gold-300">
                <span>0{heroIdx + 1}</span>
                <span className="h-px w-12 bg-gold-400/40" />
                <span className="text-mist">0{HERO_SLIDES.length}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ACTIVE OFFERS */}
      {activeOffers.length > 0 && (
        <section className="py-12 bg-navy-950 border-y border-gold-400/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 text-gold-400 text-xs uppercase tracking-[0.22em] mb-5">
              <Sparkles className="w-4 h-4" />
              <span>{text.offers.eyebrow}</span>
            </div>
            <div className={
              activeOffers.length === 1
                ? 'max-w-5xl mx-auto grid grid-cols-1'
                : activeOffers.length === 2
                ? 'grid grid-cols-1 md:grid-cols-2 gap-6'
                : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
            }>
              {activeOffers.map((offer) => {
                const isSingle = activeOffers.length === 1;
                const offerTitle = lang === 'si' ? offer.title_si : offer.title_en;
                const offerDesc = lang === 'si' ? offer.description_si : offer.description_en;
                return (
                  <div
                    key={offer.id}
                    className={`editorial-card rounded-2xl border border-gold-400/20 ${
                      isSingle
                        ? 'p-5 sm:p-7 lg:p-8 grid md:grid-cols-12 gap-6 lg:gap-8 items-center'
                        : 'p-5 flex flex-col gap-4 h-full'
                    }`}
                  >
                    {offer.image_url && (
                      <button
                        type="button"
                        onClick={() => {
                          setOfferZoom(1);
                          setOfferLightbox({ src: offer.image_url!, alt: offerTitle });
                        }}
                        onContextMenu={(e) => e.preventDefault()}
                        className={`relative group rounded-xl overflow-hidden bg-navy-950/80 border border-white/15 img-shield shrink-0 cursor-zoom-in ${
                          isSingle
                            ? 'md:col-span-6 lg:col-span-5 w-full aspect-square max-h-[440px] mx-auto'
                            : 'w-full aspect-[4/3] max-h-[260px]'
                        }`}
                        aria-label={lang === 'si' ? 'පෝස්ටරය විශාල කර බලන්න' : 'Zoom offer poster'}
                      >
                        <img
                          src={offer.image_url}
                          alt={offerTitle}
                          draggable={false}
                          onContextMenu={(e) => e.preventDefault()}
                          className="w-full h-full object-contain protected-photo transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <div className="absolute inset-0 z-10" aria-hidden="true" />

                      </button>
                    )}
                    <div className={isSingle ? 'md:col-span-6 lg:col-span-7 space-y-4' : 'space-y-2 flex-1 flex flex-col'}>
                      {offer.highlight_tag && (
                        <span className="inline-block px-3 py-1 rounded-full bg-gold-400/20 border border-gold-400/35 text-gold-300 text-xs font-semibold">
                          {offer.highlight_tag}
                        </span>
                      )}
                      <h3 className={`font-serif text-ivory ${isSingle ? 'text-2xl sm:text-3xl lg:text-4xl leading-tight' : 'text-xl'}`}>
                        {offerTitle}
                      </h3>
                      <p className={`text-mist leading-relaxed ${isSingle ? 'text-sm sm:text-base max-w-2xl' : 'text-sm'}`}>
                        {offerDesc}
                      </p>
                      {offer.end_date && (
                        <p className="text-xs sm:text-sm text-gold-400/95 font-medium">
                          {lang === 'si' ? 'වලංගු අවසන් දිනය: ' : 'Valid until: '}
                          {formatDisplayDate(offer.end_date, lang)}
                        </p>
                      )}
                      {isSingle && (
                        <div className="flex flex-wrap items-center gap-3 pt-2">
                          <a
                            href="#inquiry"
                            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gold-400 text-navy-950 font-semibold text-xs sm:text-sm hover:bg-gold-300 transition-colors"
                          >
                            <span>{lang === 'si' ? 'දැන් වෙන්කරන්න' : 'Book This Offer'}</span>
                            <ArrowRight className="w-4 h-4" />
                          </a>
                          <a
                            href={buildWhatsAppUrl(
                              WHATSAPP_MAIN,
                              `Hello XPYLORA PRODUCTION! I would like to inquire about the offer: ${offerTitle}`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-emerald-400/40 bg-emerald-500/10 text-emerald-300 font-semibold text-xs sm:text-sm hover:bg-emerald-500/20 transition-colors"
                          >
                            <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                              <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.86 9.86 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.8 14.12c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.93-4.36-.15-.19-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1-2.41.26-.29.57-.36.76-.36.19 0 .38 0 .55.01.18.01.41-.07.64.49.24.58.82 2 .89 2.15.07.15.12.32.02.51-.09.19-.14.31-.29.48-.15.17-.31.38-.44.51-.15.15-.3.3-.13.6.17.29.76 1.25 1.63 2.02 1.12 1 2.06 1.31 2.35 1.46.29.15.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.65-.14.26.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.69-.17 1.37Z" />
                            </svg>
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* SERVICES WITH SHOWCASE IMAGES */}
      <section id="services" className="py-24 bg-navy-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-14 space-y-3">
            <p className="text-xs uppercase tracking-[0.24em] text-gold-400 font-medium">
              {text.services.eyebrow}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ivory">
              {text.services.title}
            </h2>
            <p className="text-mist leading-relaxed">{text.services.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {text.services.items.map((svc) => {
              const Icon = SERVICE_ICONS[svc.id as keyof typeof SERVICE_ICONS] || Camera;
              const imgSrc = SERVICE_IMAGES[svc.id] || '/services/photography.webp';
              return (
                <div
                  key={svc.id}
                  className="editorial-card editorial-card-hover rounded-2xl overflow-hidden flex flex-col justify-between img-shield"
                >
                  <div>
                    <div className="relative aspect-[16/10] bg-navy-800 overflow-hidden">
                      <img
                        src={imgSrc}
                        alt={svc.title}
                        loading="lazy"
                        draggable={false}
                        onContextMenu={(e) => e.preventDefault()}
                        className="w-full h-full object-cover protected-photo"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-navy-900/90 via-navy-900/20 to-transparent" />
                      <div className="absolute bottom-3 left-4 w-9 h-9 rounded-lg bg-navy-950/80 border border-gold-400/40 flex items-center justify-center text-gold-300">
                        <Icon className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="p-6">
                      <p className="text-[11px] uppercase tracking-[0.2em] text-gold-400 mb-2">
                        {svc.tag}
                      </p>
                      <h3 className="font-serif text-xl text-ivory mb-2.5">{svc.title}</h3>
                      <p className="text-sm text-mist leading-relaxed">{svc.desc}</p>
                    </div>
                  </div>
                  <div className="px-6 pb-6">
                    <a
                      href="#inquiry"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-300 hover:text-gold-400"
                    >
                      <span>{text.nav.quoteBtn}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="mt-8 text-xs sm:text-sm text-mist/90 border-l-2 border-gold-400/60 pl-4">
            {text.services.note}
          </p>
        </div>
      </section>

      {/* SCROLLING ANNOUNCEMENT TICKER DIRECTLY ABOVE CREW */}
      <AnnouncementBar />

      {/* CREW / LEADERSHIP (STATIC, NO ZOOM, NO RIGHT-CLICK DOWNLOAD) */}
      <section id="crew" className="py-24 bg-navy-950 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-14 space-y-3">
            <p className="text-xs uppercase tracking-[0.24em] text-gold-400 font-medium">
              {text.crew.eyebrow}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ivory">
              {text.crew.title}
            </h2>
            <p className="text-mist leading-relaxed">{text.crew.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {publishedCrew.map((member) => (
              <div
                key={member.id}
                className="editorial-card rounded-2xl overflow-hidden grid sm:grid-cols-5"
              >
                <div
                  className="relative sm:col-span-2 bg-navy-800 aspect-square max-h-[360px] sm:max-h-none sm:aspect-auto img-shield"
                  onContextMenu={(e) => e.preventDefault()}
                >
                  {member.photo_url ? (
                    <>
                      <img
                        src={member.photo_url}
                        alt={member.name}
                        draggable={false}
                        onContextMenu={(e) => e.preventDefault()}
                        className="w-full h-full object-cover object-top protected-photo"
                      />
                      {/* Blocks right-click / drag / zoom interaction */}
                      <div
                        className="absolute inset-0 z-10"
                        onContextMenu={(e) => e.preventDefault()}
                        aria-hidden="true"
                      />
                    </>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gold-400/40">
                      <Camera className="w-12 h-12" />
                    </div>
                  )}
                </div>
                <div className="sm:col-span-3 p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <h3 className="font-serif text-2xl text-ivory">{member.name}</h3>
                    <p className="text-xs font-semibold text-gold-300 mt-1.5 leading-relaxed">
                      {lang === 'si' ? member.title_si : member.title_en}
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-4">
                      {member.roles.map((r) => (
                        <span
                          key={r}
                          className="px-2.5 py-0.5 rounded-full bg-gold-400/10 border border-gold-400/25 text-[11px] text-gold-300"
                        >
                          {r}
                        </span>
                      ))}
                    </div>
                    <p className="text-sm text-mist mt-4 leading-relaxed">
                      {lang === 'si' ? member.bio_si : member.bio_en}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 pt-6 mt-4 border-t border-white/10 text-xs text-ivory/85">
                    {member.phone && (
                      <a href={`tel:${member.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1.5 hover:text-gold-300">
                        <Phone className="w-3.5 h-3.5 text-gold-400" />
                        <span>{member.phone}</span>
                      </a>
                    )}
                    {member.instagram && (
                      <a
                        href={`https://www.instagram.com/${member.instagram.replace(/^@/, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 hover:text-gold-300"
                      >
                        <Instagram className="w-3.5 h-3.5 text-gold-400" />
                        <span>@{member.instagram.replace(/^@/, '')}</span>
                      </a>
                    )}
                    {member.facebook && (
                      <a href={member.facebook.startsWith('http') ? member.facebook : `https://www.facebook.com/${member.facebook}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-gold-300">
                        <span>Facebook</span>
                      </a>
                    )}
                    {member.tiktok && (
                      <a href={member.tiktok.startsWith('http') ? member.tiktok : `https://www.tiktok.com/@${member.tiktok.replace(/^@/, '')}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-gold-300">
                        <span>TikTok</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* REVIEWS */}
      <section className="py-20 bg-navy-900 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10 space-y-3">
            <p className="text-xs uppercase tracking-[0.24em] text-gold-400 font-medium">
              {text.reviews.eyebrow}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ivory">
              {text.reviews.title}
            </h2>
            <p className="text-mist">{text.reviews.subtitle}</p>
            <div className="pt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setRevSubmitted(false);
                  setRevError('');
                  setReviewModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gold-400 text-navy-950 font-semibold text-xs hover:bg-gold-300 transition-colors"
              >
                <Star className="w-3.5 h-3.5 fill-current" />
                <span>Write a Review</span>
              </button>
              <a
                href="https://www.google.com/search?q=XPYLORA+PRODUCTION+Gampaha"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/20 bg-navy-950/70 text-ivory text-xs font-medium hover:border-gold-400 transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.5 12.27c0-.82-.07-1.61-.21-2.37H12v4.49h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.57-5.15 3.57-8.74Z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24Z"/>
                  <path fill="#FBBC05" d="M5.27 14.28a7.2 7.2 0 0 1 0-4.56v-3.1H1.27a12 12 0 0 0 0 10.76l4-3.1Z"/>
                  <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.6 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4 3.1C6.22 6.87 8.87 4.76 12 4.76Z"/>
                </svg>
                <span>Google Reviews</span>
              </a>
            </div>
          </div>

          {approvedReviews.length === 0 ? (
            <div className="editorial-card rounded-2xl p-8 text-center">
              <p className="font-serif text-xl text-ivory mb-1">{text.reviews.emptyTitle}</p>
              <p className="text-sm text-mist">{text.reviews.emptyDesc}</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {approvedReviews.map((rev) => (
                <div key={rev.id} className="editorial-card rounded-2xl p-6 space-y-3">
                  <div className="flex items-center gap-1 text-gold-400">
                    {Array.from({ length: Math.min(5, Math.max(1, rev.rating)) }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm text-ivory/90 leading-relaxed">“{rev.comment}”</p>
                  <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-ivory inline-flex items-center gap-1.5">{rev.client_name}{rev.verified ? <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[10px] font-semibold">✓ Verified</span> : null}</p>
                      <p className="text-xs text-mist">{rev.event_type}</p>
                    </div>
                    {rev.source === 'google' && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 text-slate-800 text-[10px] font-semibold shrink-0 shadow-sm">
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" aria-hidden="true">
                          <path fill="#4285F4" d="M23.5 12.27c0-.82-.07-1.61-.21-2.37H12v4.49h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.57-5.15 3.57-8.74Z"/>
                          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24Z"/>
                          <path fill="#FBBC05" d="M5.27 14.28a7.2 7.2 0 0 1 0-4.56v-3.1H1.27a12 12 0 0 0 0 10.76l4-3.1Z"/>
                          <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.6 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4 3.1C6.22 6.87 8.87 4.76 12 4.76Z"/>
                        </svg>
                        <span>Google</span>
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* PORTFOLIO GALLERY (PLACED AT THE BOTTOM AS REQUESTED, RIGHT-CLICK PROTECTED) */}
      <section id="portfolio" className="py-24 bg-navy-950 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10 space-y-3">
            <p className="text-xs uppercase tracking-[0.24em] text-gold-400 font-medium">
              {text.portfolio.eyebrow}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ivory">
              {text.portfolio.title}
            </h2>
            <p className="text-mist">{text.portfolio.subtitle}</p>
          </div>

          <div className="flex flex-nowrap overflow-x-auto sm:flex-wrap gap-2 pb-2 mb-8 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {FILTER_CATEGORIES.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all ${
                    active
                      ? 'bg-gold-400 text-navy-950 shadow-gold'
                      : 'bg-navy-800/80 text-ivory/80 border border-white/10 hover:border-gold-400/40'
                  }`}
                >
                  {text.portfolio.categories[cat]}
                </button>
              );
            })}
          </div>

          {visiblePortfolio.length === 0 ? (
            <div className="editorial-card rounded-2xl p-12 text-center">
              <Camera className="w-10 h-10 text-gold-400/60 mx-auto mb-3" />
              <p className="text-ivory/85 text-sm max-w-md mx-auto">{text.portfolio.empty}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {visiblePortfolio.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  onContextMenu={(e) => e.preventDefault()}
                  className="group relative rounded-2xl overflow-hidden bg-navy-800 border border-white/10 hover:border-gold-400/50 transition-all text-left aspect-[4/5] img-shield"
                >
                  <img
                    src={item.image_url}
                    alt={item.alt_text}
                    loading="lazy"
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500 protected-photo"
                  />
                  {galleryWatermark.enabled && (
                    <img
                      src="/brand/logo-white.png"
                      alt=""
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        width: `${galleryWatermark.size_pct}%`,
                        opacity: galleryWatermark.opacity,
                        pointerEvents: 'none',
                        zIndex: 15,
                        ...(galleryWatermark.position === 'right_top'
                          ? { top: '12px', right: '12px' }
                          : galleryWatermark.position === 'bottom_right'
                          ? { bottom: '12px', right: '12px' }
                          : galleryWatermark.position === 'center'
                          ? { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }
                          : { left: `${galleryWatermark.x_pct}%`, top: `${galleryWatermark.y_pct}%`, transform: 'translate(-50%, -50%)' }),
                      }}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/15 to-transparent opacity-90 group-hover:opacity-100 transition-opacity z-10" />
                  <div className="absolute bottom-0 inset-x-0 p-5 z-20">
                    <p className="text-[10px] uppercase tracking-[0.22em] text-gold-400 mb-1">
                      {item.custom_category || text.portfolio.categories[item.category]}
                    </p>
                    <p className="font-serif text-lg text-ivory">
                      {lang === 'si' ? item.title_si : item.title_en}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* FILMS & REELS */}
      <section id="films" className="py-20 bg-navy-950 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12 space-y-3">
            <p className="text-xs uppercase tracking-[0.24em] text-gold-400 font-medium">
              {text.films.eyebrow}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ivory">
              {text.films.title}
            </h2>
            <p className="text-mist">{text.films.subtitle}</p>
          </div>

          {publishedVideos.length === 0 ? (
            <div className="editorial-card rounded-2xl p-10 text-center space-y-4">
              <Film className="w-10 h-10 text-gold-400 mx-auto" />
              <h3 className="font-serif text-2xl text-ivory">{text.films.emptyTitle}</h3>
              <p className="text-sm text-mist max-w-lg mx-auto">{text.films.emptyDesc}</p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <a href={SOCIAL_LINKS.youtube} target="_blank" rel="noopener noreferrer" className="px-4 py-2 rounded-full bg-gold-400 text-navy-950 text-xs font-semibold hover:bg-gold-300">
                  YouTube
                </a>
                <a href={SOCIAL_LINKS.facebook} target="_blank" rel="noopener noreferrer" className="px-4 py-2 rounded-full border border-gold-400/40 text-gold-300 text-xs font-medium hover:bg-gold-400/10">
                  Facebook
                </a>
                <a href={SOCIAL_LINKS.tiktok} target="_blank" rel="noopener noreferrer" className="px-4 py-2 rounded-full border border-gold-400/40 text-gold-300 text-xs font-medium hover:bg-gold-400/10">
                  TikTok
                </a>
                <a href={SOCIAL_LINKS.instagram} target="_blank" rel="noopener noreferrer" className="px-4 py-2 rounded-full border border-gold-400/40 text-gold-300 text-xs font-medium hover:bg-gold-400/10">
                  Instagram
                </a>
              </div>
            </div>
          ) : (
            <ReelsCarousel videos={publishedVideos} />
          )}
        </div>
      </section>

      {/* AVAILABILITY CALENDAR & CATALOGUES */}
      <section id="calendar" className="py-24 bg-navy-900 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3">
              <p className="text-xs uppercase tracking-[0.24em] text-gold-400 font-medium">
                {text.calendar.eyebrow}
              </p>
              <h2 className="font-serif text-3xl font-semibold text-ivory">{text.calendar.title}</h2>
              <p className="text-sm text-mist leading-relaxed">{text.calendar.subtitle}</p>
            </div>

            <div className="editorial-card rounded-2xl p-6 space-y-5">
              <MonthlyCalendar
                slots={availability}
                lang={lang}
                selectedDate={form.eventDate}
                onSelectDate={(iso) => {
                  setForm((prev) => ({ ...prev, eventDate: iso }));
                  const el = document.getElementById('inquiry');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
              />

              <a
                href={buildWhatsAppUrl(
                  WHATSAPP_MAIN,
                  'Hello XPYLORA Production! Please confirm if your team is available on my event date.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-gold-400/15 border border-gold-400/40 text-gold-300 hover:bg-gold-400/25 text-sm font-medium transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{text.calendar.checkBtn}</span>
              </a>
            </div>
          </div>

          <div id="catalogues" className="lg:col-span-6 space-y-6">
            <div className="space-y-3">
              <p className="text-xs uppercase tracking-[0.24em] text-gold-400 font-medium">
                {text.catalogues.eyebrow}
              </p>
              <h2 className="font-serif text-3xl font-semibold text-ivory">{text.catalogues.title}</h2>
              <p className="text-sm text-mist leading-relaxed">{text.catalogues.subtitle}</p>
            </div>

            <div className="space-y-4">
              <div className="editorial-card editorial-card-hover rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="space-y-1.5">
                  <h3 className="font-serif text-xl text-gold-300">{text.catalogues.weddingTitle}</h3>
                  <p className="text-xs sm:text-sm text-mist leading-relaxed">{text.catalogues.weddingDesc}</p>
                </div>
                <a
                  href="/catalogues/wedding.pdf"
                  download="XPYLORA-Wedding-Collection-2027.pdf"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-gold-400 text-navy-950 font-semibold text-xs shrink-0 hover:bg-gold-300 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>{text.catalogues.downloadBtn}</span>
                </a>
              </div>

              <div className="editorial-card editorial-card-hover rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="space-y-1.5">
                  <h3 className="font-serif text-xl text-gold-300">{text.catalogues.eventsTitle}</h3>
                  <p className="text-xs sm:text-sm text-mist leading-relaxed">{text.catalogues.eventsDesc}</p>
                </div>
                <a
                  href="/catalogues/events.pdf"
                  download="XPYLORA-General-Events-2027.pdf"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-gold-400 text-navy-950 font-semibold text-xs shrink-0 hover:bg-gold-300 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>{text.catalogues.downloadBtn}</span>
                </a>
              </div>

              <p className="text-xs text-mist border-l-2 border-gold-400/50 pl-3.5 leading-relaxed">
                {text.catalogues.confirmNote}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* INQUIRY FORM */}
      {/* PACKAGE COMPARISON (NO PRICES SHOWN) */}
      <section className="py-20 bg-navy-950 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12 space-y-3">
            <p className="text-xs uppercase tracking-[0.24em] text-gold-400 font-medium">
              {lang === 'si' ? 'පැකේජ සංසන්දනය' : 'Package Comparison'}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ivory">
              {lang === 'si' ? 'ඔබේ දිනයට ගැලපෙනම පැකේජය' : 'Compare Our Wedding & Event Collections'}
            </h2>
            <p className="text-mist text-sm sm:text-base">
              {lang === 'si'
                ? 'සම්පූර්ණ මිල ගණන් ඔබේ දිනය සහ අවශ්‍යතා අනුව WhatsApp හරහා ලබාගන්න.'
                : 'Exact customized quotes are tailored to your event date, venue, and coverage hours.'}
            </p>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-gold-400/20 editorial-card">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-gold-400/20 bg-navy-900/70">
                  <th className="p-4 sm:p-5 text-xs uppercase tracking-widest text-mist">{lang === 'si' ? 'සේවාව' : 'Feature'}</th>
                  <th className="p-4 sm:p-5 font-serif text-lg text-ivory">Silver</th>
                  <th className="p-4 sm:p-5 font-serif text-lg text-gold-300 bg-gold-400/5">Gold ★</th>
                  <th className="p-4 sm:p-5 font-serif text-lg text-ivory">Platinum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-sm">
                {[
                  [lang === 'si' ? 'ආවරණ කාලය' : 'Coverage Hours', 'Up to 6 Hours', 'Full Day (10 hrs)', 'Full Day + Pre-Shoot'],
                  [lang === 'si' ? 'ඡායාරූප ශිල්පීන්' : 'Photographers', '1 Lead', '2 Photographers', '2 + Assistant'],
                  [lang === 'si' ? 'වීඩියෝ & Highlight' : 'Cinematography', 'Highlight Reel', 'Highlight + Full Film', 'Cinema Film + Reels'],
                  [lang === 'si' ? 'Drone ආවරණය' : 'Aerial Drone', 'Add-on', 'Included', 'Included (Multi-loc)'],
                  [lang === 'si' ? 'Album & Thank-You Cards' : 'Album & Prints', 'Online Gallery', 'Magazine Album + Cards', 'Luxury Album + Canvas + Cards'],
                  [lang === 'si' ? 'Client Proofing Portal' : 'Online Album Portal', 'Included', 'Included', 'Priority Express'],
                ].map(([label, silver, gold, plat]) => (
                  <tr key={label} className="hover:bg-white/[0.02] transition-colors">
                    <td className="p-4 sm:p-5 font-medium text-ivory/90">{label}</td>
                    <td className="p-4 sm:p-5 text-mist">{silver}</td>
                    <td className="p-4 sm:p-5 text-gold-200 font-medium bg-gold-400/5">{gold}</td>
                    <td className="p-4 sm:p-5 text-mist">{plat}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-mist">
              {lang === 'si' ? '* සියලුම පැකේජ ඔබේ අවශ්‍යතාවය අනුව වෙනස් කළ හැක.' : '* All collections can be customized with live broadcasting, extra hours, or homecoming add-ons.'}
            </p>
            <a
              href="#inquiry"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gold-400 text-navy-950 text-xs sm:text-sm font-semibold hover:bg-gold-300 transition-colors"
            >
              <span>{lang === 'si' ? 'මිල ගණන් ඉල්ලන්න' : 'Request a Custom Quote'}</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      <section id="inquiry" className="py-24 bg-navy-950 border-t border-white/5">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <p className="text-xs uppercase tracking-[0.24em] text-gold-400 font-medium">
              {text.inquiry.eyebrow}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ivory">
              {text.inquiry.title}
            </h2>
            <p className="text-sm text-mist leading-relaxed">{text.inquiry.subtitle}</p>
          </div>

          <div className="editorial-card rounded-3xl p-6 sm:p-10">
            {submittedRef ? (
              <div className="text-center py-8 space-y-5">
                <CheckCircle2 className="w-14 h-14 text-emerald-400 mx-auto" />
                <h3 className="font-serif text-2xl text-ivory">{text.inquiry.successTitle}</h3>
                <p className="text-sm text-mist max-w-md mx-auto">{text.inquiry.successDesc}</p>
                <div className="inline-block px-5 py-2.5 rounded-xl bg-navy-950 border border-gold-400/40 font-mono text-gold-300 text-lg">
                  {submittedRef.code}
                </div>
                {!isSupabaseLive && (
                  <p className="text-xs text-amber-300/90 max-w-md mx-auto">{text.inquiry.localNotice}</p>
                )}
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <a
                    href={submittedRef.waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-emerald-500 text-navy-950 font-semibold text-sm hover:bg-emerald-400 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{text.inquiry.whatsappOpenBtn}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDownloadInquiryPdf(submittedRef)}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-gold-400 text-navy-950 font-semibold text-sm hover:bg-gold-300 transition-colors"
                  >
                    <Printer className="w-4 h-4" />
                    <span>{lang === 'si' ? 'PDF එක Save කරන්න' : 'Download / Save PDF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setSubmittedRef(null); handleClearForm(); }}
                    className="px-5 py-3.5 rounded-full border border-white/15 text-sm text-ivory hover:bg-white/5"
                  >
                    {lang === 'si' ? 'නව ඉල්ලීමක්' : 'Send Another Inquiry'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-medium text-gold-300 mb-1.5">
                      {text.inquiry.name} *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full rounded-xl bg-navy-950/80 border border-white/15 px-4 py-3 text-sm text-ivory focus:border-gold-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gold-300 mb-1.5">
                      {text.inquiry.phone} *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="0706888055" maxLength={10} inputMode="numeric" aria-label="Contact Number"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: sanitizeSriLankanPhoneInput(e.target.value) })}
                      className="w-full rounded-xl bg-navy-950/80 border border-white/15 px-4 py-3 text-sm text-ivory focus:border-gold-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-medium text-gold-300 mb-1.5">
                      {text.inquiry.email}
                    </label>
                    <input
                      type="email"
                      aria-label="Email Address"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full rounded-xl bg-navy-950/80 border border-white/15 px-4 py-3 text-sm text-ivory focus:border-gold-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gold-300 mb-1.5">
                      {text.inquiry.eventType} *
                    </label>
                    <select
                      aria-label="Event Type"
                      value={form.eventType}
                      onChange={(e) => setForm({ ...form, eventType: e.target.value })}
                      className="w-full rounded-xl bg-navy-950/80 border border-white/15 px-4 py-3 text-sm text-ivory focus:border-gold-400 focus:outline-none"
                    >
                      {EVENT_TYPE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Mandatory Other Event input */}
                {form.eventType === 'Other Event' && (
                  <div>
                    <label className="block text-xs font-medium text-gold-300 mb-1.5">
                      {lang === 'si' ? 'උත්සව වර්ගය සඳහන් කරන්න (අනිවාර්යයි) *' : 'Please Specify Your Event Type *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={form.otherEventType}
                      onChange={(e) => setForm({ ...form, otherEventType: e.target.value })}
                      placeholder={lang === 'si' ? 'උදා: ආයතනික උත්සවය, පෙරහැර, උපාධි ප්‍රදානෝත්සවය...' : 'e.g., Graduation, House Warming, Anniversary, Concert...'}
                      className="w-full rounded-xl bg-navy-950/80 border border-gold-400/50 px-4 py-3 text-sm text-ivory focus:border-gold-400 focus:outline-none"
                    />
                  </div>
                )}

                {/* Package Tier Selector */}
                <div>
                  <label className="block text-xs font-medium text-gold-300 mb-2">
                    {lang === 'si' ? 'තෝරාගන්නා පැකේජය (Package Tier)' : 'Preferred Package Tier'}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {PACKAGE_TIER_OPTIONS.map((tier) => {
                      const active = form.packageTier === tier;
                      return (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => setForm({ ...form, packageTier: tier })}
                          className={`px-3 py-2.5 rounded-xl text-xs font-semibold border transition-all text-center ${
                            active
                              ? 'bg-gold-400/20 border-gold-400 text-gold-300 shadow-sm'
                              : 'bg-navy-950/60 border-white/15 text-mist hover:text-ivory hover:border-white/30'
                          }`}
                        >
                          {tier.replace(' Package', '')}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-5">
                  <div>
                    <label className="block text-xs font-medium text-gold-300 mb-1.5">
                      {text.inquiry.eventDate} *
                    </label>
                    <input
                      type="date"
                      aria-label="Event Date"
                      required
                      min={minEventDate}
                      value={form.eventDate}
                      onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                      className="w-full rounded-xl bg-navy-950/80 border border-white/15 px-4 py-3 text-sm text-ivory focus:border-gold-400 focus:outline-none"
                    />
                    <p className="text-[11px] text-amber-300/90 mt-1">
                      {lang === 'si'
                        ? `අවම දින 2කට පෙර දැනුම් දිය යුතුයි (${minEventDate} සිට).`
                        : `Minimum 2 days advance notice (from ${minEventDate}).`}
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gold-300 mb-1.5">
                      {text.inquiry.startTime}
                    </label>
                    <input
                      type="time"
                      aria-label="Estimated Start Time"
                      value={form.startTime}
                      onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                      className="w-full rounded-xl bg-navy-950/80 border border-white/15 px-4 py-3 text-sm text-ivory focus:border-gold-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gold-300 mb-1.5">
                      {text.inquiry.duration}
                    </label>
                    <input
                      type="text"
                      value={form.duration}
                      onChange={(e) => setForm({ ...form, duration: e.target.value })}
                      placeholder="e.g. 6 hours / Full Day" aria-label="Estimated Duration"
                      className="w-full rounded-xl bg-navy-950/80 border border-white/15 px-4 py-3 text-sm text-ivory focus:border-gold-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-5">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-gold-300 mb-1.5">
                      {text.inquiry.location} *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })}
                      placeholder="e.g. Gampaha, Colombo, Kandy" aria-label="Event Location"
                      className="w-full rounded-xl bg-navy-950/80 border border-white/15 px-4 py-3 text-sm text-ivory focus:border-gold-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gold-300 mb-1.5">
                      {text.inquiry.guests}
                    </label>
                    <input
                      type="text"
                      value={form.guests}
                      onChange={(e) => setForm({ ...form, guests: e.target.value })}
                      placeholder="e.g. 150" aria-label="Estimated Guest Count"
                      className="w-full rounded-xl bg-navy-950/80 border border-white/15 px-4 py-3 text-sm text-ivory focus:border-gold-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gold-300 mb-2">
                    {text.inquiry.servicesNeeded}
                  </label>
                  <div className="flex flex-wrap gap-2.5">
                    {SERVICE_CHOICES.map((svc) => {
                      const active = form.services.includes(svc);
                      return (
                        <button
                          key={svc}
                          type="button"
                          onClick={() => toggleService(svc)}
                          className={`px-4 py-2 rounded-full text-xs font-medium border transition-colors ${
                            active
                              ? 'bg-gold-400/20 border-gold-400 text-gold-300'
                              : 'bg-navy-950/60 border-white/15 text-mist hover:text-ivory'
                          }`}
                        >
                          {svc}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gold-300 mb-1.5">
                    {text.inquiry.notes}
                  </label>
                  <textarea
                    aria-label="Additional Notes"
                    rows={3}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className="w-full rounded-xl bg-navy-950/80 border border-white/15 px-4 py-3 text-sm text-ivory focus:border-gold-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gold-300 mb-1.5">
                    {text.inquiry.attachment}
                  </label>
                  <label className="flex items-center gap-3 px-4 py-3 rounded-xl bg-navy-950/60 border border-dashed border-gold-400/35 cursor-pointer hover:border-gold-400 transition-colors">
                    <Upload className="w-4 h-4 text-gold-400 shrink-0" />
                    <span className="text-xs text-mist truncate">
                      {attachmentName || (lang === 'si' ? 'රූපයක් හෝ PDF එකක් තෝරන්න (උපරිම 10 MB)' : 'Choose an image or PDF (max 10 MB)')}
                    </span>
                    <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={handleFileChange} className="hidden" />
                  </label>
                </div>

                <label className="flex items-start gap-3 text-xs text-mist cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.consent}
                    onChange={(e) => setForm({ ...form, consent: e.target.checked })}
                    className="mt-0.5 accent-gold-400"
                  />
                  <span>{text.inquiry.consent}</span>
                </label>

                {formError && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/15 border border-red-400/40 text-red-200 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={handleClearForm}
                    className="sm:w-44 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-full border border-white/20 bg-navy-950/60 text-ivory/85 hover:bg-white/10 hover:text-ivory font-medium text-sm transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{lang === 'si' ? 'පෝරමය මකන්න' : 'Clear Form'}</span>
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-3.5 rounded-full bg-gold-400 text-navy-950 font-semibold text-sm hover:bg-gold-300 transition-colors shadow-gold disabled:opacity-60"
                  >
                    {submitting ? text.inquiry.submitting : text.inquiry.submitBtn}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-24 bg-navy-900 border-t border-white/5">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <p className="text-xs uppercase tracking-[0.24em] text-gold-400 font-medium">
              {text.faq.eyebrow}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ivory">
              {text.faq.title}
            </h2>
            <p className="text-sm text-mist">{text.faq.subtitle}</p>
          </div>

          <div className="space-y-3">
            {text.faq.items.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="editorial-card rounded-2xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left"
                    aria-expanded={isOpen}
                  >
                    <span className="font-medium text-sm sm:text-base text-ivory">{item.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-gold-400 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm text-mist leading-relaxed border-t border-white/5 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>


      {/* PROTECTED ZOOMABLE OFFER POSTER LIGHTBOX */}
      {offerLightbox && (
        <div
          className="fixed inset-0 z-[100] bg-navy-950/95 backdrop-blur-md flex flex-col items-center justify-center p-4 img-shield"
          onClick={() => {
            setOfferLightbox(null);
            setOfferZoom(1);
          }}
          onContextMenu={(e) => e.preventDefault()}
          role="dialog"
          aria-modal="true"
          aria-label={offerLightbox.alt}
        >
          <div
            className="hidden sm:flex items-center gap-2 mb-4 bg-navy-900/90 border border-gold-400/30 rounded-full px-3 py-1.5 z-20"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOfferZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)))}
              className="p-1.5 rounded-full text-ivory hover:bg-white/10"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono text-gold-300 min-w-[3.2rem] text-center">
              {Math.round(offerZoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setOfferZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
              className="p-1.5 rounded-full text-ivory hover:bg-white/10"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setOfferZoom(1)}
              className="p-1.5 rounded-full text-mist hover:text-ivory hover:bg-white/10"
              aria-label="Reset zoom"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setOfferLightbox(null);
                setOfferZoom(1);
              }}
              className="p-1.5 rounded-full text-gold-300 hover:bg-gold-400/20 ml-1"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOfferLightbox(null);
              setOfferZoom(1);
            }}
            className="sm:hidden fixed top-4 right-4 z-30 p-2.5 rounded-full bg-navy-900/90 border border-gold-400/40 text-gold-300"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            className="relative max-w-[94vw] max-h-[84vh] overflow-auto rounded-2xl border border-gold-400/25 bg-navy-900/60 p-2 flex items-center justify-center touch-pan-x touch-pan-y"
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
            onTouchStart={handleOfferTouchStart}
            onTouchMove={handleOfferTouchMove}
            onTouchEnd={handleOfferTouchEnd}
            onTouchCancel={handleOfferTouchEnd}
          >
            <img
              src={offerLightbox.src}
              alt={offerLightbox.alt}
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              style={{ transform: `scale(${offerZoom})`, transformOrigin: 'center center' }}
              className="max-w-full max-h-[76vh] object-contain transition-transform duration-200 protected-photo"
            />
            <div className="absolute inset-0 z-10 pointer-events-auto" onContextMenu={(e) => e.preventDefault()} aria-hidden="true" />
          </div>

          <p className="mt-3 text-xs text-mist/80 text-center">
            {offerLightbox.alt}
          </p>
        </div>
      )}

      <Lightbox
        items={visiblePortfolio}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onNavigate={(next) => setLightboxIdx(next)}
      />

      {/* Public Write a Review Modal */}
      {reviewModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="editorial-card rounded-2xl max-w-md w-full p-6 relative space-y-4">
            <button
              type="button"
              onClick={() => setReviewModalOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 text-mist"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="font-serif text-2xl text-gold-300">Write a Review</h3>
            {revSubmitted ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                <p className="text-sm text-ivory font-medium">Thank you! Your review has been submitted for verification.</p>
                <p className="text-xs text-mist">It will appear publicly once approved by the XPYLORA team.</p>
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  className="px-5 py-2 rounded-full bg-gold-400 text-navy-950 text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setRevError('');
                  if (!revForm.name.trim()) { setRevError('Please enter your name.'); return; }
                  if (!revForm.contact.trim()) { setRevError('Please enter your phone number or email.'); return; }
                  if (!revForm.comment.trim()) { setRevError('Please write a short review.'); return; }
                  upsertReview({
                    id: `rev_${Date.now().toString(36)}`,
                    client_name: revForm.name.trim(),
                    event_type: revForm.eventType,
                    rating: revForm.rating,
                    comment: revForm.comment.trim(),
                    source: 'manual',
                    verified: false,
                    approved: false,
                    created_at: new Date().toISOString().slice(0, 10),
                  });
                  setRevSubmitted(true);
                  setRevForm({ name: '', contact: '', eventType: 'Wedding Day', rating: 5, comment: '' });
                }}
                className="space-y-3 text-xs"
              >
                <label className="block">
                  <span className="text-gold-300 block mb-1">Full Name *</span>
                  <input
                    type="text"
                    required
                    value={revForm.name}
                    onChange={(e) => setRevForm({ ...revForm, name: e.target.value })}
                    className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory focus:border-gold-400 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-gold-300 block mb-1">Phone Number or Email *</span>
                  <input
                    type="text"
                    required
                    placeholder="07XXXXXXXX or email@example.com"
                    value={revForm.contact}
                    onChange={(e) => setRevForm({ ...revForm, contact: e.target.value })}
                    className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory focus:border-gold-400 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-gold-300 block mb-1">Event Type</span>
                  <select
                    value={revForm.eventType}
                    onChange={(e) => setRevForm({ ...revForm, eventType: e.target.value })}
                    className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory focus:border-gold-400 focus:outline-none"
                  >
                    <option value="Wedding Day">Wedding Day</option>
                    <option value="Homecoming">Homecoming</option>
                    <option value="Pre-Shoot">Pre-Shoot</option>
                    <option value="Engagement">Engagement</option>
                    <option value="Cultural / Religious">Cultural / Religious</option>
                    <option value="Birthday / Party">Birthday / Party</option>
                    <option value="Corporate / School">Corporate / School</option>
                    <option value="Live Broadcast">Live Broadcast</option>
                    <option value="Drone Coverage">Drone Coverage</option>
                  </select>
                </label>
                <div>
                  <span className="text-gold-300 block mb-1">Rating</span>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRevForm({ ...revForm, rating: n })}
                        className="p-1"
                        aria-label={`${n} star`}
                      >
                        <Star className={`w-6 h-6 ${n <= revForm.rating ? 'text-gold-400 fill-current' : 'text-white/25'}`} />
                      </button>
                    ))}
                  </div>
                </div>
                <label className="block">
                  <span className="text-gold-300 block mb-1">Your Review *</span>
                  <textarea
                    rows={3}
                    required
                    value={revForm.comment}
                    onChange={(e) => setRevForm({ ...revForm, comment: e.target.value })}
                    className="w-full rounded-lg bg-navy-950 border border-white/15 px-3 py-2 text-ivory focus:border-gold-400 focus:outline-none"
                  />
                </label>
                {revError && <p className="text-red-300 text-[11px]">{revError}</p>}
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-gold-400 text-navy-950 font-semibold text-xs hover:bg-gold-300 transition-colors"
                >
                  Submit Review
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
};
