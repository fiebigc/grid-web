import {
  defaultGridState,
  defaultInteractionState,
  type GridState,
  type InteractionState,
  type ThemeCustomOverrides,
  type ThemePreset,
} from './types';
import { getPresetByName } from './constants';

const KEY_SETTINGS = 'grid_viewer_settings_v1';
const KEY_CALIBRATION = 'grid_viewer_calibration_v1';
const KEY_INTERACTION = 'grid_viewer_interaction_v1';

export const SETTINGS_EXPORT_VERSION = 1 as const;

export interface PersistedPayload {
  grid: GridState;
  calibrationFactor: number;
  interaction: InteractionState;
  version: typeof SETTINGS_EXPORT_VERSION;
}

export function loadCalibration(): number {
  try {
    const raw = localStorage.getItem(KEY_CALIBRATION);
    if (raw == null) return 1;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : 1;
  } catch {
    return 1;
  }
}

export function saveCalibration(factor: number): void {
  localStorage.setItem(KEY_CALIBRATION, String(factor));
}

export function loadGridState(): GridState {
  try {
    const raw = localStorage.getItem(KEY_SETTINGS);
    if (!raw) return defaultGridState();
    const o = JSON.parse(raw) as Partial<GridState>;
    const base = defaultGridState();
    return {
      presetName: typeof o.presetName === 'string' ? o.presetName : base.presetName,
      gridMode: o.gridMode === 'dots' || o.gridMode === 'lines' ? o.gridMode : base.gridMode,
      unit: o.unit === 'imperial' || o.unit === 'metric' ? o.unit : base.unit,
      originPosition:
        o.originPosition &&
        ['bottomLeft', 'bottomRight', 'topLeft', 'topRight', 'center'].includes(o.originPosition)
          ? o.originPosition
          : base.originPosition,
      rulerEdges: Array.isArray(o.rulerEdges)
        ? (o.rulerEdges.filter((e) =>
            ['left', 'bottom', 'right', 'top'].includes(e as string),
          ) as GridState['rulerEdges'])
        : base.rulerEdges,
      showHalfCmSubdivisions:
        typeof o.showHalfCmSubdivisions === 'boolean'
          ? o.showHalfCmSubdivisions
          : base.showHalfCmSubdivisions,
      showMmSubdivisions:
        typeof o.showMmSubdivisions === 'boolean' ? o.showMmSubdivisions : base.showMmSubdivisions,
      showSubMmSubdivisions:
        typeof o.showSubMmSubdivisions === 'boolean'
          ? o.showSubMmSubdivisions
          : base.showSubMmSubdivisions,
      themeCustom: parseThemeCustom(o.themeCustom),
    };
  } catch {
    return defaultGridState();
  }
}

function parseThemeCustom(o: unknown): ThemeCustomOverrides | null {
  if (o == null || typeof o !== 'object') return null;
  const t = o as Record<string, unknown>;
  const out: ThemeCustomOverrides = {};
  if (typeof t.background === 'string') out.background = t.background;
  if (typeof t.cmLineColor === 'string') out.cmLineColor = t.cmLineColor;
  if (typeof t.mmLineColor === 'string') out.mmLineColor = t.mmLineColor;
  if (typeof t.subMmLineColor === 'string') out.subMmLineColor = t.subMmLineColor;
  if (typeof t.cmLineWidth === 'number' && Number.isFinite(t.cmLineWidth)) {
    out.cmLineWidth = t.cmLineWidth;
  }
  if (typeof t.mmLineWidth === 'number' && Number.isFinite(t.mmLineWidth)) {
    out.mmLineWidth = t.mmLineWidth;
  }
  return Object.keys(out).length > 0 ? out : null;
}

export function saveGridState(grid: GridState): void {
  localStorage.setItem(KEY_SETTINGS, JSON.stringify(grid));
}

export function presetForState(grid: GridState): ThemePreset {
  const base = getPresetByName(grid.presetName);
  const t = grid.themeCustom;
  if (!t) return base;
  return { ...base, ...t, name: base.name };
}

