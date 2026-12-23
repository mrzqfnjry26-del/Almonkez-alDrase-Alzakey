import { useState } from "react";
import { BookOpen, Heart, Palette, PhoneCall, Sparkles, Volume2 } from "lucide-react";
import { playTone, speakHumanTeacher } from "../lib/audio";
import { getDialectProfile } from "../lib/locale";
import type { StudentProfile, TeacherVoiceId } from "../types";

interface ReligionSectionProps {
  student: StudentProfile;
  teacherVoice: TeacherVoiceId;
  onPracticeWrite: (word: string) => void;
  onOpenCall: (context: string) => void;
  onSpoken: (label: string) => void;
}

type SubTab = "reading" | "etiquette" | "words";

interface ReadingCard {
  id: string;
  title: string;
  meta: string;
  emoji: string;
  spellingWords: string[];
  simpleSummary: string;
  slowSpoken: string;
  traceWord: string;
}

interface StepCard {
  step: number;
  title: string;
  detail: string;
  emoji: string;
  spoken: string;
}

interface WordCard {
  text: string;
  meaning: string;
  emoji: string;
  spoken: string;
}

const ISLAM_READING_CARDS: ReadingCard[] = [
  {
    id: "fatiha",
    title: "سورة الفاتحة",
    meta: "٧ آيات · أم الكتاب وتُقرأ في كل ركعة",
    emoji: "📖",
    spellingWords: ["بِسْمِ", "الْحَمْدُ", "رَبِّ", "الرَّحْمَٰنِ", "الرَّحِيمِ", "الصِّرَاطَ", "الْمُسْتَقِيمَ"],
    simpleSummary: "تعلّمنا حمد الله وشكره وطلب الهداية للطريق المستقيم في كل صلاة.",
    slowSpoken: "لنتهجأ كلمات سورة الفاتحة ببطء: بِسْمِ. الْحَمْدُ. رَبِّ. الرَّحْمَٰنِ. الرَّحِيمِ. الصِّرَاطَ. الْمُسْتَقِيمَ. ردد كل كلمة ورايا بهدوء.",
    traceWord: "الحمد",
  },
  {
    id: "ikhlas",
    title: "سورة الإخلاص",
    meta: "٤ آيات قصيرة · سهلة الحفظ والقراءة",
    emoji: "🌟",
    spellingWords: ["قُلْ", "هُوَ", "اللَّهُ", "أَحَدٌ", "الصَّمَدُ", "كُفُوًا"],
    simpleSummary: "تشرح معنى توحيد الله الواحد الأحد الذي نلجأ إليه في كل أمورنا.",
    slowSpoken: "نتعلم قراءة كلمات سورة الإخلاص ببطء: قُلْ. هُوَ. اللَّهُ. أَحَدٌ. الصَّمَدُ. كُفُوًا.",
    traceWord: "أحد",
  },
  {
    id: "kawthar",
    title: "سورة الكوثر",
    meta: "٣ آيات · أقصر سورة في القرآن الكريم",
    emoji: "💧",
    spellingWords: ["الْكَوْثَرَ", "فَصَلِّ", "لِرَبِّكَ", "وَانْحَرْ"],
    simpleSummary: "تذكّرنا بنعم الله الكثيرة وبأهمية الصلاة والشكر لله تعالى.",
    slowSpoken: "كلمات سورة الكوثر بالتهجئة البطيئة: الْكَوْثَرَ. فَصَلِّ. لِرَبِّكَ. وَانْحَرْ.",
    traceWord: "فصل",
  },
  {
    id: "falaq",
    title: "سورة الفلق",
    meta: "٥ آيات · من المعوذات للتحصين والأمان",
    emoji: "🌅",
    spellingWords: ["أَعُوذُ", "بِرَبِّ", "الْفَلَقِ", "غَاسِقٍ", "حَاسِدٍ"],
    simpleSummary: "نطلب فيها الحفظ والحماية من الله في الصباح والمساء وعند النوم.",
    slowSpoken: "كلمات سورة الفلق ببطء: أَعُوذُ. بِرَبِّ. الْفَلَقِ. غَاسِقٍ. حَاسِدٍ.",
    traceWord: "الفلق",
  },
  {
    id: "nas",
    title: "سورة الناس",
    meta: "٦ آيات · للتحصين والاطمئنان اليومي",
    emoji: "🕊️",
    spellingWords: ["بِرَبِّ", "النَّاسِ", "مَلِكِ", "إِلَٰهِ", "الْوَسْوَاسِ", "الصُّدُورِ"],
    simpleSummary: "نستعيذ فيها بالله من كل خوف أو قلق ونشعر بالطمأنينة والسكينة.",
    slowSpoken: "كلمات سورة الناس ببطء: بِرَبِّ. النَّاسِ. مَلِكِ. إِلَٰهِ. الصُّدُورِ.",
    traceWord: "الناس",
  },
];

