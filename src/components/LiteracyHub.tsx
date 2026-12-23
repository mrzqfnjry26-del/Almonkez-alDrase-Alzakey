import { useState } from "react";
import { Award, BookOpen, Calculator, CheckCircle2, HeartHandshake, Loader2, Palette, PhoneCall, Sparkles, Volume2 } from "lucide-react";
import MagicDrawingBoard from "./MagicDrawingBoard";
import ValuesOasisModal, { ValuesOasisCard } from "./ValuesOasisModal";
import { requestLiteracyBank } from "../lib/aiClient";
import { playClapCheer, playGameSfx, playTone, speakHumanTeacher } from "../lib/audio";
import { getDialectProfile } from "../lib/locale";
import type { StudentProfile, TeacherVoiceId, VoiceTone } from "../types";

interface LiteracyHubProps {
  student: StudentProfile;
  teacherVoice: TeacherVoiceId;
  voiceTone: VoiceTone;
  onReward: (xp: number, coins: number) => void;
  onCelebrate: () => void;
  onOpenCall: (context?: string) => void;
}

type LiteracySection = "letters" | "words" | "draw" | "numbers" | "daily" | "test";

const LETTERS_DATA: { letter: string; name: string; example: string; emoji: string; spoken: string }[] = [
  { letter: "أ", name: "ألف", example: "أب · أكل · أسرة", emoji: "👨‍👩‍👧", spoken: "حرف الألف. أ. زي أب، وأكل، وأسرة." },
  { letter: "ب", name: "باء", example: "بيت · باب · بلد", emoji: "🏠", spoken: "حرف الباء. ب. زي بيت، وباب، وبلد." },
  { letter: "ت", name: "تاء", example: "تمر · تليفون · تاجر", emoji: "📱", spoken: "حرف التاء. ت. زي تمر، وتليفون، وتاجر." },
  { letter: "ث", name: "ثاء", example: "ثوب · ثمن · ثلاث", emoji: "👕", spoken: "حرف الثاء. ث. زي ثوب، وثمن، وثلاثة." },
  { letter: "ج", name: "جيم", example: "جنيه · جار · جامع", emoji: "💷", spoken: "حرف الجيم. ج. زي جنيه، وجار، وجامع." },
  { letter: "ح", name: "حاء", example: "حساب · حليب · حقل", emoji: "🥛", spoken: "حرف الحاء. ح. زي حساب، وحليب، وحقل." },
  { letter: "خ", name: "خاء", example: "خبز · خير · خطوة", emoji: "🍞", spoken: "حرف الخاء. خ. زي خبز، وخير، وخطوة." },
  { letter: "د", name: "دال", example: "دواء · دكان · دار", emoji: "💊", spoken: "حرف الدال. د. زي دواء، ودكان، ودار." },
  { letter: "ذ", name: "ذال", example: "ذهب · ذرة", emoji: "🌽", spoken: "حرف الذال. ذ. زي ذهب، وذرة." },
  { letter: "ر", name: "راء", example: "رز · رقم · رسالة", emoji: "✉️", spoken: "حرف الراء. ر. زي رز، ورقم، ورسالة." },
  { letter: "ز", name: "زاي", example: "زيت · زرع · زيارة", emoji: "🫒", spoken: "حرف الزاي. ز. زي زيت، وزرع، وزيارة." },
  { letter: "س", name: "سين", example: "سوق · سلام · ساعة", emoji: "⏰", spoken: "حرف السين. س. زي سوق، وسلام، وساعة." },
  { letter: "ش", name: "شين", example: "شاي · شارع · شغل", emoji: "☕", spoken: "حرف الشين. ش. زي شاي، وشارع، وشغل." },
  { letter: "ص", name: "صاد", example: "صلاة · صحة · صباح", emoji: "☀️", spoken: "حرف الصاد. ص. زي صلاة، وصحة، وصباح." },
  { letter: "ض", name: "ضاد", example: "ضيوف · ضهر", emoji: "🤝", spoken: "حرف الضاد. ض. زي ضيوف." },
  { letter: "ط", name: "طاء", example: "طريق · طبيب · طبق", emoji: "👨‍⚕️", spoken: "حرف الطاء. ط. زي طريق، وطبيب، وطبق." },
  { letter: "ظ", name: "ظاء", example: "ظرف · ظل", emoji: "✉️", spoken: "حرف الظاء. ظ. زي ظرف جواب." },
  { letter: "ع", name: "عين", example: "عيش · عيلة · عمل", emoji: "💼", spoken: "حرف العين. ع. زي عيش، وعيلة، وعمل." },
  { letter: "غ", name: "غين", example: "غداء · غالي", emoji: "🍲", spoken: "حرف الغين. غ. زي غداء." },
  { letter: "ف", name: "فاء", example: "فلوس · فول · فجر", emoji: "💰", spoken: "حرف الفاء. ف. زي فلوس، وفول، وفجر." },
  { letter: "ق", name: "قاف", example: "قلم · قهوة · قرآن", emoji: "✏️", spoken: "حرف القاف. ق. زي قلم، وقهوة، وقرآن." },
  { letter: "ك", name: "كاف", example: "كتاب · كوب · كهرباء", emoji: "📖", spoken: "حرف الكاف. ك. زي كتاب، وكوب، وكهرباء." },
  { letter: "ل", name: "لام", example: "لبن · لحم · ليل", emoji: "🌙", spoken: "حرف اللام. ل. زي لبن، ولحم، وليل." },
  { letter: "م", name: "ميم", example: "ماء · مدرسة · مصر", emoji: "💧", spoken: "حرف الميم. م. زي ماء، ومدرسة، ومصر." },
  { letter: "ن", name: "نون", example: "نور · نيل · نجاح", emoji: "✨", spoken: "حرف النون. ن. زي نور، ونيل، ونجاح." },
  { letter: "هـ", name: "هاء", example: "هاتف · هواء · هدية", emoji: "🎁", spoken: "حرف الهاء. هـ. زي هاتف، وهواء، وهدية." },
  { letter: "و", name: "واو", example: "وقت · ورقة · ولد", emoji: "📄", spoken: "حرف الواو. و. زي وقت، وورقة، وولد." },
  { letter: "ي", name: "ياء", example: "يد · يوم · يمين", emoji: "✋", spoken: "حرف الياء. ي. زي يد، ويوم، ويمين." },
];

