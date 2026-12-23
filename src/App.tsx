import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  Award,
  BookOpen,
  Calendar,
  Coins,
  Flame,
  Heart,
  Loader2,
  Moon,
  Sun,
  Users,
  Volume2,
  Zap,
} from "lucide-react";
import IntroCarousel from "./components/IntroCarousel";
import OnboardingView from "./components/OnboardingView";
import StudyHub from "./components/StudyHub";
import CelebrationOverlay from "./components/CelebrationOverlay";
import SocialLinks from "./components/SocialLinks";
import TeacherCallModal from "./components/TeacherCallModal";
import { getCountryDef, getEffectiveTerm, getStudentAvatar, getTermLabel } from "./data/curriculum";
import { speakHumanTeacher, unlockAudioEngine } from "./lib/audio";
import { getDialectProfile } from "./lib/locale";
import {
  clearPendingReferralCode,
  createDefaultStudent,
  getRankLabel,
  hasSeenIntro,
  loadCertificates,
  loadMistakes,
  loadPendingReferralCode,
  loadRedeemedRewards,
  loadSchedule,
  loadStudent,
  loadTeacherVoice,
  loadTheme,
  loadVoiceTone,
  markIntroSeen,
  resetIntroSeen,
  saveCertificates,
  saveMistakes,
  savePendingReferralCode,
  saveRedeemedRewards,
  saveSchedule,
  saveStudent,
  saveTeacherVoice,
  saveTheme,
  saveVoiceTone,
  todayAr,
} from "./lib/storage";
import type {
  CertificateItem,
  CountryId,
  MistakeEntry,
  NavTab,
  RedeemedReward,
  ScheduleItem,
  StudentProfile,
  StudyTerm,
  TeacherVoiceId,
  ThemeMode,
  VoiceTone,
} from "./types";

// Lazy-load secondary tabs & modals for ultra-fast initial load + preload on idle for instant tab switching
const GamesView = lazy(() => import("./components/GamesView"));
const ArenaView = lazy(() => import("./components/ArenaView"));
const FriendsView = lazy(() => import("./components/FriendsView"));
const PlannerView = lazy(() => import("./components/PlannerView"));
const TimeMachineModal = lazy(() => import("./components/TimeMachineModal"));

function TabSpinner() {
  return (
    <div className="py-16 flex items-center justify-center gap-2 text-royal-700 dark:text-blue-400 font-display font-bold text-sm">
      <Loader2 className="w-5 h-5 animate-spin" />
      <span>جاري التحميل...</span>
    </div>
  );
}

const BOTTOM_NAV_ITEMS: { id: Exclude<NavTab, "games">; label: string; icon: typeof BookOpen }[] = [
  { id: "study", label: "ذاكر", icon: BookOpen },
  { id: "arena", label: "المسابقة المباشرة", icon: Flame },
  { id: "friends", label: "تحدي الأصحاب", icon: Users },
  { id: "planner", label: "جدولي وحسابي", icon: Calendar },
];

