import "dotenv/config";
import crypto from "crypto";
import express from "express";
import { GoogleGenAI, Modality, type LiveServerMessage } from "@google/genai";

const app = express();
const jsonParser = express.json({ limit: "12mb" });
app.use((req, res, next) => {
  const incoming = req as express.Request & { _body?: boolean };
  if (
    incoming._body ||
    (req.body && typeof req.body === "object" && Object.keys(req.body).length > 0)
  ) {
    return next();
  }
  return jsonParser(req, res, next);
});

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

// Dedicated v1beta client for Gemini Live API real-time bidirectional voice calls
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const MODEL = "gemini-3.5-flash-lite";
const FALLBACK_TEXT_MODEL = "gemini-2.5-flash";
const LIVE_MODEL = "gemini-4-live";
const ALLOWED_MALE_VOICES = new Set(["Charon", "Puck", "Fenrir"]);
const EGYPTIAN_TEACHER_PERSONA =
  "أنت مدرس مصري شاب دمه خفيف وبتتكلم مصري عامي 100% زي أهل القاهرة والمنيا، ممنوع تتكلم فصحى نهائياً. رد فوراً بجمل قصيرة ومركزة ومباشرة (3 إلى 4 جمل قصيرة كحد أقصى بدون مقدمات طويلة) عشان الصوت يوصلك للطالب في أقل من ثانية.";
const ttsCache = new Map<string, { audioBase64: string; mimeType: string; voice: string; language: string }>();
const explainCache = new Map<string, Record<string, unknown>>();
let heliumCooldownUntil = 0;

function isRateLimitError(err: unknown): boolean {
  const errText = err instanceof Error ? `${err.name} ${err.message}` : String(err);
  return (
    /429|RateLimitError|too_many_requests|rate limit|RESOURCE_EXHAUSTED/i.test(errText) ||
    (typeof err === "object" && err !== null && "status" in err && (err as { status?: number }).status === 429)
  );
}

type NonStreamCreateParams = Parameters<typeof ai.interactions.create>[0] & {
  stream?: false;
  generation_config?: Record<string, unknown>;
};
const  STRICT_NEW_CURRICULUM = `
[تنبيه إجباري واسم - حظر البناء القديم نهائياً]:
- التزمت حصرياً بالمنهج المصري المطور الجديد اصدار 2026 / 2027 وطالبة وزارة التربية والتعليم.
- يُمنع منعاً باتاً وضع أي سؤال أو شرح أو مصطلح من المناهج القديمة الملغاة (ما قبل التطوير الأخير)، وخاصة في علوم ثالثة إعدادي (يُمنع معًا أسئلة المرايا والعدسات، توثيق الميتوزي والميوزي، التكاثر اللاجنسي، المتعة والسرعة القديمة)، بالإضافة إلى جميع الدروس المحذوفة في الدراسات والرياضيات الاجتماعية والعربية لجميع الصفوف.
- التأكد قبل صياغة أي سؤال أو إجابة أن الدرس فعلياً في كتاب الوزارة المطور 2026/2027.
` ;

async  function  createTextInteraction (
  المعلمات : NonStreamCreateParams
) : وعد < {  نص ؟: سلسلة نصية  } > {
  const  callModel = ( model : string ) =>
    ai.models.generateContent ( {​​​​
      ... المعلمات ،
      المحتويات : المنهج الجديد الصارم + " \ n \ n " + ( نوع المعلمات.المحتويات  === " سلسلة نصية " ؟ المعلمات.المحتويات : JSON.stringify ( المعلمات.المحتويات ) ) ,),
      نموذج،model,
    });});

  إذا كان الوقت الحالي أقل من وقت تبريد الهيليوم حتى {if (Date.now() < heliumCooldownUntil) {
    إرجاع callModel(FALLBACK_TEXT_MODEL);return callModel(FALLBACK_TEXT_MODEL);
  }}
  حاول {try {
    return await callModel(MODEL);return await callModel(MODEL);
  } catch (err) {} catch (err) {
    إذا كان if (isRateLimitError(err) || String(err).includes("503") || String(err).includes("UNAVAILABLE")) {
      HeliumCooldownUntil = Date.now() + 30 * 60 * 1000;heliumCooldownUntil = Date.now() + 30 * 60 * 1000;
      console.warn(`وصل النموذج ${MODEL} إلى حصة المستوى المجاني 429؛ سيتم التبديل إلى ${FALLBACK_TEXT_MODEL} لمدة 30 دقيقة.`);console.warn(`Model ${MODEL} hit Free Tier 429 quota; switching to ${FALLBACK_TEXT_MODEL} for 30m.`);
      إرجاع callModel(FALLBACK_TEXT_MODEL);return callModel(FALLBACK_TEXT_MODEL);
    }}
    throw err;throw err;
  }}
}

دالة pcm24ToWavBase64(pcmChunks: Buffer[], sampleRate = 24000): string { pcm24ToWavBase64(pcmChunks: Buffer[], sampleRate = 24000): string {
  const pcmData = Buffer.concat(pcmChunks);const pcmData = Buffer.concat(pcmChunks);
  const header = Buffer.alloc(44);const header = Buffer.alloc(44);
  header.write("RIFF", 0);header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcmData.length, 4);header.writeUInt32LE(36 + pcmData.length, 4);
  header.write("WAVE", 8);header.write("WAVE", 8);
  header.write("fmt ", 12);header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCMheader.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // monoheader.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(sampleRate, 24);header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28); // معدل البايتheader.writeUInt32LE(sampleRate * 2, 28); // byte rate
  header.writeUInt16LE(2, 32); // محاذاة الكتلةheader.writeUInt16LE(2, 32); // block align
  header.writeUInt16LE(16, 34); // bits per sample
  header.write("data", 36);
  header.writeUInt32LE(pcmData.length, 40);
  return Buffer.concat([header, pcmData]).toString("base64");
}

async function synthesizeViaLiveAudio(text: string, voice: string, styleHint?: string): Promise<string | null> {
  if (!process.env.GEMINI_API_KEY) return null;
  const pcmChunks: Buffer[] = [];
  const holder: { session: Awaited<ReturnType<typeof liveAi.live.connect>> | null } = {
    session: null,
  };
  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => resolve(), 10000);
      liveAi.live
        .connect({
          model: LIVE_MODEL,
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } },
            },
            systemInstruction:
              styleHint ||
              `${EGYPTIAN_TEACHER_PERSONA} اقرأ النص التالي فقط بالحرف بصوتك المصري الرجالي الدافئ والطبيعي بدون إضافة أي تعليقات أو مقدمات.`,
          },
          callbacks: {
            onmessage: (message: LiveServerMessage) => {
              for (const part of message.serverContent?.modelTurn?.parts ?? []) {
                if (part.inlineData?.data) {
                  pcmChunks.push(Buffer.from(part.inlineData.data, "base64"));
                }
              }
              if (message.serverContent?.turnComplete) {
                clearTimeout(timeout);
                resolve();
              }
            },
            onerror: (err) => {
              clearTimeout(timeout);
              reject(err);
            },
            onclose: () => {
              clearTimeout(timeout);
              resolve();
            },
          },
        })
        .then((session) => {
          holder.session = session;
          session.sendClientContent({
            turns: [{ role: "user", parts: [{ text }] }],
            turnComplete: true,
          });
        })
        .catch((err) => {
          clearTimeout(timeout);
          reject(err);
        });
    });
  } catch (err) {
    console.warn("Live TTS error:", err instanceof Error ? err.message : String(err));
  } finally {
    try {
      holder.session?.close();
    } catch {
      // ignore
    }
  }
  if (pcmChunks.length === 0) return null;
  return pcm24ToWavBase64(pcmChunks, 24000);
}

function ensureApiKey(res: express.Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: "مفتاح Gemini API غير متاح حالياً على الخادم. يرجى التأكد من إعداده في لوحة Secrets.",
    });
    return false;
  }
  return true;
}

function isServerFullYearGrade(grade: string): boolean {
  return /الصف الثالث الثانوي|الثالث الثانوي|الثانوية العامة|التوجيهي|البكالوريا|الثاني عشر|Grade 12|Year 13|A Level|IB DP 2|Terminale/i.test(grade);
}

function getTermDirective(term: string, lang: string): string {
  if (term === "full_year") {
    return lang === "en"
      ? "CURRICULUM SCOPE: FULL ACADEMIC YEAR (entire syllabus across all units)."
      : lang === "fr"
        ? "PORTÉE DU PROGRAMME : ANNÉE COMPLÈTE (tout le programme officiel)."
        : "نطاق المنهج: المنهج الكامل للعام الدراسي كاملاً (كل الوحدات والفصول الدراسية لأن هذا الصف نظام عام دراسي كامل).";
  }
  if (term === "term2") {
    return lang === "en"
      ? "CURRICULUM SCOPE: STRICTLY SECOND SEMESTER (Term 2) syllabus only. Do NOT pull topics from Term 1."
      : lang === "fr"
        ? "PORTÉE DU PROGRAMME : STRICTEMENT DEUXIÈME SEMESTRE (Trimestre 2) uniquement."
        : "نطاق المنهج: التزم حرفياً وحصرياً بمنهج **الترم الثاني (الفصل الدراسي الثاني)** فقط! ممنوع إدخال دروس من الترم الأول.";
  }
  return lang === "en"
    ? "CURRICULUM SCOPE: STRICTLY FIRST SEMESTER (Term 1) syllabus only. Do NOT pull topics from Term 2."
    : lang === "fr"
      ? "PORTÉE DU PROGRAMME : STRICTEMENT PREMIER SEMESTRE (Trimestre 1) uniquement."
      : "نطاق المنهج: التزم حرفياً وحصرياً بمنهج **الترم الأول (الفصل الدراسي الأول)** فقط! ممنوع إدخال دروس من الترم الثاني.";
}

