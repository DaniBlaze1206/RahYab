import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.resolve("src/data");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const KML_LINES = [
  {
    idPrefix: "L1",
    routeGroup: "خط دانشگاه",
    nameOut: "خط دانشگاه - مدرس (دختران)",
    nameIn: "خط مدرس - دانشگاه (دختران)",
    color: "#2563EB",
    headwayMin: 10,
    firstBusOut: "06:45",
    lastBusOut: "19:30",
    firstBusIn: "07:00",
    lastBusIn: "20:00",
    stops: [
      { id: "S01", name: "ایستگاه دانشکده علوم", lat: 37.65705, lng: 44.9732 },
      { id: "S02", name: "ایستگاه سلف مرکزی", lat: 37.65705, lng: 44.97759 },
      { id: "S03", name: "ایستگاه دانشکده فنی", lat: 37.65769, lng: 44.98134 },
      {
        id: "S04",
        name: "ایستگاه دانشکده منابع",
        lat: 37.65266,
        lng: 44.98456,
      },
      { id: "S05", name: "ایستگاه خوابگاه کوثر", lat: 37.64871, lng: 44.98863 },
      { id: "S06", name: "ایستگاه دانشکده هنر", lat: 37.5842, lng: 45.05322 },
      { id: "S07", name: "ایستگاه پارک ساعت", lat: 37.5671, lng: 45.05935 },
      {
        id: "S08",
        name: "ایستگاه چهارراه دخانیات",
        lat: 37.56521,
        lng: 45.05755,
      },
      { id: "S09", name: "ایستگاه آخر: مدرس", lat: 37.55685, lng: 45.04978 },
    ],
  },
  {
    idPrefix: "L2",
    routeGroup: "خط بهداری",
    nameOut: "خط مدرس - بهداری (تا فلکه فردوسی)",
    nameIn: "خط بهداری - مدرس",
    color: "#C2185B",
    headwayMin: 10,
    firstBusOut: "06:30",
    lastBusOut: "21:30",
    firstBusIn: "06:45",
    lastBusIn: "21:45",
    stops: [
      { id: "S10", name: "ایستگاه مدرس", lat: 37.55533, lng: 45.0512 },
      { id: "S11", name: "ایستگاه عمار", lat: 37.55398, lng: 45.053 },
      {
        id: "S12",
        name: "ایستگاه چهارراه همافر",
        lat: 37.55222,
        lng: 45.05522,
      },
      { id: "S13", name: "ایستگاه مدرسه عصمت", lat: 37.55012, lng: 45.05757 },
      { id: "S14", name: "ایستگاه امینی", lat: 37.54503, lng: 45.06338 },
      {
        id: "S15",
        name: "ایستگاه ایالت (مسیر بهداری)",
        lat: 37.54356,
        lng: 45.06498,
      },
      { id: "S16", name: "ایستگاه کاشانی", lat: 37.53964, lng: 45.06973 },
      { id: "S17", name: "ایستگاه کاشانی ۲", lat: 37.53899, lng: 45.07056 },
      {
        id: "S18",
        name: "ایستگاه چهارراه دانشکده",
        lat: 37.53685,
        lng: 45.07314,
      },
      { id: "S19", name: "ایستگاه شیخ تپه", lat: 37.52963, lng: 45.07649 },
      { id: "S20", name: "ایستگاه شیخ تپه ۲", lat: 37.5226, lng: 45.07154 },
      { id: "S21", name: "ایستگاه فلکه بهداری", lat: 37.52056, lng: 45.07055 },
      { id: "S22", name: "ایستگاه فلکه فردوسی", lat: 37.51691, lng: 45.07141 },
    ],
  },
  {
    idPrefix: "L3",
    routeGroup: "خط ترمینال",
    nameOut: "خط ایالت - ترمینال",
    nameIn: "خط ترمینال - ایالت",
    color: "#059669",
    headwayMin: 12,
    firstBusOut: "06:30",
    lastBusOut: "22:00",
    firstBusIn: "06:45",
    lastBusIn: "22:15",
    stops: [
      {
        id: "S23",
        name: "ایستگاه ایالت (مسیر ترمینال)",
        lat: 37.54553,
        lng: 45.06687,
      },
      {
        id: "S24",
        name: "ایستگاه راسته طلافروشان",
        lat: 37.55134,
        lng: 45.07412,
      },
      { id: "S25", name: "ایستگاه مرکز", lat: 37.55316, lng: 45.07657 },
      { id: "S26", name: "ایستگاه طالقانی", lat: 37.55733, lng: 45.08162 },
      { id: "S27", name: "ایستگاه صمدزاده", lat: 37.56035, lng: 45.08557 },
      { id: "S28", name: "ایستگاه فلکه جیران", lat: 37.56216, lng: 45.08784 },
      { id: "S29", name: "ایستگاه هفت‌تیر", lat: 37.56263, lng: 45.09412 },
      { id: "S30", name: "ایستگاه ترمینال", lat: 37.56289, lng: 45.09767 },
    ],
  },
];

