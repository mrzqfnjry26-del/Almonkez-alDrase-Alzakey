import type { CountryId, CurriculumLang, QuizQuestion, StudyTerm, SubjectDef, TeacherVoiceId } from "../types";

export interface CountryCurriculumDef {
  id: CountryId;
  name: string;
  curriculumLabel: string;
  lang: CurriculumLang;
  regionLabel: string;
  regions: string[];
  grades: string[];
}

export const TEACHER_VOICES: { id: TeacherVoiceId; label: string; desc: string }[] = [
  { id: "Charon", label: "الأستاذ شريف (دافئ وواضح)", desc: "صوت رجل هادئ ومريح للشرح بكل اللهجات" },
  { id: "Puck", label: "الأستاذ كريم (حيوي ومشجع)", desc: "صوت رجل نشيط للمسابقات والحماس" },
  { id: "Fenrir", label: "الأستاذ طارق (رزين وعميق)", desc: "صوت رجل عميق للمراجعة المركّزة" },
];

export const EGYPT_GOVERNORATES: string[] = [
  "القاهرة",
  "الجيزة",
  "الإسكندرية",
  "الشرقية",
  "الدقهلية",
  "الغربية",
  "المنوفية",
  "البحيرة",
  "بورسعيد",
  "الإسماعيلية",
  "السويس",
  "شمال سيناء",
  "جنوب سيناء",
  "كفر الشيخ",
  "دمياط",
  "الفيوم",
  "بني سويف",
  "المنيا",
  "أسيوط",
  "سوهاج",
  "قنا",
  "الأقصر",
  "أسوان",
  "مطروح",
  "الوادي الجديد",
  "البحر الأحمر",
];

export const COUNTRIES_CATALOG: CountryCurriculumDef[] = [
  {
    id: "egypt",
    name: "مصر",
    curriculumLabel: "المنهج المصري الرسمي 2026 / 2027",
    lang: "ar",
    regionLabel: "المحافظة",
    regions: EGYPT_GOVERNORATES,
    grades: [
      "حضانة - مستوى أول (KG1)",
      "حضانة - مستوى ثاني (KG2)",
      "الصف الأول الابتدائي",
      "الصف الثاني الابتدائي",
      "الصف الثالث الابتدائي",
      "الصف الرابع الابتدائي",
      "الصف الخامس الابتدائي",
      "الصف السادس الابتدائي",
      "الصف الأول الإعدادي",
      "الصف الثاني الإعدادي",
      "الصف الثالث الإعدادي",
      "الصف الأول الثانوي",
      "الصف الثاني الثانوي",
      "الصف الثالث الثانوي",
      "محو الأمية وتعليم الكبار",
    ],
  },
  {
    id: "saudi",
    name: "السعودية",
    curriculumLabel: "المنهج السعودي - وزارة التعليم",
    lang: "ar",
    regionLabel: "المنطقة / المدينة",
    regions: ["الرياض", "جدة", "مكة المكرمة", "المدينة المنورة", "الدمام", "الخبر", "الطائف", "أبها", "تبوك", "القصيم", "جازان", "حائل"],
    grades: [
      "الروضة الأولى",
      "الروضة الثانية",
      "الأول الابتدائي",
      "الثاني الابتدائي",
      "الثالث الابتدائي",
      "الرابع الابتدائي",
      "الخامس الابتدائي",
      "السادس الابتدائي",
      "الأول المتوسط",
      "الثاني المتوسط",
      "الثالث المتوسط",
      "الأول الثانوي (مسارات)",
      "الثاني الثانوي (مسارات)",
      "الثالث الثانوي (مسارات)",
      "محو الأمية وتعليم الكبار",
    ],
  },
  {
    id: "uae",
    name: "الإمارات",
    curriculumLabel: "منهج وزارة التربية والتعليم الإماراتي",
    lang: "ar",
    regionLabel: "الإمارة",
    regions: ["أبوظبي", "دبي", "الشارقة", "عجمان", "رأس الخيمة", "أم القيوين", "الفجيرة", "العين"],
    grades: [
      "روضة أولى (KG1)",
      "روضة ثانية (KG2)",
      "الصف الأول (الحلقة الأولى)",
      "الصف الثاني (الحلقة الأولى)",
      "الصف الثالث (الحلقة الأولى)",
      "الصف الرابع (الحلقة الأولى)",
      "الصف الخامس (الحلقة الثانية)",
      "الصف السادس (الحلقة الثانية)",
      "الصف السابع (الحلقة الثانية)",
      "الصف الثامن (الحلقة الثانية)",
      "الصف التاسع (الحلقة الثالثة)",
      "الصف العاشر (الحلقة الثالثة)",
      "الصف الحادي عشر (الحلقة الثالثة)",
      "الصف الثاني عشر (الحلقة الثالثة)",
      "محو الأمية وتعليم الكبار",
    ],
  },
  {
    id: "kuwait",
    name: "الكويت",
    curriculumLabel: "المنهج الكويتي - وزارة التربية",
    lang: "ar",
    regionLabel: "المحافظة",
    regions: ["العاصمة", "حولي", "الفروانية", "الأحمدي", "الجهراء", "مبارك الكبير"],
    grades: [
      "رياض الأطفال",
      "الصف الأول الابتدائي",
      "الصف الثاني الابتدائي",
      "الصف الثالث الابتدائي",
      "الصف الرابع الابتدائي",
      "الصف الخامس الابتدائي",
      "الصف السادس المتوسط",
      "الصف السابع المتوسط",
      "الصف الثامن المتوسط",
      "الصف التاسع المتوسط",
      "الصف العاشر الثانوي",
      "الصف الحادي عشر الثانوي",
      "الصف الثاني عشر الثانوي",
      "محو الأمية وتعليم الكبار",
    ],
  },
  {
    id: "jordan",
    name: "الأردن",
    curriculumLabel: "المنهج الأردني - وزارة التربية والتعليم",
    lang: "ar",
    regionLabel: "المحافظة",
    regions: ["عمّان", "إربد", "الزرقاء", "العقبة", "السلط", "الكرك", "مأدبا", "جرش", "عجلون", "المفرق", "معان", "الطفيلة"],
    grades: [
      "الروضة (KG1 / KG2)",
      "الصف الأول الأساسي",
      "الصف الثاني الأساسي",
      "الصف الثالث الأساسي",
      "الصف الرابع الأساسي",
      "الصف الخامس الأساسي",
      "الصف السادس الأساسي",
      "الصف السابع الأساسي",
      "الصف الثامن الأساسي",
      "الصف التاسع الأساسي",
      "الصف العاشر الأساسي",
      "الأول الثانوي",
      "الثاني الثانوي (التوجيهي)",
      "محو الأمية وتعليم الكبار",
    ],
  },
  {
    id: "other_arab",
    name: "دول عربية أخرى",
    curriculumLabel: "المناهج العربية الرسمية",
    lang: "ar",
    regionLabel: "الدولة",
    regions: ["قطر", "البحرين", "سلطنة عُمان", "المغرب", "الجزائر", "تونس", "فلسطين", "العراق", "السودان", "ليبيا", "اليمن", "سوريا", "لبنان", "موريتانيا"],
    grades: [
      "رياض الأطفال",
      "الصف الأول الابتدائي / الأساسي",
      "الصف الثاني الابتدائي / الأساسي",
      "الصف الثالث الابتدائي / الأساسي",
      "الصف الرابع الابتدائي / الأساسي",
      "الصف الخامس الابتدائي / الأساسي",
      "الصف السادس الابتدائي / الأساسي",
      "الأول الإعدادي / المتوسط",
      "الثاني الإعدادي / المتوسط",
      "الثالث الإعدادي / المتوسط",
      "الأول الثانوي",
      "الثاني الثانوي",
      "الثالث الثانوي / البكالوريا",
      "محو الأمية وتعليم الكبار",
    ],
  },
  {
    id: "american",
    name: "منهج أمريكي",
    curriculumLabel: "American Curriculum (Common Core / AP)",
    lang: "en",
    regionLabel: "المدينة / المنطقة",
    regions: ["القاهرة / القاهرة الجديدة", "الجيزة / أكتوبر", "الإسكندرية", "الرياض", "جدة", "دبي", "أبوظبي", "الدوحة", "الكويت", "عمّان", "خارج الوطن العربي"],
    grades: [
      "Pre-K / Kindergarten (KG)",
      "Grade 1 (Elementary)",
      "Grade 2 (Elementary)",
      "Grade 3 (Elementary)",
      "Grade 4 (Elementary)",
      "Grade 5 (Elementary)",
      "Grade 6 (Middle School)",
      "Grade 7 (Middle School)",
      "Grade 8 (Middle School)",
      "Grade 9 (High School)",
      "Grade 10 (High School)",
      "Grade 11 (High School / AP)",
      "Grade 12 (High School / AP)",
    ],
  },
  {
    id: "british",
    name: "منهج بريطاني",
    curriculumLabel: "British Curriculum (Cambridge & Edexcel IGCSE)",
    lang: "en",
    regionLabel: "المدينة / المنطقة",
    regions: ["القاهرة / القاهرة الجديدة", "الجيزة / أكتوبر", "الإسكندرية", "الرياض", "جدة", "دبي", "أبوظبي", "الدوحة", "الكويت", "عمّان", "خارج الوطن العربي"],
    grades: [
      "FS1 / FS2 (Early Years)",
      "Year 1 (Primary)",
      "Year 2 (Primary)",
      "Year 3 (Primary)",
      "Year 4 (Primary)",
      "Year 5 (Primary)",
      "Year 6 (Primary)",
      "Year 7 (KS3)",
      "Year 8 (KS3)",
      "Year 9 (KS3)",
      "Year 10 (IGCSE)",
      "Year 11 (IGCSE)",
      "Year 12 (AS Level)",
      "Year 13 (A Level)",
    ],
  },
  {
    id: "international",
    name: "منهج دولي",
    curriculumLabel: "International Baccalaureate (IB — PYP / MYP / DP)",
    lang: "en",
    regionLabel: "المدينة / المنطقة",
    regions: ["القاهرة / القاهرة الجديدة", "دبي", "أبوظبي", "الرياض", "الدوحة", "الكويت", "عمّان", "الإسكندرية", "خارج الوطن العربي"],
    grades: [
      "PYP Early Years",
      "Grade 1 (PYP)",
      "Grade 2 (PYP)",
      "Grade 3 (PYP)",
      "Grade 4 (PYP)",
      "Grade 5 (PYP)",
      "Grade 6 (MYP 1)",
      "Grade 7 (MYP 2)",
      "Grade 8 (MYP 3)",
      "Grade 9 (MYP 4)",
      "Grade 10 (MYP 5)",
      "Grade 11 (IB DP 1)",
      "Grade 12 (IB DP 2)",
    ],
  },
  {
    id: "french",
    name: "منهج فرنسي",
    curriculumLabel: "Programme Français (AEFE / Baccalauréat)",
    lang: "fr",
    regionLabel: "Ville / Région",
    regions: ["Le Caire", "Alexandrie", "Dubaï", "Riyad", "Amman", "Casablanca", "Tunis", "Paris"],
    grades: [
      "CP (1re année)",
      "CE1 (2e année)",
      "CE2 (3e année)",
      "CM1 (4e année)",
      "CM2 (5e année)",
      "6e (Collège)",
      "5e (Collège)",
      "4e (Collège)",
      "3e (Brevet)",
      "Seconde (Lycée)",
      "Première (Lycée)",
      "Terminale (Baccalauréat)",
    ],
  },
];