const WORDS_DATA: { text: string; meaning: string; emoji: string; spoken: string }[] = [
  { text: "أَنا أَقْرَأ", meaning: "أول خطوة للنجاح", emoji: "📖", spoken: "أنا أقرأ. ردد معايا: أَنا، أَقْرَأ." },
  { text: "بِسْمِ الله", meaning: "نبدأ بها يومنا", emoji: "🤲", spoken: "بسم الله." },
  { text: "السَّلَامُ عَلَيْكُم", meaning: "تحية الإسلام الجميلة", emoji: "🤝", spoken: "السلام عليكم." },
  { text: "شُكْراً جَزِيلاً", meaning: "كلمة طيبة للناس", emoji: "😊", spoken: "شكراً جزيلاً." },
  { text: "مَدْخَل / مَخْرَج", meaning: "لافتات في كل مكان", emoji: "🚪", spoken: "مدخل يعني الدخول، ومخرج يعني الخروج." },
  { text: "الصَّيْدَلِيَّة", meaning: "مكان شراء الدواء", emoji: "💊", spoken: "الصيدلية. يعني مكان شراء الدواء." },
  { text: "بِكَم هَذَا؟", meaning: "لما تسأل عن السعر", emoji: "🛒", spoken: "بكم هذا؟ يعني عاوز أعرف السعر كام." },
  { text: "رَقْم الهَاتِف", meaning: "للتواصل مع أهلك", emoji: "📞", spoken: "رقم الهاتف. مهم تحفظ رقم أسرتك." },
];

