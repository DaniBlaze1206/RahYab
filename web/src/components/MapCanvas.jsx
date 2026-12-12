import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { Layers } from "lucide-react";
import { TILE_PROVIDERS } from "../services/tileLayers";
import {
  LINES,
  LINE_MAP,
  STOPS,
  STOP_MAP,
  distMeters,
} from "../engine/transitEngine";

const URMIA_CENTER = [37.5441, 45.0695];
const BUS_AVG_METERS_PER_MIN = 420;

const BUS_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/></svg>`;

const OCC_META = {
  empty: { label: "خلوت", bg: "#DCFCE7", text: "#166534" },
  normal: { label: "معمولی", bg: "#FEF3C7", text: "#92400E" },
  full: { label: "تکمیل ظرفیت", bg: "#FEE2E2", text: "#991B1B" },
};

function makeBusIcon(bus) {
  const occColor =
    bus.occupancy === "full"
      ? "#EF4444"
      : bus.occupancy === "empty"
        ? "#10B981"
        : "#F59E0B";
  const dim = bus.status === "at_terminal" ? "opacity:0.65;" : "";

  return L.divIcon({
    className: "",
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    html: `
      <div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;${dim}">
        <div style="position:absolute;inset:0;transform:rotate(${Math.round(bus.bearing)}deg);pointer-events:none;">
          <div style="
            width:0;height:0;margin:-4px auto 0;
            border-left:5px solid transparent;
            border-right:5px solid transparent;
            border-bottom:8px solid ${bus.color};
          "></div>
        </div>
        <div data-bus-dot="1" style="
          width:27px;height:27px;border-radius:9999px;
          background:${bus.color};color:#fff;border:2px solid #fff;
          box-shadow:0 3px 8px rgba(15,23,42,0.35);
          display:flex;align-items:center;justify-content:center;
          transition:transform 0.18s ease, box-shadow 0.18s ease;
        ">${BUS_SVG}</div>
        <span style="
          position:absolute;bottom:2px;right:2px;width:9px;height:9px;
          border-radius:9999px;background:${occColor};border:1.5px solid #fff;
        "></span>
      </div>`,
  });
}

function makeBusHoverCard(bus, isPinned) {
  const line = LINE_MAP.get(bus.lineId);
  if (!line) return L.divIcon({ className: "", iconSize: [0, 0], html: "" });

  const occ = OCC_META[bus.occupancy] || OCC_META.normal;
  const etaFor = (stopId) => {
    const off = line.stopOffsets.get(stopId) ?? bus.distAlong;
    return Math.max(
      1,
      Math.ceil(Math.max(0, off - bus.distAlong) / BUS_AVG_METERS_PER_MIN) +
        bus.delayMin,
    );
  };

  const nextIdx = line.stopIds.indexOf(bus.nextStopId);
  const currentStopId =
    bus.status === "at_stop" && bus.passedStopIds.length > 0
      ? bus.passedStopIds[bus.passedStopIds.length - 1]
      : null;

  const prevStopId = currentStopId
    ? bus.passedStopIds[bus.passedStopIds.length - 2] || null
    : nextIdx > 0
      ? line.stopIds[nextIdx - 1]
      : null;

  const prevStop = prevStopId ? STOP_MAP.get(prevStopId) : null;
  const currentStop = currentStopId ? STOP_MAP.get(currentStopId) : null;
  const nextStop = STOP_MAP.get(bus.nextStopId);
  const upcomingStops =
    nextIdx >= 0
      ? line.stopIds
          .slice(nextIdx + 1, nextIdx + 3)
          .map((id) => STOP_MAP.get(id))
          .filter(Boolean)
      : [];
  const remainingAfter =
    nextIdx >= 0 ? Math.max(0, line.stopIds.length - (nextIdx + 3)) : 0;
  const lastStop = STOP_MAP.get(line.stopIds[line.stopIds.length - 1]);

  const speedLabel =
    bus.status === "at_terminal"
      ? "توقف در پایانه"
      : bus.status === "at_stop"
        ? "در ایستگاه"
        : `${bus.speedKmh} km/h`;

  const rows = [];

  if (prevStop) {
    rows.push(`
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:2px 4px;color:#94A3B8;">
        <div style="display:flex;align-items:center;gap:6px;min-width:0;">
          <span style="width:7px;height:7px;border-radius:9999px;background:#CBD5E1;flex-shrink:0;"></span>
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-decoration:line-through;">${prevStop.name}</span>
        </div>
        <span style="font-size:9px;flex-shrink:0;">قبلی</span>
      </div>
    `);
  }

  if (currentStop) {
    rows.push(`
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 6px;border-radius:8px;background:#ECFDF5;border:1px solid #A7F3D0;color:#065F46;font-weight:800;">
        <div style="display:flex;align-items:center;gap:6px;min-width:0;">
          <span style="width:8px;height:8px;border-radius:9999px;background:#10B981;flex-shrink:0;"></span>
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${currentStop.name}</span>
        </div>
        <span style="font-size:9px;background:#059669;color:#fff;padding:1px 5px;border-radius:9999px;flex-shrink:0;">الان اینجا</span>
      </div>
    `);
  }

  if (nextStop) {
    const nextTag =
      bus.status === "at_terminal"
        ? "شروع حرکت"
        : `بعدی · ~${etaFor(nextStop.id)} د`;
    rows.push(`
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 6px;border-radius:8px;background:#F0F9FF;border:1px solid #BAE6FD;color:#0C4A6E;font-weight:800;">
        <div style="display:flex;align-items:center;gap:6px;min-width:0;">
          <span style="width:8px;height:8px;border-radius:9999px;background:#38BDF8;border:2px solid #0284C7;flex-shrink:0;"></span>
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${nextStop.name}</span>
        </div>
        <span style="font-size:9px;background:#0284C7;color:#fff;padding:1px 5px;border-radius:9999px;flex-shrink:0;">${nextTag}</span>
      </div>
    `);
  }

  upcomingStops.forEach((st) => {
    rows.push(`
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:2px 4px;color:#334155;">
        <div style="display:flex;align-items:center;gap:6px;min-width:0;">
          <span style="width:7px;height:7px;border-radius:9999px;background:#fff;border:2px solid ${line.color};flex-shrink:0;"></span>
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;">${st.name}</span>
        </div>
        <span style="font-size:9px;color:#64748B;font-weight:700;flex-shrink:0;">~${etaFor(st.id)} د</span>
      </div>
    `);
  });

  const footerHtml =
    remainingAfter > 0 && lastStop
      ? `<div style="margin-top:4px;padding-top:4px;border-top:1px dashed #E2E8F0;display:flex;justify-content:space-between;font-size:9px;color:#64748B;">
           <span>+${remainingAfter} ایستگاه تا ${lastStop.name}</span>
           <span>آخرین سرویس ${line.lastBus}</span>
         </div>`
      : `<div style="margin-top:4px;padding-top:4px;border-top:1px dashed #E2E8F0;display:flex;justify-content:space-between;font-size:9px;color:#64748B;">
           <span>${isPinned ? "ثابت شده (برای بستن روی نقشه بزنید)" : "برای ثابت نگه‌داشتن کلیک کنید"}</span>
           <span>آخرین سرویس ${line.lastBus}</span>
         </div>`;

  return L.divIcon({
    className: "",
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    html: `
      <div dir="ltr" style="position:relative;width:0;height:0;overflow:visible;pointer-events:none;">
        <div dir="rtl" style="
          position:absolute;
          left:0;
          right:auto;
          bottom:24px;
          top:auto;
          transform:translateX(-50%);
          width:246px;
          background:rgba(255,255,255,0.97);
          border:1.5px solid ${line.color};
          border-radius:14px;
          padding:8px 10px;
          box-shadow:0 10px 28px rgba(15,23,42,0.28);
          font-family:'Vazirmatn Variable',sans-serif;
          font-size:10.5px;
          line-height:1.4;
          color:#0F172A;
          pointer-events:none;
        ">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding-bottom:6px;border-bottom:1px solid #F1F5F9;">
            <div style="display:flex;align-items:center;gap:5px;min-width:0;">
              <span style="width:8px;height:8px;border-radius:9999px;background:${line.color};flex-shrink:0;"></span>
              <span style="font-weight:800;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${line.routeGroup}</span>
              <span style="font-size:9px;background:#F1F5F9;color:#475569;padding:1px 5px;border-radius:5px;font-weight:700;flex-shrink:0;">${line.direction}</span>
            </div>
            <span style="font-size:9px;color:#64748B;font-family:monospace;flex-shrink:0;">${bus.id}</span>
          </div>

          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:6px 0;">
            <span style="font-size:9.5px;background:#F1F5F9;color:#334155;padding:1px 6px;border-radius:9999px;font-weight:700;">${speedLabel}</span>
            <span style="font-size:9.5px;background:${occ.bg};color:${occ.text};padding:1px 6px;border-radius:9999px;font-weight:700;">${occ.label}</span>
            ${
              bus.delayMin > 0
                ? `<span style="font-size:9.5px;background:#FFE4E6;color:#BE123C;padding:1px 6px;border-radius:9999px;font-weight:800;">تأخیر +${bus.delayMin} د</span>`
                : ""
            }
          </div>

          <div style="display:flex;flex-direction:column;gap:3px;">
            ${rows.join("")}
          </div>

          ${footerHtml}

          <div style="
            position:absolute;
            bottom:-6px;
            left:50%;
            width:10px;
            height:10px;
            background:rgba(255,255,255,0.97);
            border-right:1.5px solid ${line.color};
            border-bottom:1.5px solid ${line.color};
            transform:translateX(-50%) rotate(45deg);
          "></div>
        </div>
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
    iconAnchor: [0, 0],
    html: `<div dir="ltr" style="position:relative;width:0;height:0;overflow:visible;">
      <div dir="rtl" style="
        position:absolute;left:0;right:auto;bottom:16px;top:auto;
        transform:translateX(-50%);white-space:nowrap;
        display:inline-flex;align-items:center;gap:4px;
        padding:3px 9px;border-radius:9999px;
        background:${bg};color:#fff;border:2px solid #fff;
        box-shadow:0 3px 10px rgba(15,23,42,0.35);
        font-family:'Vazirmatn Variable',sans-serif;font-size:11px;font-weight:800;
      ">${text}</div>
    </div>`,
  });
}