export function getCountryDef(countryId: CountryId | string): CountryCurriculumDef {
  return COUNTRIES_CATALOG.find((c) => c.id === countryId) || COUNTRIES_CATALOG[0];
}

// Keep backward-compatible alias for any Egyptian default usage
export const EGYPT_GRADES: string[] = COUNTRIES_CATALOG[0].grades;

export interface StudentAvatarDef {
  id: string;
  label: string;
  initials: string;
  emoji: string;
  bgClass: string;
  tagline: string;
}

export const STUDENT_AVATARS: StudentAvatarDef[] = [
  {
    id: "scientist",
    label: "عالم صغير",
    initials: "عل",
    emoji: "🧑‍🔬",
    bgClass: "from-cyan-400 to-blue-600",
    tagline: "بحب التجارب والاكتشاف",
  },
  {
    id: "doctor",
    label: "طبيبة المستقبل",
    initials: "طب",
    emoji: "👩‍⚕️",
    bgClass: "from-emerald-400 to-teal-600",
    tagline: "بساعد الناس وبعالجهم",
  },
  {
    id: "engineer",
    label: "مهندس عبقري",
    initials: "مه",
    emoji: "👷",
    bgClass: "from-amber-400 to-orange-600",
    tagline: "ببني وأخترع حاجات ذكية",
  },
  {
    id: "astronaut",
    label: "رائد فضاء",
    initials: "فض",
    emoji: "🧑‍🚀",
    bgClass: "from-indigo-400 to-purple-600",
    tagline: "حلمي أوصل للنجوم",
  },
  {
    id: "champion",
    label: "بطلة التفوق",
    initials: "بط",
    emoji: "🏆",
    bgClass: "from-rose-400 to-pink-600",
    tagline: "الأولى دايماً في صفي",
  },
];

export function getStudentAvatar(avatarId?: string): StudentAvatarDef {
  return STUDENT_AVATARS.find((a) => a.id === avatarId) || STUDENT_AVATARS[0];
}

export function isLiteracyGrade(grade: string): boolean {
  return /محو الأمية|تعليم الكبار/.test(grade);
}

export function isKindergartenGrade(grade: string): boolean {
  return /\bKG\s*[12]?\b|حضانة|روضة|رياض الأطفال|Pre-K|Early Years|FS1|FS2/i.test(grade);
}

export function isFullYearGrade(grade: string): boolean {
  return /الصف الثالث الثانوي|الثالث الثانوي|الثانوية العامة|التوجيهي|البكالوريا|الثاني عشر|Grade 12|Year 13|A Level|IB DP 2|Terminale/i.test(grade);
}

export function getEffectiveTerm(grade: string, term?: StudyTerm): StudyTerm {
  if (isFullYearGrade(grade)) return "full_year";
  return term === "term2" ? "term2" : "term1";
}

export function getTermLabel(term: StudyTerm): string {
  if (term === "full_year") return "المنهج الكامل (عام دراسي كامل)";
  return term === "term2" ? "الترم الثاني" : "الترم الأول";
}

export const LITERACY_SUBJECTS: SubjectDef[] = [
  {
    id: "lit-reading",
    name: "القراءة والكتابة",
    code: "أ ب ت",
    accent: "text-royal-700 dark:text-blue-400",
    summary: "نطق الحروف وتركيب الكلمات والجمل اليومية خطوة بخطوة.",
    units: [
      { id: "lr1", title: "الحروف وأصواتها", lessons: ["حروف البداية (أ - ج)", "باقي حروف الهجاء", "الحركات القصيرة"] },
      { id: "lr2", title: "كلمات وجمل", lessons: ["كلمات البيت والسوق", "جمل التحية والتعامل", "قراءة اللافتات"] },
    ],
  },
  {
    id: "lit-math",
    name: "الحساب الأساسي",
    code: "1 2 3",
    accent: "text-emerald-700 dark:text-emerald-400",
    summary: "الأرقام، الفلوس، الجمع والطرح في الشراء والبيع.",
    units: [
      { id: "lm1", title: "الأرقام والعد", lessons: ["الأرقام من 0 إلى 10", "الفلوس والفئات", "الساعة والوقت"] },
      { id: "lm2", title: "الجمع والطرح", lessons: ["حساب المصاريف البسيطة", "الباقي عند الشراء"] },
    ],
  },
  {
    id: "lit-life",
    name: "ثقافة الحياة اليومية",
    code: "حياة",
    accent: "text-amber-700 dark:text-amber-400",
    summary: "مهارات التواصل، الصحة، الرقم السري والأمان اليومي.",
    units: [
      { id: "ll1", title: "الحياة اليومية", lessons: ["قراءة الوصفة الطبية", "التعامل مع الهاتف والرسائل", "الإشارات والتوجيهات"] },
    ],
  },
];

export const ARABIC_ALPHABET = [
  { letter: "أ", word: "أرنب", hint: "حرف الألف، أول حرف في لغتنا الجميلة" },
  { letter: "ب", word: "بطة", hint: "حرف الباء، تحته نقطة واحدة" },
  { letter: "ت", word: "تفاحة", hint: "حرف التاء، فوقه نقطتان" },
  { letter: "ث", word: "ثعلب", hint: "حرف الثاء، فوقه ثلاث نقاط" },
  { letter: "ج", word: "جمل", hint: "حرف الجيم، في بطنه نقطة" },
  { letter: "ح", word: "حصان", hint: "حرف الحاء، بدون نقاط" },
  { letter: "خ", word: "خروف", hint: "حرف الخاء، فوقه نقطة" },
  { letter: "د", word: "دب", hint: "حرف الدال، صوته سهل ولطيف" },
  { letter: "ر", word: "رمان", hint: "حرف الراء، يتدحرج على اللسان" },
  { letter: "س", word: "سمكة", hint: "حرف السين، له ثلاث سنون" },
  { letter: "ش", word: "شمس", hint: "حرف الشين، فوقه ثلاث نقاط" },
  { letter: "ع", word: "عصفور", hint: "حرف العين، يخرج من الحلق" },
];

const KG_AR_SUBJECTS: SubjectDef[] = [
  {
    id: "kg-arabic",
    name: "تأسيس عربي",
    code: "أ ب ت",
    accent: "text-royal-700 dark:text-blue-400",
    summary: "نطق الحروف وكتابتها وكلمات البداية بالأغاني واللعب.",
    units: [
      { id: "u1", title: "الوحدة الأولى: حروف الهجاء (أ - ز)", lessons: ["حرف الألف والباء", "حرف التاء والثاء", "حرف الجيم والحاء والخاء"] },
      { id: "u2", title: "الوحدة الثانية: كلماتي الأولى", lessons: ["قراءة كلمات من ٣ حروف", "الأصوات القصيرة (الفتحة والضمة والكسرة)", "قصتي القصيرة الأولى"] },
    ],
  },
  {
    id: "kg-math",
    name: "حساب وأرقام",
    code: "1 2 3",
    accent: "text-nile-700 dark:text-emerald-400",
    summary: "العد البسيط، الأشكال الهندسية، والجمع والطرح بالأمثلة.",
    units: [
      { id: "u1", title: "الوحدة الأولى: الأرقام من 1 إلى 10", lessons: ["العد من 1 إلى 5", "العد من 6 إلى 10", "أكبر من وأصغر من"] },
      { id: "u2", title: "الوحدة الثانية: الجمع والطرح البسيط", lessons: ["الجمع بالصور", "الطرح البسيط", "الأشكال الهندسية حولنا"] },
    ],
  },
  {
    id: "kg-en",
    name: "إنجليزي تأسيسي",
    code: "ABC",
    accent: "text-brass-600 dark:text-amber-400",
    summary: "حروف اللغة الإنجليزية وأصواتها وكلمات الحياة اليومية.",
    lang: "en",
    units: [
      { id: "u1", title: "Unit 1: Hello World", lessons: ["Letters A to G", "Colors Around Me", "My Family"] },
      { id: "u2", title: "Unit 2: Play and Learn", lessons: ["Numbers 1 to 10", "Animals We Love", "Daily Greetings"] },
    ],
  },
  {
    id: "kg-discover",
    name: "اكتشف والبيئة",
    code: "بيئة",
    accent: "text-slate-700 dark:text-slate-300",
    summary: "أنا وعالمي، الحيوانات والنباتات، والطقس والفصول.",
    units: [
      { id: "u1", title: "الوحدة الأولى: أنا وعالمي", lessons: ["حواسي الخمس", "النظافة الشخصية", "عائلتي ومدرستي"] },
      { id: "u2", title: "الوحدة الثانية: الطبيعة", lessons: ["فصول السنة الأربعة", "كيف ينمو النبات", "الحيوانات الأليفة"] },
    ],
  },
  {
    id: "kg-values",
    name: "القيم والأخلاق والآداب",
    code: "قيم",
    accent: "text-emerald-700 dark:text-emerald-400",
    summary: "الصدق، احترام الكبير، المشاركة، والآداب اليومية بالقصص والأناشيد.",
    units: [
      { id: "u1", title: "الوحدة الأولى: أخلاقي الجميلة", lessons: ["قول الصدق والأمانة", "بر الوالدين واحترام المعلم", "كلمة شكراً ومن فضلك"] },
      { id: "u2", title: "الوحدة الثانية: آداب يومي", lessons: ["آداب الطعام والنظافة", "مشاركة الألعاب مع أصحابي", "حب الوطن ومساعدة الآخرين"] },
    ],
  },
  {
    id: "kg-art",
    name: "الألوان والرسم والأنشطة",
    code: "فنون",
    accent: "text-pink-700 dark:text-pink-400",
    summary: "تنمية الإبداع والتلوين والتعرف على الأشكال والأصوات.",
    units: [
      { id: "u1", title: "الوحدة الأولى: عالم الألوان", lessons: ["الألوان الأساسية حولي", "تلوين الحروف والأرقام", "رسم الأشكال الهندسية"] },
    ],
  },
];

