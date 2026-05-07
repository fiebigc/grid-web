import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { pickGuideColor } from './guideColor';
import { presetForState } from './storage';
import type { GridState, InteractionState } from './types';
import { APP_VERSION } from './version';
import { renderFrame, type ViewTransform } from './renderFrame';
import { clampScale, initTranslationForOrigin, screenToWorldRotated } from './transform';

export type { ViewTransform };

const EDGE_PX = 20;

type Edge = 'left' | 'right' | 'top' | 'bottom';

function edgeFromLocal(sx: number, sy: number, w: number, h: number): Edge | null {
  if (sx < EDGE_PX) return 'left';
  if (sx > w - EDGE_PX) return 'right';
  if (sy < EDGE_PX) return 'top';
  if (sy > h - EDGE_PX) return 'bottom';
  return null;
}

function GearIcon() {
  return (
    <svg
      className="grid-settings-gear"
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden
    >
      <path
        fill="currentColor"
        d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94L14.4 2.81c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.48.4l-.36 2.54c-.59.24-1.14.55-1.64.95l-2.39-.96c-.22-.08-.47 0-.59.22L2.7 7.9c-.12.21-.08.48.12.6l2.02 1.57c-.05.3-.08.6-.08.92s.02.64.08.92L2.7 13.2c-.12.2-.05.45.12.6l1.92 3.3c.12.22.38.3.6.2l2.4-.95c.5.38 1.03.7 1.59.94l.36 2.54c.05.24.24.4.48.4h3.84c.24 0 .44-.17.48-.4l.36-2.54c.57-.25 1.1-.57 1.6-.94l2.4.95c.22.1.48 0 .6-.2l1.92-3.3c.12-.2.08-.45-.1-.6l-2.01-1.77zM12 15.6A3.6 3.6 0 0 1 8.4 12 3.6 3.6 0 0 1 12 8.4a3.6 3.6 0 0 1 3.6 3.6 3.6 3.6 0 0 1-3.6 3.6z"
      />
    </svg>
  );
}

function snapW(v: number): number {
  return Math.round(v * 100) / 100;
}

export type GridViewHandle = {
  resetView: () => void;
};

type Props = {
  grid: GridState;
  calibrationFactor: number;
  onOpenSettings: () => void;
  interaction: InteractionState;
  onGyroError?: (msg: string) => void;
};