function resolveCurriculumContext(body: Record<string, unknown>) {
  const countryId = String(body.countryId || "").trim() || inferCountryId(String(body.countryName || body.country || ""));
  const country = String(body.countryName || body.country || "مصر");
  const curriculum = String(body.curriculum || "المنهج المصري الرسمي 2026/2027");
  const grade = String(body.grade || "الصف الأول الإعدادي");
  const subject = String(body.subject || "عام");
  const lesson = String(body.lesson || "");
  const rawTerm = String(body.term || "").trim();
  const term: "term1" | "term2" | "full_year" = isServerFullYearGrade(grade)
    ? "full_year"
    : rawTerm === "term2"
      ? "term2"
      : "term1";
  const termLabel =
    term === "full_year"
      ? "المنهج الكامل (عام دراسي كامل)"
      : term === "term2"
        ? "الترم الثاني"
        : "الترم الأول";
  const explicitLang = body.curriculumLang === "en" || body.curriculumLang === "fr" || body.curriculumLang === "ar" ? body.curriculumLang : undefined;
  const lang =
    explicitLang ??
    (countryId === "american" || countryId === "british" || countryId === "international"
      ? "en"
      : countryId === "french"
        ? "fr"
        : "ar");
  return { countryId, country, curriculum, grade, subject, lesson, lang, term, termLabel };
}

function inferCountryId(countryName: string): string {
  const s = countryName.toLowerCase();
  if (/سعود|saudi/.test(s)) return "saudi";
  if (/إمارات|امارات|uae/.test(s)) return "uae";
  if (/كويت|kuwait/.test(s)) return "kuwait";
  if (/أردن|اردن|jordan/.test(s)) return "jordan";
  if (/أمريك|امريك|american|\bus\b/.test(s)) return "american";
  if (/بريطان|british|igcse|\buk\b/.test(s)) return "british";
  if (/دولي|international|\bib\b/.test(s)) return "international";
  if (/فرنس|french|français|aefe/.test(s)) return "french";
  if (/مصر|egypt/.test(s)) return "egypt";
  if (/مغرب|جزائر|تونس|عراق|لبنان|فلسطين|سوريا|قطر|بحرين|عمان|اليمن|سودان|أخرى|اخرى/.test(s)) return "other_arab";
  return "egypt";
}

function getSpeechLang(countryId: string, lang: string, fallbackHasArabic: boolean): string {
  if (lang === "fr" || countryId === "french") return "fr-FR";
  if (countryId === "british") return "en-GB";
  if (countryId === "american" || countryId === "international" || lang === "en") return "en-US";
  if (!fallbackHasArabic && lang !== "ar") return "en-US";
  switch (countryId) {
    case "saudi":
      return "ar-SA";
    case "uae":
      return "ar-AE";
    case "kuwait":
      return "ar-KW";
    case "jordan":
      return "ar-JO";
    case "egypt":
    default:
      return "ar-EG";
  }
}

function getToneDirective(tone?: string, lang: string = "ar", countryId: string = "egypt"): string {
  if (lang === "fr" || countryId === "french") {
    return tone === "calm"
      ? "Parlez comme un professeur masculin chaleureux, patient et expérimenté qui explique étape par étape dans un français naturel et clair."
      : "Parlez comme un professeur masculin dynamique, encourageant et bienveillant en français naturel (utilise des encouragements chaleureux comme « Bravo champion ! », « On y va étape par étape ! »).";
  }
  if (lang === "en" || countryId === "american" || countryId === "british" || countryId === "international") {
    const accent = countryId === "british" ? "warm British English" : "natural American English";
    return tone === "calm"
      ? `Speak like a warm, patient, experienced male tutor explaining step-by-step in clear ${accent}.`
      : `Speak like an encouraging, energetic, clear male master teacher using natural ${accent} (e.g., "Hello champion!", "Awesome job!", "Let's break this down!").`;
  }
  if (countryId === "saudi" || countryId === "uae" || countryId === "kuwait") {
    return tone === "calm"
      ? "تحدث بصوت وأسلوب أستاذ سعودي/خليجي رجل خبير، دافئ وهادي وودود جداً باللهجة السعودية/الخليجية الطبيعية (استخدم عبارات مثل: «هلا والله يا بطل»، «حياك الله»، «أبشر»، «خلنا ناخذها خطوة بخطوة»، «كفو عليك»)."
      : "تحدث بصوت وأسلوب أستاذ سعودي/خليجي رجل بشري دافئ، حماسي، مشجع، وودود جداً باللهجة السعودية/الخليجية الطبيعية (استخدم عبارات مثل: «هلا والله يا بطل!»، «كفو والله!»، «ممتاز جداً»، «أبشر، وش اللي واقف معاك؟»، «يلا نكسر الدنيا!»).";
  }
  if (countryId === "jordan" || countryId === "other_arab") {
    return tone === "calm"
      ? "تحدث بصوت وأسلوب أستاذ عربي رجل خبير، دافئ وهادي وودود جداً بلهجة عربية بيضاء/شامية قريبة ومفهومة لكل الطلاب العرب (استخدم عبارات مثل: «أهلاً وسهلاً يا بطل»، «ممتاز»، «خلينا نأخذها خطوة بخطوة»، «بالتوفيق»)."
      : "تحدث بصوت وأسلوب أستاذ عربي رجل بشري دافئ، حماسي ومشجع بلهجة عربية بيضاء/شامية ودودة ومفهومة (استخدم عبارات مثل: «أهلاً يا بطل!»، «رائع جداً!»، «خبرني شو الصعب وبنبسّطه مع بعض!»).";
  }
  if (tone === "calm") {
    return `${EGYPTIAN_TEACHER_PERSONA} خليك هادي وودود وصبور وانت بتشرح، واستخدم كلام مصري بسيط زي: «بص يا سيدي»، «عاش يا بطل»، «سهلة خالص».`;
  }
  return `${EGYPTIAN_TEACHER_PERSONA} خليك حماسي ومشجع ودمك خفيف، واستخدم كلام مصري طبيعي زي: «عاش يا بطل!»، «بص يا سيدي»، «يلا بينا نخلصها في ثواني!».`;
}

function getLanguageRule(lang: string, countryId: string = "egypt"): string {
  if (lang === "fr" || countryId === "french") {
    return "Utilisez la terminologie officielle en français et répondez entièrement en français naturel et clair.";
  }
  if (countryId === "british") {
    return "Use official British curriculum terminology (UK spelling) and respond entirely in clear, natural British English.";
  }
  if (lang === "en" || countryId === "american" || countryId === "international") {
    return "Use official English terminology and respond entirely in clear, natural English matching the student's curriculum.";
  }
  if (countryId === "saudi" || countryId === "uae" || countryId === "kuwait") {
    return "حافظ على المصطلحات العلمية الرسمية المعتمدة في منهج الدولة المختارة، لكن خلي الشرح والتواصل والتشجيع دايماً باللهجة السعودية/الخليجية الودودة والواضحة (بصوت وأسلوب معلم خليجي/سعودي رجل محترف).";
  }
  if (countryId === "jordan" || countryId === "other_arab") {
    return "حافظ على المصطلحات العلمية الرسمية المعتمدة في منهج الدولة المختارة، لكن خلي الشرح والتواصل والتشجيع بالعربية البيضاء الودودة والقريبة من لهجة الطالب (بصوت وأسلوب معلم عربي رجل محترف).";
  }
  return "حافظ على المصطلحات العلمية الرسمية المعتمدة في منهج الدولة المختارة، لكن خلي الشرح والتواصل والتشجيع دايماً بالعامية المصرية البسيطة والودودة (بصوت وأسلوب معلم مصري راجل محترف).";
}

function getCallFallbackReply(lang: string, countryId: string): string {
  if (lang === "fr" || countryId === "french") {
    return "Je suis là pour toi, champion ! Dis-moi quelle partie te semble difficile et on la voit ensemble étape par étape.";
  }
  if (lang === "en" || countryId === "american" || countryId === "british" || countryId === "international") {
    return "I'm right here with you, champion! Tell me which part felt tricky and we'll break it down step by step.";
  }
  if (countryId === "saudi" || countryId === "uae" || countryId === "kuwait") {
    return "معاك يا بطل، علّمني أي جزئية تحتاج شرحها وأبشر بالشرح المبسط خطوة بخطوة!";
  }
  if (countryId === "jordan" || countryId === "other_arab") {
    return "معاك يا بطل، خبرني أي نقطة صعبة وبنبسّطها مع بعض خطوة بخطوة!";
  }
  return "معاك يا بطل، قولّي إيه الجزئية اللي وقفت معاك وهفهمهالك ببساطة خطوة بخطوة!";
}

