import { useCallback, useEffect, useRef, useState } from 'react';
import { BmcButton } from './BmcButton';
import { CustomizeThemeModal } from './CustomizeThemeModal';
import { requestDeviceOrientationIfNeeded } from './deviceOrientationPermission';
import { downloadBlob, exportGridPng, EXPORT_PRESETS } from './exportGrid';
import { logicalPixelsPerCm } from './displayMetrics';
import { GridView, type GridViewHandle } from './GridView';
import {
  applySettingsFromJson,
  buildSettingsExport,
  loadCalibration,
  loadGridState,
  loadInteractionState,
  presetForState,
  saveCalibration,
  saveGridState,
  saveInteractionState,
} from './storage';
import type { ChangeEvent, CSSProperties, ReactNode } from 'react';
import type { GridState, InteractionState, OriginPosition, RulerEdge, ThemeCustomOverrides } from './types';
import {
  IconCalibrate,
  IconExportImage,
  IconGrid,
  IconOrigin,
  IconRulers,
  IconSave,
  IconTheme,
  IconView,
} from './SettingsIcons';
import { ThemeCarousel } from './ThemeCarousel';
import './index.css';

function SectionHeading({
  id,
  title,
  hint,
  children,
}: {
  id: string;
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <h3 className="settings-section-heading" id={id} title={hint || undefined}>
      {children}
      <span className="settings-section-heading-text">{title}</span>
    </h3>
  );
}

function SubsectionHeading({
  id,
  title,
  hint,
  children,
}: {
  id: string;
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <h3 className="settings-subh settings-section-heading" id={id} title={hint || undefined}>
      {children}
      <span className="settings-section-heading-text">{title}</span>
    </h3>
  );
}

function OriginSquarePicker({
  value,
  onChange,
}: {
  value: OriginPosition;
  onChange: (o: OriginPosition) => void;
}) {
  const id = 'grid-origin';
  const opts: { pos: OriginPosition; label: string }[] = [
    { pos: 'topLeft', label: 'Top left' },
    { pos: 'topRight', label: 'Top right' },
    { pos: 'bottomLeft', label: 'Bottom left' },
    { pos: 'bottomRight', label: 'Bottom right' },
    { pos: 'center', label: 'Center' },
  ];

  return (
    <div className="origin-square-picker" role="radiogroup" aria-labelledby={`${id}-legend`}>
      <span id={`${id}-legend`} className="sr-only">
        Grid origin position
      </span>
      <div className="origin-square-frame">
        {opts.map(({ pos, label }) => (
          <label key={pos} className={`origin-radio origin-radio--${pos}`} title={label}>
            <input
              type="radio"
              name={id}
              checked={value === pos}
              onChange={() => onChange(pos)}
            />
            <span className="origin-radio-dot" />
          </label>
        ))}
      </div>
    </div>
  );
}

