/**
 * components/ui.jsx
 *
 * Shared presentational components used across all pages.
 * Keep these purely visual: no data fetching here.
 */

import React from 'react';
import { AlertTriangle, Loader } from 'lucide-react';

export function StatCard({ label, value, unit, accentColor }) {
  const style = accentColor ? { '--card-accent': accentColor } : {};
  return (
    <div className="stat-card" style={style}>
      <div className="stat-card__label">{label}</div>
      <div className="stat-card__value">
        {value !== null && value !== undefined ? value : '—'}
      </div>
      {unit && <div className="stat-card__unit">{unit}</div>}
    </div>
  );
}

export function ChartCard({ title, description, badge, children }) {
  return (
    <div className="chart-card">
      <div className="chart-card__header">
        <div>
          <div className="chart-card__title">{title}</div>
          {description && <div className="chart-card__desc">{description}</div>}
        </div>
        {badge && <span className="chart-card__badge">{badge}</span>}
      </div>
      {children}
    </div>
  );
}

export function PageHeader({ label, title, sub }) {
  return (
    <div className="page-header">
      {label && <div className="page-header__label">{label}</div>}
      <div className="page-header__title">{title}</div>
      {sub && <div className="page-header__sub">{sub}</div>}
    </div>
  );
}

export function LoadingState({ label = 'Loading...' }) {
  return (
    <div className="empty-state">
      <div className="empty-state__body">{label}</div>
    </div>
  );
}

export function ErrorState({ message }) {
  return (
    <div className="empty-state">
      <div className="empty-state__title" style={{ color: '#c8410a' }}>
        Failed to load data
      </div>
      <div className="empty-state__body">{message}</div>
    </div>
  );
}

const STATUS_COLORS = {
  ready:   '#2a6b3c',
  pending: '#c8410a',
  manual:  '#888880',
};

export function PipelineStatusGrid({ sources }) {
  return (
    <div className="pipeline-grid">
      {sources.map(({ name, status, note }) => (
        <div className="pipeline-item" key={name}>
          <div
            className="pipeline-item__dot"
            style={{ background: STATUS_COLORS[status] || STATUS_COLORS.manual }}
          />
          <div>
            <div className="pipeline-item__name">{name}</div>
            <div className="pipeline-item__status">{note}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