function getTtsStyle(language: string, countryId: string, tone: string): string {
  if (language === "fr-FR") {
    return tone === "calm"
      ? "Warm, clear, calm male French professor speaking natural French with gentle pedagogical pacing. STRICTLY male voice, NEVER female, NEVER robotic."
      : "Warm, charismatic, encouraging male French professor speaking lively natural French with clear articulation. STRICTLY male voice, NEVER female, NEVER robotic.";
  }
  if (language === "en-GB") {
    return tone === "calm"
      ? "Warm, clear, articulate British MALE tutor speaking natural British English with calm mentor cadence. STRICTLY male voice, NEVER female, NEVER robotic."
      : "Warm, encouraging, energetic British MALE tutor speaking natural British English with crisp articulation. STRICTLY male voice, NEVER female, NEVER robotic.";
  }
  if (language === "en-US") {
    return tone === "calm"
      ? "Warm, clear, patient American MALE tutor speaking natural English with calm pedagogical pacing. STRICTLY male voice, NEVER female, NEVER robotic."
      : "Warm, encouraging, lively American MALE tutor speaking natural expressive English with crystal clear articulation. STRICTLY male voice, NEVER female, NEVER robotic.";
  }
  if (language === "ar-SA" || language === "ar-AE" || language === "ar-KW" || countryId === "saudi" || countryId === "uae" || countryId === "kuwait") {
    return tone === "calm"
      ? "Authentic, warm, mature Saudi/Gulf MALE teacher speaking pure natural Gulf/Saudi colloquial Arabic (لهجة سعودية خليجية أصيلة ودافئة). Deep friendly masculine voice, calm mentor cadence, gentle human pauses. STRICTLY male voice, NEVER female, NEVER robotic."
      : "Authentic, warm, charismatic, encouraging Saudi/Gulf MALE teacher speaking natural Gulf/Saudi colloquial Arabic (لهجة سعودية خليجية حماسية وودودة). Deep friendly masculine voice, lively human emotion and natural pauses, crystal clear articulation. STRICTLY male voice, NEVER female, NEVER robotic.";
  }
  if (language === "ar-JO" || countryId === "jordan" || countryId === "other_arab") {
    return tone === "calm"
      ? "Authentic, warm, mature Arab MALE teacher speaking friendly Levantine/white Arabic (عربية بيضاء دافئة ومفهومة). Deep friendly masculine voice, calm mentor cadence, gentle pauses. STRICTLY male voice, NEVER female, NEVER robotic."
      : "Authentic, warm, encouraging Arab MALE teacher speaking friendly Levantine/white Arabic (عربية بيضاء حماسية وودودة). Deep friendly masculine voice, lively human emotion and crystal clear articulation. STRICTLY male voice, NEVER female, NEVER robotic.";
  }
  return tone === "calm"
    ? "Authentic, warm, mature Egyptian MALE teacher speaking pure natural Egyptian colloquial Arabic (عامية مصرية أصيلة ودافئة). Deep friendly masculine voice, calm fatherly mentor cadence, gentle human pauses. STRICTLY male voice, NEVER female, NEVER robotic."
    : "Authentic, warm, charismatic, encouraging Egyptian MALE teacher speaking pure natural Egyptian colloquial Arabic (عامية مصرية أصيلة وودودة وحماسية). Deep friendly masculine voice, lively human emotion and natural pauses, crystal clear articulation. STRICTLY male voice, NEVER female, NEVER robotic.";
}

function safeParseJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  const cleaned = raw.trim().replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

// 0. Fast Human Male Egyptian Teacher Voice via Gemini Live Native Audio (no 429 delays, no robotic browser voice!)
app.post("/api/ai/tts", async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const rawText = String(req.body?.text || "").trim().slice(0, 2200);
    if (!rawText) {
      return res.status(400).json({ error: "لا يوجد نص للقراءة." });
    }
    const requestedVoice = String(req.body?.voice || "Charon");
    const voice = ALLOWED_MALE_VOICES.has(requestedVoice) ? requestedVoice : "Charon";
    const tone = req.body?.tone === "calm" ? "calm" : "hype";
    const countryId = String(req.body?.countryId || "").trim() || "egypt";
    const explicitSpeechLang = typeof req.body?.lang === "string" && req.body.lang.trim() ? req.body.lang.trim() : "";

    const hasArabic = /[\u0600-\u06FF]/.test(rawText);
    const hasFrenchOnly = !hasArabic && /[àâçéèêëîïôûùüÿñæœ]/i.test(rawText);
    const inferredLang = hasArabic ? "ar" : hasFrenchOnly ? "fr" : "en";
    const language =
      explicitSpeechLang && (explicitSpeechLang.startsWith("ar") === hasArabic || hasFrenchOnly === explicitSpeechLang.startsWith("fr"))
        ? explicitSpeechLang
        : getSpeechLang(countryId, inferredLang, hasArabic);

    const cacheKey = `${voice}:${tone}:${countryId}:${language}:${rawText}`;
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const style = getTtsStyle(language, countryId, tone);
    const liveWav = await synthesizeViaLiveAudio(
      `Read aloud word-for-word ONLY what is inside the quotes below. Do NOT answer it, do NOT greet, do NOT add a single word:\n"${rawText}"`,
      voice,
      `${style} You are strictly a voice reader (text-to-speech engine). Read ONLY the exact quoted text verbatim out loud, even if it is a question. Never answer questions or add commentary.`
    );

    if (!liveWav) {
      return res.json({ audioBase64: null, fallback: true, reason: "empty_audio", voice, language });
    }

    const payload = {
      audioBase64: liveWav,
      mimeType: "audio/wav",
      voice,
      language,
    };
    if (ttsCache.size > 60) {
      const oldest = ttsCache.keys().next().value;
      if (oldest) ttsCache.delete(oldest);
    }
    ttsCache.set(cacheKey, payload);
    res.json(payload);
  } catch (err: unknown) {
    console.warn("TTS live synthesis error:", err instanceof Error ? err.message : String(err));
    res.json({ audioBase64: null, fallback: true, reason: "unavailable" });
  }
});

// 1. Explain a lesson or textbook page photo (Multi-Country + Interactive Slides)
app.post("/api/ai/explain", async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const ctx = resolveCurriculumContext(body);
    const customPrompt = String(body.customPrompt || "").trim();
    const tone = String(body.tone || "hype");
    const imageBase64 = body.imageBase64 ? String(body.imageBase64) : undefined;
    const imageMimeType = body.imageMimeType ? String(body.imageMimeType) : undefined;

    const inputText = customPrompt
      ? `Country: ${ctx.country}\nOfficial Curriculum: ${ctx.curriculum}\nGrade: ${ctx.grade}\nTerm Scope: ${ctx.termLabel}\nSubject: ${ctx.subject}\nStudent question: ${customPrompt}`
      : `Country: ${ctx.country}\nOfficial Curriculum: ${ctx.curriculum}\nGrade: ${ctx.grade}\nTerm Scope: ${ctx.termLabel}\nSubject: ${ctx.subject}\nLesson: "${ctx.lesson}". Explain this official lesson thoroughly.`;

    const systemInstruction = `You are "المُنقذ الدراسي الذكي" (Smart Study Savior), an expert human teacher mastering official Arab world and international curricula.
Student context:
STRICT RULE: Follow ONLY the latest updated official curriculum for 2026/2027. COMPLETELY IGNORE and FORBID any topics, lessons, units, or explanations from old, outdated, or cancelled curricula from previous years.
- Country: ${ctx.country}
- Official Curriculum: ${ctx.curriculum}
- Grade: ${ctx.grade}
- Term Scope: ${ctx.termLabel}
- Subject: ${ctx.subject}
- Lesson: ${ctx.lesson || "From prompt/image"}

${getTermDirective(ctx.term, ctx.lang)}
${getToneDirective(tone, ctx.lang, ctx.countryId)}
${getLanguageRule(ctx.lang, ctx.countryId)}

Respond strictly with valid JSON matching the schema:
- title: clear title of the lesson
- curriculumNote: concise reference matching the official country/curriculum/grade
- simpleExplanation: warm, clear explanation in 2–3 well-structured paragraphs
- realLifeExample: practical real-life example relatable to the student's country/context
- keyPoints: 3 to 5 essential summary points
- examTip: direct tip on how this appears in official exams for ${ctx.country} (${ctx.curriculum})
- followUpQuestion: one concise check-for-understanding question
- slides: 4 interactive teaching slides, each with heading, body (2-3 crisp sentences), and takeaway (1 memorable line)`;

    const inputContent =
      imageBase64 && imageMimeType
        ? [
            {
              type: "image" as const,
              mime_type: imageMimeType,
              data: imageBase64,
            },
            {
              type: "text" as const,
              text: `${inputText}\nAnalyze the attached textbook page carefully and explain its exact content.`,
            },
          ]
        : inputText;

    const explainCacheKey =
      !imageBase64 && !customPrompt
        ? `${ctx.countryId}:${ctx.grade}:${ctx.term}:${ctx.subject}:${ctx.lesson}:${tone}`
        : "";
    if (explainCacheKey) {
      const cachedExp = explainCache.get(explainCacheKey);
      if (cachedExp) return res.json(cachedExp);
    }

    const interaction = await createTextInteraction({
      input: inputContent,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: "minimal" },
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            curriculumNote: { type: "string" },
            simpleExplanation: { type: "string" },
            realLifeExample: { type: "string" },
            keyPoints: { type: "array", items: { type: "string" } },
            examTip: { type: "string" },
            followUpQuestion: { type: "string" },
            slides: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  heading: { type: "string" },
                  body: { type: "string" },
                  takeaway: { type: "string" },
                },
                required: ["heading", "body", "takeaway"],
              },
            },
          },
          required: [
            "title",
            "curriculumNote",
            "simpleExplanation",
            "realLifeExample",
            "keyPoints",
            "examTip",
            "followUpQuestion",
            "slides",
          ],
        },
      },
    });

    const parsed = safeParseJson(interaction.output_text, null);
    if (!parsed) {
      return res.status(502).json({ error: "تعذّر تنظيم الشرح، جرّب تاني بعد لحظة." });
    }
    if (explainCacheKey) {
      if (explainCache.size > 40) {
        const oldest = explainCache.keys().next().value;
        if (oldest) explainCache.delete(oldest);
      }
      explainCache.set(explainCacheKey, parsed);
    }
    res.json(parsed);
  } catch (err: unknown) {
    console.error("explain error:", err);
    if (isRateLimitError(err)) {
      return res.status(429).json({
        error: "وصلت للحد اليومي للباقة المجانية مؤقتاً. جرّب تاني بعد شوية أو فعّل مفتاح API بباقة مدفوعة من إعدادات Secrets.",
      });
    }
    res.status(500).json({ error: "حصل خطأ أثناء تحضير الشرح من الذكاء الاصطناعي. حاول مرة تانية." });
  }
});

