import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coins,
  Heart,
  PhoneCall,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { playGameSfx, playTone, speakHumanTeacher } from "../lib/audio";
import { getDialectProfile } from "../lib/locale";
import type { StudentProfile, TeacherVoiceId } from "../types";

export type OasisStage = "kg" | "primary" | "middle_sec" | "literacy";
type OasisFaith = "choose" | "islam" | "christian";
type IslamTab = "quran" | "worship" | "adhkar" | "stories";
type ChristianTab = "bible" | "prayers_creed" | "church" | "saints";

interface ValuesOasisCardProps {
  onOpen: (faith?: "islam" | "christian") => void;
  stage: OasisStage;
}

/**
 * Standalone, eye-catching entry card shown on the Home Screen of every stage
 * (KG, Primary, Middle, Secondary, and Literacy), completely separate from Ministry subjects.
 */
export function ValuesOasisCard({ onOpen, stage }: ValuesOasisCardProps) {
  const stageHint =
    stage === "kg"
      ? "قصص وأذكار وصلوات وأناشيد مبسطة تناسب الأطفال (+عملات ذهبية)"
      : stage === "literacy"
        ? "قراءة بالتشكيل والصوت، الوضوء والصلاة، آداب المسجد والكنيسة، وكلمات يومية"
        : "ركن الأنشطة الدينية المستقل عن منهج الوزارة — قراءة بالتشكيل، أذكار وصلوات المذاكرة، وقصص وسير (+عملات ذهبية)";

  return (
    <section
      role="button"
      tabIndex={0}
      aria-label="افتح واحة القيم والإيمان"
      onClick={() => onOpen()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      className="no-print w-full text-right rounded-3xl bg-linear-to-l from-emerald-800 via-teal-800 to-indigo-900 text-white p-5 sm:p-7 shadow-lg border-2 border-amber-300/60 hover:border-amber-300 hover:shadow-xl transition-all cursor-pointer flex flex-col lg:flex-row lg:items-center justify-between gap-5 active:scale-[0.99]"
    >
      <div className="space-y-2 max-w-2xl">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
          <Sparkles className="w-4 h-4" />
          <span>ركن الأنشطة الدينية · منفصل عن المواد الدراسية</span>
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-snug">
          🌟 واحة القيم والإيمان
        </h2>
        <p className="text-sm text-emerald-50/90 leading-relaxed">{stageHint}</p>
      </div>

      <div className="flex flex-wrap items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpen("islam");
          }}
          className="h-12 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-extrabold text-sm inline-flex items-center gap-2 shadow-md cursor-pointer transition-transform active:scale-95"
        >
          <span>🕌 الواحة الإسلامية</span>
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpen("christian");
          }}
          className="h-12 px-5 rounded-2xl bg-indigo-300 hover:bg-indigo-200 text-slate-950 font-display font-extrabold text-sm inline-flex items-center gap-2 shadow-md cursor-pointer transition-transform active:scale-95"
        >
          <span>⛪ الواحة المسيحية</span>
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpen();
          }}
          className="h-12 px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-sm inline-flex items-center gap-2 shadow-md cursor-pointer transition-transform active:scale-95"
        >
          <span>ادخل الواحة</span>
          <Coins className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}

interface ReadingItem {
  id: string;
  title: string;
  meta: string;
  emoji: string;
  words: string[];
  meaning: string;
  spoken: string;
}

interface ActivityItem {
  id: string;
  title: string;
  body: string;
  emoji: string;
  spoken: string;
}

