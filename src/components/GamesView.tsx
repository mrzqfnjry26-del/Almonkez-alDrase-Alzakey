import { useEffect, useMemo, useState } from "react";
import {
  Rocket,
  Trophy,
  Type,
  Sparkles,
  Brain,
  Grid2x2,
  Scale,
  RotateCcw,
  Volume2,
  Loader2,
  Users,
  PhoneCall,
  RefreshCw,
  ArrowRight,
  Timer,
  VolumeX,
} from "lucide-react";
import {
  getCountryDef,
  getSubjectsForStudent,
  MEMORY_PAIRS,
  MILLIONAIRE_BANK,
  MILLIONAIRE_PRIZES,
  QUICK_CHALLENGE_BANK,
  RIDDLES_BANK,
  TRUE_FALSE_BANK,
  WORD_RACE_BANK,
} from "../data/curriculum";
import { requestGeneratedQuiz } from "../lib/aiClient";
import { playGameSfx, playTeacherCheer, playTone, speakHumanTeacher } from "../lib/audio";
import { getDialectProfile } from "../lib/locale";
import { loadArcadeHigh, saveArcadeHigh } from "../lib/storage";
import type { QuizQuestion, StudentProfile, TeacherVoiceId, VoiceTone } from "../types";

type GameId = "rocket" | "millionaire" | "words" | "balloons" | "riddles" | "memory" | "tower";
type QuestionSource = "general" | "curriculum";

interface GamesViewProps {
  student: StudentProfile;
  teacherVoice: TeacherVoiceId;
  voiceTone: VoiceTone;
  onReward: (xp: number, coins: number) => void;
  onMistake: (topic: string, question: string, wrongAnswer: string, correctAnswer: string) => void;
  onCelebrate: () => void;
  onBack?: () => void;
}

const GAME_CARDS: {
  id: GameId;
  title: string;
  desc: string;
  gradient: string;
  icon: typeof Rocket;
}[] = [
  { id: "rocket", title: "سباق الصاروخ (60 ثانية)", desc: "أجب بسرعة وانطلق بصاروخك للفضاء قبل انتهاء الوقت!", gradient: "from-blue-600 to-royal-800", icon: Rocket },
  { id: "millionaire", title: "من سيربح المليون", desc: "15 سؤال متدرج حتى المليون + 4 وسائل مساعدة كاملة!", gradient: "from-amber-500 to-orange-600", icon: Trophy },
  { id: "words", title: "سباق الكلمات", desc: "اختبر سرعتك في المرادفات والمضادات والمفاهيم!", gradient: "from-teal-500 to-emerald-700", icon: Type },
  { id: "balloons", title: "البالونات المتفجرة", desc: "اضغط على البالون صاحب الإجابة الصحيحة قبل أن يطير!", gradient: "from-orange-500 to-rose-600", icon: Sparkles },
  { id: "riddles", title: "صائد الألغاز والفوازير", desc: "ألغاز ذكية مع تلميح يساعدك عند الحاجة!", gradient: "from-indigo-600 to-blue-800", icon: Brain },
  { id: "memory", title: "الذاكرة والبطاقات المقلوبة", desc: "طابق الأزواج العلمية والمعرفية بأقل عدد محاولات!", gradient: "from-emerald-500 to-teal-700", icon: Grid2x2 },
  { id: "tower", title: "برج التوازن — صح أم خطأ", desc: "ابنِ برجك عالياً مع كل إجابة صحيحة وحافظ على توازنه!", gradient: "from-cyan-600 to-blue-700", icon: Scale },
];

const BALLOON_COLORS = [
  "from-royal-500 to-royal-700",
  "from-emerald-500 to-teal-600",
  "from-orange-500 to-amber-600",
  "from-rose-500 to-red-600",
];