export const GridView = forwardRef<GridViewHandle, Props>(function GridView(
  { grid, calibrationFactor, onOpenSettings, interaction, onGyroError },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1, h: 1 });
  const [view, setView] = useState<ViewTransform>({
    translation: { x: 0, y: 0 },
    scale: 1,
    rotation: 0,
  });
  const [vGuides, setVGuides] = useState<number[]>([]);
  const [hGuides, setHGuides] = useState<number[]>([]);
  const [guidePreview, setGuidePreview] = useState<{
    type: 'v' | 'h';
    pos: number;
  } | null>(null);
  const guideDragRef = useRef<{
    edge: Edge;
    pointerId: number;
  } | null>(null);
  const viewRef = useRef(view);

  useLayoutEffect(() => {
    viewRef.current = view;
  }, [view]);

  const paint = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const { w, h } = size;
    if (w < 2 || h < 2) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = Math.floor(w * dpr);
    c.height = Math.floor(h * dpr);
    c.style.width = `${w}px`;
    c.style.height = `${h}px`;

    const preset = presetForState(grid);
    const gColor = pickGuideColor(preset);
    const guides =
      vGuides.length > 0 || hGuides.length > 0 || guidePreview
        ? {
            vertical: vGuides,
            horizontal: hGuides,
            preview: guidePreview,
            color: gColor,
          }
        : undefined;
    renderFrame(ctx, w, h, dpr, grid, calibrationFactor, view, preset, {
      includeRulers: true,
      guides,
    });
  }, [size, grid, calibrationFactor, view, vGuides, hGuides, guidePreview]);

  useEffect(() => {
    paint();
  }, [paint]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const apply = () => {
      const r = el.getBoundingClientRect();
      const w = Math.max(2, Math.floor(r.width));
      const h = Math.max(2, Math.floor(r.height));
      setSize({ w, h });
    };
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    apply();
    return () => ro.disconnect();
  }, []);

  // Keep the grid origin anchored to the viewport when size or origin setting changes.
  /* eslint-disable react-hooks/set-state-in-effect -- translation must realign to canvas pixels */
  useLayoutEffect(() => {
    setView((v) => ({
      ...v,
      translation: initTranslationForOrigin(size.w, size.h, grid.originPosition, v.scale),
    }));
  }, [grid.originPosition, size.w, size.h]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const resetView = useCallback(() => {
    setView({
      scale: 1,
      rotation: 0,
      translation: initTranslationForOrigin(size.w, size.h, grid.originPosition, 1),
    });
  }, [size.w, size.h, grid.originPosition]);

  useImperativeHandle(ref, () => ({ resetView }), [resetView]);

  const { lockPan, lockZoom, lockRotation, gyroRotation } = interaction;

  const zoomAt = useCallback(
    (factor: number, sx: number, sy: number) => {
      if (lockZoom) return;
      setView((v) => {
        const { translation: t, scale: sc } = v;
        const focalWorld = { x: sx / sc - t.x, y: sy / sc - t.y };
        const newSc = clampScale(sc * factor);
        if (newSc === sc) return v;
        const after = { x: sx / newSc - t.x, y: sy / newSc - t.y };
        return {
          ...v,
          scale: newSc,
          translation: {
            x: t.x + (after.x - focalWorld.x),
            y: t.y + (after.y - focalWorld.y),
          },
        };
      });
    },
    [lockZoom],
  );

  const pan = useCallback(
    (dx: number, dy: number) => {
      if (lockPan) return;
      setView((v) => {
        const sc = v.scale;
        return {
          ...v,
          translation: {
            x: v.translation.x + dx / sc,
            y: v.translation.y + dy / sc,
          },
        };
      });
    },
    [lockPan],
  );

  const rotateBy = useCallback(
    (d: number) => {
      if (lockRotation || gyroRotation) return;
      setView((v) => ({ ...v, rotation: v.rotation + d }));
    },
    [lockRotation, gyroRotation],
  );

  useEffect(() => {
    if (!gyroRotation || lockRotation) return;

    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.alpha == null) return;
      const rad = ((e.alpha as number) * Math.PI) / 180;
      setView((v) => ({ ...v, rotation: -rad }));
    };

    const supported = 'ondeviceorientation' in window;
    if (!supported) {
      onGyroError?.('Device orientation is not supported in this browser.');
      return;
    }

    window.addEventListener('deviceorientation', onOrient);
    return () => window.removeEventListener('deviceorientation', onOrient);
  }, [gyroRotation, lockRotation, onGyroError]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const getLocal = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { sx: e.clientX - rect.left, sy: e.clientY - rect.top };
    };

    const onWheel = (e: WheelEvent) => {
      if (lockZoom) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.08 : 1 / 1.08;
      zoomAt(factor, x, y);
    };

    const pointers = new Map<number, { x: number; y: number }>();
    let pinchDist = 0;
    let pinchAngle = 0;

    const onDown = (e: PointerEvent) => {
      const gActive = guideDragRef.current;
      if (gActive) {
        if (e.pointerId !== gActive.pointerId) {
          guideDragRef.current = null;
          setGuidePreview(null);
          try {
            canvas.releasePointerCapture(gActive.pointerId);
          } catch {
            /* ignore */
          }
        } else {
          return;
        }
      }

      const { w, h } = size;
      const { sx, sy } = getLocal(e);
      if (pointers.size === 0) {
        const edge = edgeFromLocal(sx, sy, w, h);
        if (edge) {
          guideDragRef.current = { edge, pointerId: e.pointerId };
          canvas.setPointerCapture(e.pointerId);
          e.preventDefault();
          const { scale: sc, translation: t, rotation: rot } = viewRef.current;
          const world = screenToWorldRotated(sx, sy, w, h, rot, t, sc);
          if (edge === 'left' || edge === 'right') {
            setGuidePreview({ type: 'v', pos: snapW(world.x) });
          } else {
            setGuidePreview({ type: 'h', pos: snapW(world.y) });
          }
          return;
        }
      }

      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      canvas.setPointerCapture(e.pointerId);
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        pinchDist = Math.hypot(dx, dy) || 1;
        pinchAngle = Math.atan2(dy, dx);
      }
    };

    const onMove = (e: PointerEvent) => {
      const g = guideDragRef.current;
      if (g && e.pointerId === g.pointerId) {
        const { w, h } = size;
        const { sx, sy } = getLocal(e);
        const { scale: sc, translation: t, rotation: rot } = viewRef.current;
        const world = screenToWorldRotated(sx, sy, w, h, rot, t, sc);
        if (g.edge === 'left' || g.edge === 'right') {
          setGuidePreview({ type: 'v', pos: snapW(world.x) });
        } else {
          setGuidePreview({ type: 'h', pos: snapW(world.y) });
        }
        return;
      }

      if (!pointers.has(e.pointerId)) return;
      const prev = pointers.get(e.pointerId)!;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 1) {
        pan(e.clientX - prev.x, e.clientY - prev.y);
        return;
      }

      if (pointers.size === 2) {
        const pts = [...pointers.values()];
        const dx = pts[1].x - pts[0].x;
        const dy = pts[1].y - pts[0].y;
        const dist = Math.hypot(dx, dy) || 1;
        const ang = Math.atan2(dy, dx);
        const rect = canvas.getBoundingClientRect();
        const mx = (pts[0].x + pts[1].x) / 2 - rect.left;
        const my = (pts[0].y + pts[1].y) / 2 - rect.top;
        const z = dist / pinchDist;
        if (!lockZoom && Math.abs(z - 1) > 0.008) {
          zoomAt(z, mx, my);
          pinchDist = dist;
        }
        const da = ang - pinchAngle;
        if (!lockRotation && !gyroRotation && Math.abs(da) > 0.002) {
          rotateBy(da);
          pinchAngle = ang;
        }
      }
    };

    const onUp = (e: PointerEvent) => {
      const g = guideDragRef.current;
      if (g && e.pointerId === g.pointerId) {
        const { w, h } = size;
        const { sx, sy } = getLocal(e);
        const { scale: sc, translation: t, rotation: rot } = viewRef.current;
        const world = screenToWorldRotated(sx, sy, w, h, rot, t, sc);
        if (g.edge === 'left' || g.edge === 'right') {
          setVGuides((v) => [...v, snapW(world.x)]);
        } else {
          setHGuides((h2) => [...h2, snapW(world.y)]);
        }
        guideDragRef.current = null;
        setGuidePreview(null);
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
        return;
      }

      pointers.delete(e.pointerId);
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    };

    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    return () => {
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
    };
  }, [zoomAt, pan, rotateBy, lockZoom, lockRotation, gyroRotation, size]);

  return (
    <div ref={wrapRef} className="grid-wrap">
      <canvas ref={canvasRef} className="grid-canvas" />
      <div className="app-version-badge" title={`Precision grid ${APP_VERSION}`}>
        v{APP_VERSION}
      </div>
      <div className="grid-toolbar">
        <button
          type="button"
          className="grid-settings-btn"
          onClick={onOpenSettings}
          aria-label="Settings"
        >
          <GearIcon />
        </button>
      </div>
    </div>
  );
});
