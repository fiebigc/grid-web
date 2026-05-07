export type GridMode = 'lines' | 'dots';
export type MeasurementUnit = 'metric' | 'imperial';
export type OriginPosition =
  | 'bottomLeft'
  | 'bottomRight'
  | 'topLeft'
  | 'topRight'
  | 'center';
export type RulerEdge = 'left' | 'bottom' | 'right' | 'top';

export interface ThemePreset {
  name: string;
  background: string;
  cmLineColor: string;
  mmLineColor: string;
  subMmLineColor: string;
  rulerBackground: string;
  rulerTextColor: string;
  rulerTickColor: string;
  cmLineWidth: number;
  mmLineWidth: number;
}

/** Merged on top of the active named preset. */
export type ThemeCustomOverrides = Partial<
  Pick<
    ThemePreset,
    'background' | 'cmLineColor' | 'mmLineColor' | 'subMmLineColor' | 'cmLineWidth' | 'mmLineWidth'
  >
>;

export interface GridState {
  presetName: string;
  gridMode: GridMode;
  unit: MeasurementUnit;
  originPosition: OriginPosition;
  rulerEdges: RulerEdge[];
  showHalfCmSubdivisions: boolean;
  showMmSubdivisions: boolean;
  showSubMmSubdivisions: boolean;
  /** Optional overrides; merged in `presetForState`. */
  themeCustom: ThemeCustomOverrides | null;
}

export interface InteractionState {
  lockPan: boolean;
  lockZoom: boolean;
  lockRotation: boolean;
  gyroRotation: boolean;
}

export const defaultGridState = (): GridState => ({
  presetName: 'Classic',
  gridMode: 'lines',
  unit: 'metric',
  originPosition: 'bottomLeft',
  rulerEdges: ['left', 'bottom'],
  showHalfCmSubdivisions: true,
  showMmSubdivisions: true,
  showSubMmSubdivisions: false,
  themeCustom: null,
});

export const defaultInteractionState = (): InteractionState => ({
  lockPan: false,
  lockZoom: false,
  lockRotation: false,
  gyroRotation: false,
});