const ARAB_PRIMARY_SUBJECTS = (countryId: CountryId): SubjectDef[] => [
  {
    id: "pri-ar",
    name: countryId === "saudi" ? "لغتي الجميلة" : "اللغة العربية",
    code: "عربي",
    accent: "text-royal-700 dark:text-blue-400",
    summary: "القراءة والنصوص والنحو المبسط والإملاء على المنهج المعتمد.",
    units: [
      { id: "u1", title: "الوحدة الأولى: الفهم القرائي والبيئة", lessons: ["نص الاستماع وفهم المقروء", "الجملة الاسمية والفعلية", "التعبير الكتابي ووصف المشاهد"] },
      { id: "u2", title: "الوحدة الثانية: القواعد والإملاء", lessons: ["إعراب الفاعل والمفعول به", "علامات الترقيم والهمزات", "المثنى والجمع"] },
    ],
  },
  {
    id: "pri-math",
    name: "الرياضيات",
    code: "رياضة",
    accent: "text-nile-700 dark:text-emerald-400",
    summary: "الأعداد الكبيرة، الكسور العشرية، الهندسة، والقياس.",
    units: [
      { id: "u1", title: "الوحدة الأولى: الأعداد والعمليات", lessons: ["القيمة المكانية للأرقام الكبيرة", "استراتيجيات الجمع والطرح", "الضرب والقسمة"] },
      { id: "u2", title: "الوحدة الثانية: الكسور والهندسة", lessons: ["مقارنة الكسور الاعتيادية والعشرية", "المحيط والمساحة", "التمثيل البياني للأعمدة"] },
    ],
  },
  {
    id: "pri-en",
    name: countryId === "egypt" ? "اللغة الإنجليزية (Connect)" : "اللغة الإنجليزية",
    code: "EN",
    accent: "text-brass-600 dark:text-amber-400",
    summary: "محادثات، مفردات، وقواعد أساسية بأسلوب سهل.",
    lang: "en",
    units: [
      { id: "u1", title: "Unit 1: Healthy Habits & Family", lessons: ["Daily Routines & Vocabulary", "Present Simple Basics", "Reading Comprehension Practice"] },
      { id: "u2", title: "Unit 2: Nature & Animals", lessons: ["Comparative Adjectives", "Habitats Around Us", "Writing Short Paragraphs"] },
    ],
  },
  {
    id: "pri-sci",
    name: "العلوم",
    code: "علوم",
    accent: "text-royal-700 dark:text-blue-400",
    summary: "المادة والطاقة والتكيف في الكائنات الحية بتجارب بسيطة.",
    units: [
      { id: "u1", title: "الوحدة الأولى: الأنظمة الحية", lessons: ["التكيف والبقاء في الكائنات", "الجهاز الهضمي والتنفسي", "الضوء وحاسة البصر"] },
      { id: "u2", title: "الوحدة الثانية: المادة والطاقة", lessons: ["القوى والحركة", "صور الطاقة وتحولاتها", "حالات المادة الثلاث"] },
    ],
  },
  {
    id: "pri-ss",
    name: countryId === "saudi" || countryId === "uae" ? "الدراسات الاجتماعية والوطنية" : "الدراسات الاجتماعية",
    code: "دراسات",
    accent: "text-nile-700 dark:text-emerald-400",
    summary: "الخرائط، التضاريس، الهوية الوطنية، والتاريخ العربي.",
    units: [
      { id: "u1", title: "الوحدة الأولى: الجغرافيا والوطن", lessons: ["قراءة الخريطة والموقع الجغرافي", "مظاهر السطح والمناخ", "الموارد الطبيعية في وطني"] },
      { id: "u2", title: "الوحدة الثانية: التاريخ والتراث", lessons: ["الحضارات العريقة في المنطقة", "الشخصيات التاريخية المؤثرة", "المواطنة والانتماء"] },
    ],
  },
  {
    id: "pri-ict",
    name: "تكنولوجيا المعلومات والاتصالات (ICT)",
    code: "ICT",
    accent: "text-cyan-700 dark:text-cyan-400",
    summary: "أساسيات الكمبيوتر، الإنترنت الآمن، البرامج المكتبية، والمهارات الرقمية.",
    units: [
      { id: "u1", title: "الوحدة الأولى: أدوات التكنولوجيا والكمبيوتر", lessons: ["المكونات المادية والبرمجية للحاسب", "تطور التكنولوجيا وأدوات الإدخال والإخراج", "حل مشكلات الكمبيوتر البسيطة"] },
      { id: "u2", title: "الوحدة الثانية: السلامة الرقمية والإنترنت", lessons: ["البحث الآمن على الإنترنت", "حماية كلمة المرور والبيانات الشخصية", "تصميم العروض والملفات"] },
    ],
  },
  {
    id: "pri-skills",
    name: "المهارات المهنية",
    code: "مهارات",
    accent: "text-orange-700 dark:text-orange-400",
    summary: "الحرف اليدوية، الزراعة المنزلية، التغذية الصحية، والتعاون الأسري.",
    units: [
      { id: "u1", title: "الوحدة الأولى: الأسرة والمجتمع والمهن", lessons: ["أدوار أفراد الأسرة واحترام المهن", "التخطيط لإدارة الوقت والمصروف", "الزراعة المنزلية والعناية بالنبات"] },
      { id: "u2", title: "الوحدة الثانية: الصحة والسلامة والإسعافات", lessons: ["الغذاء الصحي المتوازن", "الإسعافات الأولية البسيطة", "إعادة التدوير والحفاظ على البيئة"] },
    ],
  },
  {
    id: "pri-rel-islamic",
    name: "التربية الدينية الإسلامية",
    code: "دين إسلامي",
    accent: "text-emerald-700 dark:text-emerald-400",
    summary: "منهج الوزارة المقرر فقط — شرح الدروس، أسئلة الامتحانات، الفيديو، ومذكرة ليالي الامتحان.",
    units: [
      { id: "u1", title: "الوحدة الأولى: منهج القرآن والعقيدة المقرر", lessons: ["تفسير وتلاوة السور المقررة", "أركان الإيمان وأركان الإسلام", "الإيمان بالله وملائكته وكتبه ورسله"] },
      { id: "u2", title: "الوحدة الثانية: العبادات والسيرة المقررة للامتحان", lessons: ["أحكام الطهارة والوضوء والصلاة", "مواقف من السيرة النبوية المقررة", "الأخلاق الإسلامية المقررة"] },
    ],
  },
  {
    id: "pri-rel-christian",
    name: "التربية الدينية المسيحية",
    code: "دين مسيحي",
    accent: "text-indigo-700 dark:text-indigo-400",
    summary: "منهج الوزارة المقرر فقط — شرح الدروس، أسئلة الامتحانات، الفيديو، ومذكرة ليالي الامتحان.",
    units: [
      { id: "u1", title: "الوحدة الأولى: منهج الكتاب المقدس والعقيدة المقرر", lessons: ["الدروس المقررة من العهد القديم والجديد", "مبادئ العقيدة المسيحية المقررة", "شرح الصلاة الربانية للامتحان"] },
      { id: "u2", title: "الوحدة الثانية: الكنيسة والأخلاق المقررة للامتحان", lessons: ["الطقوس والأعياد الكنسية المقررة", "قيم التسامح والصدق واحترام الآخر", "مزامير ونصوص مقررة للحفظ"] },
    ],
  },
];

