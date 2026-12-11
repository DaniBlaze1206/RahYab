import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { TILE_PROVIDERS } from "../services/tileLayers";

const URMIA_CENTER = [37.5527, 45.0761];

export default function MapCanvas({ onMapReady }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const providerIndexRef = useRef(0);
  const errorCountRef = useRef(0);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: URMIA_CENTER,
      zoom: 13,
      zoomControl: false,
    });

    L.control.zoom({ position: "bottomleft" }).addTo(map);
    mapRef.current = map;

    const attachProvider = (index) => {
      const provider = TILE_PROVIDERS[index];
      if (!provider) return;

      if (layerRef.current) {
        map.removeLayer(layerRef.current);
      }

      errorCountRef.current = 0;
      const tileOptions = {
        attribution: provider.attribution,
        maxZoom: provider.maxZoom,
        referrerPolicy: "strict-origin-when-cross-origin",
      };

      const layer = L.tileLayer(provider.url, tileOptions);

      layer.on("tileerror", () => {
        errorCountRef.current += 1;
        if (
          errorCountRef.current >= 4 &&
          providerIndexRef.current < TILE_PROVIDERS.length - 1
        ) {
          providerIndexRef.current += 1;
          const next = TILE_PROVIDERS[providerIndexRef.current];
          setToast(`تغییر خودکار نقشه به ${next.name}`);
          setTimeout(() => setToast(null), 3500);
          attachProvider(providerIndexRef.current);
        }
      });

      layer.addTo(map);
      layerRef.current = layer;
    };

    attachProvider(0);
    if (onMapReady) onMapReady(map);

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, [onMapReady]);

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full z-0" />
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[1000] rounded-full bg-slate-900/90 px-4 py-1.5 text-xs text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
