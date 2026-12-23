import { getCountryDef, getEffectiveTerm } from "../data/curriculum";
import type {
  CertificateItem,
  CountryId,
  LeaderboardEntry,
  MistakeEntry,
  RedeemedReward,
  ScheduleItem,
  StudentProfile,
  StudyTerm,
  TeacherVoiceId,
  ThemeMode,
  VoiceTone,
} from "../types";

const KEYS = {
  student: "munqiz_student_v2",
  mistakes: "munqiz_mistakes_v2",
  schedule: "munqiz_schedule_v2",
  certs: "munqiz_certs_v2",
  tone: "munqiz_voice_tone",
  teacherVoice: "munqiz_teacher_voice",
  theme: "munqiz_theme",
  arcadeHigh: "munqiz_arcade_high",
  introSeen: "munqiz_intro_seen_v1",
  seenQuestions: "munqiz_seen_quiz_questions_v1",
  redeemedRewards: "munqiz_redeemed_rewards_v1",
  dailyExams: "munqiz_daily_exams_v1",
  unlockedPerks: "munqiz_unlocked_perks_v1",
  pendingRef: "munqiz_pending_ref_v1",
};

export function generateReferralCode(seedName = ""): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let hash = 0;
  for (let i = 0; i < seedName.length; i++) {
    hash = (hash * 31 + seedName.charCodeAt(i)) >>> 0;
  }
  let code = "";
  for (let i = 0; i < 4; i++) {
    const r = Math.floor(Math.random() * chars.length);
    code += chars[(r + (hash % chars.length)) % chars.length];
    hash = Math.floor(hash / 3);
  }
  return `MNQ-${code}`;
}

export function normalizeReferralCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
}

export function isValidReferralCode(raw: string): boolean {
  const clean = normalizeReferralCode(raw);
  return /^MNQ-[A-Z0-9]{4,8}$/.test(clean) || /^[A-Z0-9]{6,10}$/.test(clean);
}

export function savePendingReferralCode(code: string): void {
  const clean = normalizeReferralCode(code);
  if (clean && isValidReferralCode(clean)) {
    localStorage.setItem(KEYS.pendingRef, clean);
  }
}

export function loadPendingReferralCode(): string {
  return localStorage.getItem(KEYS.pendingRef) || "";
}