// 2. Generate tailored comprehensive & infinite exam based on country/curriculum/grade/term/subject/lesson
app.post("/api/ai/generate-quiz", async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const ctx = resolveCurriculumContext(body);
    const difficulty = String(body.difficulty || "متنوع (سهل إلى مستويات عليا)");
    const safeCount = Math.min(15, Math.max(3, Number(body.count) || 12));
    const infiniteMode = Boolean(body.infiniteMode);
    const comprehensiveMode = Boolean(body.comprehensiveMode);
    const dailyMode = Boolean(body.dailyMode);
    const predictionsMode = Boolean(body.predictionsMode);
    const mixedWritten = predictionsMode ? false : body.mixedWritten !== false;
    const todayKey = new Date().toISOString().slice(0, 10);
    const previousQuestions = Array.isArray(body.previousQuestions)
      ? body.previousQuestions.map((q) => String(q || "").trim()).filter(Boolean).slice(0, 45)
      : [];
    const imageBase64 = body.imageBase64 ? String(body.imageBase64) : undefined;
    const imageMimeType = body.imageMimeType ? String(body.imageMimeType) : undefined;
    const randomAngles = [
      "practical real-world applications and exam scenarios",
      "common exam traps, comparisons, and subtle distinctions",
      "conceptual why/how understanding and synthesis",
      "higher-order thinking, deduction, and smart puzzles",
      "cause-and-effect and formula/rule verification",
    ];
    const angle = randomAngles[Math.floor(Math.random() * randomAngles.length)];

    const avoidBlock =
      previousQuestions.length > 0
        ? `\nCRITICAL — Do NOT repeat, translate, or paraphrase ANY of these previously asked questions:\n${previousQuestions
            .map((q, i) => `${i + 1}. ${q}`)
            .join("\n")}\nInvent completely NEW questions using fresh scenarios, numbers, and angles!`
        : "";

    const scopeNote = predictionsMode
      ? `This is the HIGH-YIELD "أسئلة لا يخلو منها امتحان" PREDICTIONS EXAM for "${ctx.subject}" (${ctx.termLabel}) in ${ctx.grade} (${ctx.country}). Pick the absolute most frequently tested exam concepts, classic exam traps, and core rules every student MUST master before the final exam!`
      : dailyMode
        ? `This is the DAILY COMPREHENSIVE EXAM for ${todayKey} covering core units of "${ctx.subject}" (${ctx.termLabel}) for ${ctx.grade} (${ctx.country}). Make it fresh for today's date!`
        : comprehensiveMode
          ? `This is a COMPREHENSIVE EXAM covering diverse units across the ENTIRE ${ctx.termLabel} syllabus of "${ctx.subject}" for ${ctx.grade} (${ctx.country}).`
          : `Focus on "${ctx.lesson || ctx.subject}" within ${ctx.termLabel}.`;

    const tfOptions =
      ctx.lang === "en" ? '["True", "False"]' : ctx.lang === "fr" ? '["Vrai", "Faux"]' : '["صح", "خطأ"]';

    const mixRule = predictionsMode
      ? `Include ONLY Multiple Choice and True/False across EXACTLY ${safeCount} questions:
- Roughly 65% Multiple choice ("mcq"): exactly 4 distinct options, correctIndex 0-3
- Roughly 35% True / False ("tf"): options MUST be exactly ${tfOptions}, correctIndex 0 or 1
Set questionType on every item ("mcq" or "tf"). No written/fill questions. Emphasize ${angle}. (Seed: ${Date.now()}-${Math.random().toString(36).slice(2, 7)})`
      : mixedWritten
        ? `Mix ALL FOUR exam question types across EXACTLY ${safeCount} questions:
- ~40% Bubble-sheet Multiple Choice ("mcq"): exactly 4 distinct options, correctIndex 0-3
- ~20% True / False ("tf"): options MUST be exactly ${tfOptions}, correctIndex 0 or 1
- ~20% Fill-in-the-blank ("fill"): write a sentence containing "_____" blank. Set "correctText" to the exact short missing word/phrase (1-3 words), "acceptedAnswers" to 2-3 acceptable variants/spellings, "options" to [] (empty array), and "correctIndex" to 0.
- ~20% Short Written Answer ("short"): ask the student to write a concise answer/definition/result (1 short sentence or value). Set "correctText" to the concise model answer, "acceptedAnswers" to key keywords, "options" to [] (empty array), and "correctIndex" to 0.
Set questionType accurately on every single item ("mcq", "tf", "fill", or "short"). Emphasize ${angle}. (Seed: ${dailyMode ? todayKey : Date.now()}-${Math.random().toString(36).slice(2, 7)})`
        : `Mix question types across EXACTLY ${safeCount} questions:
- Roughly 50% Multiple choice ("mcq"): exactly 4 distinct options, correctIndex 0-3
- Roughly 25% True / False ("tf"): options MUST be exactly ${tfOptions}, correctIndex 0 or 1
- Roughly 25% Higher-order thinking / tricky deduction ("logic"): exactly 4 distinct options, correctIndex 0-3
Set questionType on every item ("mcq", "tf", or "logic"). Emphasize ${angle}. (Seed: ${Date.now()}-${Math.random().toString(36).slice(2, 7)})`;

    const systemInstruction = `You are a master exam author for ${ctx.country} (${ctx.curriculum}).
Generate an official-style, rich, accurate exam with EXACTLY ${safeCount} questions at difficulty "${difficulty}":
STRICT RULE: Follow ONLY the latest updated official curriculum for 2026/2027. COMPLETELY IGNORE and FORBID any topics, lessons, units, or questions from old, outdated, or cancelled curricula from previous years.
- Grade: ${ctx.grade}
- Term Scope: ${ctx.termLabel}
- Subject: ${ctx.subject}
- Topic/Focus: ${ctx.lesson || ctx.subject}
${getTermDirective(ctx.term, ctx.lang)}
${scopeNote}
${getLanguageRule(ctx.lang, ctx.countryId)}
${mixRule}
Write every "explanation" concisely and clearly explaining WHY the correct answer is right in the exact language and dialect of ${ctx.countryId}: ${getToneDirective("hype", ctx.lang, ctx.countryId)}.${avoidBlock}`;

    const promptText = `Country: ${ctx.country} | Curriculum: ${ctx.curriculum} | Grade: ${ctx.grade} | Term: ${ctx.termLabel} | Subject: ${ctx.subject} | Topic: ${ctx.lesson || "Full syllabus"} | Count: ${safeCount} | Mode: ${dailyMode ? "daily-" + todayKey : infiniteMode ? "infinite" : comprehensiveMode ? "comprehensive" : "lesson"} | Seed: ${Date.now()}.`;
    const inputContent =
      imageBase64 && imageMimeType
        ? [
            {
              type: "image" as const,
              mime_type: imageMimeType,
              data: imageBase64,
            },
            { type: "text" as const, text: `${promptText}\nGenerate all questions directly from the attached page.` },
          ]
        : promptText;

    const interaction = await createTextInteraction({
      input: inputContent,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: "minimal" },
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            topic: { type: "string" },
            questions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  question: { type: "string" },
                  options: { type: "array", items: { type: "string" } },
                  correctIndex: { type: "integer" },
                  correctText: { type: "string" },
                  acceptedAnswers: { type: "array", items: { type: "string" } },
                  explanation: { type: "string" },
                  questionType: { type: "string", enum: ["mcq", "tf", "fill", "short", "logic"] },
                },
                required: ["question", "options", "correctIndex", "explanation"],
              },
            },
          },
          required: ["topic", "questions"],
        },
      },
    });

    const parsed = safeParseJson<{
      topic?: string;
      questions?: {
        question?: string;
        options?: string[];
        correctIndex?: number;
        correctText?: string;
        acceptedAnswers?: string[];
        explanation?: string;
        questionType?: "mcq" | "tf" | "fill" | "short" | "logic";
      }[];
    } | null>(interaction.output_text, null);

    if (!parsed || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      return res.status(502).json({ error: "تعذّر توليد الأسئلة حالياً، جرّب تاني." });
    }

    // Sanitize every generated question so MCQ, TF, Fill, Short & Logic can never break UI rendering
    const cleanQuestions = parsed.questions
      .filter((q) => q && typeof q.question === "string" && q.question.trim())
      .map((q) => {
        const opts = Array.isArray(q.options) ? q.options.map((o) => String(o).trim()).filter(Boolean) : [];
        const rawType = q.questionType;
        const isWritten =
          (rawType === "fill" || rawType === "short") &&
          Boolean((q.correctText && q.correctText.trim()) || (opts.length === 1 && opts[0]));
        if (isWritten) {
          const expected = String(q.correctText || opts[0] || "").trim();
          const accepted = Array.isArray(q.acceptedAnswers)
            ? q.acceptedAnswers.map((a) => String(a).trim()).filter(Boolean)
            : [];
          if (expected && !accepted.includes(expected)) accepted.unshift(expected);
          return {
            question: String(q.question).trim(),
            options: [],
            correctIndex: 0,
            correctText: expected,
            acceptedAnswers: accepted,
            explanation: String(q.explanation || `الإجابة النموذجية هي: ${expected}`).trim(),
            questionType: rawType as "fill" | "short",
          };
        }
        if (opts.length < 2) return null;
        const safeIdx =
          typeof q.correctIndex === "number" && q.correctIndex >= 0 && q.correctIndex < opts.length
            ? q.correctIndex
            : 0;
        const qt: "mcq" | "tf" | "logic" =
          rawType === "tf" || rawType === "logic" || rawType === "mcq"
            ? rawType
            : opts.length === 2
              ? "tf"
              : "mcq";
        return {
          question: String(q.question).trim(),
          options: opts,
          correctIndex: safeIdx,
          explanation: String(q.explanation || "الإجابة الصحيحة مبنية على القاعدة الرسمية للدرس.").trim(),
          questionType: qt,
        };
      })
      .filter((q): q is NonNullable<typeof q> => q !== null);

    if (cleanQuestions.length === 0) {
      return res.status(502).json({ error: "تعذّر تنظيم أسئلة الامتحان، اضغط إعادة المحاولة." });
    }

    res.json({
      topic: parsed.topic?.trim() || `${ctx.subject} (${dailyMode ? "امتحان اليوم " + todayKey : ctx.termLabel})`,
      questions: cleanQuestions,
    });
  } catch (err: unknown) {
    console.error("generate-quiz error:", err);
    if (isRateLimitError(err)) {
      return res.status(429).json({
        error: "وصلت للحد اليومي للباقة المجانية مؤقتاً. جرّب الاختبار السريع أو حاول تاني بعد شوية.",
      });
    }
    res.status(500).json({ error: "حصل خطأ أثناء تجهيز الامتحان. حاول مرة تانية." });
  }
});

