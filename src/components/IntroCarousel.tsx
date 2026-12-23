import { useState } from "react";
import { ChevronLeft, ChevronRight, GraduationCap, PhoneCall, Trophy } from "lucide-react";
import SocialLinks from "./SocialLinks";

interface IntroCarouselProps {
  onStart: () => void;
}

const SLIDES = [
  {
    id: 0,
    image: "/src/assets/images/intro_curricula_world_1797804453117.jpg",
    title: "أهلاً بيك في المنقذ الدراسي الذكي 🎓 - معاك في كل مناهج مصر والوطن العربي والعالم!",
    subtitle:
      "مصر، السعودية، الإمارات، الكويت، الأردن، والمناهج الأمريكية والبريطانية والدولية — كل الصفوف والمواد والشرح والمذكرات جاهزة باسمك.",
    gradient: "from-royal-800 via-royal-700 to-teal-600",
    badge: "الخطوة 1 من 3",
    Icon: GraduationCap,
  },
  {
    id: 1,
    image: "/src/assets/images/intro_ai_magic_1797804453747.jpg",
    title: "رن على المستر 📞، وادخل آلة الزمن ⏳، واسمع دروسك راب 🎤!",
    subtitle:
      "مكالمة تليفون حقيقية بصوت معلم مصري راجل دافئ يجاوبك فوراً بالعامية المصرية، ومحاكاة حية مع شخصيات التاريخ والعلوم.",
    gradient: "from-[#0f172a] via-royal-800 to-emerald-700",
    badge: "الخطوة 2 من 3",
    Icon: PhoneCall,
  },
  {
    id: 2,
    image: "/src/assets/images/intro_games_trophy_1797804454238.jpg",
    title: "العب، نافس صحابك، وامتحن امتحانات لا نهائية واكسب شهادات تفوق 🏆!",
    subtitle:
      "7 ألعاب تعليمية حماسية، مسابقة يومية ولوحة شرف، تحدي أصحابك، وامتحانات شاملة ولا نهائية عمرها ما تتكرر!",
    gradient: "from-orange-500 via-amber-500 to-royal-700",
    badge: "الخطوة 3 من 3",
    Icon: Trophy,
  },
];

