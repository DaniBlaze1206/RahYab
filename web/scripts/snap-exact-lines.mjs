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
      {
        id: "S28",
        name: "ایستگاه فلکه جیران",
        lat: 37.56216,
        lng: 45.08784,
        skipReturn: true,
      },
      { id: "S29", name: "ایستگاه هفت‌تیر", lat: 37.56263, lng: 45.09412 },
      { id: "S30", name: "ایستگاه ترمینال", lat: 37.56289, lng: 45.09767 },
    ],
  },
];

const ROUTERS = {
  car: "https://router.project-osrm.org/route/v1/driving",
  bike: "https://routing.openstreetmap.de/routed-bike/route/v1/bike",
  foot: "https://routing.openstreetmap.de/routed-foot/route/v1/foot",
};

const FRONTAGE_RE = /کنارگذر|کندرو|service/i;
const ALLEY_RE = /کوچه|کوی|فرعی|بن[\s\u200c]*بست/i;

const stats = { car: 0, bike: 0, foot: 0, straight: 0, mirrored: 0 };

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

// Positive = right of travel bearing; negative = left of travel bearing
function offsetRightByBearing(pt, bearing, meters) {
  if (!meters) return pt;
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

function adaptiveOffsetRight(pts, oppPts, maxMeters = 2.2) {
  if (pts.length < 2) return pts;
  return pts.map((pt, idx) => {
    const dOpp = distToPolyline(pt, oppPts);
    const sharedFactor = Math.max(0, Math.min(1, (6.5 - dOpp) / 4.5));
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

function removeHairpinSpikes(coords) {
  let pts = coords;
  for (let pass = 0; pass < 6; pass++) {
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
        if (pathDist < 35) break;
        const straightDist = distMeters(pts[i], pts[j]);
        if (straightDist <= 32 && pathDist > straightDist * 3.0) {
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
    if (target.length > 0 && distMeters(target[target.length - 1], pt) < 3)
      continue;
    target.push(pt);
  }
}

async function fetchOsrmPair(
  profile,
  a,
  b,
  bearingA = null,
  bearingB = null,
  snapMode = "tight",
) {
  const baseUrl = ROUTERS[profile];
  let extra = "";

  if (profile === "car" && bearingA !== null && bearingB !== null) {
    if (snapMode === "tight") {
      extra = `&bearings=${bearingA},85;${bearingB},85&radiuses=120;120`;
    } else if (snapMode === "wide") {
      extra = `&bearings=${bearingA},85;${bearingB},85&radiuses=1500;1500`;
    }
  }

  const straightFlag = profile === "foot" ? "" : "&continue_straight=true";
  const url =
    `${baseUrl}/${a[1]},${a[0]};${b[1]},${b[0]}` +
    `?overview=full&geometries=geojson&steps=true${straightFlag}${extra}`;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "RahyabUrmiaDemo/1.0" },
      });
      if (res.status === 429 || res.status >= 500) {
        await sleep(800);
        continue;
      }
      const data = await res.json();
      if (
        data.code === "Ok" &&
        data.routes?.[0]?.geometry?.coordinates?.length >= 2
      ) {
        const route = data.routes[0];
        const steps = (route.legs || []).flatMap((leg) => leg.steps || []);
        const hasRoundabout = steps.some(
          (st) =>
            st.maneuver?.type === "roundabout" ||
            st.maneuver?.type === "rotary" ||
            st.maneuver?.type === "exit roundabout",
        );
        const pushingBike = steps.some((st) => st.mode === "pushing bike");

        let frontageMeters = 0;
        let alleyMeters = 0;
        let namedMeters = 0;
        for (const st of steps) {
          const name = (st.name || "").trim();
          const dist = st.distance || 0;
          if (dist < 12) continue;
          if (FRONTAGE_RE.test(name)) {
            frontageMeters += dist;
          } else if (ALLEY_RE.test(name)) {
            alleyMeters += dist;
          } else if (name) {
            namedMeters += dist;
          } else if (
            dist < 420 &&
            st.maneuver?.type !== "roundabout" &&
            st.maneuver?.type !== "rotary"
          ) {
            alleyMeters += dist * 0.25;
          }
        }

        const shape = removeHairpinSpikes(
          route.geometry.coordinates.map(([lng, lat]) => [
            Number(lat.toFixed(5)),
            Number(lng.toFixed(5)),
          ]),
        );
        return {
          ok: true,
          profile,
          snapMode,
          shape,
          len: polylineLength(shape),
          hasRoundabout,
          pushingBike,
          frontageMeters: Math.round(frontageMeters),
          alleyMeters: Math.round(alleyMeters),
          namedMeters: Math.round(namedMeters),
        };
      }
      return { ok: false, code: data.code || `HTTP_${res.status}` };
    } catch (err) {
      if (attempt === 1) return { ok: false, code: err?.name || "FETCH_ERR" };
      await sleep(600);
    }
  }
  return { ok: false, code: "RETRY_FAIL" };
}

