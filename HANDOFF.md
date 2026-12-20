# Project Handoff: Interactive 2.5D Isometric Ecosystem Landing Page

## 1. Objective & Vision

Build a responsive, game-style 2.5D isometric landing page (desktop + mobile) where each project in the ecosystem is represented as an interactive structure on floating sky-islands.

- **Initial Scene (Island 01 — Core Pipeline):** An Airlock feeds packages onto a conveyor belt through FormalVM (a verification scanner), routing packs to Verified (loaded onto a Helium-filled Airship) or Reject paths.
- **Scalability Goal:** The architecture must scale cleanly to multiple projects and future floating islands without redrawing existing artwork or hardcoding pixel coordinates.

## 2. Current Artifacts & Status

- `skyworks_ecosystem.html` (Working Prototype + Dev Calibrator): Self-contained HTML/CSS/JS engine proving the locked `1600×900` virtual stage, GPU-accelerated pan/zoom camera, responsive mobile HUD dock, SVG polygon hitboxes, polyline crate animations, spotlight dimming, and a built-in Calibrator Mode that exports `manifest.json`.
- **Concept Art Direction:** Soft pastel 2.5D minimalist game aesthetic with 2:1 isometric projection, top-left warm lighting, and crisp dark-slate outlines.
- **Known Gaps Resolved by Spec:** Earlier tests over a flattened concept render showed misaligned hover polygons, static crates colliding with animated crates, and crates drifting off the belt. The production spec below eliminates all three via strict layer separation and visual calibration.

## 3. System Architecture & Technical Specs

### World & Coordinate System (Modular Archipelago)

- **Projection:** Locked 2:1 Isometric (`26.565°`).
- **Island Module Size:** Fixed logical coordinate space of `1600 × 900` per island (export raster art at 2× Retina: `3200 × 1800` WebP so mobile zoom stays sharp).
- **Multi-Island Layout:** Each island sits at a `(worldX, worldY)` offset in a shared pan/zoom world canvas, connected via standardized edge docking anchors (`NE`, `SE`, `SW`, `NW`) using sky-bridges, pipes, or airship routes.

### 4-Layer Visual Stack (Per Island)

1. **Layer 0 — Atmosphere:** CSS sky gradient + lightweight parallax drifting cloud assets.
2. **Layer 1 — Empty Base Deck (`base.webp`):** Floating platform, railings, under-pipes, empty conveyor tracks, and baked ambient/contact shadows. Must not contain moving crates, laser beams, or baked-in UI text (`SCANNING`, `VERIFIED`, `REJECT`).
3. **Layer 2 — Interactive Building Sprites (`*.webp`):** Transparent cutouts per project (`airlock.webp`, `formalvm.webp`, `airship.webp`, `helium.webp`) aligned to the `1600 × 900` frame. Hover outlines use CSS `filter: drop-shadow(...)` so outlines hug exact silhouettes, paired with subtle lift/bob animations.
4. **Layer 3 — Live Animations & Crisp DOM UI:**
   - Animated crate sprites (`crate-raw.webp`, `crate-verified.webp`, `crate-reject.webp`) following traced belt centerlines.
   - Lightweight SVG/CSS effects (scanner beam, steam puffs, beacons).
   - Crisp HTML/CSS project pins and status badges (never baked into raster art—keeps text sharp on Retina/mobile and accessible/SEO-friendly).

### Desktop vs. Mobile UX (Camera + HUD System)

- **Desktop:** Starts at full island overview. Supports drag-to-pan, scroll-to-zoom, hover tooltips + silhouette highlight, and click-to-open side drawer with background spotlight dimming.
- **Mobile:** Starts zoomed (~120–150%) so buildings are tappable. Supports one-finger pan and pinch-to-zoom, anchored by a bottom HUD dock with project pills (Airlock, FormalVM, Airship, etc.). Tapping a pill smoothly flies the camera to that building and opens a bottom sheet.

## 4. Data-Driven Directory & Manifest Schema

```text
/public/islands/
  /island-01-core/
    manifest.json
    base.webp
    sprites/
      airlock.webp
      helium.webp
      formalvm.webp
      airship.webp
      crate-raw.webp
      crate-verified.webp
      crate-reject.webp
  /island-02-expansion/
    manifest.json
    ...
```

### `manifest.json` Contract

```json
{
  "id": "island-01-core",
  "worldPos": { "x": 0, "y": 0 },
  "size": { "w": 1600, "h": 900 },
  "baseImage": "./base.webp",
  "projects": [
    {
      "id": "formalvm",
      "name": "FormalVM",
      "tagline": "Verification Scanner",
      "description": "...",
      "sprite": "./sprites/formalvm.webp",
      "hoverMotion": "lift",
      "pinAnchor": { "x": 790, "y": 465 },
      "cameraFocus": { "x": 790, "y": 550, "zoom": 1.6 },
      "hitbox": [[720, 560], [800, 520], [885, 570], [810, 630]],
      "links": { "docs": "/formalvm", "github": "" }
    }
  ],
  "conveyors": [
    {
      "id": "main-belt",
      "points": [[412, 585], [685, 692], [775, 645]],
      "sprite": "./sprites/crate-raw.webp",
      "speedSec": 6,
      "count": 4
    }
  ]
}
```

## 5. Implementation Roadmap

1. **Scaffold Production App:** Initialize the frontend repo (Vite + React + TypeScript + Tailwind) and port the core camera, stage, hit-testing, and polyline animation engine.
2. **Multi-Island World Renderer:** Upgrade the single-island stage into an array-driven `<WorldCanvas islands={manifests} />` supporting global `(worldX, worldY)` placement, inter-island connectors, and lazy-loading for off-screen islands.
3. **Keep Dev Calibrator Behind a Flag (`?edit=true`):** Preserve the visual calibration studio in development builds so new renders can be traced (hitboxes, pin anchors, conveyor splines) and saved directly back to `manifest.json`.
4. **Integrate Layered Art Assets:** Swap in the clean, empty-belt `base.webp` and transparent building/crate `.webp` cutouts for Island 01, then calibrate exact coordinates via `?edit=true`.
5. **Polish & Accessibility:**
   - Add keyboard navigation (`Tab` / arrow keys / `Esc`) and ARIA labels for all projects so the site is accessible without pointer/touch interaction.
   - Add smooth momentum/inertia to touch panning and clamp pan/zoom bounds to the active world bounding box.
   - Populate real project copy, status badges, and external links.
