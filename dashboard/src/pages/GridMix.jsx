/**
 * pages/GridMix.jsx
 *
 * Visualizes Chapters 3 & 4 of the Dominion 2025 IRP Update:
 *   - Current generation resource mix (Chapter 3)
 *   - DSM energy and capacity savings (Chapter 3)
 *   - Residential bill projections by portfolio (Chapter 4)
 *   - Portfolio NPV and capex tradeoffs (Chapter 4)
 *
 * This page answers: "What is Dominion running on today, what will it
 * cost ratepayers to build what's needed, and what are the tradeoffs?"
 *
 * Source: Dominion Energy Virginia 2025 IRP Update, Ch. 3 & 4
 *         SCC Case No. PUR-2025-00184
 */

import React, { useState } from 'react';
import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, LineChart, Line, LabelList
} from 'recharts';
import { useApi } from '../hooks/useApi';
import { PageHeader, StatCard, ChartCard, LoadingState, ErrorState } from '../components/ui';
import { COLORS, TOOLTIP_STYLE, AXIS_TICK } from '../utils/colors';

const RESOURCE_COLORS = {
  "Nuclear (clean firm)":  COLORS.green,
  "Natural Gas (fossil)":  COLORS.accent,
  "Coal (fossil)":         '#5a3a2a',
  "Pumped Storage":        COLORS.blue,
  "Renewable":             '#3a8a5c',
  "Battery Storage":       '#4a6a8a',
  "Oil (fossil)":          '#8a3a2a',
  "Other":                 COLORS.gray,
};

const SOURCE_LINKS = [
  { label: "Dominion 2025 IRP Update", url: "https://scc.virginia.gov/pages/Dominion-Energy-Virginia-IRP", badge: "SCC" },
  { label: "EPA eGrid Download", url: "https://www.epa.gov/egrid/download-data", badge: "EPA" },
  { label: "Loudoun County GIS", url: "https://logis.loudoun.gov/gis/rest/services/Projects/BuildOut_LandUse/MapServer/1", badge: "GIS" },
  { label: "Supervisor Turner White Paper", url: "https://www.loudoun.gov/DocumentCenter/View/220509", badge: "Policy" },
];