const ARAB_MIDDLE_SEC_SUBJECTS = (countryId: CountryId, isHigh: boolean): SubjectDef[] => {
  const base: SubjectDef[] = [
    {
      id: "ms-ar",
      name: countryId === "saudi" && !isHigh ? "لغتي الخالدة" : "اللغة العربية",
      code: "عربي",
      accent: "text-royal-700 dark:text-blue-400",
      summary: isHigh ? "الأدب والبلاغة والنحو المتقدم والقراءة المتحررة." : "النصوص والنحو التراكمي والتعبير الكتابي.",
      units: isHigh
        ? [
            { id: "u1", title: "الوحدة الأولى: النصوص والبلاغة", lessons: ["التشبيه والاستعارة والمجاز", "العصور الأدبية والشعر", "تحليل النصوص المتحررة"] },
            { id: "u2", title: "الوحدة الثانية: النحو المتقدم", lessons: ["الأفعال الناسخة والتامة", "المشتقات وإعمالها", "التوابع والمنصوبات"] },
          ]
        : [
            { id: "u1", title: "الوحدة الأولى: القراءة والنصوص", lessons: ["أفكار النص الرئيسية والفرعية", "جماليات التعبير", "المعاني والمفردات"] },
            { id: "u2", title: "الوحدة الثانية: النحو والإملاء", lessons: ["أنواع الخبر والضمائر", "الأفعال الصحيحة والمعتلة", "الهمزة المتوسطة والمتطرفة"] },
          ],
    },
    {
      id: "ms-math",
      name: "الرياضيات",
      code: "رياضة",
      accent: "text-nile-700 dark:text-emerald-400",
      summary: isHigh ? "الجبر، حساب المثلثات، التفاضل والتكامل، والإحصاء." : "الأعداد النسبية، المعادلات، الهندسة، والإحصاء.",
      units: isHigh
        ? [
            { id: "u1", title: "الوحدة الأولى: الجبر والدوال", lessons: ["المعادلات والمتباينات المركبة", "الدوال المثلثية وتطبيقاتها", "المصفوفات والمحددات"] },
            { id: "u2", title: "الوحدة الثانية: التفاضل والهندسة", lessons: ["النهايات والمشتقات", "التشابه ونظريات الدائرة", "الاحتمالات والإحصاء"] },
          ]
        : [
            { id: "u1", title: "الوحدة الأولى: الجبر والمعادلات", lessons: ["الأعداد النسبية والعمليات", "الحدود والمقادير الجبرية", "حل المعادلات الخطية"] },
            { id: "u2", title: "الوحدة الثانية: الهندسة والقياس", lessons: ["الزوايا والتوازي", "تطابق وتشابه المثلثات", "الإحصاء والاحتمال"] },
          ],
    },
    {
      id: "ms-en",
      name: "اللغة الإنجليزية",
      code: "EN",
      accent: "text-brass-600 dark:text-amber-400",
      summary: "القواعد، المحادثة، الفهم القرائي، وكتابة المقال.",
      lang: "en",
      units: [
        { id: "u1", title: "Unit 1: Grammar & Writing", lessons: ["Tenses Contrast (Present & Past)", "Passive Voice & Reported Speech", "Essay Structure & Connectors"] },
        { id: "u2", title: "Unit 2: Comprehension & Vocabulary", lessons: ["Main Idea & Inference", "Academic Vocabulary Mastery", "Translation Skills"] },
      ],
    },
  ];

  if (isHigh) {
    base.push(
      {
        id: "sec-phy",
        name: "الفيزياء",
        code: "فيزياء",
        accent: "text-nile-700 dark:text-emerald-400",
        summary: "الميكانيكا، الكهرباء، المغناطيسية، والفيزياء الحديثة.",
        units: [
          { id: "u1", title: "الوحدة الأولى: الحركة والقوة", lessons: ["القياس والكميات الفيزيائية", "معادلات الحركة والعجلة", "قوانين نيوتن"] },
          { id: "u2", title: "الوحدة الثانية: الكهرباء والطاقة", lessons: ["قانون أوم والدوائر الكهربائية", "الشغل والطاقة الميكانيكية", "الموجات والضوء"] },
        ],
      },
      {
        id: "sec-chem",
        name: "الكيمياء",
        code: "كيمياء",
        accent: "text-brass-600 dark:text-amber-400",
        summary: "المول، المعادلات، المحاليل، والكيمياء العضوية.",
        units: [
          { id: "u1", title: "الوحدة الأولى: الحساب الكيميائي", lessons: ["الجدول الدوري والروابط", "المول والمعادلة الموزونة", "الصيغة الأولية والجزيئية"] },
          { id: "u2", title: "الوحدة الثانية: المحاليل والتفاعلات", lessons: ["الأحماض والقواعد", "سرعة التفاعل والاتزان", "مقدمة في الكيمياء العضوية"] },
        ],
      },
      {
        id: "sec-bio",
        name: "الأحياء",
        code: "أحياء",
        accent: "text-nile-700 dark:text-emerald-400",
        summary: "الخلية، الجزيئات الحيوية، الوراثة، والأنظمة البيئية.",
        units: [
          { id: "u1", title: "الوحدة الأولى: الخلية والحياة", lessons: ["المركبات الكيميائية الحيوية", "تركيب الخلية ووظائف العضيات", "الإنزيمات والطاقة"] },
          { id: "u2", title: "الوحدة الثانية: الوراثة والأنسجة", lessons: ["الانقسام الخلوي والوراثة", "الأنسجة النباتية والحيوانية", "الأجهزة الحيوية"] },
        ],
      },
      {
        id: "sec-ss",
        name: "التاريخ والجغرافيا",
        code: "تاريخ",
        accent: "text-slate-700 dark:text-slate-300",
        summary: "تحليل الأحداث التاريخية والخرائط السياسية والاقتصادية.",
        units: [
          { id: "u1", title: "الوحدة الأولى: التاريخ الحديث والمعاصر", lessons: ["قيام الحضارات القديمة", "التاريخ الإسلامي والحديث", "تطور العالم المعاصر"] },
          { id: "u2", title: "الوحدة الثانية: الجغرافيا", lessons: ["الموقع الجغرافي والتضاريس", "المناخ والسكان", "الموارد والاقتصاد"] },
        ],
      }
    );
  } else {
    base.push(
      {
        id: "ms-sci",
        name: "العلوم",
        code: "علوم",
        accent: "text-royal-700 dark:text-blue-400",
        summary: "المادة والذرة والطاقة والتنوع البيولوجي.",
        units: [
          { id: "u1", title: "الوحدة الأولى: المادة وتركيبها", lessons: ["خواص المادة والذرة", "الجدول الدوري الحديث", "الروابط والتفاعلات الكيميائية"] },
          { id: "u2", title: "الوحدة الثانية: الطاقة والكائنات", lessons: ["طاقة الوضع والحركة", "انتقال الحرارة", "التكيف وتنوع الكائنات"] },
        ],
      },
      {
        id: "ms-ss",
        name: "الدراسات الاجتماعية",
        code: "دراسات",
        accent: "text-nile-700 dark:text-emerald-400",
        summary: "جغرافية الوطن العربي وتاريخ المنطقة.",
        units: [
          { id: "u1", title: "الوحدة الأولى: الجغرافيا", lessons: ["الظواهر الكونية والمجموعة الشمسية", "جغرافية الوطن العربي", "المناخ والأقاليم"] },
          { id: "u2", title: "الوحدة الثانية: التاريخ", lessons: ["الحضارات القديمة", "الدولة الإسلامية وتطورها", "التاريخ الحديث"] },
        ],
      }
    );
  }

  // Add Islamic & Christian Religious Education as independent core subjects for ALL Middle & Secondary grades
  base.push(
    {
      id: isHigh ? "sec-rel-islamic" : "ms-rel-islamic",
      name: "التربية الدينية الإسلامية",
      code: "دين إسلامي",
      accent: "text-emerald-700 dark:text-emerald-400",
      summary: isHigh
        ? "منهج الوزارة المقرر فقط — شرح الدروس، أسئلة الامتحانات، الفيديو، ومذكرة ليالي الامتحان."
        : "منهج الوزارة المقرر فقط — شرح الدروس، أسئلة الامتحانات، الفيديو، ومذكرة ليالي الامتحان.",
      units: isHigh
        ? [
            { id: "u1", title: "الوحدة الأولى: منهج القرآن الكريم والسنة المقرر", lessons: ["تفسير الآيات المقررة وأسباب النزول", "الأحاديث النبوية المقررة وشرحها", "القيم الإيمانية المقررة للامتحان"] },
            { id: "u2", title: "الوحدة الثانية: الفقه والسيرة المقررة", lessons: ["العقيدة والعقل في المنهج المقرر", "أحكام المعاملات والطهارة والصلاة", "دروس السيرة والشخصيات المقررة"] },
          ]
        : [
            { id: "u1", title: "الوحدة الأولى: منهج التلاوة والتفسير والعقيدة المقرر", lessons: ["تفسير وحفظ السور المقررة", "أركان الإيمان والعمل الصالح", "الدروس الإيمانية المقررة"] },
            { id: "u2", title: "الوحدة الثانية: العبادات والسيرة المقررة", lessons: ["أحكام الصيام والزكاة والصلاة", "غزوات ومواقف السيرة المقررة", "الأخلاق الإسلامية المقررة للامتحان"] },
          ],
    },
    {
      id: isHigh ? "sec-rel-christian" : "ms-rel-christian",
      name: "التربية الدينية المسيحية",
      code: "دين مسيحي",
      accent: "text-indigo-700 dark:text-indigo-400",
      summary: isHigh
        ? "منهج الوزارة المقرر فقط — شرح الدروس، أسئلة الامتحانات، الفيديو، ومذكرة ليالي الامتحان."
        : "منهج الوزارة المقرر فقط — شرح الدروس، أسئلة الامتحانات، الفيديو، ومذكرة ليالي الامتحان.",
      units: isHigh
        ? [
            { id: "u1", title: "الوحدة الأولى: الكتاب المقدس والعقيدة", lessons: ["قانون الإيمان وأساسيات العقيدة", "دراسة في الأناجيل والرسائل", "المحبة والتسامح وبناء السلام المجتمعي"] },
            { id: "u2", title: "الوحدة الثانية: تاريخ الكنيسة والأخلاق", lessons: ["محطات مضيئة في تاريخ الكنيسة القبطية", "الأسرار الكنسية والصلوات اليومية", "القيم الأخلاقية والمسؤولية الاجتماعية"] },
          ]
        : [
            { id: "u1", title: "الوحدة الأولى: نصوص من الكتاب المقدس", lessons: ["أمثال السيد المسيح وتعاليمه", "المزامير والصلاة الربانية", "شخصيات مؤثرة في الكتاب المقدس"] },
            { id: "u2", title: "الوحدة الثانية: الكنيسة والحياة المسيحية", lessons: ["آداب الكنيسة والقداس والصوم", "الصدق والأمانة ومحبة القريب", "المواطنة والعمل الصالح"] },
          ],
    }
  );

  return base;
};

