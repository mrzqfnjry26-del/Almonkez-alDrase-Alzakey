import { useState, type FormEvent } from "react";
import { ArrowLeft, BookOpen, Camera, Award } from "lucide-react";
import { COUNTRIES_CATALOG, getCountryDef, getEffectiveTerm, isFullYearGrade, STUDENT_AVATARS } from "../data/curriculum";
import SocialLinks from "./SocialLinks";
import type { CountryId, StudyTerm } from "../types";

interface OnboardingViewProps {
  initialReferralCode?: string;
  onComplete: (profile: {
    name: string;
    country: CountryId;
    grade: string;
    term: StudyTerm;
    governorate: string;
    avatarId: string;
    referredBy?: string;
  }) => void;
}

const HERO_IMG = "/src/assets/images/hero_study_desk_1797800558204.jpg";

export default function OnboardingView({ initialReferralCode = "", onComplete }: OnboardingViewProps) {
  const [name, setName] = useState("");
  const [country, setCountry] = useState<CountryId>("egypt");
  const countryDef = getCountryDef(country);
  const [grade, setGrade] = useState(countryDef.grades[8] || countryDef.grades[0]);
  const [term, setTerm] = useState<StudyTerm>("term1");
  const [governorate, setGovernorate] = useState(countryDef.regions[0]);
  const [avatarId, setAvatarId] = useState(STUDENT_AVATARS[0].id);
  const [referredBy, setReferredBy] = useState(initialReferralCode);
  const [imgFailed, setImgFailed] = useState(false);

  const handleCountryChange = (nextCountry: CountryId) => {
    setCountry(nextCountry);
    const def = getCountryDef(nextCountry);
    const nextGrade = def.grades[Math.min(def.grades.length - 1, nextCountry === "egypt" ? 8 : 4)] || def.grades[0];
    setGrade(nextGrade);
    setTerm(getEffectiveTerm(nextGrade, term));
    setGovernorate(def.regions[0]);
  };

  const handleGradeChange = (nextGrade: string) => {
    setGrade(nextGrade);
    setTerm(getEffectiveTerm(nextGrade, term));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onComplete({
      name: name.trim() || "طالب متفوق",
      country,
      grade,
      term: getEffectiveTerm(grade, term),
      governorate,
      avatarId,
      referredBy: referredBy.trim() || undefined,
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="w-full bg-linear-to-l from-royal-900 via-royal-700 to-teal-700 text-white shadow-md">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <span className="font-display font-extrabold text-xl whitespace-nowrap shrink-0">
            المُنقذ الدراسي الذكي
          </span>
          <span className="text-xs sm:text-sm text-amber-200 font-bold whitespace-nowrap shrink-0 tabular-nums">
            العام الدراسي 2026 / 2027
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 lg:py-16 grid lg:grid-cols-12 gap-10 items-stretch">
        {/* Visual Editorial Hero Side */}
        <section className="lg:col-span-7 flex flex-col justify-between rounded-2xl overflow-hidden bg-royal-900 text-white relative min-h-[380px]">
          {!imgFailed ? (
            <img
              src={HERO_IMG}
              alt="مكتب مذاكرة عصري يطل على القاهرة في ضوء المساء"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-linear-to-bl from-royal-800 via-royal-900 to-slate-950" />
          )}
          <div className="absolute inset-0 bg-linear-to-t from-slate-950/90 via-slate-950/55 to-slate-950/25" />

          <div className="relative z-10 p-8 lg:p-12 mt-auto space-y-5">
            <p className="text-sm font-medium text-amber-300">
              مناهج مصر والوطن العربي والمناهج الأمريكية والبريطانية والدولية
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight max-w-xl">
              ذاكر بذكاء بصوت معلم مصري دافئ وواضح
            </h1>
            <p className="text-base text-slate-200 max-w-lg leading-relaxed">
              اختار دولتك أو منهجك الرسمي، وهنجهزلك الصفوف والمواد والشرح والشرائح التفاعلية والمذكرات والامتحانات طبقاً للمنهج المعتمد.
            </p>

            <div className="pt-6 border-t border-white/15 grid sm:grid-cols-3 gap-6 text-sm">
              <div className="flex items-start gap-3">
                <BookOpen className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <div className="font-display font-bold text-white">كل المناهج</div>
                  <div className="text-slate-300 text-xs mt-0.5">عربي · أمريكي · بريطاني · دولي</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Camera className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <div className="font-display font-bold text-white">صوّر كتابك</div>
                  <div className="text-slate-300 text-xs mt-0.5">شرح، شرائح، وأسئلة فورية</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Award className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <div className="font-display font-bold text-white">شهادات ولوحة شرف</div>
                  <div className="text-slate-300 text-xs mt-0.5">مذكرات جاهزة للطباعة</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Student Profile Setup Form */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              جهّز ملفك الدراسي
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              الصفوف والمواد والشرح بتتغير تلقائياً حسب الدولة أو نوع المنهج المختار.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="student-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                اسمك الأول أو الثنائي
              </label>
              <input
                id="student-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: أحمد محمد"
                maxLength={40}
                className="w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-royal-600/30 focus:border-royal-700 transition-colors"
              />
            </div>

            <div>
              <label htmlFor="student-country" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                الدولة / نوع المنهج
              </label>
              <select
                id="student-country"
                value={country}
                onChange={(e) => handleCountryChange(e.target.value as CountryId)}
                className="w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-royal-600/30 focus:border-royal-700 transition-colors"
              >
                {COUNTRIES_CATALOG.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{countryDef.curriculumLabel}</p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="student-grade" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  الصف الدراسي
                </label>
                <select
                  id="student-grade"
                  value={grade}
                  onChange={(e) => handleGradeChange(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600/30 focus:border-royal-700 transition-colors"
                >
                  {countryDef.grades.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="student-gov" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {countryDef.regionLabel}
                </label>
                <select
                  id="student-gov"
                  value={governorate}
                  onChange={(e) => setGovernorate(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600/30 focus:border-royal-700 transition-colors"
                >
                  {countryDef.regions.map((gov) => (
                    <option key={gov} value={gov}>
                      {gov}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Smart Term Selector (Automatically hidden for Grade 12 / Full Year) */}
            <div>
              <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                الفصل الدراسي
              </span>
              {isFullYearGrade(grade) ? (
                <div className="h-11 px-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs sm:text-sm font-display font-bold flex items-center justify-center">
                  المنهج الكامل (عام دراسي كامل)
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTerm("term1")}
                    className={`h-10 rounded-xl border-2 text-xs sm:text-sm font-display font-bold transition-colors cursor-pointer ${
                      term !== "term2"
                        ? "border-royal-700 bg-royal-700 text-white"
                        : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    الترم الأول
                  </button>
                  <button
                    type="button"
                    onClick={() => setTerm("term2")}
                    className={`h-10 rounded-xl border-2 text-xs sm:text-sm font-display font-bold transition-colors cursor-pointer ${
                      term === "term2"
                        ? "border-royal-700 bg-royal-700 text-white"
                        : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    الترم الثاني
                  </button>
                </div>
              )}
            </div>

            <div>
              <span className="block text-sm font-bold text-slate-800 dark:text-slate-200 mb-2.5">
                اختار شخصيتك المفضلة
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {STUDENT_AVATARS.map((av) => {
                  const active = avatarId === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setAvatarId(av.id)}
                      className={`p-3 rounded-2xl border-2 flex flex-col items-center text-center gap-1.5 transition-all cursor-pointer relative ${
                        active
                          ? "border-royal-600 bg-royal-50 dark:bg-blue-950/50 shadow-md scale-[1.03]"
                          : "bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-royal-400"
                      }`}
                    >
                      {active && (
                        <span className="w-5 h-5 rounded-full bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center absolute top-1.5 left-1.5">
                          ✓
                        </span>
                      )}
                      <div
                        className={`w-12 h-12 rounded-2xl bg-linear-to-br ${av.bgClass} flex items-center justify-center text-2xl shadow-sm`}
                        aria-hidden="true"
                      >
                        {av.emoji}
                      </div>
                      <span className="font-display font-extrabold text-xs text-slate-900 dark:text-white leading-tight">
                        {av.label}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight line-clamp-1">
                        {av.tagline}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="student-ref" className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                كود دعوة صديقك (اختياري — يكسبكم +50 عملة إضافية 🎁)
              </label>
              <input
                id="student-ref"
                type="text"
                dir="ltr"
                value={referredBy}
                onChange={(e) => setReferredBy(e.target.value.toUpperCase())}
                placeholder="MNQ-XXXX"
                maxLength={12}
                className="w-full h-10 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-sm text-center text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
              />
            </div>

            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-center text-xs sm:text-sm font-display font-extrabold text-amber-900 dark:text-amber-200">
              🎁 هدية التحميل الفورية: <span className="text-orange-600 dark:text-amber-300">100 عملة ذهبية</span> فور التسجيل!
            </div>

            <button
              type="submit"
              className="w-full h-13 mt-2 bg-linear-to-l from-royal-700 via-teal-600 to-emerald-600 hover:brightness-105 text-white font-display text-base font-extrabold rounded-2xl flex items-center justify-center gap-2 transition-all shadow-lg cursor-pointer"
            >
              <span>يلا بينا نبدأ 🚀</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-center">
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
              تابع صفحة المنقذ وقناة ماجد المنقذ على يوتيوب:
            </p>
            <SocialLinks variant="stacked" />
          </div>
        </section>
      </main>
    </div>
  );
}
