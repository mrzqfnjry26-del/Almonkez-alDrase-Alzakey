import { useState } from "react";
import { Loader2, Palette, PhoneCall, Sparkles, Volume2 } from "lucide-react";
import MagicDrawingBoard from "./MagicDrawingBoard";
import ValuesOasisModal, { ValuesOasisCard } from "./ValuesOasisModal";
import { requestLiteracyBank } from "../lib/aiClient";
import { playClapCheer, playGameSfx, playTone, speakHumanTeacher } from "../lib/audio";
import { getDialectProfile } from "../lib/locale";
import type { StudentProfile, TeacherVoiceId, VoiceTone } from "../types";

interface KindergartenHubProps {
  student: StudentProfile;
  teacherVoice: TeacherVoiceId;
  voiceTone: VoiceTone;
  onReward: (xp: number, coins: number) => void;
  onCelebrate: () => void;
  onOpenCall: (context?: string) => void;
}

type KgTab = "letters" | "numbers" | "colors" | "shapes" | "animals" | "draw" | "words" | "game";

const KG_LETTERS = [
  { letter: "أ", word: "أسد", emoji: "🦁", bg: "from-amber-400 to-orange-500" },
  { letter: "ب", word: "بطة", emoji: "🦆", bg: "from-sky-400 to-blue-500" },
  { letter: "ت", word: "تفاحة", emoji: "🍎", bg: "from-rose-400 to-red-500" },
  { letter: "ث", word: "ثعلب", emoji: "🦊", bg: "from-orange-400 to-amber-600" },
  { letter: "ج", word: "جمل", emoji: "🐪", bg: "from-yellow-400 to-amber-500" },
  { letter: "ح", word: "حصان", emoji: "🐴", bg: "from-emerald-400 to-teal-500" },
  { letter: "خ", word: "خروف", emoji: "🐑", bg: "from-indigo-400 to-blue-600" },
  { letter: "د", word: "دب", emoji: "🐻", bg: "from-amber-500 to-yellow-600" },
  { letter: "س", word: "سمكة", emoji: "🐟", bg: "from-cyan-400 to-blue-600" },
  { letter: "ش", word: "شمس", emoji: "☀️", bg: "from-yellow-300 to-orange-500" },
  { letter: "ع", word: "عصفور", emoji: "🐦", bg: "from-teal-400 to-emerald-600" },
  { letter: "ق", word: "قطة", emoji: "🐱", bg: "from-pink-400 to-rose-500" },
];

const KG_NUMBERS = [
  { num: "1", word: "واحد", emojis: "🍎", bg: "from-rose-400 to-red-500" },
  { num: "2", word: "اتنين", emojis: "⭐ ⭐", bg: "from-amber-400 to-orange-500" },
  { num: "3", word: "تلاتة", emojis: "🎈 🎈 🎈", bg: "from-sky-400 to-blue-500" },
  { num: "4", word: "أربعة", emojis: "🌸 🌸 🌸 🌸", bg: "from-pink-400 to-rose-500" },
  { num: "5", word: "خمسة", emojis: "🍓 🍓 🍓 🍓 🍓", bg: "from-emerald-400 to-teal-500" },
  { num: "6", word: "ستة", emojis: "🐥 🐥 🐥 🐥 🐥 🐥", bg: "from-yellow-400 to-amber-500" },
  { num: "7", word: "سبعة", emojis: "🦋 🦋 🦋 🦋 🦋 🦋 🦋", bg: "from-indigo-400 to-purple-500" },
  { num: "8", word: "تمانية", emojis: "🍇 🍇 🍇 🍇 🍇 🍇 🍇 🍇", bg: "from-purple-400 to-fuchsia-600" },
];