const INTERNATIONAL_EN_SUBJECTS = (isHigh: boolean): SubjectDef[] => [
  {
    id: "intl-math",
    name: isHigh ? "Mathematics (Algebra / Calculus / AP)" : "Mathematics",
    code: "MATH",
    accent: "text-nile-700 dark:text-emerald-400",
    summary: isHigh
      ? "Functions, Trigonometry, Calculus, Probability & Exam Problem Solving."
      : "Number Sense, Algebra, Geometry, Ratios & Data Analysis.",
    lang: "en",
    units: isHigh
      ? [
          { id: "u1", title: "Unit 1: Functions & Algebra", lessons: ["Quadratic & Polynomial Functions", "Logarithms & Exponential Models", "Trigonometric Identities"] },
          { id: "u2", title: "Unit 2: Calculus & Statistics", lessons: ["Limits & Continuity", "Derivatives & Applications", "Probability Distributions"] },
        ]
      : [
          { id: "u1", title: "Unit 1: Number & Algebra", lessons: ["Integers & Rational Numbers", "Linear Equations & Inequalities", "Ratios & Proportional Reasoning"] },
          { id: "u2", title: "Unit 2: Geometry & Data", lessons: ["Angles, Triangles & Circles", "Area, Perimeter & Volume", "Statistics & Graphs"] },
        ],
  },
  {
    id: "intl-eng",
    name: "English Language & Literature",
    code: "ENG",
    accent: "text-royal-700 dark:text-blue-400",
    summary: "Reading comprehension, literary analysis, grammar & academic essay writing.",
    lang: "en",
    units: [
      { id: "u1", title: "Unit 1: Analytical Reading", lessons: ["Central Idea & Textual Evidence", "Figurative Language & Tone", "Comparing Literary Texts"] },
      { id: "u2", title: "Unit 2: Writing & Rhetoric", lessons: ["Argumentative Essay Structure", "Grammar & Punctuation Precision", "Research Synthesis"] },
    ],
  },
  ...(isHigh
    ? [
        {
          id: "intl-phy",
          name: "Physics",
          code: "PHY",
          accent: "text-royal-700 dark:text-blue-400",
          summary: "Kinematics, Forces, Energy, Electricity, Waves & Modern Physics.",
          lang: "en" as CurriculumLang,
          units: [
            { id: "u1", title: "Unit 1: Mechanics", lessons: ["Vectors & Kinematics", "Newton's Laws of Motion", "Work, Energy & Momentum"] },
            { id: "u2", title: "Unit 2: Electricity & Waves", lessons: ["Ohm's Law & Circuits", "Wave Optics & Sound", "Electromagnetic Induction"] },
          ],
        },
        {
          id: "intl-chem",
          name: "Chemistry",
          code: "CHEM",
          accent: "text-brass-600 dark:text-amber-400",
          summary: "Atomic Structure, Stoichiometry, Bonding, Equilibrium & Organic Chemistry.",
          lang: "en" as CurriculumLang,
          units: [
            { id: "u1", title: "Unit 1: Structure & Stoichiometry", lessons: ["Atomic Models & Periodicity", "Chemical Bonding", "Moles & Balanced Equations"] },
            { id: "u2", title: "Unit 2: Reactions & Organic", lessons: ["Acids, Bases & pH", "Rates & Equilibrium", "Hydrocarbons & Functional Groups"] },
          ],
        },
        {
          id: "intl-bio",
          name: "Biology",
          code: "BIO",
          accent: "text-nile-700 dark:text-emerald-400",
          summary: "Cell Biology, Genetics, Human Physiology & Ecology.",
          lang: "en" as CurriculumLang,
          units: [
            { id: "u1", title: "Unit 1: Cells & Biochemistry", lessons: ["Macromolecules & Enzymes", "Cell Structure & Transport", "Cellular Respiration & Photosynthesis"] },
            { id: "u2", title: "Unit 2: Genetics & Systems", lessons: ["DNA Replication & Protein Synthesis", "Mendelian Genetics", "Human Body Systems"] },
          ],
        },
      ]
    : [
        {
          id: "intl-sci",
          name: "Combined Science",
          code: "SCI",
          accent: "text-brass-600 dark:text-amber-400",
          summary: "Core Biology, Chemistry, Physics & Scientific Inquiry.",
          lang: "en" as CurriculumLang,
          units: [
            { id: "u1", title: "Unit 1: Life & Matter", lessons: ["Cells & Living Organisms", "States of Matter & Mixtures", "Chemical Changes"] },
            { id: "u2", title: "Unit 2: Forces & Earth", lessons: ["Energy Transfers & Forces", "Electricity & Magnetism", "Earth & Space Systems"] },
          ],
        },
      ]),
  {
    id: "intl-ar",
    name: "Arabic (First / Foreign Language)",
    code: "عربي",
    accent: "text-slate-700 dark:text-slate-300",
    summary: "Arabic reading, grammar, conversation, and cultural texts.",
    lang: "ar",
    units: [
      { id: "u1", title: "الوحدة الأولى: الفهم والقراءة", lessons: ["تحليل النصوص العربية", "القواعد النحوية الأساسية", "التعبير والمحادثة اليومية"] },
    ],
  },
  {
    id: "intl-fr",
    name: "French (Modern Language)",
    code: "FR",
    accent: "text-royal-700 dark:text-blue-400",
    summary: "Grammar, everyday communication, listening & short essays.",
    lang: "fr",
    units: [
      { id: "u1", title: "Unité 1: Communication & Grammaire", lessons: ["Se présenter et décrire sa journée", "Les verbes au présent et passé composé", "Compréhension écrite"] },
    ],
  },
];