export default function IntroCarousel({ onStart }: IntroCarouselProps) {
  const [screen, setScreen] = useState<"welcome" | "slides">("welcome");
  const [index, setIndex] = useState(0);
  const current = SLIDES[index];
  const isLast = index === SLIDES.length - 1;
  const SlideIcon = current.Icon;

  const goNext = () => {
    if (isLast) {
      onStart();
    } else {
      setIndex((i) => Math.min(SLIDES.length - 1, i + 1));
    }
  };

  const goPrev = () => {
    if (index === 0) {
      setScreen("welcome");
    } else {
      setIndex((i) => Math.max(0, i - 1));
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-b from-sky-50 via-white to-blue-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex flex-col">
      {/* Top Bar */}
      <header className="w-full bg-linear-to-l from-royal-900 via-royal-700 to-teal-700 text-white shadow-md">
        <div className="max-w-5xl mx-auto px-5 h-15 flex items-center justify-between gap-4">
          <span className="font-display font-extrabold text-lg sm:text-xl whitespace-nowrap">
            المُنقذ الدراسي الذكي
          </span>
          <span className="text-xs sm:text-sm font-bold text-amber-300 whitespace-nowrap tabular-nums">
            {screen === "welcome" ? "مرحباً بك يا بطل ✨" : `الجولة التعريفية · ${index + 1} / ${SLIDES.length}`}
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col justify-center gap-6">
        {screen === "welcome" ? (
          /* 1. Main Welcome Screen (Mandatory Entry) */
          <section className="relative bg-linear-to-bl from-royal-900 via-royal-800 to-teal-800 text-white rounded-[2rem] p-8 sm:p-12 shadow-2xl overflow-hidden text-center space-y-6 animate-fade-up border border-white/15">
            <div className="absolute -top-20 -left-20 w-64 h-64 rounded-full bg-amber-400/20 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -right-16 w-72 h-72 rounded-full bg-teal-300/20 blur-3xl pointer-events-none" />

            <div className="relative z-10 w-24 h-24 sm:w-28 sm:h-28 mx-auto rounded-3xl bg-linear-to-br from-amber-300 via-amber-400 to-orange-500 text-royal-950 shadow-2xl flex items-center justify-center border-4 border-white/40 animate-pop-in">
              <GraduationCap className="w-12 h-12 sm:w-14 sm:h-14" />
            </div>

            <div className="relative z-10 space-y-3 max-w-2xl mx-auto">
              <p className="text-xs sm:text-sm font-bold text-amber-300 tracking-wide">
                العام الدراسي 2026 / 2027 · رفيقك الذكي للتفوق
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold leading-tight">
                أهلاً بيك في المُنقذ الدراسي الذكي 🎓
              </h1>
              <p className="text-sm sm:text-lg text-blue-100 leading-relaxed">
                كل اللي تحتاجه عشان تقفّل كل المواد وتستمتع بالمذاكرة في مكان واحد — شرح تفاعلي، مكالمة صوتية حية مع المستر، ألعاب، وامتحانات وشهادات تفوق باسمك وصورتك!
              </p>
            </div>

            <div className="relative z-10 grid sm:grid-cols-3 gap-3 max-w-2xl mx-auto text-xs sm:text-sm font-display font-bold">
              <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs">
                🌍 مناهج مصر والعرب والعالم
              </div>
              <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs">
                📞 مكالمة المستر لايف
              </div>
              <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs">
                🏆 ألعاب وشهادات تفوق
              </div>
            </div>

            <div className="relative z-10 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIndex(0);
                  setScreen("slides");
                }}
                className="h-14 sm:h-16 px-10 sm:px-12 rounded-2xl bg-linear-to-l from-amber-300 via-amber-400 to-orange-400 hover:brightness-105 text-royal-950 font-display font-extrabold text-base sm:text-xl inline-flex items-center gap-2.5 shadow-2xl transition-transform active:scale-95 cursor-pointer"
              >
                <span>ابدأ رحلة التفوق 🚀</span>
              </button>
            </div>
          </section>
        ) : (
          /* 2. Sequential Feature Slides (Mandatory Order — No Skip) */
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-[2rem] overflow-hidden shadow-xl animate-fade-up">
            {/* Illustrated Image Hero */}
            <div className={`relative bg-linear-to-l ${current.gradient} aspect-[16/9] max-h-[340px] w-full overflow-hidden`}>
              <img
                key={current.id}
                src={current.image}
                alt={current.title}
                className="w-full h-full object-cover animate-pop-in"
              />
              <div className="absolute top-4 right-4 px-3.5 py-1.5 rounded-full bg-slate-950/60 backdrop-blur-xs text-white text-xs font-bold tabular-nums">
                {current.badge}
              </div>
              <div className="absolute bottom-4 left-4 w-14 h-14 rounded-2xl bg-white/95 dark:bg-slate-900/90 text-royal-700 dark:text-amber-300 shadow-lg flex items-center justify-center border border-white/60">
                <SlideIcon className="w-7 h-7" />
              </div>
            </div>

            {/* Slide Copy */}
            <div className="p-6 sm:p-8 text-center space-y-4">
              <h1
                key={`t-${current.id}`}
                className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white leading-snug animate-fade-up"
              >
                {current.title}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
                {current.subtitle}
              </p>

              {/* Sequential Progress Indicator (allows stepping back or viewing progress without skipping ahead) */}
              <div className="flex items-center justify-center gap-2.5 pt-1" aria-label="تقدم الجولة التعريفية">
                {SLIDES.map((s) => {
                  const active = s.id === index;
                  const passed = s.id < index;
                  return (
                    <span
                      key={s.id}
                      aria-current={active ? "step" : undefined}
                      className={`h-2.5 rounded-full transition-all ${
                        active
                          ? "w-10 bg-linear-to-l from-royal-700 to-teal-500"
                          : passed
                            ? "w-4 bg-teal-400"
                            : "w-2.5 bg-slate-300 dark:bg-slate-700"
                      }`}
                    />
                  );
                })}
              </div>

              {/* Navigation Buttons */}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={goPrev}
                  className="h-12 px-5 rounded-xl border-2 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-display font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                  <span>السابق</span>
                </button>

                {!isLast ? (
                  <button
                    type="button"
                    onClick={goNext}
                    className="h-12 px-10 rounded-xl bg-linear-to-l from-royal-700 to-teal-600 hover:brightness-105 text-white font-display font-extrabold text-sm sm:text-base inline-flex items-center gap-2 shadow-md cursor-pointer transition-all"
                  >
                    <span>التالي</span>
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onStart}
                    className="h-14 px-10 rounded-2xl font-display font-extrabold text-base sm:text-lg inline-flex items-center gap-2.5 shadow-xl cursor-pointer transition-all bg-linear-to-l from-emerald-500 via-teal-500 to-royal-700 hover:brightness-105 text-white scale-[1.03]"
                  >
                    <span>يلا نبدأ التفوق 🏆</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Social Media Follow Buttons */}
        <div className="space-y-2 text-center">
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
            تابع التحديثات والمراجعات المجانية أول بأول:
          </p>
          <SocialLinks variant="full" />
        </div>
      </main>
    </div>
  );
}