export default function GridMix() {
  const { data: mix,        loading: ml, error: me } = useApi('/api/dominion/capacity-mix');
  const { data: bills,      loading: bl, error: be } = useApi('/api/dominion/bill-projections');
  const { data: dsm,        loading: dl, error: de } = useApi('/api/dominion/dsm-impact');
  const { data: portfolios, loading: pl, error: pe } = useApi('/api/dominion/portfolio-summary');
  const [billGeo, setBillGeo] = useState('Virginia');

  const billData = bills
    ?.filter(b => b.geography === billGeo && b.methodology === 'Company' && b.projected_bill_usd)
    ?.sort((a, b) => a.year - b.year)
    ?.map(b => ({ year: String(b.year), bill: Number(b.projected_bill_usd) }));

  const fossilMW = mix?.filter(r => r.category?.includes('fossil')).reduce((s,r)=>s+r.capacity_mw,0);
  const cleanMW  = mix?.filter(r => !r.category?.includes('fossil')).reduce((s,r)=>s+r.capacity_mw,0);

  return (
    <div>
      <PageHeader
        label="Source: Dominion 2025 IRP Update:Chapters 3 & 4"
        title="Grid Mix & Ratepayer Impact"
        sub="What Dominion runs on today, what it's planning to build, and what that means for electricity bills."
      />

      <div className="stat-grid">
        <StatCard label="Fossil Capacity (2024)" value={fossilMW ? `${(fossilMW/1000).toFixed(1)}k MW` : '—'} unit="coal + gas + oil:50.2% of total" accentColor={COLORS.accent} />
        <StatCard label="Clean/Renewable"        value={cleanMW  ? `${(cleanMW/1000).toFixed(1)}k MW`  : '—'} unit="nuclear + renewable + storage"  accentColor={COLORS.green} />
        <StatCard label="DSM Savings (2030)"     value="3,011"  unit="GWh avoided annually"            accentColor={COLORS.blue} />
        <StatCard label="Residential Bill (2025)" value="$159"  unit="per month (1,000 kWh):projected $268 by 2045" accentColor={COLORS.amber} />
      </div>

      <div className="chart-grid">

        <ChartCard title="2024 Generation Capacity Mix" description="Net summer MW. Natural gas at 36%: the bridge fuel Dominion relies on as renewables scale." badge="Fig 3.1.1.1">
          {ml && <LoadingState />}
          {me && <ErrorState message={me} />}
          {!ml && !me && mix && (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={mix} dataKey="capacity_mw" nameKey="resource_type"
                  cx="50%" cy="50%" innerRadius={65} outerRadius={105} paddingAngle={1}>
                  {mix.map((entry, i) => (
                    <Cell key={i} fill={RESOURCE_COLORS[entry.category] || COLORS.gray} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v,n) => [`${v.toLocaleString()} MW`, n]} />
                <Legend formatter={v => <span style={{ fontSize:10, fontFamily:"'IBM Plex Mono',monospace", color:'var(--text-secondary)' }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          )}
          {!ml && !me && !mix && <div className="empty-state"><div className="empty-state__body">Run <code>--source irp_chapters</code></div></div>}
        </ChartCard>

        <ChartCard title="Demand-Side Management Savings" description="Energy and capacity offset by DSM programs. Growth is real but dwarfed by new data center load." badge="Ch. 3">
          {dl && <LoadingState />}
          {de && <ErrorState message={de} />}
          {!dl && !de && dsm && (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={dsm} margin={{ top: 4, right: 4, bottom: 0, left: 20 }}>
                <XAxis dataKey="year" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis yAxisId="e" tick={AXIS_TICK} axisLine={false} tickLine={false} label={{ value:'GWh', angle:-90, position:'insideLeft', fill:'var(--text-muted)', fontSize:10, fontFamily:"'IBM Plex Mono',monospace", dx:-4 }} />
                <YAxis yAxisId="c" orientation="right" tick={AXIS_TICK} axisLine={false} tickLine={false} label={{ value:'MW', angle:90, position:'insideRight', fill:'var(--text-muted)', fontSize:10, fontFamily:"'IBM Plex Mono',monospace", dx:4 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize:10, fontFamily:"'IBM Plex Mono',monospace" }} />
                <Bar yAxisId="e" dataKey="energy_savings_gwh"    fill={COLORS.green} name="Energy Saved (GWh)" />
                <Bar yAxisId="c" dataKey="capacity_reduction_mw" fill={COLORS.blue}  name="Capacity Reduced (MW)" />
              </BarChart>
            </ResponsiveContainer>
          )}
          {!dl && !de && !dsm && <div className="empty-state"><div className="empty-state__body">Run <code>--source irp_chapters</code></div></div>}
        </ChartCard>

        <ChartCard
          title="Residential Bill Projections (1,000 kWh/mo)"
          description="Company methodology. Virginia households projected to pay $268/mo by 2045: $109 more than today."
          badge="Fig 4.2.1.1"
        >
          <div style={{ display:'flex', gap:4, marginBottom:12 }}>
            {['Virginia','North Carolina'].map(geo => (
              <button key={geo} className={`toggle-btn${billGeo===geo?' active':''}`} onClick={()=>setBillGeo(geo)}>{geo}</button>
            ))}
          </div>
          {bl && <LoadingState />}
          {be && <ErrorState message={be} />}
          {!bl && !be && billData && billData.length > 0 && (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={billData} margin={{ top: 4, right: 4, bottom: 0, left: 20 }}>
                <XAxis dataKey="year" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={v=>`$${v}`} domain={[100,420]} width={48} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={v=>[`$${Number(v).toFixed(2)}`,'Monthly bill']} />
                <Line type="monotone" dataKey="bill" stroke={COLORS.accent} strokeWidth={1.5} dot={{ fill:COLORS.accent, r:3 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
          {!bl && !be && (!billData || billData.length===0) && (
            <div className="empty-state"><div className="empty-state__body">Run <code>--source irp_chapters</code></div></div>
          )}
        </ChartCard>

        <ChartCard title="Portfolio NPV vs. Construction Capex" description="Three planning scenarios. Forced retirements cost $180B more but deliver the cleanest grid." badge="Ch. 4/5">
          {pl && <LoadingState />}
          {pe && <ErrorState message={pe} />}
          {!pl && !pe && portfolios && (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={portfolios} layout="vertical" margin={{ top:4, right:48, bottom:0, left:8 }}>
                <XAxis type="number" tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={v=>`$${v}B`} />
                <YAxis type="category" dataKey="portfolio" tick={{ ...AXIS_TICK, fontSize:9 }} axisLine={false} tickLine={false} width={140} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v,n)=>[`$${v}B`,n]} />
                <Legend wrapperStyle={{ fontSize:10, fontFamily:"'IBM Plex Mono',monospace" }} />
                <Bar dataKey="npv_total_billion" fill={COLORS.blue} name="NPV ($B)">
                  <LabelList dataKey="npv_total_billion" position="right" style={{ fill:'var(--text-muted)', fontSize:10, fontFamily:"'IBM Plex Mono',monospace" }} formatter={v=>`$${v}B`} />
                </Bar>
                <Bar dataKey="construction_capex_billion" fill={COLORS.accent} name="Capex ($B)">
                  <LabelList dataKey="construction_capex_billion" position="right" style={{ fill:'var(--text-muted)', fontSize:10, fontFamily:"'IBM Plex Mono',monospace" }} formatter={v=>`$${v}B`} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
          {!pl && !pe && !portfolios && <div className="empty-state"><div className="empty-state__body">Run <code>--source irp_chapters</code></div></div>}
        </ChartCard>

      </div>

      {/* Source links */}
      <div style={{ marginBottom: 16 }}>
        <div className="page-header__label" style={{ marginBottom: 10 }}>Data Sources</div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(260px,1fr))', gap:1, background:'var(--border)', border:'1px solid var(--border)' }}>
          {SOURCE_LINKS.map(s => (
            <a key={s.label} href={s.url} target="_blank" rel="noreferrer" style={{ textDecoration:'none' }}>
              <div style={{ background:'var(--bg-surface)', padding:'10px 14px', display:'flex', justifyContent:'space-between', alignItems:'center' }}
                onMouseEnter={e=>e.currentTarget.style.background='var(--bg-raised)'}
                onMouseLeave={e=>e.currentTarget.style.background='var(--bg-surface)'}
              >
                <span style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:11, color:'var(--text-primary)' }}>{s.label}</span>
                <span style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:9, padding:'2px 6px', border:'1px solid var(--border-strong)', color:'var(--text-muted)' }}>{s.badge}</span>
              </div>
            </a>
          ))}
        </div>
      </div>

      <div className="callout">
        <span className="callout__label">Key Tension</span>
        Dominion's DSM programs will save 3,011 GWh and reduce peak demand by 1,076 MW by 2030.
        But data center contracts already in the firm pipeline represent <strong>16,913 MW</strong> of new load.
        DSM offsets roughly <strong>6%</strong> of that pipeline. Source: Dominion 2025 IRP Update, Ch. 3–4.
      </div>
    </div>
  );
}