function makeWalkBadge(text, bg = "rgba(15,23,42,0.92)") {
  return L.divIcon({
    className: "",
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    html: `<div dir="ltr" style="position:relative;width:0;height:0;overflow:visible;">
      <div dir="rtl" style="
        position:absolute;left:0;right:auto;top:0;bottom:auto;
        transform:translate(-50%,-50%);white-space:nowrap;
        padding:2px 7px;border-radius:9999px;
        background:${bg};color:#fff;
        border:1.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.25);
        font-family:'Vazirmatn Variable',sans-serif;font-size:10px;font-weight:700;
      ">${text}</div>
    </div>`,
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
  focusTarget,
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
  const selectedBusLayerRef = useRef(null);
  const hoverCardMarkerRef = useRef(null);
  const leaveTimerRef = useRef(null);
  const routeLayerRef = useRef(null);
  const userLayerRef = useRef(null);
  const lastFitKeyRef = useRef(null);
  const routeRef = useRef(route);
  routeRef.current = route;

  const [hoveredBusId, setHoveredBusId] = useState(null);
  const [providerIdx, setProviderIdx] = useState(0);
  const [styleMenuOpen, setStyleMenuOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const pickModeRef = useRef(pickMode);
  const onMapPickRef = useRef(onMapPick);
  const onSelectBusRef = useRef(onSelectBus);
  const selectedBusIdRef = useRef(selectedBusId);

  useEffect(() => {
    pickModeRef.current = pickMode;
  }, [pickMode]);
  useEffect(() => {
    onMapPickRef.current = onMapPick;
  }, [onMapPick]);
  useEffect(() => {
    onSelectBusRef.current = onSelectBus;
  }, [onSelectBus]);
  useEffect(() => {
    selectedBusIdRef.current = selectedBusId;
  }, [selectedBusId]);

  const activeBusId = hoveredBusId || selectedBusId;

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

  // 1. Mount Leaflet map once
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
      } else {
        setHoveredBusId(null);
        if (onSelectBusRef.current) onSelectBusRef.current(null);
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

    selectedBusLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    userLayerRef.current = L.layerGroup().addTo(map);

    return () => {
      if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
      map.remove();
      mapRef.current = null;
      stopMarkersRef.current.clear();
      busMarkersRef.current.clear();
      busMetaRef.current.clear();
      hoverCardMarkerRef.current = null;
    };
  }, []);

  // 2. Tile provider with automatic fallback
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

  // 3. Smooth bus markers + hover/tap floating form right above the bus
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    buses.forEach((bus) => {
      const isActive = bus.id === activeBusId;
      const sig = `${bus.status}|${bus.occupancy}|${Math.round(bus.bearing / 15)}`;
      let marker = busMarkersRef.current.get(bus.id);

      if (!marker) {
        marker = L.marker([bus.lat, bus.lng], {
          icon: makeBusIcon(bus),
          zIndexOffset: isActive ? 650 : 300,
        }).addTo(map);

        marker.on("mouseover", () => {
          if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
          setHoveredBusId(bus.id);
        });

        marker.on("mouseout", () => {
          if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
          leaveTimerRef.current = setTimeout(() => {
            setHoveredBusId((curr) => (curr === bus.id ? null : curr));
          }, 180);
        });

        marker.on("click", (e) => {
          L.DomEvent.stopPropagation(e);
          if (onSelectBusRef.current) {
            const nextId = selectedBusIdRef.current === bus.id ? null : bus.id;
            onSelectBusRef.current(nextId);
            if (!nextId) setHoveredBusId(null);
          }
        });

        busMarkersRef.current.set(bus.id, marker);
        busMetaRef.current.set(bus.id, sig);
      } else {
        marker.setLatLng([bus.lat, bus.lng]);
        marker.setZIndexOffset(isActive ? 650 : 300);
        if (busMetaRef.current.get(bus.id) !== sig) {
          marker.setIcon(makeBusIcon(bus));
          busMetaRef.current.set(bus.id, sig);
        }
      }

      const dot = marker.getElement()?.querySelector("[data-bus-dot]");
      if (dot) {
        dot.style.transform = isActive ? "scale(1.18)" : "scale(1)";
        dot.style.boxShadow = isActive
          ? "0 0 0 4px rgba(56,189,248,0.55), 0 4px 14px rgba(15,23,42,0.45)"
          : "0 3px 8px rgba(15,23,42,0.35)";
      }
    });

    const activeBus = buses.find((b) => b.id === activeBusId);
    if (activeBus) {
      const isPinned = activeBus.id === selectedBusId;
      if (!hoverCardMarkerRef.current) {
        hoverCardMarkerRef.current = L.marker([activeBus.lat, activeBus.lng], {
          icon: makeBusHoverCard(activeBus, isPinned),
          interactive: false,
          zIndexOffset: 900,
        }).addTo(map);
      } else {
        hoverCardMarkerRef.current.setLatLng([activeBus.lat, activeBus.lng]);
        hoverCardMarkerRef.current.setIcon(
          makeBusHoverCard(activeBus, isPinned),
        );
      }
    } else if (hoverCardMarkerRef.current) {
      map.removeLayer(hoverCardMarkerRef.current);
      hoverCardMarkerRef.current = null;
    }
  }, [buses, activeBusId, selectedBusId]);

  // 4. Highlight hovered/pinned bus's route + passed (grey) / next (large bright blue) stops
  const activeBus = buses.find((b) => b.id === activeBusId) || null;
  const activeBusLineId = activeBus?.lineId || null;

  useEffect(() => {
    const layer = selectedBusLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    if (!activeBusLineId) return;
    const activeLine = LINE_MAP.get(activeBusLineId);
    if (!activeLine) return;

    L.polyline(activeLine.shape, {
      color: "#FFFFFF",
      weight: 9,
      opacity: 0.85,
      lineJoin: "round",
      interactive: false,
    }).addTo(layer);

    L.polyline(activeLine.shape, {
      color: activeLine.color,
      weight: 5.5,
      opacity: 1,
      lineJoin: "round",
      interactive: false,
    }).addTo(layer);
  }, [activeBusLineId]);

  useEffect(() => {
    const activeLine = activeBus ? LINE_MAP.get(activeBus.lineId) : null;

    STOPS.forEach((stop) => {
      const marker = stopMarkersRef.current.get(stop.id);
      if (!marker) return;

      if (activeBus && activeLine && activeLine.stopIds.includes(stop.id)) {
        if (
          stop.id === activeBus.nextStopId &&
          activeBus.status !== "at_terminal"
        ) {
          marker.setStyle({
            radius: 10.5,
            color: "#0369A1",
            weight: 3,
            fillColor: "#38BDF8",
            fillOpacity: 1,
          });
          marker.bringToFront();
        } else if (activeBus.passedStopIds.includes(stop.id)) {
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
          marker.bringToFront();
        }
      } else {
        marker.setStyle(getDefaultStopStyle(stop));
      }
    });
  }, [buses, activeBusId]);

  // 5. One-shot focus pan (e.g. "نمایش اتوبوس" button inside TripPanel)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusTarget) return;
    map.setView(
      [focusTarget.lat, focusTarget.lng],
      Math.max(map.getZoom(), 15),
      {
        animate: true,
      },
    );
  }, [focusTarget]);

  // 6. Active trip overlay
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

    const lastLeg = activeRoute.legs[activeRoute.legs.length - 1];
    L.marker([lastLeg.alightStop.lat, lastLeg.alightStop.lng], {
      icon: makeStepBadge(`پیاده شدن: ${lastLeg.alightStop.name}`, "#059669"),
      zIndexOffset: 540,
    }).addTo(layer);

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

    L.marker(activeRoute.walkToStart.from, {
      icon: makePinIcon("مبدأ", "#0F172A"),
      zIndexOffset: 570,
    }).addTo(layer);

    L.marker(activeRoute.walkFromEnd.to, {
      icon: makePinIcon("مقصد", "#E11D48"),
      zIndexOffset: 570,
    }).addTo(layer);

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

  // 7. User GPS marker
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
