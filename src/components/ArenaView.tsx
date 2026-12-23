import { useEffect, useMemo, useState } from "react";
import { Share2, Check, Timer, Flame, Trophy } from "lucide-react";
import { COUNTRIES_CATALOG, getCountryDef, QUICK_CHALLENGE_BANK } from "../data/curriculum";
import { playGameSfx, playTeacherCheer, playTone } from "../lib/audio";
import { buildGovernorateBoard, getRankLabel } from "../lib/storage";
import type { StudentProfile, TeacherVoiceId } from "../types";

interface ArenaViewProps {
  student: StudentProfile;
  teacherVoice?: TeacherVoiceId;
  onReward: (xp: number, coins: number) => void;
  onCelebrate: () => void;
}

const TROPHY_IMG = "/src/assets/images/arena_trophy_banner_1797800556024.jpg";

function getSecondsUntilMidnight(): number {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(23, 59, 59, 999);
  return Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
}

export default function ArenaView({ student, teacherVoice = "Charon", onReward, onCelebrate }: ArenaViewProps) {
  const countryDef = getCountryDef(student.country);
  const [govFilter, setGovFilter] = useState("الكل");
  const [copied, setCopied] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [countdown, setCountdown] = useState(() => getSecondsUntilMidnight());

  // Live daily competition state
  const [compActive, setCompActive] = useState(false);
  const [compIdx, setCompIdx] = useState(0);
  const [compScore, setCompScore] = useState(0);
  const [compDone, setCompDone] = useState(false);
  const compDeck = useMemo(
    () => [...QUICK_CHALLENGE_BANK].sort(() => Math.random() - 0.5).slice(0, 7),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [compActive]
  );

  useEffect(() => {
    const id = window.setInterval(() => setCountdown(getSecondsUntilMidnight()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const hh = String(Math.floor(countdown / 3600)).padStart(2, "0");
  const mm = String(Math.floor((countdown % 3600) / 60)).padStart(2, "0");
  const ss = String(countdown % 60).padStart(2, "0");

  const board = useMemo(() => buildGovernorateBoard(student), [student]);
  const top3 = board.slice(0, 3);
  const myPosition = board.findIndex((entry) => entry.isCurrentUser) + 1;
  const regionOptions = useMemo(() => {
    const set = new Set<string>([...countryDef.regions, ...COUNTRIES_CATALOG[0].regions.slice(0, 6)]);
    return Array.from(set);
  }, [countryDef]);
  const filtered =
    govFilter === "الكل" ? board : board.filter((e) => e.governorate === govFilter || e.isCurrentUser);

  const copyChallenge = async () => {
    const msg = `اتحداني في المُنقذ الدراسي الذكي 2026/2027! وصلت لـ ${student.xp} نقطة خبرة (${countryDef.name} - ${student.governorate} · ${student.grade}).`;
    try {
      await navigator.clipboard.writeText(msg);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const startDailyComp = () => {
    setCompIdx(0);
    setCompScore(0);
    setCompDone(false);
    setCompActive(true);
  };

  const answerComp = (optIdx: number) => {
    const q = compDeck[compIdx];
    const ok = optIdx === q.correctIndex;
    playTone(ok ? "ok" : "err");
    if (ok) {
      playGameSfx("coin");
      playTeacherCheer(compIdx >= 3 ? "streak" : "win", { voice: teacherVoice, countryId: student.country });
    } else {
      playTeacherCheer("miss", { voice: teacherVoice, countryId: student.country });
    }
    const nextScore = ok ? compScore + 1 : compScore;
    setCompScore(nextScore);
    if (compIdx + 1 >= compDeck.length) {
      setCompDone(true);
      setCompActive(false);
      onReward(nextScore * 15 + 25, nextScore * 5 + 15);
      if (nextScore >= 4) {
        playGameSfx("win");
        onCelebrate();
        playTeacherCheer("bigwin", { voice: teacherVoice, countryId: student.country, force: true });
      }
    } else {
      setCompIdx((i) => i + 1);
    }
  };

  return (
    <div className="space-y-7 animate-fade-up">
      {/* Daily Live Competition Card with Live Midnight Countdown */}
      <section className="rounded-3xl bg-linear-to-l from-orange-500 via-amber-500 to-royal-700 text-white p-6 lg:p-8 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-100">
              <Flame className="w-4 h-4" />
              <span>المسابقة المباشرة لطلاب الجمهورية</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/80 text-white text-[11px] font-mono tabular-nums">
                ● مباشر الآن
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold leading-snug">
              المسابقة المباشرة اليومية: سبق على كل الطلاب قبل منتصف الليل!
            </h1>
            <p className="text-sm text-white/90">
              أجب على 7 أسئلة سريعة وارفع اسم <strong>{student.governorate}</strong> في صدارة لوحة الشرف واكسب حتى <strong>+50 عملة ذهبية</strong>!
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-2xl bg-black/25 backdrop-blur-xs flex items-center gap-2 font-mono text-xl font-bold tabular-nums">
              <Timer className="w-5 h-5 text-amber-200" />
              <span>
                {hh}:{mm}:{ss}
              </span>
            </div>
            <button
              type="button"
              onClick={startDailyComp}
              className="h-12 px-7 rounded-xl bg-white text-royal-800 hover:bg-amber-50 font-display font-extrabold text-sm shadow-sm cursor-pointer transition-colors"
            >
              ادخل المسابقة الآن
            </button>
          </div>
        </div>
      </section>

      {/* Active Daily Quiz */}
      {compActive && (
        <section className="bg-white dark:bg-slate-900 border-2 border-amber-400 rounded-3xl p-6 lg:p-8 space-y-5 animate-pop-in">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 tabular-nums">
            <span>سؤال {compIdx + 1} من {compDeck.length}</span>
            <span>نقاط الجولة: {compScore}</span>
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white leading-relaxed">
            {compDeck[compIdx].question}
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {compDeck[compIdx].options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => answerComp(idx)}
                className="p-4 rounded-xl border-2 border-slate-200 dark:border-slate-700 hover:border-amber-500 bg-slate-50 dark:bg-slate-800/70 text-right text-sm font-medium cursor-pointer transition-colors"
              >
                {opt}
              </button>
            ))}
          </div>
        </section>
      )}

      {compDone && !compActive && (
        <section className="bg-white dark:bg-slate-900 border-2 border-emerald-500 rounded-3xl p-6 text-center space-y-2 animate-pop-in">
          <Trophy className="w-10 h-10 text-amber-500 mx-auto" />
          <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            أحرزت {compScore} من {compDeck.length} في المسابقة اليومية!
          </h2>
          <p className="text-sm text-emerald-700 dark:text-emerald-400 font-medium">
            تم إضافة نقاط الخبرة والعملات الذهبية فوراً لحسابك وتحديث ترتيبك في لوحة الشرف.
          </p>
        </section>
      )}

      {/* Top 3 Podium */}
      <section className="grid sm:grid-cols-3 gap-4">
        {top3.map((entry, idx) => {
          const styles = [
            "from-amber-400 via-amber-500 to-orange-500 text-white",
            "from-slate-600 via-slate-700 to-slate-800 text-white",
            "from-orange-400 via-amber-600 to-orange-700 text-white",
          ][idx];
          const medals = ["المركز الأول", "المركز الثاني", "المركز الثالث"];
          return (
            <div
              key={entry.id}
              className={`rounded-2xl bg-linear-to-bl ${styles} p-5 flex items-center justify-between gap-3 shadow-sm`}
            >
              <div>
                <div className="text-xs font-bold text-white/90">{medals[idx]}</div>
                <div className="font-display text-lg font-extrabold mt-0.5">{entry.name}</div>
                <div className="text-xs text-white/85">{entry.governorate}</div>
              </div>
              <div className="font-display text-xl font-extrabold tabular-nums">{entry.xp} XP</div>
            </div>
          );
        })}
      </section>

      {/* Arena Banner + Honor Board Table */}
      <section className="rounded-3xl overflow-hidden bg-royal-900 text-white relative min-h-[160px] flex items-end">
        {!imgFailed ? (
          <img
            src={TROPHY_IMG}
            alt="كأس التفوق الأكاديمي"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-linear-to-l from-royal-800 to-slate-950" />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-slate-950/90 via-slate-950/55 to-slate-950/20" />
        <div className="relative z-10 p-6 w-full flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs text-amber-300 font-medium">
              {countryDef.name} · {student.grade} · {getRankLabel(student.xp)}
            </p>
            <p className="font-display text-xl font-extrabold tabular-nums mt-0.5">
              ترتيبك الحالي: #{myPosition} برصيد {student.xp} نقطة خبرة
            </p>
          </div>
          <button
            type="button"
            onClick={copyChallenge}
            className="h-9 px-4 bg-white text-slate-900 hover:bg-slate-100 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
            <span>{copied ? "تم نسخ التحدي" : "شارك ترتيبك"}</span>
          </button>
        </div>
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            لوحة الشرف الكاملة
          </h2>
          <div className="flex items-center gap-2">
            <label htmlFor="gov-filter" className="text-xs text-slate-500">
              {countryDef.regionLabel}:
            </label>
            <select
              id="gov-filter"
              value={govFilter}
              onChange={(e) => setGovFilter(e.target.value)}
              className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            >
              <option value="الكل">الكل</option>
              {regionOptions.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-xs text-slate-500">
                <th className="py-3 px-6 font-medium">الترتيب</th>
                <th className="py-3 px-6 font-medium">الطالب</th>
                <th className="py-3 px-6 font-medium">المنطقة / الدولة</th>
                <th className="py-3 px-6 font-medium">المستوى</th>
                <th className="py-3 px-6 font-medium text-left">النقاط</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((row) => {
                const overallRank = board.findIndex((x) => x.id === row.id) + 1;
                return (
                  <tr
                    key={row.id}
                    className={
                      row.isCurrentUser
                        ? "bg-royal-50/90 dark:bg-blue-950/40 font-bold"
                        : "hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                    }
                  >
                    <td className="py-3.5 px-6 tabular-nums font-mono text-slate-600 dark:text-slate-400">
                      #{overallRank}
                    </td>
                    <td className="py-3.5 px-6 text-slate-900 dark:text-white">
                      {row.name}
                      {row.isCurrentUser && (
                        <span className="text-xs text-royal-700 dark:text-blue-400 mr-2">(أنت)</span>
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-slate-600 dark:text-slate-400">{row.governorate}</td>
                    <td className="py-3.5 px-6 text-slate-600 dark:text-slate-400">{getRankLabel(row.xp)}</td>
                    <td className="py-3.5 px-6 text-left tabular-nums font-display font-bold text-royal-800 dark:text-blue-300">
                      {row.xp} XP
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
