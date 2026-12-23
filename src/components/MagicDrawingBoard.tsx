import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Eraser, Loader2, Palette, RotateCcw, Sparkles, Star, Volume2 } from "lucide-react";
import { requestEvaluateDrawing, type DrawingEvalResponse } from "../lib/aiClient";
import { playClapCheer, playGameSfx, playTone, speakHumanTeacher } from "../lib/audio";
import type { CountryId, TeacherVoiceId } from "../types";

interface MagicDrawingBoardProps {
  target: string;
  targetLabel?: string;
  emoji?: string;
  level: "kg" | "literacy";
  studentName: string;
  countryId: CountryId;
  teacherVoice: TeacherVoiceId;
  items?: { target: string; label: string; emoji?: string }[];
  onSelectTarget?: (target: string) => void;
  onReward: (xp: number, coins: number) => void;
  onCelebrate: () => void;
}

const PALETTE = [
  "#2563eb", // royal blue
  "#ef4444", // red
  "#10b981", // emerald
  "#f59e0b", // amber
  "#9333ea", // purple
  "#ec4899", // pink
  "#0f172a", // black ink
];

const RAINBOW = ["#ef4444", "#f97316", "#eab308", "#10b981", "#06b6d4", "#2563eb", "#9333ea", "#ec4899"];

