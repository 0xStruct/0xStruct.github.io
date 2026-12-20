import React from 'react';
import type { IslandManifest, ProjectItem } from '../types/ecosystem';
import { pointsToSvgString, resolveIslandAssetUrl } from '../lib/geometry';
import { ConveyorAnimator } from './ConveyorAnimator';
import { AssetImage } from './AssetImage';

interface IslandLayerProps {
  manifest: IslandManifest;
  basePath: string;
  hoveredProjectId: string | null;
  selectedProjectId: string | null;
  editMode: boolean;
  onHoverProject: (projectId: string | null) => void;
  onSelectProject: (islandId: string, project: ProjectItem) => void;
}

/**
 * Renders a single 2.5D isometric island following the 4-layer stack:
 * - Layer 1: Empty Base Deck
 * - Layer 2: Interactive Building Sprites (transparent cutouts with silhouette hover glow)
 * - Layer 3: Live Conveyor Crates, SVG/CSS Effects, SVG Polygon Hitboxes & Crisp DOM Project Pins
 */
export const IslandLayer: React.FC<IslandLayerProps> = ({
  manifest,
  basePath,
  hoveredProjectId,
  selectedProjectId,
  editMode,
  onHoverProject,
  onSelectProject,
}) => {
  const { w, h } = manifest.size;
  const hasSelection = selectedProjectId !== null;
  const baseImageUrl = resolveIslandAssetUrl(basePath, manifest.baseImage);

  return (
    <section
      aria-label={manifest.name}
      className="absolute top-0 left-0"
      style={{
        width: w,
        height: h,
        transform: `translate3d(${manifest.worldPos.x}px, ${manifest.worldPos.y}px, 0)`,
      }}
    >
      {/* Layer 1: Empty Base Deck (WebP-first with automatic SVG fallback) */}
      <AssetImage
        src={baseImageUrl}
        alt={`${manifest.name} isometric platform`}
        width={w}
        height={h}
        draggable={false}
        className={`pointer-events-none absolute inset-0 h-full w-full object-contain transition-all duration-300 ${
          hasSelection ? 'brightness-90 saturate-75' : ''
        }`}
      />

      {/* Layer 3a: Conveyor Crates (placed over base deck, beneath arch/airship overlays where appropriate) */}
      <ConveyorAnimator
        conveyors={manifest.conveyors}
        islandBasePath={basePath}
        dimmed={hasSelection}
      />

      {/* Layer 2: Interactive Building Sprites */}
      <div className="pointer-events-none absolute inset-0">
        {manifest.projects.map((project) => {
          const isHovered = hoveredProjectId === project.id;
          const isSelected = selectedProjectId === project.id;
          const isDimmed = hasSelection && !isSelected;

          const motionClass =
            project.hoverMotion === 'bob'
              ? 'sprite-bob'
              : project.hoverMotion === 'pulse'
                ? 'sprite-pulse'
                : '';

          const stateClass = isSelected
            ? 'sprite-selected'
            : isHovered
              ? project.hoverMotion === 'bob'
                ? 'sprite-hovered-bob'
                : 'sprite-hovered-lift'
              : isDimmed
                ? 'sprite-dimmed'
                : '';

          return (
            <div key={project.id} className={`absolute inset-0 ${motionClass}`}>
              <AssetImage
                src={resolveIslandAssetUrl(basePath, project.sprite)}
                alt=""
                width={w}
                height={h}
                draggable={false}
                className={`sprite-layer h-full w-full object-contain ${stateClass}`}
              />
            </div>
          );
        })}
      </div>

      {/* Layer 3b: Lightweight SVG/CSS Effects (Scanner Beam, Steam Puffs, Beacons) */}
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
          hasSelection ? 'opacity-45' : 'opacity-100'
        }`}
        aria-hidden="true"
      >
        {manifest.effects?.map((fx) => {
          if (fx.type === 'scanner-beam') {
            const beamColor = fx.color ?? '#38bdf8';
            return (
              <div
                key={fx.id}
                className="absolute"
                style={{
                  left: fx.position.x - 108,
                  top: fx.position.y - 54,
                  width: 216,
                  height: 108,
                  transform: 'rotate(-26.565deg)',
                  transformOrigin: 'center center',
                }}
              >
                <svg
                  width="216"
                  height="108"
                  viewBox="0 0 216 108"
                  className="overflow-visible mix-blend-screen"
                >
                  <defs>
                    {/* Barrel-vault silhouette clip matching the exact top glass panel curvature */}
                    <clipPath id={`vault-clip-${fx.id}`}>
                      <path d="M 32 16 L 166 16 C 194 18, 204 42, 200 72 L 66 72 C 70 42, 60 18, 32 16 Z" />
                    </clipPath>
                    <linearGradient id={`vault-ambient-${fx.id}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.4" />
                      <stop offset="55%" stopColor={beamColor} stopOpacity="0.25" />
                      <stop offset="100%" stopColor={beamColor} stopOpacity="0.04" />
                    </linearGradient>
                    <linearGradient id={`curved-sweep-${fx.id}`} x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor={beamColor} stopOpacity="0" />
                      <stop offset="35%" stopColor="#7dd3fc" stopOpacity="0.38" />
                      <stop offset="55%" stopColor="#e0f2fe" stopOpacity="0.52" />
                      <stop offset="75%" stopColor="#7dd3fc" stopOpacity="0.32" />
                      <stop offset="100%" stopColor={beamColor} stopOpacity="0" />
                    </linearGradient>
                    <filter id={`beam-glow-${fx.id}`} x="-50%" y="-50%" width="200%" height="200%">
                      <feGaussianBlur stdDeviation="11" />
                    </filter>
                  </defs>

                  <g clipPath={`url(#vault-clip-${fx.id})`}>
                    {/* Soft ambient cyan glow hugging the curved top glass panels */}
                    <path
                      d="M 32 16 L 166 16 C 194 18, 204 42, 200 72 L 66 72 C 70 42, 60 18, 32 16 Z"
                      fill={`url(#vault-ambient-${fx.id})`}
                      filter={`url(#beam-glow-${fx.id})`}
                      className="tunnel-glass-pulse"
                    />

                    {/* Pure diffused sweeping light wave inside the curved glass barrel */}
                    <g className="tunnel-light-sweep">
                      <path
                        d="M 64 12 L 124 12 C 154 16, 164 42, 160 76 L 100 76 C 104 42, 94 16, 64 12 Z"
                        fill={`url(#curved-sweep-${fx.id})`}
                        filter={`url(#beam-glow-${fx.id})`}
                      />
                    </g>
                  </g>
                </svg>
              </div>
            );
          }

          if (fx.type === 'steam-puff') {
            return (
              <div
                key={fx.id}
                className="absolute"
                style={{ left: fx.position.x, top: fx.position.y }}
              >
                <span className="steam-puff-1 absolute h-3.5 w-3.5 rounded-full bg-white/80 blur-[1px]" />
                <span className="steam-puff-2 absolute h-3 w-3 rounded-full bg-white/75 blur-[1px]" />
                <span className="steam-puff-3 absolute h-4 w-4 rounded-full bg-white/70 blur-[1.5px]" />
              </div>
            );
          }

          if (fx.type === 'beacon') {
            return (
              <div
                key={fx.id}
                className="absolute flex items-center gap-1.5"
                style={{ left: fx.position.x - 8, top: fx.position.y - 8 }}
              >
                <span className="relative flex h-4 w-4 items-center justify-center">
                  <span
                    className="beacon-ring absolute inline-flex h-full w-full rounded-full"
                    style={{ backgroundColor: fx.color ?? '#fb7185' }}
                  />
                  <span
                    className="relative inline-flex h-2.5 w-2.5 rounded-full border border-white"
                    style={{ backgroundColor: fx.color ?? '#fb7185' }}
                  />
                </span>
                {fx.label && (
                  <span className="rounded-full bg-rose-500/90 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-white shadow-sm">
                    {fx.label}
                  </span>
                )}
              </div>
            );
          }

          if (fx.type === 'character-speech' && fx.sprite) {
            const charH = fx.height ?? 86;
            const spriteUrl = resolveIslandAssetUrl(basePath, fx.sprite);
            return (
              <div
                key={fx.id}
                className="absolute flex flex-col items-center"
                style={{
                  left: fx.position.x,
                  top: fx.position.y,
                  transform: 'translate(-50%, -100%)',
                }}
              >
                {fx.label && (
                  <div className="sprite-bob relative mb-1.5 whitespace-nowrap rounded-2xl border-2 border-slate-800 bg-white px-3 py-1 font-display text-xs font-bold tracking-tight text-slate-900 shadow-[0_6px_14px_rgba(15,23,42,0.16)]">
                    {fx.label}
                    <span
                      className="absolute -bottom-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-r-2 border-b-2 border-slate-800 bg-white"
                      aria-hidden="true"
                    />
                  </div>
                )}
                <div className="relative flex flex-col items-center">
                  {/* Soft contact shadow beneath boots */}
                  <div
                    className="absolute bottom-0.5 h-3 w-11 rounded-full bg-slate-900/20 blur-[1.5px]"
                    aria-hidden="true"
                  />
                  <img
                    src={spriteUrl}
                    alt=""
                    draggable={false}
                    style={{ height: charH, width: 'auto' }}
                    className="relative drop-shadow-[0_2px_4px_rgba(15,23,42,0.14)]"
                  />
                </div>
              </div>
            );
          }

          return null;
        })}
      </div>

      {/* Layer 3c: SVG Polygon Hitboxes (Disabled while Edit Calibrator is capturing clicks) */}
      {!editMode && (
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          {manifest.projects.map((project) => (
            <polygon
              key={project.id}
              points={pointsToSvgString(project.hitbox)}
              fill="transparent"
              className="pointer-events-auto cursor-pointer"
              onMouseEnter={() => onHoverProject(project.id)}
              onMouseLeave={() => onHoverProject(null)}
              onClick={(e) => {
                e.stopPropagation();
                onSelectProject(manifest.id, project);
              }}
            />
          ))}
        </svg>
      )}

      {/* Layer 3d: Crisp HTML/CSS Project Pins & Status Badges (Keyboard Accessible) */}
      {!editMode && (
        <div className="pointer-events-none absolute inset-0">
          {manifest.projects.map((project) => {
            const isHovered = hoveredProjectId === project.id;
            const isSelected = selectedProjectId === project.id;
            const isDimmed = hasSelection && !isSelected;

            return (
              <button
                key={project.id}
                type="button"
                aria-label={`${project.name} — ${project.tagline}`}
                aria-pressed={isSelected}
                onMouseEnter={() => onHoverProject(project.id)}
                onMouseLeave={() => onHoverProject(null)}
                onFocus={() => onHoverProject(project.id)}
                onBlur={() => onHoverProject(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectProject(manifest.id, project);
                }}
                style={{
                  left: project.pinAnchor.x,
                  top: project.pinAnchor.y,
                }}
                className={`pointer-events-auto group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full border-2 border-slate-800/85 px-3 py-1.5 shadow-[0_6px_16px_rgba(15,23,42,0.14)] backdrop-blur-sm transition-all duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-sky-400/70 ${
                  isSelected
                    ? 'z-30 scale-110 bg-slate-900 text-white'
                    : isHovered
                      ? 'z-20 -translate-y-[58%] scale-105 bg-white text-slate-900'
                      : isDimmed
                        ? 'z-10 bg-white/95 text-slate-800 opacity-45'
                        : 'z-10 bg-white/95 text-slate-800 hover:-translate-y-[58%] hover:scale-105'
                }`}
              >
                <span className="flex items-center gap-2 whitespace-nowrap">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-slate-800/20"
                    style={{ backgroundColor: project.accentColor ?? '#38bdf8' }}
                  />
                  <span className="font-display text-sm font-bold tracking-tight">
                    {project.name}
                  </span>
                  {project.badge && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider ${
                        isSelected
                          ? 'bg-white/15 text-sky-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {project.badge}
                    </span>
                  )}
                </span>

                {/* Hover Tooltip (Desktop) */}
                {isHovered && !isSelected && (
                  <span className="pointer-events-none absolute left-1/2 top-full mt-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border border-slate-800/15 bg-slate-900/95 px-2.5 py-1 text-xs font-medium text-white shadow-lg md:block">
                    {project.tagline}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
