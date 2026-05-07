import { CM_PER_INCH, MIN_LABEL_SPACING } from './constants';
import type { ThemePreset } from './types';
import type { GridState, RulerEdge } from './types';
import type { Vec2 } from './transform';
import { worldToScreen } from './transform';

function adaptiveLabelInterval(screenPxPerUnit: number): number {
  if (screenPxPerUnit >= MIN_LABEL_SPACING) return 1;
  if (screenPxPerUnit * 2 >= MIN_LABEL_SPACING) return 2;
  if (screenPxPerUnit * 5 >= MIN_LABEL_SPACING) return 5;
  if (screenPxPerUnit * 10 >= MIN_LABEL_SPACING) return 10;
  if (screenPxPerUnit * 20 >= MIN_LABEL_SPACING) return 20;
  if (screenPxPerUnit * 50 >= MIN_LABEL_SPACING) return 50;
  return 100;
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  preset: ThemePreset,
  anchor: 'top' | 'bottom' | 'left' | 'right',
) {
  ctx.font = '600 9px system-ui, -apple-system, sans-serif';
  const padX = 4;
  const padY = 2;
  const m = ctx.measureText(text);
  const w = m.width + padX * 2;
  const h = 11 + padY * 2;
  let ox = x;
  let oy = y;
  if (anchor === 'top') {
    ox -= w / 2;
  } else if (anchor === 'bottom') {
    ox -= w / 2;
    oy -= h;
  } else if (anchor === 'left') {
    oy -= h / 2;
  } else {
    ox -= w;
    oy -= h / 2;
  }
  ctx.fillStyle = preset.rulerBackground + 'BF';
  const r = 6;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(ox, oy, w, h, r);
  } else {
    ctx.rect(ox, oy, w, h);
  }
  ctx.fill();
  ctx.fillStyle = preset.rulerTextColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, ox + w / 2, oy + h / 2);
}

export function paintRulers(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pxPerCm: number,
  scale: number,
  rotation: number,
  translation: Vec2,
  grid: GridState,
  preset: ThemePreset,
) {
  const has = (e: RulerEdge) => grid.rulerEdges.includes(e);

  if (grid.unit === 'imperial') {
    const pxPerInch = pxPerCm * CM_PER_INCH;
    const iv = adaptiveLabelInterval(pxPerInch * scale);
    const worldTop = -translation.y;
    const worldBottom = worldTop + height / scale;
    const worldLeft = -translation.x;
    const worldRight = worldLeft + width / scale;

    if (has('bottom')) {
      const inchStart = Math.floor(worldLeft / pxPerInch);
      const inchEnd = Math.ceil(worldRight / pxPerInch);
      const y = height - 18;
      for (let i = inchStart; i <= inchEnd; i++) {
        if (i % iv !== 0) continue;
        const p = worldToScreen(i * pxPerInch, 0, width, height, rotation, translation, scale);
        if (p.x < -20 || p.x > width + 20) continue;
        drawPill(ctx, `${i}in`, p.x, y, preset, 'top');
      }
    }
    if (has('top')) {
      const inchStart = Math.floor(worldLeft / pxPerInch);
      const inchEnd = Math.ceil(worldRight / pxPerInch);
      const y = 18;
      for (let i = inchStart; i <= inchEnd; i++) {
        if (i % iv !== 0) continue;
        const p = worldToScreen(i * pxPerInch, 0, width, height, rotation, translation, scale);
        if (p.x < -20 || p.x > width + 20) continue;
        drawPill(ctx, `${i}in`, p.x, y, preset, 'bottom');
      }
    }
    if (has('left')) {
      const inchStart = Math.floor(worldTop / pxPerInch);
      const inchEnd = Math.ceil(worldBottom / pxPerInch);
      const x = 4;
      for (let i = inchStart; i <= inchEnd; i++) {
        if (i % iv !== 0) continue;
        const p = worldToScreen(0, i * pxPerInch, width, height, rotation, translation, scale);
        if (p.y < -20 || p.y > height + 20) continue;
        drawPill(ctx, `${-i}in`, x, p.y, preset, 'left');
      }
    }
    if (has('right')) {
      const inchStart = Math.floor(worldTop / pxPerInch);
      const inchEnd = Math.ceil(worldBottom / pxPerInch);
      const x = width - 4;
      for (let i = inchStart; i <= inchEnd; i++) {
        if (i % iv !== 0) continue;
        const p = worldToScreen(0, i * pxPerInch, width, height, rotation, translation, scale);
        if (p.y < -20 || p.y > height + 20) continue;
        drawPill(ctx, `${-i}in`, x, p.y, preset, 'right');
      }
    }
    return;
  }

  const labelInterval = adaptiveLabelInterval(pxPerCm * scale);
  const worldTop = -translation.y;
  const worldBottom = worldTop + height / scale;
  const worldLeft = -translation.x;
  const worldRight = worldLeft + width / scale;

  if (has('bottom')) {
    const cmStart = Math.floor(worldLeft / pxPerCm);
    const cmEnd = Math.ceil(worldRight / pxPerCm);
    const y = height - 18;
    for (let i = cmStart; i <= cmEnd; i++) {
      if (i % labelInterval !== 0) continue;
      const p = worldToScreen(i * pxPerCm, 0, width, height, rotation, translation, scale);
      if (p.x < -20 || p.x > width + 20) continue;
      drawPill(ctx, String(i), p.x, y, preset, 'top');
    }
  }
  if (has('top')) {
    const cmStart = Math.floor(worldLeft / pxPerCm);
    const cmEnd = Math.ceil(worldRight / pxPerCm);
    const y = 18;
    for (let i = cmStart; i <= cmEnd; i++) {
      if (i % labelInterval !== 0) continue;
      const p = worldToScreen(i * pxPerCm, 0, width, height, rotation, translation, scale);
      if (p.x < -20 || p.x > width + 20) continue;
      drawPill(ctx, String(i), p.x, y, preset, 'bottom');
    }
  }
  if (has('left')) {
    const cmStart = Math.floor(worldTop / pxPerCm);
    const cmEnd = Math.ceil(worldBottom / pxPerCm);
    const x = 4;
    for (let i = cmStart; i <= cmEnd; i++) {
      if (i % labelInterval !== 0) continue;
      const p = worldToScreen(0, i * pxPerCm, width, height, rotation, translation, scale);
      if (p.y < -20 || p.y > height + 20) continue;
      drawPill(ctx, String(-i), x, p.y, preset, 'left');
    }
  }
  if (has('right')) {
    const cmStart = Math.floor(worldTop / pxPerCm);
    const cmEnd = Math.ceil(worldBottom / pxPerCm);
    const x = width - 4;
    for (let i = cmStart; i <= cmEnd; i++) {
      if (i % labelInterval !== 0) continue;
      const p = worldToScreen(0, i * pxPerCm, width, height, rotation, translation, scale);
      if (p.y < -20 || p.y > height + 20) continue;
      drawPill(ctx, String(-i), x, p.y, preset, 'right');
    }
  }
}
