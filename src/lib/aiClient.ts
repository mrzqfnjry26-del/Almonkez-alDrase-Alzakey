import type {
  AiExplanation,
  CountryId,
  CurriculumLang,
  QuizQuestion,
  RedPenResult,
  StudyRapResult,
  StudyTerm,
  VoiceTone,
} from "../types";

export interface CurriculumRequestContext {
  countryId?: CountryId;
  countryName: string;
  curriculum: string;
  curriculumLang: CurriculumLang;
  grade: string;
  term?: StudyTerm;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || "حصل خطأ في الاتصال بالخادم، حاول مرة تانية.");
  }
  return data;
}

function readFileAsRawBase64(file: File): Promise<{ data: string; mimeType: string; kb: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const idx = result.indexOf(",");
      if (idx === -1) return reject(new Error("تعذّر قراءة الصورة."));
      const data = result.slice(idx + 1);
      resolve({
        data,
        mimeType: file.type || "image/jpeg",
        kb: Math.round((data.length * 0.75) / 1024),
      });
    };
    reader.onerror = () => reject(new Error("تعذّر قراءة الملف المرفق."));
    reader.readAsDataURL(file);
  });
}

/**
 * Automatically resizes and compresses textbook/notebook photos using Canvas
 * so multi-megabyte smartphone camera shots upload in under a second while keeping text crisp.
 */
export async function compressImageForAI(
  file: File,
  maxSide = 1024,
  quality = 0.78
): Promise<{ data: string; mimeType: string; kb: number }> {
  if (!file.type.startsWith("image/") || typeof document === "undefined") {
    return readFileAsRawBase64(file);
  }
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const scale = Math.min(1, maxSide / Math.max(1, w, h));
        const targetW = Math.max(1, Math.round(w * scale));
        const targetH = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(url);
          void readFileAsRawBase64(file).then(resolve).catch(() => resolve({ data: "", mimeType: "image/jpeg", kb: 0 }));
          return;
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        URL.revokeObjectURL(url);
        const commaIdx = dataUrl.indexOf(",");
        if (commaIdx === -1) {
          void readFileAsRawBase64(file).then(resolve);
          return;
        }
        const data = dataUrl.slice(commaIdx + 1);
        resolve({
          data,
          mimeType: "image/jpeg",
          kb: Math.round((data.length * 0.75) / 1024),
        });
      } catch {
        URL.revokeObjectURL(url);
        void readFileAsRawBase64(file).then(resolve);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      void readFileAsRawBase64(file).then(resolve);
    };
    img.src = url;
  });
}

export async function fileToBase64(file: File): Promise<{ data: string; mimeType: string; kb: number }> {
  return compressImageForAI(file, 1024, 0.78);
}

export function requestLessonExplanation(
  payload: CurriculumRequestContext & {
    subject: string;
    lesson: string;
    customPrompt?: string;
    tone: VoiceTone;
    imageBase64?: string;
    imageMimeType?: string;
  }
): Promise<AiExplanation> {
  return postJson<AiExplanation>("/api/ai/explain", payload);
}

export function requestGeneratedQuiz(
  payload: CurriculumRequestContext & {
    subject: string;
    lesson: string;
    count?: number;
    difficulty?: string;
    imageBase64?: string;
    imageMimeType?: string;
    previousQuestions?: string[];
    infiniteMode?: boolean;
    comprehensiveMode?: boolean;
    dailyMode?: boolean;
    mixedWritten?: boolean;
    predictionsMode?: boolean;
  }
): Promise<{ topic: string; questions: QuizQuestion[] }> {
  return postJson<{ topic: string; questions: QuizQuestion[] }>("/api/ai/generate-quiz", payload);
}

export function requestRedPenGrading(
  payload: CurriculumRequestContext & {
    subject: string;
    question: string;
    studentAnswer: string;
    imageBase64?: string;
    imageMimeType?: string;
  }
): Promise<RedPenResult> {
  return postJson<RedPenResult>("/api/ai/redpen", payload);
}