export function getSubjectsForStudent(countryId: CountryId, grade: string): SubjectDef[] {
  if (countryId === "french") {
    return [
      {
        id: "fr-math",
        name: "Mathématiques",
        code: "MATH",
        accent: "text-royal-700 dark:text-blue-400",
        summary: "Algèbre, géométrie, fonctions et probabilités.",
        lang: "fr",
        units: [
          { id: "fm1", title: "Nombres & Algèbre", lessons: ["Équations du premier degré", "Les fractions et calculs", "Fonctions linéaires et affines"] },
          { id: "fm2", title: "Géométrie", lessons: ["Théorème de Pythagore", "Théorème de Thalès", "Aires et volumes"] },
        ],
      },
      {
        id: "fr-lit",
        name: "Français",
        code: "FR",
        accent: "text-emerald-700 dark:text-emerald-400",
        summary: "Grammaire, conjugaison, compréhension et rédaction.",
        lang: "fr",
        units: [
          { id: "fl1", title: "Langue & Grammaire", lessons: ["Les temps du récit", "Les figures de style", "La phrase complexe"] },
          { id: "fl2", title: "Expression écrite", lessons: ["Écrire un résumé", "L'argumentation"] },
        ],
      },
      {
        id: "fr-sci",
        name: "Sciences (Physique & SVT)",
        code: "SCI",
        accent: "text-amber-700 dark:text-amber-400",
        summary: "Physique-chimie, biologie et méthode scientifique.",
        lang: "fr",
        units: [
          { id: "fs1", title: "Physique-Chimie", lessons: ["Forces et mouvement", "Électricité et circuits", "Les états de la matière"] },
          { id: "fs2", title: "SVT", lessons: ["La cellule vivante", "La photosynthèse"] },
        ],
      },
      {
        id: "fr-hg",
        name: "Histoire-Géographie",
        code: "HG",
        accent: "text-teal-700 dark:text-teal-400",
        summary: "Grands repères historiques et géographie du monde.",
        lang: "fr",
        units: [
          { id: "fh1", title: "Histoire", lessons: ["L'Égypte antique", "La Révolution industrielle"] },
          { id: "fh2", title: "Géographie", lessons: ["Climat et continents", "Développement durable"] },
        ],
      },
    ];
  }

  const isIntl = countryId === "american" || countryId === "british" || countryId === "international";
  if (isIntl) {
    const isHigh = /9|10|11|12|13|High|IGCSE|AS Level|A Level|DP/i.test(grade);
    return INTERNATIONAL_EN_SUBJECTS(isHigh);
  }

  if (isLiteracyGrade(grade)) {
    return LITERACY_SUBJECTS;
  }
  if (isKindergartenGrade(grade)) {
    return KG_AR_SUBJECTS;
  }  if (countryId === "egypt") {
    // 1. الابتدائي (أول - ثاني - ثالث)
    if (grade.includes("الأول الابتدائي") || grade.includes("الثاني الابتدائي") || grade.includes("الثالث الابتدائي")) {
      return [
        { id: "p13-ar", name: "اللغة العربية (تواصل)", code: "عربي", accent: "text-royal-700", summary: "المنهج الجديد", units: [
          { id: "u1", title: "المحور الأول: من أكون؟", lessons: ["أدواتي الشخصية والنظافة", "الغذاء الصحي والرياضة", "الأساليب والتراكيب (الضمائر والمدود)"] },
          { id: "u2", title: "المحور الثاني: العالم من حولي", lessons: ["الكوكب الذي نعيش عليه", "المحافظة على البيئة والموارد", "التعبير الكتابي وقراءة القصص"] }
        ]},
        { id: "p13-math", name: "الرياضيات", code: "رياضة", accent: "text-amber-700", summary: "الحساب والهندسة", units: [
          { id: "u1", title: "الأعداد والعمليات", lessons: ["الأعداد والقيمة المكانية", "الجمع والطرح بإعادة التجميع", "الضرب والقسمة والكسور البسيطة"] },
          { id: "u2", title: "القياس والهندسة", lessons: ["قياس الأطوال والكتلة والوقت", "الأشكال الهندسية والمحيط والمساحة"] }
        ]},
        { id: "p13-en", name: "اللغة الإنجليزية (Connect)", code: "EN", accent: "text-indigo-700", lang: "en", summary: "Connect Primary", units: [
          { id: "u1", title: "Units 1 - 6", lessons: ["Unit 1: Feeling Good & My Body", "Unit 2: Family & Friends", "Unit 3: At School", "Unit 4: Animals & Habitats", "Unit 5: Weather & Seasons", "Unit 6: Food & Healthy Habits"] }
        ]},
        { id: "p13-disc", name: "اكتشف والتربية الدينية", code: "اكتشف", accent: "text-emerald-700", summary: "متعدد التخصصات والدين", units: [
          { id: "u1", title: "اكتشف والدين", lessons: ["الحواس الخمس وصحة الجسم", "دورة الماء والموارد الطبيعية", "أركان الإسلام والإيمان والوضوء والصلاة"] }
        ]}
      ];
    }

    // 2. الابتدائي (رابع - خامس - سادس)
    if (grade.includes("الرابع الابتدائي") || grade.includes("الخامس الابتدائي") || grade.includes("السادس الابتدائي")) {
      return [
        { id: "p46-ar", name: "اللغة العربية", code: "عربي", accent: "text-royal-700", summary: "المنهج المطور", units: [
          { id: "u1", title: "المحور الأول: اكتشف ذاتي", lessons: ["نصوص الاستماع والقراءة المتحررة", "القواعد النحوية: الجملة الاسمية والفعلية وعلامات الإعراب", "القواعد الإملائية والتعبير الكتابي"] },
          { id: "u2", title: "المحور الثاني: علاقاتي مع الآخرين", lessons: ["النصوص الشعرية وتحليل المفردات", "الأسماء الخمسة وأنواع الخبر والنكرة والمعرفة", "كتابة السيرة والرسائل والمقالات"] }
        ]},
        { id: "p46-math", name: "الرياضيات", code: "رياضة", accent: "text-amber-700", summary: "الأعداد والهندسة", units: [
          { id: "u1", title: "الأعداد والجبر", lessons: ["الأعداد الكبيرة والكسور العشرية والاعتيادية", "العوامل والمضاعفات (ع.م.أ و م.م.أ)", "النسبة والتناسب والمعدل والمعادلات"] },
          { id: "u2", title: "الهندسة والإحصاء", lessons: ["المحيط والمساحة والحجم", "المستوى الإحداثي والبيانات الإحصائية"] }
        ]},
        { id: "p46-sci", name: "العلوم", code: "علوم", accent: "text-emerald-700", summary: "الأنظمة الحية والطاقة", units: [
          { id: "u1", title: "الأنظمة الحية والخلية", lessons: ["التكيف والبقاء والأجهزة الحيوية", "الخلية كنظام وبناء الكائن الحي"] },
          { id: "u2", title: "المادة والطاقة", lessons: ["حالات المادة وتحولاتها", "انتقال الحرارة والطاقة والكهرباء والمغناطيسية"] }
        ]},
        { id: "p46-soc", name: "الدراسات الاجتماعية", code: "دراسات", accent: "text-teal-700", summary: "الجغرافيا والتاريخ", units: [
          { id: "u1", title: "الجغرافيا", lessons: ["الموقع الجغرافي ومظاهر السطح والمناخ", "الموارد المائية والمعدنية ومصادر الطاقة"] },
          { id: "u2", title: "التاريخ", lessons: ["الحضارة المصرية القديمة والتراث الثقافي", "تاريخ الوطن العربي والحضارة الإسلامية"] }
        ]},
        { id: "p46-en", name: "اللغة الإنجليزية (Connect)", code: "EN", accent: "text-indigo-700", lang: "en", summary: "Connect Primary 4-6", units: [
          { id: "u1", title: "Units 1 - 6", lessons: ["Unit 1: Green Cities", "Unit 2: We Are All Different", "Unit 3: Vacation Plans", "Unit 4: Celebrate Good Times", "Unit 5: Amazing Journeys", "Unit 6: Taking Care of Our World"] }
        ]},
        { id: "p46-ict", name: "تكنولوجيا المعلومات (ICT)", code: "ICT", accent: "text-cyan-700", summary: "التكنولوجيا والأمن الرقمي", units: [
          { id: "u1", title: "المواطنة الرقمية والشبكات", lessons: ["أدوات التكنولوجيا الحديثة والشبكات", "الأمان الرقمي وحماية البيانات", "أساسيات البحث والبرمجة البسيطة"] }
        ]}
      ];
    }

    // 3. الصف الأول الإعدادي (المطور 2027)
    if (grade.includes("الأول الإعدادي")) {
      return [
        { id: "p1-sci", name: "العلوم المتكاملة", code: "علوم", accent: "text-emerald-700", summary: "المنهج المطور", units: [
          { id: "u1", title: "الوحدة الأولى: المادة", lessons: ["تركيب الذرة والجدول الدوري الحديث", "الروابط الكيميائية والصيغ"] },
          { id: "u2", title: "الوحدة الثانية: مجالات القوى", lessons: ["القوى الكهربية والمغناطيسية وقوة الجاذبية"] },
          { id: "u3", title: "الوحدة الثالثة: الكائنات الحية", lessons: ["الخلية والحياة والتكاثر في الكائنات الحية"] }
        ]},
        { id: "p1-ar", name: "اللغة العربية", code: "عربي", accent: "text-royal-700", summary: "المنهج المطور", units: [
          { id: "u1", title: "النصوص والنحو", lessons: ["نصوص الاستماع والقراءة المتحررة", "همزة القطع وألف الوصل", "أنواع الخبر والضمائر", "الأفعال الصحيحة والمعتلة"] }
        ]},
        { id: "p1-math", name: "الرياضيات", code: "رياضة", accent: "text-amber-700", summary: "الجبر والهندسة", units: [
          { id: "u1", title: "الأعداد والجبر والهندسة", lessons: ["التناسب وتطبيقاته والنسبة المئوية", "الأعداد النسبية والعمليات عليها", "الحدود والمقادير الجبرية", "العلاقات بين الزوايا والتوازي والمثلث"] }
        ]},
        { id: "p1-soc", name: "الدراسات الاجتماعية", code: "دراسات", accent: "text-teal-700", summary: "جغرافيا وتاريخ أفريقيا", units: [
          { id: "u1", title: "أفريقيا وحضاراتها", lessons: ["الموقع الجغرافي لقارة أفريقيا وتضاريسها", "الحضارة المصرية القديمة وعلاقتها بأفريقيا", "النظم البيئية والمناخية في أفريقيا"] }
        ]},
        { id: "p1-en", name: "اللغة الإنجليزية (New Hello)", code: "EN", accent: "text-indigo-700", lang: "en", summary: "New Hello Prep 1", units: [
          { id: "u1", title: "Units 1 - 6", lessons: ["Unit 1: A Great Summer", "Unit 2: My Network", "Unit 3: My Time", "Unit 4: Digital Life", "Unit 5: In Nature", "Unit 6: Food for Thought"] }
        ]}
      ];
    }

    // 4. الصف الثاني الإعدادي (المطور 2027)
    if (grade.includes("الثاني الإعدادي")) {
      return [
        { id: "p2-sci", name: "العلوم", code: "علوم", accent: "text-emerald-700", summary: "المنهج المطور", units: [
          { id: "u1", title: "دورية العناصر والغلاف الجوي", lessons: ["محاولات تصنيف العناصر وتدرج خواصها", "المجموعات الرئيسية بالجدول الدوري والماء", "طبقات الغلاف الجوي وحماية كوكب الأرض والحفريات"] }
        ]},
        { id: "p2-ar", name: "اللغة العربية", code: "عربي", accent: "text-royal-700", summary: "النصوص والنحو", units: [
          { id: "u1", title: "القراءة والنصوص والنحو", lessons: ["المعرب والمبني من الأسماء والأفعال", "النعت والحال والعطف والتوكيد", "نصوص مختارة وقصة كفاح شعب مصر"] }
        ]},
        { id: "p2-math", name: "الرياضيات", code: "رياضة", accent: "text-amber-700", summary: "الجبر والهندسة", units: [
          { id: "u1", title: "الأعداد الحقيقية والهندسة", lessons: ["الجذر التربيعي والتكعيبي والأعداد الحقيقية", "الفترات والعمليات على الأعداد الحقيقية", "متوسطات المثلث والمثلث المتساوي الساقين والتباين"] }
        ]},
        { id: "p2-soc", name: "الدراسات الاجتماعية", code: "دراسات", accent: "text-teal-700", summary: "الوطن العربي والتاريخ الإسلامي", units: [
          { id: "u1", title: "الوطن العربي والتاريخ الإسلامي", lessons: ["موقع الوطن العربي وتضاريسه ومناخه", "حياة الرسول ﷺ وبناء الدولة الإسلامية", "الخلفاء الراشدون والفتوحات الإسلامية"] }
        ]},
        { id: "p2-en", name: "اللغة الإنجليزية (New Hello)", code: "EN", accent: "text-indigo-700", lang: "en", summary: "New Hello Prep 2", units: [
          { id: "u1", title: "Units 1 - 6", lessons: ["Unit 1: Coming Home", "Unit 2: How Are You Feeling?", "Unit 3: Great Jobs", "Unit 4: Into the Past", "Unit 5: Helping You, Helping Me", "Unit 6: Different Environments"] }
        ]}
      ];
    }

    // 5. الصف الثالث الإعدادي (المنهج الجديد 2027)
    if (grade.includes("الثالث الإعدادي")) {
      return [
        { id: "p3-sci", name: "العلوم", code: "علوم", accent: "text-emerald-700", summary: "المنهج الجديد 2027", units: [
          { id: "u1", title: "الوحدة الأولى: التفاعلات الكيميائية وآثارها البيئية", lessons: ["أنواع التفاعلات الكيميائية", "الاحتراق والتلوث البيئي والتدخين"] },
          { id: "u2", title: "الوحدة الثانية: الكهربية والمغناطيسية", lessons: ["التيار الكهربي والدوائر الكهربية", "القوى الكهربية والمغناطيسية"] },
          { id: "u3", title: "الوحدة الثالثة: الوراثة وتنوع الكائنات الحية", lessons: ["الوراثة وتنوع الصفات", "الانتخاب الطبيعي والاصطناعي"] },
          { id: "u4", title: "الوحدة الرابعة: تاريخ الأرض", lessons: ["السجل الحفري", "الأزمنة الجيولوجية"] }
        ]},
        { id: "p3-ar", name: "اللغة العربية", code: "عربي", accent: "text-royal-700", summary: "المنهج الرسمي", units: [
          { id: "u1", title: "القراءة والنصوص", lessons: ["قصة أثر", "سميرة موسى", "عباد الرحمن", "كن جميلاً", "آيات العلم"] },
          { id: "u2", title: "النحو المقرر", lessons: ["المنادى وأنواعه", "البدل وأنواعه", "أسلوبا المدح والذم", "الممنوع من الصرف"] }
        ]},
        { id: "p3-math", name: "الرياضيات", code: "رياضة", accent: "text-amber-700", summary: "الجبر والهندسة", units: [
          { id: "u1", title: "الجبر والإحصاء", lessons: ["حاصل الضرب الديكارتي", "العلاقات والدوال", "النسبة والتناسب", "التشتت"] },
          { id: "u2", title: "حساب المثلثات والهندسة", lessons: ["النسب المثلثية للزاوية الحادة", "البعد بين نقطتين", "إحداثيا منتصف قطعة", "ميل الخط المستقيم"] }        ]},
        { id: "p3-soc", name: "الدراسات الاجتماعية", code: "دراسات", accent: "text-teal-700", summary: "الجغرافيا والتاريخ", units: [
          { id: "u1", title: "الجغرافيا", lessons: ["قارات العالم", "تضاريس العالم", "المناخ والنبات الطبيعي", "السلالات وتوزيع السكان"] },
          { id: "u2", title: "التاريخ", lessons: ["مصر بين المماليك والعثمانيين", "الحملة الفرنسية", "محمد علي", "الثورة العرابية والاحتلال البريطاني"] }
        ]},
        { id: "p3-en", name: "اللغة الإنجليزية (New Hello)", code: "EN", accent: "text-indigo-700", lang: "en", summary: "New Hello Prep 3", units: [
          { id: "u1", title: "Units 1 - 6", lessons: ["Unit 1: Around Town", "Unit 2: Let's Go Shopping", "Unit 3: My Community", "Unit 4: Have You Ever Travelled by Plane?", "Unit 5: Young Role Models", "Unit 6: What's Wrong?"] }
        ]}
      ];
    }

    // 6. المرحلة الثانوية (الأول والثاني والثالث الثانوي - المطور 2027)
    if (grade.includes("الثانوي")) {
      return [
        { id: "s-ar", name: "اللغة العربية", code: "عربي", accent: "text-royal-700", summary: "النحو والبلاغة والأدب", units: [
          { id: "u1", title: "النحو والبلاغة", lessons: ["الأفعال الناقصة والتامة وأفعال المقاربة والرجاء والشروع", "المشتقات وإعمالها والمصادر والأسماء المقصورة والمنقوصة والممدودة", "علم البيان (التشبيه والاستعارة والكناية والمجاز)", "علم البديع وعلم المعاني"] },
          { id: "u2", title: "الأدب والنصوص المتحررة", lessons: ["تطور الشعر العربي والمدارس الأدبية الحديثة", "النثر الفني (الخطبة، المقال، الرواية، المسرحية)"] }
        ]},
        { id: "s-en", name: "اللغة الإنجليزية", code: "EN", accent: "text-indigo-700", lang: "en", summary: "Secondary English", units: [
          { id: "u1", title: "Grammar & Skills", lessons: ["Past Tenses & Present Perfect", "Future Forms & Modal Verbs", "Passive Voice & Reported Speech", "Relative Clauses, Conditionals & Essay Writing"] }
        ]},
        { id: "s-math", name: "الرياضيات (البحتة والتطبيقية)", code: "رياضة", accent: "text-amber-700", summary: "الجبر والتفاضل والهندسة والميكانيكا", units: [
          { id: "u1", title: "الرياضيات البحتة", lessons: ["الدوال الحقيقية والأسية واللوغاريتمية", "النهايات والاشتقاق والتفاضل والتكامل", "حساب المثلثات والهندسة التحليلية والفراغية"] },
          { id: "u2", title: "الرياضيات التطبيقية", lessons: ["الاستاتيكا (توازن القوى والعزوم)", "الديناميكا (الحركة وقوانين نيوتن)"] }
        ]},
        { id: "s-sci", name: "العلوم المتكاملة / الفيزياء والكيمياء والأحياء", code: "علوم", accent: "text-emerald-700", summary: "المواد العلمية", units: [
          { id: "u1", title: "العلوم المتكاملة والفيزياء", lessons: ["النظام البيئي المائي والغلاف الجوي", "الكميات الفيزيائية والحركة والقوى والطاقة", "الكهربية التيارية والمغناطيسية والفيزياء الحديثة"] },
          { id: "u2", title: "الكيمياء والأحياء", lessons: ["بنية الذرة والجدول الدوري والروابط الكيميائية", "الكيمياء الكمية والحرارية والعضوية", "تركيب الخلية والوراثة والبيولوجيا الجزيئية (DNA)"] }
        ]},
        { id: "s-art", name: "التاريخ والجغرافيا والفلسفة", code: "أدبي", accent: "text-teal-700", summary: "المواد الأدبية", units: [
          { id: "u1", title: "التاريخ والجغرافيا", lessons: ["حضارة مصر والعالم القديم وتاريخ مصر الحديث", "جغرافيا مصر والوطن العربي والجغرافيا السياسية"] },
          { id: "u2", title: "الفلسفة والمنطق وعلم النفس", lessons: ["مبادئ التفكير الفلسفي والمنطقي", "مدخل إلى علم النفس والاجتماع"] }
        ]}
      ];
    }
  }


  if (grade.includes("الثانوي") || grade.includes("التوجيهي") || grade.includes("البكالوريا") || grade.includes("الثالث عشر") || grade.includes("الثاني عشر") || grade.includes("الحادي عشر") || grade.includes("العاشر")) {
    return ARAB_MIDDLE_SEC_SUBJECTS(countryId, true);
  }
  if (grade.includes("الإعدادي") || grade.includes("المتوسط") || grade.includes("السابع") || grade.includes("الثامن") || grade.includes("التاسع")) {
    return ARAB_MIDDLE_SEC_SUBJECTS(countryId, false);
  }
  return ARAB_PRIMARY_SUBJECTS(countryId);
}

