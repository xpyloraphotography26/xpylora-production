import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AvailabilitySlot, Lang, SlotStatus } from '../types';
import { getColomboPlusDays, getColomboToday } from '../lib/utils';

interface MonthlyCalendarProps {
  slots: AvailabilitySlot[];
  lang: Lang;
  selectedDate?: string;
  onSelectDate: (isoDate: string) => void;
}

const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_SI = ['ඉරි', 'සඳු', 'අඟ', 'බදා', 'බ්‍රහ', 'සිකු', 'සෙන'];

function toIso(y: number, mZero: number, d: number): string {
  return `${y}-${String(mZero + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export const MonthlyCalendar: React.FC<MonthlyCalendarProps> = ({
  slots,
  lang,
  selectedDate,
  onSelectDate,
}) => {
  const todayIso = useMemo(() => getColomboToday(), []);
  const minBookableIso = useMemo(() => getColomboPlusDays(2), []);
  const [todayY, todayM] = todayIso.split('-').map(Number);

  const [viewYear, setViewYear] = useState(todayY);
  const [viewMonth, setViewMonth] = useState(todayM - 1); // 0-indexed

  const statusByDate = useMemo(() => {
    const map = new Map<string, SlotStatus>();
    for (const s of slots) {
      const existing = map.get(s.event_date);
      // Prioritize booked > tentative > unavailable > available
      if (s.status === 'booked') map.set(s.event_date, 'booked');
      else if (s.status === 'tentative' && existing !== 'booked') map.set(s.event_date, 'tentative');
      else if (s.status === 'unavailable' && existing !== 'booked' && existing !== 'tentative')
        map.set(s.event_date, 'unavailable');
      else if (!existing) map.set(s.event_date, s.status);
    }
    return map;
  }, [slots]);

  const monthLabel = useMemo(() => {
    return new Intl.DateTimeFormat(lang === 'si' ? 'si-LK' : 'en-GB', {
      month: 'long',
      year: 'numeric',
    }).format(new Date(viewYear, viewMonth, 1));
  }, [viewYear, viewMonth, lang]);

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const canGoPrev = viewYear > todayY || (viewYear === todayY && viewMonth > todayM - 1);

  const goPrev = () => {
    if (!canGoPrev) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNext = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const cells: Array<number | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const weekdays = lang === 'si' ? WEEKDAYS_SI : WEEKDAYS_EN;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={goPrev}
          disabled={!canGoPrev}
          className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors ${
            canGoPrev
              ? 'border-white/15 bg-navy-950/60 hover:border-gold-400 text-ivory'
              : 'border-white/5 bg-navy-950/30 text-mist/30 cursor-not-allowed'
          }`}
          aria-label="Previous month"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <p className="font-serif text-lg sm:text-xl text-ivory capitalize">{monthLabel}</p>
        <button
          type="button"
          onClick={goNext}
          className="w-10 h-10 rounded-full border border-white/15 bg-navy-950/60 hover:border-gold-400 flex items-center justify-center text-ivory transition-colors"
          aria-label="Next month"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Weekday Row */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {weekdays.map((wd) => (
          <div key={wd} className="text-[11px] font-medium text-gold-400/90 py-1">
            {wd}
          </div>
        ))}
      </div>

      {/* Day Grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((day, idx) => {
          if (day === null) {
            return <div key={`blank-${idx}`} className="aspect-square" />;
          }
          const iso = toIso(viewYear, viewMonth, day);
          const status = statusByDate.get(iso) || 'available';
          const isToday = iso === todayIso;
          const isTooSoon = iso < minBookableIso;
          const isSelected = selectedDate === iso;
          const isBlocked = isTooSoon || status === 'booked' || status === 'unavailable';

          let dotClass = 'bg-emerald-400';
          if (status === 'booked') dotClass = 'bg-red-400';
          else if (status === 'tentative') dotClass = 'bg-amber-400';
          else if (status === 'unavailable') dotClass = 'bg-slate-500';

          return (
            <button
              key={iso}
              type="button"
              disabled={isBlocked}
              onClick={() => onSelectDate(iso)}
              title={
                isTooSoon
                  ? lang === 'si'
                    ? 'අවම දින 2කට පෙර දැනුම් දිය යුතුයි'
                    : 'Minimum 2 days advance notice required'
                  : status
              }
              className={`relative aspect-square rounded-xl flex flex-col items-center justify-center text-xs sm:text-sm font-medium transition-all border ${
                isSelected
                  ? 'bg-gold-400 text-navy-950 border-gold-300 shadow-gold font-semibold'
                  : isBlocked
                  ? 'bg-navy-950/35 text-mist/40 border-white/5 cursor-not-allowed'
                  : isToday
                  ? 'bg-navy-800 text-ivory border-gold-400/60 hover:bg-gold-400/20'
                  : 'bg-navy-950/60 text-ivory/90 border-white/10 hover:border-gold-400/60 hover:bg-gold-400/10'
              }`}
            >
              <span>{day}</span>
              {!isTooSoon && (
                <span
                  className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                    isSelected ? 'bg-navy-950' : dotClass
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 pt-2 text-[11px] text-mist border-t border-white/10">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          {lang === 'si' ? 'වෙන්කළ හැක' : 'Available'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-amber-400" />
          {lang === 'si' ? 'තාවකාලික' : 'Tentative'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-red-400" />
          {lang === 'si' ? 'වෙන්කර ඇත' : 'Booked'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-slate-500" />
          {lang === 'si' ? 'ලබාගත නොහැක' : 'Unavailable'}
        </span>
      </div>
      <p className="text-[11px] text-ivory/70">
        {lang === 'si'
          ? `වෙන්කිරීම් සඳහා අවම දින 2කට පෙර දිනයක් තෝරන්න (${minBookableIso} සිට). කොළ තිතක් ඇති දිනයක් ක්ලික් කිරීමෙන් පෝරමයට එම දිනය ස්වයංක්‍රීයව එක් වේ.`
          : `Click any open green date (from ${minBookableIso}) to pre-fill the inquiry form below.`}
      </p>
    </div>
  );
};
