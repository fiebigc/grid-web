import { forwardRef } from 'react';
import type { CSSProperties } from 'react';
import type { ThemePreset } from './types';

/** Mini square grid preview: background + cm/mm line colors as a subtle pattern. */
export const ThemePreviewCard = forwardRef<
  HTMLButtonElement,
  {
    preset: ThemePreset;
    selected: boolean;
    onSelect: () => void;
  }
>(function ThemePreviewCard({ preset, selected, onSelect }, ref) {
  const style: CSSProperties & Record<'--tp-bg' | '--tp-cm' | '--tp-mm', string> = {
    '--tp-bg': preset.background,
    '--tp-cm': preset.cmLineColor,
    '--tp-mm': preset.mmLineColor,
  };

  return (
    <button
      ref={ref}
      type="button"
      className={`theme-carousel-card ${selected ? 'theme-carousel-card--selected' : ''}`}
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`Theme ${preset.name}`}
    >
      <div className="theme-preview-thumb">
        <div className="theme-preview-surface" style={style} />
      </div>
      <span className="theme-preview-name">{preset.name}</span>
    </button>
  );
});