function RulerSquarePicker({
  edges,
  onToggle,
}: {
  edges: RulerEdge[];
  onToggle: (e: RulerEdge) => void;
}) {
  const has = (e: RulerEdge) => edges.includes(e);

  return (
    <div className="ruler-square-picker">
      <div className="ruler-square-frame">
        {(
          [
            ['top', 'Top'],
            ['right', 'Right'],
            ['bottom', 'Bot'],
            ['left', 'Left'],
          ] as const
        ).map(([edge, short]) => (
          <label key={edge} className={`ruler-edge ruler-edge--${edge}`} title={edge}>
            <input
              type="checkbox"
              checked={has(edge as RulerEdge)}
              onChange={() => onToggle(edge as RulerEdge)}
            />
            <span className="ruler-edge-tick">{short}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

type ExportPresetId = 'mobile' | 'desktop' | 'a4' | 'a3' | 'a2' | 'custom';

const H = {
  calibrate:
    'Hold a ruler to the screen and adjust until the scale below matches exactly 5 cm.',
  origin: 'Where the grid origin sits on the screen.',
  rulers: 'Which edges show measurement labels.',
  view: 'Pan, zoom, and two-finger rotate. Locks apply on the main grid (not the PNG export).',
  save: 'Save or restore all options to a file on your device.',
  export: 'Download a flat PNG of the grid at a chosen size.',
} as const;

function GridStylePreview({ grid }: { grid: GridState }) {
  const preset = presetForState(grid);
  const style: CSSProperties & Record<'--gp-bg' | '--gp-cm' | '--gp-mm', string> = {
    '--gp-bg': preset.background,
    '--gp-cm': preset.cmLineColor,
    '--gp-mm': preset.mmLineColor,
  };
  const mode = grid.gridMode === 'dots' ? 'dots' : 'lines';
  return (
    <div
      className={`grid-style-preview grid-style-preview--${mode}`}
      style={style}
      aria-hidden
    />
  );
}

function SettingsPage({
  open,
  grid,
  onChange,
  calibration,
  onCalibrationChange,
  onResetView,
  onClose,
  interaction,
  onInteractionChange,
  onSaveJson,
  onPickLoadFile,
  onExportPng,
  exportBusy,
  exportHint,
  onOpenCustomize,
}: {
  open: boolean;
  grid: GridState;
  onChange: (g: GridState) => void;
  calibration: number;
  onCalibrationChange: (f: number) => void;
  onResetView: () => void;
  onClose: () => void;
  interaction: InteractionState;
  onInteractionChange: (i: InteractionState) => void;
  onSaveJson: () => void;
  onPickLoadFile: () => void;
  onExportPng: (id: ExportPresetId, customW: number, customH: number, unit: 'px' | 'cm') => void;
  exportBusy: boolean;
  exportHint: string;
  onOpenCustomize: () => void;
}) {
  const [exportPreset, setExportPreset] = useState<ExportPresetId>('a4');
  const [customW, setCustomW] = useState(1200);
  const [customH, setCustomH] = useState(1600);
  const [exportUnit, setExportUnit] = useState<'px' | 'cm'>('px');

  if (!open) return null;

  const refLen = logicalPixelsPerCm(calibration) * 5;

  const toggleRuler = (e: RulerEdge) => {
    const set = new Set(grid.rulerEdges);
    if (set.has(e)) set.delete(e);
    else set.add(e);
    onChange({ ...grid, rulerEdges: [...set] });
  };

  const setOrigin = (originPosition: OriginPosition) => {
    onChange({ ...grid, originPosition });
  };

  return (
    <div
      className="modal-backdrop modal-backdrop--blur"
      role="dialog"
      aria-modal
      aria-labelledby="settings-title"
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) onClose();
      }}
    >
      <div
        className="modal modal-wide settings-page settings-page--dark"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="settings-header">
          <h2 id="settings-title">Settings</h2>
          <button type="button" className="settings-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>

        <div className="settings-body">
          <section className="settings-section" aria-labelledby="heading-calib">
            <SectionHeading id="heading-calib" title="Calibrate" hint={H.calibrate}>
              <IconCalibrate />
            </SectionHeading>
            <span className="sr-only" id="desc-calib">
              {H.calibrate}
            </span>
            <div className="grid-settings-card settings-tile" aria-describedby="desc-calib">
              <div className="calib-ruler-wrap calib-ruler-wrap--plain">
                <div className="calib-ruler" style={{ width: refLen, maxWidth: '100%' }}>
                  <div className="calib-ruler-line" />
                  {Array.from({ length: 51 }, (_, mm) => mm)
                    .filter((mm) => mm % 10 !== 0)
                    .map((mm) => (
                      <span
                        key={`sub-${mm}`}
                        className={mm % 5 === 0 ? 'calib-tick calib-tick--half' : 'calib-tick calib-tick--mm'}
                        style={{ left: `${(mm / 50) * 100}%` }}
                        aria-hidden
                      />
                    ))}
                  {[0, 1, 2, 3, 4, 5].map((cm) => (
                    <span
                      key={`cm-${cm}`}
                      className="calib-tick calib-tick--cm"
                      style={{ left: `${(cm / 5) * 100}%` }}
                    >
                      {cm}
                    </span>
                  ))}
                </div>
                <p className="calib-caption">5 cm reference</p>
              </div>
              <label className="calib-slider-label">
                Calibration: {(calibration * 100).toFixed(1)}%
                <input
                  type="range"
                  min={0.5}
                  max={2}
                  step={0.005}
                  value={calibration}
                  onChange={(e) => onCalibrationChange(Number(e.target.value))}
                />
              </label>
              <button type="button" className="btn-ghost" onClick={() => onCalibrationChange(1)}>
                Reset
              </button>
            </div>
          </section>

          <section className="settings-section" aria-labelledby="heading-theme">
            <SectionHeading id="heading-theme" title="Theme">
              <IconTheme />
            </SectionHeading>
            <div className="grid-settings-card settings-tile theme-tile">
              <ThemeCarousel
                grid={grid}
                onChange={onChange}
                open={open}
                onOpenCustomize={onOpenCustomize}
              />
            </div>
          </section>

          <section className="settings-section" aria-labelledby="heading-grid">
            <SectionHeading id="heading-grid" title="Grid">
              <IconGrid />
            </SectionHeading>
            <div className="grid-settings-panel">
              <div className="grid-settings-card">
                <div className="grid-settings-block grid-settings-block--row">
                  <div className="grid-settings-block-left">
                    <div className="grid-settings-block-title">Style</div>
                    <div className="ios-segment" role="tablist" aria-label="Grid style">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={grid.gridMode === 'lines'}
                        className={grid.gridMode === 'lines' ? 'ios-segment-btn ios-segment-btn--active' : 'ios-segment-btn'}
                        onClick={() => onChange({ ...grid, gridMode: 'lines' })}
                      >
                        Lines
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={grid.gridMode === 'dots'}
                        className={grid.gridMode === 'dots' ? 'ios-segment-btn ios-segment-btn--active' : 'ios-segment-btn'}
                        onClick={() => onChange({ ...grid, gridMode: 'dots' })}
                      >
                        Dots
                      </button>
                    </div>
                  </div>
                  <div className="grid-settings-block-preview">
                    <GridStylePreview grid={grid} />
                  </div>
                </div>
              </div>

              <div className="grid-settings-card">
                <div className="grid-settings-block">
                  <div className="grid-settings-block-title">Units</div>
                  <div className="ios-segment" role="tablist" aria-label="Measurement units">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={grid.unit === 'metric'}
                      className={grid.unit === 'metric' ? 'ios-segment-btn ios-segment-btn--active' : 'ios-segment-btn'}
                      onClick={() => onChange({ ...grid, unit: 'metric' })}
                    >
                      Metric
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={grid.unit === 'imperial'}
                      className={grid.unit === 'imperial' ? 'ios-segment-btn ios-segment-btn--active' : 'ios-segment-btn'}
                      onClick={() => onChange({ ...grid, unit: 'imperial' })}
                    >
                      Imperial
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid-settings-card">
                <div className="grid-settings-block grid-settings-block--switches">
                <div className="ios-switch-row">
                  <span className="ios-switch-row-label" id="lbl-half">
                    ½ cm / half-inch detail
                  </span>
                  <button
                    type="button"
                    className="ios-switch"
                    role="switch"
                    aria-checked={grid.showHalfCmSubdivisions}
                    aria-labelledby="lbl-half"
                    onClick={() =>
                      onChange({ ...grid, showHalfCmSubdivisions: !grid.showHalfCmSubdivisions })
                    }
                  />
                </div>
                <div className="ios-switch-row">
                  <span className="ios-switch-row-label" id="lbl-mm">
                    mm / sub-inch detail
                  </span>
                  <button
                    type="button"
                    className="ios-switch"
                    role="switch"
                    aria-checked={grid.showMmSubdivisions}
                    aria-labelledby="lbl-mm"
                    onClick={() => onChange({ ...grid, showMmSubdivisions: !grid.showMmSubdivisions })}
                  />
                </div>
                <div className="ios-switch-row">
                  <span className="ios-switch-row-label" id="lbl-fine">
                    Fine subdivisions
                  </span>
                  <button
                    type="button"
                    className="ios-switch"
                    role="switch"
                    aria-checked={grid.showSubMmSubdivisions}
                    aria-labelledby="lbl-fine"
                    onClick={() =>
                      onChange({ ...grid, showSubMmSubdivisions: !grid.showSubMmSubdivisions })
                    }
                  />
                </div>
                </div>
              </div>
            </div>
          </section>

          <section className="settings-section" aria-labelledby="heading-origin">
            <SectionHeading id="heading-origin" title="Origin (0, 0)" hint={H.origin}>
              <IconOrigin />
            </SectionHeading>
            <span className="sr-only" id="desc-origin">
              {H.origin}
            </span>
            <div className="grid-settings-card settings-tile" aria-describedby="desc-origin">
              <OriginSquarePicker value={grid.originPosition} onChange={setOrigin} />
            </div>
          </section>

          <section className="settings-section" aria-labelledby="heading-rulers">
            <SectionHeading id="heading-rulers" title="Rulers" hint={H.rulers}>
              <IconRulers />
            </SectionHeading>
            <span className="sr-only" id="desc-rulers">
              {H.rulers}
            </span>
            <div className="grid-settings-card settings-tile" aria-describedby="desc-rulers">
              <RulerSquarePicker edges={grid.rulerEdges} onToggle={toggleRuler} />
            </div>
          </section>

          <section className="settings-section" aria-labelledby="heading-view">
            <SectionHeading id="heading-view" title="View" hint={H.view}>
              <IconView />
            </SectionHeading>
            <span className="sr-only" id="desc-view">
              {H.view}
            </span>
            <div className="grid-settings-card settings-tile" aria-describedby="desc-view">
              <div className="view-toggles">
                {(
                  [
                    ['lockPan', 'Lock pan', 'lockPan'] as const,
                    ['lockZoom', 'Lock zoom', 'lockZoom'] as const,
                    ['lockRotation', 'Lock rotation', 'lockRotation'] as const,
                  ] as const
                ).map(([key, label, a11y]) => (
                  <div className="ios-switch-row" key={key}>
                    <span className="ios-switch-row-label" id={`v-${a11y}`}>
                      {label}
                    </span>
                    <button
                      type="button"
                      className="ios-switch"
                      role="switch"
                      aria-checked={interaction[key]}
                      aria-labelledby={`v-${a11y}`}
                      onClick={() => onInteractionChange({ ...interaction, [key]: !interaction[key] })}
                    />
                  </div>
                ))}
              </div>
              <div className="ios-switch-row">
                <span className="ios-switch-row-label" id="v-gyro">
                  Gyro rotation (alpha)
                </span>
                <button
                  type="button"
                  className="ios-switch"
                  role="switch"
                  aria-checked={interaction.gyroRotation}
                  aria-labelledby="v-gyro"
                  onClick={async () => {
                    const want = !interaction.gyroRotation;
                    if (want) {
                      const p = await requestDeviceOrientationIfNeeded();
                      if (p === 'denied') {
                        window.alert('Orientation permission was denied. Gyro input stays off.');
                        return;
                      }
                      onInteractionChange({ ...interaction, gyroRotation: true, lockRotation: false });
                      return;
                    }
                    onInteractionChange({ ...interaction, gyroRotation: false });
                  }}
                />
              </div>
            </div>
            <div className="view-reset-wrap">
              <button type="button" className="btn-primary view-reset" onClick={onResetView}>
                Reset pan, zoom, and rotation
              </button>
            </div>
          </section>

          <section className="settings-section" aria-labelledby="heading-save">
            <SectionHeading id="heading-save" title="Save settings" hint={H.save}>
              <IconSave />
            </SectionHeading>
            <span className="sr-only" id="desc-save">
              {H.save}
            </span>
            <div className="grid-settings-card settings-tile" aria-describedby="desc-save">
              <div className="row row--actions">
                <button type="button" className="btn-ghost" onClick={onSaveJson}>
                  Save
                </button>
                <button type="button" className="btn-ghost" onClick={onPickLoadFile}>
                  Load
                </button>
              </div>
            </div>
            <SubsectionHeading id="heading-export" title="Export" hint={H.export}>
              <IconExportImage />
            </SubsectionHeading>
            <span className="sr-only" id="desc-export">
              {H.export}
            </span>
            <div className="grid-settings-card settings-tile export-tile" aria-describedby="desc-export">
              {exportPreset === 'custom' ? (
                <div className="row row--export-custom">
                  <label className="export-label">
                    W
                    <input
                      type="number"
                      min={32}
                      max={8192}
                      value={customW}
                      onChange={(e) => setCustomW(Number(e.target.value) || 1)}
                    />
                  </label>
                  <label className="export-label">
                    H
                    <input
                      type="number"
                      min={32}
                      max={8192}
                      value={customH}
                      onChange={(e) => setCustomH(Number(e.target.value) || 1)}
                    />
                  </label>
                  <div className="export-unit" role="group" aria-label="Custom export units">
                    <button
                      type="button"
                      className={exportUnit === 'px' ? 'ios-segment-btn ios-segment-btn--active' : 'ios-segment-btn'}
                      onClick={() => setExportUnit('px')}
                    >
                      px
                    </button>
                    <button
                      type="button"
                      className={exportUnit === 'cm' ? 'ios-segment-btn ios-segment-btn--active' : 'ios-segment-btn'}
                      onClick={() => setExportUnit('cm')}
                    >
                      cm
                    </button>
                  </div>
                </div>
              ) : null}
              <div className="export-main-row">
                <label className="export-label export-label--inline">
                  <span className="export-inline-label">Preset</span>
                  <select
                    className="export-select"
                    value={exportPreset}
                    onChange={(e) => setExportPreset(e.target.value as ExportPresetId)}
                  >
                    <option value="a4">A4 portrait</option>
                    <option value="a3">A3 portrait</option>
                    <option value="a2">A2 portrait</option>
                    <option value="mobile">Mobile 390×844</option>
                    <option value="desktop">Desktop 1920×1080</option>
                    <option value="custom">Custom</option>
                  </select>
                </label>
                <button
                  type="button"
                  className="btn-primary export-run"
                  disabled={exportBusy}
                  onClick={() => onExportPng(exportPreset, customW, customH, exportUnit)}
                >
                  {exportBusy ? 'Exporting…' : 'Export PNG'}
                </button>
              </div>
              {exportHint ? <p className="export-hint settings-hint">{exportHint}</p> : null}
            </div>
          </section>

          <div className="settings-footer bmc-block">
            <BmcButton />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [grid, setGrid] = useState<GridState>(() => loadGridState());
  const [calibration, setCalibration] = useState(() => loadCalibration());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [interaction, setInteraction] = useState<InteractionState>(() => loadInteractionState());
  const [exportBusy, setExportBusy] = useState(false);
  const [exportHint, setExportHint] = useState('');
  const [gyroError, setGyroError] = useState<string | null>(null);
  const gridRef = useRef<GridViewHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    saveGridState(grid);
  }, [grid]);

  useEffect(() => {
    saveInteractionState(interaction);
  }, [interaction]);

  const onCalibrationChange = useCallback((f: number) => {
    setCalibration(f);
    saveCalibration(f);
  }, []);

  const resetView = useCallback(() => {
    gridRef.current?.resetView();
  }, []);

  const onSaveJson = useCallback(() => {
    const payload = buildSettingsExport(grid, calibration, interaction);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    downloadBlob(blob, 'typology-grid-settings.json');
  }, [grid, calibration, interaction]);

  const onPickLoadFile = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const onFileSelected = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      e.target.value = '';
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const text = String(r.result ?? '');
          const data = JSON.parse(text) as unknown;
          const applied = applySettingsFromJson(data);
          if (!applied) {
            window.alert('Could not read that JSON file.');
            return;
          }
          setGrid(applied.grid);
          setCalibration(applied.calibrationFactor);
          saveCalibration(applied.calibrationFactor);
          setInteraction(applied.interaction);
        } catch {
          window.alert('Invalid JSON.');
        }
      };
      r.readAsText(f);
    },
    [],
  );

  const onExportPng = useCallback(
    async (id: ExportPresetId, cW: number, cH: number, unit: 'px' | 'cm') => {
      setExportHint('');
      setExportBusy(true);
      const ppcm = logicalPixelsPerCm(calibration);
      let wPx = 1200;
      let hPx = 1600;
      let wCm = 21;
      let hCm = 29.7;
      if (id === 'mobile') {
        wPx = EXPORT_PRESETS.mobile.wPx;
        hPx = EXPORT_PRESETS.mobile.hPx;
        wCm = wPx / ppcm;
        hCm = hPx / ppcm;
      } else if (id === 'desktop') {
        wPx = EXPORT_PRESETS.desktop.wPx;
        hPx = EXPORT_PRESETS.desktop.hPx;
        wCm = wPx / ppcm;
        hCm = hPx / ppcm;
      } else if (id === 'a4') {
        wCm = EXPORT_PRESETS.a4.wCm;
        hCm = EXPORT_PRESETS.a4.hCm;
        wPx = Math.round(wCm * ppcm);
        hPx = Math.round(hCm * ppcm);
      } else if (id === 'a3') {
        wCm = EXPORT_PRESETS.a3.wCm;
        hCm = EXPORT_PRESETS.a3.hCm;
        wPx = Math.round(wCm * ppcm);
        hPx = Math.round(hCm * ppcm);
      } else if (id === 'a2') {
        wCm = EXPORT_PRESETS.a2.wCm;
        hCm = EXPORT_PRESETS.a2.hCm;
        wPx = Math.round(wCm * ppcm);
        hPx = Math.round(hCm * ppcm);
      } else {
        if (unit === 'px') {
          wPx = Math.max(32, Math.floor(cW));
          hPx = Math.max(32, Math.floor(cH));
          wCm = wPx / ppcm;
          hCm = hPx / ppcm;
        } else {
          wCm = Math.max(0.1, cW);
          hCm = Math.max(0.1, cH);
          wPx = Math.round(wCm * ppcm);
          hPx = Math.round(hCm * ppcm);
        }
      }
      try {
        const blob = await exportGridPng(grid, calibration, { wPx, hPx, widthCm: wCm, heightCm: hCm }, {
          slowWarningMs: 2000,
          onProgress: setExportHint,
        });
        const name = `typology-grid-${wPx}x${hPx}.png`;
        downloadBlob(blob, name);
      } catch (err) {
        window.alert(err instanceof Error ? err.message : 'Export failed');
      } finally {
        setExportBusy(false);
      }
    },
    [grid, calibration],
  );

  return (
    <div className="app">
      {gyroError ? <div className="app-toast" role="status">{gyroError}</div> : null}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="file-input-hidden"
        aria-hidden
        onChange={onFileSelected}
      />
      <GridView
        ref={gridRef}
        grid={grid}
        calibrationFactor={calibration}
        onOpenSettings={() => setSettingsOpen(true)}
        interaction={interaction}
        onGyroError={(m) => {
          setGyroError(m);
          setTimeout(() => setGyroError(null), 4000);
        }}
      />
      <SettingsPage
        open={settingsOpen}
        grid={grid}
        onChange={setGrid}
        calibration={calibration}
        onCalibrationChange={onCalibrationChange}
        onResetView={resetView}
        onClose={() => setSettingsOpen(false)}
        interaction={interaction}
        onInteractionChange={setInteraction}
        onSaveJson={onSaveJson}
        onPickLoadFile={onPickLoadFile}
        onExportPng={onExportPng}
        exportBusy={exportBusy}
        exportHint={exportHint}
        onOpenCustomize={() => setCustomizeOpen(true)}
      />
      <CustomizeThemeModal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        grid={grid}
        onApply={(o: ThemeCustomOverrides | null) => setGrid({ ...grid, themeCustom: o })}
      />
    </div>
  );
}
