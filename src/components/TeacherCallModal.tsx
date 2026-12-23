import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  Check,
  Copy,
  Loader2,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  RefreshCw,
} from "lucide-react";
import { getCountryDef } from "../data/curriculum";
import { blobToBase64, requestAudioAsk } from "../lib/aiClient";
import {
  buildOpenInChromeUrl,
  describeMicrophoneError,
  isInAppOrRestrictedBrowser,
  pickAudioMimeType,
  playPhoneRingtone,
  speakHumanTeacher,
  stopSpeaking,
  unlockAudioEngine,
} from "../lib/audio";
import { getDialectProfile } from "../lib/locale";
import type { StudentProfile, TeacherVoiceId, VoiceTone } from "../types";

interface TeacherCallModalProps {
  open: boolean;
  student: StudentProfile;
  teacherVoice: TeacherVoiceId;
  voiceTone: VoiceTone;
  subjectContext?: string;
  onClose: () => void;
}

type CallStatus = "ringing" | "connecting" | "listening" | "speaking" | "thinking" | "ending" | "error";

interface CallNote {
  id: string;
  role: "teacher" | "student";
  text: string;
}

const GREETING_TEXT =
  "أهلاً يا بطل! منور مكالمة المستر، قولي واقف معاك إيه في المذاكرة وأنا معاك خطوة بخطوة";
const FAREWELL_TEXT =
  "مع السلامة يا بطل، شد حيلك وأنا واثق إنك هتقفل المادة، سلام!";

const SILENCE_MS = 2000;
const VOICE_THRESHOLD = 0.028;

function splitIntoBullets(text: string): string[] {
  const cleaned = text.replace(/\r\n/g, "\n").trim();
  if (!cleaned) return [];
  const rawLines = cleaned
    .split(/\n+/)
    .map((line) => line.replace(/^[-*•·\d.)]+\s*/, "").trim())
    .filter(Boolean);

  const bullets: string[] = [];
  for (const line of rawLines) {
    if (line.length <= 130) {
      bullets.push(line);
    } else {
      const parts = line
        .split(/(?<=[.؟!؛])\s+/)
        .map((p) => p.trim())
        .filter(Boolean);
      if (parts.length > 1) {
        bullets.push(...parts);
      } else {
        bullets.push(line);
      }
    }
  }
  return bullets;
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function buildNotesPlainText(
  notes: CallNote[],
  studentName: string,
  subjectContext?: string
): string {
  const lines: string[] = [
    "📝 ملخص شرح المستر — المُنقذ الدراسي الذكي",
    `الطالب: ${studentName}${subjectContext ? ` · المادة: ${subjectContext}` : ""}`,
    `التاريخ: ${new Date().toLocaleDateString("ar-EG")}`,
    "────────────────────",
  ];
  for (const note of notes) {
    if (note.role === "student") {
      lines.push("", `سؤالك: ${note.text}`);
    } else {
      const bullets = splitIntoBullets(note.text);
      for (const b of bullets) {
        lines.push(`• ${b}`);
      }
    }
  }
  return lines.join("\n");
}

