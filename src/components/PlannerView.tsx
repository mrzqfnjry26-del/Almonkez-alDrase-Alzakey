import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  Calendar,
  Award,
  Camera,
  Check,
  Copy,
  Download,
  Gift,
  MessageCircle,
  Printer,
  Share2,
  Trash2,
  CheckCircle2,
  Plus,
  Moon,
  Sun,
  User,
  Volume2,
  Wallet,
  Coins,
  RotateCcw,
} from "lucide-react";
import { COUNTRIES_CATALOG, getCountryDef, getEffectiveTerm, isFullYearGrade, REWARD_ITEMS, TEACHER_VOICES } from "../data/curriculum";
import { speakHumanTeacher } from "../lib/audio";
import { getDialectProfile } from "../lib/locale";
import { getRankLabel, isValidReferralCode, normalizeReferralCode } from "../lib/storage";
import SocialLinks from "./SocialLinks";
import type {
  CertificateItem,
  CountryId,
  RedeemedReward,
  ScheduleItem,
  StudentProfile,
  StudyTerm,
  TeacherVoiceId,
  ThemeMode,
  VoiceTone,
} from "../types";

interface PlannerViewProps {
  student: StudentProfile;
  theme: ThemeMode;
  voiceTone: VoiceTone;
  teacherVoice: TeacherVoiceId;
  schedule: ScheduleItem[];
  certificates: CertificateItem[];
  redeemedRewards: RedeemedReward[];
  onToggleTheme: () => void;
  onVoiceToneChange: (tone: VoiceTone) => void;
  onTeacherVoiceChange: (voice: TeacherVoiceId) => void;
  onUpdateProfile: (patch: Partial<StudentProfile>) => void;
  onAddSchedule: (item: Omit<ScheduleItem, "id" | "done">) => void;
  onToggleSchedule: (id: string) => void;
  onDeleteSchedule: (id: string) => void;
  onResetAll: () => void;
  onSpendCoins: (amount: number, label: string, rewardId?: string) => string | null;
  onReward?: (xp: number, coins: number) => void;
  onReplayIntro?: () => void;
  requestedSection?: { tab: "schedule" | "certs" | "wallet" | "profile"; nonce: number } | null;
}

const SEAL_IMG = "/src/assets/images/certificate_seal_crest_1797800556432.jpg";
const CERT_PHOTO_KEY = "munqez_cert_photo_v1";
const DAYS = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverCircleImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  radius: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  const size = radius * 2;
  const imgRatio = img.width / Math.max(1, img.height);
  let drawW = size;
  let drawH = size;
  let offsetX = cx - radius;
  let offsetY = cy - radius;

  if (imgRatio > 1) {
    drawW = size * imgRatio;
    offsetX = cx - drawW / 2;
  } else {
    drawH = size / Math.max(0.01, imgRatio);
    offsetY = cy - drawH / 2;
  }
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  ctx.restore();
}