const KG_COLORS = [
  { name: "أحمر", swatch: "bg-red-500", emoji: "🍎" },
  { name: "أزرق", swatch: "bg-blue-500", emoji: "🐳" },
  { name: "أصفر", swatch: "bg-yellow-400", emoji: "🌻" },
  { name: "أخضر", swatch: "bg-emerald-500", emoji: "🐸" },
  { name: "برتقالي", swatch: "bg-orange-500", emoji: "🍊" },
  { name: "وردي", swatch: "bg-pink-400", emoji: "🎀" },
  { name: "بنفسجي", swatch: "bg-purple-500", emoji: "🍇" },
  { name: "بني", swatch: "bg-amber-800", emoji: "🧸" },
];

const KG_SHAPES = [
  { name: "دائرة", emoji: "🟠", bg: "from-orange-400 to-amber-500" },
  { name: "مربع", emoji: "🟦", bg: "from-sky-400 to-blue-600" },
  { name: "مثلث", emoji: "🔺", bg: "from-rose-400 to-red-600" },
  { name: "نجمة", emoji: "⭐", bg: "from-yellow-300 to-amber-500" },
  { name: "قلب", emoji: "❤️", bg: "from-pink-400 to-rose-600" },
  { name: "معين", emoji: "🔶", bg: "from-teal-400 to-emerald-600" },
];

const KG_ANIMALS = [
  { name: "أسد", sound: "ووواااع! أنا ملك الغابة", emoji: "🦁", bg: "from-amber-400 to-orange-500" },
  { name: "قطة", sound: "مياو مياو", emoji: "🐱", bg: "from-pink-400 to-rose-500" },
  { name: "كلب", sound: "هو هو", emoji: "🐶", bg: "from-sky-400 to-blue-500" },
  { name: "خروف", sound: "ماء ماء", emoji: "🐑", bg: "from-emerald-400 to-teal-500" },
  { name: "فيل", sound: "صوتي عالي وعندي خرطوم طويل", emoji: "🐘", bg: "from-indigo-400 to-blue-600" },
  { name: "أرنب", sound: "بحب الجزر وبنط عالي", emoji: "🐰", bg: "from-purple-400 to-pink-500" },
  { name: "بطة", sound: "بط بط بط", emoji: "🦆", bg: "from-yellow-400 to-amber-500" },
  { name: "عصفور", sound: "صوصو صوصو", emoji: "🐦", bg: "from-cyan-400 to-teal-500" },
];

interface MiniGameRound {
  prompt: string;
  targetEmoji: string;
  choices: { label: string; emoji: string }[];
}

const MINI_GAMES: MiniGameRound[] = [
  {
    prompt: "فين الأسد؟",
    targetEmoji: "🦁",
    choices: [
      { label: "بطة", emoji: "🦆" },
      { label: "أسد", emoji: "🦁" },
      { label: "سمكة", emoji: "🐟" },
      { label: "تفاحة", emoji: "🍎" },
    ],
  },
  {
    prompt: "فين التفاحة الحمراء؟",
    targetEmoji: "🍎",
    choices: [
      { label: "تفاحة", emoji: "🍎" },
      { label: "شمس", emoji: "☀️" },
      { label: "دب", emoji: "🐻" },
      { label: "قطة", emoji: "🐱" },
    ],
  },
  {
    prompt: "فين النجمة؟",
    targetEmoji: "⭐",
    choices: [
      { label: "مربع", emoji: "🟦" },
      { label: "قلب", emoji: "❤️" },
      { label: "نجمة", emoji: "⭐" },
      { label: "دائرة", emoji: "🟠" },
    ],
  },
  {
    prompt: "فين القطة؟",
    targetEmoji: "🐱",
    choices: [
      { label: "خروف", emoji: "🐑" },
      { label: "فيل", emoji: "🐘" },
      { label: "أرنب", emoji: "🐰" },
      { label: "قطة", emoji: "🐱" },
    ],
  },
];

