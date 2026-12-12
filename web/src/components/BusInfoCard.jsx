import { Bus, X, Gauge, Users, Radio } from "lucide-react";
import { LINE_MAP, STOP_MAP } from "../engine/transitEngine";

const OCC_META = {
  empty: { label: "خلوت", cls: "bg-emerald-100 text-emerald-800" },
  normal: { label: "معمولی", cls: "bg-amber-100 text-amber-800" },
  full: { label: "تکمیل ظرفیت", cls: "bg-rose-100 text-rose-800" },
};

export default function BusInfoCard({ bus, onClose }) {
  if (!bus) return null;
  const line = LINE_MAP.get(bus.lineId);
  if (!line) return null;

  const occ = OCC_META[bus.occupancy] || OCC_META.normal;
  const nextStop = STOP_MAP.get(bus.nextStopId);

  return (
    <div className="fixed top-16 right-3 left-3 sm:left-auto sm:w-80 z-[950] rounded-2xl bg-white/95 p-3.5 shadow-xl ring-1 ring-slate-200 backdrop-blur">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
            style={{ backgroundColor: line.color }}
          >
            <Bus className="h-4 w-4" />
          </span>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-extrabold text-slate-900">
                {line.routeGroup}
              </span>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                {line.direction}
              </span>
              {bus.delayMin > 0 && (
                <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                  تأخیر +{bus.delayMin} د
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 line-clamp-1">
              {line.name}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Telemetry pills */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
          <Gauge className="h-3.5 w-3.5 text-slate-500" />
          {bus.status === "at_terminal"
            ? "توقف در پایانه"
            : bus.status === "at_stop"
              ? "در ایستگاه"
              : `${bus.speedKmh} کیلومتر/ساعت`}
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium ${occ.cls}`}
        >
          <Users className="h-3.5 w-3.5" />
          {occ.label}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-blue-700">
          <Radio className="h-3 w-3" />
          {bus.source === "live_gps" ? "GPS زنده" : "شبیه‌سازی"}
        </span>
      </div>

      {/* Next stop highlight */}
      {nextStop && (
        <div className="mt-2.5 rounded-xl bg-sky-50 px-3 py-2 text-xs text-sky-900 ring-1 ring-sky-200/70">
          ایستگاه بعدی: <b className="font-bold">{nextStop.name}</b>
        </div>
      )}

      {/* Ordered stop progress strip */}
      <div className="mt-2.5 flex flex-wrap gap-1">
        {line.stopIds.map((id) => {
          const st = STOP_MAP.get(id);
          if (!st) return null;
          const isNext = id === bus.nextStopId;
          const isPassed = bus.passedStopIds.includes(id);
          return (
            <span
              key={id}
              className={`rounded-md px-2 py-0.5 text-[10px] ${
                isNext
                  ? "bg-sky-600 font-bold text-white"
                  : isPassed
                    ? "bg-slate-100 text-slate-400 line-through"
                    : "bg-slate-100 text-slate-700"
              }`}
            >
              {st.name}
            </span>
          );
        })}
      </div>
    </div>
  );
}
