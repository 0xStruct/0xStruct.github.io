import React from 'react';
import type {
  CameraState,
  IslandConnector,
  IslandManifest,
  ProjectItem,
} from '../types/ecosystem';
import { AtmosphereLayer } from './AtmosphereLayer';
import { IslandLayer } from './IslandLayer';

export interface IslandEntry {
  manifest: IslandManifest;
  basePath: string;
}

interface WorldCanvasProps {
  islands: IslandEntry[];
  connectors: IslandConnector[];
  camera: CameraState;
  viewportRef: React.RefObject<HTMLDivElement | null>;
  hoveredProjectId: string | null;
  selectedProjectId: string | null;
  editMode: boolean;
  onHoverProject: (projectId: string | null) => void;
  onSelectProject: (islandId: string, project: ProjectItem) => void;
  onBackgroundClick: () => void;
  handlers: {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerCancel: (e: React.PointerEvent<HTMLDivElement>) => void;
    onWheel: (e: React.WheelEvent<HTMLDivElement>) => void;
  };
  children?: React.ReactNode;
}

/**
 * Array-driven multi-island world renderer with GPU-accelerated pan/zoom camera
 * and standardized inter-island docking connectors.
 */
export const WorldCanvas: React.FC<WorldCanvasProps> = ({
  islands,
  connectors,
  camera,
  viewportRef,
  hoveredProjectId,
  selectedProjectId,
  editMode,
  onHoverProject,
  onSelectProject,
  onBackgroundClick,
  handlers,
  children,
}) => {
  const islandMap = React.useMemo(
    () => new Map(islands.map((entry) => [entry.manifest.id, entry.manifest])),
    [islands]
  );

  return (
    <div
      ref={viewportRef}
      {...handlers}
      onClick={onBackgroundClick}
      className={`relative h-full w-full overflow-hidden ${
        editMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
      }`}
    >
      {/* Layer 0: Atmosphere & Parallax Clouds */}
      <AtmosphereLayer camera={camera} />

      {/* GPU-Accelerated World Stage */}
      <div
        className="absolute top-0 left-0 origin-top-left will-change-transform"
        style={{
          transform: `translate3d(${camera.x.toFixed(2)}px, ${camera.y.toFixed(2)}px, 0) scale(${camera.zoom.toFixed(4)})`,
        }}
      >
        {/* Inter-Island Connectors (Sky-Bridges, Pipes, Airship Routes) */}
        {connectors.length > 0 && (
          <svg
            className="pointer-events-none absolute top-0 left-0 overflow-visible"
            width="1"
            height="1"
            aria-hidden="true"
          >
            {connectors.map((conn) => {
              const fromIsl = islandMap.get(conn.fromIsland);
              const toIsl = islandMap.get(conn.toIsland);
              if (!fromIsl || !toIsl) return null;
              const fromLocal = fromIsl.dockAnchors?.[conn.fromAnchor];
              const toLocal = toIsl.dockAnchors?.[conn.toAnchor];
              if (!fromLocal || !toLocal) return null;

              const x1 = fromIsl.worldPos.x + fromLocal.x;
              const y1 = fromIsl.worldPos.y + fromLocal.y;
              const x2 = toIsl.worldPos.x + toLocal.x;
              const y2 = toIsl.worldPos.y + toLocal.y;
              const midX = (x1 + x2) / 2;
              const midY = (y1 + y2) / 2 - (conn.style === 'airship-route' ? 110 : 12);
              const d = `M ${x1} ${y1} Q ${midX} ${midY} ${x2} ${y2}`;

              if (conn.style === 'sky-bridge') {
                return (
                  <g key={conn.id} strokeLinecap="round" fill="none">
                    <path d={d} stroke="#243042" strokeWidth={24} opacity={0.14} transform="translate(0 12)" />
                    <path d={d} stroke="#243042" strokeWidth={24} />
                    <path d={d} stroke="#e2e8f0" strokeWidth={18} />
                    <path d={d} stroke="#f59e0b" strokeWidth={3} strokeDasharray="10 12" opacity={0.85} />
                  </g>
                );
              }

              return (
                <path
                  key={conn.id}
                  d={d}
                  fill="none"
                  stroke={conn.style === 'pipe' ? '#2dd4bf' : '#818cf8'}
                  strokeWidth={conn.style === 'pipe' ? 7 : 3.5}
                  strokeDasharray={conn.style === 'airship-route' ? '10 12' : undefined}
                  strokeLinecap="round"
                  opacity={conn.style === 'airship-route' ? 0.65 : 0.9}
                />
              );
            })}
          </svg>
        )}

        {/* Islands */}
        {islands.map((entry) => (
          <IslandLayer
            key={entry.manifest.id}
            manifest={entry.manifest}
            basePath={entry.basePath}
            hoveredProjectId={hoveredProjectId}
            selectedProjectId={selectedProjectId}
            editMode={editMode}
            onHoverProject={onHoverProject}
            onSelectProject={onSelectProject}
          />
        ))}

        {/* Optional World-Space Overlays (e.g., CalibratorOverlay in ?edit=true) */}
        {children}
      </div>
    </div>
  );
};
