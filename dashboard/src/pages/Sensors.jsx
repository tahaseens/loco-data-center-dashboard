/**
 * pages/Sensors.jsx
 *
 * Live feed from the ROS2 corridor sensor node (Raspberry Pi).
 * Polls /api/sensors/latest for most recent readings.
 *
 * The /api/sensors endpoint is not yet implemented in api/main.py:
 * add it once the physical sensor node is deployed and publishing data.
 * See docs/sensor-setup.md for hardware and ROS2 setup instructions.
 */

import React from 'react';
import { PageHeader, StatCard } from '../components/ui';
import { Cpu, Thermometer, Wind, Volume2 } from 'lucide-react';

// Placeholder readings: replace with useApi('/api/sensors/latest') once live
const PLACEHOLDER = [
  { label: 'Temperature',     value: '—',  unit: '°C ambient',          icon: Thermometer, color: 'var(--accent-warn)' },
  { label: 'Humidity',        value: '—',  unit: '% relative humidity',  icon: Wind,        color: 'var(--accent-primary)' },
  { label: 'PM2.5',           value: '—',  unit: 'µg/m³ particulate',    icon: Wind,        color: 'var(--accent-good)' },
  { label: 'Sound Level',     value: '—',  unit: 'dB SPL',               icon: Volume2,     color: 'var(--accent-dim)' },
];

export default function Sensors() {
  return (
    <div>
      <PageHeader
        label="Source: ROS2 Corridor Sensor Node"
        title="Live Sensor Feed"
        sub="Environmental monitoring from the Loudoun data center corridor. Raspberry Pi + BME280 + PMS5003."
      />

      <div style={{ marginBottom: 24 }}>
        <div className="pipeline-grid">
          <div className="pipeline-item">
            <div className="pipeline-item__icon" style={{ background: 'rgba(74,111,165,0.15)' }}>
              <Cpu size={16} color="var(--accent-dim)" />
            </div>
            <div>
              <div className="pipeline-item__name">sensor_node.py</div>
              <div className="pipeline-item__status">Hardware setup required: see docs/sensor-setup.md</div>
            </div>
          </div>
        </div>
      </div>

      <div className="stat-grid">
        {PLACEHOLDER.map(({ label, value, unit, accentColor, color }) => (
          <StatCard
            key={label}
            label={label}
            value={value}
            unit={unit}
            accentColor={color}
          />
        ))}
      </div>

      <div className="empty-state" style={{ paddingTop: 48 }}>
        <div className="empty-state__title">Sensor node not yet deployed</div>
        <div className="empty-state__body">
          Follow <code>docs/sensor-setup.md</code> to wire up the Raspberry Pi sensor node
          and start publishing to ROS2 topics. Once running, add a <code>/api/sensors/latest</code> endpoint
          to <code>api/main.py</code> that reads from the ROS2 topic bridge.
        </div>
      </div>
    </div>
  );
}