export default function MagicDrawingBoard({
  target,
  targetLabel,
  emoji,
  level,
  studentName,
  countryId,
  teacherVoice,
  items,
  onSelectTarget,
  onReward,
  onCelebrate,
}: MagicDrawingBoardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const rainbowIdxRef = useRef(0);

  const [color, setColor] = useState(PALETTE[0]);
  const [rainbowMode, setRainbowMode] = useState(false);
  const [eraserMode, setEraserMode] = useState(false);
  const [brushSize, setBrushSize] = useState(level === "kg" ? 16 : 12);
  const [hasInk, setHasInk] = useState(false);
  const [showGuide, setShowGuide] = useState(true);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<DrawingEvalResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const clearBoard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasInk(false);
    setResult(null);
    setError(null);
    playTone("tap");
  };

  useEffect(() => {
    clearBoard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  const getPoint = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPoint(e);
    lastPtRef.current = pt;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, brushSize / 2, 0, Math.PI * 2);
    ctx.globalCompositeOperation = eraserMode ? "destination-out" : "source-over";
    ctx.fillStyle = rainbowMode ? RAINBOW[rainbowIdxRef.current % RAINBOW.length] : color;
    ctx.fill();
    setHasInk(true);
  };

  const handleMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx || !lastPtRef.current) return;

    const pt = getPoint(e);
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = brushSize;
    ctx.globalCompositeOperation = eraserMode ? "destination-out" : "source-over";
    if (rainbowMode && !eraserMode) {
      rainbowIdxRef.current += 1;
      ctx.strokeStyle = RAINBOW[Math.floor(rainbowIdxRef.current / 3) % RAINBOW.length];
    } else {
      ctx.strokeStyle = color;
    }
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();
    lastPtRef.current = pt;
    setHasInk(true);
  };

  const handleUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const handleEvaluate = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasInk) {
      setError("ارسم الحرف أو الكلمة بإصبعك على السبورة الأول!");
      return;
    }
    setChecking(true);
    setError(null);
    setResult(null);

    try {
      // Composite white background + user ink strokes cleanly for Vision AI evaluation
      const snap = document.createElement("canvas");
      snap.width = canvas.width;
      snap.height = canvas.height;
      const sctx = snap.getContext("2d");
      if (!sctx) throw new Error("تعذّر تجهيز الصورة.");
      sctx.fillStyle = "#ffffff";
      sctx.fillRect(0, 0, snap.width, snap.height);
      sctx.drawImage(canvas, 0, 0);
      const dataUrl = snap.toDataURL("image/png");
      const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);

      const res = await requestEvaluateDrawing({
        target,
        level,
        imageBase64: base64,
        studentName,
        countryId,
      });
      setResult(res);
      if (res.passed) {
        playClapCheer();
        playGameSfx("coin");
        onCelebrate();
        onReward(25, 15);
      } else {
        playTone("err");
        onReward(8, 5);
      }
      void speakHumanTeacher(`${res.encouragement} ${res.feedback}`, {
        voice: teacherVoice,
        tone: "hype",
        countryId,
        lang: "ar-EG",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذّر تقييم الخط حالياً، جرّب تاني.");
    } finally {
      setChecking(false);
    }
  };

  const speakTarget = () => {
    playTone("tap");
    void speakHumanTeacher(
      level === "kg"
        ? `يلا نكتب ونلون «${target}» يا شاطر!`
        : `ارسم أو اكتب «${target}» بإصبعك جوه الظل الفاتح، وبعدين اضغط قيّم خطي.`,
      { voice: teacherVoice, tone: "hype", countryId, lang: "ar-EG" }
    );
  };

  return (
    <section className="rounded-3xl bg-white dark:bg-slate-900 border-3 border-purple-300 dark:border-purple-800 p-5 sm:p-7 shadow-lg space-y-5">
      {/* Header & Target Quick Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-linear-to-br from-pink-500 via-purple-500 to-indigo-600 text-white flex items-center justify-center shadow-md">
            <Palette className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              سبورة الكتابة والتلوين الذكية 🎨
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              ارسم <strong>«{target}»</strong> بإصبعك أو لونها والمستر هيصحح خطك ويشجعك!
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={speakTarget}
          className="h-10 px-4 rounded-xl bg-royal-700 hover:bg-royal-800 text-white text-xs sm:text-sm font-display font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Volume2 className="w-4 h-4" />
          <span>اسمع الحرف</span>
        </button>
      </div>

      {/* Quick switch chips for letters/words */}
      {items && items.length > 0 && onSelectTarget && (
        <div className="flex flex-wrap items-center gap-2">
          {items.map((it) => {
            const active = it.target === target;
            return (
              <button
                key={`${it.target}-${it.label}`}
                type="button"
                onClick={() => onSelectTarget(it.target)}
                className={`h-10 px-4 rounded-2xl font-display font-extrabold text-sm sm:text-base transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? "bg-linear-to-l from-purple-600 to-pink-500 text-white shadow-md scale-[1.04]"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-purple-100 dark:hover:bg-purple-950/50"
                }`}
              >
                {it.emoji && <span>{it.emoji}</span>}
                <span>{it.target}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Color & Brush Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
        <div className="flex flex-wrap items-center gap-2">
          {PALETTE.map((hex) => {
            const active = !eraserMode && !rainbowMode && color === hex;
            return (
              <button
                key={hex}
                type="button"
                aria-label="اختيار لون القلم"
                onClick={() => {
                  setColor(hex);
                  setEraserMode(false);
                  setRainbowMode(false);
                }}
                className={`w-8 h-8 rounded-full transition-transform cursor-pointer border-2 ${
                  active ? "scale-120 border-slate-900 dark:border-white shadow-md" : "border-white/70"
                }`}
                style={{ backgroundColor: hex }}
              />
            );
          })}
          <button
            type="button"
            onClick={() => {
              setRainbowMode((r) => !r);
              setEraserMode(false);
            }}
            className={`h-8 px-3 rounded-full text-xs font-display font-extrabold cursor-pointer transition-all bg-linear-to-l from-rose-500 via-amber-400 to-blue-500 text-white ${
              rainbowMode && !eraserMode ? "ring-3 ring-slate-900 dark:ring-white scale-105" : "opacity-85"
            }`}
          >
            🌈 قوس قزح
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
            <span>السمك:</span>
            {([10, 16, 24] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setBrushSize(sz)}
                className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer ${
                  brushSize === sz ? "bg-purple-600 text-white" : "bg-white dark:bg-slate-700"
                }`}
              >
                <span
                  className="rounded-full bg-current block"
                  style={{ width: Math.max(5, sz * 0.45), height: Math.max(5, sz * 0.45) }}
                />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setEraserMode((e) => !e)}
            className={`h-8 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
              eraserMode ? "bg-amber-400 text-slate-950" : "bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200"
            }`}
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>ممحاة</span>
          </button>
          <button
            type="button"
            onClick={() => setShowGuide((g) => !g)}
            className="h-8 px-3 rounded-lg bg-white dark:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {showGuide ? "إخفاء الظل" : "إظهار الظل"}
          </button>
          <button
            type="button"
            onClick={clearBoard}
            className="h-8 px-3 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>مسح</span>
          </button>
        </div>
      </div>

      {/* Drawing Canvas with Dashed Tracing Guide */}
      <div className="relative rounded-3xl overflow-hidden border-4 border-dashed border-purple-300 dark:border-purple-700 bg-white shadow-inner select-none">
        {showGuide && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2"
          >
            <span
              className="font-display font-extrabold text-slate-200 leading-none text-center px-4"
              style={{ fontSize: target.length > 3 ? "clamp(3.2rem, 12vw, 6.5rem)" : "clamp(7rem, 22vw, 11rem)" }}
            >
              {target}
            </span>
            {(targetLabel || emoji) && (
              <span className="text-lg sm:text-xl font-bold text-slate-300">
                {emoji} {targetLabel}
              </span>
            )}
          </div>
        )}
        <canvas
          ref={canvasRef}
          width={760}
          height={340}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerCancel={handleUp}
          onPointerLeave={handleUp}
          className="relative z-10 w-full h-[260px] sm:h-[310px] touch-none cursor-crosshair block"
        />
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={checking || !hasInk}
          onClick={handleEvaluate}
          className="flex-1 min-w-[200px] h-14 px-6 rounded-2xl bg-linear-to-l from-emerald-500 via-teal-500 to-royal-700 hover:brightness-105 disabled:opacity-50 text-white font-display font-extrabold text-base inline-flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-all"
        >
          {checking ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
          <span>{checking ? "المستر بيصحح خطك وتلوينك..." : "قيّم خطي وتلويني ✨ (+15 عملة)"}</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-sm font-bold text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* AI Grading Result Card */}
      {result && (
        <div
          className={`p-5 rounded-3xl border-3 space-y-3 animate-pop-in ${
            result.passed
              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400"
              : "bg-amber-50 dark:bg-amber-950/40 border-amber-400"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`w-7 h-7 ${
                    s <= result.stars ? "text-amber-400 fill-amber-400" : "text-slate-300 dark:text-slate-700"
                  }`}
                />
              ))}
            </div>
            <div className="font-display text-2xl font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
              {result.score}%
            </div>
          </div>
          <div className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
            {result.encouragement}
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{result.feedback}</p>
        </div>
      )}
    </section>
  );
}
