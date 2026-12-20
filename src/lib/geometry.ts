import type { Point2D, Vec2 } from '../types/ecosystem';

export interface PolylineMetrics {
  segmentLengths: number[];
  cumulativeLengths: number[];
  totalLength: number;
}

export function computePolylineMetrics(points: Point2D[]): PolylineMetrics {
  const segmentLengths: number[] = [];
  const cumulativeLengths: number[] = [0];
  let totalLength = 0;

  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const len = Math.hypot(x2 - x1, y2 - y1);
    segmentLengths.push(len);
    totalLength += len;
    cumulativeLengths.push(totalLength);
  }

  return { segmentLengths, cumulativeLengths, totalLength };
}

/**
 * Sample a point along a polyline at normalized progress t in [0, 1].
 */
export function samplePolyline(
  points: Point2D[],
  metrics: PolylineMetrics,
  t: number
): Vec2 {
  if (points.length === 0) return { x: 0, y: 0 };
  if (points.length === 1 || metrics.totalLength <= 0) {
    return { x: points[0][0], y: points[0][1] };
  }

  const clamped = ((t % 1) + 1) % 1;
  const targetDist = clamped * metrics.totalLength;

  for (let i = 0; i < metrics.segmentLengths.length; i++) {
    const startDist = metrics.cumulativeLengths[i];
    const endDist = metrics.cumulativeLengths[i + 1];
    if (targetDist <= endDist || i === metrics.segmentLengths.length - 1) {
      const segLen = metrics.segmentLengths[i];
      const localT = segLen > 0 ? (targetDist - startDist) / segLen : 0;
      const [x1, y1] = points[i];
      const [x2, y2] = points[i + 1];
      return {
        x: x1 + (x2 - x1) * localT,
        y: y1 + (y2 - y1) * localT,
      };
    }
  }

  const last = points[points.length - 1];
  return { x: last[0], y: last[1] };
}

export function pointsToSvgString(points: Point2D[]): string {
  return points.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`).join(' ');
}

export function resolveIslandAssetUrl(islandBasePath: string, relativePath: string): string {
  if (/^(https?:)?\/\//.test(relativePath) || relativePath.startsWith('data:')) {
    return relativePath;
  }
  const cleanBase = islandBasePath.replace(/\/$/, '');
  const cleanRel = relativePath.replace(/^\.\//, '');
  return `${cleanBase}/${cleanRel}`;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}
