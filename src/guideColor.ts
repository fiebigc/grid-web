import type { ThemePreset } from './types';

/**
 * High-contrast guide: prefer red; if the background is too red, use cyan; else a magenta fallback.
 */
export function pickGuideColor(preset: ThemePreset): string {
  const raw = preset.background;
  if (!raw || typeof raw !== 'string' || !raw.startsWith('#')) {
    return '#ff1744';
  }
  const h = raw.slice(1);
  if (h.length !== 6) return '#ff1744';
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return '#ff1744';
  }
  const isReddish = r > 200 && r > g + 40 && r > b + 30;
  if (isReddish) {
    return '#00e5ff';
  }
  const isCyanish = b > 200 && g > 180 && r < 100;
  if (isCyanish) {
    return '#e040fb';
  }
  return '#ff1744';
}
