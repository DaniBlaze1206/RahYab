import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { Layers } from "lucide-react";
import { TILE_PROVIDERS } from "../services/tileLayers";
import { LINES, LINE_MAP, STOPS, distMeters } from "../engine/transitEngine";

const URMIA_CENTER = [37.5441, 45.0695];

function makeBusIcon(bus, isSelected) {
  const occColor =
    bus.occupancy === "full"
      ? "#EF4444"
      : bus.occupancy === "empty"
        ? "#10B981"
        : "#F59E0B";
  const shortNum = bus.routeGroup.replace("خط ", "");
  const ring = isSelected
    ? "box-shadow:0 0 0 4px rgba(37,99,235,0.35),0 4px 12px rgba(15,23,42,0.4);transform:scale(1.15);"
    : "box-shadow:0 3px 8px rgba(15,23,42,0.35);";
  const dim = bus.status === "at_terminal" ? "opacity:0.65;" : "";

  return L.divIcon({
    className: "",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `
      <div style="position:relative;width:34px;height:34px;display:flex;align-items:center;justify-content:center;${dim}">
        <div style="position:absolute;inset:0;transform:rotate(${Math.round(bus.bearing)}deg);pointer-events:none;">
          <div style="
            width:0;height:0;margin:-4px auto 0;
            border-left:5px solid transparent;
            border-right:5px solid transparent;
            border-bottom:8px solid ${bus.color};
          "></div>
        </div>
        <div style="
          width:26px;height:26px;border-radius:9999px;
          background:${bus.color};color:#fff;border:2px solid #fff;
          display:flex;align-items:center;justify-content:center;
          font-family:'Vazirmatn Variable',sans-serif;font-size:11px;font-weight:800;
          transition:transform 0.2s ease;${ring}
        ">${shortNum}</div>
        <span style="
          position:absolute;bottom:1px;right:1px;width:9px;height:9px;
          border-radius:9999px;background:${occColor};border:1.5px solid #fff;
        "></span>
      </div>`,
  });
}

function makePinIcon(label, bg) {
  return L.divIcon({
    className: "",
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    html: `<div style="
      width:32px;height:32px;border-radius:9999px;background:${bg};color:#fff;
      border:2.5px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,.35);
      display:flex;align-items:center;justify-content:center;
      font-family:'Vazirmatn Variable',sans-serif;font-size:10px;font-weight:800;
    ">${label}</div>`,
  });
}

function makeStepBadge(text, bg) {
  return L.divIcon({
    className: "",
    iconSize: [0, 0],
    iconAnchor: [0, 26],
    html: `<div style="
      transform:translateX(-50%);white-space:nowrap;
      display:inline-flex;align-items:center;gap:4px;
      padding:3px 9px;border-radius:9999px;
      background:${bg};color:#fff;border:2px solid #fff;
      box-shadow:0 3px 10px rgba(15,23,42,0.35);
      font-family:'Vazirmatn Variable',sans-serif;font-size:11px;font-weight:800;
      direction:rtl;
    ">${text}</div>`,
  });
}

function makeWalkBadge(text, bg = "rgba(15,23,42,0.92)") {
  return L.divIcon({
    className: "",
    iconSize: [0, 0],
    iconAnchor: [0, 10],
    html: `<div style="
      transform:translateX(-50%);white-space:nowrap;
      padding:2px 7px;border-radius:9999px;
      background:${bg};color:#fff;
      border:1.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.25);
      font-family:'Vazirmatn Variable',sans-serif;font-size:10px;font-weight:700;
      direction:rtl;
    ">${text}</div>`,
  });
}

function polylineMidPoint(pts) {
  if (!pts || pts.length === 0) return null;
  if (pts.length === 1) return pts[0];

  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + distMeters(pts[i - 1], pts[i]));
  }
  const half = cum[cum.length - 1] / 2;
  for (let i = 1; i < pts.length; i++) {
    if (cum[i] >= half) {
      const span = cum[i] - cum[i - 1] || 1;
      const t = (half - cum[i - 1]) / span;
      return [
        pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t,
        pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t,
      ];
    }
  }
  return pts[Math.floor(pts.length / 2)];
}

