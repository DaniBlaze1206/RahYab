import { X, Smartphone, MapPin, BarChart3 } from "lucide-react";

export default function AboutModal({ open, onClose }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              درباره پروژه رهیاب ارومیه
            </h2>
            <p className="text-xs text-slate-500">
              جشنواره «ایده تا محصول» دانشگاه ارومیه
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3.5 space-y-3 text-xs leading-6 text-slate-700">
          <p>
            <b>رهیاب</b> یک سامانه هوشمند اطلاع‌رسانی زمان رسیدن اتوبوس‌های شهری
            و سرویس‌های دانشگاهی است که{" "}
            <b>بدون نیاز به خرید سخت‌افزار GPS گران‌قیمت</b> کار می‌کند.
          </p>

          <div className="space-y-2 rounded-xl bg-slate-50 p-3">
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              <span>
                <b>برای مسافر:</b> انتخاب بهینه‌ترین ایستگاه (و هشدار
                ایستگاه‌های اشتباه)، هماهنگی زمان پیاده‌روی با رسیدن اتوبوس،
                تعویض خط و فیلتر هوای برفی.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <b>برای راننده (مرحله بعد):</b> ارسال موقعیت زنده با گوشی هوشمند
                و اپلیکیشن اختصاصی بدون نیاز به دستگاه ردیاب.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <BarChart3 className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                <b>برای مدیریت شهری:</b> تحلیل تأخیر خطوط، ساعات اوج تقاضا و
                نیازسنجی مسیرهای جدید.
              </span>
            </div>
          </div>

          <p className="rounded-xl bg-amber-50 p-2.5 text-[11px] text-amber-900 ring-1 ring-amber-200/70">
            <b>توضیح نسخه نمایشی:</b> در این مرحله (پوستر جشنواره)، حرکت ۱۲
            اتوبوس به‌صورت شبیه‌سازی‌شده اجرا می‌شود. در مرحله داوری حضوری، همان
            رابط به GPS زنده متصل خواهد شد.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white active:scale-[0.99]"
        >
          بستن و ادامه بررسی نقشه
        </button>
      </div>
    </div>
  );
}
