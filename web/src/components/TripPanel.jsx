import { useEffect, useState } from "react";
import {
  ChevronUp,
  ChevronDown,
  Snowflake,
  Zap,
  RefreshCw,
  Clock,
  Bell,
  AlertTriangle,
  Footprints,
  MapPin,
  Crosshair,
  RotateCcw,
  Bus,
  ArrowDown,
} from "lucide-react";
import presets from "../data/presets.json";

const MODES = [
  { id: "fastest", label: "سریع‌ترین", icon: Zap },
  { id: "least_walk", label: "برفی (کمترین پیاده‌روی)", icon: Snowflake },
  { id: "fewest_transfers", label: "کمترین تعویض", icon: RefreshCw },
];

export default function TripPanel({
  activePresetId,
  onSelectPreset,
  origin,
  destination,
  pickMode,
  onStartPick,
  onUseMyLocation,
  onClearTrip,
  route,
  routeMode,
  onChangeRouteMode,
  onInjectDelay,
  onResetDelays,
  onTestGetOffAlert,
  onFocusBus,
}) {
  const [expanded, setExpanded] = useState(false);
  const firstBusId = route?.legs?.[0]?.primaryBus?.bus?.id || null;

  useEffect(() => {
    if (route) setExpanded(true);
  }, [route?.walkToStart?.from?.join(","), route?.walkFromEnd?.to?.join(",")]);

  return (
    <section className="fixed bottom-0 inset-x-0 md:bottom-4 md:right-4 md:left-auto md:w-[400px] z-[950] flex flex-col rounded-t-3xl md:rounded-2xl bg-white/95 shadow-2xl ring-1 ring-slate-200 backdrop-blur transition-all">
      {/* Header / collapse toggle */}
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        className="flex w-full items-center justify-between px-4 py-2.5 border-b border-slate-100"
      >
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-8 rounded-full bg-slate-300 md:hidden" />
          <span className="text-xs font-extrabold text-slate-900">
            {route
              ? `راهنمای سفر · ${route.totalMinutes} دقیقه (${route.transfers === 0 ? "مستقیم" : "۱ تعویض خط"})`
              : "مسیریاب هوشمند اتوبوس (همه خطوط فعال)"}
          </span>
        </div>
        <span className="text-slate-500">
          {expanded ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronUp className="h-4 w-4" />
          )}
        </span>
      </button>

      {/* Start / End map picker always reachable */}
      <div className="grid grid-cols-5 gap-1.5 px-3.5 pt-2.5 text-[11px]">
        <button
          type="button"
          onClick={() => onStartPick(pickMode === "origin" ? null : "origin")}
          className={`col-span-2 flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-right truncate ${
            pickMode === "origin"
              ? "border-blue-600 bg-blue-50 font-bold text-blue-700"
              : "border-slate-200 bg-white text-slate-700"
          }`}
        >
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-900" />
          <span className="truncate">
            {origin?.name || "انتخاب مبدأ روی نقشه"}
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            onStartPick(pickMode === "destination" ? null : "destination")
          }
          className={`col-span-2 flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-right truncate ${
            pickMode === "destination"
              ? "border-blue-600 bg-blue-50 font-bold text-blue-700"
              : "border-slate-200 bg-white text-slate-700"
          }`}
        >
          <MapPin className="h-3.5 w-3.5 shrink-0 text-rose-600" />
          <span className="truncate">
            {destination?.name || "انتخاب مقصد روی نقشه"}
          </span>
        </button>

        <button
          type="button"
          onClick={onUseMyLocation}
          title="استفاده از موقعیت فعلی"
          className="flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 active:scale-95"
        >
          <Crosshair className="h-4 w-4 text-blue-600" />
        </button>
      </div>

      {/* 1-tap preset chips */}
      <div className="flex gap-1.5 overflow-x-auto px-3.5 py-2.5">
        {presets.map((p) => {
          const active = activePresetId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                onSelectPreset(p);
                setExpanded(true);
              }}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-right transition active:scale-95 ${
                active
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-800 hover:bg-slate-200"
              }`}
            >
              <div className="text-[11px] font-bold">{p.label}</div>
              <div
                className={`text-[10px] ${active ? "text-blue-100" : "text-slate-500"}`}
              >
                {p.badge}
              </div>
            </button>
          );
        })}
      </div>

      {expanded && route && (
        <div className="max-h-[44dvh] md:max-h-[58dvh] overflow-y-auto px-3.5 pb-4 space-y-3">
          {/* Priority mode switcher */}
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 text-[10px] font-medium">
            {MODES.map((m) => {
              const Icon = m.icon;
              const active = routeMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeRouteMode(m.id)}
                  className={`flex items-center justify-center gap-1 rounded-lg py-1.5 transition ${
                    active
                      ? "bg-white font-bold text-blue-700 shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  <Icon className="h-3 w-3 shrink-0" />
                  <span className="truncate">{m.label}</span>
                </button>
              );
            })}
          </div>

          {/* Summary bar */}
          <div className="flex items-center justify-between rounded-xl bg-slate-900 px-3.5 py-2.5 text-white">
            <div className="flex items-center gap-2.5 text-xs">
              <span>
                <b className="text-base font-extrabold">{route.totalMinutes}</b>{" "}
                دقیقه
              </span>
              <span className="text-slate-400">|</span>
              <span className="text-[11px] text-slate-200">
                پیاده‌روی {route.totalWalkMin} د
              </span>
              <span className="text-slate-400">|</span>
              <span className="text-[11px] text-emerald-300">
                {route.totalFareToman.toLocaleString("fa-IR")} تومان
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClearTrip();
                setExpanded(false);
              }}
              className="rounded-lg bg-white/10 px-2 py-1 text-[10px] text-slate-200 hover:bg-white/20"
            >
              پاک‌کردن مسیر
            </button>
          </div>

          {/* Wrong nearby stop warning */}
          {route.ignoredNearbyStop && (
            <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-2.5 text-[11px] text-amber-900 ring-1 ring-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                ایستگاه <b>{route.ignoredNearbyStop.stop.name}</b> (
                {route.ignoredNearbyStop.meters} متر) نزدیک‌تر است، اما خط
                موردنظر از آنجا عبور نمی‌کند.
              </span>
            </div>
          )}

          {/* Explicit numbered step-by-step instructions */}
          <div className="space-y-2 text-xs">
            {/* Step 1: Walk to boarding stop */}
            <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-200/70">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-extrabold text-white">
                ۱
              </span>
              <div className="flex-1">
                <div className="flex items-center gap-1.5 font-bold text-slate-900">
                  <Footprints className="h-3.5 w-3.5 text-slate-600" />
                  <span>
                    پیاده‌روی تا ایستگاه «{route.walkToStart.stop.name}»
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-600">
                  {route.walkToStart.minutes} دقیقه پیاده‌روی (
                  {route.walkToStart.meters} متر)
                  {route.walkToStart.stop.sideHint
                    ? ` · ${route.walkToStart.stop.sideHint}`
                    : ""}
                </div>
              </div>
            </div>

            {/* Bus Legs & Transfer */}
            {route.legs.map((leg, idx) => {
              const eta = leg.primaryBus.etaMin;
              const stepNum = idx === 0 ? "۲" : "۳";
              const leaveHint =
                idx === 0
                  ? eta - route.walkToStart.minutes <= 1
                    ? "الان راه بیفتید!"
                    : `${eta - route.walkToStart.minutes} دقیقه دیگر راه بیفتید`
                  : null;

              return (
                <div key={leg.line.id + idx} className="space-y-2">
                  {idx === 1 && leg.transferWalk && (
                    <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-2.5 text-[11px] text-amber-950 ring-1 ring-amber-300/80">
                      <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <div>
                        <div className="font-extrabold">
                          تعویض خط در این ایستگاه:
                        </div>
                        <div>
                          از <b>{route.legs[0].line.routeGroup}</b> در ایستگاه{" "}
                          <b>{route.legs[0].alightStop.name}</b> پیاده شوید
                          {leg.transferWalk.meters > 0
                            ? `، ${leg.transferWalk.meters} متر (${leg.transferWalk.minutes} دقیقه) پیاده بروید تا ایستگاه ${leg.boardStop.name}`
                            : " (در همین ایستگاه بمانید)"}{" "}
                          و سوار <b>{leg.line.routeGroup}</b> شوید.
                        </div>
                      </div>
                    </div>
                  )}

                  <div
                    className="rounded-xl border-r-4 bg-white p-3 shadow-xs ring-1 ring-slate-200"
                    style={{ borderRightColor: leg.line.color }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-extrabold text-white"
                          style={{ backgroundColor: leg.line.color }}
                        >
                          {stepNum}
                        </span>
                        <span
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold text-white"
                          style={{ backgroundColor: leg.line.color }}
                        >
                          <Bus className="h-3 w-3" />
                          سوار {leg.line.routeGroup}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          ({leg.stopSlice.length - 1} ایستگاه ·{" "}
                          {leg.rideMinutes} د)
                        </span>
                      </div>

                      {leg.primaryBus.bus && (
                        <button
                          type="button"
                          onClick={() => onFocusBus(leg.primaryBus.bus.id)}
                          className="text-[10px] font-bold text-blue-600 hover:underline"
                        >
                          نمایش اتوبوس
                        </button>
                      )}
                    </div>

                    <div className="mt-2 space-y-1 text-[11px] text-slate-700">
                      <div>
                        سوار شدن در: <b>{leg.boardStop.name}</b>
                      </div>
                      <div className="flex items-center gap-1 text-emerald-700 font-bold">
                        <ArrowDown className="h-3 w-3" />
                        <span>
                          پیاده شدن در: <b>{leg.alightStop.name}</b>
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
                      <div>
                        <span className="text-xs font-extrabold text-slate-900">
                          رسیدن اتوبوس: {eta} دقیقه دیگر
                        </span>
                        {leaveHint && (
                          <span className="mr-1.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            {leaveHint}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500">
                        بعدی: <b>{leg.nextBusEtaMin} د</b>
                      </span>
                    </div>

                    {leg.missedBus && idx === 0 && (
                      <div className="mt-1 text-[10px] text-rose-600">
                        اتوبوس قبلی ({leg.missedBus.etaMin} د) قبل از رسیدن شما
                        رد می‌شود؛ اتوبوس بعدی پیشنهاد شد.
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Final Step: Walk from alighting stop to destination */}
            <div className="flex items-start gap-2.5 rounded-xl bg-rose-50/70 p-2.5 ring-1 ring-rose-200/70">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-600 text-[11px] font-extrabold text-white">
                {route.legs.length === 1 ? "۳" : "۴"}
              </span>
              <div className="flex-1">
                <div className="flex items-center gap-1.5 font-bold text-slate-900">
                  <Footprints className="h-3.5 w-3.5 text-rose-600" />
                  <span>
                    پیاده‌روی از ایستگاه «{route.walkFromEnd.stop.name}» تا مقصد
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-600">
                  {route.walkFromEnd.minutes} دقیقه پیاده‌روی پایانی (
                  {route.walkFromEnd.meters} متر)
                </div>
              </div>
            </div>
          </div>

          {/* Interactive showcase buttons */}
          <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5 text-[11px]">
            <button
              type="button"
              disabled={!firstBusId}
              onClick={() => firstBusId && onInjectDelay(firstBusId)}
              className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-rose-50 px-2.5 py-2 font-bold text-rose-700 ring-1 ring-rose-200 active:scale-95 disabled:opacity-40"
            >
              <Clock className="h-3.5 w-3.5" />
              تست تأخیر ۴+ دقیقه
            </button>
            <button
              type="button"
              onClick={() =>
                onTestGetOffAlert(
                  route.legs[route.legs.length - 1].alightStop.name,
                )
              }
              className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-blue-50 px-2.5 py-2 font-bold text-blue-700 ring-1 ring-blue-200 active:scale-95"
            >
              <Bell className="h-3.5 w-3.5" />
              تست هشدار پیاده‌شدن
            </button>
            <button
              type="button"
              onClick={onResetDelays}
              title="بازنشانی تأخیرها"
              className="flex items-center justify-center rounded-xl bg-slate-100 px-2.5 py-2 text-slate-600 hover:bg-slate-200 active:scale-95"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