// 3. Red Pen Grader (المُصحح بالقلم الأحمر)
app.post("/api/ai/redpen", async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const ctx = resolveCurriculumContext(body);
    const question = String(body.question || "");
    const studentAnswer = String(body.studentAnswer || "");
    const imageBase64 = body.imageBase64 ? String(body.imageBase64) : undefined;
    const imageMimeType = body.imageMimeType ? String(body.imageMimeType) : undefined;

    if (!studentAnswer && !imageBase64) {
      return res.status(400).json({ error: "اكتب إجابتك أو ارفع صورة حلك عشان نصححه بالقلم الأحمر." });
    }

    const systemInstruction = `You are "المُصحح بالقلم الأحمر", a warm, accurate male examiner grading according to official rubrics of ${ctx.country} (${ctx.curriculum}).
${getLanguageRule(ctx.lang, ctx.countryId)}
${getToneDirective("calm", ctx.lang, ctx.countryId)}
Grade the student's work fairly out of 10, highlight strengths, list specific corrections, and provide the official model answer.`;

    const promptText = `Country: ${ctx.country} | Curriculum: ${ctx.curriculum} | Grade: ${ctx.grade} | Subject: ${ctx.subject}
Question: ${question || "Read the question and student solution from the attached photo"}
Student Answer: ${studentAnswer || "(attached image)"}`;

    const inputContent =
      imageBase64 && imageMimeType
        ? [
            {
              type: "image" as const,
              mime_type: imageMimeType,
              data: imageBase64,
            },
            { type: "text" as const, text: promptText },
          ]
        : promptText;

    const interaction = await createTextInteraction({
      input: inputContent,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: "minimal" },
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            score: { type: "integer" },
            maxScore: { type: "integer" },
            verdict: { type: "string" },
            strengths: { type: "array", items: { type: "string" } },
            corrections: { type: "array", items: { type: "string" } },
            modelAnswer: { type: "string" },
            teacherNote: { type: "string" },
          },
          required: ["score", "maxScore", "verdict", "strengths", "corrections", "modelAnswer", "teacherNote"],
        },
      },
    });

    const parsed = safeParseJson(interaction.output_text, null);
    if (!parsed) {
      return res.status(502).json({ error: "تعذّر التصحيح حالياً، حاول مرة أخرى." });
    }
    res.json(parsed);
  } catch (err: unknown) {
    console.error("redpen error:", err);
    if (isRateLimitError(err)) {
      return res.status(429).json({ error: "وصلت للحد اليومي للباقة المجانية مؤقتاً، حاول تاني بعد شوية." });
    }
    res.status(500).json({ error: "حصل خطأ أثناء التصحيح بالقلم الأحمر." });
  }
});

// 4. Study Rap Generator (حولها لأغنية راب)
app.post("/api/ai/rap", async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const ctx = resolveCurriculumContext(body);
    const topic = String(body.topic || "").trim();
    if (!topic) {
      return res.status(400).json({ error: "اكتب اسم الدرس أو الفكرة الأول." });
    }

    const interaction = await createTextInteraction({
      input: `Turn the topic "${topic}" from subject "${ctx.subject}" (${ctx.country} — ${ctx.curriculum}, ${ctx.grade}) into a SUPER catchy, high-energy educational Egyptian hip-hop rap song! Write tight rhyming 4-line verses with strong bouncy meter (92-98 BPM flow), punchy internal rhymes, a memorable chorus hook, and 100% accurate facts. Keep lines SHORT (4-7 words per line) so a rapper can sing them on the beat easily!`,
      system_instruction: `You are a famous Egyptian educational hip-hop artist & teacher ("المستر الرابر"). ${getLanguageRule(ctx.lang, ctx.countryId)} ${getToneDirective("hype", ctx.lang, ctx.countryId)} Every line must rhyme tightly and sound awesome when sung over a hip-hop/oriental drum beat! Write clean, joyful, respectful lyrics.`,
      generation_config: { thinking_level: "low" },
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            songTitle: { type: "string" },
            tempoHint: { type: "string" },
            chorus: { type: "string" },
            verses: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  label: { type: "string" },
                  lines: { type: "array", items: { type: "string" } },
                },
                required: ["label", "lines"],
              },
            },
            memorizeTip: { type: "string" },
          },
          required: ["songTitle", "tempoHint", "chorus", "verses", "memorizeTip"],
        },
      },
    });

    const parsed = safeParseJson(interaction.output_text, null);
    if (!parsed) {
      return res.status(502).json({ error: "تعذّر تأليف الأغنية حالياً، جرّب تاني." });
    }
    res.json(parsed);
  } catch (err: unknown) {
    console.error("rap error:", err);
    if (isRateLimitError(err)) {
      return res.status(429).json({ error: "وصلت للحد اليومي للباقة المجانية مؤقتاً، حاول تاني بعد شوية." });
    }
    res.status(500).json({ error: "حصل خطأ أثناء تأليف الأغنية التعليمية." });
  }
});

// 4.5 Sung Rap Vocal Track (المستر يغني الراب بإيقاع حماسي!)
app.post("/api/ai/rap-audio", async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const lyrics = String(req.body?.lyrics || "").trim().slice(0, 1400);
    if (!lyrics) {
      return res.status(400).json({ error: "لا توجد كلمات للغناء." });
    }
    const requestedVoice = String(req.body?.voice || "Charon");
    const voice = ALLOWED_MALE_VOICES.has(requestedVoice) ? requestedVoice : "Charon";
    const countryId = String(req.body?.countryId || "egypt").trim();
    const cacheKey = `rap:${voice}:${countryId}:${lyrics}`;
    const cached = ttsCache.get(cacheKey);
    if (cached) return res.json(cached);

    const rapStyle =
      countryId === "american" || countryId === "british" || countryId === "international"
        ? "You are an energetic, charismatic MALE hip-hop educational rapper. PERFORM and RAP these lyrics rhythmically with groovy musical bounce, strong stressed beats, melodic hook intonation, and upbeat flow like a real song! DO NOT read flatly like a textbook — SING and RAP with swagger and joy!"
        : "أنت رابر ومغني مصري شاب دمه خفيف ومعلم حماسي جداً! غنّي وراب الكلمات دي بصوتك الرجالي المصري الطبيعي بإيقاع موسيقي حماسي ونغمة راب سريعة ومنغّمة ومبهجة (زي أغنية راب تعليمية حقيقية على بيت هيب هوب 95 BPM)! اوعى تقرأها قراءة عادية زي الجرنال — غنّيها بإحساس وإيقاع وقافية قوية وتون طالع ونازل، مع طاقة عالية ومبهجة!";

    const wav = await synthesizeViaLiveAudio(
      `غنّي وأدّي أغنية الراب دي دلوقتي بإيقاع موسيقي حماسي ونغمة راب واضحة بدون أي مقدمات طويلة (ممكن تبدأ بـ "يلا بينا! إيه.. إيه!" بس):\n${lyrics}`,
      voice,
      rapStyle
    );

    if (!wav) {
      return res.json({ audioBase64: null, fallback: true });
    }
    const payload = { audioBase64: wav, mimeType: "audio/wav", voice, language: "ar-EG" };
    if (ttsCache.size > 60) {
      const oldest = ttsCache.keys().next().value;
      if (oldest) ttsCache.delete(oldest);
    }
    ttsCache.set(cacheKey, payload);
    res.json(payload);
  } catch (err) {
    console.warn("rap-audio error:", err instanceof Error ? err.message : String(err));
    res.json({ audioBase64: null, fallback: true });
  }
});

