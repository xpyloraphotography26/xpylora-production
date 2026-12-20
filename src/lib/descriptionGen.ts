// 100% Free built-in Smart Bilingual Event Description Generator (Zero API keys needed)

export interface GeneratedDescription {
  title_en: string;
  title_si: string;
  description_en: string;
  description_si: string;
}

export function generateEventDescription(params: {
  prompt: string;
  category?: string;
  eventDate?: string;
}): GeneratedDescription {
  const raw = params.prompt.trim();
  const cat = (params.category || 'Event').trim();
  const dateText = params.eventDate ? params.eventDate.trim() : '';
  const dateSi = dateText ? `${dateText} දින ` : '';
  const dateEn = dateText ? `on ${dateText} ` : '';

  const lower = `${raw} ${cat}`.toLowerCase();

  const isKatina =
    lower.includes('katina') ||
    lower.includes('කඨින') ||
    lower.includes('පෙරහැර') ||
    lower.includes('perahera') ||
    lower.includes('විහාර') ||
    lower.includes('පූජා') ||
    lower.includes('pirith') ||
    lower.includes('පිරිත්') ||
    lower.includes('religious');

  const isWedding =
    lower.includes('wedding') ||
    lower.includes('විවාහ') ||
    lower.includes('homecoming') ||
    lower.includes('engagement') ||
    lower.includes('preshoot') ||
    lower.includes('pre-shoot');

  const isDrone =
    lower.includes('drone') || lower.includes('ඩ්‍රෝන්') || lower.includes('aerial');

  const isLive =
    lower.includes('live') || lower.includes('broadcast') || lower.includes('stream') || lower.includes('සජීවී');

  const isSchool =
    lower.includes('school') || lower.includes('concert') || lower.includes('පාසල්') || lower.includes('award') || lower.includes('corporate');

  if (isKatina) {
    return {
      title_si: raw || 'කඨින මහා පූජෝත්සවය සහ පෙරහැර',
      title_en: `${cat} — Sacred Ceremony Highlights`,
      description_si: `${dateSi}${raw || 'මෙම පුණ්‍යෝත්සවය සහ මහා පෙරහැර'} අති උත්කර්ෂවත් අයුරින් පැවැත්වුණා. එහි සුවිශේෂී හා පූජනීය දර්ශන සියල්ල XPYLORA PRODUCTION කණ්ඩායම විසින් ඉතා සැලකිල්ලෙන් සටහන් කර ගත්තා. ඔබේ ආගමික හෝ සංස්කෘතික උත්සවයක් උසස් තත්ත්වයෙන් සටහන් කර ගැනීමට අදම අපව සම්බන්ධ කර ගන්න (070 688 8055).`,
      description_en: `Captured with deep respect ${dateEn}— ${raw || 'this sacred religious ceremony and grand procession'} brought the community together in timeless tradition. Full coverage by XPYLORA PRODUCTION. Contact us on +94 70 688 8055 for cultural, religious, and live event production across Sri Lanka.`,
    };
  }

  if (isWedding) {
    return {
      title_si: raw || 'විවාහ මංගල්‍ය සුවිශේෂී දර්ශන',
      title_en: raw ? `${raw} — Wedding Film` : 'Wedding Highlight Film',
      description_si: `${dateSi}${raw || 'මෙම සුන්දර විවාහ මංගල්‍යයේ'} හැඟීම්බර හා මතකයේ රැඳෙන සියලුම මොහොතවල් XPYLORA PRODUCTION කණ්ඩායම විසින් සිනමාත්මකව සටහන් කර ගත්තා. ඔබේ සිහින දිනයත් අමතක නොවන මතකයක් කරගන්න අදම අපට කතා කරන්න (070 688 8055).`,
      description_en: `Timeless moments from ${raw || 'this unforgettable wedding celebration'} ${dateEn}beautifully framed by XPYLORA PRODUCTION. Book your wedding photography, cinematography, or drone coverage across Gampaha & island-wide via WhatsApp (+94 70 688 8055).`,
    };
  }

  if (isDrone) {
    return {
      title_si: raw || 'ගුවන් ඡායාරූප සහ වීඩියෝ දර්ශන',
      title_en: raw ? `${raw} — Aerial Drone Film` : 'Aerial Drone Highlights',
      description_si: `${dateSi}${raw || 'මෙම සුවිශේෂී අවස්ථාවේ'} සිත් ඇදගන්නාසුළු ගුවන් දර්ශන (Aerial Drone Coverage) XPYLORA PRODUCTION කණ්ඩායම විසින් නිර්මාණය කරන ලදී. ඔබේ event එකටත් වෙනස්ම සිනමාත්මක පෙනුමක් ලබාගන්න අපව සම්බන්ධ කර ගන්න (070 688 8055).`,
      description_en: `Sweeping aerial perspectives from ${raw || 'our latest drone production'} ${dateEn}captured safely by XPYLORA PRODUCTION. Reach us on +94 70 688 8055 for drone videography services across Sri Lanka.`,
    };
  }

  if (isLive) {
    return {
      title_si: raw || 'බහු-කැමරා සජීවී විකාශනය',
      title_en: raw ? `${raw} — Live Broadcast` : 'Multi-Camera Live Production',
      description_si: `${dateSi}${raw || 'මෙම උත්සවයේ'} බහු-කැමරා සජීවී විකාශනය (Multi-Camera Live Broadcasting) XPYLORA PRODUCTION තාක්ෂණික කණ්ඩායම විසින් ඉතා සාර්ථකව සිදු කරන ලදී. YouTube සහ Facebook සජීවී විකාශන සඳහා අදම අපව සම්බන්ධ කර ගන්න (070 688 8055).`,
      description_en: `Seamless multi-camera live switching and broadcast streaming ${dateEn}for ${raw || 'this live event'}, engineered by XPYLORA PRODUCTION. Contact +94 70 688 8055 for reliable event live streaming across Sri Lanka.`,
    };
  }

  if (isSchool) {
    return {
      title_si: raw || 'විශේෂ උත්සව සටහන',
      title_en: raw ? `${raw} — Event Highlights` : 'School & Corporate Event Film',
      description_si: `${dateSi}${raw || 'මෙම විශේෂ උත්සවයේ'} සියලුම දීප්තිමත් අවස්ථා XPYLORA PRODUCTION කණ්ඩායම විසින් වෘත්තීය මට්ටමින් සටහන් කර ගත්තා. පාසල්, ආයතනික හා සියලුම උත්සව ආවරණය සඳහා අපව සම්බන්ධ කර ගන්න (070 688 8055).`,
      description_en: `Highlights from ${raw || 'this special event'} ${dateEn}produced by XPYLORA PRODUCTION. Message +94 70 688 8055 for full event photography, cinematography, and live coverage across Sri Lanka.`,
    };
  }

  return {
    title_si: raw || 'XPYLORA PRODUCTION විශේෂ වීඩියෝ සටහන',
    title_en: raw || `${cat} Highlights — XPYLORA Production`,
    description_si: `${dateSi}${raw || 'මෙම සුවිශේෂී අවස්ථාව'} අති උත්කර්ෂවත් අයුරින් පැවැත්වුණා. එහි සුන්දර දර්ශන සියල්ල XPYLORA PRODUCTION කණ්ඩායම විසින් සටහන් කර ගත්තා. ඔබේ ඕනෑම උත්සවයක් උසස් තත්ත්වයෙන් සටහන් කර ගැනීමට අදම අපව සම්බන්ධ කර ගන්න (070 688 8055).`,
    description_en: `Featured highlights from ${raw || 'this memorable event'} ${dateEn}captured by XPYLORA PRODUCTION. Contact us on WhatsApp (+94 70 688 8055) for weddings, events, drone coverage, and live broadcasting across Sri Lanka.`,
  };
}