const WUDU_STEPS: StepCard[] = [
  { step: 1, title: "النية والتسمية", detail: "ننوي الوضوء في القلب ونقول: بسم الله.", emoji: "🤲", spoken: "الخطوة الأولى: النية والتسمية، نقول بسم الله." },
  { step: 2, title: "غسل الكفين (٣ مرات)", detail: "نغسل اليدين جيداً إلى الرسغين.", emoji: "🧼", spoken: "الخطوة الثانية: نغسل الكفين ثلاث مرات." },
  { step: 3, title: "المضمضة والاستنشاق (٣ مرات)", detail: "ننظف الفم والأنف بماء نظيف برفق.", emoji: "💧", spoken: "الخطوة الثالثة: المضمضة والاستنشاق ثلاث مرات." },
  { step: 4, title: "غسل الوجه (٣ مرات)", detail: "من منبت الشعر إلى الذقن، ومن الأذن إلى الأذن.", emoji: "😊", spoken: "الخطوة الرابعة: غسل الوجه كاملاً ثلاث مرات." },
  { step: 5, title: "غسل اليدين إلى المرفقين (٣ مرات)", detail: "نبدأ بالذراع اليمنى ثم اليسرى.", emoji: "💪", spoken: "الخطوة الخامسة: نغسل الذراعين إلى المرفقين، اليمين الأول وبعدها الشمال." },
  { step: 6, title: "مسح الرأس والأذنين (مرة واحدة)", detail: "نمسح الرأس بالماء بلطف ثم الأذنين.", emoji: "✨", spoken: "الخطوة السادسة: مسح الرأس والأذنين مرة واحدة." },
  { step: 7, title: "غسل القدمين إلى الكعبين (٣ مرات)", detail: "القدم اليمنى ثم اليسرى وبين الأصابع.", emoji: "👣", spoken: "الخطوة السابعة: غسل القدمين إلى الكعبين ثلاث مرات، اليمين ثم الشمال." },
];

const PRAYER_STEPS: StepCard[] = [
  { step: 1, title: "استقبال القبلة وتكبيرة الإحرام", detail: "نقف باطمئنان ونقول: الله أكبر.", emoji: "🕋", spoken: "أولاً: نقف باتجاه القبلة ونقول الله أكبر." },
  { step: 2, title: "قراءة الفاتحة وسورة قصيرة", detail: "نقرأ بهدوء وخشوع.", emoji: "📖", spoken: "ثانياً: نقرأ سورة الفاتحة وسورة قصيرة." },
  { step: 3, title: "الركوع", detail: "ننحني باعتدال ونقول: سبحان ربي العظيم (٣ مرات).", emoji: "🙇", spoken: "ثالثاً: نركع ونقول سبحان ربي العظيم ثلاث مرات." },
  { step: 4, title: "الاعتدال والسجود", detail: "نرفع رأسنا ثم نسجد ونقول: سبحان ربي الأعلى (٣ مرات).", emoji: "🤲", spoken: "رابعاً: نعتدل ثم نسجد ونقول سبحان ربي الأعلى ثلاث مرات." },
  { step: 5, title: "التشهد والسلام", detail: "نجلس للتشهد ثم نسلّم يميناً ويساراً.", emoji: "🕊️", spoken: "خامساً: نقرأ التشهد ونختم بالسلام يميناً ويساراً." },
];

const MOSQUE_ETIQUETTE = [
  { text: "الوضوء والنظافة قبل دخول المسجد", emoji: "💧" },
  { text: "الدخول بالقدم اليمنى بهدوء وسلام", emoji: "🚪" },
  { text: "إغلاق أو كتم صوت الموبايل احتراماً للصلاة", emoji: "📵" },
  { text: "الحفاظ على هدوء المكان وعدم رفع الصوت", emoji: "🤫" },
  { text: "وضع الحذاء في مكانه المنظم والحفاظ على نظافة المسجد", emoji: "✨" },
];

