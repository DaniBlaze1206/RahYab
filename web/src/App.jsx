import { Info, Bus } from 'lucide-react';
import MapCanvas from './components/MapCanvas';

export default function App() {
  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-slate-100 select-none">
      <MapCanvas />

      <header className="pointer-events-none fixed top-3 inset-x-3 z-[1000] flex items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-white/95 px-3.5 py-2 shadow-md ring-1 ring-slate-200/80 backdrop-blur">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-white">
            <Bus className="h-3.5 w-3.5" />
          </span>
          <span className="text-sm font-bold text-slate-900">رهیاب ارومیه</span>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
            شبیه‌سازی
          </span>
        </div>

        <button
          type="button"
          className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-2 text-xs font-medium text-slate-700 shadow-md ring-1 ring-slate-200/80 backdrop-blur active:scale-95"
        >
          <Info className="h-4 w-4 text-blue-600" />
          <span>درباره پروژه</span>
        </button>
      </header>
    </main>
  );
}