export default function App() {
  const [initialRoomCode] = useState<string>(() => {
    try {
      return new URLSearchParams(window.location.search).get("room") || "";
    } catch {
      return "";
    }
  });
  const [initialRefCode] = useState<string>(() => {
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("ref") || "";
      if (fromUrl) {
        savePendingReferralCode(fromUrl);
        return fromUrl.trim().toUpperCase();
      }
      return loadPendingReferralCode();
    } catch {
      return "";
    }
  });
  const [welcomeBanner, setWelcomeBanner] = useState<string | null>(null);
  const [introSeen, setIntroSeen] = useState<boolean>(() => hasSeenIntro() || Boolean(initialRoomCode));
  const [student, setStudent] = useState<StudentProfile | null>(() => loadStudent());
  const [activeTab, setActiveTab] = useState<NavTab>(() => (initialRoomCode ? "friends" : "study"));
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [voiceTone, setVoiceTone] = useState<VoiceTone>(() => loadVoiceTone());
  const [teacherVoice, setTeacherVoice] = useState<TeacherVoiceId>(() => loadTeacherVoice());
  const [mistakes, setMistakes] = useState<MistakeEntry[]>(() => loadMistakes());
  const [schedule, setSchedule] = useState<ScheduleItem[]>(() => loadSchedule());
  const [certificates, setCertificates] = useState<CertificateItem[]>(() => loadCertificates());
  const [redeemedRewards, setRedeemedRewards] = useState<RedeemedReward[]>(() => loadRedeemedRewards());

  const [celebrateKey, setCelebrateKey] = useState(0);
  const [coinToast, setCoinToast] = useState<{ coins: number; key: number } | null>(null);
  const welcomedRef = useRef(false);
  const [callOpen, setCallOpen] = useState(false);
  const [callContext, setCallContext] = useState<string | undefined>(undefined);
  const [tmOpen, setTmOpen] = useState(false);
  const [tmSubject, setTmSubject] = useState("عام");
  const [tmLesson, setTmLesson] = useState("");
  const [plannerSection, setPlannerSection] = useState<{
    tab: "schedule" | "certs" | "wallet" | "profile";
    nonce: number;
  } | null>(null);

  // Unlock Web Audio on the very first user tap + greet returning student by name with wedding confetti!
  useEffect(() => {
    const onFirstGesture = () => {
      unlockAudioEngine();
      if (!welcomedRef.current && introSeen && student && !initialRoomCode) {
        welcomedRef.current = true;
        setCelebrateKey((k) => k + 1);
        const cDef = getCountryDef(student.country);
        const d = getDialectProfile(student.country);
        window.setTimeout(() => {
          void speakHumanTeacher(
            `أهلاً وسهلاً يا ${student.name}! نورت المُنقذ الدراسي الذكي، يلا بينا نكمل رحلة التفوق في ${cDef.name}!`,
            { voice: teacherVoice, tone: "hype", countryId: student.country, lang: d.speechLang }
          );
        }, 250);
      }
    };
    window.addEventListener("pointerdown", onFirstGesture, { once: true, passive: true });
    window.addEventListener("touchstart", onFirstGesture, { once: true, passive: true });
    window.addEventListener("click", onFirstGesture, { once: true, passive: true });
    return () => {
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("touchstart", onFirstGesture);
      window.removeEventListener("click", onFirstGesture);
    };
  }, [introSeen, student, teacherVoice, initialRoomCode]);

  // Preload lazy views in background after mount so switching tabs is instantaneous
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void import("./components/ArenaView");
      void import("./components/FriendsView");
      void import("./components/GamesView");
      void import("./components/PlannerView");
      void import("./components/TimeMachineModal");
    }, 350);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    saveTheme(theme);
  }, [theme]);

  const triggerCelebrate = () => setCelebrateKey((k) => k + 1);

  const handleVoiceToneChange = (tone: VoiceTone) => {
    setVoiceTone(tone);
    saveVoiceTone(tone);
  };

  const handleTeacherVoiceChange = (voice: TeacherVoiceId) => {
    setTeacherVoice(voice);
    saveTeacherVoice(voice);
    handleUpdateProfile({ teacherVoice: voice });
  };

  const handleCompleteOnboarding = (input: {
    name: string;
    country: CountryId;
    grade: string;
    term: StudyTerm;
    governorate: string;
    avatarId: string;
    referredBy?: string;
  }) => {
    unlockAudioEngine();
    const refToApply = input.referredBy || initialRefCode || undefined;
    const created = createDefaultStudent({ ...input, teacherVoice, referredBy: refToApply });
    clearPendingReferralCode();
    setStudent(created);
    setActiveTab("study");
    triggerCelebrate();
    const bonusText = created.referredBy
      ? "🎉 مبروك! كسبت 100 عملة هدية تحميل التطبيق + 50 عملة هدية دعوة صاحبك!"
      : "🎉 مبروك! كسبت 100 عملة هدية تحميل التطبيق!";
    setWelcomeBanner(bonusText);
    window.setTimeout(() => setWelcomeBanner(null), 7000);
    const countryDef = getCountryDef(created.country);
    const dialect = getDialectProfile(created.country);
    window.setTimeout(() => {
      void speakHumanTeacher(
        `${created.referredBy ? "مبروك يا بطل! كسبت مية وخمسين عملة هدية التحميل ودعوة صاحبك! " : "مبروك يا بطل! كسبت مية عملة هدية تحميل التطبيق! "}${dialect.welcomeMessage(created.name, countryDef.curriculumLabel, created.grade)}`,
        { voice: teacherVoice, tone: voiceTone, countryId: created.country, lang: dialect.speechLang }
      );
    }, 300);
  };

  const handleUpdateProfile = (patch: Partial<StudentProfile>) => {
    setStudent((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...patch };
      saveStudent(updated);
      return updated;
    });
  };

  const handleReward = (xp: number, coins: number, completedLesson?: string) => {
    if (coins > 0) {
      const k = Date.now();
      setCoinToast({ coins, key: k });
      window.setTimeout(() => {
        setCoinToast((prev) => (prev && prev.key === k ? null : prev));
      }, 2200);
    }
    setStudent((prev) => {
      if (!prev) return prev;
      const completedLessons =
        completedLesson && !prev.completedLessons.includes(completedLesson)
          ? [...prev.completedLessons, completedLesson]
          : prev.completedLessons;
      const updated: StudentProfile = {
        ...prev,
        xp: prev.xp + Math.max(0, xp),
        coins: prev.coins + Math.max(0, coins),
        completedLessons,
      };
      saveStudent(updated);
      return updated;
    });
  };

  const handleMistake = (
    topic: string,
    question: string,
    wrongAnswer: string,
    correctAnswer: string
  ) => {
    setMistakes((prev) => {
      const existing = prev.find((m) => m.question === question && m.topic === topic);
      let next: MistakeEntry[];
      if (existing) {
        next = prev.map((m) =>
          m.id === existing.id
            ? { ...m, wrongAnswer, times: m.times + 1, lastDate: todayAr() }
            : m
        );
      } else {
        next = [
          {
            id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            topic,
            question,
            wrongAnswer,
            correctAnswer,
            times: 1,
            lastDate: todayAr(),
          },
          ...prev,
        ];
      }
      saveMistakes(next);
      return next;
    });
  };

  const handleClearMistake = (id: string) => {
    setMistakes((prev) => {
      const next = prev.filter((m) => m.id !== id);
      saveMistakes(next);
      return next;
    });
  };

  const handleEarnCertificate = (title: string, score: string) => {
    if (!student) return;
    const cert: CertificateItem = {
      id: `cert-${Date.now()}`,
      studentName: student.name,
      country: student.country,
      grade: student.grade,
      governorate: student.governorate,
      title,
      score,
      date: todayAr(),
    };
    setCertificates((prev) => {
      const next = [cert, ...prev];
      saveCertificates(next);
      return next;
    });
    triggerCelebrate();
  };

  const handleAddSchedule = (item: Omit<ScheduleItem, "id" | "done">) => {
    setSchedule((prev) => {
      const next = [...prev, { ...item, id: `sch-${Date.now()}`, done: false }];
      saveSchedule(next);
      return next;
    });
  };

  const handleToggleSchedule = (id: string) => {
    setSchedule((prev) => {
      const next = prev.map((s) => (s.id === id ? { ...s, done: !s.done } : s));
      saveSchedule(next);
      return next;
    });
  };

  const handleDeleteSchedule = (id: string) => {
    setSchedule((prev) => {
      const next = prev.filter((s) => s.id !== id);
      saveSchedule(next);
      return next;
    });
  };

  const handleResetAll = () => {
    saveStudent(null);
    setStudent(null);
  };

  const handleSpeakStatusSummary = () => {
    if (!student) return;
    unlockAudioEngine();
    const cDef = getCountryDef(student.country);
    const dialect = getDialectProfile(student.country);
    const msg = dialect.statusSummary({
      studentName: student.name,
      countryName: cDef.name,
      grade: student.grade,
      rank: getRankLabel(student.xp),
      xp: student.xp,
      coins: student.coins,
      hearts: student.hearts,
      completedCount: student.completedLessons.length,
      certCount: certificates.length,
    });
    void speakHumanTeacher(msg, {
      voice: teacherVoice,
      tone: "hype",
      countryId: student.country,
      lang: dialect.speechLang,
    });
  };

  const openMyCertificates = () => {
    setPlannerSection({ tab: "certs", nonce: Date.now() });
    setActiveTab("planner");
  };

  const openMyWallet = () => {
    setPlannerSection({ tab: "wallet", nonce: Date.now() });
    setActiveTab("planner");
  };

  const handleSpendCoins = (amount: number, label: string, rewardId?: string): string | null => {
    if (!student || student.coins < amount) return null;
    const patch: Partial<StudentProfile> = { coins: student.coins - amount };
    if (label.includes("القلوب")) {
      patch.hearts = 3;
    }
    handleUpdateProfile(patch);
    const claimCode = `MNQ-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Date.now().toString().slice(-3)}`;
    const entry: RedeemedReward = {
      id: `red-${Date.now()}`,
      rewardId: rewardId || label,
      title: label,
      cost: amount,
      claimCode,
      date: todayAr(),
    };
    setRedeemedRewards((prev) => {
      const next = [entry, ...prev];
      saveRedeemedRewards(next);
      return next;
    });
    if (label.includes("بطل الأسبوع") || label.includes("شهادة")) {
      handleEarnCertificate("شارة بطل الأسبوع المميزة", "مكافأة عملات ذهبية");
    } else {
      triggerCelebrate();
    }
    return claimCode;
  };

  const handleOpenCall = (subjectContext?: string) => {
    unlockAudioEngine();
    setCallContext(subjectContext);
    setCallOpen(true);
  };

  const handleOpenTimeMachine = (subject: string, lesson: string) => {
    unlockAudioEngine();
    setTmSubject(subject);
    setTmLesson(lesson);
    setTmOpen(true);
  };

  const handleFinishIntro = () => {
    unlockAudioEngine();
    markIntroSeen();
    setIntroSeen(true);
    if (student && !welcomedRef.current) {
      welcomedRef.current = true;
      triggerCelebrate();
      const cDef = getCountryDef(student.country);
      const d = getDialectProfile(student.country);
      window.setTimeout(() => {
        void speakHumanTeacher(
          `أهلاً بيك يا ${student.name}! نورت رحلة التفوق في المُنقذ الدراسي الذكي — ${cDef.curriculumLabel}!`,
          { voice: teacherVoice, tone: "hype", countryId: student.country, lang: d.speechLang }
        );
      }, 300);
    }
  };

  const handleReplayIntro = () => {
    resetIntroSeen();
    setIntroSeen(false);
  };

  if (!introSeen) {
    return <IntroCarousel onStart={handleFinishIntro} />;
  }

  if (!student) {
    return (
      <OnboardingView
        initialReferralCode={initialRefCode}
        onComplete={handleCompleteOnboarding}
      />
    );
  }

  const countryDef = getCountryDef(student.country);
  const avatarDef = getStudentAvatar(student.avatarId);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <CelebrationOverlay triggerKey={celebrateKey} />

      {welcomeBanner && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 inset-x-4 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-50 px-6 py-3.5 rounded-2xl bg-linear-to-l from-amber-400 via-yellow-400 to-orange-400 text-slate-950 font-display font-extrabold text-sm sm:text-base shadow-2xl border-2 border-white text-center animate-pop-in"
        >
          {welcomeBanner}
        </div>
      )}

      {coinToast && !welcomeBanner && (
        <div
          key={coinToast.key}
          aria-live="polite"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-linear-to-l from-amber-400 via-yellow-400 to-orange-400 text-slate-950 font-display font-extrabold text-sm shadow-xl inline-flex items-center gap-2 animate-pop-in pointer-events-none"
        >
          <Coins className="w-4 h-4" />
          <span>+{coinToast.coins} عملة ذهبية في حصالتك!</span>
        </div>
      )}

      {/* Royal Blue Top Bar */}
      <header className="sticky top-0 z-30 bg-linear-to-l from-royal-900 via-royal-700 to-teal-700 text-white shadow-md no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveTab("study")}
            className="text-right cursor-pointer min-w-0 flex items-center gap-2.5"
          >
            <span
              className={`w-9 h-9 rounded-xl bg-linear-to-br ${avatarDef.bgClass} flex items-center justify-center text-lg shadow-sm border border-white/30 shrink-0`}
              title={avatarDef.label}
              aria-hidden="true"
            >
              {avatarDef.emoji}
            </span>
            <div className="min-w-0">
              <div className="font-display font-extrabold text-sm sm:text-base leading-tight truncate">
                {student.name}
              </div>
              <div className="text-[11px] sm:text-xs text-blue-100 truncate">
                {countryDef.name} · {student.grade} · {getTermLabel(getEffectiveTerm(student.grade, student.term))}
              </div>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={handleSpeakStatusSummary}
              title="استمع لملخص حالتك الصوتي"
              className="h-8 px-2.5 sm:px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden lg:inline">استمع لملخص حالتك الصوتي</span>
              <span className="lg:hidden">ملخصي الصوتي</span>
            </button>

            <div
              className="h-8 px-2.5 rounded-xl bg-black/20 text-xs font-bold inline-flex items-center gap-1 tabular-nums"
              aria-label="القلوب"
            >
              <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
              <span>{student.hearts}</span>
            </div>

            <button
              type="button"
              onClick={openMyWallet}
              title="افتح حصالتي لاستبدال العملات"
              className="h-8 px-2.5 rounded-xl bg-black/20 hover:bg-black/30 text-xs font-bold inline-flex items-center gap-1 tabular-nums text-amber-200 transition-colors cursor-pointer"
              aria-label="العملات الذهبية"
            >
              <Coins className="w-3.5 h-3.5 text-amber-300" />
              <span>{student.coins}</span>
            </button>

            <div
              className="h-8 px-2.5 rounded-xl bg-black/20 text-xs font-bold inline-flex items-center gap-1 tabular-nums text-emerald-200"
              aria-label="نقاط الخبرة"
            >
              <Zap className="w-3.5 h-3.5 text-emerald-300" />
              <span>{student.xp} XP</span>
            </div>

            <button
              type="button"
              onClick={openMyCertificates}
              className="h-8 px-3 rounded-xl bg-linear-to-l from-amber-400 to-yellow-400 hover:brightness-105 text-slate-950 text-xs font-display font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Award className="w-3.5 h-3.5" />
              <span>شهاداتي</span>
            </button>

            <SocialLinks variant="compact" />

            <button
              type="button"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              aria-label={theme === "dark" ? "تفعيل الوضع الفاتح" : "تفعيل الوضع الليلي"}
              className="h-8 w-8 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4 text-white" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content (Instant Navigation with preloaded lazy views) */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 pb-24">
        {activeTab === "study" && (
          <StudyHub
            student={student}
            voiceTone={voiceTone}
            teacherVoice={teacherVoice}
            mistakes={mistakes}
            onVoiceToneChange={handleVoiceToneChange}
            onTermChange={(nextTerm) => handleUpdateProfile({ term: getEffectiveTerm(student.grade, nextTerm) })}
            onReward={handleReward}
            onMistake={handleMistake}
            onClearMistake={handleClearMistake}
            onEarnCertificate={handleEarnCertificate}
            onOpenCall={handleOpenCall}
            onOpenTimeMachine={handleOpenTimeMachine}
            onOpenGames={() => setActiveTab("games")}
            onCelebrate={triggerCelebrate}
          />
        )}
        <Suspense fallback={<TabSpinner />}>
          {activeTab === "arena" && (
            <ArenaView
              student={student}
              teacherVoice={teacherVoice}
              onReward={handleReward}
              onCelebrate={triggerCelebrate}
            />
          )}
          {activeTab === "friends" && (
            <FriendsView
              student={student}
              teacherVoice={teacherVoice}
              initialRoomCode={initialRoomCode}
              onReward={handleReward}
              onCelebrate={triggerCelebrate}
            />
          )}
          {activeTab === "games" && (
            <GamesView
              student={student}
              teacherVoice={teacherVoice}
              voiceTone={voiceTone}
              onReward={handleReward}
              onMistake={handleMistake}
              onCelebrate={triggerCelebrate}
              onBack={() => setActiveTab("study")}
            />
          )}
          {activeTab === "planner" && (
            <PlannerView
              student={student}
              theme={theme}
              voiceTone={voiceTone}
              teacherVoice={teacherVoice}
              schedule={schedule}
              certificates={certificates}
              redeemedRewards={redeemedRewards}
              requestedSection={plannerSection}
              onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              onVoiceToneChange={handleVoiceToneChange}
              onTeacherVoiceChange={handleTeacherVoiceChange}
              onUpdateProfile={handleUpdateProfile}
              onAddSchedule={handleAddSchedule}
              onToggleSchedule={handleToggleSchedule}
              onDeleteSchedule={handleDeleteSchedule}
              onResetAll={handleResetAll}
              onSpendCoins={handleSpendCoins}
              onReward={handleReward}
              onReplayIntro={handleReplayIntro}
            />
          )}
        </Suspense>
      </main>

      {/* Fixed Bottom Navigation Bar */}
      <nav
        aria-label="التنقل الرئيسي"
        className="fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-t border-slate-200 dark:border-slate-800 shadow-[0_-4px_18px_rgba(15,23,42,0.06)] no-print"
      >
        <div className="max-w-4xl mx-auto h-16 px-2 grid grid-cols-4 items-center">
          {BOTTOM_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              activeTab === item.id || (item.id === "study" && activeTab === "games");
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] sm:text-xs font-display font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? "text-royal-700 dark:text-blue-400 bg-royal-50/70 dark:bg-blue-950/40"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {callOpen && (
        <TeacherCallModal
          open={callOpen}
          student={student}
          teacherVoice={teacherVoice}
          voiceTone={voiceTone}
          subjectContext={callContext}
          onClose={() => setCallOpen(false)}
        />
      )}

      {tmOpen && (
        <Suspense fallback={null}>
          <TimeMachineModal
            open={tmOpen}
            student={student}
            subject={tmSubject}
            lesson={tmLesson}
            teacherVoice={teacherVoice}
            voiceTone={voiceTone}
            onClose={() => setTmOpen(false)}
            onReward={(xp, coins) => handleReward(xp, coins)}
          />
        </Suspense>
      )}
    </div>
  );
}