const ISLAM_DHIKR: WordCard[] = [
  { text: "سُبْحَانَ اللَّهِ", meaning: "تنزيه الله وتعظيمه", emoji: "🌟", spoken: "سُبْحَانَ اللَّهِ." },
  { text: "الْحَمْدُ لِلَّهِ", meaning: "شكر الله على كل نعمة", emoji: "🙏", spoken: "الْحَمْدُ لِلَّهِ." },
  { text: "اللَّهُ أَكْبَرُ", meaning: "الله أعظم من كل شيء", emoji: "✨", spoken: "اللَّهُ أَكْبَرُ." },
  { text: "أَسْتَغْفِرُ اللَّهَ", meaning: "طلب المغفرة والراحة للقلب", emoji: "💚", spoken: "أَسْتَغْفِرُ اللَّهَ." },
];

const ISLAM_WORDS: WordCard[] = [
  { text: "بِسْمِ اللَّهِ", meaning: "نقولها في بداية كل عمل", emoji: "🤲", spoken: "بِسْمِ اللَّهِ." },
  { text: "الصَّلَاةُ", meaning: "الركن الثاني وعماد الدين", emoji: "🕌", spoken: "الصَّلَاةُ." },
  { text: "الْوُضُوءُ", meaning: "الطهارة قبل الصلاة", emoji: "💧", spoken: "الْوُضُوءُ." },
  { text: "الْمَسْجِدُ", meaning: "بيت الله للعبادة والسكينة", emoji: "🕌", spoken: "الْمَسْجِدُ." },
  { text: "الزَّكَاةُ", meaning: "مساعدة المحتاجين وحق الفقراء", emoji: "🤝", spoken: "الزَّكَاةُ." },
  { text: "الصَّدَقَةُ", meaning: "الخير والعطاء والتبسم للناس", emoji: "💛", spoken: "الصَّدَقَةُ." },
  { text: "الرَّحْمَةُ", meaning: "اللطف مع الأسرة والناس والحيوان", emoji: "🕊️", spoken: "الرَّحْمَةُ." },
  { text: "مَا شَاءَ اللَّهُ", meaning: "نقولها عند رؤية شيء جميل", emoji: "🌸", spoken: "مَا شَاءَ اللَّهُ." },
  { text: "جَزَاكَ اللَّهُ خَيْرًا", meaning: "أجمل كلمة شكر ودعاء بالخير", emoji: "😊", spoken: "جَزَاكَ اللَّهُ خَيْرًا." },
  { text: "إِنْ شَاءَ اللَّهُ", meaning: "عند التخطيط لعمل في المستقبل", emoji: "✨", spoken: "إِنْ شَاءَ اللَّهُ." },
];

