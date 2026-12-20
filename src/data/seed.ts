import {
  PortfolioItem,
  CrewMember,
  VideoItem,
  OfferItem,
  ReviewItem,
  AvailabilitySlot,
} from '../types';

export const SOCIAL_LINKS = {
  youtube: 'https://www.youtube.com/@xpyloraproduction',
  facebook: 'https://www.facebook.com/Xpyloraproduction',
  tiktok: 'https://www.tiktok.com/@xpylora.production',
  instagram: 'https://www.instagram.com/xpylora.production',
  email: 'mailto:xpyloraphotography26@gmail.com',
};

// Portfolio Gallery contains ONLY client event photography — never BTS or site/service card images.
export const INITIAL_PORTFOLIO: PortfolioItem[] = [
  {
    id: 'pf_s9',
    title_en: 'Traditional Kandyan Portrait',
    title_si: 'සාම්ප්‍රදායික උඩරට මංගල ඡායාරූපය',
    category: 'wedding',
    image_url: '/portfolio/s9.webp',
    alt_text: 'XPYLORA Production traditional Kandyan wedding couple portrait in lush garden',
    sort_order: 1,
    published: true,
  },
  {
    id: 'pf_s7',
    title_en: 'Poruwa Day Elegance',
    title_si: 'පෝරුවේ දින සුන්දරත්වය',
    category: 'wedding',
    image_url: '/portfolio/s7.webp',
    alt_text: 'Sri Lankan wedding couple portrait holding bouquet by XPYLORA Production',
    sort_order: 2,
    published: true,
  },
  {
    id: 'pf_s3',
    title_en: 'Timeless Wedding Moment',
    title_si: 'මතකයේ රැඳෙන මංගල මොහොත',
    category: 'wedding',
    image_url: '/portfolio/s3.webp',
    alt_text: 'Close-up portrait of Sri Lankan Kandyan bride and groom smiling',
    sort_order: 3,
    published: true,
  },
  {
    id: 'pf_s2',
    title_en: 'Outdoor Pre-Shoot Story',
    title_si: 'එළිමහන් පූර්ව මංගල ඡායාරූපය',
    category: 'preshoot',
    image_url: '/portfolio/s2.webp',
    alt_text: 'Couple pre-shoot portrait on wooden swing in natural Sri Lankan hill landscape',
    sort_order: 4,
    published: true,
  },
  {
    id: 'pf_s6',
    title_en: 'Homecoming Arrival',
    title_si: 'දෙවන ගමන පැමිණීම',
    category: 'homecoming',
    image_url: '/portfolio/s6.webp',
    alt_text: 'Wedding couple in white attire in front of grand white architectural venue',
    sort_order: 5,
    published: true,
  },
  {
    id: 'pf_s1',
    title_en: 'Bridal Morning Portrait',
    title_si: 'මනාලියගේ උදෑසන සුන්දරත්වය',
    category: 'wedding',
    image_url: '/portfolio/s1.webp',
    alt_text: 'Reflected bridal portrait of Kandyan bride with bouquet',
    sort_order: 6,
    published: true,
  },
  {
    id: 'pf_s4',
    title_en: 'Classic Archway Portrait',
    title_si: 'සම්භාව්‍ය යුවළ ඡායාරූපය',
    category: 'engagement',
    image_url: '/portfolio/s4.webp',
    alt_text: 'Traditional Sri Lankan couple framed beneath decorative white lattice archway',
    sort_order: 7,
    published: true,
  },
  {
    id: 'pf_s5',
    title_en: 'Garden Walk',
    title_si: 'උයනේ ගමන',
    category: 'wedding',
    image_url: '/portfolio/s5.webp',
    alt_text: 'Candid wedding walk with Kandyan groom and bride',
    sort_order: 8,
    published: true,
  },
  {
    id: 'pf_s8',
    title_en: 'Ceremonial Steps',
    title_si: 'උත්සව පියගැට පෙළ',
    category: 'engagement',
    image_url: '/portfolio/s8.webp',
    alt_text: 'Couple holding hands on white stone steps during wedding celebration',
    sort_order: 9,
    published: true,
  },
  {
    id: 'pf_fire',
    title_en: 'Cultural Fire Performance',
    title_si: 'සංස්කෘතික ගිනි ක්‍රීඩා සංදර්ශනය',
    category: 'cultural',
    image_url: '/portfolio/cultural-fire.webp',
    alt_text: 'Nighttime Sri Lankan perahera fire performer and traditional drummers captured by XPYLORA',
    sort_order: 10,
    published: true,
  },
  {
    id: 'pf_katina',
    title_en: 'Katina Pinkama Coverage',
    title_si: 'කඨින පිංකම ආවරණය',
    category: 'religious',
    image_url: '/portfolio/religious-katina.webp',
    alt_text: 'Buddhist Katina religious ceremony altar with golden canopy and floral arrangements',
    sort_order: 11,
    published: true,
  },
];

export const INITIAL_CREW: CrewMember[] = [
  {
    id: 'crew_matheesha',
    name: 'Matheesha Mihiranga',
    title_en: 'CEO & Founder · Lead Photographer & Drone Pilot',
    title_si: 'ප්‍රධාන විධායක නිලධාරී සහ නිර්මාතෘ · ප්‍රධාන ඡායාරූප ශිල්පී සහ ඩ්‍රෝන් නියමු',
    roles: ['CEO & Founder', 'Photographer', 'Drone Pilot'],
    bio_en:
      'Leads creative direction, photography storytelling, and aerial drone cinematography across weddings, cultural festivals, and major productions island-wide.',
    bio_si:
      'විවාහ මංගල උත්සව, සංස්කෘතික වැඩසටහන් සහ සියලුම නිෂ්පාදන සඳහා නිර්මාණශීලී මගපෙන්වීම, ඡායාරූපකරණය සහ ඩ්‍රෝන් රූගත කිරීම් මෙහෙයවයි.',
    photo_url: '/crew/matheesha.webp',
    phone: '071 035 7910',
    instagram: 'xamatheeshmihiranga',
    sort_order: 1,
    published: true,
  },
  {
    id: 'crew_thinula',
    name: 'Thinula Nethsuka',
    title_en: 'Co-Founder · Technical Director & Head of Live Production',
    title_si: 'සම-නිර්මාතෘ · තාක්ෂණික අධ්‍යක්ෂ සහ සජීවී විකාශන ප්‍රධානී',
    roles: ['Co-Founder', 'Technical Director', 'Live Production & Switching', 'Videographer', 'Photographer'],
    bio_en:
      'Directs multi-camera switching, OBS live broadcast engineering, technical equipment planning, and telecast execution alongside photography and cinematography.',
    bio_si:
      'බහු-කැමරා මාරු කිරීම (Switching), OBS සජීවී විකාශන පාලනය, සියලුම තාක්ෂණික උපකරණ තීරණය කිරීම සහ විකාශන සැලසුම් මෙහෙයවන තාක්ෂණික අධ්‍යක්ෂවරයාය.',
    photo_url: '/crew/thinula.webp',
    phone: '070 688 8055',
    instagram: 'thi.nula',
    sort_order: 2,
    published: true,
  },
];

// Keep empty by default — never fabricate fake reviews, offers or third-party videos
export const INITIAL_VIDEOS: VideoItem[] = [];
export const INITIAL_OFFERS: OfferItem[] = [];
export const INITIAL_REVIEWS: ReviewItem[] = [];
export const INITIAL_AVAILABILITY: AvailabilitySlot[] = [];
