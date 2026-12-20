import React, { useEffect, useMemo, useRef } from 'react';
import type { ConveyorTrack } from '../types/ecosystem';
import { computePolylineMetrics, resolveIslandAssetUrl, samplePolyline } from '../lib/geometry';
import { deriveSvgFallback } from './AssetImage';

interface ConveyorAnimatorProps {
  conveyors: ConveyorTrack[];
  islandBasePath: string;
  paused?: boolean;
  dimmed?: boolean;
}

/**
 * Layer 3 — Animated crate sprites following traced belt centerlines via rAF.
 * Updates DOM transforms directly to stay at 60fps without React re-renders.
 */
export const ConveyorAnimator: React.FC<ConveyorAnimatorProps> = ({
  conveyors,
  islandBasePath,
  paused = false,
  dimmed = false,
}) => {
  const crateNodesRef = useRef<Map<string, HTMLImageElement>>(new Map());

  const prepared = useMemo(
    () =>
      conveyors.map((track) => ({
        track,
        metrics: computePolylineMetrics(track.points),
        spriteUrl: resolveIslandAssetUrl(islandBasePath, track.sprite),
        size: track.crateSize ?? 44,
      })),
    [conveyors, islandBasePath]
  );

  useEffect(() => {
    if (paused) return;

    let rafId = 0;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsedSec = (now - startTime) / 1000;

      for (const { track, metrics, size } of prepared) {
        if (track.points.length < 2 || track.count <= 0 || track.speedSec <= 0) continue;

        for (let i = 0; i < track.count; i++) {
          const key = `${track.id}-${i}`;
          const el = crateNodesRef.current.get(key);
          if (!el) continue;

          const phase = i / track.count;
          const t = ((elapsedSec / track.speedSec) + phase) % 1;
          const pos = samplePolyline(track.points, metrics, t);

          // Smooth fade in/out at conveyor entry & exit
          const fadeInEnd = track.fadeInEndT ?? 0.08;
          let opacity = 1;
          if (t < fadeInEnd) opacity = t / fadeInEnd;
          else if (t > 0.88) opacity = (1 - t) / 0.12;

          // Optional post-turn translucency (e.g. Verified crates tucking under the Airship)
          if (track.dimAfterTurn && t > track.dimAfterTurn.fromT) {
            const ramp = Math.min(1, (t - track.dimAfterTurn.fromT) / 0.1);
            const dimFactor = 1 - ramp * (1 - track.dimAfterTurn.opacity);
            opacity *= dimFactor;
          }

          // Offset slightly upward so crate bottom sits centered on the belt line
          const x = pos.x - size / 2;
          const y = pos.y - size * 0.68;

          el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
          el.style.opacity = opacity.toFixed(2);
          el.style.zIndex = String(Math.round(pos.y));
        }
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [paused, prepared]);

  return (
    <div
      className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
        dimmed ? 'opacity-40' : 'opacity-100'
      }`}
      aria-hidden="true"
    >
      {prepared.map(({ track, spriteUrl, size }) => {
        const fallbackUrl = deriveSvgFallback(spriteUrl);
        return Array.from({ length: track.count }).map((_, i) => {
          const key = `${track.id}-${i}`;
          return (
            <img
              key={key}
              ref={(node) => {
                if (node) crateNodesRef.current.set(key, node);
                else crateNodesRef.current.delete(key);
              }}
              src={spriteUrl}
              onError={(e) => {
                if (fallbackUrl && !e.currentTarget.src.endsWith(fallbackUrl)) {
                  e.currentTarget.src = fallbackUrl;
                }
              }}
              alt=""
              width={size}
              height={size}
              draggable={false}
              className="absolute top-0 left-0 will-change-transform drop-shadow-[0_4px_4px_rgba(15,23,42,0.18)]"
              style={{ width: size, height: size, opacity: 0 }}
            />
          );
        });
      })}
    </div>
  );
};
