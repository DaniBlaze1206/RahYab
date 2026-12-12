import { useEffect, useMemo, useRef, useState } from "react";
import { Bus, Info, BellRing, X } from "lucide-react";
import MapCanvas from "./components/MapCanvas";
import TripPanel from "./components/TripPanel";
import BusInfoCard from "./components/BusInfoCard";
import AboutModal from "./components/AboutModal";
import {
  createSimulatedBusProvider,
  findBestRoute,
} from "./engine/transitEngine";
import presets from "./data/presets.json";

export default function App() {
  const providerRef = useRef(null);
  const [buses, setBuses] = useState([]);
  const [selectedBusId, setSelectedBusId] = useState(null);
  const [aboutOpen, setAboutOpen] = useState(false);

  const [activePresetId, setActivePresetId] = useState(null);
  const [origin, setOrigin] = useState(null);
  const [destination, setDestination] = useState(null);
  const [pickMode, setPickMode] = useState(null); // null | 'origin' | 'destination'
  const [routeMode, setRouteMode] = useState("fastest");
  const [userLocation, setUserLocation] = useState(null);
  const [alertBanner, setAlertBanner] = useState(null);

  // Start swappable bus provider automatically on load
  useEffect(() => {
    const provider = createSimulatedBusProvider();
    providerRef.current = provider;
    const unsub = provider.subscribeBuses((snapshot) => setBuses(snapshot));
    return () => {
      unsub();
      provider.stop();
    };
  }, []);

  const route = useMemo(
    () => findBestRoute({ origin, destination, buses, mode: routeMode }),
    [origin, destination, buses, routeMode],
  );

  const selectedBus = useMemo(
    () => buses.find((b) => b.id === selectedBusId) || null,
    [buses, selectedBusId],
  );

  const handleSelectPreset = (preset) => {
    setActivePresetId(preset.id);
    setOrigin(preset.origin);
    setDestination(preset.destination);
    setPickMode(null);
    setSelectedBusId(null);
  };

  const handleMapPick = (coords) => {
    setActivePresetId(null);
    if (pickMode === "origin") {
      setOrigin({ name: "مبدأ انتخابی روی نقشه", ...coords });
      setPickMode(destination ? null : "destination");
    } else if (pickMode === "destination") {
      setDestination({ name: "مقصد انتخابی روی نقشه", ...coords });
      setPickMode(null);
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        setUserLocation([lat, lng]);
        setActivePresetId(null);
        setOrigin({ name: "موقعیت فعلی من", lat, lng });
      },
      () => {
        setAlertBanner(
          "دسترسی به موقعیت مکانی فعال نیست؛ می‌توانید نقطه مبدأ را روی نقشه لمس کنید.",
        );
        setTimeout(() => setAlertBanner(null), 4000);
      },
      { enableHighAccuracy: true, timeout: 6000 },
    );
  };

  const handleTestGetOffAlert = (stopName) => {
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    setAlertBanner(`۱ ایستگاه مانده به «${stopName}» — آماده پیاده‌شدن شوید!`);
    setTimeout(() => setAlertBanner(null), 5000);
  };

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-slate-100 select-none">
      <MapCanvas
        buses={buses}
        selectedBusId={selectedBusId}
        onSelectBus={setSelectedBusId}
        route={route}
        pickMode={pickMode}
        onMapPick={handleMapPick}
        userLocation={userLocation}
      />

      {/* Minimal top status bar */}
      <header className="pointer-events-none fixed top-3 inset-x-3 z-[1000] flex items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-white/95 px-3.5 py-2 shadow-md ring-1 ring-slate-200/80 backdrop-blur">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-white">
            <Bus className="h-3.5 w-3.5" />
          </span>
          <span className="text-sm font-extrabold text-slate-900">
            رهیاب ارومیه
          </span>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
            نسخه شبیه‌سازی
          </span>
        </div>

        <button
          type="button"
          onClick={() => setAboutOpen(true)}
          className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-2 text-xs font-medium text-slate-700 shadow-md ring-1 ring-slate-200/80 backdrop-blur active:scale-95"
        >
          <Info className="h-4 w-4 text-blue-600" />
          <span>درباره رهیاب</span>
        </button>
      </header>

      {/* Get-Off Alert slide-down banner */}
      {alertBanner && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[1050] flex w-[92%] max-w-md items-center justify-between gap-2 rounded-2xl bg-blue-700 px-4 py-3 text-xs font-bold text-white shadow-2xl">
          <div className="flex items-center gap-2">
            <BellRing className="h-4 w-4 shrink-0 animate-bounce" />
            <span>{alertBanner}</span>
          </div>
          <button type="button" onClick={() => setAlertBanner(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Selected bus live telemetry card */}
      <BusInfoCard bus={selectedBus} onClose={() => setSelectedBusId(null)} />

      {/* Mobile bottom sheet / desktop trip planner */}
      <TripPanel
        activePresetId={activePresetId}
        onSelectPreset={handleSelectPreset}
        origin={origin}
        destination={destination}
        pickMode={pickMode}
        onStartPick={setPickMode}
        onUseMyLocation={handleUseMyLocation}
        onClearTrip={() => {
          setActivePresetId(null);
          setOrigin(null);
          setDestination(null);
          setPickMode(null);
        }}
        route={route}
        routeMode={routeMode}
        onChangeRouteMode={setRouteMode}
        onInjectDelay={(busId) => providerRef.current?.injectDelay(busId, 4)}
        onResetDelays={() => providerRef.current?.resetDelays()}
        onTestGetOffAlert={handleTestGetOffAlert}
        onFocusBus={(busId) => setSelectedBusId(busId)}
      />

      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </main>
  );
}
