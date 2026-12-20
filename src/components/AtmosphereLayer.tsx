import React from 'react';
import type { CameraState } from '../types/ecosystem';

interface AtmosphereLayerProps {
  camera: CameraState;
}

/**
 * Layer 0 — Architectural Blueprint Sky:
 * - Soft luminous drafting-sky backdrop with warm top-left sunlight
 * - True 2:1 isometric (26.565°) blueprint grid with major/minor subdivisions & crosshair ticks
 * - Delicate geometric compass arcs, concentric circles, and drafting registration marks in parallax
 */
export const AtmosphereLayer: React.FC<AtmosphereLayerProps> = ({ camera }) => {
  // Grid offset tracks camera smoothly in gentle parallax, modulo tile size (120x60)
  const tileW = 120;
  const tileH = 60;
  const gridOffsetX = ((camera.x * 0.22) % tileW + tileW) % tileW;
  const gridOffsetY = ((camera.y * 0.22) % tileH + tileH) % tileH;

  // Slower parallax for large geometric compass arcs
  const arcX = camera.x * 0.06;
  const arcY = camera.y * 0.045;

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden sky-gradient"
      aria-hidden="true"
    >
      {/* True 2:1 Isometric Blueprint Grid (120x60 tile = exact 26.565° axes) */}
      <svg
        className="absolute inset-0 h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="iso-blueprint-grid"
            width={tileW}
            height={tileH}
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${gridOffsetX.toFixed(1)} ${gridOffsetY.toFixed(1)})`}
          >
            {/* Minor 2:1 subdivision lines */}
            <path
              d="M 30 0 L 120 45 M 0 15 L 90 60 M 90 0 L 0 45 M 120 15 L 30 60"
              fill="none"
              stroke="#3b6ea5"
              strokeWidth="0.6"
              opacity="0.09"
            />
            {/* Major 2:1 isometric diamond lines */}
            <path
              d="M 60 0 L 120 30 L 60 60 L 0 30 Z"
              fill="none"
              stroke="#2b5a8c"
              strokeWidth="0.9"
              opacity="0.16"
            />
            {/* Crisp drafting crosshair ticks at major intersections */}
            <path
              d="M 57 0 H 63 M 60 -3 V 3 M 57 60 H 63 M 60 57 V 63 M -3 30 H 3 M 0 27 V 33 M 117 30 H 123 M 120 27 V 33"
              fill="none"
              stroke="#1e40af"
              strokeWidth="1"
              opacity="0.24"
            />
          </pattern>

          {/* Soft radial vignette so the blueprint grid breathes gently toward the edges */}
          <radialGradient id="grid-fade" cx="50%" cy="48%" r="68%">
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="72%" stopColor="white" stopOpacity="0.85" />
            <stop offset="100%" stopColor="white" stopOpacity="0.25" />
          </radialGradient>
          <mask id="grid-mask">
            <rect width="100%" height="100%" fill="url(#grid-fade)" />
          </mask>
        </defs>

        <rect
          width="100%"
          height="100%"
          fill="url(#iso-blueprint-grid)"
          mask="url(#grid-mask)"
        />
      </svg>

      {/* Geometric Compass Arcs & Mathematical Drafting Overlay (Slow Parallax) */}
      <div
        className="absolute inset-0 will-change-transform"
        style={{
          transform: `translate3d(${arcX.toFixed(1)}px, ${arcY.toFixed(1)}px, 0)`,
        }}
      >
        <svg
          className="h-full w-full opacity-75"
          viewBox="0 0 1600 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          {/* Large Outer Architectural Compass Rings */}
          <circle
            cx="760"
            cy="460"
            r="390"
            stroke="#2b5a8c"
            strokeWidth="1"
            strokeDasharray="6 10"
            opacity="0.2"
          />
          <circle
            cx="760"
            cy="460"
            r="520"
            stroke="#2b5a8c"
            strokeWidth="0.9"
            strokeDasharray="2 12"
            opacity="0.16"
          />

          {/* Secondary Construction Arc around Island 02 (down-left) zone */}
          <circle
            cx="520"
            cy="740"
            r="240"
            stroke="#0284c7"
            strokeWidth="1"
            strokeDasharray="8 8"
            opacity="0.18"
          />

          {/* Subtle Isometric Projection Guide Axes (2:1 slope) */}
          <line
            x1="120"
            y1="140"
            x2="1480"
            y2="820"
            stroke="#2b5a8c"
            strokeWidth="0.8"
            strokeDasharray="4 14"
            opacity="0.16"
          />
          <line
            x1="140"
            y1="770"
            x2="1460"
            y2="110"
            stroke="#2b5a8c"
            strokeWidth="0.8"
            strokeDasharray="4 14"
            opacity="0.16"
          />

          {/* Top-Left Angle Protractor Arc */}
          <path
            d="M 110 240 A 130 130 0 0 1 240 110"
            stroke="#2b5a8c"
            strokeWidth="1.1"
            opacity="0.22"
          />
          <path
            d="M 135 240 A 105 105 0 0 1 240 135"
            stroke="#2b5a8c"
            strokeWidth="0.8"
            strokeDasharray="3 6"
            opacity="0.18"
          />
        </svg>
      </div>

      {/* Crisp Corner Drafting Registration Marks (Fixed to Viewport) */}
      <div className="absolute inset-4 rounded-2xl border border-sky-900/[0.06]" />
      <div className="absolute bottom-5 left-5 hidden font-mono text-[10px] tracking-widest text-sky-900/35 lg:block">
        ISO 2:1 · 26.565° · 0xSTRUCT
      </div>
      <div className="absolute right-5 bottom-5 hidden font-mono text-[10px] tracking-widest text-sky-900/35 lg:block">
        SCALE {Math.round(camera.zoom * 100)}%
      </div>
    </div>
  );
};