const ISLAM_QURAN: ReadingItem[] = [
  {
    id: "iq_fatiha",
    title: "سورة الفاتحة",
    meta: "٧ آيات · تُقرأ في كل ركعة",
    emoji: "📖",
    words: ["بِسْمِ", "الْحَمْدُ", "رَبِّ", "الرَّحْمَٰنِ", "الرَّحِيمِ", "الصِّرَاطَ", "الْمُسْتَقِيمَ"],
    meaning: "تعلّمنا حمد الله وطلب الهداية للطريق الصحيح في كل صلاة.",
    spoken: "نتهجأ كلمات سورة الفاتحة ببطء: بِسْمِ. الْحَمْدُ. رَبِّ. الرَّحْمَٰنِ. الرَّحِيمِ. الصِّرَاطَ. الْمُسْتَقِيمَ.",
  },
  {
    id: "iq_ikhlas",
    title: "سورة الإخلاص",
    meta: "٤ آيات قصيرة",
    emoji: "🌟",
    words: ["قُلْ", "هُوَ", "اللَّهُ", "أَحَدٌ", "الصَّمَدُ"],
    meaning: "تشرح معنى توحيد الله الواحد الأحد الذي نلجأ إليه دائماً.",
    spoken: "كلمات سورة الإخلاص ببطء: قُلْ. هُوَ. اللَّهُ. أَحَدٌ. الصَّمَدُ.",
  },
  {
    id: "iq_kawthar",
    title: "سورة الكوثر",
    meta: "٣ آيات · أقصر سورة",
    emoji: "💧",
    words: ["الْكَوْثَرَ", "فَصَلِّ", "لِرَبِّكَ", "وَانْحَرْ"],
    meaning: "تذكّرنا بشكر الله على نعمه الكثيرة والمحافظة على الصلاة.",
    spoken: "كلمات سورة الكوثر ببطء: الْكَوْثَرَ. فَصَلِّ. لِرَبِّكَ. وَانْحَرْ.",
  },
  {
    id: "iq_muaw",
    title: "المعوذتان (الفلق والناس)",
    meta: "للتحصين والطمأنينة اليومية",
    emoji: "🕊️",
    words: ["أَعُوذُ", "بِرَبِّ", "الْفَلَقِ", "النَّاسِ", "مَلِكِ", "إِلَٰهِ"],
    meaning: "نطلب بهما حفظ الله وأمانه في الصباح والمساء وعند النوم.",
    spoken: "كلمات المعوذتين ببطء: أَعُوذُ. بِرَبِّ. الْفَلَقِ. النَّاسِ. مَلِكِ. إِلَٰهِ.",
  },
];

const ISLAM_WORSHIP: ActivityItem[] = [
  { id: "iw_1", title: "١. النية والتسمية وغسل الكفين", body: "ننوي الوضوء، نقول بسم الله، ونغسل الكفين ثلاث مرات.", emoji: "🧼", spoken: "الخطوة الأولى: النية والتسمية وغسل الكفين ثلاث مرات." },
  { id: "iw_2", title: "٢. المضمضة والاستنشاق والوجه", body: "نتمضمض ونستنشق ٣ مرات، ثم نغسل الوجه كاملاً ٣ مرات.", emoji: "💧", spoken: "الخطوة الثانية: المضمضة والاستنشاق وغسل الوجه ثلاث مرات." },
  { id: "iw_3", title: "٣. الذراعان ومسح الرأس والقدمان", body: "غسل اليدين للمرفقين ٣ مرات، مسح الرأس والأذنين مرة، ثم غسل القدمين للكعبين ٣ مرات.", emoji: "✨", spoken: "الخطوة الثالثة: غسل الذراعين إلى المرفقين، ثم مسح الرأس والأذنين، ثم غسل القدمين إلى الكعبين." },
  { id: "iw_4", title: "٤. خطوات الصلاة بالترتيب", body: "استقبال القبلة → تكبيرة الإحرام → الفاتحة وسورة قصيرة → الركوع → السجود → التشهد والسلام.", emoji: "🕋", spoken: "خطوات الصلاة: نقف للقبلة، نكبّر، نقرأ الفاتحة، نركع، نسجد، ثم التشهد والسلام." },
  { id: "iw_5", title: "٥. آداب دخول المسجد", body: "النظافة والوضوء، الدخول بالقدم اليمنى بهدوء، كتم الهاتف، واحترام المصلين ونظافة المكان.", emoji: "🕌", spoken: "من آداب المسجد: الهدوء، والنظافة، وإغلاق صوت الموبايل، واحترام المصلين." },
];

