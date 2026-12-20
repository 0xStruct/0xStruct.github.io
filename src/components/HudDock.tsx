import React, { useState } from 'react';
import { Compass, Minus, Plus, SlidersHorizontal } from 'lucide-react';
import type { IslandManifest, ProjectItem } from '../types/ecosystem';

interface HudDockProps {
  islands: IslandManifest[];
  activeIslandId: string;
  selectedProjectId: string | null;
  hoveredProjectId: string | null;
  editMode: boolean;
  showCalibratorButton?: boolean;
  zoomPercent: number;
  onSelectIsland: (island: IslandManifest) => void;
  onSelectProject: (islandId: string, project: ProjectItem) => void;
  onHoverProject: (projectId: string | null) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  onToggleEditMode: () => void;
}

export const HudDock: React.FC<HudDockProps> = ({
  islands,
  activeIslandId,
  selectedProjectId,
  hoveredProjectId,
  editMode,
  showCalibratorButton = false,
  zoomPercent,
  onSelectIsland,
  onSelectProject,
  onHoverProject,
  onZoomIn,
  onZoomOut,
  onResetView,
  onToggleEditMode,
}) => {
  const [avatarStep, setAvatarStep] = useState<0 | 1 | 2>(0);
  const avatarUrls = [
    'https://unavatar.io/x/0xStruct',
    'https://github.com/0xStruct.png',
  ];

  const activeIsland =
    islands.find((i) => i.id === activeIslandId) ?? islands[0];

  const activeProjects = React.useMemo(
    () =>
      (activeIsland?.projects ?? []).map((project) => ({
        islandId: activeIsland.id,
        project,
      })),
    [activeIsland]
  );

  return (
    <>
      {/* Top Floating Header */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-3 md:p-5">
        <a
          href="https://x.com/0xStruct"
          target="_blank"
          rel="noreferrer"
          className={`pointer-events-auto flex min-w-0 items-center gap-2.5 rounded-2xl border-2 border-slate-800/80 bg-white/88 px-3 py-2 shadow-[0_8px_24px_rgba(15,23,42,0.1)] backdrop-blur-md transition hover:bg-white sm:max-w-none sm:gap-3 sm:px-4 sm:py-2.5 ${
            showCalibratorButton ? 'max-w-[calc(100%-56px)]' : 'max-w-full'
          }`}
        >
          {avatarStep < avatarUrls.length ? (
            <img
              src={avatarUrls[avatarStep]}
              alt="0xStruct profile"
              width={34}
              height={34}
              onError={() => setAvatarStep((s) => (s + 1) as 0 | 1 | 2)}
              className="h-8.5 w-8.5 shrink-0 rounded-xl border border-slate-800/20 object-cover"
            />
          ) : (
            <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl bg-slate-900 font-display text-xs font-bold text-sky-300">
              0x
            </div>
          )}
          <div className="min-w-0">
            <h1 className="truncate font-display text-sm font-bold leading-tight text-slate-900 md:text-base">
              0xStruct&apos;s Ecosystem
            </h1>
            <p className="truncate text-[11px] font-medium text-slate-500">
              Sovereign future, backed by proofs.
            </p>
          </div>
        </a>

        {/* Camera & Calibrator Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div
            className="hidden items-center gap-1 rounded-2xl border-2 border-slate-800/80 bg-white/88 p-1 shadow-[0_8px_24px_rgba(15,23,42,0.1)] backdrop-blur-md sm:flex"
            role="group"
            aria-label="Camera zoom controls"
          >
            <button
              type="button"
              onClick={onZoomOut}
              aria-label="Zoom out"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-700 transition hover:bg-slate-100"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="min-w-[46px] text-center font-mono text-xs font-semibold text-slate-600">
              {zoomPercent}%
            </span>
            <button
              type="button"
              onClick={onZoomIn}
              aria-label="Zoom in"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-700 transition hover:bg-slate-100"
            >
              <Plus className="h-4 w-4" />
            </button>
            <div className="mx-0.5 h-5 w-px bg-slate-200" />
            <button
              type="button"
              onClick={onResetView}
              aria-label="Reset overview"
              title="Reset overview (R)"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-700 transition hover:bg-slate-100"
            >
              <Compass className="h-4 w-4" />
            </button>
          </div>

          {showCalibratorButton && (
            <button
              type="button"
              onClick={onToggleEditMode}
              aria-pressed={editMode}
              title="Toggle Calibrator Mode (?edit=true)"
              className={`flex h-10 cursor-pointer items-center gap-1.5 rounded-2xl border-2 px-3.5 text-xs font-semibold shadow-[0_8px_24px_rgba(15,23,42,0.1)] backdrop-blur-md transition ${
                editMode
                  ? 'border-amber-600 bg-amber-400 text-slate-950'
                  : 'border-slate-800/80 bg-white/88 text-slate-700 hover:bg-white'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{editMode ? 'Exit Calibrator' : 'Calibrate'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Bottom HUD Dock (Hidden on mobile while ProjectDrawer bottom sheet is open) */}
      {!editMode && (
        <nav
          aria-label="Ecosystem islands and projects"
          className={`pointer-events-none fixed inset-x-0 bottom-3.5 z-30 flex-col items-center gap-1.5 px-3 md:bottom-5 md:gap-2 ${
            selectedProjectId !== null ? 'hidden md:flex' : 'flex'
          }`}
        >
          {/* Row 1: World Overview + Island Switcher */}
          <div className="no-scrollbar pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-slate-800/30 bg-white/88 p-1 shadow-sm backdrop-blur-md">
            <button
              type="button"
              onClick={onResetView}
              aria-label="World overview"
              className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                selectedProjectId === null
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Compass className="h-3 w-3" />
              <span>All</span>
            </button>

            {islands.length > 1 && <div className="h-3.5 w-px shrink-0 bg-slate-200" />}

            {islands.map((isl, idx) => {
              const isCurrent = isl.id === activeIsland?.id;
              const isWip = isl.projects.every((p) => p.status === 'wip');
              const shortName = isl.name.split(' ')[0];
              return (
                <button
                  key={isl.id}
                  type="button"
                  onClick={() => onSelectIsland(isl)}
                  className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition sm:gap-1.5 sm:px-3 ${
                    isCurrent
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="font-mono opacity-65">0{idx + 1}</span>
                  <span className="sm:hidden">{shortName}</span>
                  <span className="hidden sm:inline">{isl.name}</span>
                  {isWip && (
                    <span className="hidden rounded-full bg-amber-400/90 px-1.5 py-0.2 font-mono text-[9px] font-bold text-slate-950 sm:inline">
                      WIP
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Row 2: Active Island Project Pills */}
          <div className="no-scrollbar pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-full border-2 border-slate-800/85 bg-white/92 p-1 shadow-[0_12px_32px_rgba(15,23,42,0.16)] backdrop-blur-md sm:gap-1.5 sm:p-1.5">
            {activeProjects.map(({ islandId, project }) => {
              const isSelected = selectedProjectId === project.id;
              const isHovered = hoveredProjectId === project.id;
              return (
                <button
                  key={project.id}
                  type="button"
                  aria-pressed={isSelected}
                  onMouseEnter={() => onHoverProject(project.id)}
                  onMouseLeave={() => onHoverProject(null)}
                  onClick={() => onSelectProject(islandId, project)}
                  className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition sm:gap-2 sm:px-3.5 sm:text-xs ${
                    isSelected
                      ? 'bg-slate-900 text-white shadow-sm'
                      : isHovered
                        ? 'bg-sky-50 text-slate-900'
                        : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: project.accentColor ?? '#38bdf8' }}
                  />
                  <span>{project.name}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </>
  );
};