export default function KindergartenHub({
  student,
  teacherVoice,
  onReward,
  onCelebrate,
  onOpenCall,
}: KindergartenHubProps) {
  const dialect = getDialectProfile(student.country);
  const [tab, setTab] = useState<KgTab>("letters");
  const [oasisState, setOasisState] = useState<{ open: boolean; faith?: "islam" | "christian" }>({
    open: false,
  });
  const [gameIdx, setGameIdx] = useState(0);
  const [gameMsg, setGameMsg] = useState("");
  const [stars, setStars] = useState(0);
  const [traceItems, setTraceItems] = useState<{ target: string; label: string; emoji?: string }[]>([
    { target: "أ", label: "أسد", emoji: "🦁" },
    { target: "ب", label: "بطة", emoji: "🦆" },
    { target: "ت", label: "تفاحة", emoji: "🍎" },
    { target: "س", label: "سمكة", emoji: "🐟" },
    { target: "ق", label: "قطة", emoji: "🐱" },
    { target: "1", label: "واحد", emoji: "1️⃣" },
    { target: "2", label: "اتنين", emoji: "2️⃣" },
    { target: "⭐", label: "نجمة", emoji: "✨" },
  ]);
  const [drawTarget, setDrawTarget] = useState("أ");
  const [aiWords, setAiWords] = useState<
    { text: string; meaning: string; emoji: string; spoken: string; traceTarget: string }[]
  >([
    { text: "أَسَد", meaning: "ملك الغابة", emoji: "🦁", spoken: "أسد، ملك الغابة!", traceTarget: "أ" },
    { text: "بَطَّة", meaning: "بتعوم في الميه", emoji: "🦆", spoken: "بطة، بتعوم في الميه!", traceTarget: "ب" },
    { text: "قَمَر", meaning: "منور في السماء بالليل", emoji: "🌙", spoken: "قمر، منور في السماء!", traceTarget: "ق" },
    { text: "شَمْس", meaning: "بتدفينا الصبح", emoji: "☀️", spoken: "شمس، بتدفينا الصبح!", traceTarget: "ش" },
  ]);
  const [aiQuizRounds, setAiQuizRounds] = useState<
    { prompt: string; options: string[]; correctIndex: number; spoken: string }[]
  >([]);
  const [aiRoundIdx, setAiRoundIdx] = useState(0);
  const [loadingBank, setLoadingBank] = useState(false);
  const [bankMsg, setBankMsg] = useState<string | null>(null);

  const generateMoreKg = async (openTab?: KgTab) => {
    setLoadingBank(true);
    setBankMsg(null);
    try {
      const bank = await requestLiteracyBank({
        level: "kg",
        avoidWords: aiWords.map((w) => w.text).slice(-16),
        countryId: student.country,
        studentName: student.name,
      });
      if (bank.words?.length) {
        setAiWords((prev) => {
          const seen = new Set(prev.map((w) => w.text));
          return [...bank.words.filter((w) => !seen.has(w.text)), ...prev];
        });
      }
      if (bank.traceItems?.length) {
        setTraceItems((prev) => {
          const seen = new Set(prev.map((t) => t.target));
          return [...bank.traceItems.filter((t) => !seen.has(t.target)), ...prev].slice(0, 18);
        });
        setDrawTarget(bank.traceItems[0].target);
      }
      if (bank.quiz?.length) {
        setAiQuizRounds((prev) => [...bank.quiz, ...prev]);
        setAiRoundIdx(0);
      }
      playGameSfx("coin");
      onReward(10, 10);
      setBankMsg(`جبنالك ${bank.words?.length || 0} كلمات جديدة و${bank.quiz?.length || 0} أسئلة ممتعة! (+10 عملات 🪙)`);
      if (openTab) setTab(openTab);
      void speakHumanTeacher("هيييه! جبتلك كلمات وألعاب جديدة خالص يا شطور!", {
        voice: teacherVoice,
        tone: "hype",
        countryId: student.country,
        lang: dialect.speechLang,
      });
    } catch (err) {
      setBankMsg(err instanceof Error ? err.message : "تعذّر جلب كلمات جديدة حالياً، جرّب تاني.");
    } finally {
      setLoadingBank(false);
    }
  };

  const say = (text: string) => {
    playTone("tap");
    void speakHumanTeacher(text, {
      voice: teacherVoice,
      tone: "hype",
      countryId: student.country,
      lang: dialect.speechLang,
    });
  };

  const openGame = () => {
    setTab("game");
    setGameMsg("");
    const activePrompt = aiQuizRounds.length > 0 ? aiQuizRounds[aiRoundIdx % aiQuizRounds.length].spoken : MINI_GAMES[gameIdx].prompt;
    void speakHumanTeacher(`يلا نلعب! ${activePrompt}`, {
      voice: teacherVoice,
      tone: "hype",
      countryId: student.country,
      lang: dialect.speechLang,
    });
  };

  const pickGameChoice = (emoji: string) => {
    const round = MINI_GAMES[gameIdx];
    if (emoji === round.targetEmoji) {
      playClapCheer();
      playGameSfx("coin");
      onCelebrate();
      onReward(15, 10);
      setStars((s) => s + 1);
      setGameMsg("برافو عليك يا بطل! ⭐🎉");
      void speakHumanTeacher("برافو عليك يا شاطر! شطور جداً!", {
        voice: teacherVoice,
        tone: "hype",
        countryId: student.country,
        lang: dialect.speechLang,
      });
      window.setTimeout(() => {
        const next = (gameIdx + 1) % MINI_GAMES.length;
        setGameIdx(next);
        setGameMsg("");
        void speakHumanTeacher(MINI_GAMES[next].prompt, {
          voice: teacherVoice,
          tone: "hype",
          countryId: student.country,
          lang: dialect.speechLang,
        });
      }, 1500);
    } else {
      playTone("err");
      setGameMsg("جرّب تاني يا شاطر! 😊");
      void speakHumanTeacher(`قربت يا بطل! ${round.prompt}`, {
        voice: teacherVoice,
        tone: "hype",
        countryId: student.country,
        lang: dialect.speechLang,
      });
    }
  };

  const pickAiQuizChoice = (optIdx: number) => {
    const q = aiQuizRounds[aiRoundIdx % aiQuizRounds.length];
    if (!q) return;
    if (optIdx === q.correctIndex) {
      playClapCheer();
      playGameSfx("coin");
      onCelebrate();
      onReward(15, 10);
      setStars((s) => s + 1);
      setGameMsg("عاش يا عبقري! ⭐🎉");
      void speakHumanTeacher("عاش يا بطل! إجابة صح مية في المية!", {
        voice: teacherVoice,
        tone: "hype",
        countryId: student.country,
        lang: dialect.speechLang,
      });
      window.setTimeout(() => {
        const next = (aiRoundIdx + 1) % aiQuizRounds.length;
        setAiRoundIdx(next);
        setGameMsg("");
        void speakHumanTeacher(aiQuizRounds[next].spoken, {
          voice: teacherVoice,
          tone: "hype",
          countryId: student.country,
          lang: dialect.speechLang,
        });
      }, 1400);
    } else {
      playTone("err");
      setGameMsg(`قربت يا شاطر! الصح: ${q.options[q.correctIndex]}`);
      void speakHumanTeacher(`قربت يا بطل! الصح هو ${q.options[q.correctIndex]}.`, {
        voice: teacherVoice,
        tone: "hype",
        countryId: student.country,
        lang: dialect.speechLang,
      });
    }
  };

  const tabs: { id: KgTab; emoji: string; label: string; color: string }[] = [
    { id: "letters", emoji: "🔤", label: "الحروف", color: "from-amber-400 to-orange-500" },
    { id: "numbers", emoji: "🔢", label: "الأرقام", color: "from-sky-400 to-blue-600" },
    { id: "colors", emoji: "🎨", label: "الألوان", color: "from-pink-400 to-rose-500" },
    { id: "shapes", emoji: "⭐", label: "الأشكال", color: "from-purple-400 to-indigo-600" },
    { id: "animals", emoji: "🦁", label: "الحيوانات", color: "from-emerald-400 to-teal-600" },
    { id: "draw", emoji: "🖌️", label: "سبورة الرسم", color: "from-fuchsia-500 to-pink-600" },
    { id: "words", emoji: "✨", label: "كلمات متجددة", color: "from-cyan-500 to-blue-600" },
  ];

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Playful Kids Header */}
      <section className="rounded-3xl bg-linear-to-l from-pink-500 via-purple-500 to-indigo-600 text-white p-6 shadow-lg flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="text-5xl animate-bounce" aria-hidden="true">
            🎈
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold">
              أهلاً يا {student.name}!
            </h1>
            <p className="text-sm text-pink-100 font-bold">اضغط على الصورة واسمع! 🔊</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={openGame}
            className="h-13 px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-base inline-flex items-center gap-2 shadow-md cursor-pointer"
          >
            <Sparkles className="w-5 h-5" />
            <span>العب 🎮</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenCall("الحضانة والأطفال")}
            className="h-13 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-display font-extrabold text-sm inline-flex items-center gap-1.5 shadow-md cursor-pointer"
            aria-label="رن على المستر"
          >
            <PhoneCall className="w-5 h-5" />
            <span>المستر 📞</span>
          </button>
        </div>
      </section>

      {/* Standalone Values & Faith Oasis Card for KG */}
      <ValuesOasisCard
        stage="kg"
        onOpen={(faith) => setOasisState({ open: true, faith })}
      />

      {/* Giant Emoji Navigation Buttons */}
      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`p-3 rounded-3xl bg-linear-to-br ${t.color} text-white flex flex-col items-center justify-center gap-1 shadow-md transition-transform active:scale-95 cursor-pointer ${
              tab === t.id ? "ring-4 ring-yellow-300 scale-[1.04]" : "opacity-90 hover:opacity-100"
            }`}
          >
            <span className="text-3xl sm:text-4xl" aria-hidden="true">
              {t.emoji}
            </span>
            <span className="font-display text-xs sm:text-sm font-extrabold">{t.label}</span>
          </button>
        ))}
      </div>

      {/* Infinite AI Words & Quiz Generator Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-3xl bg-linear-to-l from-cyan-50 via-purple-50 to-pink-50 dark:from-slate-900 dark:via-purple-950/30 dark:to-slate-900 border-2 border-purple-200 dark:border-purple-800">
        <div className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200">
          {bankMsg || "عايز كلمات ورسومات وأسئلة جديدة؟ اضغط الزرار وهنولّد لك حاجات لا نهائية!"}
        </div>
        <button
          type="button"
          disabled={loadingBank}
          onClick={() => void generateMoreKg(tab === "game" ? "game" : tab === "draw" ? "draw" : "words")}
          className="h-11 px-5 rounded-2xl bg-linear-to-l from-purple-600 to-pink-500 hover:brightness-105 disabled:opacity-60 text-white font-display font-extrabold text-sm inline-flex items-center gap-2 shadow-md cursor-pointer shrink-0"
        >
          {loadingBank ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>{loadingBank ? "جاري التحضير..." : "كلمات وأسئلة جديدة بالذكاء الاصطناعي ✨"}</span>
        </button>
      </div>

      {/* INTERACTIVE FINGER-DRAWING & COLORING WHITEBOARD */}
      {tab === "draw" && (
        <MagicDrawingBoard
          target={drawTarget}
          targetLabel={traceItems.find((t) => t.target === drawTarget)?.label}
          emoji={traceItems.find((t) => t.target === drawTarget)?.emoji}
          level="kg"
          studentName={student.name}
          countryId={student.country}
          teacherVoice={teacherVoice}
          items={traceItems}
          onSelectTarget={setDrawTarget}
          onReward={onReward}
          onCelebrate={onCelebrate}
        />
      )}

      {/* INFINITE AI WORDS BANK */}
      {tab === "words" && (
        <section className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {aiWords.map((w) => (
            <div
              key={w.text}
              className="p-5 rounded-3xl bg-linear-to-br from-cyan-500 to-indigo-600 text-white shadow-lg flex flex-col items-center gap-2 text-center"
            >
              <button
                type="button"
                onClick={() => say(w.spoken)}
                className="flex flex-col items-center gap-1 cursor-pointer"
              >
                <span className="text-5xl">{w.emoji}</span>
                <span className="font-display text-2xl font-extrabold">{w.text}</span>
                <span className="text-xs text-cyan-100">{w.meaning}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawTarget(w.traceTarget || w.text[0]);
                  setTab("draw");
                }}
                className="h-8 px-3 rounded-xl bg-white/20 hover:bg-white/30 text-xs font-display font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>ارسمها</span>
              </button>
            </div>
          ))}
        </section>
      )}

      {/* LETTERS WITH PICTURES */}
      {tab === "letters" && (
        <section className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {KG_LETTERS.map((item) => (
            <button
              key={item.letter}
              type="button"
              onClick={() => say(`${item.letter}، ${item.word}!`)}
              className={`p-5 rounded-3xl bg-linear-to-br ${item.bg} text-white shadow-lg flex flex-col items-center justify-center gap-1.5 transition-transform hover:scale-[1.03] active:scale-95 cursor-pointer`}
            >
              <span className="text-6xl leading-none" aria-hidden="true">
                {item.emoji}
              </span>
              <span className="font-display text-4xl font-extrabold">{item.letter}</span>
              <span className="font-display text-lg font-bold">{item.word}</span>
            </button>
          ))}
        </section>
      )}

      {/* COUNTING NUMBERS */}
      {tab === "numbers" && (
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {KG_NUMBERS.map((item) => (
            <button
              key={item.num}
              type="button"
              onClick={() => say(`رقم ${item.word}!`)}
              className={`p-5 rounded-3xl bg-linear-to-br ${item.bg} text-white shadow-lg flex flex-col items-center justify-center gap-2 transition-transform hover:scale-[1.03] active:scale-95 cursor-pointer`}
            >
              <span className="font-display text-5xl font-extrabold">{item.num}</span>
              <span className="text-2xl leading-tight tracking-wide">{item.emojis}</span>
              <span className="font-display text-lg font-extrabold">{item.word}</span>
            </button>
          ))}
        </section>
      )}

      {/* COLORS */}
      {tab === "colors" && (
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {KG_COLORS.map((c) => (
            <button
              key={c.name}
              type="button"
              onClick={() => say(`لون ${c.name}!`)}
              className={`${c.swatch} text-white p-6 rounded-3xl shadow-lg flex flex-col items-center justify-center gap-2 transition-transform hover:scale-[1.03] active:scale-95 cursor-pointer`}
            >
              <span className="text-5xl" aria-hidden="true">
                {c.emoji}
              </span>
              <span className="font-display text-2xl font-extrabold drop-shadow-xs">{c.name}</span>
            </button>
          ))}
        </section>
      )}

      {/* SHAPES */}
      {tab === "shapes" && (
        <section className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {KG_SHAPES.map((s) => (
            <button
              key={s.name}
              type="button"
              onClick={() => say(`شكل ${s.name}!`)}
              className={`p-7 rounded-3xl bg-linear-to-br ${s.bg} text-white shadow-lg flex flex-col items-center justify-center gap-2 transition-transform hover:scale-[1.03] active:scale-95 cursor-pointer`}
            >
              <span className="text-7xl" aria-hidden="true">
                {s.emoji}
              </span>
              <span className="font-display text-2xl font-extrabold">{s.name}</span>
            </button>
          ))}
        </section>
      )}

      {/* ANIMALS */}
      {tab === "animals" && (
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {KG_ANIMALS.map((a) => (
            <button
              key={a.name}
              type="button"
              onClick={() => say(`${a.name}! ${a.sound}!`)}
              className={`p-6 rounded-3xl bg-linear-to-br ${a.bg} text-white shadow-lg flex flex-col items-center justify-center gap-2 transition-transform hover:scale-[1.03] active:scale-95 cursor-pointer`}
            >
              <span className="text-6xl" aria-hidden="true">
                {a.emoji}
              </span>
              <span className="font-display text-2xl font-extrabold">{a.name}</span>
              <Volume2 className="w-5 h-5 opacity-90" />
            </button>
          ))}
        </section>
      )}

      {/* MINI SOUND & PICTURE GAME (Supports Infinite AI Questions!) */}
      {tab === "game" && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border-4 border-amber-400 p-6 sm:p-8 text-center space-y-6 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="px-4 py-1.5 rounded-full bg-amber-100 text-amber-800 font-display font-extrabold text-base">
              ⭐ {stars}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  say(
                    aiQuizRounds.length > 0
                      ? aiQuizRounds[aiRoundIdx % aiQuizRounds.length].spoken
                      : MINI_GAMES[gameIdx].prompt
                  )
                }
                className="h-11 px-4 rounded-2xl bg-royal-700 text-white font-display font-extrabold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                <span>اسمع السؤال</span>
              </button>
              <button
                type="button"
                disabled={loadingBank}
                onClick={() => void generateMoreKg("game")}
                className="h-11 px-4 rounded-2xl bg-linear-to-l from-purple-600 to-pink-500 text-white font-display font-extrabold text-sm inline-flex items-center gap-1.5 cursor-pointer"
              >
                {loadingBank ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>أسئلة جديدة ✨</span>
              </button>
            </div>
          </div>

          {aiQuizRounds.length > 0 ? (
            <>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-purple-700 dark:text-purple-300">
                {aiQuizRounds[aiRoundIdx % aiQuizRounds.length].prompt}
              </h2>
              {gameMsg && (
                <div className="font-display text-2xl font-extrabold text-emerald-600 animate-pop-in">
                  {gameMsg}
                </div>
              )}
              <div className="grid grid-cols-2 gap-4 max-w-lg mx-auto">
                {aiQuizRounds[aiRoundIdx % aiQuizRounds.length].options.map((opt, idx) => (
                  <button
                    key={`${opt}-${idx}`}
                    type="button"
                    onClick={() => pickAiQuizChoice(idx)}
                    className="p-6 rounded-3xl bg-linear-to-br from-sky-50 to-purple-50 dark:from-slate-800 dark:to-slate-950 border-3 border-purple-200 dark:border-purple-800 hover:border-amber-400 font-display text-xl sm:text-2xl font-extrabold text-slate-800 dark:text-white transition-transform hover:scale-[1.04] active:scale-95 shadow-md cursor-pointer"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-purple-700 dark:text-purple-300">
                {MINI_GAMES[gameIdx].prompt}
              </h2>

              {gameMsg && (
                <div className="font-display text-2xl font-extrabold text-emerald-600 animate-pop-in">
                  {gameMsg}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 max-w-lg mx-auto">
                {MINI_GAMES[gameIdx].choices.map((c) => (
                  <button
                    key={c.label}
                    type="button"
                    onClick={() => pickGameChoice(c.emoji)}
                    className="p-6 rounded-3xl bg-linear-to-br from-sky-50 to-purple-50 dark:from-slate-800 dark:to-slate-950 border-3 border-purple-200 dark:border-purple-800 hover:border-amber-400 flex flex-col items-center gap-2 transition-transform hover:scale-[1.04] active:scale-95 shadow-md cursor-pointer"
                  >
                    <span className="text-7xl" aria-hidden="true">
                      {c.emoji}
                    </span>
                    <span className="font-display text-xl font-extrabold text-slate-800 dark:text-white">
                      {c.label}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {/* Standalone Values & Faith Oasis Modal for KG */}
      <ValuesOasisModal
        open={oasisState.open}
        initialFaith={oasisState.faith}
        stage="kg"
        student={student}
        teacherVoice={teacherVoice}
        onReward={onReward}
        onOpenCall={(ctx) => {
          setOasisState({ open: false });
          onOpenCall(ctx);
        }}
        onClose={() => setOasisState({ open: false })}
      />
    </div>
  );
}
