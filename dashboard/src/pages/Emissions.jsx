/**
 * pages/Emissions.jsx
 *
 * Visualizes:
 *   1. Dominion load forecast 2025–2045 (Figure 2.1.9, 2025 IRP Update)
 *   2. Data center contract pipeline growth (Figure 2.1.15, 2025 IRP Update)
 *   3. EPA eGrid emissions intensity for PJM RFCE subregion
 *
 * Source: Dominion Energy Virginia 2025 IRP Update, SCC Case No. PUE-2024-00066
 */

import React from 'react';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, LabelList
} from 'recharts';
import { useApi } from '../hooks/useApi';
import { PageHeader, StatCard, ChartCard, LoadingState, ErrorState } from '../components/ui';
import { COLORS, TOOLTIP_STYLE, AXIS_TICK } from '../utils/colors';

const FMT_MW = v => `${(v/1000).toFixed(1)}k`;

export default function Emissions() {
  const { data: forecast,   loading: fl, error: fe } = useApi('/api/dominion/load-forecast');
  const { data: contracts,  loading: cl, error: ce } = useApi('/api/dominion/dc-contracts');
  const { data: domSummary, loading: dl, error: de } = useApi('/api/dominion/summary');
  const { data: egrid,      loading: el, error: ee } = useApi('/api/emissions');

  // Contracts: period may be a date string or already formatted
  const contractsFormatted = contracts?.map(c => ({
    period: c.period
      ? String(c.period).slice(0, 7)   // "2025-07-01" → "2025-07"
      : c.period,
    'ESAs':   c.esas_mw,
    'CLOAs':  c.cloas_mw,
    'ELOAs':  c.eloas_mw,
  }));

  return (
    <div>
      <PageHeader
        label="Source: Dominion 2025 IRP Update + EPA eGrid"
        title="Load Forecast & Grid Emissions"
        sub="Data center demand is reshaping Virginia's grid. Firm pipeline alone exceeds Dominion's current peak demand."
      />

      <div className="stat-grid">
        <StatCard label="Firm DC Pipeline"   value={domSummary ? `${(domSummary.firm_pipeline_mw/1000).toFixed(1)}k MW` : '—'} unit="contracted (ESA+CLOA), July 2025" accentColor={COLORS.accent} />
        <StatCard label="Under Study (ELOA)" value={domSummary ? `${(domSummary.eloa_pipeline_mw/1000).toFixed(1)}k MW` : '—'} unit="in engineering review, July 2025" accentColor={COLORS.amber} />
        <StatCard label="Total Pipeline"     value={domSummary ? `${(domSummary.total_pipeline_mw/1000).toFixed(1)}k MW` : '—'} unit="firm + ELOA combined" accentColor={COLORS.blue} />
        <StatCard label="Peak Demand Growth" value={domSummary ? `+${domSummary['peak_growth_2025_2045_pct']}%` : '—'} unit="system-wide, 2025–2045 (IRP)" accentColor={COLORS.green} />
      </div>

      <div className="chart-grid">

        <ChartCard title="Data Center Contract Pipeline" description="MW by stage. ELOAs tripled in one year:30,132 MW studying as of July 2025." badge="Fig 2.1.15">
          {cl && <LoadingState />}
          {ce && <ErrorState message={ce} />}
          {!cl && !ce && contractsFormatted && (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={contractsFormatted} margin={{ top: 4, right: 4, bottom: 0, left: 20 }}>
                <XAxis dataKey="period" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={FMT_MW} width={56} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v, n) => [`${v.toLocaleString()} MW`, n]} />
                <Legend wrapperStyle={{ fontSize: 10, fontFamily: "'IBM Plex Mono', monospace" }} />
                <Bar dataKey="ESAs"  stackId="a" fill={COLORS.green} />
                <Bar dataKey="CLOAs" stackId="a" fill={COLORS.blue} />
                <Bar dataKey="ELOAs" stackId="a" fill={COLORS.accent} />
              </BarChart>
            </ResponsiveContainer>
          )}
          {!cl && !ce && !contractsFormatted && (
            <div className="empty-state"><div className="empty-state__title">No contract data</div><div className="empty-state__body">Run <code>--source dominion</code></div></div>
          )}
        </ChartCard>

        <ChartCard title="System Load Forecast 2025–2045" description="Dominion peak demand (MW). Data centers driving ~90% of growth above baseline." badge="Fig 2.1.9">
          {fl && <LoadingState />}
          {fe && <ErrorState message={fe} />}
          {!fl && !fe && forecast && (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={forecast} margin={{ top: 4, right: 4, bottom: 0, left: 20 }}>
                <XAxis dataKey="year" tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={y => y%5===0?y:''} />
                <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={FMT_MW} width={56} domain={[16000,30000]} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={v => [`${v.toLocaleString()} MW`, 'Peak Demand']} />
                <Area type="monotone" dataKey="peak_demand_mw" stroke={COLORS.accent} strokeWidth={1.5} fill={COLORS.accent} fillOpacity={0.08} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          )}
          {!fl && !fe && !forecast && (
            <div className="empty-state"><div className="empty-state__title">No forecast data</div><div className="empty-state__body">Run <code>--source dominion</code></div></div>
          )}
        </ChartCard>

        <ChartCard title="Grid Emissions Intensity: PJM RFCE" description="CO₂e lb/MWh. Source: EPA eGrid." badge="EPA eGrid">
          {el && <LoadingState />}
          {ee && <ErrorState message={ee} />}
          {!el && !ee && egrid && egrid.length > 0 && (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={egrid} margin={{ top: 4, right: 24, bottom: 0, left: 20 }}>
                <XAxis
                  dataKey="year"
                  tick={AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  type="number"
                  domain={['dataMin', 'dataMax']}
                  tickCount={2}
                />
                <YAxis
                  tick={AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                  domain={[550, 700]}
                  unit=" lb"
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={v => [`${v.toFixed(1)} lb/MWh`, 'CO₂e']} />
                <Line
                  type="monotone"
                  dataKey="co2_lbmwh"
                  stroke={COLORS.blue}
                  strokeWidth={2}
                  dot={{ fill: COLORS.blue, r: 4, strokeWidth: 0 }}
                  name="CO₂e lb/MWh"
                />
              </LineChart>
            </ResponsiveContainer>
          )}
          {!el && !ee && egrid && egrid.length === 0 && (
            <div className="empty-state">
              <div className="empty-state__body">Run <code>python -m pipeline.run_pipeline --source egrid</code></div>
            </div>
          )}
        </ChartCard>

      </div>

      <div className="callout">
        <span className="callout__label">Key Finding</span>
        As of July 2025, Dominion's total data center pipeline (47,045 MW) exceeds its entire
        current system peak demand (18,303 MW) by <strong>2.6×</strong>. The 30,132 MW under
        ELOA study alone represents capacity that would, if built, require a grid nearly twice
        the size of today's. Source: Dominion Energy Virginia 2025 IRP Update, Fig. 2.1.15.
      </div>
    </div>
  );
}