// Backward-compat wrapper
export function getSubjectsForGrade(grade: string): SubjectDef[] {
  return getSubjectsForStudent("egypt", grade);
}

export const QUICK_CHALLENGE_BANK: QuizQuestion[] = [
  {
    question: "أي كوكب في المجموعة الشمسية يُعرف باسم الكوكب الأحمر؟",
    options: ["الزهرة", "المريخ", "المشتري", "عطارد"],
    correctIndex: 1,
    explanation: "المريخ لونه مائل للحمرة بسبب وجود أكاسيد الحديد في تربته.",
  },
  {
    question: "في الجملة: «ذاكرَ الطالبُ الدرسَ بتركيز»، ما إعراب كلمة (الطالبُ)؟",
    options: ["مفعول به منصوب", "فاعل مرفوع بالضمة", "خبر مرفوع بالضمة", "مبتدأ مرفوع"],
    correctIndex: 1,
    explanation: "نسأل مين اللي ذاكر؟ الطالب! إذن الطالب فاعل مرفوع وعلامة رفعه الضمة.",
  },
  {
    question: "إذا كان محيط مربع يساوي 24 سم، فكم يكون طول ضلعه الواحد؟",
    options: ["4 سم", "6 سم", "8 سم", "12 سم"],
    correctIndex: 1,
    explanation: "محيط المربع = طول الضلع × 4، يبقى الضلع = 24 ÷ 4 = 6 سم.",
  },
  {
    question: "الغاز الذي تحتاجه النباتات الخضراء للقيام بعملية البناء الضوئي هو:",
    options: ["الأكسجين", "النيتروجين", "ثاني أكسيد الكربون", "الهيدروجين"],
    correctIndex: 2,
    explanation: "النبات بياخد ثاني أكسيد الكربون وضوء الشمس والمية عشان يصنع غذاءه ويطلع أكسجين.",
  },
  {
    question: "Choose the correct word: She ___ to school every morning.",
    options: ["go", "goes", "going", "gone"],
    correctIndex: 1,
    explanation: "في المضارع البسيط مع (He / She / It) بنضيف للفعل s أو es، عشان كده الإجابة goes.",
  },
  {
    question: "أطول أنهار العالم ويمر في قلب مصر من الجنوب إلى الشمال هو:",
    options: ["نهر النيل", "نهر الفرات", "نهر دجلة", "نهر الأمازون"],
    correctIndex: 0,
    explanation: "نهر النيل هو شريان الحياة في مصر وأطول أنهار العالم.",
  },
  {
    question: "وحدة قياس القوة في النظام الدولي للوحدات (SI) هي:",
    options: ["الجول", "الوات", "النيوتن", "الأوم"],
    correctIndex: 2,
    explanation: "القوة تُقاس بوحدة النيوتن نسبة إلى العالم إسحاق نيوتن.",
  },
  {
    question: "ما هو ناتج العملية: 15 × 4 − 10 ؟",
    options: ["40", "50", "55", "60"],
    correctIndex: 1,
    explanation: "بنضرب الأول (15 × 4 = 60)، وبعدين نطرح 10، يطلع الناتج 50.",
  },
  {
    question: "أي من الكلمات الآتية تُعد جمع تكسير؟",
    options: ["المعلمون", "الطالبات", "الكتب", "المهندسين"],
    correctIndex: 2,
    explanation: "كلمة (الكتب) جمع تكسير لأن شكل المفرد (كتاب) اتغير عند الجمع.",
  },
  {
    question: "تحوّل المادة من الحالة السائلة إلى الحالة الغازية بالتسخين يُسمى:",
    options: ["التجمد", "التكثف", "التبخر", "الانصهار"],
    correctIndex: 2,
    explanation: "لما المية تسخن وتتحول لبخار، دي عملية التبخر.",
  },
];

export const MEMORY_PAIRS = [
  { id: "m1", a: "الفاعل", b: "مرفوع دائماً" },
  { id: "m2", a: "مساحة المربع", b: "الضلع × نفسه" },
  { id: "m3", a: "القوة", b: "النيوتن" },
  { id: "m4", a: "البناء الضوئي", b: "غاز CO₂" },
  { id: "m5", a: "أطول نهر", b: "نهر النيل" },
  { id: "m6", a: "He / She / It", b: "Verb + s" },
];

export interface RewardItemDef {
  id: string;
  title: string;
  cost: number;
  note: string;
  emoji: string;
  accent: string;
}

