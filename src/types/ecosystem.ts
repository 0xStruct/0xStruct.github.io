export type Point2D = [number, number];

export interface Vec2 {
  x: number;
  y: number;
}

export type HoverMotion = 'lift' | 'bob' | 'pulse' | 'none';

export type DockSide = 'NE' | 'SE' | 'SW' | 'NW';

export interface ProjectLinks {
  docs?: string;
  github?: string;
  demo?: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  tagline: string;
  status?: 'live' | 'beta' | 'core' | 'wip';
  badge?: string;
  description: string;
  sprite: string;
  hoverMotion: HoverMotion;
  pinAnchor: Vec2;
  cameraFocus: {
    x: number;
    y: number;
    zoom: number;
  };
  hitbox: Point2D[];
  links: ProjectLinks;
  highlights?: string[];
  highlightsTitle?: string;
  accentColor?: string;
}

export interface ConveyorTrack {
  id: string;
  label?: string;
  points: Point2D[];
  sprite: string;
  speedSec: number;
  count: number;
  crateSize?: number;
  /** Normalized progress t at which crate finishes fading in (default 0.08). */
  fadeInEndT?: number;
  /** Optional smooth opacity reduction after a normalized progress threshold (e.g. passing under an overhang/airship). */
  dimAfterTurn?: {
    fromT: number;
    opacity: number;
  };
}

export interface IslandEffect {
  id: string;
  type: 'scanner-beam' | 'steam-puff' | 'beacon' | 'character-speech';
  position: Vec2;
  color?: string;
  label?: string;
  sprite?: string;
  height?: number;
}

export interface IslandConnector {
  id: string;
  fromIsland: string;
  fromAnchor: DockSide;
  toIsland: string;
  toAnchor: DockSide;
  style: 'sky-bridge' | 'pipe' | 'airship-route';
}

export interface IslandManifest {
  id: string;
  name: string;
  subtitle?: string;
  worldPos: Vec2;
  size: {
    w: number;
    h: number;
  };
  baseImage: string;
  dockAnchors?: Partial<Record<DockSide, Vec2>>;
  projects: ProjectItem[];
  conveyors: ConveyorTrack[];
  effects?: IslandEffect[];
}

export interface WorldIndex {
  islands: string[];
  connectors?: IslandConnector[];
}

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
}
