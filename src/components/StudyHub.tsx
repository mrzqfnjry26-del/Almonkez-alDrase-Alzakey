import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Download,
  FileText,
  Gamepad2,
  Hourglass,
  Loader2,
  Mic,
  PenTool,
  PhoneCall,
  Play,
  Presentation,
  Printer,
  RefreshCw,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
  XCircle,
  Youtube,
  Zap,
} from "lucide-react";
import { downloadBookletPdf, type BookletData } from "../lib/bookletExport";
import BookletViewerModal from "./BookletViewerModal";
import { getExamVideoForSubject, YOUTUBE_CHANNEL_URL } from "../data/examVideos";
import {
  getCountryDef,
  getEffectiveTerm,
  getSubjectsForStudent,
  getTermLabel,
  isFullYearGrade,
  isKindergartenGrade,
  isLiteracyGrade,
  QUICK_CHALLENGE_BANK,
} from "../data/curriculum";
import {
  blobToBase64,
  fileToBase64,
  requestAudioAsk,
  requestGeneratedQuiz,
  requestGradeWritten,
  requestLessonExplanation,
  requestRapAudio,
  requestRedPenGrading,
  requestStudyRap,
} from "../lib/aiClient";
import {
  buildOpenInChromeUrl,
  describeMicrophoneError,
  isInAppOrRestrictedBrowser,
  pickAudioMimeType,
  playGameSfx,
  playRapVocalBase64,
  playTeacherCheer,
  playTone,
  RapBeatEngine,
  speakHumanTeacher,
  stopSpeaking,
  unlockAudioEngine,
  type RapBeatStyle,
} from "../lib/audio";
import { getDialectProfile } from "../lib/locale";
import {
  addSeenQuizQuestions,
  loadDailyExamsDone,
  loadSeenQuizQuestions,
  markDailyExamDone,
} from "../lib/storage";
import KindergartenHub from "./KindergartenHub";
import LiteracyHub from "./LiteracyHub";
import ValuesOasisModal, { ValuesOasisCard } from "./ValuesOasisModal";
import type {
  AiExplanation,
  MistakeEntry,
  QuizQuestion,
  RedPenResult,
  StudentProfile,
  StudyRapResult,
  StudyTerm,
  SubjectDef,
  TeacherVoiceId,
  VoiceTone,
} from "../types";

interface StudyHubProps {
  student: StudentProfile;
  voiceTone: VoiceTone;
  teacherVoice: TeacherVoiceId;
  mistakes: MistakeEntry[];
  onVoiceToneChange: (tone: VoiceTone) => void;
  onTermChange: (term: StudyTerm) => void;
  onReward: (xp: number, coins: number, completedLesson?: string) => void;
  onMistake: (topic: string, question: string, wrongAnswer: string, correctAnswer: string) => void;
  onClearMistake: (id: string) => void;
  onEarnCertificate: (title: string, score: string) => void;
  onOpenCall: (subjectContext?: string) => void;
  onOpenTimeMachine: (subject: string, lesson: string) => void;
  onOpenGames: () => void;
  onCelebrate: () => void;
}

