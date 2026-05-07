import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { THEME_PRESETS } from './constants';
import type { GridState } from './types';
import { ThemePreviewCard } from './ThemePreview';

type Props = {
  grid: GridState;
  onChange: (g: GridState) => void;
  open: boolean;
  onOpenCustomize?: () => void;
};

export function ThemeCarousel({ grid, onChange, open, onOpenCustomize }: Props) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const selectedIndex = Math.max(
    0,
    THEME_PRESETS.findIndex((p) => p.name === grid.presetName),
  );

  const scrollToIndex = useCallback((index: number, behavior: ScrollBehavior = 'smooth') => {
    const el = cardRefs.current[index];
    const scroller = scrollerRef.current;
    if (!el || !scroller) return;
    const left = el.offsetLeft - (scroller.clientWidth - el.offsetWidth) / 2;
    scroller.scrollTo({ left: Math.max(0, left), behavior });
  }, []);

  const centerSelected = useCallback(
    (behavior: ScrollBehavior) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          scrollToIndex(selectedIndex, behavior);
        });
      });
    },
    [scrollToIndex, selectedIndex],
  );

  useLayoutEffect(() => {
    if (!open) return;
    centerSelected('auto');
  }, [open, selectedIndex, centerSelected]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!open || !scroller) return;
    const ro = new ResizeObserver(() => centerSelected('auto'));
    ro.observe(scroller);
    return () => ro.disconnect();
  }, [open, centerSelected, selectedIndex]);

  return (
    <div className="theme-carousel-host">
      <div ref={scrollerRef} className="theme-carousel" aria-label="Theme carousel">
        {THEME_PRESETS.map((p, index) => (
          <ThemePreviewCard
            key={p.name}
            ref={(el) => {
              cardRefs.current[index] = el;
            }}
            preset={p}
            selected={grid.presetName === p.name}
            onSelect={() => {
              onChange({ ...grid, presetName: p.name });
              scrollToIndex(index, 'smooth');
            }}
          />
        ))}
      </div>
      <div className="theme-carousel-dots" role="group" aria-label="Themes">
        {THEME_PRESETS.map((p, index) => (
          <button
            key={p.name}
            type="button"
            aria-current={selectedIndex === index ? true : undefined}
            className={`theme-carousel-dot ${selectedIndex === index ? 'theme-carousel-dot--active' : ''}`}
            onClick={() => {
              onChange({ ...grid, presetName: p.name });
              scrollToIndex(index, 'smooth');
            }}
            aria-label={p.name}
          />
        ))}
      </div>
      {onOpenCustomize ? (
        <div className="theme-carousel-foot">
          <button type="button" className="btn-ghost theme-customize-btn" onClick={onOpenCustomize}>
            Customize colors
          </button>
        </div>
      ) : null}
    </div>
  );
}
