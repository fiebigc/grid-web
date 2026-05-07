import { logicalPixelsPerCm } from './displayMetrics';
import { paintDotGrid, paintImperialLines, paintMetricLines } from './drawGrid';
import { paintRulers } from './drawRulers';
import type { GridState } from './types';
import { visibleWorldRect, worldToScreen, type Vec2 } from './transform';
import type { ThemePreset } from './types';

export type ViewTransform = {
  translation: Vec2;
  scale: number;
  rotation: number;
};

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dpr: number,
  grid: GridState,
  calibrationFactor: number,
  view: ViewTransform,
  preset: ThemePreset,
  options?: {
    includeRulers?: boolean;
    guides?: {
      vertical: number[];
      horizontal: number[];
      preview: { type: 'v' | 'h'; pos: number } | null;
      color: string;
    };
  },
): void {
  if (w < 2 || h < 2) return;
  const includeRulers = options?.includeRulers !== false;
  const guides = options?.guides;
  const pxPerCm = logicalPixelsPerCm(calibrationFactor);
  const { translation: t, scale: sc, rotation: rot } = view;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = preset.background;
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2;
  const cy = h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.translate(-cx, -cy);
  ctx.translate(t.x * sc, t.y * sc);
  ctx.scale(sc, sc);

  const world = visibleWorldRect(w, h, t, sc, rot);
  if (grid.unit === 'imperial') {
    paintImperialLines(ctx, world, pxPerCm, sc, grid, preset);
  } else if (grid.gridMode === 'dots') {
    paintDotGrid(ctx, world, pxPerCm, sc, grid, preset);
  } else {
    paintMetricLines(ctx, world, pxPerCm, sc, grid, preset);
  }
  ctx.restore();

  if (guides) {
    const g = guides;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const lw = 1.5;
    const stroke = (alpha = 1) => {
      const c = g.color;
      if (c.startsWith('#') && c.length === 7) {
        const r = parseInt(c.slice(1, 3), 16);
        const gr = parseInt(c.slice(3, 5), 16);
        const b = parseInt(c.slice(5, 7), 16);
        ctx.strokeStyle = `rgba(${r},${gr},${b},${alpha})`;
        return;
      }
      ctx.strokeStyle = c;
    };
    const drawSeg = (ax: number, ay: number, bx: number, by: number) => {
      ctx.beginPath();
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      stroke(1);
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    };
    for (const wx of g.vertical) {
      const a = worldToScreen(wx, world.top, w, h, rot, t, sc);
      const b = worldToScreen(wx, world.bottom, w, h, rot, t, sc);
      drawSeg(a.x, a.y, b.x, b.y);
    }
    for (const wy of g.horizontal) {
      const a = worldToScreen(world.left, wy, w, h, rot, t, sc);
      const b = worldToScreen(world.right, wy, w, h, rot, t, sc);
      drawSeg(a.x, a.y, b.x, b.y);
    }
    if (g.preview) {
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.setLineDash([6, 5]);
      stroke(1);
      if (g.preview.type === 'v') {
        const wx = g.preview.pos;
        const a = worldToScreen(wx, world.top, w, h, rot, t, sc);
        const b = worldToScreen(wx, world.bottom, w, h, rot, t, sc);
        drawSeg(a.x, a.y, b.x, b.y);
      } else {
        const wy = g.preview.pos;
        const a = worldToScreen(world.left, wy, w, h, rot, t, sc);
        const b = worldToScreen(world.right, wy, w, h, rot, t, sc);
        drawSeg(a.x, a.y, b.x, b.y);
      }
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  if (includeRulers) {
    paintRulers(ctx, w, h, pxPerCm, sc, rot, t, grid, preset);
  }
}
