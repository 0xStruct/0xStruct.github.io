import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Github,
  Globe,
  X,
} from 'lucide-react';
import type { ProjectItem } from '../types/ecosystem';

interface ProjectDrawerProps {
  project: ProjectItem | null;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

const statusStyles: Record<string, string> = {
  core: 'bg-sky-100 text-sky-800 border-sky-300',
  live: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  beta: 'bg-indigo-100 text-indigo-800 border-indigo-300',
  wip: 'bg-amber-100 text-amber-800 border-amber-300',
};

/**
 * Responsive detail drawer with fixed header & footer and a scrollable middle body:
 * - Desktop: Right-hand floating card.
 * - Mobile: Compact bottom sheet.
 */
export const ProjectDrawer: React.FC<ProjectDrawerProps> = ({
  project,
  onClose,
  onPrev,
  onNext,
}) => {
  if (!project) return null;

  const badgeStyle =
    statusStyles[project.status ?? 'core'] ?? statusStyles.core;

  return (
    <aside
      role="dialog"
      aria-label={`${project.name} details`}
      className="fixed inset-x-3 bottom-3.5 z-40 flex h-[360px] max-h-[54vh] flex-col overflow-hidden rounded-3xl border-2 border-slate-800/85 bg-white/95 shadow-[0_20px_50px_rgba(15,23,42,0.22)] backdrop-blur-xl md:inset-x-auto md:top-20 md:right-5 md:bottom-auto md:h-[450px] md:max-h-[calc(100vh-9.5rem)] md:w-[370px]"
    >
      {/* Fixed Header */}
      <div className="shrink-0 px-4 pt-3.5 pb-2.5 md:px-6 md:pt-5 md:pb-3">
        {/* Mobile drag indicator */}
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-slate-300 md:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-full ring-2 ring-slate-800/15"
                style={{ backgroundColor: project.accentColor ?? '#38bdf8' }}
              />
              <span
                className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${badgeStyle}`}
              >
                {project.badge ?? project.status ?? 'CORE'}
              </span>
            </div>
            <h2 className="mt-1.5 font-display text-xl font-bold tracking-tight text-slate-900 md:mt-2 md:text-2xl">
              {project.name}
            </h2>
            <p className="text-xs font-medium text-slate-500 md:text-sm">
              {project.tagline}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close project details"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-200 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Middle Body */}
      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y px-4 pt-1 pb-3 md:px-6 md:pt-1.5 md:pb-4">
        <p className="text-xs leading-relaxed text-slate-700 md:text-sm">
          {project.description}
        </p>

        {project.highlights && project.highlights.length > 0 && (
          <div className="mt-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 md:mt-4 md:p-3.5">
            <h3 className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500 md:text-[11px]">
              {project.highlightsTitle ?? 'Pipeline Capabilities'}
            </h3>
            <ul className="mt-2 space-y-1.5 md:mt-2.5 md:space-y-2">
              {project.highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2 text-xs font-medium text-slate-700"
                >
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Fixed Footer: Action Links + Compact Prev/Next Row */}
      <div className="shrink-0 border-t border-slate-200/70 bg-white/80 px-4 pt-3 pb-2.5 md:px-6 md:pt-3.5 md:pb-3">
        <div className="flex flex-wrap gap-2">
          {project.links.docs && (
            <a
              href={project.links.docs}
              target={project.links.docs.startsWith('http') ? '_blank' : undefined}
              rel={project.links.docs.startsWith('http') ? 'noreferrer' : undefined}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-slate-900 bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 md:px-3.5 md:py-2.5"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>
                {project.links.docs.startsWith('http')
                  ? project.links.docs.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
                  : 'Overview'}
              </span>
              {project.links.docs.startsWith('http') && (
                <ExternalLink className="h-3 w-3 opacity-60" />
              )}
            </a>
          )}
          {project.links.github && (
            <a
              href={project.links.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-slate-800/80 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 md:px-3.5 md:py-2.5"
            >
              <Github className="h-3.5 w-3.5" />
              <span>GitHub</span>
              <ExternalLink className="h-3 w-3 opacity-60" />
            </a>
          )}
        </div>

        {/* Compact Prev / Next Row */}
        <div className="mt-2 flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={onPrev}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>Prev</span>
          </button>
          <span className="font-mono text-[9px] text-slate-400">← / → · Esc</span>
          <button
            type="button"
            onClick={onNext}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <span>Next</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>
    </aside>
  );
};
