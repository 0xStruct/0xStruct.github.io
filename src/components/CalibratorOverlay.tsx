import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  MapPin,
  Pentagon,
  Route,
  Target,
  Trash2,
  Undo2,
} from 'lucide-react';
import type { IslandManifest, Point2D } from '../types/ecosystem';
import { pointsToSvgString } from '../lib/geometry';

export type CalibratorTool = 'hitbox' | 'pin' | 'focus' | 'conveyor';

export interface CalibratorState {
  islandId: string;
  tool: CalibratorTool;
  targetProjectId: string;
  targetConveyorId: string;
  cursorPos: { x: number; y: number } | null;
}

interface CalibratorStageOverlayProps {
  manifest: IslandManifest;
  state: CalibratorState;
  onStageClick: (x: number, y: number) => void;
  onCursorMove: (x: number, y: number) => void;
  onCursorLeave: () => void;
}

/**
 * World-space SVG overlay rendered inside <WorldCanvas> during ?edit=true.
 * Captures clicks in exact 1600x900 island-local coordinates.
 */
export const CalibratorStageOverlay: React.FC<CalibratorStageOverlayProps> = ({
  manifest,
  state,
  onStageClick,
  onCursorMove,
  onCursorLeave,
}) => {
  const { w, h } = manifest.size;

  const getLocalPoint = (e: React.MouseEvent<SVGSVGElement>): { x: number; y: number } => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * w);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * h);
    return { x, y };
  };

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      style={{
        position: 'absolute',
        left: manifest.worldPos.x,
        top: manifest.worldPos.y,
      }}
      className="cursor-crosshair"
      onClick={(e) => {
        e.stopPropagation();
        const pt = getLocalPoint(e);
        onStageClick(pt.x, pt.y);
      }}
      onMouseMove={(e) => {
        const pt = getLocalPoint(e);
        onCursorMove(pt.x, pt.y);
      }}
      onMouseLeave={onCursorLeave}
    >
      {/* Subtle 1600x900 frame outline */}
      <rect
        x="1"
        y="1"
        width={w - 2}
        height={h - 2}
        fill="none"
        stroke="#f59e0b"
        strokeWidth="2"
        strokeDasharray="10 8"
        opacity="0.7"
      />

      {/* All Project Hitboxes */}
      {manifest.projects.map((p) => {
        const isActive = state.tool === 'hitbox' && state.targetProjectId === p.id;
        return (
          <g key={`hb-${p.id}`}>
            {p.hitbox.length >= 2 && (
              <polygon
                points={pointsToSvgString(p.hitbox)}
                fill={isActive ? 'rgba(245, 158, 11, 0.25)' : 'rgba(56, 189, 248, 0.1)'}
                stroke={isActive ? '#f59e0b' : '#0284c7'}
                strokeWidth={isActive ? 3 : 1.5}
                strokeDasharray={isActive ? undefined : '5 5'}
              />
            )}
            {isActive &&
              p.hitbox.map(([x, y], idx) => (
                <g key={idx}>
                  <circle cx={x} cy={y} r="6" fill="#f59e0b" stroke="#1e293b" strokeWidth="2" />
                  <text
                    x={x + 9}
                    y={y - 6}
                    fontSize="12"
                    fontWeight="700"
                    fill="#1e293b"
                    stroke="#ffffff"
                    strokeWidth="3"
                    paintOrder="stroke"
                  >
                    {idx + 1}
                  </text>
                </g>
              ))}
          </g>
        );
      })}

      {/* All Conveyor Splines */}
      {manifest.conveyors.map((c) => {
        const isActive = state.tool === 'conveyor' && state.targetConveyorId === c.id;
        return (
          <g key={`cv-${c.id}`}>
            {c.points.length >= 2 && (
              <polyline
                points={pointsToSvgString(c.points)}
                fill="none"
                stroke={isActive ? '#10b981' : '#64748b'}
                strokeWidth={isActive ? 4 : 2}
                strokeDasharray={isActive ? '8 6' : '4 6'}
              />
            )}
            {c.points.map(([x, y], idx) => (
              <circle
                key={idx}
                cx={x}
                cy={y}
                r={isActive ? 6 : 4}
                fill={isActive ? '#10b981' : '#94a3b8'}
                stroke="#0f172a"
                strokeWidth="2"
              />
            ))}
          </g>
        );
      })}

      {/* Pin Anchors & Camera Focus Targets */}
      {manifest.projects.map((p) => {
        const isPinActive = state.tool === 'pin' && state.targetProjectId === p.id;
        const isFocusActive = state.tool === 'focus' && state.targetProjectId === p.id;
        return (
          <g key={`pt-${p.id}`}>
            <circle
              cx={p.pinAnchor.x}
              cy={p.pinAnchor.y}
              r={isPinActive ? 8 : 5}
              fill={isPinActive ? '#ec4899' : '#ffffff'}
              stroke="#1e293b"
              strokeWidth="2"
            />
            <text
              x={p.pinAnchor.x + 10}
              y={p.pinAnchor.y + 4}
              fontSize="12"
              fontWeight="700"
              fill="#0f172a"
              stroke="#ffffff"
              strokeWidth="3"
              paintOrder="stroke"
            >
              {p.name}
            </text>

            {isFocusActive && (
              <g>
                <circle
                  cx={p.cameraFocus.x}
                  cy={p.cameraFocus.y}
                  r="14"
                  fill="rgba(99, 102, 241, 0.2)"
                  stroke="#6366f1"
                  strokeWidth="2.5"
                />
                <line
                  x1={p.cameraFocus.x - 18}
                  y1={p.cameraFocus.y}
                  x2={p.cameraFocus.x + 18}
                  y2={p.cameraFocus.y}
                  stroke="#6366f1"
                  strokeWidth="2"
                />
                <line
                  x1={p.cameraFocus.x}
                  y1={p.cameraFocus.y - 18}
                  x2={p.cameraFocus.x}
                  y2={p.cameraFocus.y + 18}
                  stroke="#6366f1"
                  strokeWidth="2"
                />
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
};

interface CalibratorPanelProps {
  manifest: IslandManifest;
  state: CalibratorState;
  onChangeState: (patch: Partial<CalibratorState>) => void;
  onUpdateManifest: (updater: (prev: IslandManifest) => IslandManifest) => void;
}

/**
 * Floating Dev Calibrator studio panel (?edit=true).
 */
export const CalibratorPanel: React.FC<CalibratorPanelProps> = ({
  manifest,
  state,
  onChangeState,
  onUpdateManifest,
}) => {
  const [copied, setCopied] = useState(false);

  const activeProject = manifest.projects.find((p) => p.id === state.targetProjectId);
  const activeConveyor = manifest.conveyors.find((c) => c.id === state.targetConveyorId);

  const handleUndo = () => {
    if (state.tool === 'hitbox' && activeProject) {
      onUpdateManifest((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === activeProject.id ? { ...p, hitbox: p.hitbox.slice(0, -1) } : p
        ),
      }));
    } else if (state.tool === 'conveyor' && activeConveyor) {
      onUpdateManifest((prev) => ({
        ...prev,
        conveyors: prev.conveyors.map((c) =>
          c.id === activeConveyor.id ? { ...c, points: c.points.slice(0, -1) } : c
        ),
      }));
    }
  };

  const handleClear = () => {
    if (state.tool === 'hitbox' && activeProject) {
      onUpdateManifest((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === activeProject.id ? { ...p, hitbox: [] as Point2D[] } : p
        ),
      }));
    } else if (state.tool === 'conveyor' && activeConveyor) {
      onUpdateManifest((prev) => ({
        ...prev,
        conveyors: prev.conveyors.map((c) =>
          c.id === activeConveyor.id ? { ...c, points: [] as Point2D[] } : c
        ),
      }));
    }
  };

  const handleCopyJson = async () => {
    const text = JSON.stringify(manifest, null, 2);
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(manifest, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'manifest.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const tools: Array<{ id: CalibratorTool; label: string; icon: React.ReactNode }> = [
    { id: 'hitbox', label: 'Hitbox', icon: <Pentagon className="h-3.5 w-3.5" /> },
    { id: 'pin', label: 'Pin', icon: <MapPin className="h-3.5 w-3.5" /> },
    { id: 'focus', label: 'Focus', icon: <Target className="h-3.5 w-3.5" /> },
    { id: 'conveyor', label: 'Belt', icon: <Route className="h-3.5 w-3.5" /> },
  ];

  return (
    <aside className="fixed bottom-4 left-4 z-40 w-[330px] max-w-[calc(100vw-2rem)] rounded-2xl border-2 border-amber-500 bg-slate-900/95 p-4 text-slate-100 shadow-2xl backdrop-blur-md">
      <div className="flex items-center justify-between">
        <div>
          <span className="rounded bg-amber-400/20 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
            ?edit=true
          </span>
          <h2 className="mt-1 font-display text-sm font-bold">Visual Calibrator</h2>
        </div>
        <div className="rounded-lg bg-slate-800 px-2 py-1 font-mono text-[11px] text-sky-300">
          {state.cursorPos ? `${state.cursorPos.x}, ${state.cursorPos.y}` : '—, —'}
        </div>
      </div>

      {/* Tool Selector */}
      <div className="mt-3 grid grid-cols-4 gap-1 rounded-xl bg-slate-800 p-1">
        {tools.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onChangeState({ tool: t.id })}
            className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
              state.tool === t.id
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:bg-slate-700'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Target Selector */}
      <div className="mt-3">
        {state.tool !== 'conveyor' ? (
          <label className="block">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Target Project
            </span>
            <select
              value={state.targetProjectId}
              onChange={(e) => onChangeState({ targetProjectId: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-white focus:border-amber-400 focus:outline-none"
            >
              {manifest.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.hitbox.length} pts)
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label className="block">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Target Conveyor Belt
            </span>
            <select
              value={state.targetConveyorId}
              onChange={(e) => onChangeState({ targetConveyorId: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-white focus:border-amber-400 focus:outline-none"
            >
              {manifest.conveyors.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label ?? c.id} ({c.points.length} pts)
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {/* Tool-Specific Controls */}
      {state.tool === 'focus' && activeProject && (
        <div className="mt-3">
          <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
            <span>FOCUS ZOOM</span>
            <span className="text-sky-300">{activeProject.cameraFocus.zoom.toFixed(2)}×</span>
          </div>
          <input
            type="range"
            min="0.9"
            max="2.4"
            step="0.05"
            value={activeProject.cameraFocus.zoom}
            onChange={(e) => {
              const zoom = Number(e.target.value);
              onUpdateManifest((prev) => ({
                ...prev,
                projects: prev.projects.map((p) =>
                  p.id === activeProject.id
                    ? { ...p, cameraFocus: { ...p.cameraFocus, zoom } }
                    : p
                ),
              }));
            }}
            className="mt-1 w-full accent-amber-400"
          />
        </div>
      )}

      {state.tool === 'conveyor' && activeConveyor && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="block">
            <span className="font-mono text-[10px] text-slate-400">SPEED (SEC)</span>
            <input
              type="number"
              min="1"
              max="20"
              step="0.5"
              value={activeConveyor.speedSec}
              onChange={(e) => {
                const speedSec = Math.max(0.5, Number(e.target.value) || 5);
                onUpdateManifest((prev) => ({
                  ...prev,
                  conveyors: prev.conveyors.map((c) =>
                    c.id === activeConveyor.id ? { ...c, speedSec } : c
                  ),
                }));
              }}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 font-mono text-xs text-white"
            />
          </label>
          <label className="block">
            <span className="font-mono text-[10px] text-slate-400">CRATE COUNT</span>
            <input
              type="number"
              min="0"
              max="12"
              step="1"
              value={activeConveyor.count}
              onChange={(e) => {
                const count = Math.max(0, Number(e.target.value) || 0);
                onUpdateManifest((prev) => ({
                  ...prev,
                  conveyors: prev.conveyors.map((c) =>
                    c.id === activeConveyor.id ? { ...c, count } : c
                  ),
                }));
              }}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 font-mono text-xs text-white"
            />
          </label>
        </div>
      )}

      {/* Undo / Clear for Polygon & Polyline */}
      {(state.tool === 'hitbox' || state.tool === 'conveyor') && (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={handleUndo}
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-slate-800 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo Point
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-rose-500/20 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/30"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        </div>
      )}

      <p className="mt-2.5 text-[11px] leading-snug text-slate-400">
        {state.tool === 'hitbox' && 'Click on the stage to trace polygon vertices for this project.'}
        {state.tool === 'pin' && 'Click anywhere on the stage to reposition the project pin.'}
        {state.tool === 'focus' && 'Click on the stage to set the camera focus center.'}
        {state.tool === 'conveyor' && 'Click along the belt centerline to trace crate waypoints.'}
      </p>

      {/* Export Manifest Actions */}
      <div className="mt-3 flex gap-2 border-t border-slate-800 pt-3">
        <button
          type="button"
          onClick={handleCopyJson}
          className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied!' : 'Copy JSON'}
        </button>
        <button
          type="button"
          onClick={handleDownloadJson}
          className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
        >
          <Download className="h-3.5 w-3.5" />
          manifest.json
        </button>
      </div>
    </aside>
  );
};