export function loadInteractionState(): InteractionState {
  try {
    const raw = localStorage.getItem(KEY_INTERACTION);
    if (!raw) return defaultInteractionState();
    const o = JSON.parse(raw) as Partial<InteractionState>;
    const b = defaultInteractionState();
    return {
      lockPan: typeof o.lockPan === 'boolean' ? o.lockPan : b.lockPan,
      lockZoom: typeof o.lockZoom === 'boolean' ? o.lockZoom : b.lockZoom,
      lockRotation: typeof o.lockRotation === 'boolean' ? o.lockRotation : b.lockRotation,
      gyroRotation: typeof o.gyroRotation === 'boolean' ? o.gyroRotation : b.gyroRotation,
    };
  } catch {
    return defaultInteractionState();
  }
}

export function saveInteractionState(i: InteractionState): void {
  localStorage.setItem(KEY_INTERACTION, JSON.stringify(i));
}

export function buildSettingsExport(
  grid: GridState,
  calibrationFactor: number,
  interaction: InteractionState,
): PersistedPayload {
  return { version: SETTINGS_EXPORT_VERSION, grid, calibrationFactor, interaction };
}

export function applySettingsFromJson(
  data: unknown,
): { grid: GridState; calibrationFactor: number; interaction: InteractionState } | null {
  if (data == null || typeof data !== 'object') return null;
  const o = data as Record<string, unknown>;
  const g = o.grid;
  if (g == null || typeof g !== 'object') return null;
  const base = defaultGridState();
  const go = g as Record<string, unknown>;
  const grid: GridState = {
    presetName: typeof go.presetName === 'string' ? go.presetName : base.presetName,
    gridMode: go.gridMode === 'dots' || go.gridMode === 'lines' ? go.gridMode : base.gridMode,
    unit: go.unit === 'imperial' || go.unit === 'metric' ? go.unit : base.unit,
    originPosition:
      go.originPosition &&
      ['bottomLeft', 'bottomRight', 'topLeft', 'topRight', 'center'].includes(
        go.originPosition as string,
      )
        ? (go.originPosition as GridState['originPosition'])
        : base.originPosition,
    rulerEdges: Array.isArray(go.rulerEdges)
      ? (go.rulerEdges.filter((e) =>
          ['left', 'bottom', 'right', 'top'].includes(e as string),
        ) as GridState['rulerEdges'])
      : base.rulerEdges,
    showHalfCmSubdivisions:
      typeof go.showHalfCmSubdivisions === 'boolean'
        ? go.showHalfCmSubdivisions
        : base.showHalfCmSubdivisions,
    showMmSubdivisions:
      typeof go.showMmSubdivisions === 'boolean' ? go.showMmSubdivisions : base.showMmSubdivisions,
    showSubMmSubdivisions:
      typeof go.showSubMmSubdivisions === 'boolean'
        ? go.showSubMmSubdivisions
        : base.showSubMmSubdivisions,
    themeCustom: parseThemeCustom(go.themeCustom),
  };
  const cal =
    typeof o.calibrationFactor === 'number' && o.calibrationFactor > 0
      ? o.calibrationFactor
      : 1;
  const io = o.interaction;
  const b = defaultInteractionState();
  const interaction: InteractionState =
    io != null && typeof io === 'object'
      ? {
          lockPan:
            typeof (io as Record<string, unknown>).lockPan === 'boolean'
              ? (io as { lockPan: boolean }).lockPan
              : b.lockPan,
          lockZoom:
            typeof (io as Record<string, unknown>).lockZoom === 'boolean'
              ? (io as { lockZoom: boolean }).lockZoom
              : b.lockZoom,
          lockRotation:
            typeof (io as Record<string, unknown>).lockRotation === 'boolean'
              ? (io as { lockRotation: boolean }).lockRotation
              : b.lockRotation,
          gyroRotation:
            typeof (io as Record<string, unknown>).gyroRotation === 'boolean'
              ? (io as { gyroRotation: boolean }).gyroRotation
              : b.gyroRotation,
        }
      : b;
  return { grid, calibrationFactor: cal, interaction };
}
