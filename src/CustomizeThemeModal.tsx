import { useState } from 'react';
import { getPresetByName } from './constants';
import { presetForState } from './storage';
import type { GridState, ThemeCustomOverrides, ThemePreset } from './types';

type Props = {
  open: boolean;
  onClose: () => void;
  grid: GridState;
  onApply: (overrides: ThemeCustomOverrides | null) => void;
};

function toForm(p: ThemePreset) {
  return {
    background: p.background,
    cmLineColor: p.cmLineColor,
    mmLineColor: p.mmLineColor,
    subMmLineColor: p.subMmLineColor,
    cmLineWidth: String(p.cmLineWidth),
    mmLineWidth: String(p.mmLineWidth),
  };
}

type Form = ReturnType<typeof toForm>;

function ColorRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="customize-color-row">
      <span className="customize-line-preview" style={{ background: value }} role="presentation" />
      <input
        className="customize-swatch"
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        title={label}
      />
      <span className="customize-color-label">{label}</span>
    </div>
  );
}

function CustomizeThemeModalContent({ onClose, grid, onApply }: Omit<Props, 'open'>) {
  const merged = presetForState(grid);
  const [form, setForm] = useState<Form>(() => toForm(merged));

  const setField = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));

  const apply = () => {
    onApply({
      background: form.background,
      cmLineColor: form.cmLineColor,
      mmLineColor: form.mmLineColor,
      subMmLineColor: form.subMmLineColor,
      cmLineWidth: Number(form.cmLineWidth) || 0,
      mmLineWidth: Number(form.mmLineWidth) || 0,
    });
    onClose();
  };

  const resetToPreset = () => {
    onApply(null);
    setForm(toForm(getPresetByName(grid.presetName)));
    onClose();
  };

  return (
    <div
      className="modal-backdrop modal-backdrop--blur"
      role="dialog"
      aria-modal
      aria-labelledby="customize-theme-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal modal--customize modal--customize-layout settings-page--dark"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="settings-header">
          <h2 id="customize-theme-title">Customize theme</h2>
          <button type="button" className="settings-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>
        <div className="customize-body">
          <div className="customize-form-scroll">
            <ColorRow
              label="Background"
              value={form.background}
              onChange={(v) => setField({ background: v })}
            />
            <ColorRow label="1 cm lines" value={form.cmLineColor} onChange={(v) => setField({ cmLineColor: v })} />
            <ColorRow
              label="mm / finer lines"
              value={form.mmLineColor}
              onChange={(v) => setField({ mmLineColor: v })}
            />
            <ColorRow label="Sub‑mm" value={form.subMmLineColor} onChange={(v) => setField({ subMmLineColor: v })} />
            <label className="customize-label">
              1 cm line width (px)
              <input
                type="number"
                min={0.2}
                max={8}
                step={0.1}
                value={form.cmLineWidth}
                onChange={(e) => setField({ cmLineWidth: e.target.value })}
              />
            </label>
            <label className="customize-label">
              mm line width (px)
              <input
                type="number"
                min={0.2}
                max={6}
                step={0.1}
                value={form.mmLineWidth}
                onChange={(e) => setField({ mmLineWidth: e.target.value })}
              />
            </label>
          </div>
          <div className="customize-actions-bar">
            <button type="button" className="btn-ghost customize-action-btn" onClick={resetToPreset}>
              Reset
            </button>
            <button type="button" className="btn-primary customize-action-btn" onClick={apply}>
              Apply
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Renders nothing when closed so form state is not carried across openings. */
export function CustomizeThemeModal({ open, onClose, grid, onApply }: Props) {
  if (!open) return null;
  return <CustomizeThemeModalContent onClose={onClose} grid={grid} onApply={onApply} />;
}