export default function GamesView({
  student,
  teacherVoice,
  voiceTone,
  onReward,
  onMistake,
  onCelebrate,
  onBack,
}: GamesViewProps) {
  const countryDef = getCountryDef(student.country);
  const dialect = getDialectProfile(student.country);
  const subjects = getSubjectsForStudent(student.country, student.grade);

  const [selectedGame, setSelectedGame] = useState<GameId | null>(null);
  const [source, setSource] = useState<QuestionSource | null>(null);
  const [chosenSubject, setChosenSubject] = useState(subjects[0]?.name || "عام");
  const [loadingCurr, setLoadingCurr] = useState(false);
  const [currQuestions, setCurrQuestions] = useState<QuizQuestion[]>([]);
  const [currError, setCurrError] = useState<string | null>(null);
  const [cheersEnabled, setCheersEnabled] = useState(true);
  const [gameStreak, setGameStreak] = useState(0);

  const celebrateHit = (ok: boolean, bigWin = false) => {
    if (bigWin) {
      playGameSfx("win");
      playTeacherCheer("bigwin", {
        voice: teacherVoice,
        countryId: student.country,
        lang: dialect.speechLang,
        enabled: cheersEnabled,
        force: true,
      });
      return;
    }
    if (ok) {
      const nextStreak = gameStreak + 1;
      setGameStreak(nextStreak);
      if (nextStreak > 0 && nextStreak % 3 === 0) {
        playGameSfx("streak");
        playTeacherCheer("streak", {
          voice: teacherVoice,
          countryId: student.country,
          lang: dialect.speechLang,
          enabled: cheersEnabled,
        });
      } else {
        playGameSfx("coin");
        playTeacherCheer("win", {
          voice: teacherVoice,
          countryId: student.country,
          lang: dialect.speechLang,
          enabled: cheersEnabled,
        });
      }
    } else {
      setGameStreak(0);
      playGameSfx("miss");
      playTeacherCheer("miss", {
        voice: teacherVoice,
        countryId: student.country,
        lang: dialect.speechLang,
        enabled: cheersEnabled,
      });
    }
  };

  // Rocket 60s
  const [rocketTime, setRocketTime] = useState(60);
  const [rocketActive, setRocketActive] = useState(false);
  const [rocketScore, setRocketScore] = useState(0);
  const [rocketIdx, setRocketIdx] = useState(0);
  const [rocketHigh, setRocketHigh] = useState(() => loadArcadeHigh());

  // Millionaire (15 Q + 4 lifelines)
  const [milIdx, setMilIdx] = useState(0);
  const [milState, setMilState] = useState<"playing" | "won" | "lost">("playing");
  const [milHidden, setMilHidden] = useState<number[]>([]);
  const [lifelines, setLifelines] = useState({ fifty: true, audience: true, teacher: true, swap: true });
  const [audienceBars, setAudienceBars] = useState<number[] | null>(null);
  const [teacherHint, setTeacherHint] = useState<string | null>(null);
  const [swapUsedQ, setSwapUsedQ] = useState<QuizQuestion | null>(null);

  // Words / Balloons / Riddles / Tower shared index & score
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showClue, setShowClue] = useState(false);
  const [towerHeight, setTowerHeight] = useState(0);
  const [towerWobble, setTowerWobble] = useState(false);

  // Memory state
  const [deck, setDeck] = useState<{ key: string; pairId: string; text: string }[]>([]);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);

  const mcqPool = useMemo(() => {
    if (source === "curriculum" && currQuestions.length > 0) return currQuestions;
    return QUICK_CHALLENGE_BANK;
  }, [source, currQuestions]);

  // Rocket timer
  useEffect(() => {
    if (selectedGame !== "rocket" || !rocketActive) return;
    if (rocketTime <= 0) {
      setRocketActive(false);
      if (rocketScore > rocketHigh) {
        setRocketHigh(rocketScore);
        saveArcadeHigh(rocketScore);
      }
      if (rocketScore > 0) {
        onReward(rocketScore * 8, rocketScore * 3);
        onCelebrate();
        celebrateHit(true, true);
      }
      return;
    }
    const id = window.setTimeout(() => setRocketTime((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
  }, [selectedGame, rocketActive, rocketTime, rocketScore, rocketHigh, onReward, onCelebrate]);

  const startMode = async (mode: QuestionSource) => {
    setCurrError(null);
    setIdx(0);
    setScore(0);
    setFeedback(null);
    setShowClue(false);
    setTowerHeight(0);
    setMilIdx(0);
    setMilState("playing");
    setMilHidden([]);
    setAudienceBars(null);
    setTeacherHint(null);
    setSwapUsedQ(null);
    setLifelines({ fifty: true, audience: true, teacher: true, swap: true });
    setRocketScore(0);
    setRocketTime(60);
    setRocketIdx(0);
    setGameStreak(0);

    if (mode === "curriculum") {
      setLoadingCurr(true);
      try {
        const res = await requestGeneratedQuiz({
          countryId: student.country,
          countryName: countryDef.name,
          curriculum: countryDef.curriculumLabel,
          curriculumLang: student.curriculumLang || dialect.lang,
          grade: student.grade,
          subject: chosenSubject,
          lesson: `مراجعة شاملة لمادة ${chosenSubject}`,
          count: 10,
          difficulty: "متوسط",
        });
        setCurrQuestions(res.questions || []);
        setSource("curriculum");
        if (selectedGame === "rocket") setRocketActive(true);
        if (selectedGame === "memory") {
          const cards = (res.questions || []).slice(0, 6).flatMap((q, i) => [
            { key: `c${i}-a`, pairId: `c${i}`, text: q.question.slice(0, 32) },
            { key: `c${i}-b`, pairId: `c${i}`, text: q.options[q.correctIndex] || "" },
          ]);
          setDeck(cards.sort(() => Math.random() - 0.5));
          setFlipped([]);
          setMatched([]);
          setMoves(0);
        }
      } catch (err) {
        setCurrError(err instanceof Error ? err.message : "تعذّر جلب أسئلة المنهج حالياً.");
      } finally {
        setLoadingCurr(false);
      }
    } else {
      setSource("general");
      if (selectedGame === "rocket") setRocketActive(true);
      if (selectedGame === "memory") {
        setDeck(
          MEMORY_PAIRS.flatMap((p) => [
            { key: `${p.id}-a`, pairId: p.id, text: p.a },
            { key: `${p.id}-b`, pairId: p.id, text: p.b },
          ]).sort(() => Math.random() - 0.5)
        );
        setFlipped([]);
        setMatched([]);
        setMoves(0);
      }
    }
  };

  const resetGameSelection = () => {
    setSource(null);
    setRocketActive(false);
    setFeedback(null);
  };

  // Current Millionaire question
  const currentMilQ: QuizQuestion = swapUsedQ
    ? swapUsedQ
    : source === "curriculum" && currQuestions.length > 0
      ? currQuestions[milIdx % currQuestions.length]
      : MILLIONAIRE_BANK[milIdx % MILLIONAIRE_BANK.length];

  const handleMilAnswer = (optIdx: number) => {
    if (milState !== "playing") return;
    if (optIdx === currentMilQ.correctIndex) {
      setMilHidden([]);
      setAudienceBars(null);
      setTeacherHint(null);
      setSwapUsedQ(null);
      if (milIdx + 1 >= 15) {
        setMilState("won");
        onReward(150, 50);
        onCelebrate();
        playGameSfx("win");
        speakHumanTeacher(dialect.millionaireWin, {
          voice: teacherVoice,
          tone: "hype",
          countryId: student.country,
          lang: dialect.speechLang,
        });
      } else {
        celebrateHit(true);
        setMilIdx((i) => i + 1);
      }
    } else {
      celebrateHit(false);
      onMistake("من سيربح المليون", currentMilQ.question, currentMilQ.options[optIdx] ?? "", currentMilQ.options[currentMilQ.correctIndex] ?? "");
      setMilState("lost");
      if (milIdx > 0) onReward(milIdx * 8, milIdx * 2);
    }
  };

  const useFifty = () => {
    if (!lifelines.fifty) return;
    const wrong = [0, 1, 2, 3].filter((i) => i !== currentMilQ.correctIndex).sort(() => Math.random() - 0.5);
    setMilHidden(wrong.slice(0, 2));
    setLifelines((l) => ({ ...l, fifty: false }));
  };

  const useAudience = () => {
    if (!lifelines.audience) return;
    const bars = [0, 0, 0, 0];
    bars[currentMilQ.correctIndex] = 58 + Math.floor(Math.random() * 20);
    let rem = 100 - bars[currentMilQ.correctIndex];
    [0, 1, 2, 3]
      .filter((i) => i !== currentMilQ.correctIndex)
      .forEach((i, k, arr) => {
        const val = k === arr.length - 1 ? rem : Math.floor(Math.random() * rem * 0.6);
        bars[i] = val;
        rem -= val;
      });
    setAudienceBars(bars);
    setLifelines((l) => ({ ...l, audience: false }));
  };

  const useTeacherCall = () => {
    if (!lifelines.teacher) return;
    const hint = dialect.millionaireHint(currentMilQ.options[currentMilQ.correctIndex] || "");
    setTeacherHint(hint);
    speakHumanTeacher(hint, {
      voice: teacherVoice,
      tone: voiceTone,
      countryId: student.country,
      lang: dialect.speechLang,
    });
    setLifelines((l) => ({ ...l, teacher: false }));
  };

  const useSwap = () => {
    if (!lifelines.swap) return;
    const alt = QUICK_CHALLENGE_BANK[Math.floor(Math.random() * QUICK_CHALLENGE_BANK.length)];
    setSwapUsedQ(alt);
    setMilHidden([]);
    setAudienceBars(null);
    setTeacherHint(null);
    setLifelines((l) => ({ ...l, swap: false }));
  };

  const flipCard = (cardIdx: number) => {
    const card = deck[cardIdx];
    if (!card || flipped.length === 2 || flipped.includes(cardIdx) || matched.includes(card.pairId)) return;
    playTone("tap");
    const next = [...flipped, cardIdx];
    setFlipped(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      if (deck[next[0]].pairId === deck[next[1]].pairId) {
        const upd = [...matched, deck[next[0]].pairId];
        setMatched(upd);
        setFlipped([]);
        if (upd.length === deck.length / 2) {
          onReward(40, 20);
          onCelebrate();
          celebrateHit(true, true);
        } else {
          celebrateHit(true);
        }
      } else {
        celebrateHit(false);
        window.setTimeout(() => setFlipped([]), 650);
      }
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-teal-600 dark:text-teal-400">
            7 ألعاب تعليمية · {countryDef.name}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-0.5">
            صالة الألعاب التعليمية الحماسية
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCheersEnabled((v) => !v)}
            className={`h-9 px-3.5 rounded-xl text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              cheersEnabled
                ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700"
                : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-300 dark:border-slate-700"
            }`}
          >
            {cheersEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{cheersEnabled ? "تشجيع المستر: مفعّل" : "تشجيع المستر: صامت"}</span>
          </button>
          {selectedGame && (
            <button
              type="button"
              onClick={() => {
                setSelectedGame(null);
                resetGameSelection();
              }}
              className="h-9 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>كل الألعاب</span>
            </button>
          )}
          {onBack && !selectedGame && (
            <button
              type="button"
              onClick={onBack}
              className="h-9 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>العودة للمذاكرة</span>
            </button>
          )}
        </div>
      </div>

      {/* 7 Game Cards Grid */}
      {!selectedGame && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {GAME_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  setSelectedGame(card.id);
                  setSource(null);
                }}
                className={`rounded-3xl bg-linear-to-bl ${card.gradient} text-white p-6 text-right flex flex-col justify-between gap-5 shadow-md hover:-translate-y-0.5 transition-transform cursor-pointer`}
              >
                <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-extrabold">{card.title}</h2>
                  <p className="text-xs text-white/90 leading-relaxed">{card.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Pre-game Mode Selection (REQUIRED inside every game!) */}
      {selectedGame && !source && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 lg:p-8 max-w-2xl mx-auto space-y-6 animate-pop-in">
          <div className="text-center space-y-1.5">
            <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              {GAME_CARDS.find((c) => c.id === selectedGame)?.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              اختار نوع الأسئلة قبل بدء اللعب:
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
              اختر المادة عند اللعب بأسئلة منهجك ({countryDef.name} · {student.grade})
            </label>
            <select
              value={chosenSubject}
              onChange={(e) => setChosenSubject(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <button
              type="button"
              disabled={loadingCurr}
              onClick={() => startMode("general")}
              className="h-16 rounded-2xl bg-linear-to-l from-orange-500 to-amber-500 hover:brightness-105 text-white font-display font-extrabold text-base shadow-sm cursor-pointer transition-all"
            >
              تسلية وثقافة عامة
            </button>
            <button
              type="button"
              disabled={loadingCurr}
              onClick={() => startMode("curriculum")}
              className="h-16 rounded-2xl bg-linear-to-l from-royal-700 to-teal-600 hover:brightness-105 text-white font-display font-extrabold text-base shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              {loadingCurr && <Loader2 className="w-5 h-5 animate-spin" />}
              <span>{loadingCurr ? "جاري تحضير الأسئلة..." : "أسئلة من منهجي"}</span>
            </button>
          </div>
          {currError && <p className="text-xs text-red-600 text-center">{currError}</p>}
        </section>
      )}

      {/* Active Mode Strip (visible while playing any game) */}
      {selectedGame && source && (
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
          <div className="font-bold text-slate-700 dark:text-slate-200">
            الوضع الحالي:{" "}
            <span className={source === "curriculum" ? "text-royal-700 dark:text-blue-400" : "text-orange-600 dark:text-orange-400"}>
              {source === "curriculum"
                ? `أسئلة من منهجي (${countryDef.name} · ${chosenSubject})`
                : "تسلية وثقافة عامة"}
            </span>
          </div>
          <button
            type="button"
            onClick={resetGameSelection}
            className="font-bold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
          >
            تبديل نوع الأسئلة
          </button>
        </div>
      )}

      {/* 1. Rocket 60s */}
      {selectedGame === "rocket" && source && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 lg:p-8 max-w-3xl mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 font-display font-extrabold text-lg text-royal-700 dark:text-blue-400">
              <Rocket className="w-5 h-5" />
              <span>سباق الصاروخ ({rocketScore * 100} متر)</span>
            </div>
            <div className="flex items-center gap-4 text-sm font-bold tabular-nums">
              <span className="inline-flex items-center gap-1 text-orange-600">
                <Timer className="w-4 h-4" />
                {rocketTime}ث
              </span>
              <span className="text-amber-600">أعلى رقم: {rocketHigh}</span>
            </div>
          </div>
          <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-linear-to-l from-orange-500 to-royal-600 transition-transform origin-right duration-200"
              style={{ transform: `scaleX(${Math.min(1, rocketScore / 10)})` }}
            />
          </div>
          {!rocketActive ? (
            <div className="text-center py-8 space-y-4">
              <h3 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                وصل صاروخك لارتفاع {rocketScore * 100} متر ({rocketScore} إجابة صحيحة)!
              </h3>
              <button
                type="button"
                onClick={() => startMode(source)}
                className="h-11 px-6 rounded-xl bg-royal-700 text-white font-display font-bold text-sm cursor-pointer"
              >
                إطلاق جديد
              </button>
            </div>
          ) : (
            (() => {
              const q = mcqPool[rocketIdx % mcqPool.length];
              return (
                <div className="space-y-4">
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white leading-relaxed">{q.question}</h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {q.options.map((opt, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          if (i === q.correctIndex) {
                            setRocketScore((s) => s + 1);
                            celebrateHit(true);
                          } else {
                            celebrateHit(false);
                            onMistake("سباق الصاروخ", q.question, opt, q.options[q.correctIndex] ?? "");
                          }
                          setRocketIdx((x) => x + 1);
                        }}
                        className="p-4 rounded-xl border-2 border-slate-200 dark:border-slate-700 hover:border-royal-600 bg-slate-50 dark:bg-slate-800/70 text-right text-sm font-medium cursor-pointer"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()
          )}
        </section>
      )}

      {/* 2. Who Wants to Be a Millionaire (15 Q + 4 Lifelines) */}
      {selectedGame === "millionaire" && source && (
        <section className="bg-linear-to-b from-[#0f172a] via-[#1e3a8a] to-[#0f172a] text-white rounded-3xl p-6 lg:p-8 max-w-3xl mx-auto space-y-6 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-4">
            <div>
              <div className="text-xs text-amber-300 font-bold tabular-nums">
                السؤال {milIdx + 1} من 15
              </div>
              <div className="font-display text-2xl font-extrabold text-amber-400 tabular-nums">
                الجائزة: {MILLIONAIRE_PRIZES[milIdx]} نقطة
              </div>
            </div>
            {/* 4 Lifelines */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!lifelines.fifty}
                onClick={useFifty}
                className="h-9 px-3 rounded-lg bg-white/15 hover:bg-white/25 disabled:opacity-30 text-xs font-bold cursor-pointer"
              >
                50:50
              </button>
              <button
                type="button"
                disabled={!lifelines.audience}
                onClick={useAudience}
                className="h-9 px-3 rounded-lg bg-white/15 hover:bg-white/25 disabled:opacity-30 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                <span>الجمهور</span>
              </button>
              <button
                type="button"
                disabled={!lifelines.teacher}
                onClick={useTeacherCall}
                className="h-9 px-3 rounded-lg bg-white/15 hover:bg-white/25 disabled:opacity-30 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>المعلم</span>
              </button>
              <button
                type="button"
                disabled={!lifelines.swap}
                onClick={useSwap}
                className="h-9 px-3 rounded-lg bg-white/15 hover:bg-white/25 disabled:opacity-30 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>تبديل</span>
              </button>
            </div>
          </div>

          {milState !== "playing" ? (
            <div className="py-8 text-center space-y-4">
              <Trophy className="w-12 h-12 text-amber-400 mx-auto" />
              <h3 className="font-display text-2xl font-extrabold">
                {milState === "won"
                  ? "مليون مبروك! كسبت المليون!"
                  : `جولة رائعة! وصلت للسؤال ${milIdx + 1}`}
              </h3>
              <button
                type="button"
                onClick={() => startMode(source)}
                className="h-11 px-7 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-extrabold text-sm cursor-pointer"
              >
                العب مرة أخرى
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <h3 className="font-display text-xl font-bold leading-relaxed text-center py-2">
                {currentMilQ.question}
              </h3>
              {teacherHint && (
                <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-xs text-emerald-100 text-center">
                  {teacherHint}
                </div>
              )}
              {audienceBars && (
                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  {audienceBars.map((pct, i) => (
                    <div key={i} className="bg-white/10 rounded-lg p-2 tabular-nums">
                      <div className="font-bold text-amber-300">{pct}%</div>
                      <div className="text-[11px] text-white/70 truncate">{currentMilQ.options[i]}</div>
                    </div>
                  ))}
                </div>
              )}
              <div className="grid sm:grid-cols-2 gap-3">
                {currentMilQ.options.map((opt, i) => {
                  const hidden = milHidden.includes(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={hidden}
                      onClick={() => handleMilAnswer(i)}
                      className={`p-4 rounded-xl border text-right text-sm font-bold transition-colors cursor-pointer ${
                        hidden
                          ? "opacity-15 border-white/10 cursor-not-allowed"
                          : "border-amber-400/50 bg-white/10 hover:bg-amber-500 hover:text-slate-950"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 3. Word Race */}
      {selectedGame === "words" && source && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 lg:p-8 max-w-3xl mx-auto space-y-5">
          {(() => {
            const useCurr = source === "curriculum" && currQuestions.length > 0;
            const item = useCurr
              ? { clue: mcqPool[idx % mcqPool.length].question, answer: mcqPool[idx % mcqPool.length].options[mcqPool[idx % mcqPool.length].correctIndex], options: mcqPool[idx % mcqPool.length].options }
              : WORD_RACE_BANK[idx % WORD_RACE_BANK.length];
            return (
              <>
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 tabular-nums">
                  <span>سباق الكلمات · سؤال {idx + 1}</span>
                  <span>النتيجة: {score}</span>
                </div>
                <h3 className="font-display text-2xl font-extrabold text-teal-700 dark:text-teal-300 text-center py-3">
                  {item.clue}
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {item.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        const ok = opt === item.answer;
                        celebrateHit(ok);
                        if (ok) {
                          const nextS = score + 1;
                          setScore(nextS);
                          onReward(10, 5);
                          if (nextS % 5 === 0) onCelebrate();
                          setFeedback("إجابة سريعة وصحيحة! عاش يا بطل!");
                        } else {
                          onMistake("سباق الكلمات", item.clue, opt, item.answer);
                          setFeedback(`الصح: ${item.answer}`);
                        }
                        window.setTimeout(() => {
                          setFeedback(null);
                          setIdx((i) => i + 1);
                        }, 650);
                      }}
                      className="p-4 rounded-xl border-2 border-slate-200 dark:border-slate-700 hover:border-teal-500 bg-slate-50 dark:bg-slate-800/70 font-bold text-sm cursor-pointer"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {feedback && <p className="text-center text-sm font-bold text-teal-700 dark:text-teal-300">{feedback}</p>}
              </>
            );
          })()}
        </section>
      )}

      {/* 4. Popping Balloons */}
      {selectedGame === "balloons" && source && (
        <section className="bg-linear-to-b from-sky-50 to-white dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 lg:p-8 max-w-3xl mx-auto space-y-6">
          {(() => {
            const q = mcqPool[idx % mcqPool.length];
            return (
              <>
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 tabular-nums">
                  <span>البالونات المتفجرة · سؤال {idx + 1}</span>
                  <span>البالونات الصحيحة: {score}</span>
                </div>
                <h3 className="font-display text-xl font-extrabold text-slate-900 dark:text-white text-center">
                  {q.question}
                </h3>
                <div className="grid grid-cols-2 gap-4 py-4">
                  {q.options.map((opt, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        const ok = i === q.correctIndex;
                        celebrateHit(ok);
                        if (ok) {
                          const nextS = score + 1;
                          setScore(nextS);
                          onReward(12, 6);
                          if (nextS % 5 === 0) onCelebrate();
                          setFeedback("بوووم! فرقعت البالون الصح! الله ينور!");
                        } else {
                          onMistake("البالونات المتفجرة", q.question, opt, q.options[q.correctIndex] ?? "");
                          setFeedback(`البالون الصح كان: ${q.options[q.correctIndex]}`);
                        }
                        window.setTimeout(() => {
                          setFeedback(null);
                          setIdx((x) => x + 1);
                        }, 700);
                      }}
                      className={`animate-balloon h-28 rounded-full bg-linear-to-bl ${BALLOON_COLORS[i % 4]} text-white font-display font-bold text-sm px-4 shadow-lg hover:scale-105 transition-transform cursor-pointer flex items-center justify-center text-center`}
                      style={{ animationDelay: `${i * 0.25}s` }}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {feedback && <p className="text-center text-sm font-bold text-orange-600 dark:text-orange-400">{feedback}</p>}
              </>
            );
          })()}
        </section>
      )}

      {/* 5. Riddles Hunter */}
      {selectedGame === "riddles" && source && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 lg:p-8 max-w-3xl mx-auto space-y-5">
          {(() => {
            const useCurr = source === "curriculum" && currQuestions.length > 0;
            const item = useCurr
              ? {
                  riddle: mcqPool[idx % mcqPool.length].question,
                  clue: mcqPool[idx % mcqPool.length].explanation.slice(0, 60),
                  answer: mcqPool[idx % mcqPool.length].options[mcqPool[idx % mcqPool.length].correctIndex],
                  options: mcqPool[idx % mcqPool.length].options,
                }
              : RIDDLES_BANK[idx % RIDDLES_BANK.length];
            return (
              <>
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 tabular-nums">
                  <span>صائد الألغاز · لغز {idx + 1}</span>
                  <span>النتيجة: {score}</span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-extrabold text-indigo-800 dark:text-indigo-300 text-center leading-relaxed py-2">
                  {item.riddle}
                </h3>
                <div className="flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowClue(true)}
                    className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    إظهار تلميح
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      speakHumanTeacher(item.riddle, {
                        voice: teacherVoice,
                        tone: voiceTone,
                        countryId: student.country,
                        lang: dialect.speechLang,
                      })
                    }
                    className="text-xs font-bold text-slate-600 dark:text-slate-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>اسمع اللغز</span>
                  </button>
                </div>
                {showClue && (
                  <p className="text-center text-xs bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-200 p-3 rounded-xl">
                    تلميح: {item.clue}
                  </p>
                )}
                <div className="grid sm:grid-cols-2 gap-3">
                  {item.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        const ok = opt === item.answer;
                        celebrateHit(ok);
                        if (ok) {
                          const nextS = score + 1;
                          setScore(nextS);
                          onReward(15, 6);
                          if (nextS % 5 === 0) onCelebrate();
                          setFeedback("عبقري! حلّيت اللغز!");
                        } else {
                          onMistake("صائد الألغاز", item.riddle, opt, item.answer);
                          setFeedback(`الحل: ${item.answer}`);
                        }
                        window.setTimeout(() => {
                          setFeedback(null);
                          setShowClue(false);
                          setIdx((i) => i + 1);
                        }, 800);
                      }}
                      className="p-4 rounded-xl border-2 border-slate-200 dark:border-slate-700 hover:border-indigo-500 bg-slate-50 dark:bg-slate-800/70 font-bold text-sm cursor-pointer"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {feedback && <p className="text-center text-sm font-bold text-indigo-700 dark:text-indigo-300">{feedback}</p>}
              </>
            );
          })()}
        </section>
      )}

      {/* 6. Memory Match */}
      {selectedGame === "memory" && source && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 lg:p-8 max-w-3xl mx-auto space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div className="text-xs font-bold text-slate-500 tabular-nums">
              المحاولات: {moves} · المكتمل: {matched.length}/{Math.floor(deck.length / 2)}
            </div>
            <button
              type="button"
              onClick={() => startMode(source)}
              className="text-xs font-bold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>خلط جديد</span>
            </button>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {deck.map((card, cardIdx) => {
              const isOpen = flipped.includes(cardIdx) || matched.includes(card.pairId);
              const isDone = matched.includes(card.pairId);
              return (
                <button
                  key={card.key}
                  type="button"
                  onClick={() => flipCard(cardIdx)}
                  className={`h-24 rounded-2xl border-2 text-xs sm:text-sm font-display font-bold p-2 transition-colors cursor-pointer ${
                    isDone
                      ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-800 dark:text-emerald-200"
                      : isOpen
                        ? "bg-royal-50 dark:bg-blue-950/50 border-royal-600 text-royal-800 dark:text-blue-200"
                        : "bg-linear-to-bl from-emerald-500 to-teal-600 border-transparent text-white"
                  }`}
                >
                  {isOpen ? card.text : "؟"}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 7. Balance Tower (True / False) */}
      {selectedGame === "tower" && source && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 lg:p-8 max-w-3xl mx-auto space-y-6">
          {(() => {
            const useCurr = source === "curriculum" && currQuestions.length > 0;
            const qObj = useCurr ? mcqPool[idx % mcqPool.length] : null;
            const item = qObj
              ? {
                  statement: `${qObj.question} — الإجابة: «${qObj.options[idx % 2 === 0 ? qObj.correctIndex : (qObj.correctIndex + 1) % qObj.options.length]}»`,
                  isTrue: idx % 2 === 0,
                  explanation: qObj.explanation,
                }
              : TRUE_FALSE_BANK[idx % TRUE_FALSE_BANK.length];
            const check = (val: boolean) => {
              const ok = val === item.isTrue;
              celebrateHit(ok);
              if (ok) {
                const nextS = score + 1;
                setTowerHeight((h) => h + 1);
                setScore(nextS);
                onReward(10, 5);
                if (nextS % 5 === 0) onCelebrate();
                setFeedback(`صح! ارتفع البرج لـ ${towerHeight + 1} طابق!`);
              } else {
                onMistake("برج التوازن", item.statement, val ? "صح" : "خطأ", item.isTrue ? "صح" : "خطأ");
                setTowerWobble(true);
                setTowerHeight((h) => Math.max(0, h - 1));
                setFeedback(item.explanation);
                window.setTimeout(() => setTowerWobble(false), 500);
              }
              window.setTimeout(() => {
                setFeedback(null);
                setIdx((i) => i + 1);
              }, 900);
            };
            return (
              <>
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 tabular-nums">
                  <span>برج التوازن · الطوابق: {towerHeight}</span>
                  <span>النقاط: {score}</span>
                </div>
                <div className={`flex flex-col-reverse items-center gap-1 min-h-[100px] justify-start py-2 transition-transform ${towerWobble ? "rotate-2" : ""}`}>
                  {Array.from({ length: Math.min(8, towerHeight) }).map((_, i) => (
                    <div
                      key={i}
                      className="h-3.5 rounded bg-linear-to-l from-cyan-500 to-royal-600"
                      style={{ width: `${Math.max(40, 140 - i * 8)}px` }}
                    />
                  ))}
                  {towerHeight === 0 && <div className="text-xs text-slate-400">ابدأ ببناء أول طابق!</div>}
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white text-center leading-relaxed">
                  {item.statement}
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => check(true)}
                    className="h-14 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-extrabold text-base cursor-pointer"
                  >
                    صح
                  </button>
                  <button
                    type="button"
                    onClick={() => check(false)}
                    className="h-14 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-display font-extrabold text-base cursor-pointer"
                  >
                    خطأ
                  </button>
                </div>
                {feedback && <p className="text-center text-sm font-bold text-cyan-700 dark:text-cyan-300">{feedback}</p>}
              </>
            );
          })()}
        </section>
      )}
    </div>
  );
}
