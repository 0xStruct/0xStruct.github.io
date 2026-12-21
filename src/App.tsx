import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { IslandConnector, IslandManifest, ProjectItem } from './types/ecosystem';
import { loadWorld } from './lib/loadIslands';
import { computeWorldBounds, useCamera } from './hooks/useCamera';
import { WorldCanvas, type IslandEntry } from './components/WorldCanvas';
import { HudDock } from './components/HudDock';
import { ProjectDrawer } from './components/ProjectDrawer';
import {
  CalibratorPanel,
  CalibratorStageOverlay,
  type CalibratorState,
} from './components/CalibratorOverlay';

function isEditQueryEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('edit') === 'true';
}

function isLocalhost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '::1';
}

export function App() {
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const [islands, setIslands] = useState<IslandEntry[]>([]);
  const [connectors, setConnectors] = useState<IslandConnector[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hoveredProjectId, setHoveredProjectId] = useState<string | null>(null);
  const [activeIslandId, setActiveIslandId] = useState<string>('island-01-core');
  const [selectedRef, setSelectedRef] = useState<{
    islandId: string;
    projectId: string;
  } | null>(null);
  const [editMode, setEditMode] = useState<boolean>(isEditQueryEnabled);

  const [calibrator, setCalibrator] = useState<CalibratorState>({
    islandId: 'island-01-core',
    tool: 'hitbox',
    targetProjectId: 'formalvm',
    targetConveyorId: 'main-belt',
    cursorPos: null,
  });

  // Load world manifests from /public/islands/world.json
  useEffect(() => {
    let active = true;
    loadWorld()
      .then((world) => {
        if (!active) return;
        setIslands(world.islands);
        setConnectors(world.connectors);
        const first = world.islands[0]?.manifest;
        if (first) {
          setCalibrator((prev) => ({
            ...prev,
            islandId: first.id,
            targetProjectId: first.projects[0]?.id ?? prev.targetProjectId,
            targetConveyorId: first.conveyors[0]?.id ?? prev.targetConveyorId,
          }));
        }
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Failed to load world');
      });
    return () => {
      active = false;
    };
  }, []);

  const manifests = useMemo(() => islands.map((e) => e.manifest), [islands]);
  const bounds = useMemo(() => computeWorldBounds(manifests), [manifests]);

  const { camera, flyTo, focusIsland, resetView, zoomBy, wasDragged, handlers } = useCamera({
    bounds,
    viewportRef,
  });

  // Flat list of projects for keyboard prev/next navigation
  const allProjects = useMemo(
    () =>
      manifests.flatMap((isl) =>
        isl.projects.map((project) => ({ island: isl, project }))
      ),
    [manifests]
  );

  const selectedProject: ProjectItem | null = useMemo(() => {
    if (!selectedRef) return null;
    const isl = manifests.find((m) => m.id === selectedRef.islandId);
    return isl?.projects.find((p) => p.id === selectedRef.projectId) ?? null;
  }, [manifests, selectedRef]);

  const handleSelectProject = useCallback(
    (islandId: string, project: ProjectItem, ignoreDragGuard = false) => {
      if (!ignoreDragGuard && wasDragged()) return;
      const isl = manifests.find((m) => m.id === islandId);
      if (!isl) return;

      setActiveIslandId(islandId);
      setSelectedRef({ islandId, projectId: project.id });

      const worldX = isl.worldPos.x + project.cameraFocus.x;
      const worldY = isl.worldPos.y + project.cameraFocus.y;
      const isDesktop = window.innerWidth >= 768;
      // Offset slightly left on desktop so the right-side drawer doesn't cover the focused building
      const offsetScreenX = isDesktop ? -140 : 0;
      const offsetScreenY = isDesktop ? 0 : -130;
      flyTo(worldX, worldY, project.cameraFocus.zoom, offsetScreenX, offsetScreenY);
    },
    [flyTo, manifests, wasDragged]
  );

  const handleCloseDrawer = useCallback(() => {
    setSelectedRef(null);
  }, []);

  const handleSelectIsland = useCallback(
    (island: IslandManifest) => {
      setActiveIslandId(island.id);
      setSelectedRef(null);
      focusIsland(island);
    },
    [focusIsland]
  );

  const handleResetView = useCallback(() => {
    setSelectedRef(null);
    resetView();
  }, [resetView]);

  const stepSelection = useCallback(
    (delta: 1 | -1) => {
      if (allProjects.length === 0) return;
      const idx = selectedRef
        ? allProjects.findIndex(
            (item) =>
              item.island.id === selectedRef.islandId &&
              item.project.id === selectedRef.projectId
          )
        : -1;
      const nextIdx =
        idx === -1
          ? delta > 0
            ? 0
            : allProjects.length - 1
          : (idx + delta + allProjects.length) % allProjects.length;
      const next = allProjects[nextIdx];
      handleSelectProject(next.island.id, next.project, true);
    },
    [allProjects, handleSelectProject, selectedRef]
  );

  // Keyboard Accessibility (ArrowLeft / ArrowRight / Escape / R)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key === 'Escape') {
        if (selectedRef) handleCloseDrawer();
      } else if (e.key === 'ArrowRight' && !editMode) {
        stepSelection(1);
      } else if (e.key === 'ArrowLeft' && !editMode) {
        stepSelection(-1);
      } else if ((e.key === 'r' || e.key === 'R') && !editMode) {
        handleResetView();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editMode, handleCloseDrawer, handleResetView, selectedRef, stepSelection]);

  const toggleEditMode = useCallback(() => {
    setEditMode((prev) => {
      const next = !prev;
      const url = new URL(window.location.href);
      if (next) url.searchParams.set('edit', 'true');
      else url.searchParams.delete('edit');
      window.history.replaceState({}, '', url.toString());
      if (next) setSelectedRef(null);
      return next;
    });
  }, []);

  // Update active island manifest in memory during calibration
  const updateCalibratedManifest = useCallback(
    (updater: (prev: IslandManifest) => IslandManifest) => {
      setIslands((prev) =>
        prev.map((entry) =>
          entry.manifest.id === calibrator.islandId
            ? { ...entry, manifest: updater(entry.manifest) }
            : entry
        )
      );
    },
    [calibrator.islandId]
  );

  const handleCalibratorStageClick = useCallback(
    (x: number, y: number) => {
      if (wasDragged()) return;
      if (calibrator.tool === 'hitbox') {
        updateCalibratedManifest((prev) => ({
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === calibrator.targetProjectId
              ? { ...p, hitbox: [...p.hitbox, [x, y]] }
              : p
          ),
        }));
      } else if (calibrator.tool === 'pin') {
        updateCalibratedManifest((prev) => ({
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === calibrator.targetProjectId
              ? { ...p, pinAnchor: { x, y } }
              : p
          ),
        }));
      } else if (calibrator.tool === 'focus') {
        updateCalibratedManifest((prev) => ({
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === calibrator.targetProjectId
              ? { ...p, cameraFocus: { ...p.cameraFocus, x, y } }
              : p
          ),
        }));
      } else if (calibrator.tool === 'conveyor') {
        updateCalibratedManifest((prev) => ({
          ...prev,
          conveyors: prev.conveyors.map((c) =>
            c.id === calibrator.targetConveyorId
              ? { ...c, points: [...c.points, [x, y]] }
              : c
          ),
        }));
      }
    },
    [calibrator.targetConveyorId, calibrator.targetProjectId, calibrator.tool, updateCalibratedManifest, wasDragged]
  );

  const activeCalibratedManifest = useMemo(
    () => manifests.find((m) => m.id === calibrator.islandId) ?? manifests[0] ?? null,
    [calibrator.islandId, manifests]
  );

  if (loadError) {
    return (
      <main className="flex h-full w-full items-center justify-center bg-sky-50 p-6">
        <div className="max-w-md rounded-2xl border-2 border-rose-300 bg-white p-6 text-center shadow-lg">
          <h1 className="font-display text-lg font-bold text-slate-900">
            Could not load Skyworks world
          </h1>
          <p className="mt-2 text-sm text-slate-600">{loadError}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="relative h-full w-full overflow-hidden">
      <WorldCanvas
        islands={islands}
        connectors={connectors}
        camera={camera}
        viewportRef={viewportRef}
        hoveredProjectId={hoveredProjectId}
        selectedProjectId={selectedRef?.projectId ?? null}
        editMode={editMode}
        onHoverProject={setHoveredProjectId}
        onSelectProject={handleSelectProject}
        onBackgroundClick={() => {
          if (!wasDragged() && selectedRef) {
            handleCloseDrawer();
          }
        }}
        handlers={handlers}
      >
        {editMode && activeCalibratedManifest && (
          <CalibratorStageOverlay
            manifest={activeCalibratedManifest}
            state={calibrator}
            onStageClick={handleCalibratorStageClick}
            onCursorMove={(x, y) =>
              setCalibrator((prev) => ({ ...prev, cursorPos: { x, y } }))
            }
            onCursorLeave={() =>
              setCalibrator((prev) => ({ ...prev, cursorPos: null }))
            }
          />
        )}
      </WorldCanvas>

      <HudDock
        islands={manifests}
        activeIslandId={activeIslandId}
        selectedProjectId={selectedRef?.projectId ?? null}
        hoveredProjectId={hoveredProjectId}
        editMode={editMode}
        showCalibratorButton={isLocalhost() || editMode}
        zoomPercent={Math.round(camera.zoom * 100)}
        onSelectIsland={handleSelectIsland}
        onSelectProject={(islandId, project) =>
          handleSelectProject(islandId, project, true)
        }
        onHoverProject={setHoveredProjectId}
        onZoomIn={() => zoomBy(1.2)}
        onZoomOut={() => zoomBy(1 / 1.2)}
        onResetView={handleResetView}
        onToggleEditMode={toggleEditMode}
      />

      {!editMode && (
        <ProjectDrawer
          project={selectedProject}
          onClose={handleCloseDrawer}
          onPrev={() => stepSelection(-1)}
          onNext={() => stepSelection(1)}
        />
      )}

      {editMode && activeCalibratedManifest && (
        <CalibratorPanel
          manifest={activeCalibratedManifest}
          state={calibrator}
          onChangeState={(patch) => setCalibrator((prev) => ({ ...prev, ...patch }))}
          onUpdateManifest={updateCalibratedManifest}
        />
      )}
    </main>
  );
}

export default App;