export default function TeacherCallModal({
  open,
  student,
  teacherVoice,
  voiceTone,
  subjectContext,
  onClose,
}: TeacherCallModalProps) {
  const countryDef = getCountryDef(student.country);
  const dialect = getDialectProfile(student.country);

  const [status, setStatus] = useState<CallStatus>("ringing");
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [micDenied, setMicDenied] = useState(false);
  const [callNotes, setCallNotes] = useState<CallNote[]>([
    { id: "greet-0", role: "teacher", text: GREETING_TEXT },
  ]);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [savedImgNotice, setSavedImgNotice] = useState(false);
  const [savingImage, setSavingImage] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [silenceProgress, setSilenceProgress] = useState(0);
  const [retryKey, setRetryKey] = useState(0);

  const inputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

  // Automatic hands-free MediaRecorder for continuous turn-taking over HTTP
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recChunksRef = useRef<Blob[]>([]);

  // Turn-taking, VAD, and persistent explanation log refs
  const statusRef = useRef<CallStatus>("ringing");
  const mutedRef = useRef(false);
  const closingRef = useRef(false);
  const studentSpokeRef = useRef(false);
  const lastVoiceAtRef = useRef(0);
  const speechFramesRef = useRef(0);
  const notesScrollRef = useRef<HTMLDivElement | null>(null);
  const hangupTimerRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    const el = notesScrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [callNotes]);

  const appendStudentNote = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setCallNotes((prev) => [
      ...prev,
      { id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, role: "student", text: trimmed },
    ]);
  }, []);

  const appendTeacherFullNote = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setCallNotes((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === "teacher" && last.text.trim() === trimmed) return prev;
      return [
        ...prev,
        { id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, role: "teacher", text: trimmed },
      ];
    });
  }, []);

  const stopAllPlayback = useCallback(() => {
    stopSpeaking();
  }, []);

  const stopFallbackRecorder = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.onstop = null;
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    recorderRef.current = null;
    recChunksRef.current = [];
  }, []);

  const stopMicCapture = useCallback(() => {
    stopFallbackRecorder();
    if (processorRef.current) {
      try {
        processorRef.current.onaudioprocess = null;
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }
    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect();
      } catch {
        // ignore
      }
      sourceRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (inputCtxRef.current) {
      void inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }
    setMicLevel(0);
    setSilenceProgress(0);
    studentSpokeRef.current = false;
    speechFramesRef.current = 0;
  }, [stopFallbackRecorder]);

  const teardownEverything = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (hangupTimerRef.current !== null) {
      window.clearTimeout(hangupTimerRef.current);
      hangupTimerRef.current = null;
    }
    stopMicCapture();
    stopAllPlayback();
  }, [stopAllPlayback, stopMicCapture]);

  // Automatic hands-free MediaRecorder turn over HTTP (/api/ai/audio-ask + /api/ai/tts)
  const armAutoTurn = useCallback(() => {
    if (closingRef.current) return;
    const stream = streamRef.current;
    if (!stream || typeof MediaRecorder === "undefined") {
      setStatus("listening");
      return;
    }
    stopFallbackRecorder();
    studentSpokeRef.current = false;
    speechFramesRef.current = 0;
    setSilenceProgress(0);

    const mimeType = pickAudioMimeType();
    try {
      const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recChunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recChunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        if (closingRef.current) return;
        const blob = new Blob(recChunksRef.current, { type: mimeType || "audio/webm" });
        recChunksRef.current = [];
        if (blob.size < 600) {
          setStatus("listening");
          armAutoTurn();
          return;
        }
        setStatus("thinking");
        setSilenceProgress(0);
        try {
          const encoded = await blobToBase64(blob);
          const res = await requestAudioAsk({
            countryId: student.country,
            countryName: countryDef.name,
            curriculum: countryDef.curriculumLabel,
            curriculumLang: student.curriculumLang || dialect.lang,
            grade: student.grade,
            subject: subjectContext || "عام",
            lesson: subjectContext,
            tone: voiceTone,
            studentName: student.name,
            audioBase64: encoded.data,
            mimeType: encoded.mimeType,
          });
          if (closingRef.current) return;
          if (res.transcript) appendStudentNote(res.transcript);
          appendTeacherFullNote(res.reply);
          setStatus("speaking");
          await speakHumanTeacher(res.reply, {
            voice: teacherVoice,
            tone: "hype",
            countryId: student.country,
            lang: dialect.speechLang,
            onStart: () => {
              if (!closingRef.current) setStatus("speaking");
            },
            onEnd: () => {
              if (!closingRef.current) {
                setStatus("listening");
                armAutoTurn();
              }
            },
          });
        } catch (err) {
          if (!closingRef.current) {
            setErrorMsg(err instanceof Error ? err.message : "تعذّر سماع سؤالك، اتكلم تاني يا بطل.");
            setStatus("listening");
            armAutoTurn();
          }
        }
      };
      rec.start();
      recorderRef.current = rec;
      setStatus("listening");
    } catch {
      setStatus("listening");
    }
  }, [
    appendStudentNote,
    appendTeacherFullNote,
    countryDef.curriculumLabel,
    countryDef.name,
    dialect.lang,
    dialect.speechLang,
    stopFallbackRecorder,
    student.country,
    student.curriculumLang,
    student.grade,
    student.name,
    subjectContext,
    teacherVoice,
    voiceTone,
  ]);

  useEffect(() => {
    if (!open) return;

    unlockAudioEngine();
    stopSpeaking();
    closingRef.current = false;
    studentSpokeRef.current = false;
    speechFramesRef.current = 0;

    setStatus("ringing");
    setSeconds(0);
    setMuted(false);
    mutedRef.current = false;
    setErrorMsg(null);
    setMicDenied(false);
    setCopiedNotice(false);
    setSavedImgNotice(false);
    setSilenceProgress(0);
    setCallNotes([{ id: "greet-0", role: "teacher", text: GREETING_TEXT }]);

    let cancelled = false;

    const startTimerOnce = () => {
      if (timerRef.current === null) {
        timerRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
      }
    };

    const startHttpCall = async () => {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

      // 1. Play classic 1-second phone ringtone FIRST while simultaneously requesting mic permission
      const ringDonePromise = playPhoneRingtone();

      const micSetupPromise = (async () => {
        try {
          if (!navigator.mediaDevices?.getUserMedia || !AudioCtx) {
            throw new Error("no_mic");
          }
          let stream: MediaStream;
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
              },
            });
          } catch {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          }
          if (cancelled || closingRef.current) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          streamRef.current = stream;

          const inCtx = new AudioCtx();
          inputCtxRef.current = inCtx;
          if (inCtx.state === "suspended") void inCtx.resume();

          const source = inCtx.createMediaStreamSource(stream);
          sourceRef.current = source;

          const processor = inCtx.createScriptProcessor(2048, 1, 1);
          processorRef.current = processor;

          const silentGain = inCtx.createGain();
          silentGain.gain.value = 0;

          processor.onaudioprocess = (e) => {
            if (cancelled || closingRef.current || mutedRef.current) {
              setMicLevel(0);
              setSilenceProgress(0);
              return;
            }

            if (statusRef.current !== "listening") {
              setMicLevel(0);
              setSilenceProgress(0);
              return;
            }

            const raw = e.inputBuffer.getChannelData(0);
            let sumSq = 0;
            for (let i = 0; i < raw.length; i += 4) {
              sumSq += raw[i] * raw[i];
            }
            const rms = Math.sqrt(sumSq / Math.max(1, raw.length / 4));
            setMicLevel(Math.min(1, rms * 10));

            const now = performance.now();

            // Voice Activity Detection + automatic 2-second silence submit (zero Send buttons!)
            if (rms >= VOICE_THRESHOLD) {
              speechFramesRef.current += 1;
              if (speechFramesRef.current >= 2) {
                studentSpokeRef.current = true;
              }
              lastVoiceAtRef.current = now;
              setSilenceProgress(0);
            } else if (studentSpokeRef.current) {
              const silentFor = now - lastVoiceAtRef.current;
              const pct = Math.min(100, Math.round((silentFor / SILENCE_MS) * 100));
              setSilenceProgress(pct);

              if (silentFor >= SILENCE_MS) {
                studentSpokeRef.current = false;
                speechFramesRef.current = 0;
                setSilenceProgress(0);
                setStatus("thinking");
                if (recorderRef.current && recorderRef.current.state === "recording") {
                  recorderRef.current.stop();
                }
              }
            }
          };

          source.connect(processor);
          processor.connect(silentGain);
          silentGain.connect(inCtx.destination);
        } catch (err) {
          if (!cancelled && !closingRef.current) {
            setMicDenied(true);
            setErrorMsg(describeMicrophoneError(err));
          }
        }
      })();

      // 2. Wait for ringtone + greet immediately over HTTP TTS, then auto-open mic turn
      await ringDonePromise;
      if (cancelled || closingRef.current) return;
      startTimerOnce();
      setStatus("speaking");
      await speakHumanTeacher(GREETING_TEXT, {
        voice: teacherVoice,
        tone: "hype",
        countryId: student.country,
        lang: dialect.speechLang,
        onStart: () => {
          if (!closingRef.current) setStatus("speaking");
        },
        onEnd: async () => {
          await micSetupPromise;
          if (!cancelled && !closingRef.current) {
            armAutoTurn();
          }
        },
      });
    };

    void startHttpCall();

    return () => {
      cancelled = true;
      closingRef.current = true;
      teardownEverything();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, student.name, student.grade, student.country, subjectContext, teacherVoice, retryKey]);

  const handleCopyExplanation = async () => {
    const content = buildNotesPlainText(callNotes, student.name, subjectContext);
    try {
      await navigator.clipboard.writeText(content);
      setCopiedNotice(true);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = content;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
        setCopiedNotice(true);
      } catch {
        // ignore
      }
      document.body.removeChild(textarea);
    }
    window.setTimeout(() => setCopiedNotice(false), 2200);
  };

  const handleSaveNotesImage = async () => {
    if (savingImage) return;
    setSavingImage(true);
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      const width = 1080;
      const padX = 56;
      const cardPad = 34;
      const innerMaxW = width - padX * 2 - cardPad * 2 - 36;

      const measureCanvas = document.createElement("canvas");
      const mCtx = measureCanvas.getContext("2d");
      if (!mCtx) return;

      const blocks: Array<{
        role: "teacher" | "student";
        items: string[][];
        height: number;
      }> = [];

      mCtx.font = 'bold 30px "Cairo", "Tajawal", sans-serif';
      for (const note of callNotes) {
        if (note.role === "student") {
          mCtx.font = '600 26px "Cairo", "Tajawal", sans-serif';
          const lines = wrapCanvasLines(mCtx, `سؤالك: «${note.text}»`, innerMaxW);
          const height = lines.length * 40 + 36;
          blocks.push({ role: "student", items: [lines], height });
        } else {
          mCtx.font = '600 28px "Cairo", "Tajawal", sans-serif';
          const bullets = splitIntoBullets(note.text);
          const wrapped = bullets.map((b) => wrapCanvasLines(mCtx, b, innerMaxW));
          const totalLines = wrapped.reduce((acc, arr) => acc + arr.length, 0);
          const gapBetweenBullets = Math.max(0, wrapped.length - 1) * 14;
          const height = totalLines * 44 + gapBetweenBullets + cardPad * 2;
          blocks.push({ role: "teacher", items: wrapped, height });
        }
      }

      const headerH = 210;
      const footerH = 100;
      const blocksH = blocks.reduce((acc, b) => acc + b.height + 22, 0);
      const height = Math.max(760, headerH + blocksH + footerH + 40);

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, "#0f275a");
      bgGrad.addColorStop(0.55, "#153d6e");
      bgGrad.addColorStop(1, "#0b5253");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle inner sheet
      drawRoundedRect(ctx, 28, 28, width - 56, height - 56, 36);
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Header
      ctx.direction = "rtl";
      ctx.textAlign = "right";
      ctx.fillStyle = "#fcd34d";
      ctx.font = 'bold 26px "Cairo", "Tajawal", sans-serif';
      ctx.fillText("المُنقذ الدراسي الذكي · مكالمة المستر لايف", width - padX, 92);

      ctx.fillStyle = "#ffffff";
      ctx.font = '900 46px "Cairo", "Tajawal", sans-serif';
      ctx.fillText("📝 ملخص شرح المستر", width - padX, 152);

      ctx.fillStyle = "rgba(226,232,240,0.88)";
      ctx.font = '600 24px "Cairo", "Tajawal", sans-serif';
      const meta = `الطالب: ${student.name}${subjectContext ? ` · ${subjectContext}` : ""} · ${new Date().toLocaleDateString("ar-EG")}`;
      ctx.fillText(meta, width - padX, 194);

      // Divider
      ctx.strokeStyle = "rgba(252,211,77,0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padX, headerH + 14);
      ctx.lineTo(width - padX, headerH + 14);
      ctx.stroke();

      let cursorY = headerH + 40;
      for (const block of blocks) {
        const cardX = padX;
        const cardW = width - padX * 2;
        if (block.role === "student") {
          drawRoundedRect(ctx, cardX, cursorY, cardW, block.height, 20);
          ctx.fillStyle = "rgba(56,189,248,0.18)";
          ctx.fill();
          ctx.strokeStyle = "rgba(125,211,252,0.4)";
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = "#e0f2fe";
          ctx.font = '600 26px "Cairo", "Tajawal", sans-serif';
          let ly = cursorY + 42;
          for (const line of block.items[0]) {
            ctx.fillText(line, width - padX - 24, ly);
            ly += 40;
          }
        } else {
          drawRoundedRect(ctx, cardX, cursorY, cardW, block.height, 26);
          ctx.fillStyle = "rgba(255,255,255,0.96)";
          ctx.fill();

          // Gold right accent bar
          drawRoundedRect(ctx, width - padX - 10, cursorY + 18, 6, block.height - 36, 4);
          ctx.fillStyle = "#f59e0b";
          ctx.fill();

          ctx.fillStyle = "#0f172a";
          ctx.font = '600 28px "Cairo", "Tajawal", sans-serif';
          let ly = cursorY + cardPad + 28;
          block.items.forEach((bulletLines, bi) => {
            bulletLines.forEach((line, li) => {
              if (li === 0) {
                ctx.fillStyle = "#0d9488";
                ctx.beginPath();
                ctx.arc(width - padX - cardPad - 10, ly - 10, 6, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.fillStyle = "#0f172a";
              ctx.fillText(line, width - padX - cardPad - 28, ly);
              ly += 44;
            });
            if (bi < block.items.length - 1) ly += 14;
          });
        }
        cursorY += block.height + 22;
      }

      // Footer
      ctx.fillStyle = "rgba(252,211,77,0.95)";
      ctx.textAlign = "center";
      ctx.font = 'bold 24px "Cairo", "Tajawal", sans-serif';
      ctx.fillText("احفظ الصورة للمراجعة السريعة قبل الامتحان · المُنقذ الدراسي الذكي 🏆", width / 2, height - 52);

      const triggerDownload = (href: string) => {
        const a = document.createElement("a");
        a.href = href;
        a.download = `ملخص-شرح-المستر-${student.name || "طالب"}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      };

      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          triggerDownload(url);
          window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        } else {
          triggerDownload(canvas.toDataURL("image/png"));
        }
        setSavedImgNotice(true);
        window.setTimeout(() => setSavedImgNotice(false), 2600);
      }, "image/png");
    } finally {
      setSavingImage(false);
    }
  };

  if (!open) return null;

  const formattedTime = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(
    seconds % 60
  ).padStart(2, "0")}`;

  const handleHangup = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    setStatus("ending");
    appendTeacherFullNote(FAREWELL_TEXT);
    stopMicCapture();
    stopAllPlayback();

    let closedOnce = false;
    const finishAndExit = () => {
      if (closedOnce) return;
      closedOnce = true;
      teardownEverything();
      onClose();
    };

    // Safety timer so modal always closes even if TTS network stalls
    hangupTimerRef.current = window.setTimeout(finishAndExit, 8500);

    // Speak the full warm farewell first, then immediately close and return home!
    void speakHumanTeacher(FAREWELL_TEXT, {
      voice: teacherVoice,
      tone: "hype",
      countryId: student.country,
      lang: dialect.speechLang,
      onEnd: () => {
        window.setTimeout(finishAndExit, 250);
      },
    });
  };

  const toggleMute = () => {
    unlockAudioEngine();
    setMuted((m) => !m);
  };

  const waveActive =
    status === "ringing" ||
    status === "connecting" ||
    status === "speaking" ||
    status === "thinking" ||
    (status === "listening" && micLevel > 0.08);

  const statusText =
    status === "ringing"
      ? "بيرن على المستر… 📞"
      : status === "connecting"
        ? "المستر بيرد عليك حالاً…"
        : status === "listening"
          ? muted
            ? "المايك مكتوم حالياً"
            : silenceProgress > 15
              ? "جاري إرسال كلامك للمستر تلقائياً..."
              : "الميكروفون مفتوح — اتكلم يا بطل..."
          : status === "thinking"
            ? "المستر بيجهّز ردّه..."
            : status === "speaking"
              ? "المستر بيتكلم معاك... 🔊"
              : status === "ending"
                ? "مع السلامة يا بطل!"
                : "المكالمة انقطعت — أعد الاتصال";

  return (
    <div className="fixed inset-0 z-50 bg-linear-to-b from-royal-900 via-royal-800 to-teal-900 text-white flex flex-col overflow-hidden">
      {/* Top Bar */}
      <div className="px-4 sm:px-6 py-3 flex items-center justify-between border-b border-white/10 shrink-0">
        <div>
          <p className="text-[11px] sm:text-xs text-amber-300 font-bold">
            {status === "ringing"
              ? "رنين…"
              : status === "ending"
                ? "جاري الوداع وإغلاق المكالمة…"
                : "مكالمة صوتية تلقائية بالكامل (بدون أزرار إرسال)"}
          </p>
          <h2 className="font-display text-base sm:text-lg font-extrabold">مكالمة المستر لايف 📞</h2>
        </div>
        <div className="px-3.5 py-1 rounded-full bg-white/10 text-sm font-mono tabular-nums">
          {status === "ringing" || status === "connecting" ? "…" : formattedTime}
        </div>
      </div>

      {/* Center Stage: Avatar + Waveform + Persistent Explanation Board */}
      <div className="flex-1 min-h-0 flex flex-col items-center px-4 py-3 sm:py-5 gap-3 sm:gap-4 overflow-y-auto">
        <div className="flex flex-col items-center gap-2 shrink-0">
          <div className="relative flex items-center justify-center">
            {(status === "ringing" || status === "speaking" || (status === "listening" && !muted)) && (
              <span
                className={`absolute inset-0 -m-3 rounded-full border-2 animate-ping ${
                  status === "listening"
                    ? "border-rose-400/70"
                    : status === "ringing"
                      ? "border-amber-300/75"
                      : "border-emerald-400/60"
                }`}
              />
            )}
            <div
              className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full flex items-center justify-center shadow-2xl border-4 border-white/30 font-display text-4xl sm:text-5xl font-extrabold transition-transform ${
                status === "ringing"
                  ? "bg-linear-to-br from-amber-400 to-orange-500 text-slate-950 scale-105"
                  : status === "listening" && !muted
                    ? "bg-linear-to-br from-rose-500 to-orange-500 scale-105"
                    : status === "speaking"
                      ? "bg-linear-to-br from-emerald-400 to-teal-600 scale-105"
                      : "bg-linear-to-br from-emerald-500 to-teal-700"
              }`}
            >
              {status === "ringing" || status === "connecting" ? (
                <PhoneCall className="w-10 h-10 animate-pulse" />
              ) : status === "listening" && !muted ? (
                <Mic className="w-10 h-10 text-white animate-pulse" />
              ) : (
                "م"
              )}
            </div>
          </div>

          {/* Live Audio Waveform */}
          <div className="flex items-center gap-1.5 h-7" aria-label="موجات الصوت المباشرة">
            {[0.35, 0.7, 1, 0.6, 0.9, 0.5, 0.85, 0.45, 0.75].map((h, i) => (
              <span
                key={i}
                className={`w-1.5 rounded-full transition-all ${
                  status === "listening"
                    ? "bg-rose-400 wave-bar"
                    : status === "speaking"
                      ? "bg-amber-300 wave-bar"
                      : status === "ringing" || status === "connecting" || status === "thinking"
                        ? "bg-emerald-300 wave-bar"
                        : "bg-white/30"
                }`}
                style={{
                  height: `${Math.round(
                    waveActive
                      ? Math.max(6, h * 26 * (status === "listening" ? Math.max(0.35, micLevel) : 1))
                      : 6
                  )}px`,
                  animationDelay: `${i * 0.07}s`,
                }}
              />
            ))}
          </div>

          {/* Live Status Line */}
          <div className="text-xs sm:text-sm font-display font-extrabold text-emerald-200 flex items-center justify-center gap-2">
            {(status === "connecting" || status === "thinking") && (
              <Loader2 className="w-4 h-4 animate-spin" />
            )}
            <span>{statusText}</span>
          </div>

          {/* Automatic 2-second Silence Detection Bar */}
          {status === "listening" && silenceProgress > 5 && (
            <div className="max-w-xs w-64 space-y-1 text-center">
              <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full bg-amber-300 transition-all duration-100"
                  style={{ width: `${silenceProgress}%` }}
                />
              </div>
              <p className="text-[11px] font-bold text-amber-200">هيبعت سؤالك تلقائي أول ما تسكت…</p>
            </div>
          )}
        </div>

        {/* Persistent Teacher Explanation Board (Screenshot-ready!) */}
        <section
          aria-label="ملخص شرح المستر"
          className="w-full max-w-2xl flex-1 min-h-[210px] max-h-[52vh] flex flex-col rounded-3xl bg-white/95 text-slate-900 shadow-2xl border-2 border-amber-300/70 overflow-hidden"
        >
          {/* Card Header with Export / Copy Actions */}
          <div className="px-4 py-3 bg-linear-to-l from-royal-900 via-royal-800 to-teal-800 text-white flex flex-wrap items-center justify-between gap-2 shrink-0">
            <h3 className="font-display text-sm sm:text-base font-extrabold flex items-center gap-1.5">
              <span>📝 ملخص شرح المستر</span>
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSaveNotesImage}
                disabled={savingImage}
                className="h-8 px-2.5 sm:px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] sm:text-xs font-display font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-60"
              >
                <Camera className="w-3.5 h-3.5 shrink-0" />
                <span>{savedImgNotice ? "تم الحفظ ✓" : "📸 حفظ كصورة / سكرين"}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyExplanation}
                className="h-8 px-2.5 sm:px-3 rounded-lg bg-white/15 hover:bg-white/25 text-white border border-white/20 text-[11px] sm:text-xs font-display font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                {copiedNotice ? (
                  <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                ) : (
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{copiedNotice ? "تم النسخ ✓" : "📋 نسخ الشرح"}</span>
              </button>
            </div>
          </div>

          {/* Scrollable Persistent Conversation & Bullet Points */}
          <div
            ref={notesScrollRef}
            className="flex-1 overflow-y-auto px-4 sm:px-5 py-3.5 space-y-3 text-right"
          >
            {callNotes.map((note) => {
              if (note.role === "student") {
                return (
                  <div
                    key={note.id}
                    className="rounded-xl bg-sky-50 border border-sky-200 px-3.5 py-2 text-xs sm:text-sm font-bold text-sky-900"
                  >
                    <span className="text-sky-600 ml-1.5">أنت سألت:</span>
                    <span>«{note.text}»</span>
                  </div>
                );
              }
              const bullets = splitIntoBullets(note.text);
              return (
                <div
                  key={note.id}
                  className="rounded-2xl bg-slate-50 border-r-4 border-amber-400 px-4 py-3 shadow-xs"
                >
                  <ul className="space-y-1.5 text-sm sm:text-base font-display font-bold leading-relaxed text-slate-900">
                    {bullets.map((bullet, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-teal-600 mt-1 shrink-0 text-base leading-none">•</span>
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
          <div className="px-4 py-1.5 bg-amber-50 border-t border-amber-200/80 text-[11px] font-bold text-amber-800 text-center shrink-0">
            الشرح محفوظ وثابت طوال المكالمة عشان تقدر تاخد سكرين شوت أو تنسخه للمراجعة
          </div>
        </section>

        {(errorMsg || micDenied) && (
          <div className="w-full max-w-2xl text-xs text-white/95 bg-white/10 backdrop-blur-xs border border-white/20 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 text-right shrink-0">
            <p className="leading-relaxed flex-1 min-w-[180px] text-amber-100">
              {errorMsg || "اضغط «تفعيل الميكروفون» واسمح بالوصول للتحدث مع المستر بصوتك."}
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setMicDenied(false);
                  setErrorMsg(null);
                  setRetryKey((k) => k + 1);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-display font-bold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>تفعيل المايك</span>
              </button>
              {isInAppOrRestrictedBrowser() && (
                <a
                  href={buildOpenInChromeUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold"
                >
                  <span>افتح في متصفح Chrome لتشغيل الصوت</span>
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Pure Phone Call Controls — Mute & Red Hangup ONLY (ZERO Send buttons!) */}
      <div className="px-5 py-4 pb-6 border-t border-white/10 bg-black/25 flex flex-col items-center gap-2 shrink-0">
        <p className="text-[11px] sm:text-xs text-blue-100/80 font-bold text-center">
          اتكلم بحريتك.. المستر بيسمعك ويرد تلقائي أول ما تسكت ثانيتين
        </p>
        <div className="flex items-center justify-center gap-5">
          <button
            type="button"
            onClick={toggleMute}
            disabled={status === "ending"}
            className={`h-14 w-14 sm:h-16 sm:w-16 rounded-full flex items-center justify-center shadow-lg transition-transform active:scale-95 cursor-pointer disabled:opacity-40 ${
              muted
                ? "bg-amber-400 text-slate-950"
                : "bg-white/15 hover:bg-white/25 text-white border border-white/20"
            }`}
            aria-label={muted ? "تشغيل الميكروفون" : "كتم الميكروفون"}
            title={muted ? "تشغيل الميكروفون" : "كتم الميكروفون"}
          >
            {muted ? <MicOff className="w-6 h-6 sm:w-7 sm:h-7" /> : <Mic className="w-6 h-6 sm:w-7 sm:h-7" />}
          </button>

          <button
            type="button"
            onClick={handleHangup}
            disabled={status === "ending"}
            className="h-14 sm:h-16 px-8 rounded-full bg-red-600 hover:bg-red-700 text-white font-display font-extrabold text-sm sm:text-base inline-flex items-center gap-2.5 shadow-xl transition-transform active:scale-95 cursor-pointer disabled:opacity-60"
          >
            <PhoneOff className="w-5 h-5 sm:w-6 sm:h-6" />
            <span>{status === "ending" ? "جاري الوداع..." : "إنهاء المكالمة"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