function compressPhotoFile(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : null;
      if (!dataUrl) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxSide = 512;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        try {
          resolve(canvas.toDataURL("image/jpeg", 0.88));
        } catch {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

export default function PlannerView({
  student,
  theme,
  voiceTone,
  teacherVoice,
  schedule,
  certificates,
  redeemedRewards,
  onToggleTheme,
  onVoiceToneChange,
  onTeacherVoiceChange,
  onUpdateProfile,
  onAddSchedule,
  onToggleSchedule,
  onDeleteSchedule,
  onResetAll,
  onSpendCoins,
  onReward,
  onReplayIntro,
  requestedSection,
}: PlannerViewProps) {
  const [section, setSection] = useState<"schedule" | "certs" | "wallet" | "profile">(
    requestedSection?.tab ?? "schedule"
  );
  const [walletNotice, setWalletNotice] = useState<string | null>(null);
  const [friendCodeInput, setFriendCodeInput] = useState("");
  const [refNotice, setRefNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedRef, setCopiedRef] = useState<"code" | "link" | null>(null);
  const [day, setDay] = useState("السبت");
  const [time, setTime] = useState("18:00");
  const [subject, setSubject] = useState("");
  const [durationMin, setDurationMin] = useState(45);
  const [activeCert, setActiveCert] = useState<CertificateItem | null>(certificates[0] ?? null);
  const [sealFailed, setSealFailed] = useState(false);
  const [certPhoto, setCertPhoto] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(CERT_PHOTO_KEY);
    } catch {
      return null;
    }
  });
  const [certNotice, setCertNotice] = useState<string | null>(null);
  const [downloadingCert, setDownloadingCert] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (requestedSection?.tab) {
      setSection(requestedSection.tab);
    }
  }, [requestedSection?.tab, requestedSection?.nonce]);

  useEffect(() => {
    if (!activeCert && certificates.length > 0) {
      setActiveCert(certificates[0]);
    }
  }, [certificates, activeCert]);

  const showCertNotice = (msg: string) => {
    setCertNotice(msg);
    window.setTimeout(() => setCertNotice(null), 2600);
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const compressed = await compressPhotoFile(file);
    if (!compressed) {
      showCertNotice("تعذّر قراءة الصورة، جرّب صورة أخرى.");
      return;
    }
    setCertPhoto(compressed);
    try {
      window.localStorage.setItem(CERT_PHOTO_KEY, compressed);
    } catch {
      // ignore storage quota errors
    }
    showCertNotice("تمت إضافة صورتك داخل الإطار الذهبي بنجاح ✨");
  };

  const handleRemoveCertPhoto = () => {
    setCertPhoto(null);
    try {
      window.localStorage.removeItem(CERT_PHOTO_KEY);
    } catch {
      // ignore
    }
  };

  const handleDownloadCertPng = async () => {
    if (!activeCert || downloadingCert) return;
    setDownloadingCert(true);
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      const width = 1200;
      const height = 860;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Warm academic parchment background
      const bg = ctx.createRadialGradient(width / 2, height / 2, 120, width / 2, height / 2, 760);
      bg.addColorStop(0, "#ffffff");
      bg.addColorStop(0.75, "#fffcf3");
      bg.addColorStop(1, "#f7eed6");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Outer royal navy frame
      drawRoundedRect(ctx, 26, 26, width - 52, height - 52, 28);
      ctx.strokeStyle = "#172554";
      ctx.lineWidth = 10;
      ctx.stroke();

      // Inner gold ornate border
      const goldGrad = ctx.createLinearGradient(0, 0, width, height);
      goldGrad.addColorStop(0, "#d97706");
      goldGrad.addColorStop(0.5, "#f59e0b");
      goldGrad.addColorStop(1, "#b45309");
      drawRoundedRect(ctx, 48, 48, width - 96, height - 96, 20);
      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 4;
      ctx.stroke();

      // Golden corner diamonds
      const corners = [
        [68, 68],
        [width - 68, 68],
        [68, height - 68],
        [width - 68, height - 68],
      ];
      ctx.fillStyle = "#d97706";
      for (const [cx, cy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx, cy - 11);
        ctx.lineTo(cx + 11, cy);
        ctx.lineTo(cx, cy + 11);
        ctx.lineTo(cx - 11, cy);
        ctx.closePath();
        ctx.fill();
      }

      // Golden circular frame (student photo or academic crest)
      const cx = width / 2;
      const photoCy = 186;
      const photoR = 82;

      ctx.save();
      ctx.shadowColor = "rgba(180,83,9,0.28)";
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.arc(cx, photoCy, photoR + 10, 0, Math.PI * 2);
      ctx.fillStyle = goldGrad;
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(cx, photoCy, photoR + 3, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();

      const photoImg = certPhoto ? await loadImageElement(certPhoto) : null;
      if (photoImg) {
        drawCoverCircleImage(ctx, photoImg, cx, photoCy, photoR);
      } else {
        const sealImg = await loadImageElement(SEAL_IMG);
        if (sealImg) {
          drawCoverCircleImage(ctx, sealImg, cx, photoCy, photoR);
        } else {
          ctx.beginPath();
          ctx.arc(cx, photoCy, photoR, 0, Math.PI * 2);
          ctx.fillStyle = "#fef3c7";
          ctx.fill();
          ctx.fillStyle = "#b45309";
          ctx.font = '900 56px "Cairo", "Tajawal", sans-serif';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("🏆", cx, photoCy + 4);
        }
      }

      ctx.textBaseline = "alphabetic";
      ctx.direction = "rtl";
      ctx.textAlign = "center";

      // Brand subtitle
      ctx.fillStyle = "#b45309";
      ctx.font = 'bold 24px "Cairo", "Tajawal", sans-serif';
      ctx.fillText("المُنقذ الدراسي الذكي · العام الدراسي 2026 / 2027", cx, 326);

      // Main certificate title
      ctx.fillStyle = "#172554";
      ctx.font = '900 58px "Cairo", "Tajawal", sans-serif';
      ctx.fillText("شهادة تفوق وتميّز", cx, 400);

      // Certification phrase
      ctx.fillStyle = "#475569";
      ctx.font = '600 26px "Cairo", "Tajawal", sans-serif';
      ctx.fillText("تشهد المنصة بأن الطالب / الطالبة", cx, 456);

      // Student name with golden underline
      ctx.fillStyle = "#0f172a";
      ctx.font = '900 54px "Cairo", "Tajawal", sans-serif';
      ctx.fillText(activeCert.studentName, cx, 526);
      const nameW = Math.min(640, Math.max(260, ctx.measureText(activeCert.studentName).width + 64));
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - nameW / 2, 546);
      ctx.lineTo(cx + nameW / 2, 546);
      ctx.stroke();

      // Achievement details
      ctx.fillStyle = "#1e293b";
      ctx.font = '600 28px "Cairo", "Tajawal", sans-serif';
      ctx.fillText(`من الصف ${activeCert.grade} — ${activeCert.governorate}`, cx, 600);

      ctx.font = 'bold 30px "Cairo", "Tajawal", sans-serif';
      ctx.fillStyle = "#0f766e";
      ctx.fillText(`قد أتمّ بنجاح اختبار «${activeCert.title}»`, cx, 652);

      // Score golden pill
      const scoreText = `التقدير: ${activeCert.score}`;
      ctx.font = '900 32px "Cairo", "Tajawal", sans-serif';
      const pillW = Math.max(280, ctx.measureText(scoreText).width + 72);
      drawRoundedRect(ctx, cx - pillW / 2, 678, pillW, 56, 28);
      ctx.fillStyle = "#fef3c7";
      ctx.fill();
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = "#92400e";
      ctx.fillText(scoreText, cx, 717);

      // Footer
      ctx.fillStyle = "#64748b";
      ctx.font = '600 22px "Cairo", "Tajawal", sans-serif';
      ctx.fillText(`صدرت بتاريخ ${activeCert.date} · بالتوفيق والنجاح الدائم 🌟`, cx, 778);

      const triggerDownload = (href: string) => {
        const a = document.createElement("a");
        a.href = href;
        const safeName = (activeCert.studentName || "طالب").replace(/\s+/g, "-");
        a.download = `شهادة-تفوق-${safeName}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      };

      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          triggerDownload(url);
          window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        } else {
          triggerDownload(canvas.toDataURL("image/png"));
        }
        showCertNotice("تم تحميل الشهادة كصورة عالية الجودة على جهازك 📥");
      }, "image/png");
    } finally {
      setDownloadingCert(false);
    }
  };

  const handleNativeShareCert = async (cert: CertificateItem) => {
    const shareUrl = window.location.origin;
    const shareText = `🏆 الحمد لله! حصلت على شهادة تفوق في «${cert.title}» بتقدير ${cert.score} على منصة المُنقذ الدراسي الذكي! ذاكر والعب وتفوق معايا 🚀`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `شهادة تفوق ${cert.studentName} — المُنقذ الدراسي الذكي`,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      showCertNotice("تم نسخ رسالة التهنئة ورابط المنصة للمشاركة مع أصحابك 🔗");
    } catch {
      showCertNotice("انسخ الرابط من المتصفح وشاركه مع أصحابك 🔗");
    }
  };

  const [editName, setEditName] = useState(student.name);
  const [editCountry, setEditCountry] = useState<CountryId>(student.country);
  const editCountryDef = getCountryDef(editCountry);
  const [editGrade, setEditGrade] = useState(student.grade);
  const [editTerm, setEditTerm] = useState<StudyTerm>(getEffectiveTerm(student.grade, student.term));
  const [editGov, setEditGov] = useState(student.governorate);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleEditCountryChange = (nextCountry: CountryId) => {
    setEditCountry(nextCountry);
    const def = getCountryDef(nextCountry);
    const nextGrade = def.grades[Math.min(def.grades.length - 1, nextCountry === "egypt" ? 8 : 4)] || def.grades[0];
    setEditGrade(nextGrade);
    setEditTerm(getEffectiveTerm(nextGrade, editTerm));
    setEditGov(def.regions[0]);
  };

  const handleEditGradeChange = (nextGrade: string) => {
    setEditGrade(nextGrade);
    setEditTerm(getEffectiveTerm(nextGrade, editTerm));
  };

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) return;
    onAddSchedule({ day, time, subject: subject.trim(), durationMin });
    setSubject("");
  };

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    const def = getCountryDef(editCountry);
    onUpdateProfile({
      name: editName.trim() || student.name,
      country: def.id,
      curriculumLabel: def.curriculumLabel,
      curriculumLang: def.lang,
      grade: editGrade,
      term: getEffectiveTerm(editGrade, editTerm),
      governorate: editGov,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const previewVoice = (voiceId: TeacherVoiceId) => {
    const previewDialect = getDialectProfile(editCountry);
    speakHumanTeacher(previewDialect.voicePreview(editName.trim() || student.name), {
      voice: voiceId,
      tone: voiceTone,
      countryId: editCountry,
      lang: previewDialect.speechLang,
    });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            جدولي وشهاداتي وحسابي
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            نظّم مواعيد مذاكرتك، اطبع شهادات تفوقك، واختر الدولة والمنهج لتتغير اللغة واللهجة تلقائياً.
          </p>
        </div>
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => setSection("schedule")}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              section === "schedule"
                ? "bg-white dark:bg-slate-900 text-royal-700 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>الجدول الذكي</span>
          </button>
          <button
            type="button"
            onClick={() => setSection("certs")}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              section === "certs"
                ? "bg-white dark:bg-slate-900 text-royal-700 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>شهاداتي ({certificates.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSection("wallet")}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              section === "wallet"
                ? "bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>حصالتي ({student.coins})</span>
          </button>
          <button
            type="button"
            onClick={() => setSection("profile")}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              section === "profile"
                ? "bg-white dark:bg-slate-900 text-royal-700 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>حسابي</span>
          </button>
        </div>
      </div>

      {/* 1. Schedule */}
      {section === "schedule" && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleAdd}
            className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              إضافة جلسة مذاكرة
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">اليوم</label>
              <select
                value={day}
                onChange={(e) => setDay(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">الوقت</label>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">المدة (دقيقة)</label>
                <input
                  type="number"
                  min={15}
                  max={180}
                  step={5}
                  value={durationMin}
                  onChange={(e) => setDurationMin(Number(e.target.value) || 45)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">المادة أو الدرس</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="مثال: مراجعة الجبر"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full h-10 bg-royal-700 hover:bg-royal-800 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>أضف للجدول</span>
            </button>
          </form>

          <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 font-display text-base font-bold text-slate-900 dark:text-white">
              خطة الأسبوع ({schedule.filter((s) => s.done).length}/{schedule.length} مكتمل)
            </div>
            {schedule.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                جدولك فاضي حالياً. أضف أول جلسة مذاكرة على اليمين.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {schedule.map((item) => (
                  <div
                    key={item.id}
                    className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleSchedule(item.id)}
                      className="flex items-center gap-3.5 text-right flex-1 min-w-0 cursor-pointer"
                    >
                      <CheckCircle2
                        className={`w-5 h-5 shrink-0 ${
                          item.done ? "text-nile-600" : "text-slate-300 dark:text-slate-600"
                        }`}
                      />
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-medium ${
                            item.done
                              ? "line-through text-slate-400"
                              : "text-slate-900 dark:text-white"
                          }`}
                        >
                          {item.subject}
                        </div>
                        <div className="text-xs text-slate-500 tabular-nums">
                          <span>{item.day}</span>
                          <span className="mx-1.5">·</span>
                          <span>{item.time}</span>
                          <span className="mx-1.5">·</span>
                          <span>{item.durationMin} دقيقة</span>
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSchedule(item.id)}
                      aria-label="حذف الجلسة"
                      className="text-slate-400 hover:text-red-600 p-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Certificates */}
      {section === "certs" && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 space-y-3 no-print">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">شهاداتك المحفوظة</h2>
            {certificates.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 text-sm text-slate-500">
                حل امتحان من قسم «ذاكر» واحصل على 60% فأكثر لصدور أول شهادة تفوق باسمك تلقائياً.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                {certificates.map((cert) => (
                  <button
                    key={cert.id}
                    type="button"
                    onClick={() => setActiveCert(cert)}
                    className={`w-full p-4 text-right transition-colors cursor-pointer ${
                      activeCert?.id === cert.id
                        ? "bg-royal-50 dark:bg-blue-950/40"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    }`}
                  >
                    <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {cert.title}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      <span>{cert.score}</span>
                      <span className="mx-1.5">·</span>
                      <span>{cert.date}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-8 space-y-4">
            {activeCert ? (
              <>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                  aria-label="اختيار صورة الطالب للشهادة"
                />

                <div className="printable-certificate relative bg-linear-to-b from-white via-amber-50/30 to-amber-50/60 border-[6px] border-royal-900 rounded-3xl p-7 sm:p-11 text-center space-y-5 text-slate-900 shadow-xl overflow-hidden">
                  <div className="absolute inset-2.5 rounded-2xl border-2 border-amber-400/80 pointer-events-none" />

                  <div className="relative z-10 flex flex-col items-center gap-2">
                    <div className="w-28 h-28 sm:w-32 sm:h-32 mx-auto rounded-full p-1 bg-linear-to-br from-amber-300 via-amber-500 to-yellow-600 shadow-lg">
                      <div className="w-full h-full rounded-full overflow-hidden border-2 border-white bg-amber-50 flex items-center justify-center">
                        {certPhoto ? (
                          <img
                            src={certPhoto}
                            alt={`صورة الطالب ${activeCert.studentName}`}
                            className="w-full h-full object-cover"
                          />
                        ) : !sealFailed ? (
                          <img
                            src={SEAL_IMG}
                            alt="ختم شهادة التفوق الأكاديمي"
                            referrerPolicy="no-referrer"
                            onError={() => setSealFailed(true)}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Award className="w-12 h-12 text-brass-600" />
                        )}
                      </div>
                    </div>
                    {certPhoto && (
                      <button
                        type="button"
                        onClick={handleRemoveCertPhoto}
                        className="no-print text-[11px] font-bold text-slate-500 hover:text-red-600 cursor-pointer"
                      >
                        إزالة الصورة
                      </button>
                    )}
                  </div>

                  <p className="relative z-10 text-xs sm:text-sm font-bold text-amber-700 tracking-wide">
                    المُنقذ الدراسي الذكي · العام الدراسي 2026 / 2027
                  </p>
                  <h3 className="relative z-10 font-display text-3xl sm:text-4xl font-extrabold text-royal-900">
                    شهادة تفوق وتميّز
                  </h3>
                  <p className="relative z-10 text-sm text-slate-600">تشهد المنصة بأن الطالب / الطالبة</p>
                  <div className="relative z-10 font-display text-2xl sm:text-3xl font-extrabold text-slate-900 pb-2 border-b-[3px] border-amber-400 inline-block px-8">
                    {activeCert.studentName}
                  </div>
                  <p className="relative z-10 text-sm sm:text-base text-slate-700 leading-relaxed max-w-md mx-auto">
                    من الصف <strong>{activeCert.grade}</strong> —{" "}
                    <strong>{activeCert.governorate}</strong>، قد أتمّ بنجاح اختبار{" "}
                    <strong>«{activeCert.title}»</strong>
                  </p>
                  <div className="relative z-10 inline-flex items-center gap-2 px-6 py-2 rounded-full bg-amber-100 border-2 border-amber-400 text-amber-900 font-display text-base sm:text-lg font-extrabold tabular-nums">
                    <span>التقدير: {activeCert.score}</span>
                  </div>
                  <p className="relative z-10 text-xs text-slate-500 pt-1">
                    صدرت بتاريخ {activeCert.date} · بالتوفيق والنجاح الدائم 🌟
                  </p>
                </div>

                {certNotice && (
                  <div className="no-print px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-xs sm:text-sm font-bold text-emerald-800 dark:text-emerald-200 text-center">
                    {certNotice}
                  </div>
                )}

                {/* Photo, PNG Download & Print Actions */}
                <div className="no-print flex flex-wrap items-center justify-center sm:justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="h-11 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 shadow-sm cursor-pointer transition-colors"
                  >
                    <Camera className="w-4 h-4 shrink-0" />
                    <span>📷 أضف صورتك على الشهادة</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadCertPng}
                      disabled={downloadingCert}
                      className="h-11 px-4 rounded-xl bg-linear-to-l from-royal-700 to-teal-600 hover:brightness-105 text-white font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
                    >
                      <Download className="w-4 h-4 shrink-0" />
                      <span>{downloadingCert ? "جاري التجهيز..." : "📥 تحميل الشهادة كصورة"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="h-11 px-4 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-white rounded-xl text-xs sm:text-sm font-display font-bold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Printer className="w-4 h-4 shrink-0" />
                      <span>طباعة الشهادة</span>
                    </button>
                  </div>
                </div>

                {/* Vibrant Instant Share Buttons */}
                {(() => {
                  const shareUrl = window.location.origin;
                  const shareMsg = `🏆 الحمد لله! حصلت على شهادة تفوق في «${activeCert.title}» بتقدير ${activeCert.score} على منصة المُنقذ الدراسي الذكي! جرّب المنصة وذاكر بذكاء 🚀\n${shareUrl}`;
                  const waHref = `https://wa.me/?text=${encodeURIComponent(shareMsg)}`;
                  const fbHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                    shareUrl
                  )}&quote=${encodeURIComponent(shareMsg)}`;
                  return (
                    <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
                      <p className="text-xs font-display font-bold text-slate-600 dark:text-slate-300 text-center">
                        فرّح أهلك وصحابك بتفوقك وشارك شهادتك فوراً 🎉
                      </p>
                      <div className="grid sm:grid-cols-3 gap-2.5">
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-11 px-4 rounded-xl bg-[#25D366] hover:bg-[#1ebe5a] text-white font-display font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
                        >
                          <MessageCircle className="w-4 h-4 shrink-0" />
                          <span>شارك على واتساب 💬</span>
                        </a>
                        <a
                          href={fbHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-11 px-4 rounded-xl bg-[#1877F2] hover:bg-[#1464d1] text-white font-display font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
                        >
                          <Share2 className="w-4 h-4 shrink-0" />
                          <span>شارك على فيسبوك 📘</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleNativeShareCert(activeCert)}
                          className="h-11 px-4 rounded-xl bg-linear-to-l from-indigo-600 to-royal-700 hover:brightness-105 text-white font-display font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all"
                        >
                          <Share2 className="w-4 h-4 shrink-0" />
                          <span>مشاركة مع أصحابك 🔗</span>
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </>
            ) : (
              <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-12 text-center text-sm text-slate-500">
                اختر شهادة لعرضها وتحميلها ومشاركتها.
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2.5 Coin Wallet & Rewards Store */}
      {section === "wallet" && (
        <div className="space-y-6 max-w-3xl mx-auto">
          {/* Top Centered Gold/Orange Balance Card */}
          <div className="rounded-3xl bg-linear-to-bl from-amber-400 via-orange-500 to-amber-600 text-white px-6 py-9 sm:py-11 text-center shadow-lg space-y-2">
            <div className="w-16 h-16 mx-auto rounded-full bg-white/20 border-2 border-amber-200/70 flex items-center justify-center shadow-inner">
              <Coins className="w-9 h-9 text-amber-100" />
            </div>
            <p className="text-sm sm:text-base font-bold text-amber-50 pt-1">
              حصالتك الحالية
            </p>
            <div className="font-display text-4xl sm:text-5xl font-extrabold tabular-nums tracking-tight drop-shadow-xs">
              {student.coins} عملة
            </div>
            <p className="text-xs sm:text-sm text-amber-50/95 font-medium pt-1">
              اجمع أكثر من الدروس والألعاب والمشاركات
            </p>
          </div>

          {walletNotice && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-300 dark:border-emerald-800 text-sm font-bold text-emerald-800 dark:text-emerald-200 text-center">
              {walletNotice}
            </div>
          )}

          {/* Clean White Rewards Redemption Card (exact 4 items in order) */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <span>✨ استبدل عملاتك بجوائز</span>
            </h2>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {REWARD_ITEMS.map((item) => {
                const canAfford = student.coins >= item.cost;
                const pct = Math.min(100, Math.round((student.coins / item.cost) * 100));
                return (
                  <div
                    key={item.id}
                    className="py-4 first:pt-2 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div
                        className={`w-13 h-13 rounded-2xl bg-linear-to-br ${item.accent} flex items-center justify-center text-2xl shrink-0 shadow-xs`}
                        aria-hidden="true"
                      >
                        {item.emoji}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="font-display text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                          {item.title}
                        </div>
                        <div className="inline-flex items-center gap-1 text-xs sm:text-sm font-display font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
                          <Coins className="w-3.5 h-3.5" />
                          <span>{item.cost} عملة</span>
                        </div>
                        {!canAfford && (
                          <div className="pt-0.5 max-w-xs space-y-1">
                            <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-linear-to-l from-amber-400 to-orange-500 rounded-full transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                              متبقي {item.cost - student.coins} عملة ({pct}%)
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => {
                        const claimCode = onSpendCoins(item.cost, item.title, item.id);
                        setWalletNotice(
                          claimCode
                            ? `مبروك! تم استبدال «${item.title}» بنجاح 🎉 — كود جائزتك: ${claimCode}`
                            : "رصيدك غير كافٍ حالياً، كمّل مذاكرة وألعاب واجمع عملات أكثر!"
                        );
                      }}
                      className={`h-11 px-6 rounded-xl text-sm font-display font-extrabold shrink-0 transition-all cursor-pointer disabled:cursor-not-allowed ${
                        canAfford
                          ? "bg-emerald-700 hover:bg-emerald-800 text-white shadow-sm active:scale-95"
                          : "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500"
                      }`}
                    >
                      استبدل
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Invite & Earn Referral Card */}
          {(() => {
            const myCode = student.referralCode || "MNQ-2026";
            const origin = typeof window !== "undefined" ? window.location.origin : "https://example.com";
            const inviteUrl = `${origin}/?ref=${encodeURIComponent(myCode)}`;
            const waText = `🎁 حمّل تطبيق «المُنقذ الدراسي الذكي» واستخدم كود الدعوة بتاعي (${myCode}) عشان تاخد 100 عملة هدية تحميل + 50 عملة إضافية فوراً تتحول لجوائز حقيقية (كروت شحن موبايل أو أدوات مدرسية)!\n${inviteUrl}`;
            const waUrl = `https://wa.me/?text=${encodeURIComponent(waText)}`;

            const copyText = async (txt: string, kind: "code" | "link") => {
              try {
                await navigator.clipboard.writeText(txt);
              } catch {
                const ta = document.createElement("textarea");
                ta.value = txt;
                ta.style.position = "fixed";
                ta.style.opacity = "0";
                document.body.appendChild(ta);
                ta.select();
                document.execCommand("copy");
                document.body.removeChild(ta);
              }
              setCopiedRef(kind);
              window.setTimeout(() => setCopiedRef(null), 2000);
            };

            const handleClaimFriendCode = () => {
              const clean = normalizeReferralCode(friendCodeInput);
              if (student.referralBonusClaimed) {
                setRefNotice({ ok: false, text: "أنت استلمت هدية كود الدعوة قبل كده بالفعل!" });
                return;
              }
              if (!clean || !isValidReferralCode(clean)) {
                setRefNotice({ ok: false, text: "اكتب كود دعوة صحيح زي: MNQ-ABCD" });
                return;
              }
              if (clean === myCode) {
                setRefNotice({ ok: false, text: "ده كودك الشخصي! دخّل كود دعوة صاحبك عشان تكسبوا +50 عملة." });
                return;
              }
              onUpdateProfile({
                referredBy: clean,
                referralBonusClaimed: true,
              });
              onReward?.(20, 50);
              setFriendCodeInput("");
              setRefNotice({
                ok: true,
                text: `🎉 مبروك! تم تفعيل كود الدعوة ${clean} وكسبت +50 عملة ذهبية فوراً!`,
              });
            };

            return (
              <section className="rounded-3xl bg-linear-to-bl from-emerald-800 via-teal-700 to-royal-800 text-white p-5 sm:p-6 shadow-lg border-2 border-amber-300/60 space-y-5">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                    <Gift className="w-4 h-4" />
                    <span>حمّل واكسب · ادعُ أصحابك واربح</span>
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold">
                    🎁 ادعُ أصحابك واكسب فلوس وعملات
                  </h2>
                  <p className="text-xs sm:text-sm text-emerald-50/90 leading-relaxed">
                    كل ما صاحبك يحمّل التطبيق ويسجل بكودك، إنتوا الاتنين تكسبوا <strong>+50 عملة ذهبية إضافية</strong> تتحوّل لجوائز حقيقية (كروت شحن موبايل أو أدوات مدرسية)!
                  </p>
                </div>

                {/* Personal Referral Code Box */}
                <div className="rounded-2xl bg-white/12 border border-white/25 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold text-amber-200">كود الدعوة الخاص بيك</div>
                    <div dir="ltr" className="font-mono text-2xl sm:text-3xl font-extrabold tracking-widest text-white mt-0.5">
                      {myCode}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void copyText(myCode, "code")}
                      className="h-10 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedRef === "code" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      <span>{copiedRef === "code" ? "تم نسخ الكود ✓" : "نسخ الكود"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void copyText(inviteUrl, "link")}
                      className="h-10 px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-display font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedRef === "link" ? <Check className="w-4 h-4 text-emerald-300" /> : <Share2 className="w-4 h-4" />}
                      <span>{copiedRef === "link" ? "تم نسخ الرابط ✓" : "نسخ رابط التحميل"}</span>
                    </button>
                  </div>
                </div>

                {/* Big WhatsApp Share Link (NO window.open) */}
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-13 px-5 rounded-2xl bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 font-display font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-md transition-transform active:scale-[0.99]"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>شارك رابط التحميل على واتساب 💬</span>
                </a>

                {/* Optional: Claim friend's referral code */}
                <div className="pt-3 border-t border-white/15 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-100 font-bold">
                    <span>عندك كود دعوة من صاحبك؟ دخّله واكسب +50 عملة فوراً:</span>
                    {student.referralBonusClaimed && (
                      <span className="text-amber-300">✓ تم تفعيل كود ({student.referredBy})</span>
                    )}
                  </div>
                  {!student.referralBonusClaimed && (
                    <div className="flex flex-wrap sm:flex-nowrap gap-2">
                      <input
                        type="text"
                        dir="ltr"
                        value={friendCodeInput}
                        onChange={(e) => setFriendCodeInput(e.target.value.toUpperCase())}
                        placeholder="MNQ-XXXX"
                        maxLength={12}
                        className="flex-1 min-w-[140px] h-10 px-3 rounded-xl bg-white text-slate-900 font-mono text-sm text-center placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-300"
                      />
                      <button
                        type="button"
                        onClick={handleClaimFriendCode}
                        className="h-10 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-xs sm:text-sm shrink-0 cursor-pointer"
                      >
                        تفعيل (+50 عملة)
                      </button>
                    </div>
                  )}
                  {refNotice && (
                    <div
                      className={`text-xs font-bold px-3 py-2 rounded-xl ${
                        refNotice.ok
                          ? "bg-emerald-950/60 text-emerald-200 border border-emerald-400/40"
                          : "bg-white/15 text-amber-200"
                      }`}
                    >
                      {refNotice.text}
                    </div>
                  )}
                </div>
              </section>
            );
          })()}

          {/* Clean White Card: How to Earn More Coins */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
            <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
              إزاي تجمع عملات أكثر؟
            </h3>
            <ul className="space-y-3 text-sm">
              {[
                { label: "هدية تحميل التطبيق لأول مرة", reward: "+100 عملة", emoji: "🎉" },
                { label: "دعوة صديق يحمّل التطبيق بكودك", reward: "+50 عملة لكما", emoji: "🎁" },
                { label: "حل الدروس والامتحانات التفاعلية", reward: "حتى +20 عملة", emoji: "📝" },
                { label: "الفوز في الألعاب التعليمية والتحديات", reward: "+10 عملات", emoji: "🎮" },
                { label: "فتح مذكرة ليالي الامتحان (زتونة المادة)", reward: "+20 عملة", emoji: "⚡" },
                { label: "قراءة وأنشطة واحة القيم والإيمان", reward: "+5 عملات", emoji: "🌟" },
                { label: "المشاركة اليومية وشرح الدروس الجديدة", reward: "+5 عملات", emoji: "📖" },
                { label: "سؤال المستر بالصوت أو مصحح القلم الأحمر", reward: "+3 إلى +5 عملات", emoji: "🎙️" },
              ].map((tip) => (
                <li
                  key={tip.label}
                  className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800 last:border-b-0"
                >
                  <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <span className="text-lg" aria-hidden="true">{tip.emoji}</span>
                    <span>{tip.label}</span>
                  </span>
                  <span className="text-xs font-display font-extrabold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg whitespace-nowrap tabular-nums">
                    {tip.reward}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Redeemed Rewards History */}
          {redeemedRewards.length > 0 && (
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-3">
              <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                سجل جوائزك المستبدلة ({redeemedRewards.length})
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {redeemedRewards.map((r) => (
                  <div key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div>
                      <div className="font-display font-bold text-slate-900 dark:text-white">{r.title}</div>
                      <div className="text-xs text-slate-500">{r.date} · {r.cost} عملة</div>
                    </div>
                    <span className="px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      {r.claimCode}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* 3. Profile, Country/Curriculum & Egyptian Male Voice Preferences */}
      {section === "profile" && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              بيانات الطالب والمنهج
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">الاسم</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                الدولة / نوع المنهج
              </label>
              <select
                value={editCountry}
                onChange={(e) => handleEditCountryChange(e.target.value as CountryId)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              >
                {COUNTRIES_CATALOG.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {c.curriculumLabel}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  الصف الدراسي
                </label>
                <select
                  value={editGrade}
                  onChange={(e) => handleEditGradeChange(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                >
                  {editCountryDef.grades.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {editCountryDef.regionLabel}
                </label>
                <select
                  value={editGov}
                  onChange={(e) => setEditGov(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                >
                  {editCountryDef.regions.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                الفصل الدراسي
              </label>
              {isFullYearGrade(editGrade) ? (
                <div className="h-10 px-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-display font-bold flex items-center justify-center">
                  المنهج الكامل (عام دراسي كامل)
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditTerm("term1")}
                    className={`h-10 rounded-xl border-2 text-xs sm:text-sm font-display font-bold transition-colors cursor-pointer ${
                      editTerm !== "term2"
                        ? "border-royal-700 bg-royal-700 text-white"
                        : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    الترم الأول
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditTerm("term2")}
                    className={`h-10 rounded-xl border-2 text-xs sm:text-sm font-display font-bold transition-colors cursor-pointer ${
                      editTerm === "term2"
                        ? "border-royal-700 bg-royal-700 text-white"
                        : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    الترم الثاني
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                className="h-10 px-5 bg-royal-700 hover:bg-royal-800 text-white rounded-lg text-sm font-medium cursor-pointer"
              >
                حفظ التغييرات وتحديث المواد
              </button>
              {savedNotice && (
                <span className="text-xs text-nile-700 dark:text-emerald-400">
                  تم الحفظ وتحديث المنهج بنجاح
                </span>
              )}
            </div>
          </form>

          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              صوت المعلم واللهجة والإعدادات
            </h2>
            <div className="p-3 rounded-xl bg-royal-50/70 dark:bg-blue-950/35 border border-royal-200 dark:border-blue-900 text-xs text-royal-800 dark:text-blue-200 flex items-center justify-between gap-2">
              <span className="font-medium">اللهجة واللغة المفعّلة تلقائياً:</span>
              <span className="font-display font-extrabold">{getDialectProfile(editCountry).dialectLabel}</span>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm tabular-nums border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <div className="text-xs text-slate-500">النقاط</div>
                <div className="font-display text-xl font-bold text-royal-800 dark:text-blue-400">
                  {student.xp} XP
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">المستوى</div>
                <div className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {getRankLabel(student.xp)}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                اختر نبرة صوت المعلم (رجالي بشري طبيعي)
              </span>
              <div className="space-y-2">
                {TEACHER_VOICES.map((v) => {
                  const active = teacherVoice === v.id;
                  return (
                    <div
                      key={v.id}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                        active
                          ? "border-royal-700 bg-royal-50/70 dark:bg-blue-950/40"
                          : "border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onTeacherVoiceChange(v.id)}
                        className="text-right flex-1 min-w-0 cursor-pointer"
                      >
                        <div className="text-xs font-bold text-slate-900 dark:text-white">{v.label}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">{v.desc}</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => previewVoice(v.id)}
                        className="h-8 px-2.5 rounded-lg border border-slate-300 dark:border-slate-600 text-xs flex items-center gap-1 hover:bg-white dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>جرّب</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-sm text-slate-700 dark:text-slate-300">المظهر</span>
              <button
                type="button"
                onClick={onToggleTheme}
                className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                <span>{theme === "dark" ? "الوضع الفاتح" : "الوضع الداكن"}</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-slate-700 dark:text-slate-300">أسلوب المدرس</span>
              <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => onVoiceToneChange("hype")}
                  className={`px-3 py-1.5 text-xs rounded-md cursor-pointer ${
                    voiceTone === "hype" ? "bg-white dark:bg-slate-900 font-medium shadow-xs" : "text-slate-500"
                  }`}
                >
                  حماسي
                </button>
                <button
                  type="button"
                  onClick={() => onVoiceToneChange("calm")}
                  className={`px-3 py-1.5 text-xs rounded-md cursor-pointer ${
                    voiceTone === "calm" ? "bg-white dark:bg-slate-900 font-medium shadow-xs" : "text-slate-500"
                  }`}
                >
                  هادي
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                تواصل معنا وتابع المراجعات والشروحات:
              </div>
              <SocialLinks variant="stacked" />
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2.5">
              {onReplayIntro && (
                <button
                  type="button"
                  onClick={onReplayIntro}
                  className="w-full h-11 px-4 rounded-xl bg-royal-50 dark:bg-blue-950/50 border border-royal-200 dark:border-blue-800 text-royal-800 dark:text-blue-200 hover:bg-royal-100 dark:hover:bg-blue-950 font-display font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" />
                  <span>🔄 عرض الجولة التعريفية من البداية</span>
                </button>
              )}
              <button
                type="button"
                onClick={onResetAll}
                className="text-xs text-red-600 hover:underline cursor-pointer self-center pt-1"
              >
                العودة لشاشة التسجيل من جديد
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
