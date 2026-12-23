import { useEffect, useState, type FormEvent } from "react";
import { Hourglass, X, Send, Loader2, Volume2, Sparkles } from "lucide-react";
import { getCountryDef } from "../data/curriculum";
import { requestTimeMachineReply } from "../lib/aiClient";
import { speakHumanTeacher, stopSpeaking, unlockAudioEngine } from "../lib/audio";
import { getDialectProfile } from "../lib/locale";
import type { StudentProfile, TeacherVoiceId, VoiceTone } from "../types";

interface TimeMachineModalProps {
  open: boolean;
  student: StudentProfile;
  subject: string;
  lesson: string;
  teacherVoice: TeacherVoiceId;
  voiceTone: VoiceTone;
  onClose: () => void;
  onReward: (xp: number, coins: number) => void;
}

const QUICK_FIGURES = [
  { label: "رمسيس الثاني 🏛️", character: "الملك رمسيس الثاني", subject: "التاريخ", lesson: "مصر الفرعونية وانتصارات رمسيس الثاني" },
  { label: "أحمد زويل 🔬", character: "الدكتور أحمد زويل", subject: "العلوم والكيمياء", lesson: "كيمياء الفيمتو وتطور العلم الحديث" },
  { label: "ابن الهيثم 👁️", character: "الحسن بن الهيثم", subject: "الفيزياء", lesson: "الضوء وانعكاسه واختراع الكاميرا المظلمة" },
  { label: "إسحاق نيوتن 🍎", character: "إسحاق نيوتن", subject: "الفيزياء", lesson: "قوانين الحركة والجاذبية" },
];

export default function TimeMachineModal({
  open,
  student,
  subject,
  lesson,
  teacherVoice,
  voiceTone,
  onClose,
  onReward,
}: TimeMachineModalProps) {
  const countryDef = getCountryDef(student.country);
  const dialect = getDialectProfile(student.country);
  const [character, setCharacter] = useState("");
  const [activeSubject, setActiveSubject] = useState(subject);
  const [activeLesson, setActiveLesson] = useState(lesson);
  const [era, setEra] = useState("");
  const [suggested, setSuggested] = useState("");
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; text: string }[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const launchCharacter = (subj: string, lsn: string, presetChar?: string) => {
    unlockAudioEngine();
    setActiveSubject(subj);
    setActiveLesson(lsn);
    setCharacter(presetChar || "");
    setEra("");
    setSuggested("");
    setMessages([]);
    setError(null);
    setLoading(true);

    requestTimeMachineReply({
      countryId: student.country,
      countryName: countryDef.name,
      curriculum: countryDef.curriculumLabel,
      curriculumLang: student.curriculumLang || dialect.lang,
      grade: student.grade,
      subject: subj,
      lesson: lsn || subj || "مغامرة علمية وتاريخية شيقة",
      character: presetChar,
      messages: [],
    })
      .then((res) => {
        setCharacter(res.characterName);
        setEra(res.era);
        setSuggested(res.suggestedQuestion);
        setMessages([{ role: "assistant", text: res.reply }]);
        onReward(15, 5);
        void speakHumanTeacher(res.reply, {
          voice: teacherVoice,
          tone: voiceTone,
          countryId: student.country,
          lang: dialect.speechLang,
        });
      })
      .catch((err) => setError(err instanceof Error ? err.message : "تعذّر تشغيل آلة الزمن."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!open) {
      stopSpeaking();
      return;
    }
    const initLesson = lesson || subject || "رمسيس الثاني أو أحمد زويل أو شخصية من منهجك";
    launchCharacter(subject || "عام", initLesson);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, subject, lesson]);

  if (!open) return null;

  const sendMessage = async (raw: string) => {
    const text = raw.trim();
    if (!text || loading) return;
    unlockAudioEngine();
    setInput("");
    setError(null);
    const next = [...messages, { role: "user" as const, text }];
    setMessages(next);
    setLoading(true);
    try {
      const res = await requestTimeMachineReply({
        countryId: student.country,
        countryName: countryDef.name,
        curriculum: countryDef.curriculumLabel,
        curriculumLang: student.curriculumLang || dialect.lang,
        grade: student.grade,
        subject: activeSubject,
        lesson: activeLesson,
        character,
        messages: next,
      });
      setCharacter(res.characterName || character);
      setEra(res.era || era);
      setSuggested(res.suggestedQuestion);
      setMessages([...next, { role: "assistant", text: res.reply }]);
      void speakHumanTeacher(res.reply, {
        voice: teacherVoice,
        tone: voiceTone,
        countryId: student.country,
        lang: dialect.speechLang,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذّر التواصل داخل آلة الزمن.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-2xl bg-linear-to-b from-[#090f24] via-[#13224e] to-[#0b132b] text-white border border-emerald-400/35 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh] animate-pop-in">
        {/* Atmospheric Visual Portal Header */}
        <div className="px-5 py-4 border-b border-white/10 bg-linear-to-l from-emerald-900/40 via-transparent to-royal-800/40 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center shrink-0">
              <Hourglass className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-emerald-300 font-bold truncate flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{era || "بوابة الزمن مفتوحة الآن"}</span>
              </p>
              <h2 className="font-display text-base sm:text-lg font-extrabold truncate">
                {character || `جاري استدعاء شخصية: ${activeLesson || activeSubject}`}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onClose();
            }}
            aria-label="إغلاق آلة الزمن"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Historical / Scientific Character Picker */}
        <div className="px-4 py-2.5 border-b border-white/10 flex items-center gap-2 overflow-x-auto">
          <span className="text-[11px] text-slate-300 shrink-0 font-bold">تنقّل سريع:</span>
          {QUICK_FIGURES.map((fig) => (
            <button
              key={fig.character}
              type="button"
              disabled={loading}
              onClick={() => launchCharacter(fig.subject, fig.lesson, fig.character)}
              className="px-3 py-1 rounded-full bg-white/10 hover:bg-emerald-500/30 border border-white/15 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-50"
            >
              {fig.label}
            </button>
          ))}
        </div>

        {/* Live Scene Chat */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-start" : "justify-end"}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "bg-emerald-600 text-white"
                    : "bg-white/10 border border-emerald-400/20 text-slate-100"
                }`}
              >
                <p>{m.text}</p>
                {m.role === "assistant" && (
                  <button
                    type="button"
                    onClick={() =>
                      void speakHumanTeacher(m.text, {
                        voice: teacherVoice,
                        tone: voiceTone,
                        countryId: student.country,
                        lang: dialect.speechLang,
                      })
                    }
                    className="mt-1.5 text-[11px] text-emerald-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>اسمع الشخصية بصوتها</span>
                  </button>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-center justify-center gap-2.5 py-6 text-sm font-bold text-emerald-300">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>جاري فتح بوابة الزمن واستحضار الشخصية...</span>
            </div>
          )}
          {error && <p className="text-xs text-amber-300 text-center">{error}</p>}
        </div>

        {/* Ask Input */}
        <div className="p-4 border-t border-white/10 space-y-2.5 bg-black/25">
          {suggested && !loading && (
            <button
              type="button"
              onClick={() => void sendMessage(suggested)}
              className="text-xs text-emerald-200 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 rounded-xl px-3.5 py-2 text-right w-full cursor-pointer transition-colors"
            >
              اقتراح سؤال: {suggested}
            </button>
          )}
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اسأل الشخصية التاريخية أو العلمية..."
              className="flex-1 h-11 px-4 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-slate-300 text-sm focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="h-11 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-extrabold text-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>اسأل</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