const ISLAM_ADHKAR: ActivityItem[] = [
  { id: "ia_study", title: "دعاء قبل المذاكرة", body: "اللهم إني أسألك فهم النبيين وحفظ المرسلين، اللهم افتح لي أبواب الفهم والتوفيق.", emoji: "📚", spoken: "دعاء قبل المذاكرة: اللهم افتح لي أبواب الفهم والتوفيق، وسهّل عليّ كل صعب." },
  { id: "ia_after", title: "دعاء بعد المذاكرة", body: "اللهم إني أستودعك ما قرأت وما حفظت وما تعلمت، فردّه إليّ عند حاجتي إليه.", emoji: "🌟", spoken: "دعاء بعد المذاكرة: اللهم إني أستودعك ما تعلمت فبارك لي فيه وذكّرني به وقت الامتحان." },
  { id: "ia_exam", title: "دعاء دخول الامتحان", body: "ربّ اشرح لي صدري ويسّر لي أمري واحلل عقدة من لساني يفقهوا قولي.", emoji: "✍️", spoken: "دعاء الامتحان: رب اشرح لي صدري ويسر لي أمري، ووفقني لإجابة صحيحة." },
  { id: "ia_morning", title: "أذكار الصباح والمساء", body: "سبحان الله (٣٣) · الحمد لله (٣٣) · الله أكبر (٣٤) · أستغفر الله العظيم.", emoji: "🌅", spoken: "من أذكار الصباح والمساء: سبحان الله، والحمد لله، والله أكبر، وأستغفر الله." },
];

const ISLAM_STORIES = (stage: OasisStage): ActivityItem[] => [
  {
    id: "is_1",
    title: "قصة الصادق الأمين",
    body:
      stage === "kg"
        ? "كان نبينا محمد ﷺ يحبه الناس لأنه يقول الصدق دائماً ويحفظ أماناتهم، لذلك علينا أن نكون صادقين مع ماما وبابا وصحابنا."
        : "لقّب أهل مكة النبي محمداً ﷺ بالصادق الأمين قبل البعثة لصدقه وأمانته حتى مع مخالفيه. الدرس العملي: الأمانة في الكلام والمذاكرة تبني احترام الناس لك.",
    emoji: "🤝",
    spoken: "قصة الصادق الأمين تعلمنا أن الصدق والأمانة هما أساس احترام الناس وثقتهم بنا.",
  },
  {
    id: "is_2",
    title: "قصة سيدنا يونس عليه السلام والصبر",
    body:
      stage === "kg"
        ? "عندما شعر سيدنا يونس بالخطأ دعا الله في بطن الحوت فسمع الله دعاءه ونجّاه. الله يسمع دعاءنا دائماً."
        : "تعلّمنا قصة سيدنا يونس عليه السلام قيمة الاعتراف بالخطأ، والصبر عند الشدة، والثقة في أن الدعاء يفتح أبواب الفرج والأمل.",
    emoji: "🐋",
    spoken: "قصة سيدنا يونس تعلمنا الصبر والأمل والدعاء عند أي صعوبة.",
  },
  {
    id: "is_3",
    title: "بر الوالدين والرحمة",
    body:
      stage === "kg"
        ? "طاعة ماما وبابا ومساعدتهما بابتسامة من أجمل الأخلاق التي يحبها الله."
        : "بر الوالدين واحترام المعلم والرحمة بالضعفاء والحيوان قيم إسلامية أصيلة ترفع قدر الإنسان في الدنيا والآخرة.",
    emoji: "💛",
    spoken: "بر الوالدين والرحمة بالناس والحيوان من أحب الأعمال إلى الله.",
  },
  {
    id: "is_4",
    title: "قيمة الإتقان وطلب العلم",
    body:
      stage === "literacy"
        ? "أول كلمة نزلت في القرآن هي «اقرأ»، فالتعلم في أي عمر عبادة وفخر عظيم."
        : "طلب العلم والاجتهاد وإتقان العمل سبب نهضة المجتمعات؛ فكل ساعة مذاكرة بتركيز هي خطوة لبناء مستقبلك.",
    emoji: "🎓",
    spoken: "طلب العلم والإتقان من أعظم القيم التي تشجعنا على التفوق والتعلم في كل عمر.",
  },
];