async function buildShortConnector(fromPt, toPt) {
  const gap = distMeters(fromPt, toPt);
  if (gap <= 25) return [fromPt, toPt];

  for (const profile of ["foot", "bike"]) {
    const conn = await fetchOsrmPair(profile, fromPt, toPt, null, null, "free");
    await sleep(250);
    if (
      conn?.ok &&
      distMeters(fromPt, conn.shape[0]) <= 120 &&
      distMeters(toPt, conn.shape[conn.shape.length - 1]) <= 120 &&
      conn.len <= gap * 2.5 + 80
    ) {
      const merged = [fromPt];
      appendSegment(merged, conn.shape);
      appendSegment(merged, [toPt]);
      return merged;
    }
  }

  return subdivideStraight(fromPt, toPt, 45);
}

async function attachEndpointConnectors(
  shape,
  startPt,
  endPt,
  minGapToConnect = 30,
) {
  const result = [];

  if (distMeters(startPt, shape[0]) > minGapToConnect) {
    const startConn = await buildShortConnector(startPt, shape[0]);
    appendSegment(result, startConn);
  }

  appendSegment(result, shape);

  if (distMeters(shape[shape.length - 1], endPt) > minGapToConnect) {
    const endConn = await buildShortConnector(shape[shape.length - 1], endPt);
    appendSegment(result, endConn);
  }

  return removeHairpinSpikes(result);
}

function scoreOutboundCandidate(cand, a, b, isLongHighway) {
  const endSnap =
    distMeters(a, cand.shape[0]) +
    distMeters(b, cand.shape[cand.shape.length - 1]);
  const unnamedPenalty = isLongHighway
    ? Math.max(0, cand.len - cand.namedMeters) * 0.4
    : 0;
  const pushPenalty = cand.pushingBike ? 150 : 0;
  return (
    cand.len +
    endSnap * 1.1 +
    unnamedPenalty +
    pushPenalty +
    cand.frontageMeters * 18 +
    cand.alleyMeters * 10
  );
}

function checkRoadSegment(cand, a, b, straight) {
  if (!cand || !cand.ok || cand.shape.length < 2) {
    return { valid: false, reason: cand?.code || "NO_DATA" };
  }

  const isLongHighway = straight > 2500;
  const startSnap = distMeters(a, cand.shape[0]);
  const endSnap = distMeters(b, cand.shape[cand.shape.length - 1]);
  const maxEndSnap = isLongHighway
    ? Math.min(1650, straight * 0.2)
    : cand.profile === "car"
      ? 110
      : 180;

  if (startSnap > maxEndSnap || endSnap > maxEndSnap) {
    return {
      valid: false,
      reason: `SNAP(${Math.round(startSnap)}m/${Math.round(endSnap)}m)`,
    };
  }
  if (isLongHighway && cand.len < straight * 0.65) {
    return { valid: false, reason: `SHORT(${Math.round(cand.len)}m)` };
  }

  const maxRatio = isLongHighway
    ? 1.65
    : straight < 550
      ? cand.profile === "car"
        ? 1.7
        : 2.5
      : cand.profile === "car"
        ? cand.hasRoundabout
          ? 1.55
          : 1.48
        : 2.2;

  if (cand.len > straight * maxRatio + 60) {
    return {
      valid: false,
      reason: `RATIO(${(cand.len / straight).toFixed(2)}x)`,
    };
  }

  const maxAllowedDev = isLongHighway
    ? Math.max(1200, straight * 0.35)
    : Math.max(180, straight * 0.42);

  for (const pt of cand.shape) {
    const dev = pointToSegmentDistMeters(pt, a, b);
    if (dev > maxAllowedDev) {
      return { valid: false, reason: `DEV(${Math.round(dev)}m)` };
    }
  }
  return { valid: true };
}