export default function StudyHub({
  student,
  voiceTone,
  teacherVoice,
  mistakes,
  onVoiceToneChange,
  onTermChange,
  onReward,
  onMistake,
  onClearMistake,
  onEarnCertificate,
  onOpenCall,
  onOpenTimeMachine,
  onOpenGames,
  onCelebrate,
}: StudyHubProps) {
  const countryDef = getCountryDef(student.country);
  const dialect = getDialectProfile(student.country);
  const effectiveTerm = getEffectiveTerm(student.grade, student.term);
  const isFullYear = isFullYearGrade(student.grade);
  const termLabel = getTermLabel(effectiveTerm);
  const subjects = getSubjectsForStudent(student.country, student.grade);
  const [selectedSubject, setSelectedSubject] = useState<SubjectDef | null>(null);
  const [activeLesson, setActiveLesson] = useState<string>("");

  useEffect(() => {
    setSelectedSubject(null);
    setActiveLesson("");
    setExplanation(null);
    setQuizQuestions(null);
  }, [student.country, student.grade]);

  const [customQuestion, setCustomQuestion] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoPayload, setPhotoPayload] = useState<{ data: string; mimeType: string; kb?: number } | null>(null);
  const [photoAnalyzed, setPhotoAnalyzed] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraFileRef = useRef<HTMLInputElement>(null);

  const [explaining, setExplaining] = useState(false);
  const [explanation, setExplanation] = useState<AiExplanation | null>(null);
  const [explainView, setExplainView] = useState<"note" | "slides">("note");
  const [slideIdx, setSlideIdx] = useState(0);
  const [explainError, setExplainError] = useState<string | null>(null);
  const [voiceState, setVoiceState] = useState<"idle" | "loading" | "playing">("idle");

  // In-app Booklet Viewer, real PDF export, and Exam Night Mini Booklet (+20 coins)
  const [viewerBooklet, setViewerBooklet] = useState<BookletData | null>(null);
  const [oasisState, setOasisState] = useState<{ open: boolean; faith?: "islam" | "christian" }>({
    open: false,
  });
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const [examNightMap, setExamNightMap] = useState<Record<string, BookletData>>({});
  const [loadingExamNight, setLoadingExamNight] = useState(false);
  const [examNightClaimed, setExamNightClaimed] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem("munqez_exam_night_rewards_v1");
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const showPdfToast = (msg: string) => {
    setPdfNotice(msg);
    window.setTimeout(() => setPdfNotice(null), 2800);
  };

  const buildBookletFromExplanation = (
    exp: AiExplanation,
    subjName?: string,
    subjLang?: string
  ): BookletData => {
    const langCode = subjLang || selectedSubject?.lang || student.curriculumLang || dialect.lang;
    const isLtr = langCode === "en" || langCode === "fr";
    return {
      title: exp.title,
      subtitle: subjName || selectedSubject?.name || "ملخص درس تفاعلي",
      studentName: student.name,
      grade: student.grade,
      countryName: countryDef.name,
      curriculumLabel: exp.curriculumNote || countryDef.curriculumLabel,
      subjectName: subjName || selectedSubject?.name,
      isLtr,
      badgeText: "📖 مذكرة الدرس الكاملة — المُنقذ الدراسي الذكي",
      sections: [
        { heading: isLtr ? "Simple Explanation" : "الشرح المبسط", body: exp.simpleExplanation, accent: "royal" },
        { heading: isLtr ? "Real-Life Example" : "مثال من حياتنا", body: exp.realLifeExample, accent: "teal" },
        { heading: isLtr ? "Key Points" : "زتونة الدرس وأهم النقاط", bullets: exp.keyPoints, accent: "emerald" },
        { heading: isLtr ? "Exam Tip" : "نصيحة للامتحان", body: exp.examTip, accent: "amber" },
        { heading: isLtr ? "Practice Question" : "اختبر فهمك", body: exp.followUpQuestion, accent: "royal" },
      ],
    };
  };

  const buildFallbackExamNightBooklet = (subj: SubjectDef): BookletData => {
    const unitBullets = subj.units.flatMap((u) => [
      `${u.title}: ${u.lessons.join(" — ")}`,
    ]);
    return {
      title: `زتونة ${subj.name} — مذكرة ليالي الامتحان المصغرة`,
      subtitle: `مراجعة مركزة في صفحة واحدة · ${termLabel}`,
      studentName: student.name,
      grade: student.grade,
      countryName: countryDef.name,
      curriculumLabel: countryDef.curriculumLabel,
      subjectName: subj.name,
      isLtr: subj.lang === "en" || subj.lang === "fr",
      badgeText: "⚡ مذكرة ليالي الامتحان المصغرة (زتونة المادة)",
      sections: [
        {
          heading: "ملخص وحدات المادة الأساسية",
          body: subj.summary,
          bullets: unitBullets,
          accent: "royal",
        },
        {
          heading: "أهم التركات ونصائح ليلة الامتحان",
          bullets: [
            "اقرأ السؤال كامل بهدوء وحدّد المطلوب بدقة قبل ما تبدأ الإجابة.",
            "راجع التعريفات والقوانين/القواعد الأساسية واربطها بمثال واضح من كل وحدة.",
            "في أسئلة الاختيار من متعدد، استبعد الإجابات البعيدة أولاً ثم اختر الأدق.",
            "حل امتحان التوقعات (أسئلة لا يخلو منها امتحان) عشان تثبّت كل فكرة في دماغك.",
          ],
          accent: "amber",
        },
        {
          heading: "خطة المراجعة السريعة قبل اللجنة",
          bullets: [
            "10 دقائق: قراءة سريعة لعناوين الدروس والنقاط الرئيسية في كل وحدة.",
            "10 دقائق: مراجعة الأخطاء الشائعة من كراسة الأخطاء.",
            "10 دقائق: حل أسئلة توقعات شاملة بصوت عالٍ أو مع المستر لايف.",
          ],
          accent: "emerald",
        },
      ],
      footerNote: `زتونة ${subj.name} — بالتوفيق والتقفيل بإذن الله 🌟 | المُنقذ الدراسي الذكي`,
    };
  };

  const awardExamNightCoinsOnce = (subj: SubjectDef) => {
    const key = `${student.country}:${student.grade}:${subj.id}`;
    if (examNightClaimed.includes(key)) return;
    const next = [...examNightClaimed, key];
    setExamNightClaimed(next);
    try {
      window.localStorage.setItem("munqez_exam_night_rewards_v1", JSON.stringify(next));
    } catch {
      // ignore
    }
    playGameSfx("coin");
    onReward(25, 20);
    showPdfToast("مبروك! فتحت زتونة المادة وكسبت +20 عملة ذهبية 🪙⚡");
  };

  const ensureExamNightBooklet = async (subj: SubjectDef): Promise<BookletData> => {
    const key = `${student.country}:${student.grade}:${subj.id}`;
    if (examNightMap[key]) return examNightMap[key];
    setLoadingExamNight(true);
    try {
      const unitsHint = subj.units.map((u) => `${u.title} (${u.lessons.join("، ")})`).join(" | ");
      const exp = await requestLessonExplanation({
        countryId: student.country,
        countryName: countryDef.name,
        curriculum: countryDef.curriculumLabel,
        curriculumLang: subj.lang || student.curriculumLang || dialect.lang,
        grade: student.grade,
        term: effectiveTerm,
        subject: subj.name,
        lesson: `مذكرة ليالي الامتحان المصغرة (زتونة المادة كاملة في صفحة واحدة مركزة تشمل أهم القواعد والتركات والأسئلة المتوقعة): ${unitsHint}`,
        tone: voiceTone,
      });
      const built: BookletData = {
        ...buildBookletFromExplanation(exp, subj.name, subj.lang),
        title: `زتونة ${subj.name} — مذكرة ليالي الامتحان المصغرة`,
        badgeText: "⚡ مذكرة ليالي الامتحان المصغرة (زتونة المادة)",
        footerNote: `زتونة ${subj.name} — بالتوفيق والتقفيل بإذن الله 🌟 | المُنقذ الدراسي الذكي`,
      };
      setExamNightMap((prev) => ({ ...prev, [key]: built }));
      return built;
    } catch {
      const fallback = buildFallbackExamNightBooklet(subj);
      setExamNightMap((prev) => ({ ...prev, [key]: fallback }));
      return fallback;
    } finally {
      setLoadingExamNight(false);
    }
  };

  const handleOpenExamNight = async (subj: SubjectDef, downloadDirectly = false) => {
    const booklet = await ensureExamNightBooklet(subj);
    awardExamNightCoinsOnce(subj);
    if (downloadDirectly) {
      setDownloadingPdf(true);
      try {
        await downloadBookletPdf(booklet, `زتونة-${subj.name}`);
        showPdfToast(`تم تحميل مذكرة «زتونة ${subj.name}» PDF بنجاح 📥`);
      } finally {
        setDownloadingPdf(false);
      }
    } else {
      setViewerBooklet(booklet);
    }
  };

  const handleDownloadCurrentBooklet = async (bookletOverride?: BookletData) => {
    const target = bookletOverride || (explanation ? buildBookletFromExplanation(explanation) : null);
    if (!target) {
      if (selectedSubject) {
        await handleOpenExamNight(selectedSubject, true);
      } else {
        showPdfToast("اختار أي درس أو مادة الأول عشان نجهّزلك المذكرة PDF.");
      }
      return;
    }
    setDownloadingPdf(true);
    try {
      await downloadBookletPdf(target, target.title);
      showPdfToast("تم تحميل المذكرة PDF على جهازك بدون أي حظر 📥");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleOpenLessonBooklet = async (lesson?: string, subj?: SubjectDef) => {
    if (!lesson && explanation) {
      setViewerBooklet(buildBookletFromExplanation(explanation));
      return;
    }
    const targetSubj = subj || selectedSubject;
    const targetLesson = lesson || activeLesson;
    if (explanation && targetLesson && explanation.title.includes(targetLesson)) {
      setViewerBooklet(buildBookletFromExplanation(explanation, targetSubj?.name));
      return;
    }
    if (targetSubj && !targetLesson) {
      await handleOpenExamNight(targetSubj, false);
      return;
    }
    if (targetSubj && targetLesson) {
      setActiveLesson(targetLesson);
      setExplaining(true);
      try {
        const exp = await requestLessonExplanation({
          countryId: student.country,
          countryName: countryDef.name,
          curriculum: countryDef.curriculumLabel,
          curriculumLang: targetSubj.lang || student.curriculumLang || dialect.lang,
          grade: student.grade,
          term: effectiveTerm,
          subject: targetSubj.name,
          lesson: targetLesson,
          tone: voiceTone,
        });
        setExplanation(exp);
        setViewerBooklet(buildBookletFromExplanation(exp, targetSubj.name, targetSubj.lang));
      } catch {
        const fallbackBooklet: BookletData = {
          title: targetLesson,
          subtitle: targetSubj.name,
          studentName: student.name,
          grade: student.grade,
          countryName: countryDef.name,
          curriculumLabel: countryDef.curriculumLabel,
          subjectName: targetSubj.name,
          badgeText: "📖 المذكرة الدراسية داخل التطبيق",
          sections: [
            { heading: "ملخص سريع للدرس", body: `${targetLesson} ضمن مادة ${targetSubj.name} (${student.grade}).`, accent: "royal" },
            { heading: "خطوات المذاكرة", bullets: ["اقرأ العنوان والأفكار الرئيسية جيداً.", "اضغط «اشرح» للحصول على الشرح الكامل من المستر.", "اختبر نفسك في امتحان التوقعات."], accent: "emerald" },
          ],
        };
        setViewerBooklet(fallbackBooklet);
      } finally {
        setExplaining(false);
      }
      return;
    }
    showPdfToast("اختار أي مادة أو درس من القائمة لفتح المذكرة فوراً 📖");
  };

  // Voice-First Ask Teacher (MediaRecorder + optional SpeechRecognition)
  const [askMicStatus, setAskMicStatus] = useState<"idle" | "recording" | "thinking" | "replying">("idle");
  const [askMicError, setAskMicError] = useState<string | null>(null);
  const [voiceReplyText, setVoiceReplyText] = useState<string | null>(null);
  const askRecorderRef = useRef<MediaRecorder | null>(null);
  const askStreamRef = useRef<MediaStream | null>(null);
  const askChunksRef = useRef<Blob[]>([]);
  const speechRecRef = useRef<{ stop?: () => void } | null>(null);

  // Comprehensive, Daily & Infinite Exam state (MCQ Bubble Sheet, TF, Fill-in, Short Written)
  const [quizLoading, setQuizLoading] = useState(false);
  const [gradingExam, setGradingExam] = useState(false);
  const [quizTopic, setQuizTopic] = useState("");
  const [quizModeLabel, setQuizModeLabel] = useState<"comprehensive" | "infinite" | "daily" | "predictions" | "quick">("comprehensive");
  const [quizSubjectName, setQuizSubjectName] = useState("");
  const [examCount, setExamCount] = useState<10 | 12 | 15>(12);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[] | null>(null);
  const [quizIndex, setQuizIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [writtenAnswers, setWrittenAnswers] = useState<Record<number, string>>({});
  const [writtenResults, setWrittenResults] = useState<Record<number, { isCorrect: boolean; feedback: string }>>({});
  const [dailyDone, setDailyDone] = useState<string[]>(() => loadDailyExamsDone());
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [timeLeftSec, setTimeLeftSec] = useState(0);
  const [totalTimeSec, setTotalTimeSec] = useState(0);
  const [reviewFilter, setReviewFilter] = useState<"wrong" | "all">("wrong");
  const examPanelRef = useRef<HTMLElement>(null);

  // Embedded Smart Tool Drawers inside ذاكر (Study Rap + Red Pen & Mistake Log)
  const [activeTool, setActiveTool] = useState<"none" | "rap" | "redpen">("none");

  // Study Rap state + Real-time Hip-Hop / Oriental Beat Engine
  const [rapTopic, setRapTopic] = useState("");
  const [rapLoading, setRapLoading] = useState(false);
  const [rapResult, setRapResult] = useState<StudyRapResult | null>(null);
  const [rapError, setRapError] = useState<string | null>(null);
  const [rapStyle, setRapStyle] = useState<RapBeatStyle>("oriental");
  const [rapBpm, setRapBpm] = useState(94);
  const [rapBeatVol, setRapBeatVol] = useState(0.32);
  const [rapPlaying, setRapPlaying] = useState(false);
  const [rapVocalLoading, setRapVocalLoading] = useState(false);
  const [rapStep, setRapStep] = useState(0);
  const [rapAudioData, setRapAudioData] = useState<{ base64: string; mimeType: string } | null>(null);
  const beatEngineRef = useRef<RapBeatEngine | null>(null);

  // Red Pen & Mistake Log state
  const [redTab, setRedTab] = useState<"grade" | "mistakes">("grade");
  const [redQuestion, setRedQuestion] = useState("");
  const [redAnswer, setRedAnswer] = useState("");
  const [redPhotoPreview, setRedPhotoPreview] = useState<string | null>(null);
  const [redPhotoPayload, setRedPhotoPayload] = useState<{ data: string; mimeType: string } | null>(null);
  const redFileRef = useRef<HTMLInputElement>(null);
  const [redLoading, setRedLoading] = useState(false);
  const [redResult, setRedResult] = useState<RedPenResult | null>(null);
  const [redError, setRedError] = useState<string | null>(null);

  const activeLang = selectedSubject?.lang || student.curriculumLang || dialect.lang;
  const curriculumCtx = {
    countryId: student.country,
    countryName: countryDef.name,
    curriculum: countryDef.curriculumLabel,
    curriculumLang: activeLang,
    grade: student.grade,
    term: effectiveTerm,
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setExplainError(null);
      setPhotoPreview(URL.createObjectURL(file));
      const encoded = await fileToBase64(file);
      setPhotoPayload(encoded);
      setPhotoAnalyzed(false);
      // Immediately start fast analysis of the compressed page photo!
      void handleExplain(undefined, undefined, encoded);
    } catch (err) {
      setExplainError(err instanceof Error ? err.message : "تعذّر قراءة الصورة.");
    }
  };

  const clearPhoto = () => {
    setPhotoPayload(null);
    setPhotoPreview(null);
    setPhotoAnalyzed(false);
    if (fileRef.current) fileRef.current.value = "";
    if (cameraFileRef.current) cameraFileRef.current.value = "";
  };

  const handleRedFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const encoded = await fileToBase64(file);
      setRedPhotoPayload(encoded);
      setRedPhotoPreview(URL.createObjectURL(file));
      setRedError(null);
    } catch (err) {
      setRedError(err instanceof Error ? err.message : "تعذّر قراءة صورة الحل.");
    }
  };

  const clearRedPhoto = () => {
    setRedPhotoPayload(null);
    setRedPhotoPreview(null);
    if (redFileRef.current) redFileRef.current.value = "";
  };

  const handleExplain = async (
    lessonOverride?: string,
    subjectOverride?: SubjectDef,
    photoOverride?: { data: string; mimeType: string; kb?: number }
  ) => {
    const targetSubject = subjectOverride || selectedSubject;
    const targetLesson = lessonOverride || activeLesson;
    const activePhoto = photoOverride || photoPayload;
    if (!targetLesson && !customQuestion.trim() && !activePhoto) {
      setExplainError("اختار درس، أو اكتب سؤالك، أو صوّر صفحة من كتابك الأول.");
      return;
    }

    stopSpeaking();
    setVoiceState("idle");
    setExplaining(true);
    setExplainError(null);
    setExplanation(null);
    setExplainView("note");
    setSlideIdx(0);
    setPhotoAnalyzed(Boolean(activePhoto));

    try {
      const res = await requestLessonExplanation({
        countryId: student.country,
        countryName: countryDef.name,
        curriculum: countryDef.curriculumLabel,
        curriculumLang: targetSubject?.lang || student.curriculumLang || dialect.lang,
        grade: student.grade,
        subject: targetSubject?.name || "عام",
        lesson: targetLesson,
        customPrompt:
          customQuestion.trim() ||
          (activePhoto
            ? "اقرأ نص الصفحة المصورة بدقة، واشرحه بأسلوب مبسط جداً ومختصر باللهجة المصرية مع أهم النقاط والأسئلة المتوقعة."
            : undefined),
        tone: voiceTone,
        imageBase64: activePhoto?.data,
        imageMimeType: activePhoto?.mimeType,
      });
      setExplanation(res);
      setRapTopic(res.title || targetLesson);
      onReward(20, 5, targetLesson ? `${targetSubject?.name || "عام"}: ${targetLesson}` : undefined);
      playTone("ok");
    } catch (err) {
      setExplainError(err instanceof Error ? err.message : "تعذّر تحضير الشرح حالياً.");
      playTone("err");
    } finally {
      setExplaining(false);
    }
  };

  const normalizeArabic = (val: string) =>
    val
      .trim()
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670]/g, "")
      .replace(/[أإآ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/\s+/g, " ");

  const submitExam = async (
    overrideQuestions?: QuizQuestion[],
    overrideAnswers?: Record<number, number>,
    overrideTopic?: string
  ) => {
    const qs = overrideQuestions || quizQuestions;
    if (!qs || qs.length === 0 || gradingExam) return;
    setGradingExam(true);
    const answers = overrideAnswers || userAnswers;
    const topicLabel = overrideTopic || quizTopic;
    let rightCount = 0;
    const nextWrittenRes: Record<number, { isCorrect: boolean; feedback: string }> = {};

    for (let i = 0; i < qs.length; i += 1) {
      const q = qs[i];
      if (q.questionType === "fill" || q.questionType === "short") {
        const studentTxt = (writtenAnswers[i] || "").trim();
        const expected = (q.correctText || "").trim();
        const variants = [expected, ...(q.acceptedAnswers || [])].filter(Boolean);
        const normStudent = normalizeArabic(studentTxt);
        let isRight = false;
        let feedback = q.explanation;

        if (!studentTxt) {
          isRight = false;
          feedback = `لم تكتب إجابة. الإجابة الصحيحة: ${expected}`;
        } else if (
          variants.some((v) => {
            const nv = normalizeArabic(v);
            return nv && (normStudent === nv || (nv.length >= 4 && normStudent.includes(nv)));
          })
        ) {
          isRight = true;
          feedback = "عاش يا بطل! إجابتك صح مية في المية!";
        } else {
          try {
            const graded = await requestGradeWritten({
              ...curriculumCtx,
              question: q.question,
              expectedAnswer: expected,
              studentAnswer: studentTxt,
              questionType: q.questionType,
            });
            isRight = graded.isCorrect;
            feedback = graded.feedback;
          } catch {
            isRight = false;
            feedback = `الإجابة النموذجية هي: ${expected}`;
          }
        }
        nextWrittenRes[i] = { isCorrect: isRight, feedback };
        if (isRight) {
          rightCount += 1;
        } else {
          onMistake(topicLabel, q.question, studentTxt || "لم يُجب عن السؤال", expected);
        }
      } else {
        const picked = answers[i];
        if (picked === q.correctIndex) {
          rightCount += 1;
        } else if (picked !== undefined) {
          onMistake(
            topicLabel,
            q.question,
            q.options[picked] ?? "",
            q.options[q.correctIndex] ?? ""
          );
        } else {
          onMistake(
            topicLabel,
            q.question,
            "لم يُجب عن السؤال",
            q.options[q.correctIndex] ?? ""
          );
        }
      }
    }

    setWrittenResults(nextWrittenRes);
    setQuizScore(rightCount);
    setQuizFinished(true);
    setGradingExam(false);
    setReviewFilter(rightCount < qs.length ? "wrong" : "all");

    const isPredictions = quizModeLabel === "predictions";
    const isDailyBonus = quizModeLabel === "daily" && quizSubjectName && !dailyDone.includes(quizSubjectName);
    if (isDailyBonus) {
      markDailyExamDone(quizSubjectName);
      setDailyDone(loadDailyExamsDone());
    }
    const coinReward = isPredictions ? 50 : rightCount * 4 + 10 + (isDailyBonus ? 35 : 0);
    onReward(rightCount * 15 + 20, coinReward);
    playGameSfx("coin");

    if (isPredictions || rightCount / qs.length >= 0.6) {
      onEarnCertificate(
        isPredictions ? `شهادة تفوق — امتحان التوقعات: ${quizSubjectName}` : topicLabel,
        `${rightCount} من ${qs.length}`
      );
      onCelebrate();
      playGameSfx("win");
      playTeacherCheer("bigwin", { voice: teacherVoice, countryId: student.country, force: true });
    } else {
      playTone("err");
      playTeacherCheer("miss", { voice: teacherVoice, countryId: student.country, force: true });
    }
  };

  // Live Exam Countdown Timer (auto-submits when time runs out!)
  useEffect(() => {
    if (!quizQuestions || quizFinished || quizLoading || timeLeftSec <= 0) return;
    const timer = window.setInterval(() => {
      setTimeLeftSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [quizQuestions, quizFinished, quizLoading, timeLeftSec > 0]);

  useEffect(() => {
    if (quizQuestions && !quizFinished && !quizLoading && totalTimeSec > 0 && timeLeftSec === 0) {
      submitExam();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeftSec]);

  const scrollToExamPanel = () => {
    window.setTimeout(() => {
      examPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  const handleStartQuiz = async (
    useQuickFallback = false,
    topicOverride?: string,
    infiniteMode = false,
    comprehensiveMode = false,
    dailyMode = false,
    subjectOverride?: string,
    predictionsMode = false
  ) => {
    const subjectName = subjectOverride || selectedSubject?.name || subjects[0]?.name || "مراجعة عامة";
    const topic = predictionsMode
      ? `امتحان التوقعات (أسئلة لا يخلو منها امتحان) — ${subjectName}`
      : dailyMode
        ? `الامتحان الشامل اليومي — ${subjectName}`
        : comprehensiveMode
          ? `${subjectName} — ${termLabel}`
          : topicOverride || activeLesson || customQuestion.trim() || subjectName;

    setQuizError(null);
    setQuizFinished(false);
    setQuizIndex(0);
    setUserAnswers({});
    setWrittenAnswers({});
    setWrittenResults({});
    setQuizScore(0);
    setReviewFilter("wrong");
    setQuizSubjectName(subjectName);
    setQuizModeLabel(
      useQuickFallback
        ? "quick"
        : predictionsMode
          ? "predictions"
          : dailyMode
            ? "daily"
            : infiniteMode
              ? "infinite"
              : "comprehensive"
    );

    if (useQuickFallback) {
      const shuffled = [...QUICK_CHALLENGE_BANK].sort(() => Math.random() - 0.5).slice(0, 10);
      setQuizTopic("اختبار سريع للمراجعة");
      setQuizQuestions(shuffled);
      const secs = shuffled.length * 45;
      setTimeLeftSec(secs);
      setTotalTimeSec(secs);
      scrollToExamPanel();
      return;
    }

    const targetCount = predictionsMode ? 10 : examCount;
    setQuizQuestions(null);
    setQuizLoading(true);
    scrollToExamPanel();
    try {
      const seen = loadSeenQuizQuestions();
      const res = await requestGeneratedQuiz({
        ...curriculumCtx,
        subject: subjectName,
        lesson: predictionsMode || comprehensiveMode || dailyMode ? `${subjectName} (${termLabel})` : topic,
        count: targetCount,
        difficulty: predictionsMode
          ? "أهم أسئلة التوقعات المتكررة (اختيار من متعدد وصح وغلط فقط)"
          : "متنوع (اختيار بابل شيت، صح وغلط، أكمل، واكتب الإجابة)",
        imageBase64: predictionsMode || comprehensiveMode || dailyMode ? undefined : photoPayload?.data,
        imageMimeType: predictionsMode || comprehensiveMode || dailyMode ? undefined : photoPayload?.mimeType,
        previousQuestions: dailyMode || predictionsMode ? [] : seen.slice(0, 45),
        infiniteMode,
        comprehensiveMode: comprehensiveMode || predictionsMode,
        dailyMode,
        predictionsMode,
        mixedWritten: !predictionsMode,
      });
      if (res.questions && res.questions.length > 0) {
        addSeenQuizQuestions(res.questions.map((q) => q.question));
        const secs = res.questions.length * 65;
        setTimeLeftSec(secs);
        setTotalTimeSec(secs);
        setQuizTopic(
          predictionsMode
            ? `امتحان التوقعات: ${subjectName}`
            : dailyMode
              ? `الامتحان الشامل اليومي: ${subjectName}`
              : comprehensiveMode
                ? `امتحان شامل: ${subjectName} (${termLabel})`
                : infiniteMode
                  ? `امتحان لا نهائي: ${res.topic || topic}`
                  : res.topic || topic
        );
        setQuizQuestions(res.questions);
      } else {
        throw new Error("لم يتم توليد أسئلة، حاول مرة تانية.");
      }
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : "تعذّر توليد الامتحان حالياً.");
      playTone("err");
    } finally {
      setQuizLoading(false);
    }
  };

  const handleSelectOption = (idx: number) => {
    if (!quizQuestions || quizFinished) return;
    playTone("tap");
    setUserAnswers((prev) => ({ ...prev, [quizIndex]: idx }));
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const stopRapPerformance = () => {
    beatEngineRef.current?.stop();
    stopSpeaking();
    setRapPlaying(false);
    setRapStep(0);
    setVoiceState("idle");
  };

  useEffect(() => {
    return () => {
      beatEngineRef.current?.stop();
    };
  }, []);

  const playRapSong = async (song: StudyRapResult, cachedVocal?: { base64: string; mimeType: string } | null) => {
    if (!beatEngineRef.current) {
      beatEngineRef.current = new RapBeatEngine();
    }
    const engine = beatEngineRef.current;
    stopSpeaking();
    setRapPlaying(true);
    engine.start({
      style: rapStyle,
      bpm: rapBpm,
      volume: rapBeatVol,
      onStep: (s) => setRapStep(s),
    });

    const lyrics = `${song.chorus}\n${song.verses.map((v) => v.lines.join(" / ")).join("\n")}`;
    let vocal = cachedVocal ?? rapAudioData;
    if (!vocal) {
      setRapVocalLoading(true);
      try {
        const res = await requestRapAudio({
          lyrics,
          voice: teacherVoice,
          countryId: student.country,
          lang: activeLang,
        });
        if (res.audioBase64) {
          vocal = { base64: res.audioBase64, mimeType: res.mimeType || "audio/wav" };
          setRapAudioData(vocal);
        }
      } catch {
        vocal = null;
      } finally {
        setRapVocalLoading(false);
      }
    }

    if (vocal) {
      await playRapVocalBase64(vocal.base64, vocal.mimeType, {
        onStart: () => setVoiceState("playing"),
        onEnd: () => {
          setVoiceState("idle");
          window.setTimeout(() => {
            beatEngineRef.current?.stop();
            setRapPlaying(false);
            setRapStep(0);
          }, 900);
        },
      });
    } else {
      await speakHumanTeacher(lyrics, {
        voice: teacherVoice,
        tone: "hype",
        countryId: student.country,
        lang: dialect.speechLang,
        onStart: () => setVoiceState("playing"),
        onEnd: () => {
          setVoiceState("idle");
          beatEngineRef.current?.stop();
          setRapPlaying(false);
        },
      });
    }
  };

  const handleGenerateRap = async (topicOverride?: string) => {
    const topic = (topicOverride || rapTopic || activeLesson || explanation?.title || selectedSubject?.name || "").trim();
    if (!topic) {
      setRapError("اكتب اسم الدرس أو القاعدة الأول علشان نحوّلها لراب حماسي.");
      return;
    }
    stopRapPerformance();
    setRapError(null);
    setRapLoading(true);
    setRapResult(null);
    setRapAudioData(null);
    setActiveTool("rap");
    try {
      const res = await requestStudyRap({
        ...curriculumCtx,
        subject: selectedSubject?.name || "عام",
        topic,
      });
      setRapResult(res);
      onReward(20, 10);
      playGameSfx("coin");
      void playRapSong(res, null);
    } catch (err) {
      setRapError(err instanceof Error ? err.message : "تعذّر توليد الراب الدراسي.");
    } finally {
      setRapLoading(false);
    }
  };

  const handleGradeRedPen = async () => {
    if (!redQuestion.trim() && !redAnswer.trim() && !redPhotoPayload) {
      setRedError("اكتب سؤالك وإجابتك أو صوّر ورقة حلك بالكاميرا الأول.");
      return;
    }
    setRedError(null);
    setRedLoading(true);
    setRedResult(null);
    try {
      const res = await requestRedPenGrading({
        ...curriculumCtx,
        subject: selectedSubject?.name || "عام",
        question: redQuestion.trim() || "تصحيح إجابة الطالب المرفقة",
        studentAnswer: redAnswer.trim() || "انظر الصورة المرفقة",
        imageBase64: redPhotoPayload?.data,
        imageMimeType: redPhotoPayload?.mimeType,
      });
      setRedResult(res);
      onReward(15, 5);
      if (res.score / Math.max(1, res.maxScore) >= 0.75) {
        onCelebrate();
      }
      // Save corrections automatically to كراسة أخطائي
      if (res.corrections && res.corrections.length > 0) {
        res.corrections.forEach((corr) => {
          onMistake(
            selectedSubject?.name || activeLesson || "مصحح القلم الأحمر",
            redQuestion.trim() || "تصحيح ورقة حل",
            redAnswer.trim() || "إجابة مرفقة بصورة",
            corr
          );
        });
      }
      playTone(res.score / Math.max(1, res.maxScore) >= 0.6 ? "ok" : "err");
      speakHumanTeacher(
        `درجتك ${res.score} من ${res.maxScore}. ${res.verdict}. ${res.teacherNote}`,
        { voice: teacherVoice, tone: voiceTone, countryId: student.country, lang: dialect.speechLang }
      );
    } catch (err) {
      setRedError(err instanceof Error ? err.message : "تعذّر تصحيح الإجابة حالياً.");
    } finally {
      setRedLoading(false);
    }
  };

  const toggleSpeak = async (text: string, forcedTone?: VoiceTone) => {
    if (voiceState !== "idle") {
      stopSpeaking();
      setVoiceState("idle");
      return;
    }
    setVoiceState("loading");
    await speakHumanTeacher(text, {
      voice: teacherVoice,
      tone: forcedTone || voiceTone,
      countryId: student.country,
      lang: activeLang === "fr" ? "fr-FR" : activeLang === "en" ? (student.country === "british" ? "en-GB" : "en-US") : dialect.speechLang,
      onStart: () => setVoiceState("playing"),
      onEnd: () => setVoiceState("idle"),
    });
  };

  const stopAskMicStreams = () => {
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop?.();
      } catch {
        // ignore
      }
      speechRecRef.current = null;
    }
    if (askStreamRef.current) {
      askStreamRef.current.getTracks().forEach((t) => t.stop());
      askStreamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (askRecorderRef.current && askRecorderRef.current.state !== "inactive") {
        try {
          askRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      stopAskMicStreams();
    };
  }, []);

  const handleVoiceAskToggle = async () => {
    setAskMicError(null);
    if (askMicStatus === "recording" && askRecorderRef.current) {
      askRecorderRef.current.stop();
      return;
    }
    if (askMicStatus === "thinking") return;

    unlockAudioEngine();

    if (!navigator.mediaDevices?.getUserMedia) {
      setAskMicError("open_chrome");
      return;
    }

    let stream: MediaStream;
    try {
      // Request microphone permission immediately on user click so mobile browsers always show the prompt
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      stopAskMicStreams();
      setAskMicError(describeMicrophoneError(err));
      setAskMicStatus("idle");
      return;
    }

    stopSpeaking();
    setVoiceState("idle");
    setVoiceReplyText(null);

    if (typeof MediaRecorder === "undefined") {
      stream.getTracks().forEach((t) => t.stop());
      setAskMicError("متصفحك لا يدعم تسجيل الصوت المباشر. جرّب متصفح Chrome أو Safari الحديث.");
      return;
    }

    try {
      askStreamRef.current = stream;
      const mimeType = pickAudioMimeType();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      askRecorderRef.current = recorder;
      askChunksRef.current = [];

      // Optional SpeechRecognition live preview (does not replace MediaRecorder audio upload!)
      const SpeechRec =
        (window as unknown as { SpeechRecognition?: new () => { lang: string; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; start: () => void; stop: () => void }; webkitSpeechRecognition?: new () => { lang: string; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; start: () => void; stop: () => void } }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => { lang: string; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; start: () => void; stop: () => void } }).webkitSpeechRecognition;
      if (SpeechRec) {
        try {
          const rec = new SpeechRec();
          rec.lang = activeLang === "en" ? "en-US" : activeLang === "fr" ? "fr-FR" : dialect.speechLang;
          rec.interimResults = true;
          rec.onresult = (event) => {
            let liveText = "";
            for (let i = 0; i < event.results.length; i += 1) {
              liveText += event.results[i][0].transcript + " ";
            }
            if (liveText.trim()) setCustomQuestion(liveText.trim());
          };
          rec.start();
          speechRecRef.current = rec;
        } catch {
          // optional enhancement only
        }
      }

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          askChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stopAskMicStreams();
        const blob = new Blob(askChunksRef.current, { type: mimeType || "audio/webm" });
        askChunksRef.current = [];
        if (blob.size < 400) {
          setAskMicStatus("idle");
          return;
        }
        setAskMicStatus("thinking");
        try {
          const encoded = await blobToBase64(blob);
          const res = await requestAudioAsk({
            ...curriculumCtx,
            subject: selectedSubject?.name || "عام",
            lesson: activeLesson,
            tone: voiceTone,
            studentName: student.name,
            audioBase64: encoded.data,
            mimeType: encoded.mimeType,
          });
          if (res.transcript) {
            setCustomQuestion(res.transcript);
          }
          setVoiceReplyText(res.reply);
          setAskMicStatus("replying");
          onReward(10, 3);
          await speakHumanTeacher(res.reply, {
            voice: teacherVoice,
            tone: voiceTone,
            countryId: student.country,
            lang: dialect.speechLang,
            onStart: () => setAskMicStatus("replying"),
            onEnd: () => setAskMicStatus("idle"),
          });
        } catch (err) {
          setAskMicStatus("idle");
          setAskMicError(err instanceof Error ? err.message : "تعذّر فهم سؤالك الصوتي، جرّب تاني.");
        }
      };

      recorder.start();
      setAskMicStatus("recording");
    } catch (err) {
      stopAskMicStreams();
      setAskMicError(describeMicrophoneError(err));
      setAskMicStatus("idle");
    }
  };

  const completedCount = student.completedLessons.length;
  const isExplainLtr = activeLang === "en" || activeLang === "fr";

  if (isLiteracyGrade(student.grade)) {
    return (
      <LiteracyHub
        student={student}
        teacherVoice={teacherVoice}
        voiceTone={voiceTone}
        onReward={(xp, coins) => onReward(xp, coins)}
        onCelebrate={onCelebrate}
        onOpenCall={onOpenCall}
      />
    );
  }

  if (isKindergartenGrade(student.grade)) {
    return (
      <KindergartenHub
        student={student}
        teacherVoice={teacherVoice}
        voiceTone={voiceTone}
        onReward={(xp, coins) => onReward(xp, coins)}
        onCelebrate={onCelebrate}
        onOpenCall={onOpenCall}
      />
    );
  }

  return (
    <div className="space-y-7 animate-fade-up">
      {/* Vibrant Hero Banner */}
      <section className="rounded-3xl bg-linear-to-l from-royal-800 via-royal-700 to-teal-600 text-white p-6 lg:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-md no-print">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs sm:text-sm text-teal-100 font-medium">
            <span>{countryDef.name}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{student.grade}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span className="tabular-nums">{completedCount} درس مكتمل</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
            أهلاً يا بطل يا {student.name}، جاهز للتفوق النهاردة؟
          </h1>
          <p className="text-sm sm:text-base text-blue-100 leading-relaxed">
            المنهج المفعّل: <strong className="text-amber-300">{countryDef.curriculumLabel}</strong> — <strong className="text-white">{termLabel}</strong>.
          </p>

          {/* Smart Term Selector (Auto-switches to Full Year for Grade 12!) */}
          <div className="pt-2 flex flex-wrap items-center gap-2">
            {isFullYear ? (
              <div className="h-9 px-4 rounded-xl bg-amber-400/20 border border-amber-300/60 text-amber-200 text-xs sm:text-sm font-display font-extrabold inline-flex items-center gap-2">
                <span>المنهج الكامل (عام دراسي كامل)</span>
              </div>
            ) : (
              <div className="inline-flex items-center p-1 bg-white/15 backdrop-blur-xs rounded-xl">
                <button
                  type="button"
                  onClick={() => onTermChange("term1")}
                  className={`px-3.5 py-1.5 text-xs font-display font-extrabold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    effectiveTerm === "term1"
                      ? "bg-amber-400 text-slate-950 shadow-xs"
                      : "text-white/90 hover:text-white"
                  }`}
                >
                  الترم الأول
                </button>
                <button
                  type="button"
                  onClick={() => onTermChange("term2")}
                  className={`px-3.5 py-1.5 text-xs font-display font-extrabold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    effectiveTerm === "term2"
                      ? "bg-amber-400 text-slate-950 shadow-xs"
                      : "text-white/90 hover:text-white"
                  }`}
                >
                  الترم الثاني
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="inline-flex items-center p-1 bg-white/15 backdrop-blur-xs rounded-xl">
            <button
              type="button"
              onClick={() => onVoiceToneChange("hype")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                voiceTone === "hype"
                  ? "bg-white text-royal-800 shadow-xs"
                  : "text-white/90 hover:text-white"
              }`}
            >
              شرح حماسي
            </button>
            <button
              type="button"
              onClick={() => onVoiceToneChange("calm")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                voiceTone === "calm"
                  ? "bg-white text-royal-800 shadow-xs"
                  : "text-white/90 hover:text-white"
              }`}
            >
              شرح هادي
            </button>
          </div>
          <button
            type="button"
            disabled={quizLoading}
            onClick={() => handleStartQuiz(false, undefined, false, true)}
            className="h-10 px-4 bg-linear-to-l from-amber-400 to-orange-500 hover:brightness-105 disabled:opacity-60 text-slate-950 text-xs sm:text-sm font-display font-extrabold rounded-xl transition-all whitespace-nowrap shadow-sm cursor-pointer inline-flex items-center gap-1.5"
          >
            {quizLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardCheck className="w-4 h-4" />}
            <span>امتحان شامل على المنهج 📝</span>
          </button>
        </div>
      </section>

      {/* Standalone Values & Faith Oasis Entry Card (Separate from Ministry subjects) */}
      <ValuesOasisCard
        stage={/الابتدائي/.test(student.grade) ? "primary" : "middle_sec"}
        onOpen={(faith) => setOasisState({ open: true, faith })}
      />

      {/* Joyful Interactive Smart Tools Strip inside ذاكر */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 no-print">
        {/* Call the Teacher Live */}
        <button
          type="button"
          onClick={() => onOpenCall(activeLesson || selectedSubject?.name)}
          className="rounded-3xl bg-linear-to-bl from-teal-500 via-emerald-600 to-teal-700 text-white p-5 text-right flex flex-col justify-between gap-4 shadow-md hover:-translate-y-0.5 transition-transform cursor-pointer"
        >
          <div className="flex items-center justify-between w-full">
            <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center">
              <PhoneCall className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-emerald-100">اتصال مباشر</span>
          </div>
          <div>
            <h2 className="font-display text-lg font-extrabold">رن على المستر 📞</h2>
            <p className="text-xs text-emerald-50 mt-1 leading-relaxed">
              مكالمة لايف بالصوت أو الكتابة، يرد عليك المستر فوراً بلهجة {dialect.dialectLabel}!
            </p>
          </div>
        </button>

        {/* Time Machine (Requested: deep navy card with emerald green button "ادخل آلة الزمن") */}
        <div className="rounded-3xl bg-linear-to-bl from-[#0f172a] via-[#172554] to-[#0f172a] text-white p-5 flex flex-col justify-between gap-4 shadow-md border border-blue-900/60">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
                <Hourglass className="w-5 h-5 text-emerald-300" />
              </div>
              <span className="text-xs font-bold text-emerald-300">محاكاة تفاعلية</span>
            </div>
            <h2 className="font-display text-lg font-extrabold pt-1">
              آلة الزمن والمحاكاة الحية ⏳
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              ادخل جوّه الدرس واتكلم مباشرة مع شخصياته التاريخية والعلمية!
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenTimeMachine(selectedSubject?.name || "عام", activeLesson)}
            className="h-10 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-display font-extrabold text-xs cursor-pointer transition-colors"
          >
            ادخل آلة الزمن
          </button>
        </div>

        {/* Arcade 7 Educational Games Banner */}
        <button
          type="button"
          onClick={onOpenGames}
          className="rounded-3xl bg-linear-to-bl from-orange-500 via-amber-500 to-rose-500 text-white p-5 text-right flex flex-col justify-between gap-4 shadow-md hover:-translate-y-0.5 transition-transform cursor-pointer sm:col-span-2 lg:col-span-1"
        >
          <div className="flex items-center justify-between w-full">
            <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-amber-100">7 ألعاب كاملة</span>
          </div>
          <div>
            <h2 className="font-display text-lg font-extrabold">صالة الألعاب التعليمية الحماسية</h2>
            <p className="text-xs text-orange-50 mt-1 leading-relaxed">
              سباق الصاروخ، المليون، البالونات، الألغاز، برج التوازن والمزيد — بمنهجك أو ثقافة عامة!
            </p>
          </div>
        </button>
      </section>

      {/* Quick Inline Tool Buttons: Study Rap + Red Pen & Mistake Log */}
      <section className="flex flex-wrap items-center gap-3 no-print">
        <button
          type="button"
          onClick={() => setActiveTool((t) => (t === "rap" ? "none" : "rap"))}
          className={`h-11 px-5 rounded-2xl font-display font-bold text-sm inline-flex items-center gap-2 transition-all cursor-pointer shadow-xs ${
            activeTool === "rap"
              ? "bg-linear-to-l from-orange-500 to-rose-500 text-white"
              : "bg-white dark:bg-slate-900 border-2 border-orange-300 dark:border-orange-700 text-orange-700 dark:text-orange-300 hover:bg-orange-50 dark:hover:bg-orange-950/30"
          }`}
        >
          <Mic className="w-4 h-4" />
          <span>الراب الدراسي الحماسي 🎤</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setRedTab("grade");
            setActiveTool((t) => (t === "redpen" ? "none" : "redpen"));
          }}
          className={`h-11 px-5 rounded-2xl font-display font-bold text-sm inline-flex items-center gap-2 transition-all cursor-pointer shadow-xs ${
            activeTool === "redpen"
              ? "bg-linear-to-l from-rose-600 to-red-600 text-white"
              : "bg-white dark:bg-slate-900 border-2 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30"
          }`}
        >
          <PenTool className="w-4 h-4" />
          <span>مصحح القلم الأحمر وكراسة الأخطاء ✍️</span>
          {mistakes.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-mono tabular-nums">
              {mistakes.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => void handleOpenLessonBooklet()}
          className="h-11 px-5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-royal-300 dark:border-blue-700 text-royal-800 dark:text-blue-300 hover:bg-royal-50 dark:hover:bg-blue-950/30 font-display font-bold text-sm inline-flex items-center gap-2 transition-all cursor-pointer shadow-xs"
        >
          <FileText className="w-4 h-4" />
          <span>📖 فتح المذكرة</span>
        </button>

        <button
          type="button"
          disabled={downloadingPdf}
          onClick={() => void handleDownloadCurrentBooklet()}
          className="h-11 px-5 rounded-2xl bg-linear-to-l from-royal-700 to-teal-600 hover:brightness-105 disabled:opacity-60 text-white font-display font-extrabold text-sm inline-flex items-center gap-2 transition-all cursor-pointer shadow-xs"
        >
          {downloadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          <span>{downloadingPdf ? "جاري التجهيز..." : "📥 تحميل المذكرة PDF"}</span>
        </button>
      </section>

      {pdfNotice && (
        <div className="px-5 py-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-sm font-bold text-emerald-800 dark:text-emerald-200 text-center no-print animate-fade-up">
          {pdfNotice}
        </div>
      )}

      {/* Daily Comprehensive Exam Section (متجدد يومياً لكل مادة!) */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 no-print shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
              <span>متجدد يومياً</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[11px] font-mono tabular-nums">
                +35 عملة مكافأة اليوم
              </span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">
              الامتحان الشامل اليومي لكل مادة 📅
            </h2>
          </div>
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
            أتممت اليوم: {dailyDone.length} / {subjects.length}
          </span>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-1">
          {subjects.map((subj) => {
            const completedToday = dailyDone.includes(subj.name);
            return (
              <button
                key={`daily-${subj.id}`}
                type="button"
                disabled={quizLoading}
                onClick={() => handleStartQuiz(false, undefined, false, true, true, subj.name)}
                className={`shrink-0 min-w-[165px] p-3.5 rounded-2xl border-2 text-right transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                  completedToday
                    ? "border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/30"
                    : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-royal-500"
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className={`font-display text-xs font-extrabold ${subj.accent}`}>{subj.code}</span>
                  {completedToday ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300">+35 🪙</span>
                  )}
                </div>
                <div className="font-display text-sm font-extrabold text-slate-900 dark:text-white truncate">
                  {subj.name}
                </div>
                <div className="text-[11px] font-bold text-royal-700 dark:text-blue-400">
                  {completedToday ? "إعادة للتدريب" : "ابدأ امتحان اليوم ←"}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Inline Study Rap Panel (Sung Egyptian Vocals + Real-Time Hip-Hop/Oriental Beat!) */}
      {activeTool === "rap" && (
        <section className="bg-white dark:bg-slate-900 border-2 border-orange-400 rounded-3xl p-6 lg:p-8 space-y-5 animate-pop-in no-print shadow-lg">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-extrabold text-orange-700 dark:text-orange-400">
                الراب الدراسي المغنّى 🎤🔥 (إيقاع حي + صوت المستر)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                المستر بيغنّي كلمات الدرس بإيقاع موسيقي حماسي وصوت مصري واضح — اختار الإيقاع والسرعة وشغّل!
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                stopRapPerformance();
                setActiveTool("none");
              }}
              aria-label="إغلاق الراب"
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={rapTopic}
              onChange={(e) => setRapTopic(e.target.value)}
              placeholder={activeLesson || "اكتب اسم الدرس أو القانون (مثال: قانون نيوتن الأول)..."}
              className="flex-1 h-11 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
            <button
              type="button"
              disabled={rapLoading}
              onClick={() => handleGenerateRap()}
              className="h-11 px-6 rounded-xl bg-linear-to-l from-orange-500 to-rose-500 hover:brightness-105 disabled:opacity-60 text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {rapLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
              <span>{rapLoading ? "بنألف الإيقاع والكلمات..." : "غنّي الدرس راب الآن 🎧"}</span>
            </button>
          </div>

          {/* Beat Studio Controls */}
          <div className="p-3.5 rounded-2xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-amber-300">الإيقاع:</span>
              {(
                [
                  { id: "oriental", label: "شرقي حماسي 🥁" },
                  { id: "trap", label: "تراب سريع ⚡" },
                  { id: "boombap", label: "بوم باب 🎶" },
                ] as const
              ).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setRapStyle(b.id);
                    beatEngineRef.current?.setStyle(b.id);
                  }}
                  className={`h-8 px-3 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    rapStyle === b.id ? "bg-amber-400 text-slate-950" : "bg-white/10 hover:bg-white/20 text-white"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="flex items-center gap-2">
                <span className="text-slate-300 tabular-nums">السرعة: {rapBpm}</span>
                <input
                  type="range"
                  min={80}
                  max={114}
                  value={rapBpm}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setRapBpm(val);
                    beatEngineRef.current?.setBpm(val);
                  }}
                  className="w-20 accent-amber-400"
                />
              </label>
              <label className="flex items-center gap-2">
                <span className="text-slate-300">صوت الإيقاع</span>
                <input
                  type="range"
                  min={0}
                  max={0.75}
                  step={0.05}
                  value={rapBeatVol}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setRapBeatVol(val);
                    beatEngineRef.current?.setVolume(val);
                  }}
                  className="w-20 accent-emerald-400"
                />
              </label>
            </div>
          </div>

          {rapError && <p className="text-xs text-red-600">{rapError}</p>}

          {rapResult && (
            <div className="rounded-2xl bg-linear-to-br from-slate-900 via-[#1f1635] to-orange-950 text-white border border-orange-500/40 p-6 space-y-5 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl font-extrabold text-amber-300">
                    {rapResult.songTitle}
                  </h3>
                  <p className="text-xs text-orange-200">{rapResult.tempoHint}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={rapVocalLoading}
                    onClick={() => (rapPlaying ? stopRapPerformance() : void playRapSong(rapResult))}
                    className={`h-10 px-5 rounded-xl text-sm font-display font-extrabold inline-flex items-center gap-2 cursor-pointer transition-all ${
                      rapPlaying
                        ? "bg-rose-500 hover:bg-rose-600 text-white"
                        : "bg-linear-to-l from-amber-400 to-orange-500 text-slate-950"
                    }`}
                  >
                    {rapVocalLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : rapPlaying ? (
                      <Square className="w-4 h-4 fill-white" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                    <span>
                      {rapVocalLoading
                        ? "جاري تحضير غناء المستر..."
                        : rapPlaying
                          ? "إيقاف الأغنية"
                          : "شغّل الأغنية بالإيقاع 🔥"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Equalizer Beat Visualizer */}
              <div className="flex items-end justify-center gap-1.5 h-10" aria-hidden="true">
                {Array.from({ length: 16 }).map((_, i) => {
                  const active = rapPlaying && (i === rapStep || (i + 4) % 16 === rapStep);
                  const h = rapPlaying ? (active ? 36 : 10 + ((i * 7 + rapStep * 5) % 18)) : 6;
                  return (
                    <span
                      key={i}
                      className={`w-2 rounded-full transition-all duration-100 ${
                        active ? "bg-amber-400" : rapPlaying ? "bg-orange-500/70" : "bg-white/20"
                      }`}
                      style={{ height: `${h}px` }}
                    />
                  );
                })}
              </div>

              <div className="p-4 rounded-xl bg-white/10 border border-amber-400/40 font-display font-extrabold text-base text-amber-200 whitespace-pre-line leading-8 text-center">
                {rapResult.chorus}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {rapResult.verses.map((v, i) => (
                  <div
                    key={i}
                    className={`p-4 rounded-xl border transition-all space-y-1.5 ${
                      rapPlaying && Math.floor(rapStep / 8) === i % 2
                        ? "bg-white/15 border-amber-400/60"
                        : "bg-white/5 border-white/10"
                    }`}
                  >
                    <div className="text-xs font-bold text-orange-300">{v.label}</div>
                    <ul className="space-y-1 text-sm text-white leading-7">
                      {v.lines.map((line, k) => (
                        <li key={k}>{line}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <p className="text-xs font-bold text-emerald-300">
                سر الحفظ: {rapResult.memorizeTip}
              </p>
            </div>
          )}
        </section>
      )}

      {/* Inline Red Pen Grader & Mistake Notebook Panel */}
      {activeTool === "redpen" && (
        <section className="bg-white dark:bg-slate-900 border-2 border-rose-400 rounded-3xl p-6 lg:p-8 space-y-5 animate-pop-in no-print">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setRedTab("grade")}
                className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                  redTab === "grade"
                    ? "bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                مصحح القلم الأحمر
              </button>
              <button
                type="button"
                onClick={() => setRedTab("mistakes")}
                className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                  redTab === "mistakes"
                    ? "bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                كراسة أخطائي ({mistakes.length})
              </button>
            </div>
            <button
              type="button"
              onClick={() => setActiveTool("none")}
              aria-label="إغلاق مصحح القلم الأحمر"
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {redTab === "grade" ? (
            <div className="space-y-4">
              <input
                type="text"
                value={redQuestion}
                onChange={(e) => setRedQuestion(e.target.value)}
                placeholder="السؤال (اختياري لو صورت ورقة الأسئلة والحل)..."
                className="w-full h-11 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
              <textarea
                value={redAnswer}
                onChange={(e) => setRedAnswer(e.target.value)}
                rows={3}
                placeholder="اكتب إجابتك هنا علشان المستر يصححها بالقلم الأحمر ويحفظ أخطاءك تلقائياً..."
                className="w-full p-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />

              {redPhotoPreview && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <img
                    src={redPhotoPreview}
                    alt="صورة ورقة الحل"
                    className="w-16 h-16 rounded-lg object-cover"
                  />
                  <div className="flex-1 text-xs text-slate-600 dark:text-slate-300">
                    تم إرفاق صورة ورقة حلك للتصحيح بالقلم الأحمر.
                  </div>
                  <button
                    type="button"
                    onClick={clearRedPhoto}
                    className="text-xs text-red-600 font-bold cursor-pointer"
                  >
                    حذف
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={redFileRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleRedFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => redFileRef.current?.click()}
                  className="h-10 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>صوّر ورقة الحل</span>
                </button>
                <button
                  type="button"
                  disabled={redLoading}
                  onClick={handleGradeRedPen}
                  className="h-10 px-6 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-display font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  {redLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <PenTool className="w-4 h-4" />}
                  <span>{redLoading ? "جاري التصحيح..." : "صحّح بالقلم الأحمر"}</span>
                </button>
              </div>

              {redError && <p className="text-xs text-red-600">{redError}</p>}

              {redResult && (
                <div className="p-5 rounded-2xl bg-rose-50/70 dark:bg-rose-950/20 border-2 border-rose-200 dark:border-rose-900 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="font-display text-2xl font-extrabold text-rose-700 dark:text-rose-400 tabular-nums">
                      الدرجة: {redResult.score} / {redResult.maxScore}
                    </div>
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      {redResult.verdict}
                    </span>
                  </div>
                  {redResult.strengths.length > 0 && (
                    <div>
                      <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-1">
                        نقاط قوة في حلك:
                      </div>
                      <ul className="text-sm text-slate-700 dark:text-slate-300 space-y-1">
                        {redResult.strengths.map((s, i) => (
                          <li key={i}>• {s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {redResult.corrections.length > 0 && (
                    <div>
                      <div className="text-xs font-bold text-rose-700 dark:text-rose-400 mb-1">
                        تصحيحات القلم الأحمر (تم حفظها في كراسة أخطائك):
                      </div>
                      <ul className="text-sm text-rose-800 dark:text-rose-200 space-y-1">
                        {redResult.corrections.map((c, i) => (
                          <li key={i}>✗ {c}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
                    <strong className="text-emerald-700 dark:text-emerald-400 block mb-1">
                      الإجابة النموذجية:
                    </strong>
                    {redResult.modelAnswer}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{redResult.teacherNote}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {mistakes.length === 0 ? (
                <div className="text-center py-8 text-sm text-slate-500">
                  كراسة أخطائك نظيفة تماماً! ممتاز يا بطل.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {mistakes.map((m) => (
                    <div key={m.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-xs text-slate-500">
                          {m.topic} · تكرر {m.times} مرة · {m.lastDate}
                        </div>
                        <div className="font-display font-bold text-sm text-slate-900 dark:text-white">
                          {m.question}
                        </div>
                        <div className="text-xs text-rose-600">إجابتك: {m.wrongAnswer}</div>
                        <div className="text-xs text-emerald-700 dark:text-emerald-400 font-bold">
                          التصحيح: {m.correctAnswer}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            speakHumanTeacher(`السؤال: ${m.question}. والتصحيح هو: ${m.correctAnswer}`, {
                              voice: teacherVoice,
                              tone: voiceTone,
                              countryId: student.country,
                              lang: dialect.speechLang,
                            })
                          }
                          className="h-8 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>اسمع</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onClearMistake(m.id)}
                          aria-label="حذف من كراسة الأخطاء"
                          className="h-8 px-2.5 rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Active Comprehensive & Infinite Exam Panel (10–15 varied questions + Timer + Instant Review) */}
      {(quizLoading || quizQuestions) && (
        <section
          ref={examPanelRef}
          className="bg-white dark:bg-slate-900 border-2 border-royal-500 rounded-3xl p-6 lg:p-8 space-y-6 no-print shadow-lg"
        >
          {quizLoading ? (
            <div className="py-12 text-center space-y-4">
              <Loader2 className="w-11 h-11 animate-spin text-royal-700 dark:text-blue-400 mx-auto" />
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                جاري إعداد امتحان {examCount} سؤالاً جديداً ومتنوعاً...
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                يتم التوليد من منهج <strong>{countryDef.name}</strong> · <strong>{student.grade}</strong> · <strong>{termLabel}</strong> (اختيار من متعدد، صح وخطأ، وأسئلة مستويات عليا).
              </p>
            </div>
          ) : quizQuestions ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <p className="text-xs font-bold text-royal-700 dark:text-blue-400">
                    {countryDef.name} · {student.grade} · {termLabel}
                  </p>
                  <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                    {quizTopic}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {!quizFinished && (
                    <div
                      className={`h-9 px-3.5 rounded-xl font-mono text-sm font-bold inline-flex items-center gap-1.5 tabular-nums ${
                        timeLeftSec <= 60
                          ? "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 animate-pulse"
                          : "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300"
                      }`}
                    >
                      <Clock className="w-4 h-4" />
                      <span>{formatTimer(timeLeftSec)}</span>
                    </div>
                  )}
                  {!quizFinished && (
                    <button
                      type="button"
                      onClick={() => toggleSpeak(quizQuestions[quizIndex].question)}
                      className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-royal-700 dark:text-blue-400 inline-flex items-center gap-1 cursor-pointer"
                    >
                      {voiceState !== "idle" ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      <span>اسمع</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setQuizQuestions(null)}
                    className="h-9 px-3 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    إغلاق
                  </button>
                </div>
              </div>

              {quizFinished ? (
                <div className="space-y-6">
                  {/* Result Banner */}
                  <div className="rounded-2xl bg-linear-to-l from-royal-800 via-royal-700 to-teal-600 text-white p-6 sm:p-8 text-center space-y-3">
                    <div className="font-display text-4xl sm:text-5xl font-extrabold tabular-nums">
                      {quizScore} / {quizQuestions.length}
                    </div>
                    <div className="text-lg font-display font-bold text-amber-300 tabular-nums">
                      النسبة المئوية: {Math.round((quizScore / quizQuestions.length) * 100)}%
                    </div>
                    <p className="text-sm sm:text-base text-blue-100 max-w-xl mx-auto">
                      {quizModeLabel === "predictions"
                        ? `مبروك يا ${student.name}! خلصت امتحان التوقعات، وتم إصدار شهادة تفوق باسمك وإضافة 50 عملة ذهبية لحصالتك 🪙🎉`
                        : quizScore / quizQuestions.length >= 0.85
                          ? "ممتاز يا بطل! مستوى رائع وشهادة التفوق اتسجلت في حسابك 🎉"
                          : quizScore / quizQuestions.length >= 0.6
                            ? "عاش جداً! عدّيت الامتحان بنجاح وتم إصدار شهادة تفوق جديدة باسمك."
                            : "محاولة حلوة يا بطل! راجع شرح الإجابات الغلط بالأسفل وجرّب امتحان جديد مختلف تماماً."}
                    </p>
                    {quizModeLabel === "predictions" && (
                      <div className="inline-flex flex-wrap items-center justify-center gap-2 px-4 py-2 rounded-full bg-amber-400 text-slate-950 font-display font-extrabold text-xs sm:text-sm shadow-md">
                        <Award className="w-4 h-4" />
                        <span>شهادة تفوق باسم: {student.name} · +50 عملة ذهبية 🪙</span>
                      </div>
                    )}
                    <p className="text-xs text-teal-100 tabular-nums">
                      الوقت المستغرق: {formatTimer(Math.max(0, totalTimeSec - timeLeftSec))}
                    </p>

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        disabled={quizLoading}
                        onClick={() =>
                          handleStartQuiz(
                            false,
                            activeLesson || selectedSubject?.name,
                            true,
                            quizModeLabel === "comprehensive" || quizModeLabel === "predictions",
                            false,
                            selectedSubject?.name,
                            quizModeLabel === "predictions"
                          )
                        }
                        className="h-11 px-6 bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-display font-extrabold rounded-xl inline-flex items-center gap-2 shadow-md cursor-pointer"
                      >
                        <RefreshCw className="w-4 h-4" />
                        <span>امتحان جديد مختلف تماماً 🔄</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuizQuestions(null)}
                        className="h-11 px-5 bg-white/15 hover:bg-white/25 text-white text-sm font-bold rounded-xl cursor-pointer"
                      >
                        العودة للدروس
                      </button>
                    </div>
                  </div>

                  {/* Wrong / All Answer Review with Explanations */}
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                        تصحيح الامتحان وشرح الإجابات الصحيحة
                      </h3>
                      <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                        <button
                          type="button"
                          onClick={() => setReviewFilter("wrong")}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                            reviewFilter === "wrong"
                              ? "bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-400 shadow-xs"
                              : "text-slate-600 dark:text-slate-400"
                          }`}
                        >
                          الأخطاء فقط ({quizQuestions.length - quizScore})
                        </button>
                        <button
                          type="button"
                          onClick={() => setReviewFilter("all")}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                            reviewFilter === "all"
                              ? "bg-white dark:bg-slate-900 text-royal-700 dark:text-blue-400 shadow-xs"
                              : "text-slate-600 dark:text-slate-400"
                          }`}
                        >
                          كل الأسئلة ({quizQuestions.length})
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {quizQuestions.map((q, i) => {
                        const isWritten = q.questionType === "fill" || q.questionType === "short";
                        const picked = userAnswers[i];
                        const writtenVal = (writtenAnswers[i] || "").trim();
                        const wRes = writtenResults[i];
                        const isRight = isWritten ? Boolean(wRes?.isCorrect) : picked === q.correctIndex;
                        if (reviewFilter === "wrong" && isRight) return null;
                        const correctDisplay = isWritten ? q.correctText || "" : q.options[q.correctIndex];
                        const studentDisplay = isWritten
                          ? writtenVal || "لم تُجب"
                          : picked !== undefined
                            ? q.options[picked]
                            : "لم تُجب";
                        const typeLabel =
                          q.questionType === "tf"
                            ? "صح أم خطأ"
                            : q.questionType === "fill"
                              ? "أكمل الفراغ"
                              : q.questionType === "short"
                                ? "اكتب الإجابة"
                                : q.questionType === "logic"
                                  ? "مستويات عليا"
                                  : "بابل شيت";
                        return (
                          <div
                            key={i}
                            className={`p-4 rounded-2xl border-2 space-y-2 ${
                              isRight
                                ? "border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20"
                                : "border-rose-200 dark:border-rose-900 bg-rose-50/50 dark:bg-rose-950/20"
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-600 dark:text-slate-400 tabular-nums">
                                سؤال {i + 1} · {typeLabel}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  speakHumanTeacher(
                                    `السؤال: ${q.question}. الإجابة الصحيحة هي: ${correctDisplay}. السبب: ${q.explanation}`,
                                    { voice: teacherVoice, tone: "calm", countryId: student.country, lang: dialect.speechLang }
                                  )
                                }
                                className="h-7 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer bg-white dark:bg-slate-900"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                                <span>اسمع الشرح</span>
                              </button>
                            </div>
                            <p className="font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                              {q.question}
                            </p>
                            <div className="text-xs sm:text-sm space-y-1">
                              {!isRight && (
                                <div className="text-rose-700 dark:text-rose-300 font-medium">
                                  ✗ إجابتك: {studentDisplay}
                                </div>
                              )}
                              <div className="text-emerald-700 dark:text-emerald-300 font-bold">
                                ✓ الإجابة الصحيحة: {correctDisplay}
                              </div>
                            </div>
                            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                              <strong className="text-royal-700 dark:text-blue-400 ml-1">سبب الإجابة:</strong>
                              {isWritten && wRes?.feedback ? wRes.feedback : q.explanation}
                            </div>
                          </div>
                        );
                      })}
                      {reviewFilter === "wrong" && quizScore === quizQuestions.length && (
                        <div className="p-6 text-center text-emerald-700 dark:text-emerald-300 font-display font-bold">
                          علامة كاملة! ما عندكش ولا غلطة واحدة 🏆
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                (() => {
                  const current = quizQuestions[quizIndex];
                  const isWrittenQ = current.questionType === "fill" || current.questionType === "short";
                  const isAnsweredFn = (i: number) => {
                    const q = quizQuestions[i];
                    if (q.questionType === "fill" || q.questionType === "short") {
                      return Boolean((writtenAnswers[i] || "").trim());
                    }
                    return userAnswers[i] !== undefined;
                  };
                  const answeredCount = quizQuestions.filter((_, i) => isAnsweredFn(i)).length;
                  const chosen = userAnswers[quizIndex];
                  const bubbleLetters = ["أ", "ب", "ج", "د"];
                  const typeBadge =
                    current.questionType === "tf"
                      ? "صح أم خطأ"
                      : current.questionType === "fill"
                        ? "أكمل الفراغ ✏️"
                        : current.questionType === "short"
                          ? "اكتب الإجابة ✍️"
                          : current.questionType === "logic"
                            ? "بابل شيت · مستويات عليا"
                            : "اختيار من متعدد (بابل شيت)";
                  return (
                    <div className="space-y-5">
                      {/* Question Navigator Pills */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {quizQuestions.map((_, i) => {
                          const isCurrent = i === quizIndex;
                          const isAnswered = isAnsweredFn(i);
                          return (
                            <button
                              key={i}
                              type="button"
                              onClick={() => setQuizIndex(i)}
                              className={`h-8 min-w-8 px-2 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer tabular-nums ${
                                isCurrent
                                  ? "bg-royal-700 text-white ring-2 ring-royal-300"
                                  : isAnswered
                                    ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                              }`}
                            >
                              {i + 1}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <div className="flex items-center gap-2">
                          <span>
                            سؤال {quizIndex + 1} من {quizQuestions.length}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-royal-50 dark:bg-blue-950/50 text-royal-700 dark:text-blue-300 font-bold text-[11px]">
                            {typeBadge}
                          </span>
                        </div>
                        <span>تم حل: {answeredCount} / {quizQuestions.length}</span>
                      </div>

                      <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-linear-to-l from-teal-500 to-royal-700 transition-transform origin-right duration-200"
                          style={{
                            transform: `scaleX(${Math.max(0.05, answeredCount / quizQuestions.length)})`,
                          }}
                        />
                      </div>

                      <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-relaxed">
                        {current.question}
                      </h3>

                      {/* Interactive Answer Area: Fill/Short Text Input OR True/False OR Official Bubble Sheet */}
                      {isWrittenQ ? (
                        <div className="space-y-2.5">
                          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                            {current.questionType === "fill"
                              ? "اكتب الكلمة أو العبارة المناسبة لإكمال الجملة:"
                              : "اكتب إجابتك القصيرة هنا (المستر هيصححها بذكاء):"}
                          </label>
                          {current.questionType === "fill" ? (
                            <input
                              type="text"
                              value={writtenAnswers[quizIndex] || ""}
                              onChange={(e) =>
                                setWrittenAnswers((prev) => ({ ...prev, [quizIndex]: e.target.value }))
                              }
                              placeholder="اكتب إجابتك هنا..."
                              className="w-full h-13 px-4 rounded-2xl border-2 border-royal-300 dark:border-blue-800 bg-slate-50 dark:bg-slate-950 text-base font-bold text-slate-900 dark:text-white focus:outline-none focus:border-royal-600"
                            />
                          ) : (
                            <textarea
                              rows={3}
                              value={writtenAnswers[quizIndex] || ""}
                              onChange={(e) =>
                                setWrittenAnswers((prev) => ({ ...prev, [quizIndex]: e.target.value }))
                              }
                              placeholder="اكتب إجابتك النموذجية هنا..."
                              className="w-full p-4 rounded-2xl border-2 border-royal-300 dark:border-blue-800 bg-slate-50 dark:bg-slate-950 text-base font-medium text-slate-900 dark:text-white focus:outline-none focus:border-royal-600"
                            />
                          )}
                        </div>
                      ) : current.questionType === "tf" ? (
                        <div className="grid grid-cols-2 gap-4">
                          {current.options.map((opt, idx) => {
                            const isPicked = chosen === idx;
                            const isTrueBtn = idx === 0;
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => handleSelectOption(idx)}
                                className={`h-16 rounded-2xl border-2 font-display font-extrabold text-base sm:text-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                                  isPicked
                                    ? isTrueBtn
                                      ? "border-emerald-600 bg-emerald-600 text-white shadow-md scale-[1.02]"
                                      : "border-rose-600 bg-rose-600 text-white shadow-md scale-[1.02]"
                                    : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-royal-400 text-slate-800 dark:text-slate-100"
                                }`}
                              >
                                <span>{isTrueBtn ? "✓" : "✗"}</span>
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        /* Official Interactive Bubble Sheet (نظام البابل شيت) */
                        <div className="space-y-3 p-4 rounded-2xl bg-amber-50/40 dark:bg-slate-950/60 border border-amber-200/70 dark:border-slate-800">
                          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            ظلّل دائرة الإجابة الصحيحة (نظام البابل شيت):
                          </div>
                          <div className="grid sm:grid-cols-2 gap-3">
                            {current.options.map((opt, idx) => {
                              const isPicked = chosen === idx;
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => handleSelectOption(idx)}
                                  className={`p-3.5 rounded-2xl border-2 text-right text-sm font-bold transition-all flex items-center gap-3 cursor-pointer ${
                                    isPicked
                                      ? "border-slate-900 dark:border-amber-400 bg-royal-50 dark:bg-blue-950/60 text-royal-900 dark:text-amber-100 shadow-sm"
                                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:border-royal-400 text-slate-800 dark:text-slate-200"
                                  }`}
                                >
                                  <span
                                    className={`w-9 h-9 rounded-full border-2 font-display font-extrabold text-sm flex items-center justify-center shrink-0 transition-all ${
                                      isPicked
                                        ? "bg-slate-900 dark:bg-amber-400 border-slate-900 dark:border-amber-400 text-white dark:text-slate-950 scale-105"
                                        : "border-slate-400 dark:border-slate-500 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900"
                                    }`}
                                  >
                                    {bubbleLetters[idx] || idx + 1}
                                  </span>
                                  <span className="flex-1 leading-snug">{opt}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={quizIndex === 0}
                            onClick={() => setQuizIndex((i) => Math.max(0, i - 1))}
                            className="h-10 px-4 rounded-xl border border-slate-300 dark:border-slate-700 disabled:opacity-40 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <ChevronRight className="w-4 h-4" />
                            <span>السابق</span>
                          </button>
                          <button
                            type="button"
                            disabled={quizIndex + 1 >= quizQuestions.length}
                            onClick={() => setQuizIndex((i) => Math.min(quizQuestions.length - 1, i + 1))}
                            className="h-10 px-4 rounded-xl bg-slate-900 dark:bg-slate-700 text-white disabled:opacity-40 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span>التالي</span>
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={gradingExam}
                          onClick={() => void submitExam()}
                          className="h-11 px-6 rounded-xl bg-linear-to-l from-emerald-600 to-teal-600 hover:brightness-105 disabled:opacity-60 text-white font-display font-extrabold text-sm shadow-md inline-flex items-center gap-2 cursor-pointer"
                        >
                          {gradingExam && <Loader2 className="w-4 h-4 animate-spin" />}
                          <span>
                            {gradingExam
                              ? "جاري تصحيح الامتحان..."
                              : `تسليم الامتحان والتصحيح الفوري (${answeredCount}/${quizQuestions.length})`}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })()
              )}
            </>
          ) : null}
        </section>
      )}

      {/* "فيديو لا يخلو منه امتحان + الاختبار الشامل" inside every opened subject */}
      {selectedSubject && (() => {
        const videoCfg = getExamVideoForSubject(selectedSubject.id, selectedSubject.name);
        return (
          <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-rose-200 dark:border-rose-900/70 p-5 sm:p-6 shadow-md space-y-4 no-print animate-fade-up">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
                  مراجعة ليلة الامتحان · {selectedSubject.name}
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                  🎬 انتظروا.. فيديو لا يخلو منه امتحان
                </h2>
              </div>
              <span className="px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs font-display font-extrabold inline-flex items-center gap-1">
                <Award className="w-3.5 h-3.5" />
                <span>شهادة تفوق + 50 عملة ذهبية</span>
              </span>
            </div>

            {videoCfg.embedUrl ? (
              <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-slate-950 shadow-lg border border-slate-200 dark:border-slate-800">
                <iframe
                  src={videoCfg.embedUrl}
                  title={`فيديو لا يخلو منه امتحان — ${selectedSubject.name}`}
                  className="absolute inset-0 w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="relative rounded-2xl overflow-hidden bg-linear-to-bl from-royal-900 via-royal-800 to-slate-950 text-white p-7 sm:p-10 text-center space-y-4 border border-amber-400/40 shadow-inner">
                <div className="w-16 h-16 mx-auto rounded-full bg-linear-to-br from-rose-500 to-red-600 flex items-center justify-center shadow-xl ring-4 ring-white/15">
                  <Play className="w-8 h-8 fill-white text-white ms-0.5" />
                </div>
                <div className="space-y-1.5 max-w-xl mx-auto">
                  <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-amber-300 leading-snug">
                    قريباً جداً.. أقوى مراجعة نهائية للمادة
                  </h3>
                  <p className="text-sm text-blue-100 leading-relaxed">
                    بنجهّزلك فيديو «{selectedSubject.name}» بأهم التركات والأسئلة المتوقعة في الامتحان. اشترك دلوقتي عشان يوصلك أول ما ينزل!
                  </p>
                </div>
                <a
                  href={YOUTUBE_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2.5 h-12 px-7 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-display font-extrabold text-sm sm:text-base shadow-lg transition-transform hover:scale-[1.03]"
                >
                  <Youtube className="w-5 h-5" />
                  <span>اشترك في قناة اليوتيوب</span>
                </a>
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleStartQuiz(false, undefined, false, true, false, selectedSubject.name, true)}
              className="w-full h-14 px-6 rounded-2xl bg-linear-to-l from-amber-400 via-orange-500 to-rose-500 hover:brightness-105 text-slate-950 font-display font-extrabold text-base sm:text-lg flex items-center justify-center gap-2.5 shadow-lg transition-transform active:scale-[0.99] cursor-pointer"
            >
              <span>📝 ابدأ امتحان التوقعات (أسئلة لا يخلو منها امتحان)</span>
            </button>

            {/* ⚡ مذكرة ليالي الامتحان المصغرة (زتونة المادة) — Right underneath video & exam */}
            {(() => {
              const enKey = `${student.country}:${student.grade}:${selectedSubject.id}`;
              const enBooklet = examNightMap[enKey];
              const enClaimed = examNightClaimed.includes(enKey);
              return (
                <div className="rounded-2xl bg-linear-to-bl from-amber-50 via-yellow-50/70 to-royal-50/60 dark:from-amber-950/30 dark:via-slate-900 dark:to-blue-950/30 border-2 border-amber-400/80 dark:border-amber-600/60 p-5 space-y-4 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                        <Zap className="w-5 h-5 text-amber-500 fill-amber-400 shrink-0" />
                        <span>⚡ مذكرة ليالي الامتحان المصغرة (زتونة المادة)</span>
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                        ملخص مركز في صفحة واحدة لأهم نقاط وتركات {selectedSubject.name} — جاهزة للقراءة والطباعة والحفظ PDF.
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-display font-extrabold inline-flex items-center gap-1 shrink-0 ${
                        enClaimed
                          ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300"
                          : "bg-amber-400 text-slate-950"
                      }`}
                    >
                      {enClaimed ? "✓ تم استلام +20 عملة" : "🎁 مكافأة +20 عملة ذهبية"}
                    </span>
                  </div>

                  {/* Quick preview bullets once generated */}
                  {enBooklet && (
                    <div className="bg-white/90 dark:bg-slate-950/70 rounded-xl border border-amber-200 dark:border-amber-800/50 p-4 space-y-2 text-xs sm:text-sm text-slate-800 dark:text-slate-200">
                      <div className="font-display font-extrabold text-royal-800 dark:text-blue-300">
                        {enBooklet.sections[0]?.heading}
                      </div>
                      <ul className="space-y-1.5">
                        {(enBooklet.sections[2]?.bullets || enBooklet.sections[0]?.bullets || [])
                          .slice(0, 4)
                          .map((pt, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="text-amber-600 font-bold">•</span>
                              <span className="leading-relaxed">{pt}</span>
                            </li>
                          ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={loadingExamNight}
                      onClick={() => void handleOpenExamNight(selectedSubject, false)}
                      className="h-11 px-5 rounded-xl bg-royal-800 hover:bg-royal-900 disabled:opacity-60 text-white font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 shadow-sm cursor-pointer"
                    >
                      {loadingExamNight ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookOpen className="w-4 h-4" />}
                      <span>{loadingExamNight ? "جاري تحضير الزتونة..." : "📖 فتح زتونة المادة"}</span>
                    </button>
                    <button
                      type="button"
                      disabled={loadingExamNight || downloadingPdf}
                      onClick={() => void handleOpenExamNight(selectedSubject, true)}
                      className="h-11 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 shadow-sm cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>📥 حفظ / تحميل PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (enBooklet) {
                          setViewerBooklet(enBooklet);
                          window.setTimeout(() => window.print(), 250);
                        } else {
                          void handleOpenExamNight(selectedSubject, false);
                        }
                      }}
                      className="h-11 px-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-white font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>طباعة</span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </section>
        );
      })()}

      {/* Two-Column Study Workspace */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Subjects & Lessons Column */}
        <section className="lg:col-span-5 space-y-4 no-print">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {selectedSubject ? selectedSubject.name : `المواد الدراسية (${countryDef.name})`}
            </h2>
            {selectedSubject && (
              <button
                type="button"
                onClick={() => {
                  setSelectedSubject(null);
                  setActiveLesson("");
                }}
                className="text-sm text-royal-700 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>كل المواد</span>
              </button>
            )}
          </div>

          {!selectedSubject ? (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-xs">
              {subjects.map((subj) => (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => setSelectedSubject(subj)}
                  className="w-full p-5 text-right hover:bg-royal-50/50 dark:hover:bg-slate-800/60 transition-colors flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                      <span className={`font-display font-bold ${subj.accent}`}>{subj.code}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{subj.units.length} وحدات</span>
                    </div>
                    <div className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {subj.name}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                      {subj.summary}
                    </p>
                  </div>
                  <ChevronLeft className="w-5 h-5 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {selectedSubject.units.map((unit) => (
                <div
                  key={unit.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-xs"
                >
                  <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 font-display text-sm font-bold text-slate-900 dark:text-white">
                    {unit.title}
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {unit.lessons.map((lesson) => {
                      const key = `${selectedSubject.name}: ${lesson}`;
                      const isDone = student.completedLessons.includes(key);
                      const isSelected = activeLesson === lesson;
                      return (
                        <div
                          key={lesson}
                          className={`w-full px-5 py-3 flex items-center justify-between gap-2 transition-colors ${
                            isSelected
                              ? "bg-royal-50 dark:bg-blue-950/40 text-royal-800 dark:text-blue-300"
                              : "hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setActiveLesson(lesson);
                              setCustomQuestion("");
                              handleExplain(lesson, selectedSubject);
                            }}
                            className="flex-1 text-right flex items-center justify-between gap-2 min-w-0 cursor-pointer"
                          >
                            <span className="text-sm font-medium truncate">{lesson}</span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0 flex items-center gap-1">
                              {isDone ? (
                                <>
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                  <span className="text-emerald-700 dark:text-emerald-400">تم</span>
                                </>
                              ) : (
                                <span>اشرح</span>
                              )}
                            </span>
                          </button>
                          <button
                            type="button"
                            title="فتح مذكرة الدرس"
                            onClick={() => void handleOpenLessonBooklet(lesson, selectedSubject)}
                            className="h-7 px-2 rounded-lg bg-royal-100/80 dark:bg-blue-950/60 hover:bg-royal-200 text-royal-800 dark:text-blue-300 text-[11px] font-bold shrink-0 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <FileText className="w-3 h-3" />
                            <span>مذكرة</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* AI Lesson Explainer, Interactive Slides & Printable Note Column */}
        <section className="lg:col-span-7 space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 no-print shadow-xs">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  اسأل أو صوّر صفحة كتابك
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  توليد شرح، شرائح تفاعلية، مذكرة PDF، وامتحان حسب {countryDef.curriculumLabel}.
                </p>
              </div>
              <BookOpen className="w-5 h-5 text-royal-700 dark:text-blue-400 shrink-0" />
            </div>

            {/* Prominent Voice-First Microphone Button */}
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={askMicStatus === "thinking"}
                onClick={handleVoiceAskToggle}
                className={`w-full h-14 px-5 rounded-2xl font-display font-extrabold text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-md transition-all active:scale-[0.98] cursor-pointer disabled:opacity-60 ${
                  askMicStatus === "recording"
                    ? "bg-rose-600 hover:bg-rose-700 text-white ring-4 ring-rose-300/60 animate-pulse"
                    : "bg-linear-to-l from-emerald-500 via-teal-600 to-royal-700 hover:brightness-105 text-white"
                }`}
              >
                {askMicStatus === "recording" ? (
                  <>
                    <Square className="w-5 h-5 fill-white" />
                    <span>جاري الاستماع لصوتك... 🎙️ (اضغط للإرسال)</span>
                  </>
                ) : askMicStatus === "thinking" ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>المستر بيسمع سؤالك...</span>
                  </>
                ) : askMicStatus === "replying" ? (
                  <>
                    <Volume2 className="w-5 h-5 animate-pulse" />
                    <span>المستر بيرد عليك... 🔊</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-6 h-6" />
                    <span>اضغط وتكلم بصوتك للمستر 🎙️</span>
                  </>
                )}
              </button>

              {(askMicError || isInAppOrRestrictedBrowser()) && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
                  <span className="leading-relaxed">
                    {askMicError && askMicError !== "open_chrome"
                      ? askMicError
                      : "يمكنك الكتابة هنا دائماً، أو فتح التطبيق في Chrome لتشغيل الصوت والمايك بسلاسة."}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <a
                      href={buildOpenInChromeUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-8 px-3 rounded-lg bg-royal-700 hover:bg-royal-800 text-white text-xs font-display font-bold inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <span>افتح في متصفح Chrome لتشغيل الصوت</span>
                    </a>
                    {askMicError && askMicError !== "open_chrome" && (
                      <button
                        type="button"
                        onClick={() => void handleVoiceAskToggle()}
                        className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-display font-bold cursor-pointer"
                      >
                        جرّب المايك تاني
                      </button>
                    )}
                  </div>
                </div>
              )}

              {voiceReplyText && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex items-start justify-between gap-3">
                  <div className="space-y-1 text-sm text-emerald-900 dark:text-emerald-100">
                    <div className="text-xs font-display font-extrabold text-emerald-700 dark:text-emerald-400">
                      رد المستر الصوتي:
                    </div>
                    <p className="leading-relaxed">{voiceReplyText}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSpeak(voiceReplyText)}
                    className="h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>إعادة</span>
                  </button>
                </div>
              )}
            </div>

            <textarea
              value={customQuestion}
              onChange={(e) => setCustomQuestion(e.target.value)}
              rows={3}
              placeholder={
                activeLang === "fr"
                  ? "Exemple : Expliquez la deuxième loi de Newton avec des exemples simples..."
                  : activeLang === "en"
                    ? "Example: Explain Newton's Second Law with step-by-step examples..."
                    : "مثال: اشرحلي الدرس ده بطريقة سهلة بأمثلة، أو اكتب سؤال من كتابك..."
              }
              className="w-full p-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-royal-600/30 focus:border-royal-700"
            />

            {photoPreview && (
              <div className="flex flex-wrap items-center gap-4 p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                <img
                  src={photoPreview}
                  alt="معاينة صفحة الكتاب"
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-lg object-cover border border-emerald-200 dark:border-emerald-700"
                />
                <div className="flex-1 min-w-[160px]">
                  <div className="text-sm font-display font-bold text-emerald-900 dark:text-emerald-200">
                    تم ضغط وتجهيز صورة الصفحة للتحليل السريع ⚡
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400">
                    {photoPayload?.kb ? `حجم الصورة بعد الضغط: ${photoPayload.kb} KB — ` : ""}
                    {explaining ? "جاري قراءة الصفحة وتجهيز الأسئلة..." : "جاهزة للشرح وتوليد امتحان فوري من أسئلتها!"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={clearPhoto}
                  className="text-xs font-bold text-rose-600 hover:underline px-2 py-1 cursor-pointer"
                >
                  حذف
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                ref={cameraFileRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={explaining}
                onClick={() => cameraFileRef.current?.click()}
                className="h-11 px-4 bg-linear-to-l from-emerald-600 to-teal-600 hover:brightness-105 disabled:opacity-60 text-white text-xs sm:text-sm font-display font-extrabold rounded-xl flex items-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>صوّر كتابك بالكاميرا 📷</span>
              </button>

              <button
                type="button"
                disabled={explaining}
                onClick={() => fileRef.current?.click()}
                className="h-11 px-4 border-2 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-display font-bold rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>اختر من الاستوديو 🖼️</span>
              </button>

              <button
                type="button"
                disabled={explaining}
                onClick={() => handleExplain()}
                className="h-11 px-5 bg-royal-700 hover:bg-royal-800 disabled:opacity-60 text-white text-xs sm:text-sm font-display font-extrabold rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
              >
                {explaining && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {explaining
                    ? photoPayload
                      ? "جاري قراءة الصفحة وتجهيز الأسئلة..."
                      : "بنحضّر الشرح السريع..."
                    : "اشرح الآن"}
                </span>
              </button>

              <div className="w-full flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                <span className="font-bold">عدد أسئلة الامتحان:</span>
                {([10, 12, 15] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setExamCount(cnt)}
                    className={`h-7 px-3 rounded-lg font-mono font-bold tabular-nums cursor-pointer transition-colors ${
                      examCount === cnt
                        ? "bg-royal-700 text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                    }`}
                  >
                    {cnt} سؤالاً
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={quizLoading}
                onClick={() => handleStartQuiz(false, undefined, false, true)}
                className="h-10 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-display font-bold rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
              >
                {quizLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardCheck className="w-4 h-4" />}
                <span>{quizLoading ? "بنجهز الامتحان..." : "امتحان شامل على المنهج 📝"}</span>
              </button>

              <button
                type="button"
                disabled={quizLoading}
                onClick={() => handleStartQuiz(false, undefined, true, false)}
                className="h-10 px-4 bg-linear-to-l from-orange-500 to-amber-500 hover:brightness-105 disabled:opacity-60 text-white text-sm font-display font-extrabold rounded-xl flex items-center gap-2 transition-all cursor-pointer"
              >
                {quizLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                <span>امتحان جديد لا نهائي 🔄</span>
              </button>
            </div>

            {(explainError || quizError) && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{explainError || quizError}</span>
              </div>
            )}
          </div>

          {/* Rendered Explanation + Interactive Slides + Printable Study Sheet */}
          {explanation ? (
            <article
              dir={isExplainLtr ? "ltr" : "rtl"}
              className="printable-note bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 lg:p-8 space-y-6 animate-fade-up shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-royal-700 dark:text-blue-400">
                    {explanation.curriculumNote || `${countryDef.name} · ${countryDef.curriculumLabel} · ${student.grade}`}
                  </p>
                  <h3 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {explanation.title}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
                  <button
                    type="button"
                    onClick={() =>
                      toggleSpeak(
                        `${explanation.title}. ${explanation.simpleExplanation}. ${explanation.realLifeExample}. ${explanation.keyPoints.join(". ")}`
                      )
                    }
                    className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    {voiceState === "loading" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : voiceState === "playing" ? (
                      <VolumeX className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                    <span>
                      {voiceState === "loading"
                        ? "جاري التحضير..."
                        : voiceState === "playing"
                          ? "إيقاف الصوت"
                          : "استمع بصوت المعلم"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewerBooklet(buildBookletFromExplanation(explanation))}
                    className="h-9 px-3.5 rounded-xl bg-white dark:bg-slate-800 border border-royal-300 dark:border-blue-700 hover:bg-royal-50 dark:hover:bg-blue-950/40 text-royal-800 dark:text-blue-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>📖 فتح المذكرة</span>
                  </button>
                  <button
                    type="button"
                    disabled={downloadingPdf}
                    onClick={() => void handleDownloadCurrentBooklet(buildBookletFromExplanation(explanation))}
                    className="h-9 px-3.5 rounded-xl bg-royal-700 hover:bg-royal-800 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {downloadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                    <span>📥 تحميل المذكرة PDF</span>
                  </button>
                </div>
              </div>

              {/* Instant Quiz Button right after analyzing a photographed book page! */}
              {(photoAnalyzed || photoPayload) && (
                <div className="no-print rounded-2xl bg-linear-to-l from-amber-500 via-orange-500 to-amber-600 p-4 text-white flex flex-wrap items-center justify-between gap-3 shadow-md">
                  <div className="space-y-0.5">
                    <div className="font-display text-base font-extrabold">
                      تم قراءة الصفحة وتلخيصها بنجاح! 🎉
                    </div>
                    <p className="text-xs text-amber-50">
                      اضغط لبدء امتحان فوري متجدد من أسئلة الصفحة المصورة مباشرة.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={quizLoading}
                    onClick={() => handleStartQuiz(false, explanation.title, false, false)}
                    className="h-11 px-5 rounded-xl bg-white hover:bg-amber-50 text-slate-950 font-display font-extrabold text-sm inline-flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
                  >
                    {quizLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardCheck className="w-4 h-4 text-orange-600" />}
                    <span>ابدأ امتحان فوري من الصفحة المصورة 📝</span>
                  </button>
                </div>
              )}

              {/* View switcher: Printable Summary Note vs Interactive Slides */}
              {explanation.slides && explanation.slides.length > 0 && (
                <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl no-print">
                  <button
                    type="button"
                    onClick={() => setExplainView("note")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      explainView === "note"
                        ? "bg-white dark:bg-slate-900 text-royal-700 dark:text-blue-400 shadow-xs"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    المذكرة الكاملة
                  </button>
                  <button
                    type="button"
                    onClick={() => setExplainView("slides")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      explainView === "slides"
                        ? "bg-white dark:bg-slate-900 text-royal-700 dark:text-blue-400 shadow-xs"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    <Presentation className="w-3.5 h-3.5" />
                    <span>شرائح تفاعلية ({explanation.slides.length})</span>
                  </button>
                </div>
              )}

              {explainView === "slides" && explanation.slides && explanation.slides.length > 0 ? (
                <div className="rounded-2xl border-2 border-royal-200 dark:border-blue-800/60 bg-linear-to-br from-slate-50 to-blue-50/60 dark:from-slate-950 dark:to-slate-900 p-6 sm:p-8 space-y-5 min-h-[260px] flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="text-xs font-mono font-bold text-royal-700 dark:text-blue-400 tabular-nums">
                      شريحة {slideIdx + 1} / {explanation.slides.length}
                    </div>
                    <h4 className="font-display text-xl sm:text-2xl font-extrabold text-royal-800 dark:text-blue-300">
                      {explanation.slides[slideIdx].heading}
                    </h4>
                    <p className="text-base text-slate-800 dark:text-slate-200 leading-8">
                      {explanation.slides[slideIdx].body}
                    </p>
                  </div>
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800/50 text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      {explanation.slides[slideIdx].takeaway}
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        disabled={slideIdx === 0}
                        onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                        className="h-9 px-4 rounded-xl border border-slate-300 dark:border-slate-700 disabled:opacity-40 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                        <span>الشريحة السابقة</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          toggleSpeak(
                            `${explanation.slides![slideIdx].heading}. ${explanation.slides![slideIdx].body}. ${explanation.slides![slideIdx].takeaway}`
                          )
                        }
                        className="h-9 px-3.5 rounded-xl bg-royal-700 hover:bg-royal-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                        <span>اشرح الشريحة</span>
                      </button>
                      <button
                        type="button"
                        disabled={slideIdx >= explanation.slides.length - 1}
                        onClick={() =>
                          setSlideIdx((i) => Math.min(explanation.slides!.length - 1, i + 1))
                        }
                        className="h-9 px-4 rounded-xl border border-slate-300 dark:border-slate-700 disabled:opacity-40 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <span>الشريحة التالية</span>
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {isExplainLtr ? "Clear Explanation" : "الشرح المبسط"}
                    </h4>
                    <p className="text-base text-slate-700 dark:text-slate-300 leading-8 whitespace-pre-line">
                      {explanation.simpleExplanation}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-teal-50/70 dark:bg-slate-800/60 border border-teal-200 dark:border-slate-700 space-y-1.5">
                    <h4 className="font-display text-sm font-bold text-teal-800 dark:text-teal-300">
                      {isExplainLtr ? "Real-Life Example" : "مثال من حياتنا"}
                    </h4>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-7">
                      {explanation.realLifeExample}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {isExplainLtr ? "Key Takeaways" : "زتونة الدرس"}
                    </h4>
                    <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                      {explanation.keyPoints.map((pt, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className="font-mono text-xs font-bold text-royal-700 dark:text-blue-400 mt-1 tabular-nums">
                            {i + 1}.
                          </span>
                          <span className="leading-relaxed">{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="font-display font-bold text-amber-600 dark:text-amber-400 mb-1">
                        {isExplainLtr ? "Exam Tip" : "نصيحة للامتحان"}
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{explanation.examTip}</p>
                    </div>
                    <div>
                      <div className="font-display font-bold text-emerald-700 dark:text-emerald-400 mb-1">
                        {isExplainLtr ? "Check Your Understanding" : "اختبر فهمك"}
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                        {explanation.followUpQuestion}
                      </p>
                    </div>
                  </div>
                </>
              )}

              {/* Lesson Quick Actions */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2.5 no-print">
                <button
                  type="button"
                  disabled={quizLoading}
                  onClick={() => handleStartQuiz(false, explanation.title, true, false)}
                  className="h-10 px-4 bg-linear-to-l from-orange-500 to-amber-500 hover:brightness-105 text-white text-xs font-display font-extrabold rounded-xl transition-all inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>امتحان جديد لا نهائي 🔄</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleGenerateRap(explanation.title)}
                  className="h-10 px-4 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  حوّله لأغنية راب 🎤
                </button>
                <button
                  type="button"
                  onClick={() => onOpenTimeMachine(selectedSubject?.name || "عام", explanation.title)}
                  className="h-10 px-4 bg-[#0f172a] hover:bg-[#1e3a8a] text-emerald-300 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  ادخل آلة الزمن ⏳
                </button>
                <button
                  type="button"
                  onClick={() => onOpenCall(explanation.title)}
                  className="h-10 px-4 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  رن على المستر 📞
                </button>
              </div>
            </article>
          ) : explaining ? (
            <div className="bg-white dark:bg-slate-900 border-2 border-emerald-300 dark:border-emerald-800 rounded-3xl p-12 text-center space-y-3 no-print animate-fade-up">
              <Loader2 className="w-10 h-10 animate-spin text-emerald-600 dark:text-emerald-400 mx-auto" />
              <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                {photoPayload ? "جاري قراءة الصفحة وتجهيز الأسئلة..." : "جاري تحضير الشرح السريع والشرائح..."}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                {photoPayload
                  ? "ضغطنا الصورة لتكون خفيفة جداً — ثواني ويظهر لك ملخص الشرح مع زر الامتحان الفوري!"
                  : `ثواني بسيطة والمستر هيجهزلك الدرس طبقاً لمنهج ${countryDef.name}.`}
              </p>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-3xl p-10 text-center space-y-2 no-print">
              <h3 className="font-display text-base font-bold text-slate-800 dark:text-slate-200">
                مساحة الشرح الذكي جاهزة
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                اختار أي درس من القائمة الجانبية أو اكتب سؤالك بالأعلى وهنجهزلك شرح منظم، شرائح تفاعلية، ومذكرة PDF قابلة للطباعة طبقاً لمنهج {countryDef.name}.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* In-App Booklet Viewer Modal (Zero Pop-up Blockers!) */}
      <BookletViewerModal
        booklet={viewerBooklet}
        onClose={() => setViewerBooklet(null)}
        onSpeak={(txt) => toggleSpeak(txt)}
      />

      {/* Values & Faith Oasis Modal */}
      <ValuesOasisModal
        open={oasisState.open}
        initialFaith={oasisState.faith}
        stage={/الابتدائي/.test(student.grade) ? "primary" : "middle_sec"}
        student={student}
        teacherVoice={teacherVoice}
        onReward={(xp, coins) => onReward(xp, coins)}
        onOpenCall={(ctx) => {
          setOasisState({ open: false });
          onOpenCall(ctx);
        }}
        onClose={() => setOasisState({ open: false })}
      />
    </div>
  );
}