function distMeters(a, b) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function bearingDeg(a, b) {
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const dLng = toRad(b[1] - a[1]);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

function offsetRightByBearing(pt, bearing, meters) {
  const rad = (bearing * Math.PI) / 180;
  const east = Math.cos(rad) * meters;
  const north = -Math.sin(rad) * meters;
  return [
    Number((pt[0] + north / 111320).toFixed(5)),
    Number(
      (pt[1] + east / (111320 * Math.cos((pt[0] * Math.PI) / 180))).toFixed(5),
    ),
  ];
}

function polylineLength(pts) {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += distMeters(pts[i - 1], pts[i]);
  return total;
}

function cumulativeDistances(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + distMeters(pts[i - 1], pts[i]));
  }
  return cum;
}

function pointToSegmentDistMeters(p, a, b) {
  const cosLat = Math.cos((a[0] * Math.PI) / 180);
  const bx = (b[1] - a[1]) * 111320 * cosLat;
  const by = (b[0] - a[0]) * 111320;
  const px = (p[1] - a[1]) * 111320 * cosLat;
  const py = (p[0] - a[0]) * 111320;
  const lenSq = bx * bx + by * by;
  const t =
    lenSq > 0 ? Math.max(0, Math.min(1, (px * bx + py * by) / lenSq)) : 0;
  return Math.hypot(px - t * bx, py - t * by);
}

function distToPolyline(pt, poly) {
  let minD = Infinity;
  for (let i = 0; i < poly.length - 1; i++) {
    const d = pointToSegmentDistMeters(pt, poly[i], poly[i + 1]);
    if (d < minD) minD = d;
  }
  return minD;
}

function maxDistToPolyline(pts, refPoly) {
  let maxD = 0;
  for (const pt of pts) {
    const d = distToPolyline(pt, refPoly);
    if (d > maxD) maxD = d;
  }
  return maxD;
}

function subdivideStraight(a, b, stepMeters = 45) {
  const d = distMeters(a, b);
  const steps = Math.max(1, Math.ceil(d / stepMeters));
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push([
      Number((a[0] + (b[0] - a[0]) * t).toFixed(5)),
      Number((a[1] + (b[1] - a[1]) * t).toFixed(5)),
    ]);
  }
  return pts;
}

function offsetPointRight(pts, idx, meters) {
  const prev = pts[Math.max(0, idx - 1)];
  const curr = pts[idx];
  const next = pts[Math.min(pts.length - 1, idx + 1)];
  const cosLat = Math.cos((curr[0] * Math.PI) / 180);

  let vx = 0;
  let vy = 0;

  if (idx > 0) {
    const dx = (curr[1] - prev[1]) * 111320 * cosLat;
    const dy = (curr[0] - prev[0]) * 111320;
    const len = Math.hypot(dx, dy);
    if (len > 0.01) {
      vx += dx / len;
      vy += dy / len;
    }
  }
  if (idx < pts.length - 1) {
    const dx = (next[1] - curr[1]) * 111320 * cosLat;
    const dy = (next[0] - curr[0]) * 111320;
    const len = Math.hypot(dx, dy);
    if (len > 0.01) {
      vx += dx / len;
      vy += dy / len;
    }
  }

  const vLen = Math.hypot(vx, vy);
  if (vLen < 0.01) return curr;

  const rx = (vy / vLen) * meters;
  const ry = (-vx / vLen) * meters;

  return [
    Number((curr[0] + ry / 111320).toFixed(5)),
    Number((curr[1] + rx / (111320 * cosLat)).toFixed(5)),
  ];
}