async function routeOutboundSegment(stopA, stopB) {
  const a = [stopA.lat, stopA.lng];
  const b = [stopB.lat, stopB.lng];
  const straight = distMeters(a, b);
  if (straight < 20) return [a, b];

  const isLongHighway = straight > 2500;
  const hdg = Math.round(bearingDeg(a, b)) % 360;
  const revHdg = (hdg + 180) % 360;

  let best = null;
  const rejects = [];
  const consider = (cand, label) => {
    const chk = checkRoadSegment(cand, a, b, straight);
    if (!chk.valid) {
      rejects.push(`${label}:${chk.reason}`);
      return;
    }
    if (
      !best ||
      scoreOutboundCandidate(cand, a, b, isLongHighway) <
        scoreOutboundCandidate(best, a, b, isLongHighway)
    ) {
      best = cand;
    }
  };

  // 1. Tight directional car snap
  const carTight = await fetchOsrmPair("car", a, b, hdg, hdg, "tight");
  await sleep(240);
  consider(carTight, "carTight");

  // 2. Unconstrained car snap
  if (!best || best.frontageMeters > 15) {
    const carFree = await fetchOsrmPair("car", a, b, null, null, "free");
    await sleep(240);
    consider(carFree, "carFree");
  }

  // 3. Long highway probe (escapes gated campuses like Urmia University onto بلوار ابراهیم‌زاده)
  if (isLongHighway && (!best || best.namedMeters < best.len * 0.5)) {
    for (const shiftA of [-550, -850, -1150, 550]) {
      const aProbe = offsetRightByBearing(a, hdg, shiftA);
      const probe = await fetchOsrmPair("car", aProbe, b, hdg, hdg, "wide");
      await sleep(260);
      consider(probe, `carProbe(${shiftA})`);
      if (
        best &&
        best.namedMeters > best.len * 0.65 &&
        best.len < straight * 1.25
      )
        break;
    }
  }

  // 4. For city boulevards that snapped onto a white کنارگذر, nudge endpoints inward onto the yellow carriageway
  if (
    !isLongHighway &&
    (!best || best.frontageMeters > 15 || best.alleyMeters > 40)
  ) {
    const nudgePairs = [
      [-14, -14],
      [-22, -22],
      [0, -16],
      [-16, 0],
      [0, -24],
      [-24, 0],
      [14, 14],
    ];
    for (const [sA, sB] of nudgePairs) {
      const aNudge = offsetRightByBearing(a, hdg, sA);
      const bNudge = offsetRightByBearing(b, hdg, sB);
      const cand = await fetchOsrmPair(
        "car",
        aNudge,
        bNudge,
        hdg,
        hdg,
        "tight",
      );
      await sleep(240);
      consider(cand, "carNudge");
      if (best && best.frontageMeters === 0 && best.alleyMeters === 0) break;
    }
  }

  // 5. Reversed car check for one-way downtown streets
  if (
    !isLongHighway &&
    (!best ||
      best.frontageMeters > 15 ||
      (!best.hasRoundabout && best.len > straight * 1.12))
  ) {
    const carRev = await fetchOsrmPair("car", b, a, revHdg, revHdg, "tight");
    await sleep(240);
    if (carRev?.ok)
      consider({ ...carRev, shape: [...carRev.shape].reverse() }, "carRev");
  }

  // 6. Bike / Foot road fallback (for inner campus roads & bus-only downtown corridors)
  if (!best) {
    const bikeFwd = await fetchOsrmPair("bike", a, b, null, null, "free");
    await sleep(300);
    consider(bikeFwd, "bikeFwd");

    if (!best) {
      const bikeRev = await fetchOsrmPair("bike", b, a, null, null, "free");
      await sleep(300);
      if (bikeRev?.ok)
        consider(
          { ...bikeRev, shape: [...bikeRev.shape].reverse() },
          "bikeRev",
        );
    }

    if (!best) {
      const footFwd = await fetchOsrmPair("foot", a, b, null, null, "free");
      await sleep(300);
      consider(footFwd, "footFwd");
    }
  }

  if (best) {
    stats[best.profile] += 1;
    const finalShape = await attachEndpointConnectors(
      best.shape,
      a,
      b,
      isLongHighway ? 35 : 85,
    );
    const tag =
      best.frontageMeters > 0 ? `, کنارگذر:${best.frontageMeters}m` : "";
    console.log(
      `    [OUT ${best.profile.toUpperCase().padEnd(4)}/${best.snapMode.padEnd(5)}] ${stopA.id} -> ${stopB.id} (${Math.round(straight)}m, ${(best.len / straight).toFixed(2)}x${best.hasRoundabout ? ", roundabout" : ""}${tag})`,
    );
    return finalShape;
  }

  stats.straight += 1;
  console.warn(
    `    [OUT STRAIGHT!] ${stopA.id} -> ${stopB.id} (${Math.round(straight)}m) | ${rejects.slice(0, 6).join(", ")}`,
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

// Routes RETURN legally on yellow main roads & northbound highways (never white کنارگذر or alleys)
async function buildReturnShape(revStops, outShape) {
  const outCum = cumulativeDistances(outShape);
  const outProj = revStops.map((s) => nearestOnShape([s.lat, s.lng], outShape));

  const evaluateReturnCandidate = (cand, fromIdx, toIdx) => {
    if (!cand || !cand.ok || cand.shape.length < 2) return null;
    const fromStop = revStops[fromIdx];
    const toStop = revStops[toIdx];
    const straight = distMeters(
      [fromStop.lat, fromStop.lng],
      [toStop.lat, toStop.lng],
    );
    const isLongHighway = straight > 2500;
    const outSliceLen = Math.abs(
      outCum[outProj[fromIdx].idx] - outCum[outProj[toIdx].idx],
    );

    const maxEndSnap = isLongHighway ? Math.min(1650, straight * 0.2) : 110;
    const startSnap = distMeters([fromStop.lat, fromStop.lng], cand.shape[0]);
    const endSnap = distMeters(
      [toStop.lat, toStop.lng],
      cand.shape[cand.shape.length - 1],
    );
    if (startSnap > maxEndSnap || endSnap > maxEndSnap) return null;
    if (isLongHighway && cand.len < straight * 0.65) return null;

    const maxCorridorDrift = straight < 2000 ? 75 : 350;
    const maxDrift = maxDistToPolyline(cand.shape, outShape);
    if (maxDrift > maxCorridorDrift) return null;

    const maxAllowedLen = Math.max(
      outSliceLen * 1.28 + 120,
      straight * 1.55 + 80,
    );
    if (cand.len > maxAllowedLen) return null;

    for (let k = fromIdx + 1; k < toIdx; k++) {
      const skipped = revStops[k];
      if (distToPolyline([skipped.lat, skipped.lng], cand.shape) > 85)
        return null;
    }

    const score =
      cand.len +
      (startSnap + endSnap) * 1.1 +
      maxDrift * 3.5 +
      cand.frontageMeters * 18 +
      cand.alleyMeters * 10;

    return { ...cand, maxDrift, score };
  };

  const queryReturnHop = async (fromIdx, toIdx) => {
    const aBase = outProj[fromIdx].pt;
    const bBase = outProj[toIdx].pt;
    const straight = distMeters(aBase, bBase);
    const isLongHighway = straight > 2500;

    const hdgA =
      Math.round(
        bearingDeg(
          aBase,
          outProj[Math.min(outProj.length - 1, fromIdx + 1)].pt,
        ),
      ) % 360;
    const hdgB =
      Math.round(bearingDeg(outProj[Math.max(0, toIdx - 1)].pt, bBase)) % 360;

    let best = null;
    const consider = (cand) => {
      const scored = evaluateReturnCandidate(cand, fromIdx, toIdx);
      if (scored && (!best || scored.score < best.score)) {
        best = scored;
      }
    };

    for (const shiftM of [14, 20, 8, 26, 0]) {
      const aPt =
        shiftM > 0 ? offsetRightByBearing(aBase, hdgA, shiftM) : aBase;
      const bPt =
        shiftM > 0 ? offsetRightByBearing(bBase, hdgB, shiftM) : bBase;

      const cand = await fetchOsrmPair("car", aPt, bPt, hdgA, hdgB, "tight");
      await sleep(240);
      consider(cand);

      if (
        best &&
        best.maxDrift <= 42 &&
        best.frontageMeters === 0 &&
        best.alleyMeters === 0
      ) {
        break;
      }
    }

    // Long northbound highway probe (e.g. S06 -> S05 up بلوار ابراهیم‌زاده to Urmia University gate)
    if (isLongHighway && !best) {
      const aHighway = offsetRightByBearing(aBase, hdgA, 18);
      for (const shiftB of [18, 550, 850, 1150, -550]) {
        const bProbe = offsetRightByBearing(bBase, hdgB, shiftB);
        const probe = await fetchOsrmPair(
          "car",
          aHighway,
          bProbe,
          hdgA,
          hdgB,
          "wide",
        );
        await sleep(260);
        consider(probe);
        if (best && best.maxDrift <= 120) break;
      }
    }

    if (!best) {
      const aPt = offsetRightByBearing(aBase, hdgA, 14);
      const bPt = offsetRightByBearing(bBase, hdgB, 14);
      const bikeCand = await fetchOsrmPair(
        "bike",
        aPt,
        bPt,
        null,
        null,
        "free",
      );
      await sleep(280);
      if (bikeCand?.ok && !bikeCand.pushingBike) consider(bikeCand);
    }

    return best;
  };

  const inShape = [];
  let i = 0;

  while (i < revStops.length - 1) {
    let accepted = null;
    let nextI = i + 1;

    for (const step of [3, 2, 1]) {
      if (i + step >= revStops.length) continue;
      const hop = await queryReturnHop(i, i + step);
      if (!hop) continue;

      if (hop.frontageMeters === 0 && hop.alleyMeters === 0) {
        accepted = hop;
        nextI = i + step;
        break;
      }

      if (!accepted || hop.frontageMeters < accepted.frontageMeters) {
        accepted = hop;
        nextI = i + step;
      }
    }

    if (accepted) {
      const hopShape = await attachEndpointConnectors(
        accepted.shape,
        [revStops[i].lat, revStops[i].lng],
        [revStops[nextI].lat, revStops[nextI].lng],
        110,
      );
      appendSegment(inShape, hopShape);
      stats[accepted.profile] += 1;
      const tag =
        accepted.frontageMeters > 0
          ? `, کنارگذر:${accepted.frontageMeters}m`
          : "";
      console.log(
        `    [IN  ${accepted.profile.toUpperCase().padEnd(4)} ${nextI - i}HOP] ${revStops[i].id} -> ${revStops[nextI].id} (drift ${Math.round(accepted.maxDrift)}m${accepted.hasRoundabout ? ", roundabout clean" : ""}${tag})`,
      );
    } else {
      const fallbackSlice = getOutboundSliceReversed(
        outShape,
        revStops[i],
        revStops[i + 1],
      );
      appendSegment(inShape, fallbackSlice);
      stats.mirrored += 1;
      console.log(
        `    [IN  MIRROR]    ${revStops[i].id} -> ${revStops[i + 1].id} (one-way road mirrored)`,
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

  const rawOutShape = [];
  for (let i = 0; i < def.stops.length - 1; i++) {
    const seg = await routeOutboundSegment(def.stops[i], def.stops[i + 1]);
    appendSegment(rawOutShape, seg);
  }
  const cleanOutShape = removeHairpinSpikes(rawOutShape);

  const revStops = [...def.stops].reverse();
  const cleanInShape = await buildReturnShape(revStops, cleanOutShape);

  // Subtle 2.2m lane separation ONLY on single-centerline streets (0m on divided roads & roundabouts)
  const outShape = adaptiveOffsetRight(cleanOutShape, cleanInShape, 2.2);
  const inShape = adaptiveOffsetRight(cleanInShape, cleanOutShape, 2.2);

  // Paired opposite-side return stops strictly along the return curb
  const inStopIds = [];
  let minIdx = 0;

  for (const s of revStops) {
    const proj = nearestOnShape([s.lat, s.lng], inShape, minIdx);
    minIdx = proj.idx;
    if (s.skipReturn) continue;
    const oppCurb = offsetPointRight(inShape, proj.idx, 3.8);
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

// Refresh transfer hub flags (stops within 320m of another line)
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
    label: "کاشانی ← ترمینال",
    badge: "تست حالت برفی و ایستگاه اشتباه",
    origin: {
      name: "خیابان کاشانی (نزدیک کاشانی ۲)",
      lat: 37.53885,
      lng: 45.0707,
    },
    destination: {
      name: "پایانه مسافربری (ترمینال)",
      lat: 37.56289,
      lng: 45.09767,
    },
  },
  {
    id: "P4",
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

console.log("\n--- Road-Snapping Summary ---");
console.log(
  `OSRM Car: ${stats.car} | OSM Bike: ${stats.bike} | OSM Foot: ${stats.foot} | Mirrored 1-way: ${stats.mirrored} | Straight Fallbacks: ${stats.straight}`,
);
console.log(
  `Done! Saved ${allStops.length} stops and ${allLines.length} road-locked lines.`,
);
