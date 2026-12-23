export type VoiceTone = "hype" | "calm";
export type TeacherVoiceId = "Charon" | "Puck" | "Fenrir";
export type ThemeMode = "light" | "dark";
export type NavTab = "study" | "arena" | "friends" | "planner" | "games";
export type CountryId =
  | "egypt"
  | "saudi"
  | "uae"
  | "kuwait"
  | "jordan"
  | "other_arab"
  | "american"
  | "british"
  | "international"
  | "french";
export type CurriculumLang = "ar" | "en" | "fr";
export type StudyTerm = "term1" | "term2" | "full_year";

export interface StudentProfile {
  name: string;
  country: CountryId;
  curriculumLabel: string;
  curriculumLang: CurriculumLang;
  grade: string;
  term?: StudyTerm;
  governorate: string;
  avatarId: string;
  teacherVoice?: TeacherVoiceId;
  xp: number;
  hearts: number;
  coins: number;
  streak: number;
  lastStudyDate: string;
  completedLessons: string[];
  referralCode?: string;
  referredBy?: string;
  referralBonusClaimed?: boolean;
  invitedFriendsCount?: number;
}

export interface MistakeEntry {
  id: string;
  topic: string;
  question: string;
  wrongAnswer: string;
  correctAnswer: string;
  times: number;
  lastDate: string;
}

export interface ScheduleItem {
  id: string;
  day: string;
  time: string;
  subject: string;
  durationMin: number;
  done: boolean;
}

export interface CertificateItem {
  id: string;
  studentName: string;
  country?: CountryId;
  grade: string;
  governorate: string;
  title: string;
  score: string;
  date: string;
}

export interface SubjectUnit {
  id: string;
  title: string;
  lessons: string[];
}

export interface SubjectDef {
  id: string;
  name: string;
  code: string;
  accent: string;
  summary: string;
  lang?: CurriculumLang;
  units: SubjectUnit[];
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  questionType?: "mcq" | "tf" | "fill" | "short" | "logic";
  correctText?: string;
  acceptedAnswers?: string[];
}

export interface ExplanationSlide {
  heading: string;
  body: string;
  takeaway: string;
}

export interface AiExplanation {
  title: string;
  curriculumNote?: string;
  simpleExplanation: string;
  realLifeExample: string;
  keyPoints: string[];
  examTip: string;
  followUpQuestion: string;
  slides?: ExplanationSlide[];
}

export interface RedPenResult {
  score: number;
  maxScore: number;
  verdict: string;
  strengths: string[];
  corrections: string[];
  modelAnswer: string;
  teacherNote: string;
}

export interface StudyRapResult {
  songTitle: string;
  tempoHint: string;
  chorus: string;
  verses: { label: string; lines: string[] }[];
  memorizeTip: string;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  governorate: string;
  grade: string;
  xp: number;
  isCurrentUser?: boolean;
}

export interface RedeemedReward {
  id: string;
  rewardId: string;
  title: string;
  cost: number;
  claimCode: string;
  date: string;
}

