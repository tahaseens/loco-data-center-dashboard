/**
 * pages/Permits.jsx
 *
 * Displays data center building permit records from Loudoun County.
 * Table view of processed permit data from /api/permits.
 * Map view (MapLibre GL) wired to /api/permits/geojson: add when
 * a Mapbox/MapTiler API key is available (see docs/data-sources.md).
 */

import React, { useState } from 'react';
import { useApi } from '../hooks/useApi';
import { PageHeader, LoadingState, ErrorState } from '../components/ui';
import { MapPin } from 'lucide-react';

export default function Permits() {
  const { data: permits, loading, error } = useApi('/api/permits');
  const [search, setSearch] = useState('');

  const filtered = permits
    ? permits.filter(p =>
        Object.values(p).some(v =>
          String(v).toLowerCase().includes(search.toLowerCase())
        )
      )
    : [];

  return (
    <div>
      <PageHeader
        label="Source: Loudoun County Open Data"
        title="Building Permits"
        sub="Commercial permits filtered for data center, colocation, and hyperscale facilities."
      />

      {loading && <LoadingState label="Fetching permit records..." />}
      {error   && <ErrorState message={`${error}: run: python pipeline/run_pipeline.py --source permits`} />}

      {!loading && !error && permits && (
        <>
          <div style={{ marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center' }}>
            <input
              type="text"
              placeholder="Search permits..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-body)',
                fontSize: 13,
                padding: '8px 14px',
                width: 280,
                outline: 'none',
              }}
            />
            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              {filtered.length} / {permits.length} records
            </span>
          </div>

          <div className="data-table-card">
            <div className="data-table-card__header">
              <div>
                <div className="chart-card__title">Permit Records</div>
                <div className="chart-card__desc">Loudoun County: data center keyword filter applied</div>
              </div>
              <MapPin size={16} color="var(--accent-dim)" />
            </div>

            {filtered.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state__title">No records match</div>
                <div className="empty-state__body">Try a different search term.</div>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      {Object.keys(filtered[0]).slice(0, 7).map(col => (
                        <th key={col}>{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.slice(0, 100).map((row, i) => (
                      <tr key={i}>
                        {Object.values(row).slice(0, 7).map((val, j) => (
                          <td key={j} className={typeof val === 'number' ? 'mono' : ''}>
                            {val !== null && val !== undefined ? String(val) : '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {!loading && !error && !permits && (
        <div className="empty-state">
          <div className="empty-state__title">No permit data loaded</div>
          <div className="empty-state__body">
            Run <code>python pipeline/run_pipeline.py --source permits</code> to fetch live data.
          </div>
        </div>
      )}
    </div>
  );
}
