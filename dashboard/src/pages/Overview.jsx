/**
 * pages/Overview.jsx
 *
 * Landing page. Shows summary stat cards, pipeline status,
 * and a placeholder for the main permit map.
 * All charts swap in automatically once pipeline data exists.
 */

import React from 'react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer
} from 'recharts';
import { useApi } from '../hooks/useApi';
import {
  PageHeader, StatCard, ChartCard,
  PipelineStatusGrid, LoadingState, ErrorState
} from '../components/ui';

// Real data from Dominion 2025 IRP Update, Fig 2.1.9 + Fig 2.1.15
const IRP_DEMAND = [
  { year: '2025', mw: 18303 },
  { year: '2026', mw: 18470 },
  { year: '2027', mw: 18707 },
  { year: '2028', mw: 19232 },
  { year: '2029', mw: 19370 },
  { year: '2030', mw: 19898 },
  { year: '2031', mw: 20471 },
  { year: '2032', mw: 21133 },
  { year: '2033', mw: 21710 },
  { year: '2034', mw: 22467 },
  { year: '2035', mw: 22930 },
  { year: '2040', mw: 25953 },
  { year: '2045', mw: 28963 },
];

const PIPELINE_SOURCES = [
  { name: 'Loudoun Permits',  status: 'ready',   note: 'COM_DATA_CENTER parcels via ArcGIS' },
  { name: 'EPA eGrid (PJM)', status: 'ready',   note: 'Auto-download enabled' },
  { name: 'Dominion IRP',    status: 'ready',   note: '2025 IRP Update extracted' },
  { name: 'Water (FOIA)',    status: 'ready',   note: 'Loudoun Water data received' },
  { name: 'Corridor Sensors',status: 'manual',  note: 'Hardware setup required' },
];

export default function Overview() {
  const { data: summary, loading, error } = useApi('/api/summary');
  const { data: forecast } = useApi('/api/dominion/load-forecast');

  // Use real IRP data from API if available, otherwise use hardcoded IRP values
  const demandData = forecast?.length > 0
    ? forecast.map(r => ({ year: String(r.year), mw: r.peak_demand_mw }))
    : IRP_DEMAND;

  return (
    <div>
      <PageHeader
        label="Loudoun County, Virginia"
        title="LoCo Data Center Dashboard"
        sub="Data center energy demand, emissions intensity, and community impact: updated as pipeline data arrives."
      />

      <div className="stat-grid">
        <StatCard
          label="Data Center Permits"
          value={loading ? null : (summary?.total_permits ?? '—')}
          unit="COM_DATA_CENTER parcels in Loudoun County"
          accentColor="var(--accent-primary)"
        />
        <StatCard
          label="Share of Global Internet"
          value=">35"
          unit="% of traffic routed through Loudoun corridor"
          accentColor="var(--accent-warn)"
        />
        <StatCard
          label="eGrid Data"
          value={loading ? null : (summary?.latest_egrid_year ?? '—')}
          unit="most recent EPA emissions year loaded"
          accentColor="var(--accent-good)"
        />
        <StatCard
          label="Water FOIA"
          value="255"
          unit="accounts: potable + reclaimed (2015–2025)"
          accentColor="var(--accent-primary)"
        />
      </div>

      <div style={{ marginBottom: 12 }}>
        <div className="page-header__label">Data Pipeline Status</div>
      </div>
      <PipelineStatusGrid sources={PIPELINE_SOURCES} />

      <div className="chart-grid">
        <ChartCard
          title="Dominion System Load Forecast 2025–2045"
          description="Peak MW demand. Data centers driving ~90% of growth. Source: Dominion 2025 IRP Update, Fig 2.1.9."
          badge="Dominion 2025 IRP Update"
        >
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={demandData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="demandGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="var(--accent-warn)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--accent-warn)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="year" tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'Space Mono' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'Space Mono' }} axisLine={false} tickLine={false} unit=" MW" width={72} />
              <Tooltip
                contentStyle={{ background: 'var(--bg-raised)', border: '1px solid var(--border-bright)', borderRadius: 6, fontFamily: 'Space Mono', fontSize: 12 }}
                labelStyle={{ color: 'var(--text-primary)' }}
                itemStyle={{ color: 'var(--accent-warn)' }}
                formatter={v => [`${v.toLocaleString()} MW`, 'Peak Demand']}
              />
              <Area type="monotone" dataKey="mw" stroke="var(--accent-warn)" strokeWidth={2} fill="url(#demandGrad)" dot={false} name="Peak Demand (MW)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Grid Emissions Intensity: PJM RFCE"
          description="CO₂e lb/MWh. As data center load grows, decarbonization pace becomes critical. Source: EPA eGrid."
          badge="EPA eGrid"
        >
          {loading && <LoadingState label="Fetching eGrid data..." />}
          {error   && <ErrorState message={error} />}
          {!loading && !error && (
            <div className="empty-state" style={{ padding: '48px 24px' }}>
              <div className="empty-state__title">Run eGrid pipeline</div>
              <div className="empty-state__body">
                <code>python -m pipeline.run_pipeline --source egrid</code>
              </div>
            </div>
          )}
        </ChartCard>
      </div>
    </div>
  );
}
