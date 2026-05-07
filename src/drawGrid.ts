import { CM_PER_INCH, DOT_RADIUS, LINE_WIDTH } from './constants';
import type { ThemePreset } from './types';
import type { GridState } from './types';

function lodOpacity(screenPx: number, minT: number, maxT: number): number {
  if (screenPx >= maxT) return 1;
  if (screenPx <= minT) return 0;
  return (screenPx - minT) / (maxT - minT);
}

function drawGridLines(
  ctx: CanvasRenderingContext2D,
  world: { left: number; top: number; right: number; bottom: number },
  spacing: number,
  color: string,
  lineWidth: number,
  scale: number,
  skipEvery = 0,
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth / scale;
  ctx.beginPath();
  const xStart = Math.floor(world.left / spacing);
  const xEnd = Math.ceil(world.right / spacing);
  for (let i = xStart; i <= xEnd; i++) {
    if (skipEvery > 0 && i % skipEvery === 0) continue;
    const x = i * spacing;
    ctx.moveTo(x, world.top);
    ctx.lineTo(x, world.bottom);
  }
  const yStart = Math.floor(world.top / spacing);
  const yEnd = Math.ceil(world.bottom / spacing);
  for (let i = yStart; i <= yEnd; i++) {
    if (skipEvery > 0 && i % skipEvery === 0) continue;
    const y = i * spacing;
    ctx.moveTo(world.left, y);
    ctx.lineTo(world.right, y);
  }
  ctx.stroke();
}

export function paintMetricLines(
  ctx: CanvasRenderingContext2D,
  world: { left: number; top: number; right: number; bottom: number },
  pxPerCm: number,
  scale: number,
  settings: GridState,
  preset: ThemePreset,
) {
  const pxPerMm = pxPerCm / 10;
  const pxHalfCm = pxPerCm / 2;
  const screenPxPerMm = pxPerMm * scale;
  const screenPxHalfCm = pxHalfCm * scale;
  const screenPxSubMm = screenPxPerMm / 10;

  if (settings.showSubMmSubdivisions && screenPxSubMm >= 2) {
    const o = lodOpacity(screenPxSubMm, 2, 5);
    drawGridLines(
      ctx,
      world,
      pxPerMm / 10,
      withAlpha(preset.subMmLineColor, o),
      LINE_WIDTH.subMm,
      scale,
      10,
    );
  }
  if (settings.showMmSubdivisions && screenPxPerMm >= 2) {
    const o = lodOpacity(screenPxPerMm, 2, 6);
    drawGridLines(
      ctx,
      world,
      pxPerMm,
      withAlpha(preset.mmLineColor, o),
      preset.mmLineWidth,
      scale,
      5,
    );
  }
  if (settings.showHalfCmSubdivisions && screenPxHalfCm >= 3) {
    const o = lodOpacity(screenPxHalfCm, 3, 8);
    drawGridLines(
      ctx,
      world,
      pxHalfCm,
      withAlpha(preset.mmLineColor, o),
      LINE_WIDTH.halfCm,
      scale,
      2,
    );
  }
  drawGridLines(ctx, world, pxPerCm, preset.cmLineColor, preset.cmLineWidth, scale, 0);
}

function withAlpha(hex: string, a: number): string {
  if (a >= 1) return hex;
  const m = hex.replace('#', '');
  const r = parseInt(m.slice(0, 2), 16);
  const g = parseInt(m.slice(2, 4), 16);
  const b = parseInt(m.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

export function paintImperialLines(
  ctx: CanvasRenderingContext2D,
  world: { left: number; top: number; right: number; bottom: number },
  pxPerCm: number,
  scale: number,
  settings: GridState,
  preset: ThemePreset,
) {
  const pxPerInch = pxPerCm * CM_PER_INCH;
  const px16 = pxPerInch / 16;
  const px8 = pxPerInch / 8;
  const pxQ = pxPerInch / 4;
  const pxH = pxPerInch / 2;

  if (settings.showSubMmSubdivisions && px16 * scale >= 2) {
    const o = lodOpacity(px16 * scale, 2, 5);
    drawGridLines(
      ctx,
      world,
      px16,
      withAlpha(preset.subMmLineColor, o),
      LINE_WIDTH.subMm,
      scale,
      2,
    );
  }
  if (settings.showMmSubdivisions && px8 * scale >= 2) {
    const o = lodOpacity(px8 * scale, 2, 6);
    drawGridLines(
      ctx,
      world,
      px8,
      withAlpha(preset.mmLineColor, o),
      preset.mmLineWidth,
      scale,
      2,
    );
  }
  if (pxQ * scale >= 3) {
    const o = lodOpacity(pxQ * scale, 3, 8);
    drawGridLines(
      ctx,
      world,
      pxQ,
      withAlpha(preset.mmLineColor, o),
      LINE_WIDTH.halfCm,
      scale,
      2,
    );
  }
  if (pxH * scale >= 3) {
    const o = lodOpacity(pxH * scale, 3, 8) * 0.8 + 0.2;
    drawGridLines(
      ctx,
      world,
      pxH,
      withAlpha(preset.mmLineColor, o),
      LINE_WIDTH.halfCm + 0.15,
      scale,
      2,
    );
  }
  drawGridLines(ctx, world, pxPerInch, preset.cmLineColor, preset.cmLineWidth, scale, 0);
}

export function paintDotGrid(
  ctx: CanvasRenderingContext2D,
  world: { left: number; top: number; right: number; bottom: number },
  pxPerCm: number,
  scale: number,
  settings: GridState,
  preset: ThemePreset,
) {
  const pxPerMm = pxPerCm / 10;
  const screenPxPerMm = pxPerMm * scale;

  if (settings.showMmSubdivisions && screenPxPerMm >= 3) {
    const o = lodOpacity(screenPxPerMm, 3, 8);
    ctx.fillStyle = withAlpha(preset.mmLineColor, o);
    const r = DOT_RADIUS.mm / scale;
    const x0 = Math.floor(world.left / pxPerMm);
    const x1 = Math.ceil(world.right / pxPerMm);
    const y0 = Math.floor(world.top / pxPerMm);
    const y1 = Math.ceil(world.bottom / pxPerMm);
    for (let row = y0; row <= y1; row++) {
      for (let col = x0; col <= x1; col++) {
        if (row % 10 === 0 && col % 10 === 0) continue;
        ctx.beginPath();
        ctx.arc(col * pxPerMm, row * pxPerMm, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.fillStyle = preset.cmLineColor;
  const rCm = DOT_RADIUS.cm / scale;
  const cx0 = Math.floor(world.left / pxPerCm);
  const cx1 = Math.ceil(world.right / pxPerCm);
  const cy0 = Math.floor(world.top / pxPerCm);
  const cy1 = Math.ceil(world.bottom / pxPerCm);
  for (let row = cy0; row <= cy1; row++) {
    for (let col = cx0; col <= cx1; col++) {
      ctx.beginPath();
      ctx.arc(col * pxPerCm, row * pxPerCm, rCm, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