const CHRISTIAN_BIBLE: ReadingItem[] = [
  {
    id: "cb_psalm23",
    title: "مزمور ٢٣ (الراعي الصالح)",
    meta: "كلمات عن الاطمئنان والرعاية",
    emoji: "🐑",
    words: ["الرَّبُّ", "رَاعِيَّ", "الْمَرَاعِي", "مِيَاهٍ", "هَادِئَةٍ", "نَفْسِي", "الْخَيْرُ"],
    meaning: "يذكّرنا بأن الله يرعانا ويمنحنا السلام والطمأنينة في كل خطوة.",
    spoken: "نتهجأ كلمات مزمور الراعي ببطء: الرَّبُّ. رَاعِيَّ. الْمَرَاعِي. مِيَاهٍ. هَادِئَةٍ. الْخَيْرُ.",
  },
  {
    id: "cb_psalm121",
    title: "مزمور ١٢١ (المعونة والحفظ)",
    meta: "كلمات مشجعة للقوة والأمان",
    emoji: "⛰️",
    words: ["عَيْنَيَّ", "الْجِبَالِ", "مَعُونَتِي", "حَافِظُكَ", "السَّلَامُ"],
    meaning: "يؤكد أن عون الله وحمايته يرافقان الإنسان في خروجه ودخوله.",
    spoken: "كلمات مزمور المعونة ببطء: عَيْنَيَّ. الْجِبَالِ. مَعُونَتِي. حَافِظُكَ. السَّلَامُ.",
  },
  {
    id: "cb_love",
    title: "آيات قصيرة عن المحبة والرجاء",
    meta: "سهلة الحفظ والقراءة اليومية",
    emoji: "❤️",
    words: ["الْمَحَبَّةُ", "لَا تَسْقُطُ", "اللَّهُ", "مَحَبَّةٌ", "الرَّجَاءُ", "الْإِيمَانُ"],
    meaning: "تعلّمنا أن المحبة الصادقة واللطف والأمل هي أساس الحياة الجميلة.",
    spoken: "كلمات مضيئة عن المحبة ببطء: الْمَحَبَّةُ. لَا تَسْقُطُ. اللَّهُ مَحَبَّةٌ. الرَّجَاءُ. الْإِيمَانُ.",
  },
];

const CHRISTIAN_CREED_PRAYERS: ReadingItem[] = [
  {
    id: "cp_lords",
    title: "الصلاة الربانية",
    meta: "مفاتيح القراءة والشرح المبسط",
    emoji: "🙏",
    words: ["أَبَانَا", "السَّمَاوَاتِ", "اسْمُكَ", "مَلَكُوتُكَ", "مَشِيئَتُكَ", "خُبْزَنَا", "الْمَغْفِرَةُ"],
    meaning: "تبدأ بتقديس اسم الله وشكره، وتنتهي بطلب المغفرة والخير والسلام للجميع.",
    spoken: "نتعلم كلمات الصلاة الربانية ببطء: أَبَانَا. السَّمَاوَاتِ. اسْمُكَ. مَلَكُوتُكَ. مَشِيئَتُكَ. خُبْزَنَا.",
  },
  {
    id: "cp_creed",
    title: "قانون الإيمان (ملخص القيم الأساسية)",
    meta: "تأكيد الإيمان بالله الواحد والسلام",
    emoji: "📜",
    words: ["نُؤْمِنُ", "بِإِلَهٍ", "وَاحِدٍ", "خَالِقٍ", "السَّمَاءِ", "الْأَرْضِ", "النُّورِ"],
    meaning: "يعبّر عن الإيمان بالله الواحد خالق الكون ومصدر النور والحكمة.",
    spoken: "كلمات قانون الإيمان ببطء: نُؤْمِنُ. بِإِلَهٍ. وَاحِدٍ. خَالِقٍ. السَّمَاءِ. الْأَرْضِ. النُّورِ.",
  },
];