export function clearPendingReferralCode(): void {
  localStorage.removeItem(KEYS.pendingRef);
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function todayAr(): string {
  return new Date().toLocaleDateString("ar-EG", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function loadStudent(): StudentProfile | null {
  const raw = readJson<Partial<StudentProfile> | null>(KEYS.student, null);
  if (!raw) return null;
  const countryDef = getCountryDef(raw.country || "egypt");
  const ensuredRef = raw.referralCode || generateReferralCode(raw.name || "");
  return {
    name: raw.name || "طالب متفوق",
    country: countryDef.id,
    curriculumLabel: raw.curriculumLabel || countryDef.curriculumLabel,
    curriculumLang: raw.curriculumLang || countryDef.lang,
    grade: raw.grade || countryDef.grades[0],
    term: getEffectiveTerm(raw.grade || countryDef.grades[0], raw.term),
    governorate: raw.governorate || countryDef.regions[0],
    avatarId: raw.avatarId || "scientist",
    teacherVoice: raw.teacherVoice || "Charon",
    xp: typeof raw.xp === "number" ? raw.xp : 0,
    hearts: typeof raw.hearts === "number" ? raw.hearts : 3,
    coins: typeof raw.coins === "number" ? raw.coins : 100,
    streak: typeof raw.streak === "number" ? raw.streak : 1,
    lastStudyDate: raw.lastStudyDate || todayIso(),
    completedLessons: Array.isArray(raw.completedLessons) ? raw.completedLessons : [],
    referralCode: ensuredRef,
    referredBy: raw.referredBy,
    referralBonusClaimed: Boolean(raw.referralBonusClaimed),
    invitedFriendsCount: typeof raw.invitedFriendsCount === "number" ? raw.invitedFriendsCount : 0,
  };
}

export function saveStudent(student: StudentProfile | null): void {
  if (!student) {
    localStorage.removeItem(KEYS.student);
  } else {
    writeJson(KEYS.student, student);
  }
}

export function createDefaultStudent(input: {
  name: string;
  country: CountryId;
  grade: string;
  term?: StudyTerm;
  governorate: string;
  avatarId: string;
  teacherVoice?: TeacherVoiceId;
  referredBy?: string;
}): StudentProfile {
  const countryDef = getCountryDef(input.country);
  const myCode = generateReferralCode(input.name);
  const cleanRef = input.referredBy ? normalizeReferralCode(input.referredBy) : "";
  const validRef = cleanRef && isValidReferralCode(cleanRef) && cleanRef !== myCode ? cleanRef : "";
  const s: StudentProfile = {
    name: input.name.trim() || "طالب متفوق",
    country: countryDef.id,
    curriculumLabel: countryDef.curriculumLabel,
    curriculumLang: countryDef.lang,
    grade: input.grade,
    term: getEffectiveTerm(input.grade, input.term),
    governorate: input.governorate,
    avatarId: input.avatarId,
    teacherVoice: input.teacherVoice || "Charon",
    xp: validRef ? 60 : 40,
    hearts: 3,
    coins: validRef ? 150 : 100, // 100 Welcome Bonus + 50 Referral Bonus if invited!
    streak: 1,
    lastStudyDate: todayIso(),
    completedLessons: [],
    referralCode: myCode,
    referredBy: validRef || undefined,
    referralBonusClaimed: Boolean(validRef),
    invitedFriendsCount: 0,
  };
  saveStudent(s);
  return s;
}

export function getRankLabel(xp: number): string {
  if (xp >= 800) return "أسطورة الدفعة";
  if (xp >= 400) return "عبقري";
  if (xp >= 150) return "مجتهد";
  return "مبتدئ";
}

export function loadMistakes(): MistakeEntry[] {
  return readJson<MistakeEntry[]>(KEYS.mistakes, []);
}

export function saveMistakes(list: MistakeEntry[]): void {
  writeJson(KEYS.mistakes, list.slice(0, 60));
}

export function loadSchedule(): ScheduleItem[] {
  const existing = readJson<ScheduleItem[] | null>(KEYS.schedule, null);
  if (existing) return existing;
  return [
    { id: "s1", day: "السبت", time: "17:00", subject: "اللغة العربية", durationMin: 45, done: false },
    { id: "s2", day: "الأحد", time: "18:00", subject: "الرياضيات", durationMin: 60, done: false },
    { id: "s3", day: "الاثنين", time: "17:30", subject: "اللغة الإنجليزية", durationMin: 45, done: false },
    { id: "s4", day: "الثلاثاء", time: "18:00", subject: "العلوم", durationMin: 50, done: false },
  ];
}

export function saveSchedule(list: ScheduleItem[]): void {
  writeJson(KEYS.schedule, list);
}

export function loadCertificates(): CertificateItem[] {
  return readJson<CertificateItem[]>(KEYS.certs, []);
}

export function saveCertificates(list: CertificateItem[]): void {
  writeJson(KEYS.certs, list.slice(0, 40));
}

export function loadVoiceTone(): VoiceTone {
  return localStorage.getItem(KEYS.tone) === "calm" ? "calm" : "hype";
}

export function saveVoiceTone(tone: VoiceTone): void {
  localStorage.setItem(KEYS.tone, tone);
}

export function loadTeacherVoice(): TeacherVoiceId {
  const raw = localStorage.getItem(KEYS.teacherVoice);
  return raw === "Puck" || raw === "Fenrir" ? raw : "Charon";
}

export function saveTeacherVoice(voice: TeacherVoiceId): void {
  localStorage.setItem(KEYS.teacherVoice, voice);
}

export function loadTheme(): ThemeMode {
  return localStorage.getItem(KEYS.theme) === "dark" ? "dark" : "light";
}

export function saveTheme(theme: ThemeMode): void {
  localStorage.setItem(KEYS.theme, theme);
}

export function loadArcadeHigh(): number {
  const raw = Number(localStorage.getItem(KEYS.arcadeHigh) || "0");
  return Number.isFinite(raw) ? raw : 0;
}

export function saveArcadeHigh(score: number): void {
  localStorage.setItem(KEYS.arcadeHigh, String(Math.max(0, Math.floor(score))));
}

export function hasSeenIntro(): boolean {
  return localStorage.getItem(KEYS.introSeen) === "1";
}

export function markIntroSeen(): void {
  localStorage.setItem(KEYS.introSeen, "1");
}

export function resetIntroSeen(): void {
  localStorage.removeItem(KEYS.introSeen);
}

export function loadSeenQuizQuestions(): string[] {
  return readJson<string[]>(KEYS.seenQuestions, []);
}

export function addSeenQuizQuestions(questions: string[]): void {
  const prev = loadSeenQuizQuestions();
  const merged = Array.from(new Set([...questions, ...prev])).slice(0, 120);
  writeJson(KEYS.seenQuestions, merged);
}

export function loadRedeemedRewards(): RedeemedReward[] {
  return readJson<RedeemedReward[]>(KEYS.redeemedRewards, []);
}

export function saveRedeemedRewards(list: RedeemedReward[]): void {
  writeJson(KEYS.redeemedRewards, list.slice(0, 50));
}

export function loadDailyExamsDone(): string[] {
  const map = readJson<Record<string, string[]>>(KEYS.dailyExams, {});
  const today = todayIso();
  return Array.isArray(map[today]) ? map[today] : [];
}

export function markDailyExamDone(subjectName: string): void {
  const map = readJson<Record<string, string[]>>(KEYS.dailyExams, {});
  const today = todayIso();
  const prev = Array.isArray(map[today]) ? map[today] : [];
  if (!prev.includes(subjectName)) {
    map[today] = [...prev, subjectName];
    writeJson(KEYS.dailyExams, { [today]: map[today] });
  }
}

export function loadUnlockedPerks(): string[] {
  return readJson<string[]>(KEYS.unlockedPerks, []);
}

export function addUnlockedPerk(perkId: string): string[] {
  const prev = loadUnlockedPerks();
  if (prev.includes(perkId)) return prev;
  const next = [...prev, perkId];
  writeJson(KEYS.unlockedPerks, next);
  return next;
}

export function buildGovernorateBoard(student: StudentProfile): LeaderboardEntry[] {
  const benchmarks: LeaderboardEntry[] = [
    { id: "b1", name: "يوسف محمود", governorate: "القاهرة", grade: student.grade, xp: 920 },
    { id: "b2", name: "مريم أحمد", governorate: "الرياض", grade: student.grade, xp: 810 },
    { id: "b3", name: "عمر حسن", governorate: "دبي", grade: student.grade, xp: 640 },
    { id: "b4", name: "سلمى طارق", governorate: "الإسكندرية", grade: student.grade, xp: 520 },
    { id: "b5", name: "أحمد خالد", governorate: "عمّان", grade: student.grade, xp: 390 },
    { id: "b6", name: "نور محمد", governorate: "حولي", grade: student.grade, xp: 280 },
    { id: "b7", name: "كريم سعيد", governorate: "الجيزة", grade: student.grade, xp: 190 },
    { id: "b8", name: "ملك إبراهيم", governorate: "جدة", grade: student.grade, xp: 120 },
    { id: "b9", name: "زياد علي", governorate: "أسيوط", grade: student.grade, xp: 85 },
  ];

  const all: LeaderboardEntry[] = [
    ...benchmarks,
    {
      id: "me",
      name: student.name,
      governorate: student.governorate,
      grade: student.grade,
      xp: student.xp,
      isCurrentUser: true,
    },
  ];
  return all.sort((a, b) => b.xp - a.xp);
}
