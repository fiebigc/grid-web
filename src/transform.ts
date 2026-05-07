import { MAX_SCALE, MIN_SCALE } from './constants';
import type { OriginPosition } from './types';

export interface Vec2 {
  x: number;
  y: number;
}

export function originScreenOffset(width: number, height: number, origin: OriginPosition): Vec2 {
  switch (origin) {
    case 'bottomLeft':
      return { x: 0, y: height };
    case 'bottomRight':
      return { x: width, y: height };
    case 'topLeft':
      return { x: 0, y: 0 };
    case 'topRight':
      return { x: width, y: 0 };
    case 'center':
      return { x: width / 2, y: height / 2 };
  }
}

export function screenToWorld(sx: number, sy: number, translation: Vec2, scale: number): Vec2 {
  return {
    x: sx / scale - translation.x,
    y: sy / scale - translation.y,
  };
}

export function visibleWorldRect(
  sw: number,
  sh: number,
  translation: Vec2,
  scale: number,
  rotation: number,
): { left: number; top: number; right: number; bottom: number } {
  const tl = screenToWorld(0, 0, translation, scale);
  const br = screenToWorld(sw, sh, translation, scale);
  let left = Math.min(tl.x, br.x);
  let right = Math.max(tl.x, br.x);
  let top = Math.min(tl.y, br.y);
  let bottom = Math.max(tl.y, br.y);
  if (rotation !== 0) {
    const diag = Math.hypot(sw, sh);
    const exp = diag / (2 * scale);
    left -= exp;
    right += exp;
    top -= exp;
    bottom += exp;
  }
  return { left, top, right, bottom };
}

/** Match Flutter grid + ruler projection (rotation about screen center). */
export function worldToScreen(
  wx: number,
  wy: number,
  width: number,
  height: number,
  rotation: number,
  translation: Vec2,
  scale: number,
): Vec2 {
  const cx = width / 2;
  const cy = height / 2;
  const x = wx * scale + translation.x * scale;
  const y = wy * scale + translation.y * scale;
  const dx = x - cx;
  const dy = y - cy;
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  return {
    x: dx * cos - dy * sin + cx,
    y: dx * sin + dy * cos + cy,
  };
}

export function clampScale(s: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));
}

export function initTranslationForOrigin(
  width: number,
  height: number,
  origin: OriginPosition,
  scale: number,
): Vec2 {
  const o = originScreenOffset(width, height, origin);
  return { x: o.x / scale, y: o.y / scale };
}

/** Inverse of `worldToScreen` (same `width`/`height` are canvas size in layout px). */
export function screenToWorldRotated(
  sx: number,
  sy: number,
  width: number,
  height: number,
  rotation: number,
  translation: Vec2,
  scale: number,
): Vec2 {
  const cx = width / 2;
  const cy = height / 2;
  const cos = Math.cos(-rotation);
  const sin = Math.sin(-rotation);
  const u1 = sx - cx;
  const u2 = sy - cy;
  const x = u1 * cos - u2 * sin + cx;
  const y = u1 * sin + u2 * cos + cy;
  return { x: x / scale - translation.x, y: y / scale - translation.y };
}