const CHRISTIAN_CHURCH: ActivityItem[] = [
  { id: "cc_1", title: "آداب الدخول للكنيسة والقداس", body: "الدخول بهدوء وخشوع، كتم صوت الهاتف، والمشاركة المنتظمة في الصلوات والترانيم.", emoji: "⛪", spoken: "من آداب الكنيسة والقداس: الدخول بهدوء وخشوع وإغلاق صوت الموبايل." },
  { id: "cc_2", title: "أساسيات المحبة والتسامح", body: "المسامحة الصادقة، الصدق والأمانة، ومساعدة المحتاجين ونشر السلام بين الناس.", emoji: "🕊️", spoken: "المحبة والتسامح والصدق هي أجمل ما نعيشه مع أسرتنا وأصحابنا." },
  { id: "cc_3", title: "صلاة قبل المذاكرة", body: "يا رب أعطني ذهناً هادئاً وفهماً واضحاً وصبراً، وبارك تعبي واجتهادي اليوم.", emoji: "📚", spoken: "صلاة قبل المذاكرة: يا رب أعطني فهماً واضحاً وصبراً وبارك اجتهادي." },
  { id: "cc_4", title: "صلاة قبل الامتحان والشكر بعده", body: "يا رب رافقني بالسلام والتركيز أثناء الامتحان، وشكراً لك على كل نجاح وتوفيق.", emoji: "✍️", spoken: "صلاة الامتحان: يا رب رافقني بالسلام والتركيز، ولك الشكر دائماً." },
];

const CHRISTIAN_SAINTS = (stage: OasisStage): ActivityItem[] => [
  {
    id: "cs_1",
    title: "القديس مارمرقس والاجتهاد",
    body:
      stage === "kg"
        ? "كان يحب الخير ونقل تعاليم المحبة والسلام للناس بشجاعة ولطف."
        : "مؤسس الكنيسة القبطية في الإسكندرية، وقد عُرف بالجدية والخدمة والمحبة والثبات في الإيمان.",
    emoji: "🦁",
    spoken: "نتعلم من سيرة القديس مارمرقس الشجاعة والاجتهاد في عمل الخير.",
  },
  {
    id: "cs_2",
    title: "القديس الأنبا أنطونيوس والتواضع",
    body:
      stage === "kg"
        ? "كان يحب الصلاة والهدوء ويعامل الجميع بطيبة وابتسامة."
        : "قدّم مثالاً عظيماً في البساطة والتواضع والزهد ومحبة الجميع والصبر في طريق الخير.",
    emoji: "🌿",
    spoken: "نتعلم من سيرة الأنبا أنطونيوس التواضع والهدوء ومحبة الناس.",
  },
  {
    id: "cs_3",
    title: "المحبة للجميع ومساعدة القريب",
    body:
      stage === "literacy"
        ? "الكلمة الطيبة والابتسامة ومد يد العون لكل محتاج من أجمل الصلوات العملية."
        : "قيمة مساعدة القريب والتسامح تبني مجتمعاً متماسكاً تسوده الرحمة والاحترام المتبادل.",
    emoji: "🤝",
    spoken: "المساعدة والمحبة والتسامح هي أعظم قيم نطبقها في حياتنا اليومية.",
  },
];

const OASIS_CLAIMED_KEY = "munqez_oasis_claimed_v1";

interface ValuesOasisModalProps {
  open: boolean;
  initialFaith?: "islam" | "christian";
  stage: OasisStage;
  student: StudentProfile;
  teacherVoice: TeacherVoiceId;
  onReward: (xp: number, coins: number) => void;
  onOpenCall: (context: string) => void;
  onClose: () => void;
}