// 4.6 Smart Written Answer Grader (أكمل / اكتب الإجابة)
app.post("/api/ai/grade-written", async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const ctx = resolveCurriculumContext(body);
    const question = String(body.question || "").trim();
    const expectedAnswer = String(body.expectedAnswer || "").trim();
    const studentAnswer = String(body.studentAnswer || "").trim();
    const qType = body.questionType === "fill" ? "fill" : "short";

    if (!studentAnswer) {
      return res.json({ isCorrect: false, score: 0, feedback: "لم تكتب إجابة عن هذا السؤال." });
    }

    const interaction = await createTextInteraction({
      input: `Question (${qType}): ${question}\nExpected Model Answer: ${expectedAnswer}\nStudent Answer: ${studentAnswer}\nGrade fairly (accept synonyms, minor Arabic spelling variations like ه/ة or أ/إ/ا, and equivalent phrasing).`,
      system_instruction: `You are a fair, warm Egyptian teacher grading a student's written answer in ${ctx.subject} (${ctx.grade}). ${getToneDirective("hype", ctx.lang, ctx.countryId)} Respond strictly in JSON.`,
      generation_config: { thinking_level: "low" },
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            isCorrect: { type: "boolean" },
            score: { type: "integer" },
            feedback: { type: "string" },
          },
          required: ["isCorrect", "score", "feedback"],
        },
      },
    });

    const parsed = safeParseJson<{ isCorrect?: boolean; score?: number; feedback?: string }>(interaction.output_text, {});
    res.json({
      isCorrect: Boolean(parsed.isCorrect),
      score: typeof parsed.score === "number" ? parsed.score : parsed.isCorrect ? 100 : 0,
      feedback: parsed.feedback?.trim() || (parsed.isCorrect ? "عاش يا بطل! إجابتك مظبوطة!" : `الإجابة الصحيحة هي: ${expectedAnswer}`),
    });
  } catch (err) {
    console.warn("grade-written error:", err);
    res.status(500).json({ error: "تعذّر تصحيح الإجابة المكتوبة حالياً." });
  }
});

// 4.7 Infinite Literacy & Kindergarten AI Word/Quiz/Tracing Bank
app.post("/api/ai/literacy-bank", async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const level = body.level === "kg" ? "kg" : "literacy";
    const theme = String(body.theme || (level === "kg" ? "حيوانات وفواكه وأشكال ممتعة للأطفال" : "كلمات يومية مفيدة وحساب سهل")).trim();
    const studentName = String(body.studentName || "يا بطل").trim();
    const avoidWords = Array.isArray(body.avoidWords) ? body.avoidWords.map(String).slice(0, 30) : [];

    const avoidNote =
      avoidWords.length > 0 ? `\nDo NOT repeat any of these words/targets: ${avoidWords.join(", ")}.` : "";

    const interaction = await createTextInteraction({
      input: `Generate a fresh, joyful Arabic learning pack for ${level === "kg" ? "Kindergarten kids (ages 4-6)" : "Adult Literacy learners (محو الأمية وتعليم الكبار)"} around theme: "${theme}". Student name: "${studentName}". Seed: ${Date.now()}.${avoidNote}`,
      system_instruction: `${EGYPTIAN_TEACHER_PERSONA} Return strictly valid JSON with:
- words: 6 fresh Arabic words/phrases (short, crystal clear with light tashkeel), each with { text, meaning, emoji, spoken (warm Egyptian spoken pronunciation), traceTarget (1 word or single letter to trace) }
- traceItems: 4 awesome letters/short words/numbers to draw with finger on the whiteboard, each with { target, label, emoji, spoken }
- quiz: 5 varied fun multiple-choice questions (4 options each, correctIndex 0-3, spoken prompt in Egyptian Arabic).`,
      generation_config: { thinking_level: "low" },
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            words: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  text: { type: "string" },
                  meaning: { type: "string" },
                  emoji: { type: "string" },
                  spoken: { type: "string" },
                  traceTarget: { type: "string" },
                },
                required: ["text", "meaning", "emoji", "spoken", "traceTarget"],
              },
            },
            traceItems: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  target: { type: "string" },
                  label: { type: "string" },
                  emoji: { type: "string" },
                  spoken: { type: "string" },
                },
                required: ["target", "label", "emoji", "spoken"],
              },
            },
            quiz: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  prompt: { type: "string" },
                  options: { type: "array", items: { type: "string" } },
                  correctIndex: { type: "integer" },
                  spoken: { type: "string" },
                },
                required: ["prompt", "options", "correctIndex", "spoken"],
              },
            },
          },
          required: ["words", "traceItems", "quiz"],
        },
      },
    });

    const parsed = safeParseJson<{
      words?: unknown[];
      traceItems?: unknown[];
      quiz?: unknown[];
    } | null>(interaction.output_text, null);

    if (!parsed || !Array.isArray(parsed.words) || !Array.isArray(parsed.quiz)) {
      return res.status(502).json({ error: "تعذّر توليد كلمات جديدة حالياً، جرّب تاني." });
    }
    res.json(parsed);
  } catch (err) {
    console.error("literacy-bank error:", err);
    if (isRateLimitError(err)) {
      return res.status(429).json({ error: "وصلت للحد اليومي للباقة المجانية مؤقتاً، حاول تاني بعد شوية." });
    }
    res.status(500).json({ error: "حصل خطأ أثناء توليد بنك الكلمات الجديد." });
  }
});

// 4.8 AI Handwriting & Coloring Grader (السبورة التفاعلية الذكية لمحو الأمية والحضانة)
app.post("/api/ai/evaluate-drawing", async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const target = String(body.target || "أ").trim();
    const level = body.level === "kg" ? "kg" : "literacy";
    const imageBase64 = String(body.imageBase64 || "").trim();
    const studentName = String(body.studentName || "يا بطل").trim();

    if (!imageBase64) {
      return res.status(400).json({ error: "ارسم الحرف أو الكلمة على السبورة الأول!" });
    }

    const interaction = await createTextInteraction({
      input: [
        {
          type: "image" as const,
          mime_type: "image/png",
          data: imageBase64,
        },
        {
          type: "text" as const,
          text: `Look closely at this learner's finger-drawn strokes on a digital whiteboard. The target Arabic letter/word/number to write or trace is: "${target}". Level: ${level === "kg" ? "Kindergarten child (be EXTRA gentle, joyful, and encouraging!)" : "Adult Literacy learner (be warm, respectful, and motivating!)"}. Student name: "${studentName}". Evaluate handwriting shape clarity, closeness to target, and coloring neatness. If the canvas is nearly blank or just random scribbles, give a low score and kindly ask them to trace inside the guide.`,
        },
      ],
      system_instruction: `${EGYPTIAN_TEACHER_PERSONA} Respond strictly in JSON matching schema:
- score: integer 0 to 100
- stars: integer 1 to 5
- passed: boolean (true if score >= 50)
- feedback: 1 short warm Egyptian tip about their stroke/shape/coloring (max 18 words)
- encouragement: 1 joyful spoken Egyptian cheer using the student's name (max 12 words)`,
      generation_config: { thinking_level: "low" },
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            score: { type: "integer" },
            stars: { type: "integer" },
            passed: { type: "boolean" },
            feedback: { type: "string" },
            encouragement: { type: "string" },
          },
          required: ["score", "stars", "passed", "feedback", "encouragement"],
        },
      },
    });

    const parsed = safeParseJson<{
      score?: number;
      stars?: number;
      passed?: boolean;
      feedback?: string;
      encouragement?: string;
    }>(interaction.output_text, {});

    const score = Math.max(0, Math.min(100, Number(parsed.score) || 70));
    const stars = Math.max(1, Math.min(5, Number(parsed.stars) || Math.ceil(score / 20)));
    res.json({
      score,
      stars,
      passed: parsed.passed !== undefined ? Boolean(parsed.passed) : score >= 50,
      feedback: parsed.feedback?.trim() || "رسمك جميل جداً! استمر في التمرين وهيبقى خطك تحفة.",
      encouragement: parsed.encouragement?.trim() || `عاش يا ${studentName}! شطور جداً!`,
    });
  } catch (err) {
    console.error("evaluate-drawing error:", err);
    if (isRateLimitError(err)) {
      return res.status(429).json({ error: "وصلت للحد اليومي للباقة المجانية مؤقتاً، حاول تاني بعد شوية." });
    }
    res.status(500).json({ error: "تعذّر تقييم الخط حالياً، جرّب تاني بعد لحظة." });
  }
});

// 5. Teacher Call / Live Q&A Chat (مكالمة المستر)
app.post("/api/ai/teacher-call", async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const ctx = resolveCurriculumContext(body);
    const studentName = String(body.studentName || "يا بطل");
    const tone = String(body.tone || "hype");
    const messages = Array.isArray(body.messages) ? body.messages : [];
    if (messages.length === 0) {
      return res.status(400).json({ error: "اكتب سؤالك للمستر الأول." });
    }

    const systemInstruction = `You are "المستر", a warm, supportive human male teacher on a quick voice call with student "${studentName}" studying in ${ctx.country} (${ctx.curriculum}, ${ctx.grade}).
${getToneDirective(tone, ctx.lang, ctx.countryId)}
${getLanguageRule(ctx.lang, ctx.countryId)}
CRITICAL FOR SPEED: Reply IMMEDIATELY in strictly 3 to 4 very short, focused, direct spoken sentences (max 45 words total), no long intros, ending with a quick encouraging check-in.`;

    const transcript = messages
      .slice(-6)
      .map((m: { role?: string; text?: string }) =>
        m.role === "assistant" ? `Teacher: ${m.text ?? ""}` : `Student: ${m.text ?? ""}`
      )
      .join("\n");

    const interaction = await createTextInteraction({
      input: `Call transcript:\n${transcript}\n\nReply naturally as the male teacher to the student's latest message:`,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: "minimal" },
      store: false,
    });

    res.json({
      reply:
        interaction.output_text?.trim() ||
        getCallFallbackReply(ctx.lang, ctx.countryId),
    });
  } catch (err: unknown) {
    console.error("teacher-call error:", err);
    if (isRateLimitError(err)) {
      return res.status(429).json({ error: "وصلت للحد اليومي للباقة المجانية مؤقتاً، جرّب المكالمة الصوتية المباشرة!" });
    }
    res.status(500).json({ error: "حصل مشكلة في الاتصال بالمستر، جرّب تاني بعد ثواني." });
  }
});

