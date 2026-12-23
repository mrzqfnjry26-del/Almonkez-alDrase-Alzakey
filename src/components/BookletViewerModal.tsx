import { useState } from "react";
import { Check, Download, Loader2, Printer, Volume2, X } from "lucide-react";
import { downloadBookletPdf, type BookletData } from "../lib/bookletExport";

interface BookletViewerModalProps {
  booklet: BookletData | null;
  onClose: () => void;
  onSpeak?: (text: string) => void;
}

const CARD_STYLES = {
  royal: "bg-blue-50/80 dark:bg-blue-950/30 border-r-4 border-royal-700 text-slate-900 dark:text-slate-100",
  teal: "bg-teal-50/80 dark:bg-teal-950/30 border-r-4 border-teal-600 text-slate-900 dark:text-slate-100",
  amber: "bg-amber-50/90 dark:bg-amber-950/30 border-r-4 border-amber-500 text-slate-900 dark:text-slate-100",
  emerald: "bg-emerald-50/80 dark:bg-emerald-950/30 border-r-4 border-emerald-600 text-slate-900 dark:text-slate-100",
};

const TITLE_STYLES = {
  royal: "text-royal-900 dark:text-blue-300",
  teal: "text-teal-900 dark:text-teal-300",
  amber: "text-amber-900 dark:text-amber-300",
  emerald: "text-emerald-900 dark:text-emerald-300",
};

export default function BookletViewerModal({ booklet, onClose, onSpeak }: BookletViewerModalProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  if (!booklet) return null;

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadBookletPdf(booklet, booklet.title);
      setDownloaded(true);
      window.setTimeout(() => setDownloaded(false), 2600);
    } finally {
      setDownloading(false);
    }
  };

  const fullTextForSpeech = booklet.sections
    .map((s) => `${s.heading}. ${s.body || ""} ${(s.bullets || []).join(". ")}`)
    .join(" ");

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={booklet.title}
    >
      <div
        dir={booklet.isLtr ? "ltr" : "rtl"}
        className="w-full max-w-3xl max-h-[94vh] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border-2 border-royal-300 dark:border-blue-800 flex flex-col overflow-hidden animate-pop-in"
      >
        {/* Top Modal Header */}
        <header className="px-5 py-4 bg-linear-to-l from-royal-900 via-royal-800 to-teal-700 text-white flex flex-wrap items-center justify-between gap-3 shrink-0 no-print">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] sm:text-xs font-bold text-amber-300">
              {booklet.badgeText || "📖 المذكرة الدراسية داخل التطبيق"}
            </p>
            <h2 className="font-display text-lg sm:text-xl font-extrabold truncate">
              {booklet.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onSpeak && (
              <button
                type="button"
                onClick={() => onSpeak(fullTextForSpeech)}
                className="h-9 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                <span>اسمعها</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="h-9 px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-display font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60"
            >
              {downloading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : downloaded ? (
                <Check className="w-4 h-4 text-emerald-700" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>{downloaded ? "تم تحميل PDF ✓" : "📥 تحميل PDF"}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق المذكرة"
              className="h-9 w-9 rounded-xl bg-white/15 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Scrollable Booklet Sheet */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-8 space-y-5 printable-note bg-slate-50/60 dark:bg-slate-950/50">
          {/* Paper Header */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 text-center space-y-1.5 shadow-xs">
            <p className="text-xs font-bold text-amber-600 dark:text-amber-400">
              المُنقذ الدراسي الذكي · {booklet.curriculumLabel}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-royal-900 dark:text-white">
              {booklet.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {booklet.subtitle} · {booklet.studentName} · {booklet.grade} · {new Date().toLocaleDateString("ar-EG")}
            </p>
          </div>

          {/* Booklet Sections */}
          <div className="space-y-4">
            {booklet.sections.map((section, idx) => {
              const accent = section.accent || "royal";
              return (
                <section
                  key={`${section.heading}-${idx}`}
                  className={`rounded-2xl p-5 space-y-2.5 shadow-xs ${CARD_STYLES[accent]}`}
                >
                  <h3 className={`font-display text-base sm:text-lg font-extrabold ${TITLE_STYLES[accent]}`}>
                    {section.heading}
                  </h3>
                  {section.body && (
                    <p className="text-sm sm:text-base leading-8 whitespace-pre-line">
                      {section.body}
                    </p>
                  )}
                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="space-y-2 text-sm sm:text-base leading-7">
                      {section.bullets.map((b, bi) => (
                        <li key={bi} className="flex items-start gap-2.5">
                          <span className="font-mono text-xs font-bold text-royal-700 dark:text-blue-400 mt-1.5 shrink-0">
                            {bi + 1}.
                          </span>
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>

          <p className="text-center text-xs font-bold text-slate-400 pt-2">
            {booklet.footerNote || "بالتوفيق والتفوق الدائم — منصة المُنقذ الدراسي الذكي 🌟"}
          </p>
        </div>
      </div>
    </div>
  );
}
