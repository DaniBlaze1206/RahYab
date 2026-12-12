import { distMeters } from "../engine/transitEngine";

const WALK_METERS_PER_MIN = 75; // ~4.5 km/h
const PROFILES = [
  "https://routing.openstreetmap.de/routed-foot/route/v1/foot",
  "https://routing.openstreetmap.de/routed-bike/route/v1/bike",
];
const walkCache = new Map();

function cacheKey(from, to) {
  return `${from[0].toFixed(5)},${from[1].toFixed(5)}->${to[0].toFixed(5)},${to[1].toFixed(5)}`;
}

function polylineLength(pts) {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += distMeters(pts[i - 1], pts[i]);
  return total;
}

function pointToSegmentProjection(p, a, b) {
  const cosLat = Math.cos((a[0] * Math.PI) / 180);
  const bx = (b[1] - a[1]) * 111320 * cosLat;
  const by = (b[0] - a[0]) * 111320;
  const px = (p[1] - a[1]) * 111320 * cosLat;
  const py = (p[0] - a[0]) * 111320;
  const lenSq = bx * bx + by * by;
  const t =
    lenSq > 0 ? Math.max(0, Math.min(1, (px * bx + py * by) / lenSq)) : 0;
  const dist = Math.hypot(px - t * bx, py - t * by);
  const pt = [
    Number((a[0] + (b[0] - a[0]) * t).toFixed(5)),
    Number((a[1] + (b[1] - a[1]) * t).toFixed(5)),
  ];
  return { pt, dist, t };
}

function projectOntoPolyline(target, pts) {
  let best = { segIdx: 0, t: 0, pt: pts[0], dist: Infinity };
  for (let i = 0; i < pts.length - 1; i++) {
    const proj = pointToSegmentProjection(target, pts[i], pts[i + 1]);
    if (proj.dist < best.dist) {
      best = { segIdx: i, t: proj.t, pt: proj.pt, dist: proj.dist };
    }
  }
  return best;
}

function removeWalkSpikes(coords) {
  let pts = coords;
  for (let pass = 0; pass < 4; pass++) {
    if (pts.length < 4) break;
    const cum = [0];
    for (let i = 1; i < pts.length; i++)
      cum.push(cum[i - 1] + distMeters(pts[i - 1], pts[i]));

    const cleaned = [];
    let cutAny = false;
    for (let i = 0; i < pts.length; i++) {
      cleaned.push(pts[i]);
      let jumpTo = -1;
      for (let j = pts.length - 1; j >= i + 2; j--) {
        const pathDist = cum[j] - cum[i];
        if (pathDist > 450) continue;
        if (pathDist < 25) break;
        const straight = distMeters(pts[i], pts[j]);
        if (straight <= 22 && pathDist > straight * 2.8) {
          jumpTo = j;
          break;
        }
      }
      if (jumpTo !== -1) {
        i = jumpTo - 1;
        cutAny = true;
      }
    }
    pts = cleaned;
    if (!cutAny) break;
  }
  return pts;
}

function fallbackWalk(from, to) {
  const meters = Math.round(distMeters(from, to));
  return {
    shape: [from, to],
    meters,
    minutes: Math.max(1, Math.round(meters / WALK_METERS_PER_MIN)),
    isFallback: true,
  };
}

function validateAndTrimWalk(rawShape, from, to, straight) {
  if (!rawShape || rawShape.length < 2) return null;

  const startProj = projectOntoPolyline(from, rawShape);
  const endProj = projectOntoPolyline(to, rawShape);

  // Reject if OSM snapped the campus point or stop far away onto a disconnected outer road
  const maxSnapDrift = Math.max(60, straight * 0.45);
  if (startProj.dist > maxSnapDrift || endProj.dist > maxSnapDrift) {
    return null;
  }

  // Reject inverted projections (common when tapping right across an unmapped courtyard)
  if (
    startProj.segIdx > endProj.segIdx ||
    (startProj.segIdx === endProj.segIdx && startProj.t >= endProj.t)
  ) {
    return null;
  }

  // Trim any overshoot hooks at the start and end
  const trimmed = [from];
  if (distMeters(from, startProj.pt) > 3) trimmed.push(startProj.pt);
  for (let i = startProj.segIdx + 1; i <= endProj.segIdx; i++) {
    if (distMeters(trimmed[trimmed.length - 1], rawShape[i]) > 3) {
      trimmed.push(rawShape[i]);
    }
  }
  if (distMeters(trimmed[trimmed.length - 1], endProj.pt) > 3)
    trimmed.push(endProj.pt);
  if (distMeters(trimmed[trimmed.length - 1], to) > 3) trimmed.push(to);

  const shape = removeWalkSpikes(trimmed);
  if (shape.length < 2) return null;

  const totalLen = polylineLength(shape);
  const maxAllowedLen = straight * 2.15 + 55;
  if (totalLen > maxAllowedLen) return null;

  // Block campus-perimeter detours that swing far sideways off the walking corridor
  const maxSideDrift = Math.max(75, straight * 0.48);
  for (const pt of shape) {
    if (pointToSegmentProjection(pt, from, to).dist > maxSideDrift) {
      return null;
    }
  }

  const meters = Math.round(totalLen);
  return {
    shape,
    meters,
    minutes: Math.max(1, Math.round(meters / WALK_METERS_PER_MIN)),
    isFallback: false,
  };
}

async function queryProfile(baseUrl, from, to) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3500);

  try {
    const url =
      `${baseUrl}/${from[1]},${from[0]};${to[1]},${to[0]}` +
      `?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: controller.signal });
    const data = await res.json();
    const rawCoords =
      data?.code === "Ok" ? data.routes?.[0]?.geometry?.coordinates : null;
    if (!rawCoords || rawCoords.length < 2) return null;

    return rawCoords.map(([lng, lat]) => [
      Number(lat.toFixed(5)),
      Number(lng.toFixed(5)),
    ]);
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function fetchWalkingRoute(from, to) {
  if (!from || !to) return null;

  const straight = distMeters(from, to);
  if (straight < 25) {
    return fallbackWalk(from, to);
  }

  const key = cacheKey(from, to);
  if (walkCache.has(key)) {
    return walkCache.get(key);
  }

  for (const baseUrl of PROFILES) {
    const rawShape = await queryProfile(baseUrl, from, to);
    const clean = validateAndTrimWalk(rawShape, from, to, straight);
    if (clean) {
      walkCache.set(key, clean);
      return clean;
    }
  }

  const direct = fallbackWalk(from, to);
  walkCache.set(key, direct);
  return direct;
}