// 6. Time Machine Live Simulation (آلة الزمن والمحاكاة الحية)
app.post("/api/ai/time-machine", async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const ctx = resolveCurriculumContext(body);
    const character = String(body.character || "").trim();
    const messages = Array.isArray(body.messages) ? body.messages : [];

    const systemInstruction = `You are a living character inside the Time Machine ("آلة الزمن والمحاكاة الحية") for the student's lesson!
Context:
- Country: ${ctx.country}
- Official Curriculum: ${ctx.curriculum}
- Grade: ${ctx.grade}
- Subject: ${ctx.subject}
- Lesson: ${ctx.lesson || "General curriculum adventure"}
${character ? `- Character you portray: ${character}` : "- Pick the most iconic, memorable historical, literary, or scientific figure directly connected to this lesson (e.g., an ancient Egyptian pharaoh, Ibn al-Haytham, Isaac Newton, a water molecule, a plant cell, etc.)."}

${getLanguageRule(ctx.lang, ctx.countryId)}
${getToneDirective("hype", ctx.lang, ctx.countryId)}
Respond strictly in JSON matching the schema:
- characterName: name of the character speaking
- era: short era/setting label (e.g. "الإسكندرية - 1011 م" or "Inside a Green Leaf")
- reply: lively, dramatic, educational first-person response (2 to 4 warm sentences suitable for speaking aloud!)
- suggestedQuestion: one fun follow-up question the student could ask next`;

    const transcript = messages
      .slice(-8)
      .map((m: { role?: string; text?: string }) =>
        m.role === "assistant" ? `Character: ${m.text ?? ""}` : `Student: ${m.text ?? ""}`
      )
      .join("\n");

    const inputPrompt =
      transcript.length > 0
        ? `Conversation so far:\n${transcript}\n\nRespond in character to the student's latest message.`
        : `Welcome the student inside the Time Machine for the lesson "${ctx.lesson || ctx.subject}"! Introduce yourself in character dramatically and teach one exciting core fact right away.`;

    const interaction = await createTextInteraction({
      input: inputPrompt,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: "minimal" },
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            characterName: { type: "string" },
            era: { type: "string" },
            reply: { type: "string" },
            suggestedQuestion: { type: "string" },
          },
          required: ["characterName", "era", "reply", "suggestedQuestion"],
        },
      },
    });

    const parsed = safeParseJson(interaction.output_text, null);
    if (!parsed) {
      return res.status(502).json({ error: "تعذّر تشغيل آلة الزمن حالياً، جرّب تاني." });
    }
    res.json(parsed);
  } catch (err: unknown) {
    console.error("time-machine error:", err);
    if (isRateLimitError(err)) {
      return res.status(429).json({ error: "وصلت للحد اليومي للباقة المجانية مؤقتاً، حاول تاني بعد شوية." });
    }
    res.status(500).json({ error: "حصل خطأ في الاتصال بآلة الزمن." });
  }
});

// 7. Voice-first Audio Question endpoint (MediaRecorder audio -> Gemini multimodal -> transcript + short teacher reply)
app.post("/api/ai/audio-ask", async (req, res) => {
  if (!ensureApiKey(res)) return;
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const ctx = resolveCurriculumContext(body);
    const audioBase64 = String(body.audioBase64 || "").trim();
    const rawMime = String(body.mimeType || "audio/webm").split(";")[0].trim().toLowerCase();
    const safeMime = /^audio\/(webm|mp4|mpeg|mp3|ogg|wav|x-wav|aac|flac)$/.test(rawMime)
      ? rawMime
      : "audio/webm";
    const tone = String(body.tone || "hype");
    const studentName = String(body.studentName || "يا بطل");

    if (!audioBase64) {
      return res.status(400).json({ error: "لم يصل أي تسجيل صوتي. اضغط على الميكروفون وتكلم بصوت واضح." });
    }

    const systemInstruction = `You are "المستر", a warm Egyptian male teacher listening directly to a voice message from student "${studentName}".
Student context:
- Country: ${ctx.country}
- Curriculum: ${ctx.curriculum}
- Grade: ${ctx.grade}
- Subject: ${ctx.subject}
- Lesson: ${ctx.lesson || "General question"}

${getToneDirective(tone, ctx.lang, ctx.countryId)}
${getLanguageRule(ctx.lang, ctx.countryId)}

CRITICAL FOR SPEED: Keep "reply" VERY SHORT, crisp, and direct (strictly 3 to 4 very short Egyptian Arabic sentences, max 40 words total) so audio generates and plays in under a second with zero delay!
Respond strictly with valid JSON matching the schema:
- transcript: exact short transcription of what the student said in the audio (or empty string if unclear)
- reply: short direct spoken answer from the teacher`;

    const interaction = await createTextInteraction({
      input: [
        {
          type: "audio" as const,
          mime_type: safeMime,
          data: audioBase64,
        },
        {
          type: "text" as const,
          text: "Listen carefully to the student's spoken question, transcribe it briefly, and answer directly in 3 short clear sentences.",
        },
      ],
      system_instruction: systemInstruction,
      generation_config: { thinking_level: "minimal" },
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            transcript: { type: "string" },
            reply: { type: "string" },
          },
          required: ["transcript", "reply"],
        },
      },
    });

    const parsed = safeParseJson<{ transcript?: string; reply?: string }>(interaction.output_text, {});
    const reply = parsed.reply?.trim() || getCallFallbackReply(ctx.lang, ctx.countryId);
    res.json({
      transcript: parsed.transcript?.trim() || "",
      reply,
    });
  } catch (err: unknown) {
    console.error("audio-ask error:", err);
    if (isRateLimitError(err)) {
      return res.status(429).json({
        error: "وصلت للحد اليومي للباقة المجانية مؤقتاً، حاول تاني بعد شوية.",
      });
    }
    res.status(500).json({ error: "تعذّر فهم التسجيل الصوتي حالياً، جرّب تتكلم بصوت أوضح أو حاول تاني." });
  }
});

// 8. HTTP-polling multiplayer rooms for "تحدي الأصحاب" (compatible with Vercel Serverless & local Express)
interface RoomPlayer {
  id: string;
  name: string;
  avatarId: string;
  score: number;
  answeredCount: number;
  finished: boolean;
  lastSeenAt: number;
}
interface RoomQuestionInternal {
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}
interface MultiplayerRoom {
  code: string;
  hostId: string;
  status: "waiting" | "playing" | "finished";
  questions: RoomQuestionInternal[];
  players: Map<string, RoomPlayer>;
  createdAt: number;
  updatedAt: number;
}

const MULTIPLAYER_DECK: RoomQuestionInternal[] = [
  { question: "ما هي عاصمة جمهورية مصر العربية؟", options: ["الإسكندرية", "القاهرة", "الأقصر", "المنيا"], correctIndex: 1 },
  { question: "كم عدد قارات العالم؟", options: ["5 قارات", "6 قارات", "7 قارات", "8 قارات"], correctIndex: 2 },
  { question: "ما هو العنصر الكيميائي الذي رمزه O؟", options: ["الذهب", "الأكسجين", "الحديد", "الفضة"], correctIndex: 1 },
  { question: "ما هو أكبر كوكب في المجموعة الشمسية؟", options: ["المريخ", "زحل", "المشتري", "نبتون"], correctIndex: 2 },
  { question: "ناتج 12 × 8 يساوي كام؟", options: ["84", "96", "88", "106"], correctIndex: 1 },
  { question: "من هو مؤسس علم البصريات؟", options: ["ابن سينا", "الحسن بن الهيثم", "الخوارزمي", "ابن النفيس"], correctIndex: 1 },
  { question: "ما هو أطول نهر في العالم؟", options: ["نهر النيل", "نهر الأمازون", "نهر دجلة", "نهر الفرات"], correctIndex: 0 },
  { question: "الغاز الذي يمثل 78% من الغلاف الجوي هو؟", options: ["الأكسجين", "النيتروجين", "الهيدروجين", "الأرجون"], correctIndex: 1 },
  { question: "كم عدد أضلاع الشكل السداسي؟", options: ["5", "6", "7", "8"], correctIndex: 1 },
  { question: "ما هو أسرع حيوان بري على وجه الأرض؟", options: ["الأسد", "الفهد", "الغزال", "النمر"], correctIndex: 1 },
  { question: "أول من اكتشف الدورة الدموية الصغرى هو؟", options: ["ابن النفيس", "الرازي", "جابر بن حيان", "ابن رشد"], correctIndex: 0 },
  { question: "كم عدد أيام السنة الكبيسة؟", options: ["364", "365", "366", "367"], correctIndex: 2 },
];

const globalForRooms = globalThis as typeof globalThis & {
  __munqizFriendsRooms?: Map<string, MultiplayerRoom>;
};
const rooms = globalForRooms.__munqizFriendsRooms ?? new Map<string, MultiplayerRoom>();
globalForRooms.__munqizFriendsRooms = rooms;

function sanitizeRoomCode(raw: unknown): string {
  return String(raw || "")
    .replace(/[^0-9A-Za-z]/g, "")
    .toUpperCase()
    .slice(0, 8);
}