export default function ValuesOasisModal({
  open,
  initialFaith,
  stage,
  student,
  teacherVoice,
  onReward,
  onOpenCall,
  onClose,
}: ValuesOasisModalProps) {
  const dialect = getDialectProfile(student.country);
  const [faith, setFaith] = useState<OasisFaith>(initialFaith || "choose");
  const [islamTab, setIslamTab] = useState<IslamTab>("quran");
  const [christianTab, setChristianTab] = useState<ChristianTab>("bible");
  const [coinToast, setCoinToast] = useState<string | null>(null);
  const [claimed, setClaimed] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(OASIS_CLAIMED_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    setFaith(initialFaith || "choose");
    setIslamTab("quran");
    setChristianTab("bible");
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFaith("choose");
        onCloseRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, initialFaith]);

  if (!open || typeof document === "undefined") return null;

  const rewardActivity = (itemId: string, label: string, spoken: string) => {
    playTone("tap");
    void speakHumanTeacher(spoken, {
      voice: teacherVoice,
      tone: "calm",
      countryId: student.country,
      lang: dialect.speechLang,
    });
    if (!claimed.includes(itemId)) {
      const next = [...claimed, itemId];
      setClaimed(next);
      try {
        window.localStorage.setItem(OASIS_CLAIMED_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      playGameSfx("coin");
      onReward(10, 5);
      setCoinToast(`أحسنت! قرأت «${label}» وكسبت +5 عملات ذهبية 🪙`);
      window.setTimeout(() => setCoinToast(null), 2600);
    }
  };

  const handleClose = () => {
    setFaith("choose");
    onClose();
  };

  return createPortal(
    <div
      dir="rtl"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className="fixed inset-0 z-[999] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="واحة القيم والإيمان"
    >
      <div className="w-full max-w-4xl max-h-[92dvh] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border-2 border-amber-300/70 flex flex-col overflow-hidden animate-pop-in">
        {/* Modal Header */}
        <header
          className={`px-5 py-4 text-white flex flex-wrap items-center justify-between gap-3 shrink-0 bg-linear-to-l ${
            faith === "islam"
              ? "from-emerald-800 via-teal-700 to-emerald-600"
              : faith === "christian"
                ? "from-indigo-900 via-royal-800 to-blue-700"
                : "from-emerald-800 via-teal-800 to-indigo-900"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            {faith !== "choose" && (
              <button
                type="button"
                onClick={() => setFaith("choose")}
                className="h-9 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>رجوع</span>
              </button>
            )}
            <div>
              <p className="text-[11px] font-bold text-amber-300">ركن الأنشطة الدينية التفاعلي (+5 عملات لكل نشاط)</p>
              <h2 className="font-display text-lg sm:text-2xl font-extrabold truncate">
                {faith === "islam"
                  ? "🕌 الواحة الإسلامية"
                  : faith === "christian"
                    ? "⛪ الواحة المسيحية"
                    : "🌟 واحة القيم والإيمان"}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/50 text-amber-200 text-xs font-mono font-bold tabular-nums inline-flex items-center gap-1">
              <Coins className="w-3.5 h-3.5" />
              <span>{student.coins}</span>
            </span>
            <button
              type="button"
              onClick={handleClose}
              aria-label="إغلاق الواحة"
              className="h-9 w-9 rounded-xl bg-white/15 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-5 bg-slate-50/70 dark:bg-slate-950/60">
          {coinToast && (
            <div className="px-4 py-3 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border-2 border-amber-400 text-amber-900 dark:text-amber-200 text-sm font-display font-extrabold text-center animate-pop-in">
              {coinToast}
            </div>
          )}

          {/* Faith Picker Screen */}
          {faith === "choose" && (
            <div className="space-y-6 py-4">
              <div className="text-center space-y-2 max-w-xl mx-auto">
                <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                  اختر واحتك التفاعلية
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  هذا الركن مستقل تماماً عن منهج الامتحان الدراسي — تعلّم واقرأ واستمع واكسب عملات ذهبية مع كل نشاط!
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-5">
                <button
                  type="button"
                  onClick={() => setFaith("islam")}
                  className="p-7 rounded-3xl bg-linear-to-bl from-emerald-700 via-emerald-800 to-teal-900 text-white text-right space-y-3 shadow-xl hover:-translate-y-1 transition-all cursor-pointer"
                >
                  <div className="text-5xl">🕌</div>
                  <h4 className="font-display text-2xl font-extrabold">الواحة الإسلامية</h4>
                  <p className="text-sm text-emerald-100 leading-relaxed">
                    قراءة القرآن بالتشكيل والصوت · تعليم الوضوء والصلاة وآداب المسجد · أذكار الصباح والمساء وأدعية المذاكرة · قصص الأنبياء والأخلاق.
                  </p>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 pt-1">
                    <span>ادخل واكسب عملات ذهبية</span>
                    <Coins className="w-4 h-4" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setFaith("christian")}
                  className="p-7 rounded-3xl bg-linear-to-bl from-indigo-700 via-royal-800 to-blue-900 text-white text-right space-y-3 shadow-xl hover:-translate-y-1 transition-all cursor-pointer"
                >
                  <div className="text-5xl">⛪</div>
                  <h4 className="font-display text-2xl font-extrabold">الواحة المسيحية</h4>
                  <p className="text-sm text-indigo-100 leading-relaxed">
                    قراءة الكتاب المقدس والمزامير بالتشكيل والصوت · الصلاة الربانية وقانون الإيمان · آداب الكنيسة والقداس · صلوات المذاكرة وسير القديسين.
                  </p>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 pt-1">
                    <span>ادخل واكسب عملات ذهبية</span>
                    <Coins className="w-4 h-4" />
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* ISLAMIC OASIS */}
          {faith === "islam" && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: "quran", label: "📖 القرآن بالتشكيل" },
                    { id: "worship", label: "🕌 الوضوء والصلاة والمسجد" },
                    { id: "adhkar", label: "🤲 الأذكار وأدعية المذاكرة" },
                    { id: "stories", label: "✨ قصص الأنبياء والأخلاق" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setIslamTab(t.id)}
                    className={`h-11 px-4 rounded-xl font-display font-extrabold text-xs sm:text-sm cursor-pointer transition-all ${
                      islamTab === t.id
                        ? "bg-emerald-700 text-white shadow-md"
                        : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {islamTab === "quran" && (
                <div className="grid md:grid-cols-2 gap-4">
                  {ISLAM_QURAN.map((item) => {
                    const isDone = claimed.includes(item.id);
                    return (
                      <div key={item.id} className="bg-white dark:bg-slate-900 border-2 border-emerald-200 dark:border-emerald-800/70 rounded-3xl p-5 space-y-3 shadow-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="font-display text-xl font-extrabold text-emerald-800 dark:text-emerald-300">
                              {item.emoji} {item.title}
                            </h4>
                            <p className="text-xs text-slate-500">{item.meta}</p>
                          </div>
                          {isDone && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {item.words.map((w) => (
                            <button
                              key={w}
                              type="button"
                              onClick={() => rewardActivity(`${item.id}_${w}`, w, `${w}. رددها ببطء: ${w}`)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 font-display text-lg font-extrabold cursor-pointer active:scale-95"
                            >
                              {w}
                            </button>
                          ))}
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.meaning}</p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => rewardActivity(item.id, item.title, item.spoken)}
                            className="h-10 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-display font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4" />
                            <span>اسمع التهجئة (+5 عملات)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenCall(`تسميع ${item.title} بالتشكيل`)}
                            className="h-10 px-3.5 rounded-xl bg-amber-100 text-amber-900 text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <PhoneCall className="w-3.5 h-3.5" />
                            <span>سمّع مع المستر</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {(islamTab === "worship" || islamTab === "adhkar" || islamTab === "stories") && (
                <div className="grid sm:grid-cols-2 gap-4">
                  {(islamTab === "worship"
                    ? ISLAM_WORSHIP
                    : islamTab === "adhkar"
                      ? ISLAM_ADHKAR
                      : ISLAM_STORIES(stage)
                  ).map((item) => {
                    const isDone = claimed.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => rewardActivity(item.id, item.title, item.spoken)}
                        className="p-5 rounded-3xl bg-white dark:bg-slate-900 border-2 border-emerald-200 dark:border-emerald-800/70 hover:border-emerald-500 text-right space-y-2 shadow-xs cursor-pointer transition-all"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-3xl">{item.emoji}</span>
                          {isDone ? (
                            <span className="text-xs font-bold text-emerald-600 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-4 h-4" /> مكتمل
                            </span>
                          ) : (
                            <span className="text-xs font-bold text-amber-600">+5 عملات 🪙</span>
                          )}
                        </div>
                        <div className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                          {item.title}
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.body}</p>
                        <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1 pt-1">
                          <Volume2 className="w-4 h-4" />
                          <span>اضغط للاستماع وكسب العملات</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* CHRISTIAN OASIS */}
          {faith === "christian" && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: "bible", label: "📖 الكتاب المقدس والمزامير" },
                    { id: "prayers_creed", label: "🙏 الصلاة الربانية وقانون الإيمان" },
                    { id: "church", label: "⛪ الكنيسة وصلوات المذاكرة" },
                    { id: "saints", label: "❤️ سير القديسين والتسامح" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setChristianTab(t.id)}
                    className={`h-11 px-4 rounded-xl font-display font-extrabold text-xs sm:text-sm cursor-pointer transition-all ${
                      christianTab === t.id
                        ? "bg-indigo-700 text-white shadow-md"
                        : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {(christianTab === "bible" || christianTab === "prayers_creed") && (
                <div className="grid md:grid-cols-2 gap-4">
                  {(christianTab === "bible" ? CHRISTIAN_BIBLE : CHRISTIAN_CREED_PRAYERS).map((item) => {
                    const isDone = claimed.includes(item.id);
                    return (
                      <div key={item.id} className="bg-white dark:bg-slate-900 border-2 border-indigo-200 dark:border-indigo-800/70 rounded-3xl p-5 space-y-3 shadow-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="font-display text-xl font-extrabold text-indigo-800 dark:text-indigo-300">
                              {item.emoji} {item.title}
                            </h4>
                            <p className="text-xs text-slate-500">{item.meta}</p>
                          </div>
                          {isDone && <CheckCircle2 className="w-5 h-5 text-indigo-600 shrink-0" />}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {item.words.map((w) => (
                            <button
                              key={w}
                              type="button"
                              onClick={() => rewardActivity(`${item.id}_${w}`, w, `${w}. رددها ببطء: ${w}`)}
                              className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200 font-display text-lg font-extrabold cursor-pointer active:scale-95"
                            >
                              {w}
                            </button>
                          ))}
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.meaning}</p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => rewardActivity(item.id, item.title, item.spoken)}
                            className="h-10 px-4 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-display font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4" />
                            <span>اسمع التهجئة (+5 عملات)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenCall(`تسميع وقراءة ${item.title} بالتشكيل`)}
                            className="h-10 px-3.5 rounded-xl bg-amber-100 text-amber-900 text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <PhoneCall className="w-3.5 h-3.5" />
                            <span>سمّع مع المستر</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {(christianTab === "church" || christianTab === "saints") && (
                <div className="grid sm:grid-cols-2 gap-4">
                  {(christianTab === "church" ? CHRISTIAN_CHURCH : CHRISTIAN_SAINTS(stage)).map((item) => {
                    const isDone = claimed.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => rewardActivity(item.id, item.title, item.spoken)}
                        className="p-5 rounded-3xl bg-white dark:bg-slate-900 border-2 border-indigo-200 dark:border-indigo-800/70 hover:border-indigo-500 text-right space-y-2 shadow-xs cursor-pointer transition-all"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-3xl">{item.emoji}</span>
                          {isDone ? (
                            <span className="text-xs font-bold text-indigo-600 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-4 h-4" /> مكتمل
                            </span>
                          ) : (
                            <span className="text-xs font-bold text-amber-600">+5 عملات 🪙</span>
                          )}
                        </div>
                        <div className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                          {item.title}
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.body}</p>
                        <div className="text-xs font-bold text-indigo-700 dark:text-indigo-400 inline-flex items-center gap-1 pt-1">
                          <BookOpen className="w-4 h-4" />
                          <span>اضغط للاستماع وكسب العملات</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Subtle encouraging footer */}
          <div className="flex items-center justify-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 pt-2">
            <Heart className="w-3.5 h-3.5 text-rose-500" />
            <span>القيم والأخلاق والمحبة أساس كل تفوق حقيقي</span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
