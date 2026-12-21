import { useCallback, useEffect, useRef, useState } from 'react';
import type { CameraState, IslandManifest } from '../types/ecosystem';
import { clamp } from '../lib/geometry';

export interface WorldBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

export function computeWorldBounds(islands: IslandManifest[]): WorldBounds {
  if (islands.length === 0) {
    return { minX: 0, minY: 0, maxX: 1600, maxY: 900, width: 1600, height: 900 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const isl of islands) {
    minX = Math.min(minX, isl.worldPos.x);
    minY = Math.min(minY, isl.worldPos.y);
    maxX = Math.max(maxX, isl.worldPos.x + isl.size.w);
    maxY = Math.max(maxY, isl.worldPos.y + isl.size.h);
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

interface UseCameraOptions {
  bounds: WorldBounds;
  viewportRef: React.RefObject<HTMLDivElement | null>;
  disabled?: boolean;
}

export function useCamera({
  bounds,
  viewportRef,
  disabled = false,
}: UseCameraOptions) {
  const [camera, setCamera] = useState<CameraState>({ x: 0, y: 0, zoom: 1 });
  const cameraRef = useRef<CameraState>(camera);
  cameraRef.current = camera;

  // Target for smooth flight animations
  const targetRef = useRef<CameraState | null>(null);
  // Velocity for touch/drag inertia
  const velocityRef = useRef<{ vx: number; vy: number }>({ vx: 0, vy: 0 });
  const rafRef = useRef<number | null>(null);

  // Active pointer tracking for drag & pinch-to-zoom
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const isDraggingRef = useRef(false);
  const capturedPointerIdRef = useRef<number | null>(null);
  const dragDistanceRef = useRef(0);
  const lastDragTimeRef = useRef(0);
  const lastPinchDistRef = useRef<number | null>(null);
  const lastPinchCenterRef = useRef<{ x: number; y: number } | null>(null);

  const getViewportSize = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return { w: window.innerWidth, h: window.innerHeight };
    return { w: el.clientWidth, h: el.clientHeight };
  }, [viewportRef]);

  const getZoomLimits = useCallback(() => {
    const { w, h } = getViewportSize();
    const fitZoom = Math.min(w / bounds.width, h / bounds.height);
    const minZoom = Math.max(0.18, fitZoom * 0.65);
    const maxZoom = Math.max(2.6, fitZoom * 3.4);
    return { fitZoom, minZoom, maxZoom };
  }, [bounds.height, bounds.width, getViewportSize]);

  const clampCamera = useCallback(
    (next: CameraState): CameraState => {
      const { w, h } = getViewportSize();
      const { minZoom, maxZoom } = getZoomLimits();
      const zoom = clamp(next.zoom, minZoom, maxZoom);

      const scaledW = bounds.width * zoom;
      const scaledH = bounds.height * zoom;
      const padX = Math.max(120, w * 0.22);
      const padY = Math.max(120, h * 0.22);

      // Compute translate bounds so world stays reachable
      const minX = Math.min(w - (bounds.maxX * zoom) - padX, (w - scaledW) / 2 - bounds.minX * zoom - padX);
      const maxX = Math.max(-(bounds.minX * zoom) + padX, (w - scaledW) / 2 - bounds.minX * zoom + padX);
      const minY = Math.min(h - (bounds.maxY * zoom) - padY, (h - scaledH) / 2 - bounds.minY * zoom - padY);
      const maxY = Math.max(-(bounds.minY * zoom) + padY, (h - scaledH) / 2 - bounds.minY * zoom + padY);

      return {
        x: clamp(next.x, minX, maxX),
        y: clamp(next.y, minY, maxY),
        zoom,
      };
    },
    [bounds.maxX, bounds.maxY, bounds.minX, bounds.minY, bounds.height, bounds.width, getViewportSize, getZoomLimits]
  );

  const computeOverviewCamera = useCallback((): CameraState => {
    const { w, h } = getViewportSize();
    const isMobile = w < 768;

    // Account for transparent horizontal padding on the 1600x900 island stage
    // so the main island sits dead-center and generously framed on mobile screens.
    const effectiveW = isMobile ? Math.min(bounds.width, 1240) : bounds.width;
    const effectiveH = bounds.height;
    const padW = isMobile ? 0.96 : 0.9;
    const padH = isMobile ? 0.76 : 0.84;
    const { minZoom, maxZoom } = getZoomLimits();
    const fitZoom = Math.min((w * padW) / effectiveW, (h * padH) / effectiveH);
    const zoom = clamp(isMobile ? fitZoom : Math.min(fitZoom, 0.95), minZoom, maxZoom);
    const centerX = bounds.minX + bounds.width / 2;
    const centerY = bounds.minY + bounds.height / 2;
    return clampCamera({
      x: w / 2 - centerX * zoom,
      y: h / 2 - centerY * zoom - (isMobile ? 14 : 6),
      zoom,
    });
  }, [bounds, clampCamera, getViewportSize, getZoomLimits]);

  // Animation loop for smooth camera flights & pan inertia
  const ensureAnimLoop = useCallback(() => {
    if (rafRef.current !== null) return;

    const tick = () => {
      const target = targetRef.current;
      const vel = velocityRef.current;
      const curr = cameraRef.current;

      if (target) {
        const dx = target.x - curr.x;
        const dy = target.y - curr.y;
        const dz = target.zoom - curr.zoom;
        const ease = 0.14;

        if (Math.abs(dx) < 0.4 && Math.abs(dy) < 0.4 && Math.abs(dz) < 0.002) {
          cameraRef.current = target;
          setCamera(target);
          targetRef.current = null;
          rafRef.current = null;
          return;
        }

        const next: CameraState = {
          x: curr.x + dx * ease,
          y: curr.y + dy * ease,
          zoom: curr.zoom + dz * ease,
        };
        cameraRef.current = next;
        setCamera(next);
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (Math.hypot(vel.vx, vel.vy) > 0.25) {
        const next = clampCamera({
          x: curr.x + vel.vx,
          y: curr.y + vel.vy,
          zoom: curr.zoom,
        });
        vel.vx *= 0.9;
        vel.vy *= 0.9;
        cameraRef.current = next;
        setCamera(next);
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      vel.vx = 0;
      vel.vy = 0;
      rafRef.current = null;
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [clampCamera]);

  // Initialize camera to overview on mount & resize
  useEffect(() => {
    const init = computeOverviewCamera();
    cameraRef.current = init;
    setCamera(init);

    const onResize = () => {
      setCamera((prev) => clampCamera(prev));
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [clampCamera, computeOverviewCamera]);

  const flyTo = useCallback(
    (worldX: number, worldY: number, desiredZoom?: number, offsetScreenX = 0, offsetScreenY = 0) => {
      const { w, h } = getViewportSize();
      const { fitZoom } = getZoomLimits();
      const zoom = desiredZoom ? Math.max(desiredZoom * Math.min(fitZoom * 1.05, 1), 0.75) : cameraRef.current.zoom;
      const target = clampCamera({
        x: w / 2 + offsetScreenX - worldX * zoom,
        y: h / 2 + offsetScreenY - worldY * zoom,
        zoom,
      });
      velocityRef.current = { vx: 0, vy: 0 };
      targetRef.current = target;
      ensureAnimLoop();
    },
    [clampCamera, ensureAnimLoop, getViewportSize, getZoomLimits]
  );

  const focusIsland = useCallback(
    (island: IslandManifest) => {
      const { w, h } = getViewportSize();
      const isMobile = w < 768;
      const fitZoom = Math.min(
        (w * (isMobile ? 0.94 : 0.78)) / island.size.w,
        (h * (isMobile ? 0.72 : 0.72)) / island.size.h
      );
      const zoom = isMobile ? fitZoom : Math.min(fitZoom, 0.92);
      const cx = island.worldPos.x + island.size.w / 2;
      const cy = island.worldPos.y + island.size.h / 2;
      velocityRef.current = { vx: 0, vy: 0 };
      targetRef.current = clampCamera({
        x: w / 2 - cx * zoom,
        y: h / 2 - cy * zoom - (isMobile ? 16 : 8),
        zoom,
      });
      ensureAnimLoop();
    },
    [clampCamera, ensureAnimLoop, getViewportSize]
  );

  const resetView = useCallback(() => {
    velocityRef.current = { vx: 0, vy: 0 };
    targetRef.current = computeOverviewCamera();
    ensureAnimLoop();
  }, [computeOverviewCamera, ensureAnimLoop]);

  const zoomBy = useCallback(
    (factor: number, screenOrigin?: { x: number; y: number }) => {
      const { w, h } = getViewportSize();
      const ox = screenOrigin?.x ?? w / 2;
      const oy = screenOrigin?.y ?? h / 2;
      const curr = cameraRef.current;
      const { minZoom, maxZoom } = getZoomLimits();
      const nextZoom = clamp(curr.zoom * factor, minZoom, maxZoom);
      const ratio = nextZoom / curr.zoom;
      const next = clampCamera({
        x: ox - (ox - curr.x) * ratio,
        y: oy - (oy - curr.y) * ratio,
        zoom: nextZoom,
      });
      targetRef.current = null;
      velocityRef.current = { vx: 0, vy: 0 };
      cameraRef.current = next;
      setCamera(next);
    },
    [clampCamera, getViewportSize, getZoomLimits]
  );

  const screenToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const rect = viewportRef.current?.getBoundingClientRect();
      const sx = clientX - (rect?.left ?? 0);
      const sy = clientY - (rect?.top ?? 0);
      const curr = cameraRef.current;
      return {
        x: (sx - curr.x) / curr.zoom,
        y: (sy - curr.y) / curr.zoom,
      };
    },
    [viewportRef]
  );

  // Pointer & Wheel Handlers
  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (disabled) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      targetRef.current = null;
      velocityRef.current = { vx: 0, vy: 0 };

      if (pointersRef.current.size === 1) {
        isDraggingRef.current = true;
        dragDistanceRef.current = 0;
        lastDragTimeRef.current = performance.now();
      } else if (pointersRef.current.size === 2) {
        try {
          (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
          capturedPointerIdRef.current = e.pointerId;
        } catch {
          // Ignore if pointer cannot be captured
        }
        const pts = Array.from(pointersRef.current.values());
        lastPinchDistRef.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        lastPinchCenterRef.current = {
          x: (pts[0].x + pts[1].x) / 2,
          y: (pts[0].y + pts[1].y) / 2,
        };
      }
    },
    [disabled]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (disabled) return;
      const prev = pointersRef.current.get(e.pointerId);
      if (!prev) return;

      const currPt = { x: e.clientX, y: e.clientY };
      pointersRef.current.set(e.pointerId, currPt);

      if (pointersRef.current.size === 1 && isDraggingRef.current) {
        const dx = currPt.x - prev.x;
        const dy = currPt.y - prev.y;
        dragDistanceRef.current += Math.hypot(dx, dy);

        // Only capture pointer once drag threshold is crossed so child clicks (pins/hitboxes) fire normally
        if (dragDistanceRef.current > 5 && capturedPointerIdRef.current !== e.pointerId) {
          try {
            (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
            capturedPointerIdRef.current = e.pointerId;
          } catch {
            // Ignore
          }
        }

        const now = performance.now();
        const dt = Math.max(8, now - lastDragTimeRef.current);
        lastDragTimeRef.current = now;
        velocityRef.current = {
          vx: (dx / dt) * 16,
          vy: (dy / dt) * 16,
        };

        const next = clampCamera({
          x: cameraRef.current.x + dx,
          y: cameraRef.current.y + dy,
          zoom: cameraRef.current.zoom,
        });
        cameraRef.current = next;
        setCamera(next);
      } else if (pointersRef.current.size === 2) {
        const pts = Array.from(pointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const center = {
          x: (pts[0].x + pts[1].x) / 2,
          y: (pts[0].y + pts[1].y) / 2,
        };

        if (lastPinchDistRef.current && lastPinchCenterRef.current) {
          const rect = viewportRef.current?.getBoundingClientRect();
          const ox = center.x - (rect?.left ?? 0);
          const oy = center.y - (rect?.top ?? 0);
          const panDx = center.x - lastPinchCenterRef.current.x;
          const panDy = center.y - lastPinchCenterRef.current.y;
          const factor = dist / lastPinchDistRef.current;

          const c = cameraRef.current;
          const { minZoom, maxZoom } = getZoomLimits();
          const nextZoom = clamp(c.zoom * factor, minZoom, maxZoom);
          const ratio = nextZoom / c.zoom;
          const next = clampCamera({
            x: ox - (ox - c.x) * ratio + panDx,
            y: oy - (oy - c.y) * ratio + panDy,
            zoom: nextZoom,
          });
          cameraRef.current = next;
          setCamera(next);
        }

        lastPinchDistRef.current = dist;
        lastPinchCenterRef.current = center;
      }
    },
    [clampCamera, disabled, getZoomLimits, viewportRef]
  );

  const onPointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (capturedPointerIdRef.current === e.pointerId) {
        try {
          (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
        capturedPointerIdRef.current = null;
      }
      pointersRef.current.delete(e.pointerId);
      if (pointersRef.current.size < 2) {
        lastPinchDistRef.current = null;
        lastPinchCenterRef.current = null;
      }
      if (pointersRef.current.size === 0) {
        isDraggingRef.current = false;
        if (Math.hypot(velocityRef.current.vx, velocityRef.current.vy) > 1.2) {
          ensureAnimLoop();
        }
        // Reset drag distance on the next tick so subsequent HUD clicks are never blocked
        setTimeout(() => {
          dragDistanceRef.current = 0;
        }, 0);
      }
    },
    [ensureAnimLoop]
  );

  const onWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (disabled) return;
      const rect = viewportRef.current?.getBoundingClientRect();
      const ox = e.clientX - (rect?.left ?? 0);
      const oy = e.clientY - (rect?.top ?? 0);
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      zoomBy(factor, { x: ox, y: oy });
    },
    [disabled, viewportRef, zoomBy]
  );

  const wasDragged = useCallback(() => dragDistanceRef.current > 6, []);

  return {
    camera,
    flyTo,
    focusIsland,
    resetView,
    zoomBy,
    screenToWorld,
    wasDragged,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
      onWheel,
    },
  };
}
