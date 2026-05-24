/**
 * utils/colors.js
 * Centralized chart color palette: import this in every page
 */

export const COLORS = {
  accent:      '#c8410a',   // warm red: primary data series
  blue:        '#1a4a7a',   // deep navy: secondary series
  green:       '#2a6b3c',   // forest green: positive/renewable
  amber:       '#8a5c0a',   // amber: warning/caution
  gray:        '#6b6b64',   // neutral gray: tertiary
  lightGray:   '#b0afa8',   // disabled / muted series
};

export const TOOLTIP_STYLE = {
  background: '#ffffff',
  border: '1px solid #9a9890',
  borderRadius: 0,
  fontFamily: "'IBM Plex Mono', monospace",
  fontSize: 11,
  color: '#0f0f0d',
  boxShadow: 'none',
};

export const AXIS_TICK = {
  fill: '#888880',
  fontSize: 10,
  fontFamily: "'IBM Plex Mono', monospace",
};