const CHRISTIAN_READING_CARDS: ReadingCard[] = [
  {
    id: "lords-prayer",
    title: "الصلاة الربانية",
    meta: "أشهر صلاة يومية بسيطة للحفظ والقراءة",
    emoji: "🙏",
    spellingWords: ["أَبَانَا", "السَّمَاوَاتِ", "اسْمُكَ", "مَلَكُوتُكَ", "مَشِيئَتُكَ", "خُبْزَنَا", "الْمَغْفِرَةُ"],
    simpleSummary: "تعلّمنا شكر الله وتقديس اسمه وطلب الخير والغفران والسلام للجميع.",
    slowSpoken: "نتهجأ كلمات الصلاة الربانية ببطء: أَبَانَا. السَّمَاوَاتِ. اسْمُكَ. مَلَكُوتُكَ. مَشِيئَتُكَ. خُبْزَنَا.",
    traceWord: "أبانا",
  },
  {
    id: "creed",
    title: "قانون الإيمان (مفاتيح القراءة)",
    meta: "ملخص أساسيات الإيمان المسيحي بكلمات واضحة",
    emoji: "📜",
    spellingWords: ["نُؤْمِنُ", "بِإِلَهٍ", "وَاحِدٍ", "خَالِقٍ", "السَّمَاءِ", "الْأَرْضِ", "النُّورِ"],
    simpleSummary: "يعبّر عن الإيمان بالله الواحد خالق السماء والأرض ومصدر السلام والنور.",
    slowSpoken: "نتدرب على كلمات قانون الإيمان ببطء: نُؤْمِنُ. بِإِلَهٍ. وَاحِدٍ. خَالِقٍ. السَّمَاءِ. الْأَرْضِ. النُّورِ.",
    traceWord: "نؤمن",
  },
  {
    id: "psalm-23",
    title: "مزمور ٢٣ (الراعي الصالح)",
    meta: "كلمات عن الاطمئنان والرعاية الإلهية",
    emoji: "🐑",
    spellingWords: ["الرَّبُّ", "رَاعِيَّ", "الْمَرَاعِي", "مِيَاهٍ", "هَادِئَةٍ", "نَفْسِي", "الْخَيْرُ"],
    simpleSummary: "مزمور مريح يذكّرنا أن الله يعتني بنا ويقودنا نحو الراحة والسلام.",
    slowSpoken: "نتعلم قراءة كلمات مزمور الراعي ببطء: الرَّبُّ. رَاعِيَّ. الْمَرَاعِي. مِيَاهٍ. هَادِئَةٍ. الْخَيْرُ.",
    traceWord: "الخير",
  },
  {
    id: "psalm-121",
    title: "مزمور ١٢١ (المعونة والحفظ)",
    meta: "كلمات مشجعة للقوة والأمان كل يوم",
    emoji: "⛰️",
    spellingWords: ["عَيْنَيَّ", "الْجِبَالِ", "مَعُونَتِي", "حَافِظُكَ", "الْخُرُوجِ", "الدُّخُولِ"],
    simpleSummary: "يذكّرنا بأن عون الله وحمايته يرافقان الإنسان في كل خطوة من يومه.",
    slowSpoken: "كلمات مزمور المعونة بالتهجئة البطيئة: عَيْنَيَّ. الْجِبَالِ. مَعُونَتِي. حَافِظُكَ. السَّلَامُ.",
    traceWord: "معونة",
  },
  {
    id: "short-verses",
    title: "آيات قصيرة عن المحبة والسلام",
    meta: "جمل سهلة لتثبيت القراءة والمعاني الجميلة",
    emoji: "❤️",
    spellingWords: ["الْمَحَبَّةُ", "لَا تَسْقُطُ", "اللَّهُ", "مَحَبَّةٌ", "السَّلَامُ", "الرَّجَاءُ"],
    simpleSummary: "رسائل قصيرة تشجع على المحبة الصادقة واللطف والأمل وعدم اليأس.",
    slowSpoken: "كلمات مضيئة نقرأها ببطء: الْمَحَبَّةُ. لَا تَسْقُطُ. اللَّهُ مَحَبَّةٌ. السَّلَامُ. الرَّجَاءُ.",
    traceWord: "المحبة",
  },
];

const CHRISTIAN_BASICS: StepCard[] = [
  { step: 1, title: "محبة الله ومحبة القريب", detail: "أساس الحياة المسيحية هي المحبة الصادقة للجميع دون تفرقة.", emoji: "❤️", spoken: "أولاً: محبة الله ومحبة الناس جميعاً بقلب صادق." },
  { step: 2, title: "التسامح والغفران", detail: "نسامح من أخطأ في حقنا لنعيش بسلام داخلي.", emoji: "🤝", spoken: "ثانياً: التسامح والغفران ونشر السلام بين الناس." },
  { step: 3, title: "الصدق والأمانة", detail: "الكلمة الطيبة والعمل الأمين يبنيان الثقة في الأسرة والمجتمع.", emoji: "🌟", spoken: "ثالثاً: الصدق والأمانة في القول والعمل." },
  { step: 4, title: "الصلاة والشكر اليومي", detail: "نشكر الله على كل نعمة في الصباح والمساء وعند كل طعام.", emoji: "🙏", spoken: "رابعاً: الصلاة والشكر الدائم لله في كل وقت." },
];

