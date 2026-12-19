import React, { useMemo } from 'react';
import { BookingItem } from '../types';
import { formatLKR, getColomboToday } from '../lib/utils';

interface AnalyticsPanelProps {
  bookings: BookingItem[];
}

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({ bookings }) => {
  const stats = useMemo(() => {
    const totalValue = bookings.reduce((s, b) => s + (b.total_amount || 0), 0);
    const totalPaid = bookings.reduce(
      (s, b) => s + b.payments.reduce((ps, p) => ps + (p.amount || 0), 0),
      0
    );
    const balance = Math.max(0, totalValue - totalPaid);
    const today = getColomboToday();
    const upcomingCount = bookings.filter(
      (b) => b.event_date >= today && b.status !== 'cancelled' && b.status !== 'completed'
    ).length;

    const statusCounts: Record<string, number> = {
      new: 0,
      contacted: 0,
      quoted: 0,
      confirmed: 0,
      completed: 0,
      cancelled: 0,
    };
    const monthlyRevenue = new Map<string, number>();
    const monthlyCount = new Map<string, number>();

    for (const b of bookings) {
      statusCounts[b.status] = (statusCounts[b.status] || 0) + 1;
      const monthKey = (b.event_date || today).slice(0, 7); // YYYY-MM
      monthlyRevenue.set(monthKey, (monthlyRevenue.get(monthKey) || 0) + (b.total_amount || 0));
      monthlyCount.set(monthKey, (monthlyCount.get(monthKey) || 0) + 1);
    }

    const months = Array.from(new Set([...monthlyRevenue.keys(), ...monthlyCount.keys()]))
      .sort()
      .slice(-6);

    const maxRev = Math.max(1, ...months.map((m) => monthlyRevenue.get(m) || 0));

    return {
      totalValue,
      totalPaid,
      balance,
      upcomingCount,
      statusCounts,
      months,
      monthlyRevenue,
      monthlyCount,
      maxRev,
    };
  }, [bookings]);

  const totalBk = Math.max(1, bookings.length);

  return (
    <div className="editorial-card rounded-2xl p-6 space-y-6">
      <div>
        <h3 className="font-serif text-xl text-gold-300">Revenue &amp; Booking Analytics</h3>
        <p className="text-xs text-mist mt-0.5">Live summary computed directly from your saved bookings and payment ledger.</p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-navy-950/70 border border-white/10 p-4">
          <p className="text-[11px] text-mist">Total Contract Value</p>
          <p className="font-serif text-xl text-ivory mt-1">{formatLKR(stats.totalValue)}</p>
        </div>
        <div className="rounded-xl bg-navy-950/70 border border-emerald-400/20 p-4">
          <p className="text-[11px] text-emerald-300/90">Total Collected</p>
          <p className="font-serif text-xl text-emerald-300 mt-1">{formatLKR(stats.totalPaid)}</p>
        </div>
        <div className="rounded-xl bg-navy-950/70 border border-amber-400/20 p-4">
          <p className="text-[11px] text-amber-300/90">Pending Balance</p>
          <p className="font-serif text-xl text-amber-300 mt-1">{formatLKR(stats.balance)}</p>
        </div>
        <div className="rounded-xl bg-navy-950/70 border border-gold-400/25 p-4">
          <p className="text-[11px] text-gold-300/90">Upcoming Events</p>
          <p className="font-serif text-xl text-gold-300 mt-1">{stats.upcomingCount}</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6 pt-2 border-t border-white/10">
        {/* Monthly Revenue Bars */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-gold-300 uppercase tracking-wider">Monthly Bookings &amp; Value</p>
          {stats.months.length === 0 ? (
            <p className="text-xs text-mist py-4">Add bookings to see monthly charts.</p>
          ) : (
            <div className="space-y-2.5">
              {stats.months.map((m) => {
                const rev = stats.monthlyRevenue.get(m) || 0;
                const cnt = stats.monthlyCount.get(m) || 0;
                const pct = Math.max(6, Math.round((rev / stats.maxRev) * 100));
                return (
                  <div key={m} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="font-mono text-ivory/90">{m} ({cnt})</span>
                      <span className="text-gold-300">{formatLKR(rev)}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-navy-950 overflow-hidden border border-white/5">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-gold-400 to-gold-300"
                        style={{ width: `${rev > 0 ? pct : 4}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Status Breakdown */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-gold-300 uppercase tracking-wider">Booking Pipeline</p>
          <div className="space-y-2">
            {[
              { key: 'new', label: 'New Inquiries', color: 'bg-sky-400' },
              { key: 'contacted', label: 'Contacted', color: 'bg-indigo-400' },
              { key: 'quoted', label: 'Quoted', color: 'bg-amber-400' },
              { key: 'confirmed', label: 'Confirmed', color: 'bg-emerald-400' },
              { key: 'completed', label: 'Completed', color: 'bg-gold-400' },
              { key: 'cancelled', label: 'Cancelled', color: 'bg-red-400' },
            ].map((row) => {
              const count = stats.statusCounts[row.key] || 0;
              const pct = Math.round((count / totalBk) * 100);
              return (
                <div key={row.key} className="flex items-center gap-3 text-[11px]">
                  <span className="w-24 text-mist truncate">{row.label}</span>
                  <div className="flex-1 h-2 rounded-full bg-navy-950 overflow-hidden">
                    <div className={`h-full rounded-full ${row.color}`} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-7 text-right font-mono text-ivory">{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