// Shifts right ONLY where the opposite direction overlaps the same single centerline (0m on roundabouts & divided boulevards)
function adaptiveOffsetRight(pts, oppPts, maxMeters = 3.6) {
  if (pts.length < 2) return pts;
  return pts.map((pt, idx) => {
    const dOpp = distToPolyline(pt, oppPts);
    const sharedFactor = Math.max(0, Math.min(1, (8.5 - dOpp) / 5.5));
    if (sharedFactor <= 0.01) return pt;
    return offsetPointRight(pts, idx, sharedFactor * maxMeters);
  });
}

function nearestOnShape(targetPt, shape, minIdx = 0) {
  let bestIdx = minIdx;
  let bestDist = Infinity;
  for (let i = minIdx; i < shape.length; i++) {
    const d = distMeters(targetPt, shape[i]);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return { idx: bestIdx, dist: bestDist, pt: shape[bestIdx] };
}

// Cuts only true out-and-back U-turn/dead-end spikes without chopping real roundabout arcs
function removeHairpinSpikes(coords) {
  let pts = coords;
  for (let pass = 0; pass < 5; pass++) {
    if (pts.length < 4) break;
    const cum = cumulativeDistances(pts);
    const cleaned = [];
    let cutAny = false;
    for (let i = 0; i < pts.length; i++) {
      cleaned.push(pts[i]);
      let jumpTo = -1;
      for (let j = pts.length - 1; j >= i + 2; j--) {
        const pathDist = cum[j] - cum[i];
        if (pathDist > 900) continue;
        if (pathDist < 50) break;
        const straightDist = distMeters(pts[i], pts[j]);
        if (straightDist <= 28 && pathDist > straightDist * 3.6) {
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

function appendSegment(target, seg) {
  for (const pt of seg) {
    if (target.length > 0 && distMeters(target[target.length - 1], pt) < 4)
      continue;
    target.push(pt);
  }
}

async function fetchOsrmPair(a, b, bearingA = null, bearingB = null) {
  const attempts =
    bearingA !== null && bearingB !== null ? [75, 110, null] : [null];

  for (const tol of attempts) {
    const extra =
      tol !== null
        ? `&bearings=${bearingA},${tol};${bearingB},${tol}&radiuses=90;90`
        : "";
    const url =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${a[1]},${a[0]};${b[1]},${b[0]}` +
      `?overview=full&geometries=geojson&steps=true&continue_straight=true${extra}`;

    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "RahyabUrmiaDemo/1.0" },
      });
      const data = await res.json();
      if (
        data.code === "Ok" &&
        data.routes?.[0]?.geometry?.coordinates?.length >= 2
      ) {
        const route = data.routes[0];
        const hasRoundabout = (route.legs || []).some((leg) =>
          (leg.steps || []).some(
            (st) =>
              st.maneuver?.type === "roundabout" ||
              st.maneuver?.type === "rotary" ||
              st.maneuver?.type === "exit roundabout",
          ),
        );
        const shape = removeHairpinSpikes(
          route.geometry.coordinates.map(([lng, lat]) => [
            Number(lat.toFixed(5)),
            Number(lng.toFixed(5)),
          ]),
        );
        return { shape, len: polylineLength(shape), hasRoundabout };
      }
    } catch {
      // retry next fallback
    }
    await sleep(220);
  }
  return null;
}

function isCleanOutboundCandidate(cand, a, b, straight) {
  if (!cand || cand.shape.length < 2) return false;
  if (
    distMeters(a, cand.shape[0]) > 55 ||
    distMeters(b, cand.shape[cand.shape.length - 1]) > 55
  ) {
    return false;
  }

  const maxRatio = straight < 1500 ? (cand.hasRoundabout ? 1.32 : 1.18) : 1.35;
  if (cand.len > straight * maxRatio) return false;

  const maxAllowedDev =
    straight < 1500
      ? cand.hasRoundabout
        ? Math.max(95, straight * 0.22)
        : Math.min(90, Math.max(35, straight * 0.15))
      : 650;

  for (const pt of cand.shape) {
    if (pointToSegmentDistMeters(pt, a, b) > maxAllowedDev) return false;
  }
  return true;
}

async function routeOutboundSegment(stopA, stopB) {
  const a = [stopA.lat, stopA.lng];
  const b = [stopB.lat, stopB.lng];
  const straight = distMeters(a, b);
  if (straight < 25) return [a, b];

  const hdg = Math.round(bearingDeg(a, b)) % 360;
  const fwd = await fetchOsrmPair(a, b, hdg, hdg);
  await sleep(240);

  let best = isCleanOutboundCandidate(fwd, a, b, straight) ? fwd : null;

  if (!best || (!best.hasRoundabout && best.len > straight * 1.07)) {
    const rev = await fetchOsrmPair(b, a, (hdg + 180) % 360, (hdg + 180) % 360);
    await sleep(240);
    if (rev) {
      const flipped = {
        shape: [...rev.shape].reverse(),
        len: rev.len,
        hasRoundabout: rev.hasRoundabout,
      };
      if (
        isCleanOutboundCandidate(flipped, a, b, straight) &&
        (!best || flipped.len < best.len)
      ) {
        best = flipped;
      }
    }
  }

  if (best) {
    console.log(
      `    [OUT OSRM]     ${stopA.id} -> ${stopB.id} (${Math.round(straight)}m, ${(best.len / straight).toFixed(2)}x${best.hasRoundabout ? ", roundabout" : ""})`,
    );
    return best.shape;
  }

  console.log(
    `    [OUT STRAIGHT] ${stopA.id} -> ${stopB.id} (${Math.round(straight)}m)`,
  );
  return subdivideStraight(a, b, 45);
}

function getOutboundSliceReversed(outShape, stopFrom, stopTo) {
  const pFrom = nearestOnShape([stopFrom.lat, stopFrom.lng], outShape);
  const pTo = nearestOnShape([stopTo.lat, stopTo.lng], outShape);
  const lo = Math.min(pFrom.idx, pTo.idx);
  const hi = Math.max(pFrom.idx, pTo.idx);
  const slice = outShape.slice(lo, hi + 1);
  return pFrom.idx > pTo.idx ? slice.reverse() : slice;
}

// Routes RETURN legally in the true reverse direction (counter-clockwise around opposite half of roundabouts)
// while strictly locked inside the outbound corridor so it can never bleed onto another bus line.
async function buildReturnShape(revStops, outShape) {
  const outCum = cumulativeDistances(outShape);
  const stopOutIdx = revStops.map(
    (s) => nearestOnShape([s.lat, s.lng], outShape).idx,
  );

  const isCleanReturnCandidate = (cand, fromIdx, toIdx) => {
    if (!cand || cand.shape.length < 2) return false;
    const fromStop = revStops[fromIdx];
    const toStop = revStops[toIdx];
    const straight = distMeters(
      [fromStop.lat, fromStop.lng],
      [toStop.lat, toStop.lng],
    );
    const outSliceLen = Math.abs(
      outCum[stopOutIdx[fromIdx]] - outCum[stopOutIdx[toIdx]],
    );

    // Endpoints must stay near the actual stops (allows opposite side of a roundabout/boulevard)
    if (distMeters([fromStop.lat, fromStop.lng], cand.shape[0]) > 95)
      return false;
    if (
      distMeters([toStop.lat, toStop.lng], cand.shape[cand.shape.length - 1]) >
      95
    )
      return false;

    // Must stay locked inside the outbound corridor (allows opposite half of roundabouts, blocks cross-line detours)
    const maxCorridorDrift = straight < 2500 ? 135 : 220;
    if (maxDistToPolyline(cand.shape, outShape) > maxCorridorDrift)
      return false;

    // Prevent extra 360° roundabout loops or multi-block one-way detours
    const maxAllowedLen = Math.max(
      outSliceLen * 1.28 + 110,
      straight * 1.38 + 60,
    );
    if (cand.len > maxAllowedLen) return false;

    // If jumping over an intermediate stop (e.g. a pin sitting on the outbound edge of a roundabout),
    // the clean return route must still pass right across the street from it
    for (let k = fromIdx + 1; k < toIdx; k++) {
      const skipped = revStops[k];
      if (distToPolyline([skipped.lat, skipped.lng], cand.shape) > 105)
        return false;
    }

    return true;
  };

  const queryReturnHop = async (fromIdx, toIdx) => {
    const aStop = revStops[fromIdx];
    const bStop = revStops[toIdx];
    const aRaw = [aStop.lat, aStop.lng];
    const bRaw = [bStop.lat, bStop.lng];

    const hdgA =
      Math.round(
        bearingDeg(aRaw, [
          revStops[Math.min(revStops.length - 1, fromIdx + 1)].lat,
          revStops[Math.min(revStops.length - 1, fromIdx + 1)].lng,
        ]),
      ) % 360;
    const hdgB =
      Math.round(
        bearingDeg(
          [
            revStops[Math.max(0, toIdx - 1)].lat,
            revStops[Math.max(0, toIdx - 1)].lng,
          ],
          bRaw,
        ),
      ) % 360;

    // Nudge query endpoints slightly onto the return carriageway side so OSRM snaps to the legal return lane
    const aShifted = offsetRightByBearing(aRaw, hdgA, 14);
    const bShifted = offsetRightByBearing(bRaw, hdgB, 14);

    const cand = await fetchOsrmPair(aShifted, bShifted, hdgA, hdgB);
    await sleep(240);
    if (isCleanReturnCandidate(cand, fromIdx, toIdx)) return cand;

    const candRaw = await fetchOsrmPair(aRaw, bRaw, hdgA, hdgB);
    await sleep(240);
    if (isCleanReturnCandidate(candRaw, fromIdx, toIdx)) return candRaw;

    return null;
  };

  const inShape = [];
  let i = 0;

  while (i < revStops.length - 1) {
    let accepted = null;
    let nextI = i + 1;

    // Try 2-hop first so pins sitting on the outbound edge of a roundabout never pull the return bus into the outbound arc
    if (i + 2 < revStops.length) {
      const hop2 = await queryReturnHop(i, i + 2);
      if (hop2) {
        accepted = hop2;
        nextI = i + 2;
        console.log(
          `    [IN  OSRM 2HOP] ${revStops[i].id} -> (${revStops[i + 1].id}) -> ${revStops[i + 2].id}${hop2.hasRoundabout ? " [roundabout clean]" : ""}`,
        );
      }
    }

    if (!accepted) {
      const hop1 = await queryReturnHop(i, i + 1);
      if (hop1) {
        accepted = hop1;
        nextI = i + 1;
        console.log(
          `    [IN  OSRM 1HOP] ${revStops[i].id} -> ${revStops[i + 1].id}${hop1.hasRoundabout ? " [roundabout clean]" : ""}`,
        );
      }
    }

    if (accepted) {
      appendSegment(inShape, accepted.shape);
    } else {
      const fallbackSlice = getOutboundSliceReversed(
        outShape,
        revStops[i],
        revStops[i + 1],
      );
      appendSegment(inShape, fallbackSlice);
      console.log(
        `    [IN  FALLBACK]  ${revStops[i].id} -> ${revStops[i + 1].id} (one-way street: mirrored corridor)`,
      );
    }

    i = nextI;
  }

  return removeHairpinSpikes(inShape);
}

// --- Main ---
const allStops = [];
const allLines = [];

for (const def of KML_LINES) {
  console.log(
    `\n=== ${def.idPrefix}: ${def.routeGroup} (${def.stops.length} stops) ===`,
  );

  const outStopIds = [];
  for (const s of def.stops) {
    outStopIds.push(s.id);
    allStops.push({
      id: s.id,
      name: s.name,
      lat: s.lat,
      lng: s.lng,
      isHub: false,
      sideHint: `مسیر رفت · ${def.routeGroup}`,
    });
  }

  // 1. Outbound legal road shape
  const rawOutShape = [];
  for (let i = 0; i < def.stops.length - 1; i++) {
    const seg = await routeOutboundSegment(def.stops[i], def.stops[i + 1]);
    appendSegment(rawOutShape, seg);
  }

  // 2. Independent legal return road shape (roundabout-safe & corridor-locked)
  const revStops = [...def.stops].reverse();
  const rawInShape = await buildReturnShape(revStops, rawOutShape);

  // 3. Separate lanes ONLY on shared single-centerline streets (0m offset on roundabouts & divided roads)
  const outShape = adaptiveOffsetRight(rawOutShape, rawInShape, 3.6);
  const inShape = adaptiveOffsetRight(rawInShape, rawOutShape, 3.6);

  // 4. Create paired opposite-side return stops strictly along the clean return road
  const inStopIds = [];
  let minIdx = 0;

  for (const s of revStops) {
    const proj = nearestOnShape([s.lat, s.lng], inShape, minIdx);
    minIdx = proj.idx;
    const oppCurb = offsetPointRight(inShape, proj.idx, 4.5);
    const retId = `${s.id}-R`;
    inStopIds.push(retId);
    allStops.push({
      id: retId,
      name: `${s.name.replace(/^ایستگاه آخر:\s*/, "ایستگاه ")} (برگشت)`,
      lat: oppCurb[0],
      lng: oppCurb[1],
      isHub: false,
      sideHint: `سمت مقابل خیابان · مسیر برگشت (${def.routeGroup})`,
    });
  }

  allLines.push({
    id: `${def.idPrefix}-OUT`,
    routeGroup: def.routeGroup,
    name: def.nameOut,
    color: def.color,
    direction: "رفت",
    headwayMin: def.headwayMin,
    firstBus: def.firstBusOut,
    lastBus: def.lastBusOut,
    fareToman: 5000,
    stopIds: outStopIds,
    shape: outShape,
  });

  allLines.push({
    id: `${def.idPrefix}-IN`,
    routeGroup: def.routeGroup,
    name: def.nameIn,
    color: def.color,
    direction: "برگشت",
    headwayMin: def.headwayMin,
    firstBus: def.firstBusIn,
    lastBus: def.lastBusIn,
    fareToman: 5000,
    stopIds: inStopIds,
    shape: inShape,
  });
}

// Mark transfer hubs (stops within 320m of another line)
const stopToGroup = new Map();
for (const l of allLines) {
  for (const id of l.stopIds) stopToGroup.set(id, l.routeGroup);
}
for (const a of allStops) {
  for (const b of allStops) {
    if (stopToGroup.get(a.id) === stopToGroup.get(b.id)) continue;
    if (distMeters([a.lat, a.lng], [b.lat, b.lng]) <= 320) {
      a.isHub = true;
      break;
    }
  }
}

const presets = [
  {
    id: "P1",
    label: "دانشکده فنی ← مدرس",
    badge: "مستقیم · خط دانشگاه",
    origin: { name: "نزدیک دانشکده فنی", lat: 37.6582, lng: 44.9806 },
    destination: { name: "ایستگاه مدرس", lat: 37.55685, lng: 45.04978 },
  },
  {
    id: "P2",
    label: "دانشکده فنی ← فلکه بهداری",
    badge: "۱ تعویض خط در مدرس",
    origin: { name: "دانشکده فنی دانشگاه ارومیه", lat: 37.6579, lng: 44.981 },
    destination: { name: "فلکه بهداری", lat: 37.52056, lng: 45.07055 },
  },
  {
    id: "P3",
    label: "فلکه فردوسی ← ترمینال",
    badge: "۱ تعویض خط در ایالت",
    origin: { name: "نزدیک فلکه فردوسی", lat: 37.5162, lng: 45.0721 },
    destination: {
      name: "پایانه مسافربری (ترمینال)",
      lat: 37.56289,
      lng: 45.09767,
    },
  },
];

fs.writeFileSync(
  path.join(DATA_DIR, "stops.json"),
  JSON.stringify(allStops, null, 2) + "\n",
);
fs.writeFileSync(
  path.join(DATA_DIR, "lines.json"),
  JSON.stringify(allLines, null, 2) + "\n",
);
fs.writeFileSync(
  path.join(DATA_DIR, "presets.json"),
  JSON.stringify(presets, null, 2) + "\n",
);

console.log(
  `\nDone! Rebuilt ${allStops.length} stops, ${allLines.length} legal routes (roundabout-safe), and ${presets.length} presets.`,
);
