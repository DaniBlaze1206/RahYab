import { distMeters } from "../engine/transitEngine";

const WALK_METERS_PER_MIN = 75; // ~4.5 km/h
const FOOT_OSRM_BASE =
  "https://routing.openstreetmap.de/routed-foot/route/v1/foot";
const walkCache = new Map();

function cacheKey(from, to) {
  return `${from[0].toFixed(5)},${from[1].toFixed(5)}->${to[0].toFixed(5)},${to[1].toFixed(5)}`;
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

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4500);

  try {
    const url =
      `${FOOT_OSRM_BASE}/${from[1]},${from[0]};${to[1]},${to[0]}` +
      `?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: controller.signal });
    const data = await res.json();

    const route = data?.code === "Ok" ? data.routes?.[0] : null;
    const rawCoords = route?.geometry?.coordinates;

    if (!rawCoords || rawCoords.length < 2) {
      return fallbackWalk(from, to);
    }

    // Reject broken detours inside unmapped campus/courtyard gaps
    if (route.distance > straight * 4.5 + 300) {
      return fallbackWalk(from, to);
    }

    const shape = rawCoords.map(([lng, lat]) => [
      Number(lat.toFixed(5)),
      Number(lng.toFixed(5)),
    ]);

    // Connect seamlessly to the exact origin/stop/destination pin if snapped off-curb
    if (distMeters(from, shape[0]) > 4) shape.unshift(from);
    if (distMeters(to, shape[shape.length - 1]) > 4) shape.push(to);

    const meters = Math.round(route.distance || straight);
    const result = {
      shape,
      meters,
      minutes: Math.max(1, Math.round(meters / WALK_METERS_PER_MIN)),
      isFallback: false,
    };

    walkCache.set(key, result);
    return result;
  } catch {
    return fallbackWalk(from, to);
  } finally {
    clearTimeout(timeoutId);
  }
}
