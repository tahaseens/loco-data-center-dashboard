/**
 * App.jsx: Root component. Handles navigation and page routing.
 * No React Router dependency: simple state-based routing for this scale.
 */

import React, { useState } from 'react';
import { LayoutDashboard, MapPin, Zap, Droplets, Radio, BarChart2, Github } from 'lucide-react';
import Overview  from './pages/Overview';
import Permits   from './pages/Permits';
import Emissions from './pages/Emissions';
import Water     from './pages/Water';
import Sensors   from './pages/Sensors';
import GridMix   from './pages/GridMix';

const PAGES = [
  { id: 'overview',  label: 'Overview',    icon: LayoutDashboard, component: Overview  },
  { id: 'permits',   label: 'Permits',     icon: MapPin,          component: Permits   },
  { id: 'emissions', label: 'Load & Grid', icon: Zap,             component: Emissions },
  { id: 'gridmix',   label: 'Grid Mix',    icon: BarChart2,       component: GridMix   },
  { id: 'water',     label: 'Water',       icon: Droplets,        component: Water     },
  { id: 'sensors',   label: 'Sensors',     icon: Radio,           component: Sensors   },
];

export default function App() {
  const [activePage, setActivePage] = useState('overview');
  const Page = PAGES.find(p => p.id === activePage)?.component ?? Overview;

  return (
    <div className="app">
      <header className="header">
        <div className="header__wordmark">
          LoCo Data Center Dashboard <span>/ Loudoun County, VA</span>
        </div>
        <div className="header__meta">
          <span><span className="status-dot" />Live</span>
          <span>Data Center Accountability Platform</span>
          <a
            href="https://github.com/tahaseens/loco-data-center-dashboard"
            target="_blank"
            rel="noreferrer"
          >
            <Github size={14} />
          </a>
        </div>
      </header>

      <nav className="nav">
        <div className="nav__section-label">Analysis</div>
        {PAGES.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`nav__item ${activePage === id ? 'active' : ''}`}
            onClick={() => setActivePage(id)}
          >
            <Icon size={14} strokeWidth={1.5} />
            {label}
          </button>
        ))}

        <div style={{ marginTop: 'auto' }}>
          <div className="nav__section-label">About</div>
          <a
            href="https://github.com/tahaseens/loco-data-center-dashboard/tree/main/paper"
            target="_blank"
            rel="noreferrer"
            className="nav__item"
            style={{ textDecoration: 'none' }}
          >
            <Github size={14} strokeWidth={1.5} />
            Policy Paper
          </a>
        </div>
      </nav>

      <main className="main">
        <Page />
      </main>
    </div>
  );
}