const CHURCH_ETIQUETTE = [
  { text: "الدخول إلى الكنيسة بهدوء وخشوع واحترام", emoji: "⛪" },
  { text: "إغلاق أو كتم صوت الهاتف أثناء القداس والصلاة", emoji: "📵" },
  { text: "المشاركة الهادئة في الصلوات والترانيم بانتظام", emoji: "🎶" },
  { text: "الالتزام بالنظام والنظافة ومساعدة كبار السن", emoji: "✨" },
  { text: "تحية الآخرين بلطف وابتسامة وسلام", emoji: "🕊️" },
];

const CHRISTIAN_DAILY_PRAYERS: WordCard[] = [
  { text: "صَلَاةُ الصَّبَاحِ", meaning: "شكراً لك يا رب على يوم جديد، احفظني وبارك خطواتي.", emoji: "🌅", spoken: "صلاة الصباح: شكراً لك يا رب على يوم جديد، احفظني وبارك خطواتي." },
  { text: "شُكْرُ الطَّعَامِ", meaning: "يا رب بارك هذا الطعام وامنح كل محتاج خيراً وبركة.", emoji: "🍞", spoken: "صلاة الشكر قبل الأكل: يا رب بارك هذا الطعام وامنح كل محتاج خيراً وبركة." },
  { text: "صَلَاةُ الْمَسَاءِ", meaning: "يا رب امنح أسرتي السلام والراحة والحفظ طوال الليل.", emoji: "🌙", spoken: "صلاة المساء: يا رب امنح أسرتي السلام والراحة والحفظ طوال الليل." },
  { text: "طَلَبُ الْحِكْمَةِ", meaning: "يا رب أعطني فهماً وصبراً وتوفيقاً في التعلم والحياة.", emoji: "💡", spoken: "صلاة طلب الحكمة: يا رب أعطني فهماً وصبراً وتوفيقاً في التعلم والحياة." },
];

const CHRISTIAN_WORDS: WordCard[] = [
  { text: "الْمَحَبَّةُ", meaning: "أعظم قيمة في التعامل مع الناس", emoji: "❤️", spoken: "الْمَحَبَّةُ." },
  { text: "السَّلَامُ", meaning: "طمأنينة القلب وحسن التعامل", emoji: "🕊️", spoken: "السَّلَامُ." },
  { text: "الصَّلَاةُ", meaning: "حديث القلب مع الله في كل وقت", emoji: "🙏", spoken: "الصَّلَاةُ." },
  { text: "الْإِيمَانُ", meaning: "الثقة الكاملة بالله وحكمته", emoji: "✨", spoken: "الْإِيمَانُ." },
  { text: "الرَّجَاءُ", meaning: "الأمل الدائم في الخير القادم", emoji: "🌟", spoken: "الرَّجَاءُ." },
  { text: "الشُّكْرُ", meaning: "الامتنان لله على جميع النعم", emoji: "🙌", spoken: "الشُّكْرُ." },
  { text: "الْكَنِيسَةُ", meaning: "بيت الصلاة والعبادة والاجتماع", emoji: "⛪", spoken: "الْكَنِيسَةُ." },
  { text: "الْقُدَّاسُ", meaning: "العبادة الجماعية والشكر في الكنيسة", emoji: "🕯️", spoken: "الْقُدَّاسُ." },
  { text: "الْمَزَامِيرُ", meaning: "صلوات وتسابيح من الكتاب المقدس", emoji: "📜", spoken: "الْمَزَامِيرُ." },
  { text: "آمِينَ", meaning: "كلمة ختام الصلاة ومعناها: ليكن كذلك", emoji: "🤍", spoken: "آمِينَ." },
];

export function IslamicLiteracySection(props: ReligionSectionProps) {
  return (
    <ReligionLiteracyTemplate
      {...props}
      theme="islam"
      title="🕌 قسم الديانة الإسلامية لمحو الأمية"
      subtitle="تعليم قراءة السور بالتشكيل، الوضوء والصلاة خطوة بخطوة، آداب المسجد، وأهم الأذكار والكلمات اليومية بصوت واضح."
      readingTabLabel="تعليم قراءة القرآن"
      etiquetteTabLabel="آداب المسجد والعبادة"
      wordsTabLabel="قراءة الكلمات الدينية"
      callContext="قسم الديانة الإسلامية لمحو الأمية وتعليم قراءة القرآن بالتشكيل"
      readingCards={ISLAM_READING_CARDS}
      primaryStepsTitle="خطوات الوضوء بالترتيب (بالصور والصوت)"
      primarySteps={WUDU_STEPS}
      secondaryStepsTitle="خطوات الصلاة خطوة بخطوة"
      secondarySteps={PRAYER_STEPS}
      etiquetteTitle="آداب دخول المسجد والحفاظ عليه"
      etiquetteItems={MOSQUE_ETIQUETTE}
      dailyBlockTitle="أهم الأذكار اليومية بخط كبير وواضح"
      dailyItems={ISLAM_DHIKR}
      wordCards={ISLAM_WORDS}
    />
  );
}