export function requestStudyRap(
  payload: CurriculumRequestContext & {
    subject: string;
    topic: string;
  }
): Promise<StudyRapResult> {
  return postJson<StudyRapResult>("/api/ai/rap", payload);
}

export function requestTeacherCallReply(
  payload: CurriculumRequestContext & {
    studentName: string;
    tone: VoiceTone;
    messages: { role: "user" | "assistant"; text: string }[];
  }
): Promise<{ reply: string }> {
  return postJson<{ reply: string }>("/api/ai/teacher-call", payload);
}

export interface TimeMachineResponse {
  characterName: string;
  era: string;
  reply: string;
  suggestedQuestion: string;
}

export function requestTimeMachineReply(
  payload: CurriculumRequestContext & {
    subject: string;
    lesson: string;
    character?: string;
    messages: { role: "user" | "assistant"; text: string }[];
  }
): Promise<TimeMachineResponse> {
  return postJson<TimeMachineResponse>("/api/ai/time-machine", payload);
}

export async function blobToBase64(blob: Blob): Promise<{ data: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const idx = result.indexOf(",");
      if (idx === -1) return reject(new Error("تعذّر قراءة التسجيل الصوتي."));
      resolve({
        data: result.slice(idx + 1),
        mimeType: (blob.type || "audio/webm").split(";")[0],
      });
    };
    reader.onerror = () => reject(new Error("تعذّر تجهيز التسجيل الصوتي."));
    reader.readAsDataURL(blob);
  });
}

export interface AudioAskResponse {
  transcript: string;
  reply: string;
}

export function requestAudioAsk(
  payload: CurriculumRequestContext & {
    audioBase64: string;
    mimeType: string;
    subject: string;
    lesson?: string;
    tone: VoiceTone;
    studentName?: string;
  }
): Promise<AudioAskResponse> {
  return postJson<AudioAskResponse>("/api/ai/audio-ask", payload);
}

export interface WrittenGradeResponse {
  isCorrect: boolean;
  score: number;
  feedback: string;
}

export function requestGradeWritten(
  payload: CurriculumRequestContext & {
    question: string;
    expectedAnswer: string;
    studentAnswer: string;
    questionType: "fill" | "short";
  }
): Promise<WrittenGradeResponse> {
  return postJson<WrittenGradeResponse>("/api/ai/grade-written", payload);
}

export interface LiteracyBankResponse {
  words: { text: string; meaning: string; emoji: string; spoken: string; traceTarget: string }[];
  traceItems: { target: string; label: string; emoji: string; spoken: string }[];
  quiz: { prompt: string; options: string[]; correctIndex: number; spoken: string }[];
}

export function requestLiteracyBank(payload: {
  level: "kg" | "literacy";
  theme?: string;
  avoidWords?: string[];
  countryId?: CountryId;
  studentName?: string;
}): Promise<LiteracyBankResponse> {
  return postJson<LiteracyBankResponse>("/api/ai/literacy-bank", payload);
}

export interface DrawingEvalResponse {
  score: number;
  stars: number;
  passed: boolean;
  feedback: string;
  encouragement: string;
}

export function requestEvaluateDrawing(payload: {
  target: string;
  level: "kg" | "literacy";
  imageBase64: string;
  studentName?: string;
  countryId?: CountryId;
}): Promise<DrawingEvalResponse> {
  return postJson<DrawingEvalResponse>("/api/ai/evaluate-drawing", payload);
}

export function requestRapAudio(payload: {
  lyrics: string;
  voice?: string;
  countryId?: CountryId;
  lang?: string;
}): Promise<{ audioBase64?: string | null; mimeType?: string }> {
  return postJson<{ audioBase64?: string | null; mimeType?: string }>("/api/ai/rap-audio", payload);
}