export const REWARD_ITEMS: RewardItemDef[] = [
  {
    id: "r_card",
    title: "كارت شحن موبايل 25 جنيه",
    cost: 500,
    note: "مكافأة التفوق الكبرى للمجتهدين",
    emoji: "🎁",
    accent: "from-rose-400 to-orange-500",
  },
  {
    id: "r_kit",
    title: "مجموعة أدوات مدرسية",
    cost: 350,
    note: "هدف تحفيزي رائع مع كود استلام مميز",
    emoji: "🎨",
    accent: "from-emerald-400 to-teal-600",
  },
  {
    id: "r_story",
    title: "قصة مصورة مجانية",
    cost: 200,
    note: "كود هدية تحفيزي لقراءة قصة ممتعة",
    emoji: "📚",
    accent: "from-sky-400 to-blue-600",
  },
  {
    id: "r_badge",
    title: "شارة بطل أسبوع على حسابك",
    cost: 100,
    note: "تُضاف فوراً لملفك + شهادة تفوق باسمك",
    emoji: "⭐",
    accent: "from-amber-400 to-yellow-500",
  },
];

export const MILLIONAIRE_PRIZES = [
  "100",
  "200",
  "300",
  "500",
  "1,000",
  "2,000",
  "4,000",
  "8,000",
  "16,000",
  "32,000",
  "64,000",
  "125,000",
  "250,000",
  "500,000",
  "1,000,000",
];

export const MILLIONAIRE_BANK: QuizQuestion[] = [
  { question: "ما هو أسرع حيوان بري على وجه الأرض؟", options: ["الأسد", "الفهد (الشيتا)", "النمر", "الغزال"], correctIndex: 1, explanation: "الفهد تبلغ سرعته نحو 110 كم في الساعة لمسافات قصيرة." },
  { question: "كم عدد قارات العالم؟", options: ["5 قارات", "6 قارات", "7 قارات", "8 قارات"], correctIndex: 2, explanation: "قارات العالم سبع: آسيا وأفريقيا وأوروبا وأمريكا الشمالية والجنوبية وأستراليا والقارة القطبية الجنوبية." },
  { question: "ما هي أكبر محيطات الكرة الأرضية؟", options: ["المحيط الأطلسي", "المحيط الهندي", "المحيط الهادئ", "المحيط المتجمد"], correctIndex: 2, explanation: "المحيط الهادئ هو الأكبر والأعمق على سطح الأرض." },
  { question: "أين توجد أهرامات الجيزة وأبو الهول؟", options: ["الأقصر", "أسوان", "الجيزة بمصر", "الفيوم"], correctIndex: 2, explanation: "تقع أهرامات خوفو وخفرع ومنقرع في هضبة الجيزة بمصر." },
  { question: "ما هو العنصر الكيميائي الذي رمزه O؟", options: ["الذهب", "الأكسجين", "الفضة", "الحديد"], correctIndex: 1, explanation: "الأكسجين رمزه O وهو ضروري لتنفس الكائنات الحية." },
  { question: "من هو العالم المسلم الملقّب بمؤسس علم البصريات؟", options: ["ابن سينا", "الحسن بن الهيثم", "الخوارزمي", "ابن النفيس"], correctIndex: 1, explanation: "الحسن بن الهيثم مؤلف كتاب المناظر وأسس المنهج التجريبي في البصريات." },
  { question: "ما هي عاصمة المملكة العربية السعودية؟", options: ["جدة", "مكة المكرمة", "الرياض", "الدمام"], correctIndex: 2, explanation: "الرياض هي عاصمة المملكة العربية السعودية وأكبر مدنها." },
  { question: "كم عدد أضلاع الشكل السداسي؟", options: ["5 أضلاع", "6 أضلاع", "7 أضلاع", "8 أضلاع"], correctIndex: 1, explanation: "الشكل السداسي يتكون من 6 أضلاع و6 زوايا." },
  { question: "ما هو العضو المسؤول عن ضخ الدم إلى جميع أجزاء الجسم؟", options: ["الرئتان", "المعدة", "القلب", "الكبد"], correctIndex: 2, explanation: "القلب عضلة قوية تعمل كمضخة مستمرة للدم عبر الأوعية الدموية." },
  { question: "في أي عام افتُتحت قناة السويس للملاحة الدولية لأول مرة؟", options: ["1859", "1869", "1882", "1956"], correctIndex: 1, explanation: "افتُتحت قناة السويس رسمياً في نوفمبر عام 1869." },
  { question: "ما هو أكبر كوكب في المجموعة الشمسية؟", options: ["زحل", "المريخ", "المشتري", "نبتون"], correctIndex: 2, explanation: "المشتري هو أضخم كواكب المجموعة الشمسية." },
  { question: "من هو أول من اكتشف الدورة الدموية الصغرى في الإنسان؟", options: ["ابن النفيس", "الرازي", "جابر بن حيان", "أبو بكر الكرخي"], correctIndex: 0, explanation: "العالم العربي ابن النفيس اكتشف الدورة الدموية الرئوية الصغرى." },
  { question: "أي غاز يُشكّل النسبة الأكبر من الغلاف الجوي للأرض (حوالي 78%)؟", options: ["الأكسجين", "النيتروجين", "ثاني أكسيد الكربون", "الأرجون"], correctIndex: 1, explanation: "النيتروجين يشكل نحو 78% من هواء الغلاف الجوي." },
  { question: "ما هو الاسم القديم لمدينة إسطنبول؟", options: ["قرطاج", "القسطنطينية", "الأندلس", "طروادة"], correctIndex: 1, explanation: "كانت تُعرف قديماً باسم القسطنطينية." },
  { question: "ما هو النهر الذي يعبر معظم دول أوروبا ويصب في البحر الأسود؟", options: ["الدانوب", "الراين", "السين", "التايمز"], correctIndex: 0, explanation: "نهر الدانوب ثاني أطول أنهار أوروبا ويعبر 10 دول." },
];

export const WORD_RACE_BANK: { clue: string; answer: string; options: string[] }[] = [
  { clue: "مرادف كلمة «المثابرة»", answer: "الاستمرار والصبر", options: ["التسرع", "الاستمرار والصبر", "التراجع", "الراحة"] },
  { clue: "مضاد كلمة «التواضع»", answer: "التكبّر", options: ["الهدوء", "الكرم", "التكبّر", "الصدق"] },
  { clue: "معنى كلمة «اليقين»", answer: "التأكد التام", options: ["الشك", "التأكد التام", "النسيان", "الظن"] },
  { clue: "جمع كلمة «عالم» (صاحب العلم)", answer: "علماء", options: ["عوالم", "علماء", "علوم", "معالم"] },
  { clue: "Opposite of 'Ancient'", answer: "Modern", options: ["Old", "Modern", "Heavy", "Quiet"] },
  { clue: "مرادف كلمة «الابتكار»", answer: "الإبداع والتجديد", options: ["التقليد", "الإبداع والتجديد", "التأجيل", "الانتظار"] },
  { clue: "مفرد كلمة «مبادئ»", answer: "مبدأ", options: ["مبادرة", "مبدأ", "بداية", "مبدع"] },
  { clue: "Synonym of 'Brilliant'", answer: "Smart", options: ["Tired", "Smart", "Slow", "Weak"] },
];

export const RIDDLES_BANK: { riddle: string; clue: string; answer: string; options: string[] }[] = [
  { riddle: "ما هو الشيء الذي كلما أخذت منه كبر؟", clue: "تراه في الأرض عند الحفر", answer: "الحفرة", options: ["الجبل", "الحفرة", "السحابة", "النهر"] },
  { riddle: "له أسنان ولا يعض، ما هو؟", clue: "تستخدمه كل صباح لترتيب شعرك", answer: "المشط", options: ["المنشار", "المشط", "الساعة", "الكتاب"] },
  { riddle: "يمشي بلا قدمين ويدخل الأذنين، ما هو؟", clue: "تسمعه الآن من المعلم!", answer: "الصوت", options: ["الهواء", "الصوت", "الضوء", "الظل"] },
  { riddle: "يقرصك ولا تراه، ما هو؟", clue: "تشعر به وقت تأخر الطعام", answer: "الجوع", options: ["النحل", "البرد", "الجوع", "الريح"] },
  { riddle: "ترى فيه نفسك دائماً لكن ليس له عينان، ما هو؟", clue: "موجود في كل بيت", answer: "المرآة", options: ["القمر", "المرآة", "الشباك", "الهاتف"] },
  { riddle: "يزداد ولا ينقص أبداً، ما هو؟", clue: "تحتفل به كل سنة", answer: "العمر", options: ["المال", "الوزن", "العمر", "الطول"] },
];

export const TRUE_FALSE_BANK: { statement: string; isTrue: boolean; explanation: string }[] = [
  { statement: "تدور الأرض حول الشمس مرة كل 365 يوماً وربع اليوم تقريباً.", isTrue: true, explanation: "صحيح! وهذا يسبب تعاقب الفصول الأربعة." },
  { statement: "الحوت من الأسماك وليس من الثدييات.", isTrue: false, explanation: "خطأ! الحوت من الثدييات لأنه يلد ويرضع صغاره ويتنفس الهواء." },
  { statement: "يغلي الماء النقي عند درجة 100 مئوية عند مستوى سطح البحر.", isTrue: true, explanation: "صحيح تماماً!" },
  { statement: "العدد 1 هو عدد أولي.", isTrue: false, explanation: "خطأ! العدد الأولي له عاملان مختلفان فقط، أما 1 فله عامل واحد." },
  { statement: "الشمس نجم متوسط الحجم في مجرة درب التبانة.", isTrue: true, explanation: "صحيح! الشمس أقرب النجوم إلينا." },
  { statement: "صوت الرعد يصل قبل ضوء البرق لأن الصوت أسرع من الضوء.", isTrue: false, explanation: "خطأ! الضوء أسرع بكثير من الصوت، لذا نرى البرق أولاً." },
  { statement: "تتكوّن اللغة العربية من 28 حرفاً هجائياً.", isTrue: true, explanation: "صحيح! من الألف إلى الياء." },
  { statement: "مجموع زوايا المثلث الداخلية يساوي 360 درجة.", isTrue: false, explanation: "خطأ! مجموع زوايا المثلث 180 درجة فقط." },
];