export function ChristianLiteracySection(props: ReligionSectionProps) {
  return (
    <ReligionLiteracyTemplate
      {...props}
      theme="christian"
      title="✝️ قسم الديانة المسيحية لمحو الأمية"
      subtitle="تعليم قراءة الصلاة الربانية والمزامير بالتشكيل، آداب الكنيسة والقداس، وأهم الصلوات والكلمات الكنسية بصوت واضح."
      readingTabLabel="الكتاب المقدس والمزامير"
      etiquetteTabLabel="آداب الكنيسة والعبادة"
      wordsTabLabel="قراءة الكلمات الدينية"
      callContext="قسم الديانة المسيحية لمحو الأمية وتعليم قراءة المزامير والصلاة الربانية"
      readingCards={CHRISTIAN_READING_CARDS}
      primaryStepsTitle="أساسيات الإيمان المسيحي والقيم اليومية"
      primarySteps={CHRISTIAN_BASICS}
      etiquetteTitle="آداب التواجد في الكنيسة والقداس"
      etiquetteItems={CHURCH_ETIQUETTE}
      dailyBlockTitle="أهم الصلوات اليومية بخط كبير وواضح"
      dailyItems={CHRISTIAN_DAILY_PRAYERS}
      wordCards={CHRISTIAN_WORDS}
    />
  );
}

interface TemplateProps extends ReligionSectionProps {
  theme: "islam" | "christian";
  title: string;
  subtitle: string;
  readingTabLabel: string;
  etiquetteTabLabel: string;
  wordsTabLabel: string;
  callContext: string;
  readingCards: ReadingCard[];
  primaryStepsTitle: string;
  primarySteps: StepCard[];
  secondaryStepsTitle?: string;
  secondarySteps?: StepCard[];
  etiquetteTitle: string;
  etiquetteItems: { text: string; emoji: string }[];
  dailyBlockTitle: string;
  dailyItems: WordCard[];
  wordCards: WordCard[];
}

