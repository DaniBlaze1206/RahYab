import stopsData from "../data/stops.json";
import linesData from "../data/lines.json";

export const STOPS = stopsData;
export const STOP_MAP = new Map(STOPS.map((s) => [s.id, s]));

const WALK_METERS_PER_MIN = 75; // ~4.5 km/h
const BUS_AVG_METERS_PER_MIN = 420; // ~25 km/h urban average

export function distMeters(a, b) {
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

function offsetRightLatLng(lat, lng, bearing, meters) {
  if (!meters) return { lat, lng };
  const rad = (bearing * Math.PI) / 180;
  const east = Math.cos(rad) * meters;
  const north = -Math.sin(rad) * meters;
  return {
    lat: lat + north / 111320,
    lng: lng + east / (111320 * Math.cos((lat * Math.PI) / 180)),
  };
}

function buildCumulative(shape) {
  const cum = [0];
  for (let i = 1; i < shape.length; i++) {
    cum.push(cum[i - 1] + distMeters(shape[i - 1], shape[i]));
  }
  return cum;
}

function sampleAtDistance(shape, cum, target) {
  const last = shape.length - 1;
  if (target <= 0) {
    return {
      lat: shape[0][0],
      lng: shape[0][1],
      bearing: shape.length > 1 ? bearingDeg(shape[0], shape[1]) : 0,
    };
  }
  if (target >= cum[last]) {
    return {
      lat: shape[last][0],
      lng: shape[last][1],
      bearing: shape.length > 1 ? bearingDeg(shape[last - 1], shape[last]) : 0,
    };
  }
  for (let i = 1; i <= last; i++) {
    if (cum[i] >= target) {
      const span = cum[i] - cum[i - 1] || 1;
      const t = (target - cum[i - 1]) / span;
      return {
        lat: shape[i - 1][0] + (shape[i][0] - shape[i - 1][0]) * t,
        lng: shape[i - 1][1] + (shape[i][1] - shape[i - 1][1]) * t,
        bearing: bearingDeg(shape[i - 1], shape[i]),
      };
    }
  }
  return { lat: shape[last][0], lng: shape[last][1], bearing: 0 };
}

export const LINES = linesData.map((line) => {
  const shape =
    Array.isArray(line.shape) && line.shape.length >= 2
      ? line.shape
      : line.stopIds
          .map((id) => STOP_MAP.get(id))
          .filter(Boolean)
          .map((s) => [s.lat, s.lng]);

  const cumDist = buildCumulative(shape);
  const totalLen = cumDist[cumDist.length - 1] || 1;

  const stopOffsets = new Map();
  let minIdx = 0;
  line.stopIds.forEach((id, sIdx) => {
    const st = STOP_MAP.get(id);
    if (!st) return;
    if (sIdx === 0) {
      stopOffsets.set(id, 0);
      return;
    }
    if (sIdx === line.stopIds.length - 1) {
      stopOffsets.set(id, totalLen);
      return;
    }
    let bestIdx = minIdx;
    let bestDist = Infinity;
    for (let i = minIdx; i < shape.length; i++) {
      const d = distMeters([st.lat, st.lng], shape[i]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    minIdx = bestIdx;
    stopOffsets.set(id, cumDist[bestIdx]);
  });

  return { ...line, shape, cumDist, totalLen, stopOffsets };
});

export const LINE_MAP = new Map(LINES.map((l) => [l.id, l]));

export function sliceLineShape(line, fromStopId, toStopId) {
  const fromDist = line.stopOffsets.get(fromStopId) ?? 0;
  const toDist = line.stopOffsets.get(toStopId) ?? line.totalLen;
  const startPt = sampleAtDistance(line.shape, line.cumDist, fromDist);
  const endPt = sampleAtDistance(line.shape, line.cumDist, toDist);

  const pts = [[startPt.lat, startPt.lng]];
  for (let i = 0; i < line.shape.length; i++) {
    if (line.cumDist[i] > fromDist && line.cumDist[i] < toDist) {
      pts.push(line.shape[i]);
    }
  }
  pts.push([endPt.lat, endPt.lng]);
  return pts;
}

export function createSimulatedBusProvider() {
  const groups = [...new Set(LINES.map((l) => l.routeGroup))];
  const occupancies = ["empty", "normal", "normal", "full"];
  const internal = [];
  let busCounter = 101;

  groups.forEach((group, gIdx) => {
    const outLine = LINES.find(
      (l) => l.routeGroup === group && l.direction === "رفت",
    );
    const inLine = LINES.find(
      (l) => l.routeGroup === group && l.direction === "برگشت",
    );
    if (!outLine || !inLine) return;

    const seeds = [
      { line: outLine, frac: 0.08 + gIdx * 0.03, occ: occupancies[gIdx % 4] },
      { line: outLine, frac: 0.56, occ: occupancies[(gIdx + 1) % 4] },
      {
        line: inLine,
        frac: 0.3 + gIdx * 0.04,
        occ: occupancies[(gIdx + 2) % 4],
      },
    ];

    seeds.forEach((seed) => {
      const id = `BUS-${busCounter++}`;
      internal.push({
        id,
        routeGroup: group,
        outLineId: outLine.id,
        inLineId: inLine.id,
        lineId: seed.line.id,
        distAlong: seed.line.totalLen * seed.frac,
        baseSpeedKmh: 24 + (busCounter % 9),
        speedKmh: 26,
        status: "en_route",
        dwellTicks: 0,
        lastPassedStopIdx: 0,
        occupancy: seed.occ,
        delayMin: 0,
        source: "simulated",
      });
    });
  });

  const toPublicState = (b) => {
    const line = LINE_MAP.get(b.lineId);
    const pos = sampleAtDistance(line.shape, line.cumDist, b.distAlong);

    const oppLine = LINES.find(
      (l) => l.routeGroup === line.routeGroup && l.direction !== line.direction,
    );
    let minOppDist = Infinity;
    if (oppLine) {
      for (const pt of oppLine.shape) {
        const d = distMeters([pos.lat, pos.lng], pt);
        if (d < minOppDist) minOppDist = d;
      }
    }
    const sharedFactor = Math.max(0, Math.min(1, (9 - minOppDist) / 6));
    const lanePos = offsetRightLatLng(
      pos.lat,
      pos.lng,
      pos.bearing,
      sharedFactor * 3.2,
    );

    let passedCount = 0;
    let nextStopId = line.stopIds[line.stopIds.length - 1];
    for (let i = 0; i < line.stopIds.length; i++) {
      const off = line.stopOffsets.get(line.stopIds[i]) ?? 0;
      if (b.distAlong >= off - 25) {
        passedCount = i + 1;
      } else {
        nextStopId = line.stopIds[i];
        break;
      }
    }

    return {
      id: b.id,
      lineId: b.lineId,
      routeGroup: line.routeGroup,
      color: line.color,
      lat: lanePos.lat,
      lng: lanePos.lng,
      bearing: pos.bearing,
      distAlong: b.distAlong,
      speedKmh: b.status === "en_route" ? Math.round(b.speedKmh) : 0,
      status: b.status,
      occupancy: b.occupancy,
      delayMin: b.delayMin,
      nextStopId,
      passedStopIds: line.stopIds.slice(0, passedCount),
      source: b.source,
      updatedAt: Date.now(),
    };
  };

  let listeners = [];
  const emit = () => {
    const snapshot = internal.map(toPublicState);
    listeners.forEach((cb) => cb(snapshot));
  };

  const TICK_SEC = 0.5;
  const timer = setInterval(() => {
    internal.forEach((b) => {
      const line = LINE_MAP.get(b.lineId);

      if (b.dwellTicks > 0) {
        b.dwellTicks -= 1;
        if (b.dwellTicks === 0) {
          if (b.status === "at_terminal") {
            b.lineId = b.lineId === b.outLineId ? b.inLineId : b.outLineId;
            b.distAlong = 0;
            b.lastPassedStopIdx = 0;
          }
          b.status = "en_route";
        }
        return;
      }

      const effectiveKmh =
        b.delayMin > 0 ? Math.max(9, b.baseSpeedKmh - 14) : b.baseSpeedKmh;
      const jitter =
        (Math.sin(Date.now() / 4000 + b.distAlong / 120) + 1) * 2.5;
      b.speedKmh = effectiveKmh + jitter;

      const stepMeters = ((b.speedKmh * 1000) / 3600) * TICK_SEC;
      const prevDist = b.distAlong;
      b.distAlong += stepMeters;

      for (let i = 1; i < line.stopIds.length - 1; i++) {
        const stopOff = line.stopOffsets.get(line.stopIds[i]) ?? 0;
        if (
          prevDist < stopOff &&
          b.distAlong >= stopOff &&
          i > b.lastPassedStopIdx
        ) {
          b.distAlong = stopOff;
          b.lastPassedStopIdx = i;
          b.status = "at_stop";
          b.dwellTicks = 8;
          return;
        }
      }

      if (b.distAlong >= line.totalLen) {
        b.distAlong = line.totalLen;
        b.status = "at_terminal";
        b.dwellTicks = 28;
      }
    });

    emit();
  }, TICK_SEC * 1000);

  return {
    subscribeBuses(cb) {
      listeners.push(cb);
      cb(internal.map(toPublicState));
      return () => {
        listeners = listeners.filter((fn) => fn !== cb);
      };
    },
    injectDelay(busId, extraMin = 4) {
      const found = internal.find((b) => b.id === busId);
      if (found) {
        found.delayMin += extraMin;
        emit();
      }
    },
    resetDelays() {
      internal.forEach((b) => {
        b.delayMin = 0;
      });
      emit();
    },
    stop() {
      clearInterval(timer);
      listeners = [];
    },
  };
}

function getArrivalsAtStop(line, stopId, buses, readyAtMin = 0) {
  const targetOffset = line.stopOffsets.get(stopId) ?? 0;

  const liveArrivals = buses
    .filter((b) => b.lineId === line.id && b.status !== "at_terminal")
    .map((b) => {
      const remaining = targetOffset - b.distAlong;
      if (remaining < -35) return null;
      const baseEta =
        Math.max(0.5, remaining / BUS_AVG_METERS_PER_MIN) + b.delayMin;
      return {
        bus: b,
        etaMin: Math.ceil(baseEta),
        catchable: baseEta >= readyAtMin - 0.3,
        isEstimated: false,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.etaMin - b.etaMin);

  const catchable = liveArrivals.filter((a) => a.catchable);
  const missed = liveArrivals.filter((a) => !a.catchable);

  if (catchable.length > 0) {
    const primary = catchable[0];
    const backupEta =
      catchable.length > 1
        ? catchable[1].etaMin
        : primary.etaMin + line.headwayMin;
    return {
      primary,
      missedBus: missed[0] || null,
      nextBusEtaMin: backupEta,
    };
  }

  const fallbackEta = Math.max(
    Math.ceil(readyAtMin) + 2,
    Math.round(line.headwayMin * 0.65) + Math.ceil(readyAtMin),
  );
  return {
    primary: {
      bus: null,
      etaMin: fallbackEta,
      catchable: true,
      isEstimated: true,
    },
    missedBus: missed[0] || null,
    nextBusEtaMin: fallbackEta + line.headwayMin,
  };
}

export function findBestRoute({
  origin,
  destination,
  buses,
  mode = "fastest",
}) {
  if (!origin || !destination) return null;

  const originPt = [origin.lat, origin.lng];
  const destPt = [destination.lat, destination.lng];
  const MAX_WALK_M = 1600;
  const MAX_TRANSFER_WALK_M = 350;

  const weights =
    mode === "least_walk"
      ? { walk: 4.5, transfer: 2 }
      : mode === "fewest_transfers"
        ? { walk: 1.5, transfer: 22 }
        : { walk: 1.4, transfer: 5 };

  const candidates = [];

  for (const line of LINES) {
    const lineStops = line.stopIds
      .map((id) => STOP_MAP.get(id))
      .filter(Boolean);
    for (let i = 0; i < lineStops.length - 1; i++) {
      const sStart = lineStops[i];
      const dStart = distMeters(originPt, [sStart.lat, sStart.lng]);
      if (dStart > MAX_WALK_M) continue;

      for (let j = i + 1; j < lineStops.length; j++) {
        const sEnd = lineStops[j];
        const dEnd = distMeters(destPt, [sEnd.lat, sEnd.lng]);
        if (dEnd > MAX_WALK_M) continue;

        const walkStartMin = Math.max(
          1,
          Math.round(dStart / WALK_METERS_PER_MIN),
        );
        const walkEndMin = Math.max(1, Math.round(dEnd / WALK_METERS_PER_MIN));
        const arr = getArrivalsAtStop(line, sStart.id, buses, walkStartMin);
        const waitMin = Math.max(0, arr.primary.etaMin - walkStartMin);

        const rideMeters =
          (line.stopOffsets.get(sEnd.id) ?? 0) -
          (line.stopOffsets.get(sStart.id) ?? 0);
        const rideMin = Math.max(
          2,
          Math.round(rideMeters / BUS_AVG_METERS_PER_MIN),
        );
        const totalMin = walkStartMin + waitMin + rideMin + walkEndMin;
        const totalWalkMin = walkStartMin + walkEndMin;

        const score = totalWalkMin * weights.walk + waitMin + rideMin;

        candidates.push({
          score,
          mode,
          transfers: 0,
          totalMinutes: totalMin,
          totalWalkMin,
          totalFareToman: line.fareToman,
          walkToStart: {
            meters: Math.round(dStart),
            minutes: walkStartMin,
            from: originPt,
            to: [sStart.lat, sStart.lng],
            stop: sStart,
          },
          walkFromEnd: {
            meters: Math.round(dEnd),
            minutes: walkEndMin,
            from: [sEnd.lat, sEnd.lng],
            to: destPt,
            stop: sEnd,
          },
          legs: [
            {
              line,
              boardStop: sStart,
              alightStop: sEnd,
              stopSlice: lineStops.slice(i, j + 1),
              shapeSlice: sliceLineShape(line, sStart.id, sEnd.id),
              rideMinutes: rideMin,
              waitMinutes: waitMin,
              primaryBus: arr.primary,
              missedBus: arr.missedBus,
              nextBusEtaMin: arr.nextBusEtaMin,
              transferWalk: null,
            },
          ],
        });
      }
    }
  }

  for (const l1 of LINES) {
    const s1List = l1.stopIds.map((id) => STOP_MAP.get(id)).filter(Boolean);
    for (let i = 0; i < s1List.length - 1; i++) {
      const board1 = s1List[i];
      const dStart = distMeters(originPt, [board1.lat, board1.lng]);
      if (dStart > MAX_WALK_M) continue;

      for (const l2 of LINES) {
        if (l2.routeGroup === l1.routeGroup) continue;
        const s2List = l2.stopIds.map((id) => STOP_MAP.get(id)).filter(Boolean);

        for (let t1 = i + 1; t1 < s1List.length; t1++) {
          const exit1 = s1List[t1];
          for (let t2 = 0; t2 < s2List.length - 1; t2++) {
            const board2 = s2List[t2];
            const transferDist =
              exit1.id === board2.id
                ? 0
                : distMeters([exit1.lat, exit1.lng], [board2.lat, board2.lng]);
            if (transferDist > MAX_TRANSFER_WALK_M) continue;

            for (let j = t2 + 1; j < s2List.length; j++) {
              const alight2 = s2List[j];
              const dEnd = distMeters(destPt, [alight2.lat, alight2.lng]);
              if (dEnd > MAX_WALK_M) continue;

              const walkStartMin = Math.max(
                1,
                Math.round(dStart / WALK_METERS_PER_MIN),
              );
              const transferWalkMin =
                transferDist === 0
                  ? 1
                  : Math.max(1, Math.round(transferDist / WALK_METERS_PER_MIN));
              const walkEndMin = Math.max(
                1,
                Math.round(dEnd / WALK_METERS_PER_MIN),
              );

              const arr1 = getArrivalsAtStop(
                l1,
                board1.id,
                buses,
                walkStartMin,
              );
              const wait1 = Math.max(0, arr1.primary.etaMin - walkStartMin);
              const ride1Meters =
                (l1.stopOffsets.get(exit1.id) ?? 0) -
                (l1.stopOffsets.get(board1.id) ?? 0);
              const ride1 = Math.max(
                2,
                Math.round(ride1Meters / BUS_AVG_METERS_PER_MIN),
              );

              const reachTransferAt =
                walkStartMin + wait1 + ride1 + transferWalkMin;
              const arr2 = getArrivalsAtStop(
                l2,
                board2.id,
                buses,
                reachTransferAt,
              );
              const wait2 = Math.max(0, arr2.primary.etaMin - reachTransferAt);
              const ride2Meters =
                (l2.stopOffsets.get(alight2.id) ?? 0) -
                (l2.stopOffsets.get(board2.id) ?? 0);
              const ride2 = Math.max(
                2,
                Math.round(ride2Meters / BUS_AVG_METERS_PER_MIN),
              );

              const totalMin = reachTransferAt + wait2 + ride2 + walkEndMin;
              const totalWalkMin = walkStartMin + transferWalkMin + walkEndMin;
              const score =
                totalWalkMin * weights.walk +
                wait1 +
                ride1 +
                wait2 +
                ride2 +
                weights.transfer;

              candidates.push({
                score,
                mode,
                transfers: 1,
                totalMinutes: totalMin,
                totalWalkMin,
                totalFareToman: l1.fareToman + l2.fareToman,
                walkToStart: {
                  meters: Math.round(dStart),
                  minutes: walkStartMin,
                  from: originPt,
                  to: [board1.lat, board1.lng],
                  stop: board1,
                },
                walkFromEnd: {
                  meters: Math.round(dEnd),
                  minutes: walkEndMin,
                  from: [alight2.lat, alight2.lng],
                  to: destPt,
                  stop: alight2,
                },
                legs: [
                  {
                    line: l1,
                    boardStop: board1,
                    alightStop: exit1,
                    stopSlice: s1List.slice(i, t1 + 1),
                    shapeSlice: sliceLineShape(l1, board1.id, exit1.id),
                    rideMinutes: ride1,
                    waitMinutes: wait1,
                    primaryBus: arr1.primary,
                    missedBus: arr1.missedBus,
                    nextBusEtaMin: arr1.nextBusEtaMin,
                    transferWalk: null,
                  },
                  {
                    line: l2,
                    boardStop: board2,
                    alightStop: alight2,
                    stopSlice: s2List.slice(t2, j + 1),
                    shapeSlice: sliceLineShape(l2, board2.id, alight2.id),
                    rideMinutes: ride2,
                    waitMinutes: wait2,
                    primaryBus: arr2.primary,
                    missedBus: arr2.missedBus,
                    nextBusEtaMin: arr2.nextBusEtaMin,
                    transferWalk: {
                      meters: Math.round(transferDist),
                      minutes: transferWalkMin,
                      from: [exit1.lat, exit1.lng],
                      to: [board2.lat, board2.lng],
                    },
                  },
                ],
              });
            }
          }
        }
      }
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.score - b.score);
  const best = candidates[0];

  const firstLine = best.legs[0].line;
  let closestStop = null;
  let closestDist = Infinity;
  for (const s of STOPS) {
    const d = distMeters(originPt, [s.lat, s.lng]);
    if (d < closestDist) {
      closestDist = d;
      closestStop = s;
    }
  }

  const ignoredNearbyStop =
    closestStop &&
    closestStop.id !== best.walkToStart.stop.id &&
    closestDist < best.walkToStart.meters - 15 &&
    !firstLine.stopIds.includes(closestStop.id)
      ? { stop: closestStop, meters: Math.round(closestDist) }
      : null;

  return { ...best, ignoredNearbyStop };
}