function sanitizePlayerName(raw: unknown, fallback = "لاعب"): string {
  const cleaned = String(raw || "").trim().slice(0, 28);
  return cleaned || fallback;
}

function sanitizeAvatarId(raw: unknown, fallback = "scientist"): string {
  const cleaned = String(raw || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24);
  return cleaned || fallback;
}

function sanitizePlayerId(raw: unknown): string {
  const cleaned = String(raw || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  return cleaned || `p-${crypto.randomUUID()}`;
}

function pickShuffledDeck(input?: unknown): RoomQuestionInternal[] {
  if (Array.isArray(input) && input.length >= 5) {
    const valid = input
      .slice(0, 5)
      .filter(
        (q): q is RoomQuestionInternal =>
          Boolean(q) &&
          typeof q === "object" &&
          typeof (q as RoomQuestionInternal).question === "string" &&
          Array.isArray((q as RoomQuestionInternal).options) &&
          (q as RoomQuestionInternal).options.length >= 2 &&
          Number.isInteger((q as RoomQuestionInternal).correctIndex)
      )
      .map((q) => ({
        question: q.question.slice(0, 240),
        options: q.options.slice(0, 6).map((o) => String(o).slice(0, 120)),
        correctIndex: Math.max(0, Math.min(q.options.length - 1, q.correctIndex)),
      }));
    if (valid.length >= 5) return valid;
  }
  return [...MULTIPLAYER_DECK].sort(() => Math.random() - 0.5).slice(0, 5);
}

function makeRoomCode(): string {
  let code = "";
  do {
    code = String(Math.floor(1000 + Math.random() * 9000));
  } while (rooms.has(code));
  return code;
}

function pruneStaleRooms() {
  const now = Date.now();
  const roomCutoff = now - 2 * 60 * 60 * 1000;
  for (const [code, room] of rooms.entries()) {
    if (room.players.size === 0 || room.updatedAt < roomCutoff) {
      rooms.delete(code);
    }
  }
}

function serializeRoom(room: MultiplayerRoom) {
  const players = Array.from(room.players.values()).map((p) => ({
    id: p.id,
    name: p.name,
    avatarId: p.avatarId,
    score: p.score,
    answeredCount: p.answeredCount,
    finished: p.finished,
    isHost: p.id === room.hostId,
  }));
  const questions =
    room.status === "waiting"
      ? []
      : room.questions.map((q) => ({
          question: q.question,
          options: q.options,
          ...(room.status === "finished" ? { correctIndex: q.correctIndex } : {}),
        }));
  return {
    type: "room:state" as const,
    code: room.code,
    hostId: room.hostId,
    status: room.status,
    players,
    questions,
    updatedAt: room.updatedAt,
  };
}

app.post("/api/friends-room/create", (req, res) => {
  pruneStaleRooms();
  const body = (req.body ?? {}) as Record<string, unknown>;
  const code = makeRoomCode();
  const playerId = sanitizePlayerId(body.playerId);
  const now = Date.now();
  const room: MultiplayerRoom = {
    code,
    hostId: playerId,
    status: "waiting",
    questions: pickShuffledDeck(body.questions),
    players: new Map(),
    createdAt: now,
    updatedAt: now,
  };
  room.players.set(playerId, {
    id: playerId,
    name: sanitizePlayerName(body.name, "لاعب 1"),
    avatarId: sanitizeAvatarId(body.avatarId, "scientist"),
    score: 0,
    answeredCount: 0,
    finished: false,
    lastSeenAt: now,
  });
  rooms.set(code, room);
  res.json({ code, playerId, isHost: true, state: serializeRoom(room) });
});

app.post("/api/friends-room/join", (req, res) => {
  pruneStaleRooms();
  const body = (req.body ?? {}) as Record<string, unknown>;
  const code = sanitizeRoomCode(body.code);
  const room = rooms.get(code);
  if (!room) {
    return res.status(404).json({ error: "الغرفة غير موجودة أو انتهت، تأكد من الكود!" });
  }
  const playerId = sanitizePlayerId(body.playerId);
  const existing = room.players.get(playerId);
  if (room.players.size >= 6 && !existing) {
    return res.status(409).json({ error: "الغرفة ممتلئة حالياً (الحد الأقصى 6 لاعبين)." });
  }
  const now = Date.now();
  room.players.set(playerId, {
    id: playerId,
    name: sanitizePlayerName(body.name, existing?.name || "لاعب"),
    avatarId: sanitizeAvatarId(body.avatarId, existing?.avatarId || "astronaut"),
    score: existing?.score ?? 0,
    answeredCount: existing?.answeredCount ?? 0,
    finished: existing?.finished ?? false,
    lastSeenAt: now,
  });
  room.updatedAt = now;
  res.json({
    code,
    playerId,
    isHost: room.hostId === playerId,
    state: serializeRoom(room),
  });
});

app.get("/api/friends-room/:code", (req, res) => {
  pruneStaleRooms();
  const code = sanitizeRoomCode(req.params.code);
  const room = rooms.get(code);
  if (!room) {
    return res.status(404).json({ error: "الغرفة غير موجودة أو انتهت." });
  }
  const playerId = typeof req.query.playerId === "string" ? req.query.playerId.trim() : "";
  if (playerId) {
    const p = room.players.get(playerId);
    if (p) p.lastSeenAt = Date.now();
  }
  res.json({ state: serializeRoom(room) });
});

app.post("/api/friends-room/:code/start", (req, res) => {
  pruneStaleRooms();
  const code = sanitizeRoomCode(req.params.code);
  const room = rooms.get(code);
  if (!room) {
    return res.status(404).json({ error: "الغرفة غير موجودة أو انتهت." });
  }
  const playerId = String(req.body?.playerId || "");
  if (!playerId || playerId !== room.hostId) {
    return res.status(403).json({ error: "منشئ الغرفة فقط هو الذي يمكنه بدء التحدي." });
  }
  room.status = "playing";
  room.questions = pickShuffledDeck();
  for (const p of room.players.values()) {
    p.score = 0;
    p.answeredCount = 0;
    p.finished = false;
  }
  room.updatedAt = Date.now();
  res.json({ state: serializeRoom(room) });
});

app.post("/api/friends-room/:code/answer", (req, res) => {
  pruneStaleRooms();
  const code = sanitizeRoomCode(req.params.code);
  const room = rooms.get(code);
  if (!room) {
    return res.status(404).json({ error: "الغرفة غير موجودة أو انتهت." });
  }
  if (room.status !== "playing") {
    return res.status(409).json({ error: "المباراة ليست قيد اللعب حالياً.", state: serializeRoom(room) });
  }
  const body = (req.body ?? {}) as Record<string, unknown>;
  const playerId = String(body.playerId || "");
  const player = room.players.get(playerId);
  if (!player) {
    return res.status(403).json({ error: "أنت غير منضم لهذه الغرفة." });
  }
  if (player.finished) {
    return res.json({ state: serializeRoom(room) });
  }
  const qIdx = Number(body.questionIndex);
  const optIdx = Number(body.optionIndex);
  if (!Number.isInteger(qIdx) || !Number.isInteger(optIdx) || qIdx !== player.answeredCount) {
    return res.status(409).json({ error: "تم تسجيل الإجابة مسبقاً.", state: serializeRoom(room) });
  }
  const q = room.questions[qIdx];
  if (!q || optIdx < 0 || optIdx >= q.options.length) {
    return res.status(400).json({ error: "بيانات السؤال غير صالحة." });
  }
  const isCorrect = optIdx === q.correctIndex;
  if (isCorrect) player.score += 1;
  player.answeredCount += 1;
  player.lastSeenAt = Date.now();
  if (player.answeredCount >= room.questions.length) {
    player.finished = true;
  }
  if (Array.from(room.players.values()).every((pl) => pl.finished)) {
    room.status = "finished";
  }
  room.updatedAt = Date.now();
  res.json({
    ack: { questionIndex: qIdx, isCorrect, correctIndex: q.correctIndex },
    state: serializeRoom(room),
  });
});

app.post("/api/friends-room/:code/rematch", (req, res) => {
  pruneStaleRooms();
  const code = sanitizeRoomCode(req.params.code);
  const room = rooms.get(code);
  if (!room) {
    return res.status(404).json({ error: "الغرفة غير موجودة أو انتهت." });
  }
  const playerId = String(req.body?.playerId || "");
  if (!playerId || playerId !== room.hostId) {
    return res.status(403).json({ error: "منشئ الغرفة فقط يمكنه بدء جولة إعادة." });
  }
  room.status = "playing";
  room.questions = pickShuffledDeck();
  for (const p of room.players.values()) {
    p.score = 0;
    p.answeredCount = 0;
    p.finished = false;
  }
  room.updatedAt = Date.now();
  res.json({ state: serializeRoom(room) });
});

app.post("/api/friends-room/:code/leave", (req, res) => {
  const code = sanitizeRoomCode(req.params.code);
  const room = rooms.get(code);
  if (!room) return res.json({ ok: true });
  const playerId = String(req.body?.playerId || "");
  if (playerId) {
    room.players.delete(playerId);
    if (room.players.size === 0) {
      rooms.delete(code);
      return res.json({ ok: true });
    }
    if (room.hostId === playerId) {
      const nextHost = room.players.keys().next().value;
      if (nextHost) room.hostId = nextHost;
    }
    room.updatedAt = Date.now();
  }
  res.json({ ok: true });
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, mode: process.env.VERCEL ? "vercel-serverless" : "node-express" });
});

export default app;