function ReligionLiteracyTemplate({
  student,
  teacherVoice,
  onPracticeWrite,
  onOpenCall,
  onSpoken,
  theme,
  title,
  subtitle,
  readingTabLabel,
  etiquetteTabLabel,
  wordsTabLabel,
  callContext,
  readingCards,
  primaryStepsTitle,
  primarySteps,
  secondaryStepsTitle,
  secondarySteps,
  etiquetteTitle,
  etiquetteItems,
  dailyBlockTitle,
  dailyItems,
  wordCards,
}: TemplateProps) {
  const dialect = getDialectProfile(student.country);
  const [subTab, setSubTab] = useState<SubTab>("reading");

  const isIslam = theme === "islam";
  const heroGrad = isIslam
    ? "from-emerald-800 via-teal-700 to-emerald-600"
    : "from-indigo-900 via-royal-800 to-blue-700";
  const activeTabCls = isIslam
    ? "bg-emerald-700 text-white shadow-md"
    : "bg-indigo-700 text-white shadow-md";
  const cardBorder = isIslam
    ? "border-emerald-200 dark:border-emerald-800/70"
    : "border-indigo-200 dark:border-indigo-800/70";
  const accentText = isIslam
    ? "text-emerald-800 dark:text-emerald-300"
    : "text-indigo-800 dark:text-indigo-300";
  const chipBg = isIslam
    ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200"
    : "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200";
  const badgeBg = isIslam ? "bg-emerald-700" : "bg-indigo-700";

  const speak = (text: string, label: string) => {
    playTone("tap");
    onSpoken(label);
    void speakHumanTeacher(text, {
      voice: teacherVoice,
      tone: "calm",
      countryId: student.country,
      lang: dialect.speechLang,
    });
  };

  return (
    <section className="space-y-5 animate-fade-up">
      {/* Header Banner */}
      <div className={`rounded-3xl bg-linear-to-l ${heroGrad} text-white p-6 sm:p-7 shadow-md space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-snug">{title}</h2>
            <p className="text-sm sm:text-base text-white/90 leading-relaxed">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => onOpenCall(callContext)}
            className="h-12 px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-sm inline-flex items-center gap-2 shadow-md cursor-pointer shrink-0"
          >
            <PhoneCall className="w-4 h-4" />
            <span>اقرأها مع المستر لايف 📞</span>
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setSubTab("reading")}
            className={`h-11 px-4 rounded-xl font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer transition-all ${
              subTab === "reading" ? "bg-white text-slate-950 shadow-md" : "bg-white/15 hover:bg-white/25 text-white"
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>{readingTabLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab("etiquette")}
            className={`h-11 px-4 rounded-xl font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer transition-all ${
              subTab === "etiquette" ? "bg-white text-slate-950 shadow-md" : "bg-white/15 hover:bg-white/25 text-white"
            }`}
          >
            <Heart className="w-4 h-4" />
            <span>{etiquetteTabLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab("words")}
            className={`h-11 px-4 rounded-xl font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer transition-all ${
              subTab === "words" ? "bg-white text-slate-950 shadow-md" : "bg-white/15 hover:bg-white/25 text-white"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>{wordsTabLabel}</span>
          </button>
        </div>
      </div>

      {/* Sub-Tab 1: Reading & Slow Spelling with Diacritics */}
      {subTab === "reading" && (
        <div className="grid md:grid-cols-2 gap-4">
          {readingCards.map((card) => (
            <article
              key={card.id}
              className={`bg-white dark:bg-slate-900 border-2 ${cardBorder} rounded-3xl p-6 space-y-4 shadow-xs flex flex-col justify-between`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className={`font-display text-xl sm:text-2xl font-extrabold ${accentText}`}>
                      {card.emoji} {card.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{card.meta}</p>
                  </div>
                </div>

                {/* Large vocalized spelling words (tap any word to hear it slowly!) */}
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    اضغط على أي كلمة بالتشكيل عشان تسمع نطقها:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {card.spellingWords.map((word) => (
                      <button
                        key={word}
                        type="button"
                        onClick={() => speak(`${word}. رددها ببطء: ${word}`, word)}
                        className={`px-3.5 py-2 rounded-2xl border-2 text-lg sm:text-xl font-display font-extrabold cursor-pointer active:scale-95 transition-transform ${chipBg}`}
                      >
                        {word}
                      </button>
                    ))}
                  </div>
                </div>

                <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                  {card.simpleSummary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => speak(card.slowSpoken, `${card.title} (نطق بطيء)`)}
                  className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-display font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${activeTabCls}`}
                >
                  <Volume2 className="w-4 h-4" />
                  <span>اسمع التهجئة البطيئة 🐢</span>
                </button>
                <button
                  type="button"
                  onClick={() => onPracticeWrite(card.traceWord)}
                  className="h-10 px-3.5 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-200 text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Palette className="w-4 h-4" />
                  <span>اكتبها على السبورة</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenCall(`تدريب قراءة ${card.title} بالتشكيل خطوة بخطوة`)}
                  className="h-10 px-3.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>تسميع مع المستر</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Sub-Tab 2: Etiquette, Worship Steps & Daily Prayers/Dhikr */}
      {subTab === "etiquette" && (
        <div className="space-y-6">
          <div className="space-y-3">
            <h3 className={`font-display text-xl font-extrabold ${accentText}`}>{primaryStepsTitle}</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {primarySteps.map((s) => (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => speak(s.spoken, s.title)}
                  className={`p-5 rounded-3xl bg-white dark:bg-slate-900 border-2 ${cardBorder} text-right space-y-2 shadow-xs hover:-translate-y-0.5 transition-all cursor-pointer`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`w-8 h-8 rounded-full ${badgeBg} text-white text-sm font-mono font-bold flex items-center justify-center shrink-0`}>
                      {s.step}
                    </span>
                    <span className="text-3xl" aria-hidden="true">
                      {s.emoji}
                    </span>
                  </div>
                  <div className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                    {s.title}
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{s.detail}</p>
                  <div className={`text-xs font-bold inline-flex items-center gap-1 ${accentText}`}>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>اضغط تسمع</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {secondaryStepsTitle && secondarySteps && (
            <div className="space-y-3">
              <h3 className={`font-display text-xl font-extrabold ${accentText}`}>{secondaryStepsTitle}</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {secondarySteps.map((s) => (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => speak(s.spoken, s.title)}
                    className={`p-5 rounded-3xl bg-white dark:bg-slate-900 border-2 ${cardBorder} text-right space-y-2 shadow-xs hover:-translate-y-0.5 transition-all cursor-pointer`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`w-8 h-8 rounded-full ${badgeBg} text-white text-sm font-mono font-bold flex items-center justify-center shrink-0`}>
                        {s.step}
                      </span>
                      <span className="text-3xl" aria-hidden="true">
                        {s.emoji}
                      </span>
                    </div>
                    <div className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                      {s.title}
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{s.detail}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Etiquette Checklist */}
          <div className={`bg-white dark:bg-slate-900 border-2 ${cardBorder} rounded-3xl p-6 space-y-3 shadow-xs`}>
            <h3 className={`font-display text-xl font-extrabold ${accentText}`}>{etiquetteTitle}</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {etiquetteItems.map((item) => (
                <button
                  key={item.text}
                  type="button"
                  onClick={() => speak(item.text, item.text)}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center gap-3 text-right hover:border-amber-400 cursor-pointer"
                >
                  <span className="text-2xl shrink-0" aria-hidden="true">
                    {item.emoji}
                  </span>
                  <span className="text-sm sm:text-base font-display font-bold text-slate-900 dark:text-white flex-1">
                    {item.text}
                  </span>
                  <Volume2 className={`w-4 h-4 shrink-0 ${accentText}`} />
                </button>
              ))}
            </div>
          </div>

          {/* Daily Dhikr / Daily Prayers in Extra Large Font */}
          <div className="space-y-3">
            <h3 className={`font-display text-xl font-extrabold ${accentText}`}>{dailyBlockTitle}</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              {dailyItems.map((item) => (
                <button
                  key={item.text}
                  type="button"
                  onClick={() => speak(item.spoken, item.text)}
                  className={`p-6 rounded-3xl bg-white dark:bg-slate-900 border-2 ${cardBorder} flex items-center justify-between gap-4 text-right shadow-xs hover:brightness-[0.99] cursor-pointer`}
                >
                  <div className="space-y-1.5 flex-1">
                    <div className={`font-display text-2xl sm:text-3xl font-extrabold leading-snug ${accentText}`}>
                      {item.text}
                    </div>
                    <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.meaning}
                    </p>
                  </div>
                  <div className="flex flex-col items-center gap-2 shrink-0">
                    <span className="text-3xl" aria-hidden="true">
                      {item.emoji}
                    </span>
                    <Volume2 className={`w-5 h-5 ${accentText}`} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Sub-Tab 3: Religious Vocabulary Reading & Whiteboard Tracing */}
      {subTab === "words" && (
        <div className="grid sm:grid-cols-2 gap-4">
          {wordCards.map((item) => (
            <div
              key={item.text}
              className={`p-5 rounded-3xl bg-white dark:bg-slate-900 border-2 ${cardBorder} flex items-center justify-between gap-4 text-right shadow-xs`}
            >
              <button
                type="button"
                onClick={() => speak(item.spoken, item.text)}
                className="flex-1 text-right space-y-1 cursor-pointer"
              >
                <div className={`font-display text-2xl sm:text-3xl font-extrabold ${accentText}`}>
                  {item.text}
                </div>
                <div className="text-sm text-slate-600 dark:text-slate-300">{item.meaning}</div>
              </button>
              <div className="flex flex-col items-center gap-2 shrink-0">
                <span className="text-3xl" aria-hidden="true">
                  {item.emoji}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => speak(item.spoken, item.text)}
                    title="اسمع النطق"
                    className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer ${chipBg}`}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onPracticeWrite(item.text.replace(/\s+/g, " ").split(" ")[0])}
                    title="اكتبها على السبورة"
                    className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-200 flex items-center justify-center cursor-pointer"
                  >
                    <Palette className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
