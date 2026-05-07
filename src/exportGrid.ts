import { logicalPixelsPerCm } from './displayMetrics';
import { presetForState } from './storage';
import type { GridState } from './types';
import { type ViewTransform, renderFrame } from './renderFrame';

/** A4/A sizes in centimeters (portrait) */
const CM = {
  a4: { w: 21, h: 29.7 },
  a3: { w: 29.7, h: 42 },
  a2: { w: 42, h: 59.4 },
};

export const EXPORT_PRESETS = {
  mobile: { wPx: 390, hPx: 844, kind: 'px' as const, label: 'Mobile 390×844' },
  desktop: { wPx: 1920, hPx: 1080, kind: 'px' as const, label: 'Desktop 1920×1080' },
  a4: { wCm: CM.a4.w, hCm: CM.a4.h, kind: 'cm' as const, label: 'A4 (portrait)' },
  a3: { wCm: CM.a3.w, hCm: CM.a3.h, kind: 'cm' as const, label: 'A3 (portrait)' },
  a2: { wCm: CM.a2.w, hCm: CM.a2.h, kind: 'cm' as const, label: 'A2 (portrait)' },
} as const;

function viewToFitContentCm(
  canvasW: number,
  canvasH: number,
  widthCm: number,
  heightCm: number,
  pixelScale: number,
): ViewTransform {
  const worldW = widthCm * pixelScale;
  const worldH = heightCm * pixelScale;
  const sc = Math.min(canvasW / worldW, canvasH / worldH);
  const contentW = worldW * sc;
  const contentH = worldH * sc;
  const padX = (canvasW - contentW) / 2;
  const padY = (canvasH - contentH) / 2;
  const tx = padX / sc;
  const ty = (canvasH - padY) / sc;
  return { scale: sc, translation: { x: tx, y: ty }, rotation: 0 };
}

export function exportGridPng(
  grid: GridState,
  calibrationFactor: number,
  size: { wPx: number; hPx: number; widthCm: number; heightCm: number },
  options?: { slowWarningMs?: number; onProgress?: (msg: string) => void },
): Promise<Blob> {
  const { wPx, hPx, widthCm, heightCm } = size;
  const dpr = 1;
  return new Promise((resolve, reject) => {
    const t0 = performance.now();
    const slowMs = options?.slowWarningMs ?? 2000;
    const timer =
      slowMs > 0
        ? setTimeout(() => {
            options?.onProgress?.(
              'Still rendering the image. When it’s ready, it will download in the browser. Email delivery would require a server; this app has no network upload.',
            );
          }, slowMs)
        : 0;
    const preset = presetForState(grid);
    const pixelScale = logicalPixelsPerCm(calibrationFactor);
    const view = viewToFitContentCm(wPx, hPx, widthCm, heightCm, pixelScale);
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(wPx * dpr);
    canvas.height = Math.floor(hPx * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      if (timer) clearTimeout(timer);
      reject(new Error('Canvas 2D not available'));
      return;
    }
    try {
      renderFrame(
        ctx,
        wPx,
        hPx,
        dpr,
        grid,
        calibrationFactor,
        view,
        preset,
        { includeRulers: false },
      );
      canvas.toBlob(
        (b) => {
          if (timer) clearTimeout(timer);
          if (b) {
            if (options?.onProgress && performance.now() - t0 > slowMs) {
              options.onProgress('Done');
            }
            resolve(b);
          } else {
            reject(new Error('toBlob failed'));
          }
        },
        'image/png',
        1,
      );
    } catch (e) {
      if (timer) clearTimeout(timer);
      reject(e);
    }
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