const NUMBERS_DATA: { display: string; label: string; emoji: string; spoken: string }[] = [
  { display: "١", label: "واحد", emoji: "1️⃣", spoken: "رقم واحد." },
  { display: "٢", label: "اتنين", emoji: "2️⃣", spoken: "رقم اتنين." },
  { display: "٣", label: "تلاتة", emoji: "3️⃣", spoken: "رقم تلاتة." },
  { display: "٤", label: "أربعة", emoji: "4️⃣", spoken: "رقم أربعة." },
  { display: "٥", label: "خمسة", emoji: "5️⃣", spoken: "رقم خمسة. زي أصابع الإيد الواحدة." },
  { display: "١٠", label: "عشرة جنيه", emoji: "💵", spoken: "عشرة. زي ورقة العشرة جنيه." },
  { display: "٢٠", label: "عشرين جنيه", emoji: "💷", spoken: "عشرين. زي ورقة العشرين جنيه." },
  { display: "٥ + ٥ = ١٠", label: "جمع سهل", emoji: "➕", spoken: "خمسة زائد خمسة يساوي عشرة." },
  { display: "١٠ − ٣ = ٧", label: "الباقي في السوق", emoji: "➖", spoken: "معاك عشرة جنيه واشتريت بتلاتة، يفضل الباقي سبعة جنيه." },
  { display: "٢٠ + ١٠ = ٣٠", label: "حساب الفلوس", emoji: "💰", spoken: "عشرين جنيه وعشرة جنيه يبقوا تلاتين جنيه." },
];

const DAILY_DATA: { title: string; detail: string; emoji: string; spoken: string }[] = [
  {
    title: "أرقام الطوارئ",
    detail: "الإسعاف ١٢٣ · المطافئ ١٨٠ · الشرطة ١٢٢",
    emoji: "🚨",
    spoken: "احفظ أرقام الطوارئ المهمة: الإسعاف مية تلاتة وعشرين، الشرطة مية اتنين وعشرين، والمطافئ مية وتمانين.",
  },
  {
    title: "مواعيد الدواء",
    detail: "قرص واحد بعد الفطار والعشاء",
    emoji: "💊",
    spoken: "لما تشوف علبة الدواء، اسأل الصيدلي واكتب شرطتين للصُّبح وبالليل عشان ما تنساش ميعادك.",
  },
  {
    title: "أمان الفلوس والموبايل",
    detail: "لا تشارك الرقم السري مع أي شخص",
    emoji: "🔒",
    spoken: "خلي بالك: رقمك السري للفيزا أو الموبايل سر شخصي ليك، أوعى تقوله لحد في التليفون.",
  },
  {
    title: "حفظ الفكة والباقي",
    detail: "عد الفلوس بهدوء قبل ما تمشي",
    emoji: "🛍️",
    spoken: "في السوق أو السوبر ماركت، احسب ثمن الحاجة وعدّ الباقي بهدوء، ولو اتلخبطت اسألني هنا.",
  },
  {
    title: "قراءة الساعة",
    detail: "الصُّبح · الضُّهر · العصر · بالليل",
    emoji: "🕐",
    spoken: "العقرب الصغير بيورّينا الساعة كام، والعقرب الكبير بيورّينا الدقايق.",
  },
  {
    title: "علامات الطريق",
    detail: "قف · خطر · عبور مشاة",
    emoji: "🛑",
    spoken: "العلامة الحمراء مكتوب عليها قف يعني استنى. وخد بالك دايماً وانت بتعدّي الطريق.",
  },
];

const PLACEMENT_QUIZ = [
  {
    prompt: "فين حرف الباء (ب)؟",
    options: ["أ", "ب", "م", "س"],
    correctIndex: 1,
    spoken: "فين حرف الباء؟ اضغط على الحرف اللي تحته نقطة واحدة.",
  },
  {
    prompt: "لو معاك 10 جنيه وصرفت 4 جنيه، الباقي كام؟",
    options: ["5 جنيه", "6 جنيه", "7 جنيه", "8 جنيه"],
    correctIndex: 1,
    spoken: "لو معاك عشرة جنيه وصرفت أربعة جنيه، يتبقى معاك كام؟",
  },
  {
    prompt: "أي كلمة معناها مكان شراء الدواء؟",
    options: ["مدرسة", "صيدلية", "حديقة", "ملعب"],
    correctIndex: 1,
    spoken: "أي كلمة من دول معناها المكان اللي بنشتري منه الدواء؟",
  },
  {
    prompt: "رقم الإسعاف السريع في مصر كام؟",
    options: ["123", "500", "900", "111"],
    correctIndex: 0,
    spoken: "رقم الإسعاف السريع كام؟",
  },
];

