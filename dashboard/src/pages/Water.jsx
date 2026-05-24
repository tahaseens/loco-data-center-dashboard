/**
 * pages/Water.jsx
 *
 * Displays water consumption data obtained via FOIA from
 * Loudoun County Department of Utilities.
 *
 * Cooling towers at hyperscale data centers can consume
 * millions of gallons per day: largely invisible to public
 * utility planning and rate discussions.
 *
 * This page activates once data/foia/water_consumption_response.csv
 * has been processed by the pipeline.
 */

import React, { useState } from 'react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { useApi } from '../hooks/useApi';
import { PageHeader, StatCard, ChartCard, LoadingState, ErrorState } from '../components/ui';

const TOOLTIP_STYLE = {
  background: 'var(--bg-raised)',
  border: '1px solid var(--border-bright)',
  borderRadius: 6,
  fontFamily: 'Space Mono',
  fontSize: 12,
};
const AXIS_TICK = { fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'Space Mono' };
const FMT_GAL = v => `${(v / 1e6).toFixed(0)}M`;

export default function Water() {
  const { data: totals, loading: tl, error: te } = useApi('/api/water/totals');

  // Concentration stats from FOIA analysis (computed during pipeline run)
  const FOIA_STATS = [
    { label: 'Potable Accounts',    value: '208',   unit: 'Non-Residential Datacenter meters', color: 'var(--accent-primary)' },
    { label: 'Reclaimed Accounts',  value: '47',    unit: 'facilities using reclaimed water for cooling', color: 'var(--accent-good)' },
    { label: 'Top Account Share',   value: '19.5%', unit: 'of all potable consumption: one facility', color: 'var(--accent-warn)' },
    { label: 'Top 10 Share',        value: '68.2%', unit: 'of potable consumption: 10 of 208 accounts', color: 'var(--accent-warn)' },
  ];

  const growthPct = totals
    ? (((totals.find(r=>r.year===2025)?.potable_gal || 881e6) /
        (totals.find(r=>r.year===2015)?.potable_gal || 161e6) - 1) * 100).toFixed(0)
    : '447';

  return (
    <div>
      <PageHeader
        label="Source: Loudoun County Utilities: Virginia FOIA"
        title="Water Consumption"
        sub="Annual water usage by data center accounts. Potable and reclaimed streams reported separately: some facilities appear in both."
      />

      {/* Key findings from FOIA */}
      <div className="stat-grid">
        {FOIA_STATS.map(s => (
          <div className="stat-card" key={s.label} style={{ '--card-accent': s.color }}>
            <div className="stat-card__label">{s.label}</div>
            <div className="stat-card__value">{s.value}</div>
            <div className="stat-card__unit">{s.unit}</div>
          </div>
        ))}
      </div>

      <div className="chart-grid">

        {/* Potable vs Reclaimed annual trend */}
        <ChartCard
          title="Annual Water Consumption 2015–2025"
          description={`Potable grew ${growthPct}% over 10 years. Reclaimed consistently larger: facilities using reclaimed water for cooling are doing the right thing.`}
          badge="Loudoun Water FOIA"
        >
          {tl && <LoadingState label="Loading water data..." />}
          {te && <ErrorState message={te} />}
          {!tl && !te && totals && (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={totals} margin={{ top: 4, right: 4, bottom: 0, left: 20 }}>
                <defs>
                  <linearGradient id="potGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="var(--accent-primary)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="recGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="var(--accent-good)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--accent-good)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="year" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false}
                  tickFormatter={FMT_GAL} width={64} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(v, name) => [`${(v/1e6).toFixed(0)}M gal`, name]}
                />
                <Legend wrapperStyle={{ fontSize: 11, fontFamily: 'Space Mono' }} />
                <Area type="monotone" dataKey="potable_gal"   stroke="var(--accent-primary)"
                  strokeWidth={2} fill="url(#potGrad)" dot={false} name="Potable (gal)" />
                <Area type="monotone" dataKey="reclaimed_gal" stroke="var(--accent-good)"
                  strokeWidth={2} fill="url(#recGrad)" dot={false} name="Reclaimed (gal)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
          {!tl && !te && !totals && (
            <div className="empty-state">
              <div className="empty-state__title">Run water pipeline</div>
              <div className="empty-state__body">
                <code>python -m pipeline.run_pipeline --source water</code>
              </div>
            </div>
          )}
        </ChartCard>

        {/* Combined floor bar chart */}
        <ChartCard
          title="Combined Water Withdrawal Floor Estimate"
          description="Sum of both streams. Some accounts appear in both sheets: this is a minimum estimate of total withdrawal, not a precise facility total."
          badge="FOIA · Combined floor"
        >
          {tl && <LoadingState />}
          {te && <ErrorState message={te} />}
          {!tl && !te && totals && (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={totals} margin={{ top: 4, right: 4, bottom: 0, left: 20 }}>
                <XAxis dataKey="year" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false}
                  tickFormatter={FMT_GAL} width={64} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(v, name) => [`${(v/1e6).toFixed(0)}M gal`, name]}
                />
                <Bar dataKey="combined_floor_gal" fill="var(--accent-primary)"
                  fillOpacity={0.75} radius={[3,3,0,0]} name="Combined floor (gal)" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* Methodology note */}
      <div style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        borderLeft: '3px solid var(--accent-dim)',
        borderRadius: 'var(--radius)',
        padding: '16px 20px',
        fontSize: 13,
        color: 'var(--text-secondary)',
        lineHeight: 1.7,
        marginTop: 8,
      }}>
        <span style={{ color: 'var(--accent-dim)', fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.1em' }}>
          METHODOLOGY NOTE&nbsp;&nbsp;
        </span>
        Data obtained via Virginia FOIA request to Loudoun Water (May 2026).
        Loudoun Water confirmed some accounts appear in both the Potable and Reclaimed sheets:
        meaning the same facility draws from both water supplies.
        Streams are reported separately to avoid double-counting.
        <strong style={{ color: 'var(--text-primary)' }}> Per-facility totals are not disaggregatable</strong> without
        service address identifiers, which are exempt from disclosure under Va. Code § 2.2-3705.7(7).
      </div>
    </div>
  );
}