function drawWalkPolyline(layer, pts, color) {
  L.polyline(pts, {
    color: "#FFFFFF",
    weight: 7,
    opacity: 0.9,
    lineCap: "round",
    lineJoin: "round",
  }).addTo(layer);

  L.polyline(pts, {
    color,
    weight: 4,
    dashArray: "5 8",
    lineCap: "round",
    lineJoin: "round",
  }).addTo(layer);
}

function getDefaultStopStyle(stop) {
  const servingLines = LINES.filter((l) => l.stopIds.includes(stop.id));
  const ringColor = stop.isHub
    ? "#0F172A"
    : servingLines[0]?.color || "#334155";
  return {
    radius: stop.isHub ? 6.5 : 4.5,
    color: ringColor,
    weight: stop.isHub ? 2.5 : 1.8,
    fillColor: "#FFFFFF",
    fillOpacity: 1,
  };
}

export default function MapCanvas({
  buses,
  selectedBusId,
  onSelectBus,
  route,
  pickMode,
  onMapPick,
  userLocation,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const baseRoutesRef = useRef([]);
  const stopMarkersRef = useRef(new Map());
  const busMarkersRef = useRef(new Map());
  const busMetaRef = useRef(new Map());
  const routeLayerRef = useRef(null);
  const userLayerRef = useRef(null);
  const lastFitKeyRef = useRef(null);
  const routeRef = useRef(route);
  routeRef.current = route;

  const [providerIdx, setProviderIdx] = useState(0);
  const [styleMenuOpen, setStyleMenuOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const pickModeRef = useRef(pickMode);
  const onMapPickRef = useRef(onMapPick);
  const onSelectBusRef = useRef(onSelectBus);

  useEffect(() => {
    pickModeRef.current = pickMode;
  }, [pickMode]);
  useEffect(() => {
    onMapPickRef.current = onMapPick;
  }, [onMapPick]);
  useEffect(() => {
    onSelectBusRef.current = onSelectBus;
  }, [onSelectBus]);

  const routeKey = route
    ? [
        route.walkToStart.from.join(","),
        route.walkFromEnd.to.join(","),
        route.mode,
        route.legs
          .map((l) => `${l.line.id}:${l.boardStop.id}->${l.alightStop.id}`)
          .join("|"),
      ].join("||")
    : null;

  // Redraw walking polylines once street-snapped footpath arrives, without re-running fitBounds
  const walkShapeKey = route
    ? [
        route.walkToStart.shape?.length || 0,
        route.walkToStart.meters,
        route.legs[1]?.transferWalk?.shape?.length || 0,
        route.legs[1]?.transferWalk?.meters || 0,
        route.walkFromEnd.shape?.length || 0,
        route.walkFromEnd.meters,
      ].join(":")
    : "";

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: URMIA_CENTER,
      zoom: 13,
      zoomControl: false,
    });

    L.control.zoom({ position: "topleft" }).addTo(map);
    mapRef.current = map;

    map.on("click", (e) => {
      if (pickModeRef.current && onMapPickRef.current) {
        onMapPickRef.current({
          lat: Number(e.latlng.lat.toFixed(5)),
          lng: Number(e.latlng.lng.toFixed(5)),
        });
      } else if (onSelectBusRef.current) {
        onSelectBusRef.current(null);
      }
    });

    const basePolys = [];
    LINES.forEach((line) => {
      const poly = L.polyline(line.shape, {
        color: line.color,
        weight: 3.5,
        opacity: 0.72,
        lineJoin: "round",
      })
        .bindTooltip(`${line.name} (${line.direction})`, {
          sticky: true,
          direction: "top",
        })
        .addTo(map);
      basePolys.push(poly);
    });
    baseRoutesRef.current = basePolys;

    STOPS.forEach((stop) => {
      const servingLines = LINES.filter((l) => l.stopIds.includes(stop.id));
      const serving = servingLines
        .map(
          (l) =>
            `<span style="color:${l.color};font-weight:700">${l.routeGroup} (${l.direction})</span>`,
        )
        .join(" · ");

      const marker = L.circleMarker(
        [stop.lat, stop.lng],
        getDefaultStopStyle(stop),
      )
        .bindPopup(
          `<div dir="rtl" style="font-family:'Vazirmatn Variable',sans-serif;min-width:165px">
            <div style="font-weight:700;font-size:13px;margin-bottom:2px">${stop.name}</div>
            <div style="font-size:11px;color:#64748B;margin-bottom:4px">${stop.sideHint || "ایستگاه اتوبوس"}</div>
            <div style="font-size:11px">خطوط: ${serving}</div>
          </div>`,
        )
        .addTo(map);

      stopMarkersRef.current.set(stop.id, marker);
    });

    routeLayerRef.current = L.layerGroup().addTo(map);
    userLayerRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      stopMarkersRef.current.clear();
      busMarkersRef.current.clear();
      busMetaRef.current.clear();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const provider = TILE_PROVIDERS[providerIdx];
    if (!provider) return;

    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);

    let errors = 0;
    const opts = {
      attribution: provider.attribution,
      maxZoom: provider.maxZoom,
      referrerPolicy: "strict-origin-when-cross-origin",
    };
    if (provider.subdomains) opts.subdomains = provider.subdomains;

    const layer = L.tileLayer(provider.url, opts);
    layer.on("tileerror", () => {
      errors += 1;
      if (errors >= 4 && providerIdx < TILE_PROVIDERS.length - 1) {
        const nextIdx = providerIdx + 1;
        setToast(`تغییر خودکار نقشه به ${TILE_PROVIDERS[nextIdx].name}`);
        setTimeout(() => setToast(null), 3500);
        setProviderIdx(nextIdx);
      }
    });

    layer.addTo(map);
    tileLayerRef.current = layer;
  }, [providerIdx]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    buses.forEach((bus) => {
      const isSelected = bus.id === selectedBusId;
      const sig = `${isSelected}|${bus.status}|${bus.occupancy}|${bus.delayMin}|${Math.round(bus.bearing / 15)}`;
      let marker = busMarkersRef.current.get(bus.id);

      if (!marker) {
        marker = L.marker([bus.lat, bus.lng], {
          icon: makeBusIcon(bus, isSelected),
          zIndexOffset: isSelected ? 600 : 300,
        }).addTo(map);

        marker.on("click", (e) => {
          L.DomEvent.stopPropagation(e);
          if (onSelectBusRef.current) onSelectBusRef.current(bus.id);
        });

        busMarkersRef.current.set(bus.id, marker);
        busMetaRef.current.set(bus.id, sig);
      } else {
        marker.setLatLng([bus.lat, bus.lng]);
        if (busMetaRef.current.get(bus.id) !== sig) {
          marker.setIcon(makeBusIcon(bus, isSelected));
          marker.setZIndexOffset(isSelected ? 600 : 300);
          busMetaRef.current.set(bus.id, sig);
        }
      }
    });
  }, [buses, selectedBusId]);

  useEffect(() => {
    const selectedBus = buses.find((b) => b.id === selectedBusId);
    const activeLine = selectedBus ? LINE_MAP.get(selectedBus.lineId) : null;

    STOPS.forEach((stop) => {
      const marker = stopMarkersRef.current.get(stop.id);
      if (!marker) return;

      if (selectedBus && activeLine && activeLine.stopIds.includes(stop.id)) {
        if (stop.id === selectedBus.nextStopId) {
          marker.setStyle({
            radius: 10,
            color: "#0369A1",
            weight: 3,
            fillColor: "#38BDF8",
            fillOpacity: 1,
          });
          marker.bringToFront();
        } else if (selectedBus.passedStopIds.includes(stop.id)) {
          marker.setStyle({
            radius: 5,
            color: "#94A3B8",
            weight: 1.5,
            fillColor: "#E2E8F0",
            fillOpacity: 0.9,
          });
        } else {
          marker.setStyle({
            radius: 6.5,
            color: activeLine.color,
            weight: 2.5,
            fillColor: "#FFFFFF",
            fillOpacity: 1,
          });
        }
      } else {
        marker.setStyle(getDefaultStopStyle(stop));
      }
    });
  }, [buses, selectedBusId]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = routeLayerRef.current;
    const activeRoute = routeRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    baseRoutesRef.current.forEach((poly) =>
      poly.setStyle({
        opacity: routeKey ? 0.52 : 0.72,
        weight: 3.5,
      }),
    );

    if (!routeKey || !activeRoute) {
      lastFitKeyRef.current = null;
      return;
    }

    const boundsPts = [];

    // 1. On-foot route: origin -> boarding stop
    const startWalkPts =
      activeRoute.walkToStart.shape?.length >= 2
        ? activeRoute.walkToStart.shape
        : [activeRoute.walkToStart.from, activeRoute.walkToStart.to];

    drawWalkPolyline(layer, startWalkPts, "#0F172A");
    startWalkPts.forEach((p) => boundsPts.push(p));

    if (activeRoute.walkToStart.meters >= 20) {
      L.marker(polylineMidPoint(startWalkPts), {
        icon: makeWalkBadge(
          `پیاده ${activeRoute.walkToStart.minutes} د (${activeRoute.walkToStart.meters}م)`,
        ),
        interactive: false,
        zIndexOffset: 480,
      }).addTo(layer);
    }

    // 2. Active bus legs + on-foot transfer walk
    activeRoute.legs.forEach((leg, idx) => {
      L.polyline(leg.shapeSlice, {
        color: "#FFFFFF",
        weight: 10,
        opacity: 0.92,
        lineJoin: "round",
      }).addTo(layer);

      L.polyline(leg.shapeSlice, {
        color: leg.line.color,
        weight: 6,
        opacity: 1,
        lineJoin: "round",
      }).addTo(layer);

      leg.shapeSlice.forEach((p) => boundsPts.push(p));

      if (idx === 0) {
        L.marker([leg.boardStop.lat, leg.boardStop.lng], {
          icon: makeStepBadge(
            `سوار شدن: ${leg.line.routeGroup}`,
            leg.line.color,
          ),
          zIndexOffset: 540,
        })
          .bindTooltip(`ایستگاه سوار شدن: ${leg.boardStop.name}`, {
            direction: "bottom",
          })
          .addTo(layer);
      }

      if (idx === 1 && leg.transferWalk) {
        const prevLeg = activeRoute.legs[0];
        if (leg.transferWalk.meters > 0) {
          const xferPts =
            leg.transferWalk.shape?.length >= 2
              ? leg.transferWalk.shape
              : [leg.transferWalk.from, leg.transferWalk.to];

          drawWalkPolyline(layer, xferPts, "#D97706");
          xferPts.forEach((p) => boundsPts.push(p));

          if (leg.transferWalk.meters >= 30) {
            L.marker(polylineMidPoint(xferPts), {
              icon: makeWalkBadge(
                `پیاده تعویض خط ${leg.transferWalk.minutes} د (${leg.transferWalk.meters}م)`,
                "rgba(180,83,9,0.95)",
              ),
              interactive: false,
              zIndexOffset: 490,
            }).addTo(layer);
          }
        }
        L.marker(leg.transferWalk.to, {
          icon: makeStepBadge(
            `تعویض خط: ${prevLeg.line.routeGroup} ← ${leg.line.routeGroup}`,
            "#D97706",
          ),
          zIndexOffset: 560,
        })
          .bindTooltip(
            `در ${prevLeg.alightStop.name} پیاده شوید و سوار ${leg.line.routeGroup} در ${leg.boardStop.name} شوید`,
            { direction: "bottom" },
          )
          .addTo(layer);
      }
    });

    // 3. Final alighting stop badge
    const lastLeg = activeRoute.legs[activeRoute.legs.length - 1];
    L.marker([lastLeg.alightStop.lat, lastLeg.alightStop.lng], {
      icon: makeStepBadge(`پیاده شدن: ${lastLeg.alightStop.name}`, "#059669"),
      zIndexOffset: 540,
    }).addTo(layer);

    // 4. On-foot route: alighting stop -> destination
    const endWalkPts =
      activeRoute.walkFromEnd.shape?.length >= 2
        ? activeRoute.walkFromEnd.shape
        : [activeRoute.walkFromEnd.from, activeRoute.walkFromEnd.to];

    drawWalkPolyline(layer, endWalkPts, "#E11D48");
    endWalkPts.forEach((p) => boundsPts.push(p));

    if (activeRoute.walkFromEnd.meters >= 20) {
      L.marker(polylineMidPoint(endWalkPts), {
        icon: makeWalkBadge(
          `پیاده ${activeRoute.walkFromEnd.minutes} د (${activeRoute.walkFromEnd.meters}م)`,
          "rgba(190,18,60,0.92)",
        ),
        interactive: false,
        zIndexOffset: 480,
      }).addTo(layer);
    }

    // 5. Origin & destination pins
    L.marker(activeRoute.walkToStart.from, {
      icon: makePinIcon("مبدأ", "#0F172A"),
      zIndexOffset: 570,
    }).addTo(layer);

    L.marker(activeRoute.walkFromEnd.to, {
      icon: makePinIcon("مقصد", "#E11D48"),
      zIndexOffset: 570,
    }).addTo(layer);

    // 6. Wrong nearby stop warning
    if (activeRoute.ignoredNearbyStop) {
      const { stop, meters } = activeRoute.ignoredNearbyStop;
      L.circleMarker([stop.lat, stop.lng], {
        radius: 9,
        color: "#64748B",
        weight: 2.5,
        dashArray: "3 3",
        fillColor: "#CBD5E1",
        fillOpacity: 0.95,
      })
        .bindTooltip(
          `ایستگاه نزدیک‌تر (${meters} متر) — خط مقصد از اینجا نمی‌گذرد`,
          { direction: "top", permanent: false },
        )
        .addTo(layer);
    }

    if (boundsPts.length >= 2 && lastFitKeyRef.current !== routeKey) {
      lastFitKeyRef.current = routeKey;
      map.fitBounds(L.latLngBounds(boundsPts), {
        paddingTopLeft: [45, 85],
        paddingBottomRight: [45, 250],
        maxZoom: 15,
      });
    }
  }, [routeKey, walkShapeKey]);

  useEffect(() => {
    const layer = userLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!userLocation) return;

    L.circleMarker(userLocation, {
      radius: 8,
      color: "#FFFFFF",
      weight: 3,
      fillColor: "#2563EB",
      fillOpacity: 1,
    })
      .bindTooltip("موقعیت فعلی شما")
      .addTo(layer);
  }, [userLocation]);

  return (
    <div
      className={`relative h-full w-full ${pickMode ? "cursor-crosshair" : ""}`}
    >
      <div ref={containerRef} className="h-full w-full z-0" />

      <div className="fixed top-20 left-3 z-[900]">
        <button
          type="button"
          onClick={() => setStyleMenuOpen((o) => !o)}
          className="flex items-center gap-1.5 rounded-xl bg-white/95 px-2.5 py-2 text-xs font-medium text-slate-700 shadow-md ring-1 ring-slate-200 backdrop-blur active:scale-95"
          title="تغییر ظاهر نقشه"
        >
          <Layers className="h-4 w-4 text-blue-600" />
          <span className="hidden sm:inline">
            {TILE_PROVIDERS[providerIdx].name}
          </span>
        </button>

        {styleMenuOpen && (
          <div className="mt-1.5 w-40 rounded-xl bg-white/95 p-1.5 shadow-xl ring-1 ring-slate-200 backdrop-blur">
            {TILE_PROVIDERS.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setProviderIdx(idx);
                  setStyleMenuOpen(false);
                }}
                className={`block w-full rounded-lg px-2.5 py-1.5 text-right text-xs ${
                  idx === providerIdx
                    ? "bg-blue-50 font-bold text-blue-700"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="pointer-events-none fixed top-16 right-3 z-[850] hidden sm:flex flex-wrap gap-1.5 max-w-md">
        {LINES.filter((l) => l.direction === "رفت").map((line) => (
          <span
            key={line.id}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-slate-700 shadow-xs ring-1 ring-slate-200/80 backdrop-blur"
          >
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: line.color }}
            />
            {line.routeGroup}
          </span>
        ))}
      </div>

      {pickMode && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[1000] rounded-full bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-lg">
          {pickMode === "origin"
            ? "نقطه مبدأ را روی نقشه لمس کنید"
            : "نقطه مقصد را روی نقشه لمس کنید"}
        </div>
      )}

      {toast && (
        <div className="fixed top-28 left-1/2 -translate-x-1/2 z-[1000] rounded-full bg-slate-900/90 px-4 py-1.5 text-xs text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