export default function LiteracyHub({
  student,
  teacherVoice,
  voiceTone,
  onReward,
  onCelebrate,
  onOpenCall,
}: LiteracyHubProps) {
  const dialect = getDialectProfile(student.country);
  const [section, setSection] = useState<LiteracySection>("letters");
  const [oasisState, setOasisState] = useState<{ open: boolean; faith?: "islam" | "christian" }>({
    open: false,
  });
  const [lastSpoken, setLastSpoken] = useState<string>("");
  const [wordsList, setWordsList] = useState<
    { text: string; meaning: string; emoji: string; spoken: string; traceTarget?: string }[]
  >(() => WORDS_DATA);
  const [traceItems, setTraceItems] = useState<{ target: string; label: string; emoji?: string }[]>([
    { target: "أ", label: "حرف الألف", emoji: "✏️" },
    { target: "ب", label: "حرف الباء", emoji: "🏠" },
    { target: "ت", label: "حرف التاء", emoji: "📱" },
    { target: "م", label: "حرف الميم", emoji: "💧" },
    { target: "ن", label: "حرف النون", emoji: "✨" },
    { target: "سلام", label: "كلمة سلام", emoji: "🤝" },
    { target: "مصر", label: "كلمة مصر", emoji: "🇪🇬" },
    { target: "نور", label: "كلمة نور", emoji: "💡" },
  ]);
  const [drawTarget, setDrawTarget] = useState("أ");
  const [quizItems, setQuizItems] = useState<
    { prompt: string; options: string[]; correctIndex: number; spoken: string }[]
  >(() => PLACEMENT_QUIZ);
  const [loadingBank, setLoadingBank] = useState(false);
  const [bankMsg, setBankMsg] = useState<string | null>(null);
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);

  const loadMoreFromAI = async (openAfter?: "words" | "test" | "draw") => {
    setLoadingBank(true);
    setBankMsg(null);
    try {
      const avoid = wordsList.map((w) => w.text).slice(-18);
      const bank = await requestLiteracyBank({
        level: "literacy",
        avoidWords: avoid,
        countryId: student.country,
        studentName: student.name,
      });
      if (bank.words?.length) {
        setWordsList((prev) => {
          const seen = new Set(prev.map((p) => p.text));
          const fresh = bank.words.filter((w) => !seen.has(w.text));
          return [...fresh, ...prev];
        });
      }
      if (bank.traceItems?.length) {
        setTraceItems((prev) => {
          const seen = new Set(prev.map((p) => p.target));
          const fresh = bank.traceItems.filter((t) => !seen.has(t.target));
          return [...fresh, ...prev].slice(0, 18);
        });
        setDrawTarget(bank.traceItems[0].target);
      }
      if (bank.quiz?.length) {
        setQuizItems(bank.quiz);
        setQIdx(0);
        setScore(0);
        setPicked(null);
        setFinished(false);
      }
      playGameSfx("coin");
      onReward(10, 10);
      setBankMsg(`تم توليد ${bank.words?.length || 0} كلمات جديدة و${bank.quiz?.length || 0} أسئلة جديدة بنجاح! (+10 عملات 🪙)`);
      if (openAfter) setSection(openAfter);
      void speakHumanTeacher(
        "أهلاً يا بطل! جهزتلك كلمات وأسئلة جديدة خالص! يلا نكمل التعلم!",
        { voice: teacherVoice, tone: "hype", countryId: student.country, lang: dialect.speechLang }
      );
    } catch (err) {
      setBankMsg(err instanceof Error ? err.message : "تعذّر توليد كلمات جديدة حالياً، جرّب تاني.");
    } finally {
      setLoadingBank(false);
    }
  };

  const speakCard = (text: string, label: string) => {
    playTone("tap");
    setLastSpoken(label);
    void speakHumanTeacher(text, {
      voice: teacherVoice,
      tone: "calm",
      countryId: student.country,
      lang: dialect.speechLang,
    });
  };

  const startPlacementTest = () => {
    setSection("test");
    setQIdx(0);
    setScore(0);
    setPicked(null);
    setFinished(false);
    const first = quizItems[0] || PLACEMENT_QUIZ[0];
    void speakHumanTeacher(first.spoken, {
      voice: teacherVoice,
      tone: "calm",
      countryId: student.country,
      lang: dialect.speechLang,
    });
  };

  const answerQuestion = (idx: number) => {
    if (picked !== null) return;
    setPicked(idx);
    const q = quizItems[qIdx] || PLACEMENT_QUIZ[0];
    if (idx === q.correctIndex) {
      setScore((s) => s + 1);
      playClapCheer();
      playGameSfx("coin");
      onReward(15, 10);
      void speakHumanTeacher("عاش يا بطل! إجابة صح مية في المية!", {
        voice: teacherVoice,
        tone: voiceTone,
        countryId: student.country,
        lang: dialect.speechLang,
      });
    } else {
      playTone("err");
      void speakHumanTeacher(`ولا يهمك، الصح هو ${q.options[q.correctIndex]}. جرب السؤال الجاي!`, {
        voice: teacherVoice,
        tone: "calm",
        countryId: student.country,
        lang: dialect.speechLang,
      });
    }
  };

  const nextQuestion = () => {
    if (qIdx + 1 >= quizItems.length) {
      setFinished(true);
      playGameSfx("win");
      onCelebrate();
      onReward(25, 20);
      void speakHumanTeacher(`ألف مبروك يا بطل! خلصت اختبار المستوى وجبت ${score} من ${quizItems.length}.`, {
        voice: teacherVoice,
        tone: "hype",
        countryId: student.country,
        lang: dialect.speechLang,
      });
    } else {
      const next = qIdx + 1;
      setQIdx(next);
      setPicked(null);
      void speakHumanTeacher(quizItems[next].spoken, {
        voice: teacherVoice,
        tone: "calm",
        countryId: student.country,
        lang: dialect.speechLang,
      });
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Main Simplified Welcome Banner */}
      <section className="rounded-3xl bg-linear-to-l from-royal-800 via-teal-700 to-emerald-600 text-white p-6 sm:p-8 shadow-md space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-sm font-bold text-amber-300">محو الأمية وتعليم الكبار</p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold leading-snug">
              اتعلم القراءة والكتابة والحساب خطوة بخطوة.. اضغط على أي حاجة تسمع نطقها
            </h1>
          </div>
          <button
            type="button"
            onClick={() => onOpenCall("محو الأمية وتعليم الكبار")}
            className="h-14 px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-base inline-flex items-center gap-2.5 shadow-lg cursor-pointer shrink-0"
          >
            <PhoneCall className="w-5 h-5" />
            <span>رن على المستر 📞</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            speakCard(
              "أهلاً بيك يا بطل! اضغط على أي حرف أو رقم أو كلمة قدامك، وهنطقهالك بصوت واضح خطوة بخطوة.",
              "رسالة الترحيب"
            )
          }
          className="h-11 px-5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          <Volume2 className="w-5 h-5 text-amber-300" />
          <span>اسمع شرح الطريقة بصوت المستر</span>
        </button>
      </section>

      {/* 3 Colorful Core Subjects */}
      <section className="grid sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setSection("letters")}
          className={`p-5 rounded-3xl text-white text-right flex items-center gap-4 shadow-md transition-transform hover:-translate-y-0.5 cursor-pointer bg-linear-to-bl from-blue-600 to-royal-800 ${
            section === "letters" || section === "words" ? "ring-4 ring-amber-300" : ""
          }`}
        >
          <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
            <BookOpen className="w-7 h-7" />
          </div>
          <div>
            <div className="font-display text-xl font-extrabold">القراءة والكتابة</div>
            <div className="text-xs text-blue-100 mt-0.5">الحروف والكلمات اليومية</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSection("numbers")}
          className={`p-5 rounded-3xl text-white text-right flex items-center gap-4 shadow-md transition-transform hover:-translate-y-0.5 cursor-pointer bg-linear-to-bl from-emerald-500 to-teal-700 ${
            section === "numbers" ? "ring-4 ring-amber-300" : ""
          }`}
        >
          <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
            <Calculator className="w-7 h-7" />
          </div>
          <div>
            <div className="font-display text-xl font-extrabold">الحساب الأساسي</div>
            <div className="text-xs text-emerald-100 mt-0.5">الأرقام والفلوس والجمع</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSection("daily")}
          className={`p-5 rounded-3xl text-white text-right flex items-center gap-4 shadow-md transition-transform hover:-translate-y-0.5 cursor-pointer bg-linear-to-bl from-amber-500 to-orange-600 ${
            section === "daily" ? "ring-4 ring-blue-300" : ""
          }`}
        >
          <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
            <HeartHandshake className="w-7 h-7" />
          </div>
          <div>
            <div className="font-display text-xl font-extrabold">ثقافة الحياة اليومية</div>
            <div className="text-xs text-amber-100 mt-0.5">السوق والصحة والموبايل</div>
          </div>
        </button>
      </section>

      {/* Standalone Values & Faith Oasis Card (Separate from core subjects) */}
      <ValuesOasisCard
        stage="literacy"
        onOpen={(faith) => setOasisState({ open: true, faith })}
      />

      {/* Main Sections + Drawing Board + Infinite Placement Test */}
      <nav className="flex flex-wrap items-center gap-3">
        {(
          [
            { id: "letters", label: "الحروف" },
            { id: "words", label: "كلمات وجمل" },
            { id: "draw", label: "سبورة الكتابة والتلوين 🎨" },
            { id: "numbers", label: "الأرقام والحساب" },
            { id: "daily", label: "الحياة اليومية" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSection(item.id)}
            className={`h-13 px-5 rounded-2xl font-display font-extrabold text-sm sm:text-base transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              section === item.id
                ? item.id === "draw"
                  ? "bg-linear-to-l from-purple-600 to-pink-500 text-white shadow-md scale-[1.02]"
                  : "bg-royal-700 text-white shadow-md scale-[1.02]"
                : "bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-royal-500"
            }`}
          >
            {item.id === "draw" && <Palette className="w-4 h-4" />}
            <span>{item.label}</span>
          </button>
        ))}

        <button
          type="button"
          onClick={startPlacementTest}
          className={`h-13 px-5 rounded-2xl font-display font-extrabold text-sm sm:text-base inline-flex items-center gap-2 transition-all cursor-pointer ${
            section === "test"
              ? "bg-emerald-600 text-white shadow-md"
              : "bg-linear-to-l from-amber-400 to-orange-500 text-slate-950 shadow-sm hover:brightness-105"
          }`}
        >
          <Award className="w-5 h-5" />
          <span>اختبار المستوى</span>
        </button>

        <button
          type="button"
          disabled={loadingBank}
          onClick={() => void loadMoreFromAI(section === "test" ? "test" : section === "draw" ? "draw" : "words")}
          className="h-13 px-5 rounded-2xl bg-linear-to-l from-teal-500 to-emerald-600 hover:brightness-105 disabled:opacity-60 text-white font-display font-extrabold text-sm inline-flex items-center gap-2 shadow-sm cursor-pointer"
        >
          {loadingBank ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>{loadingBank ? "جاري التوليد..." : "كلمات وامتحانات جديدة بالذكاء الاصطناعي ✨"}</span>
        </button>
      </nav>

      {bankMsg && (
        <div className="px-5 py-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm font-bold text-emerald-800 dark:text-emerald-200">
          {bankMsg}
        </div>
      )}

      {lastSpoken && (
        <div className="px-5 py-3 rounded-2xl bg-royal-50 dark:bg-blue-950/40 border border-royal-200 dark:border-blue-800 text-sm font-bold text-royal-800 dark:text-blue-200 flex items-center gap-2">
          <Volume2 className="w-5 h-5 shrink-0" />
          <span>المستر بينطق دلوقتي: {lastSpoken}</span>
        </div>
      )}

      {/* INTERACTIVE FINGER-DRAWING WHITEBOARD */}
      {section === "draw" && (
        <MagicDrawingBoard
          target={drawTarget}
          targetLabel={traceItems.find((t) => t.target === drawTarget)?.label}
          emoji={traceItems.find((t) => t.target === drawTarget)?.emoji}
          level="literacy"
          studentName={student.name}
          countryId={student.country}
          teacherVoice={teacherVoice}
          items={traceItems}
          onSelectTarget={setDrawTarget}
          onReward={onReward}
          onCelebrate={onCelebrate}
        />
      )}

      {/* LETTERS GRID */}
      {section === "letters" && (
        <section className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3.5">
          {LETTERS_DATA.map((item) => (
            <button
              key={item.letter}
              type="button"
              onClick={() => speakCard(item.spoken, `حرف ${item.name} (${item.example})`)}
              className="p-4 rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 transition-all active:scale-95 flex flex-col items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <span className="text-4xl font-display font-extrabold text-royal-700 dark:text-blue-400 leading-none">
                {item.letter}
              </span>
              <span className="text-sm font-extrabold text-slate-800 dark:text-white">{item.name}</span>
              <span className="text-2xl" aria-hidden="true">
                {item.emoji}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                {item.example}
              </span>
            </button>
          ))}
        </section>
      )}

      {/* WORDS & SENTENCES (Infinite AI-expandable) */}
      {section === "words" && (
        <section className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            {wordsList.map((item) => (
              <div
                key={item.text}
                className="p-5 rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-royal-500 transition-all flex items-center justify-between gap-4 text-right shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => speakCard(item.spoken, item.text)}
                  className="flex-1 text-right space-y-1 cursor-pointer"
                >
                  <div className="font-display text-2xl font-extrabold text-royal-800 dark:text-blue-300">
                    {item.text}
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400">{item.meaning}</div>
                </button>
                <div className="flex flex-col items-center gap-2 shrink-0">
                  <span className="text-3xl" aria-hidden="true">
                    {item.emoji}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => speakCard(item.spoken, item.text)}
                      title="اسمع النطق"
                      className="w-8 h-8 rounded-lg bg-royal-100 dark:bg-blue-950/60 text-royal-700 dark:text-blue-300 flex items-center justify-center cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDrawTarget(item.traceTarget || item.text.split(" ")[0]);
                        setSection("draw");
                      }}
                      title="اكتبها على السبورة"
                      className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 flex items-center justify-center cursor-pointer"
                    >
                      <Palette className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* NUMBERS & BASIC MATH */}
      {section === "numbers" && (
        <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {NUMBERS_DATA.map((item) => (
            <button
              key={item.display}
              type="button"
              onClick={() => speakCard(item.spoken, `${item.display} (${item.label})`)}
              className="p-6 rounded-3xl bg-white dark:bg-slate-900 border-2 border-emerald-200 dark:border-emerald-900 hover:border-emerald-500 transition-all active:scale-[0.98] flex flex-col items-center gap-2 text-center shadow-xs cursor-pointer"
            >
              <span className="text-4xl" aria-hidden="true">
                {item.emoji}
              </span>
              <span className="font-display text-3xl font-extrabold text-emerald-700 dark:text-emerald-400">
                {item.display}
              </span>
              <span className="text-base font-bold text-slate-700 dark:text-slate-200">{item.label}</span>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                <Volume2 className="w-4 h-4" />
                <span>اضغط تسمع</span>
              </span>
            </button>
          ))}
        </section>
      )}

      {/* DAILY LIFE SKILLS */}
      {section === "daily" && (
        <section className="grid sm:grid-cols-2 gap-4">
          {DAILY_DATA.map((item) => (
            <button
              key={item.title}
              type="button"
              onClick={() => speakCard(item.spoken, item.title)}
              className="p-6 rounded-3xl bg-white dark:bg-slate-900 border-2 border-amber-200 dark:border-amber-900 hover:border-amber-500 transition-all active:scale-[0.98] flex items-start gap-4 text-right shadow-xs cursor-pointer"
            >
              <span className="text-4xl shrink-0" aria-hidden="true">
                {item.emoji}
              </span>
              <div className="space-y-1 flex-1">
                <div className="font-display text-xl font-extrabold text-slate-900 dark:text-white flex items-center justify-between gap-2">
                  <span>{item.title}</span>
                  <Volume2 className="w-5 h-5 text-amber-600 shrink-0" />
                </div>
                <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.detail}
                </p>
              </div>
            </button>
          ))}
        </section>
      )}

      {/* PLACEMENT TEST */}
      {section === "test" && (
        <section className="bg-white dark:bg-slate-900 border-2 border-emerald-400 rounded-3xl p-6 sm:p-8 space-y-6 shadow-md">
          {finished ? (
            <div className="text-center space-y-4 py-6">
              <div className="text-6xl">🎉</div>
              <h2 className="font-display text-3xl font-extrabold text-emerald-700 dark:text-emerald-400">
                أحسنت يا {student.name}!
              </h2>
              <p className="font-display text-xl font-bold text-slate-800 dark:text-white">
                نتيجتك: {score} من {quizItems.length}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {score >= Math.ceil(quizItems.length * 0.7)
                  ? "مستواك ممتاز! كمّل على كلمات وجمل وولّد امتحان جديد في أي وقت."
                  : "بداية جميلة جداً! كرّر الحروف والأرقام والسبورة بصوت المستر وهتوصل للقمة."}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={startPlacementTest}
                  className="h-12 px-7 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-extrabold text-base cursor-pointer"
                >
                  إعادة الاختبار الحالي
                </button>
                <button
                  type="button"
                  disabled={loadingBank}
                  onClick={() => void loadMoreFromAI("test")}
                  className="h-12 px-7 rounded-2xl bg-linear-to-l from-amber-400 to-orange-500 text-slate-950 font-display font-extrabold text-base inline-flex items-center gap-2 cursor-pointer"
                >
                  {loadingBank ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>امتحان جديد بالذكاء الاصطناعي ✨</span>
                </button>
              </div>
            </div>
          ) : (
            (() => {
              const q = quizItems[qIdx] || PLACEMENT_QUIZ[0];
              return (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-display font-bold text-sm text-emerald-700 dark:text-emerald-400">
                      سؤال {qIdx + 1} من {quizItems.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakCard(q.spoken, q.prompt)}
                      className="h-10 px-4 rounded-xl bg-royal-700 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>اسمع السؤال</span>
                    </button>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                    {q.prompt}
                  </h2>
                  <div className="grid grid-cols-2 gap-4">
                    {q.options.map((opt, idx) => {
                      const right = idx === q.correctIndex;
                      const chosen = picked === idx;
                      let cls =
                        "bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white hover:border-royal-500";
                      if (picked !== null) {
                        if (right) {
                          cls = "bg-emerald-100 dark:bg-emerald-950/60 border-emerald-600 text-emerald-800 dark:text-emerald-200";
                        } else if (chosen) {
                          cls = "bg-rose-100 dark:bg-rose-950/50 border-rose-500 text-rose-800 dark:text-rose-200";
                        }
                      }
                      return (
                        <button
                          key={`${opt}-${idx}`}
                          type="button"
                          disabled={picked !== null}
                          onClick={() => answerQuestion(idx)}
                          className={`h-20 rounded-2xl border-2 font-display text-xl sm:text-2xl font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${cls}`}
                        >
                          <span>{opt}</span>
                          {picked !== null && right && <CheckCircle2 className="w-6 h-6 text-emerald-600" />}
                        </button>
                      );
                    })}
                  </div>
                  {picked !== null && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={nextQuestion}
                        className="h-12 px-8 rounded-2xl bg-royal-700 hover:bg-royal-800 text-white font-display font-extrabold text-base cursor-pointer"
                      >
                        {qIdx + 1 >= quizItems.length ? "شوف النتيجة" : "السؤال التالي"}
                      </button>
                    </div>
                  )}
                </div>
              );
            })()
          )}
        </section>
      )}

      {/* Standalone Values & Faith Oasis Modal */}
      <ValuesOasisModal
        open={oasisState.open}
        initialFaith={oasisState.faith}
        stage="literacy"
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
