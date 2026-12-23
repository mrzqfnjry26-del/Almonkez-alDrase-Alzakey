import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Globe,
  Link2,
  Loader2,
  Play,
  RotateCcw,
  Trophy,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";
import { getCountryDef, getStudentAvatar, QUICK_CHALLENGE_BANK } from "../data/curriculum";
import { playGameSfx, playTeacherCheer, playTone } from "../lib/audio";
import { getDialectProfile } from "../lib/locale";
import type { StudentProfile, TeacherVoiceId } from "../types";

interface FriendsViewProps {
  student: StudentProfile;
  teacherVoice?: TeacherVoiceId;
  initialRoomCode?: string;
  onReward: (xp: number, coins: number) => void;
  onCelebrate: () => void;
}

type Mode = "hub" | "room_lobby" | "room_join" | "room_play" | "online" | "local_setup" | "local_play" | "local_done";

interface RoomPlayerState {
  id: string;
  name: string;
  avatarId: string;
  score: number;
  answeredCount: number;
  finished: boolean;
  isHost: boolean;
}

interface RoomQuestion {
  question: string;
  options: string[];
  correctIndex?: number;
}

interface RoomStateMsg {
  type: "room:state";
  code: string;
  hostId: string;
  status: "waiting" | "playing" | "finished";
  players: RoomPlayerState[];
  questions: RoomQuestion[];
}

const OPPONENTS = [
  { name: "يوسف محمود", region: "القاهرة" },
  { name: "فيصل العتيبي", region: "الرياض" },
  { name: "سارة المنصوري", region: "دبي" },
  { name: "عمر الزعبي", region: "عمّان" },
  { name: "نور الكندري", region: "حولي" },
];

export default function FriendsView({
  student,
  teacherVoice = "Charon",
  initialRoomCode,
  onReward,
  onCelebrate,
}: FriendsViewProps) {
  const countryDef = getCountryDef(student.country);
  const dialect = getDialectProfile(student.country);
  const [mode, setMode] = useState<Mode>(() => (initialRoomCode ? "room_join" : "hub"));

  // HTTP-polling Multiplayer Room State (Vercel Serverless compatible)
  const pollTimerRef = useRef<number | null>(null);
  const activeRoomCodeRef = useRef("");
  const myPlayerIdRef = useRef("");
  const rewardClaimedRef = useRef(false);
  const [wsStatus, setWsStatus] = useState<"idle" | "connecting" | "connected" | "error">("idle");
  const [wsError, setWsError] = useState<string | null>(null);
  const [roomCode, setRoomCode] = useState(initialRoomCode || "");
  const [joinInput, setJoinInput] = useState(initialRoomCode || "");
  const [myPlayerId, setMyPlayerId] = useState("");
  const [isHost, setIsHost] = useState(false);
  const [roomStatus, setRoomStatus] = useState<"waiting" | "playing" | "finished">("waiting");
  const [roomPlayers, setRoomPlayers] = useState<RoomPlayerState[]>([]);
  const [roomQuestions, setRoomQuestions] = useState<RoomQuestion[]>([]);
  const [lastAck, setLastAck] = useState<{ qIdx: number; isCorrect: boolean; correctIndex: number } | null>(null);
  const [awaitingAck, setAwaitingAck] = useState(false);
  const [copiedKey, setCopiedKey] = useState<"code" | "link" | null>(null);

  // Quick practice auto-match state
  const [opponent, setOpponent] = useState(OPPONENTS[0]);
  const [onlineIdx, setOnlineIdx] = useState(0);
  const [myScore, setMyScore] = useState(0);
  const [oppScore, setOppScore] = useState(0);
  const [onlineDone, setOnlineDone] = useState(false);

  // Local pass-and-play state
  const [p1Name, setP1Name] = useState(student.name);
  const [p2Name, setP2Name] = useState("صاحبي");
  const [turn, setTurn] = useState<1 | 2>(1);
  const [localQIdx, setLocalQIdx] = useState(0);
  const [p1Score, setP1Score] = useState(0);
  const [p2Score, setP2Score] = useState(0);
  const [passPrompt, setPassPrompt] = useState(false);

  const deck = useMemo(
    () => [...QUICK_CHALLENGE_BANK].sort(() => Math.random() - 0.5),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode]
  );

  const stopPolling = () => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const notifyLeaveRoom = (code: string, playerId: string) => {
    if (!code || !playerId) return;
    try {
      void fetch(`/api/friends-room/${encodeURIComponent(code)}/leave`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId }),
        keepalive: true,
      });
    } catch {
      // ignore
    }
  };

  const closeRoomConnection = (sendLeave = false) => {
    stopPolling();
    if (sendLeave && activeRoomCodeRef.current && myPlayerIdRef.current) {
      notifyLeaveRoom(activeRoomCodeRef.current, myPlayerIdRef.current);
    }
    activeRoomCodeRef.current = "";
    setWsStatus("idle");
  };

  useEffect(() => {
    return () => {
      closeRoomConnection(true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyRoomState = (msg: RoomStateMsg, explicitPlayerId?: string) => {
    const pid = explicitPlayerId || myPlayerIdRef.current;
    activeRoomCodeRef.current = msg.code;
    setRoomCode(msg.code);
    setRoomStatus(msg.status);
    setRoomPlayers(msg.players);
    setRoomQuestions(msg.questions || []);
    if (pid) {
      setIsHost(msg.hostId === pid);
    }
    if (msg.status === "waiting") {
      setMode("room_lobby");
      rewardClaimedRef.current = false;
    } else {
      setMode("room_play");
    }
    if (msg.status === "finished" && !rewardClaimedRef.current) {
      rewardClaimedRef.current = true;
      const sorted = [...msg.players].sort((a, b) => b.score - a.score);
      const me = msg.players.find((p) => p.id === pid);
      const won = sorted.length > 0 && me && me.score === sorted[0].score && me.score > 0;
      playGameSfx(won ? "win" : "coin");
      if (won) {
        onReward(55, 45);
        onCelebrate();
        playTeacherCheer("bigwin", {
          voice: teacherVoice,
          countryId: student.country,
          lang: dialect.speechLang,
          force: true,
        });
      } else {
        onReward(30, 25);
      }
    }
  };

  const pollRoomOnce = async (code: string, playerId: string) => {
    if (!code || document.visibilityState === "hidden") return;
    try {
      const qs = playerId ? `?playerId=${encodeURIComponent(playerId)}` : "";
      const res = await fetch(`/api/friends-room/${encodeURIComponent(code)}${qs}`);
      if (!res.ok) {
        if (res.status === 404) {
          stopPolling();
          setWsStatus("error");
          setWsError("انتهت صلاحية الغرفة، أنشئ غرفة جديدة.");
        }
        return;
      }
      const data = (await res.json()) as { state?: RoomStateMsg };
      if (data.state && activeRoomCodeRef.current === code) {
        setWsStatus("connected");
        applyRoomState(data.state, playerId);
      }
    } catch {
      // keep retrying cleanly on next poll tick
    }
  };

  const startPolling = (code: string, playerId: string) => {
    stopPolling();
    pollTimerRef.current = window.setInterval(() => {
      void pollRoomOnce(code, playerId);
    }, 1200);
  };

  // Refresh immediately when student switches back to the browser tab
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "visible" && activeRoomCodeRef.current) {
        void pollRoomOnce(activeRoomCodeRef.current, myPlayerIdRef.current);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const postRoomJson = async <T,>(url: string, payload: Record<string, unknown>): Promise<T> => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || "تعذّر الاتصال بغرفة اللعب الأونلاين حالياً، حاول تاني.");
    }
    return data;
  };

  // Auto-join if user entered directly via an invite link ?room=CODE
  const autoJoinedRef = useRef(false);
  useEffect(() => {
    if (initialRoomCode && !autoJoinedRef.current) {
      autoJoinedRef.current = true;
      const clean = initialRoomCode.replace(/[^0-9A-Za-z]/g, "").toUpperCase();
      if (clean.length >= 4) {
        setJoinInput(clean);
        void performJoinRoom(clean);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRoomCode]);

  const createOnlineRoom = async () => {
    playTone("tap");
    closeRoomConnection(true);
    setWsStatus("connecting");
    setWsError(null);
    rewardClaimedRef.current = false;
    try {
      const data = await postRoomJson<{
        code: string;
        playerId: string;
        isHost: boolean;
        state: RoomStateMsg;
      }>("/api/friends-room/create", {
        name: student.name,
        avatarId: student.avatarId,
        playerId: myPlayerIdRef.current || undefined,
      });
      myPlayerIdRef.current = data.playerId;
      activeRoomCodeRef.current = data.code;
      setMyPlayerId(data.playerId);
      setIsHost(data.isHost);
      setWsStatus("connected");
      applyRoomState(data.state, data.playerId);
      startPolling(data.code, data.playerId);
      playGameSfx("coin");
    } catch (err) {
      setWsStatus("error");
      setWsError(err instanceof Error ? err.message : "تعذّر إنشاء الغرفة حالياً.");
      playGameSfx("miss");
    }
  };

  const performJoinRoom = async (cleanCode: string) => {
    closeRoomConnection(true);
    setWsStatus("connecting");
    setWsError(null);
    rewardClaimedRef.current = false;
    try {
      const data = await postRoomJson<{
        code: string;
        playerId: string;
        isHost: boolean;
        state: RoomStateMsg;
      }>("/api/friends-room/join", {
        code: cleanCode,
        name: student.name,
        avatarId: student.avatarId,
        playerId: myPlayerIdRef.current || undefined,
      });
      myPlayerIdRef.current = data.playerId;
      activeRoomCodeRef.current = data.code;
      setMyPlayerId(data.playerId);
      setIsHost(data.isHost);
      setWsStatus("connected");
      applyRoomState(data.state, data.playerId);
      startPolling(data.code, data.playerId);
      playGameSfx("coin");
    } catch (err) {
      setWsStatus("error");
      setWsError(err instanceof Error ? err.message : "تعذّر الانضمام للغرفة حالياً.");
      playGameSfx("miss");
    }
  };

  const joinOnlineRoom = () => {
    const clean = joinInput.replace(/[^0-9A-Za-z]/g, "").toUpperCase();
    if (clean.length < 4) {
      setWsError("من فضلك اكتب كود الغرفة (4 أرقام).");
      return;
    }
    playTone("tap");
    void performJoinRoom(clean);
  };

  const startOnlineRoomMatch = async () => {
    const code = activeRoomCodeRef.current;
    const pid = myPlayerIdRef.current;
    if (!code || !pid) return;
    rewardClaimedRef.current = false;
    setLastAck(null);
    setAwaitingAck(false);
    try {
      const data = await postRoomJson<{ state: RoomStateMsg }>(
        `/api/friends-room/${encodeURIComponent(code)}/start`,
        { playerId: pid }
      );
      applyRoomState(data.state, pid);
    } catch (err) {
      setWsError(err instanceof Error ? err.message : "تعذّر بدء التحدي.");
    }
  };

  const rematchOnlineRoom = async () => {
    const code = activeRoomCodeRef.current;
    const pid = myPlayerIdRef.current;
    if (!code || !pid) return;
    rewardClaimedRef.current = false;
    setLastAck(null);
    setAwaitingAck(false);
    try {
      const data = await postRoomJson<{ state: RoomStateMsg }>(
        `/api/friends-room/${encodeURIComponent(code)}/rematch`,
        { playerId: pid }
      );
      applyRoomState(data.state, pid);
    } catch (err) {
      setWsError(err instanceof Error ? err.message : "تعذّر بدء جولة إعادة.");
    }
  };

  const sendRoomAnswer = async (qIdx: number, optIdx: number) => {
    const code = activeRoomCodeRef.current;
    const pid = myPlayerIdRef.current;
    if (awaitingAck || !code || !pid) return;
    setAwaitingAck(true);
    try {
      const data = await postRoomJson<{
        ack?: { questionIndex: number; isCorrect: boolean; correctIndex: number };
        state: RoomStateMsg;
      }>(`/api/friends-room/${encodeURIComponent(code)}/answer`, {
        playerId: pid,
        questionIndex: qIdx,
        optionIndex: optIdx,
      });
      if (data.ack) {
        setLastAck({
          qIdx: data.ack.questionIndex,
          isCorrect: data.ack.isCorrect,
          correctIndex: data.ack.correctIndex,
        });
        if (data.ack.isCorrect) {
          playGameSfx("coin");
          playTeacherCheer("win", {
            voice: teacherVoice,
            countryId: student.country,
            lang: dialect.speechLang,
          });
        } else {
          playGameSfx("miss");
          playTeacherCheer("miss", {
            voice: teacherVoice,
            countryId: student.country,
            lang: dialect.speechLang,
          });
        }
        window.setTimeout(() => setLastAck(null), 650);
      }
      if (data.state) {
        applyRoomState(data.state, pid);
      }
    } catch {
      void pollRoomOnce(code, pid);
    } finally {
      setAwaitingAck(false);
    }
  };

  const copyShare = async (kind: "code" | "link") => {
    const inviteUrl = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
    const value = kind === "code" ? roomCode : inviteUrl;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(kind);
      playTone("ok");
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setWsError(value);
    }
  };

  const leaveToHub = () => {
    closeRoomConnection(true);
    setRoomCode("");
    setRoomPlayers([]);
    setRoomQuestions([]);
    setWsError(null);
    setMode("hub");
  };

  // Reward quick practice finish
  useEffect(() => {
    if (mode !== "online" || onlineDone) return;
    if (onlineIdx >= 5) {
      setOnlineDone(true);
      if (myScore >= oppScore) {
        playGameSfx("win");
        onReward(45, 30);
        onCelebrate();
        playTeacherCheer("bigwin", {
          voice: teacherVoice,
          countryId: student.country,
          lang: dialect.speechLang,
          force: true,
        });
      } else {
        playGameSfx("coin");
        onReward(20, 15);
      }
    }
  }, [mode, onlineIdx, onlineDone, myScore, oppScore, onReward, onCelebrate, teacherVoice, student.country, dialect.speechLang]);

  const startOnline = () => {
    const opp = OPPONENTS[Math.floor(Math.random() * OPPONENTS.length)];
    setOpponent(opp);
    setOnlineIdx(0);
    setMyScore(0);
    setOppScore(0);
    setOnlineDone(false);
    setMode("online");
  };

  const answerOnline = (optIdx: number) => {
    if (onlineDone) return;
    const q = deck[onlineIdx % deck.length];
    if (optIdx === q.correctIndex) {
      setMyScore((s) => s + 1);
      playGameSfx("coin");
      playTeacherCheer("win", {
        voice: teacherVoice,
        countryId: student.country,
        lang: dialect.speechLang,
      });
    } else {
      playGameSfx("miss");
    }
    if (Math.random() < 0.65) {
      setOppScore((s) => s + 1);
    }
    setOnlineIdx((i) => i + 1);
  };

  const startLocal = () => {
    setTurn(1);
    setLocalQIdx(0);
    setP1Score(0);
    setP2Score(0);
    setPassPrompt(false);
    setMode("local_play");
  };

  const answerLocal = (optIdx: number) => {
    const q = deck[(turn === 1 ? localQIdx : localQIdx + 5) % deck.length];
    const correct = optIdx === q.correctIndex;
    if (correct) {
      playGameSfx("coin");
      if (turn === 1) setP1Score((s) => s + 1);
      else setP2Score((s) => s + 1);
      playTeacherCheer("win", {
        voice: teacherVoice,
        countryId: student.country,
        lang: dialect.speechLang,
      });
    } else {
      playGameSfx("miss");
    }

    if (localQIdx + 1 >= 5) {
      if (turn === 1) {
        setPassPrompt(true);
      } else {
        setMode("local_done");
        playGameSfx("win");
        onReward(40, 25);
        onCelebrate();
        playTeacherCheer("bigwin", {
          voice: teacherVoice,
          countryId: student.country,
          lang: dialect.speechLang,
          force: true,
        });
      }
    } else {
      setLocalQIdx((i) => i + 1);
    }
  };

  const nextPlayerTurn = () => {
    setTurn(2);
    setLocalQIdx(0);
    setPassPrompt(false);
  };

  const meInRoom = roomPlayers.find((p) => p.id === myPlayerId);
  const myRoomQIdx = meInRoom?.answeredCount ?? 0;
  const activeRoomQ = roomQuestions[myRoomQIdx];
  const sortedRoomPlayers = [...roomPlayers].sort((a, b) => b.score - a.score || b.answeredCount - a.answeredCount);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-orange-600 dark:text-orange-400">
            تنافس مباشر أونلاين · {countryDef.name}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-0.5">
            تحدي الأصحاب المباشر
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            اعمل غرفة أونلاين حقيقية بكود أو رابط دعوة مباشر ونافس صحابك لحظة بلحظة، أو العب على نفس الموبايل!
          </p>
        </div>
        {mode !== "hub" && (
          <button
            type="button"
            onClick={leaveToHub}
            className="h-9 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>العودة للخيارات</span>
          </button>
        )}
      </div>

      {/* Hub Cards */}
      {mode === "hub" && (
        <div className="grid md:grid-cols-3 gap-5">
          {/* Card 1: Real Online Room Multiplayer */}
          <div className="rounded-3xl bg-linear-to-bl from-royal-700 via-blue-700 to-indigo-800 text-white p-6 flex flex-col justify-between gap-5 shadow-lg border-2 border-amber-300/60">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
                  <Wifi className="w-6 h-6 text-amber-300" />
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-400 text-slate-950 text-[11px] font-display font-extrabold">
                  ● مباشر حقيقي
                </span>
              </div>
              <h2 className="font-display text-xl font-extrabold">
                غرفة تحدي مع صحابك أونلاين
              </h2>
              <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
                أنشئ غرفة تحدي حية برقم كود ورابط دعوة مباشر لصحابك (حتى 6 لاعبين)، والكل يشوف النتيجة لحظة بلحظة!
              </p>
              <div className="text-xs font-bold text-amber-300">المكافأة: +45 عملة للفائز 🪙</div>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={createOnlineRoom}
                className="w-full h-11 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Crown className="w-4 h-4" />
                <span>إنشاء غرفة جديدة</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setWsError(null);
                  setMode("room_join");
                }}
                className="w-full h-10 px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Link2 className="w-4 h-4" />
                <span>دخول غرفة بكود</span>
              </button>
            </div>
          </div>

          {/* Card 2: Same Mobile Pass & Play */}
          <div className="rounded-3xl bg-linear-to-bl from-orange-500 via-orange-600 to-amber-600 text-white p-6 flex flex-col justify-between gap-5 shadow-md">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
                <Users className="w-6 h-6 text-white" />
              </div>
              <h2 className="font-display text-xl font-extrabold">
                تحدي على نفس الموبايل
              </h2>
              <p className="text-xs sm:text-sm text-orange-50 leading-relaxed">
                تبادل الأدوار على نفس الجهاز: اللاعب الأول يحل 5 أسئلة وبعدين اللاعب الثاني 5 أسئلة، والأعلى نتيجة يكسب!
              </p>
              <div className="text-xs font-bold text-amber-200">المكافأة: +25 عملة ذهبية 🪙</div>
            </div>
            <button
              type="button"
              onClick={() => setMode("local_setup")}
              className="h-11 px-5 rounded-xl bg-white text-orange-800 hover:bg-orange-50 font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <span>جهّز المواجهة</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Card 3: Quick Practice Match */}
          <div className="rounded-3xl bg-linear-to-bl from-emerald-500 via-emerald-600 to-teal-700 text-white p-6 flex flex-col justify-between gap-5 shadow-md">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
                <Globe className="w-6 h-6 text-white" />
              </div>
              <h2 className="font-display text-xl font-extrabold">
                تحدي سريع تلقائي
              </h2>
              <p className="text-xs sm:text-sm text-emerald-50 leading-relaxed">
                لو حابب تسخّن لوحدك قبل ما تدخل غرفة مع صحابك، العب سباق سريع من 5 أسئلة فوراً!
              </p>
              <div className="text-xs font-bold text-amber-200">المكافأة: +30 عملة ذهبية 🪙</div>
            </div>
            <button
              type="button"
              onClick={startOnline}
              className="h-11 px-5 rounded-xl bg-white text-emerald-800 hover:bg-emerald-50 font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <span>ابدأ التحدي السريع</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Join Room by Code */}
      {mode === "room_join" && (
        <section className="bg-white dark:bg-slate-900 border-2 border-royal-300 dark:border-blue-800 rounded-3xl p-6 sm:p-8 max-w-md mx-auto space-y-5 shadow-lg">
          <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white text-center">
            دخول غرفة تحدي بكود 🎮
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 text-center">
            اكتب الكود المكوّن من 4 أرقام اللي صاحبك بعتهولك عشان تنضم له فوراً.
          </p>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={joinInput}
            onChange={(e) => setJoinInput(e.target.value.replace(/[^0-9A-Za-z]/g, "").toUpperCase())}
            placeholder="مثال: 4821"
            className="w-full h-14 px-4 rounded-2xl border-2 border-royal-400 dark:border-blue-700 bg-slate-50 dark:bg-slate-950 text-center font-display text-3xl font-extrabold tracking-widest text-royal-800 dark:text-blue-300"
          />
          {wsError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300 text-center">
              {wsError}
            </div>
          )}
          <button
            type="button"
            disabled={wsStatus === "connecting"}
            onClick={joinOnlineRoom}
            className="w-full h-12 rounded-2xl bg-linear-to-l from-royal-700 to-indigo-700 hover:brightness-105 text-white font-display font-extrabold text-base inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {wsStatus === "connecting" ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wifi className="w-5 h-5" />}
            <span>{wsStatus === "connecting" ? "جاري الاتصال بالغرفة..." : "انضم للغرفة الآن"}</span>
          </button>
        </section>
      )}

      {/* Real Online Room Lobby */}
      {mode === "room_lobby" && (
        <section className="bg-white dark:bg-slate-900 border-2 border-royal-400 dark:border-blue-700 rounded-3xl p-6 sm:p-8 max-w-2xl mx-auto space-y-6 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1.5">
                {wsStatus === "connected" ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
                <span>غرفة أونلاين مباشرة نشطة</span>
              </p>
              <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                ابعت الكود أو الرابط لصحابك!
              </h2>
            </div>
            <div className="px-5 py-2.5 rounded-2xl bg-royal-50 dark:bg-blue-950/60 border-2 border-royal-300 dark:border-blue-700 text-center">
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">كود الغرفة</div>
              <div className="font-display text-3xl font-extrabold tracking-widest text-royal-800 dark:text-blue-300 tabular-nums">
                {roomCode}
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => void copyShare("code")}
              className="h-11 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-sm font-display font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {copiedKey === "code" ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copiedKey === "code" ? "تم نسخ الكود!" : "نسخ كود الغرفة"}</span>
            </button>
            <button
              type="button"
              onClick={() => void copyShare("link")}
              className="h-11 px-4 rounded-xl bg-royal-700 hover:bg-royal-800 text-white text-sm font-display font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {copiedKey === "link" ? <Check className="w-4 h-4 text-amber-300" /> : <Link2 className="w-4 h-4" />}
              <span>{copiedKey === "link" ? "تم نسخ رابط الدعوة!" : "نسخ رابط الدعوة المباشر"}</span>
            </button>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-sm font-extrabold text-slate-700 dark:text-slate-300">
              اللاعبون المتصلون الآن ({roomPlayers.length}/6)
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {roomPlayers.map((p) => {
                const av = getStudentAvatar(p.avatarId);
                return (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-10 h-10 rounded-xl bg-linear-to-br ${av.bgClass} flex items-center justify-center text-xl shrink-0`}>
                        {av.emoji}
                      </span>
                      <div className="min-w-0">
                        <div className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">
                          {p.name} {p.id === myPlayerId && "(أنت)"}
                        </div>
                        <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
                          {p.isHost ? "منشئ الغرفة 👑" : "جاهز للتحدي ✓"}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {wsError && <p className="text-xs font-bold text-rose-600 text-center">{wsError}</p>}

          {isHost ? (
            <button
              type="button"
              onClick={startOnlineRoomMatch}
              className="w-full h-14 rounded-2xl bg-linear-to-l from-emerald-500 to-teal-600 hover:brightness-105 text-white font-display font-extrabold text-base inline-flex items-center justify-center gap-2 shadow-lg cursor-pointer"
            >
              <Play className="w-5 h-5" />
              <span>ابدأ التحدي الآن ({roomPlayers.length >= 2 ? "الكل جاهز!" : "يمكنك البدء أو انتظار صاحبك"})</span>
            </button>
          ) : (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-center text-sm font-bold text-amber-800 dark:text-amber-200 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>في انتظار منشئ الغرفة يبدأ التحدي...</span>
            </div>
          )}
        </section>
      )}

      {/* Real Online Room Match Play & Finished Screen */}
      {mode === "room_play" && (
        <section className="bg-white dark:bg-slate-900 border-2 border-royal-400 dark:border-blue-800 rounded-3xl p-6 sm:p-8 max-w-3xl mx-auto space-y-6 shadow-xl">
          {/* Live Scoreboard */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>غرفة رقم: {roomCode}</span>
              <span className="text-emerald-600 dark:text-emerald-400">
                {roomStatus === "finished" ? "انتهى التحدي!" : "تحدي مباشر الآن ●"}
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {sortedRoomPlayers.map((p, idx) => {
                const av = getStudentAvatar(p.avatarId);
                const pct = Math.round((p.answeredCount / Math.max(1, roomQuestions.length || 5)) * 100);
                return (
                  <div
                    key={p.id}
                    className={`p-3 rounded-2xl border-2 space-y-1.5 ${
                      p.id === myPlayerId
                        ? "bg-royal-50 dark:bg-blue-950/40 border-royal-400 dark:border-blue-600"
                        : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm font-extrabold text-amber-500">#{idx + 1}</span>
                        <span className={`w-7 h-7 rounded-lg bg-linear-to-br ${av.bgClass} flex items-center justify-center text-sm shrink-0`}>
                          {av.emoji}
                        </span>
                        <span className="font-display font-bold text-sm truncate text-slate-900 dark:text-white">
                          {p.name}
                        </span>
                      </div>
                      <span className="font-display text-lg font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                        {p.score}/{roomQuestions.length || 5}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className="h-full bg-linear-to-l from-emerald-500 to-royal-600 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {roomStatus === "finished" ? (
            <div className="text-center py-6 space-y-4">
              <Trophy className="w-14 h-14 text-amber-500 mx-auto" />
              <h3 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
                {sortedRoomPlayers[0]?.id === myPlayerId
                  ? "مليون مبروك! إنت بطل الغرفة! 👑"
                  : `الفائز: ${sortedRoomPlayers[0]?.name || "بطل التحدي"}!`}
              </h3>
              <p className="text-sm font-bold text-amber-600 dark:text-amber-400">
                أضفنا لك العملات الذهبية في حصالتك! 🪙
              </p>
              {isHost ? (
                <button
                  type="button"
                  onClick={rematchOnlineRoom}
                  className="h-12 px-8 rounded-2xl bg-linear-to-l from-emerald-500 to-teal-600 text-white font-display font-extrabold text-base cursor-pointer shadow-md"
                >
                  مواجهة جديدة بنفس الغرفة 🔄
                </button>
              ) : (
                <p className="text-xs text-slate-500">في انتظار منشئ الغرفة يبدأ جولة إعادة...</p>
              )}
            </div>
          ) : meInRoom?.finished ? (
            <div className="text-center py-8 space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-royal-600 mx-auto" />
              <h3 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                خلّصت أسئلتك بنتيجة {meInRoom.score}/{roomQuestions.length || 5}! 🎉
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                استنى ثواني لحد ما باقي صحابك يخلصوا وتظهر النتيجة النهائية...
              </p>
            </div>
          ) : activeRoomQ ? (
            <div className="space-y-4">
              <div className="text-xs font-bold text-slate-500 tabular-nums">
                سؤال {myRoomQIdx + 1} من {roomQuestions.length}
              </div>
              <h3 className="font-display text-xl font-extrabold text-slate-900 dark:text-white leading-relaxed">
                {activeRoomQ.question}
              </h3>
              {lastAck && (
                <div
                  className={`p-2.5 rounded-xl text-center text-sm font-display font-bold ${
                    lastAck.isCorrect
                      ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                      : "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300"
                  }`}
                >
                  {lastAck.isCorrect ? "عاش يا بطل! إجابة صحيحة! ✓" : "ولا يهمك، ركز في السؤال الجاي!"}
                </div>
              )}
              <div className="grid sm:grid-cols-2 gap-3">
                {activeRoomQ.options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={awaitingAck}
                    onClick={() => sendRoomAnswer(myRoomQIdx, idx)}
                    className="p-4 rounded-2xl border-2 border-slate-200 dark:border-slate-700 hover:border-royal-500 bg-slate-50 dark:bg-slate-800/70 text-right text-sm sm:text-base font-bold transition-all active:scale-[0.98] cursor-pointer disabled:opacity-60"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      )}

      {/* Quick Auto-Match Arena */}
      {mode === "online" && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 lg:p-8 max-w-3xl mx-auto space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">{student.name} (أنت)</div>
              <div className="font-display text-3xl font-extrabold text-emerald-800 dark:text-emerald-200 tabular-nums mt-1">
                {myScore} / 5
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {opponent.name} ({opponent.region})
              </div>
              <div className="font-display text-3xl font-extrabold text-slate-800 dark:text-slate-100 tabular-nums mt-1">
                {oppScore} / 5
              </div>
            </div>
          </div>

          {onlineDone ? (
            <div className="text-center py-6 space-y-4">
              <Trophy className="w-12 h-12 text-amber-500 mx-auto" />
              <h3 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                {myScore > oppScore
                  ? "مبروك يا بطل! كسبت التحدي!"
                  : myScore === oppScore
                    ? "تعادل حماسي! مستوى رائع!"
                    : "جولة قوية! جرّب كمان مرة وهتكسب!"}
              </h3>
              <button
                type="button"
                onClick={startOnline}
                className="h-11 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm cursor-pointer"
              >
                مواجهة جديدة
              </button>
            </div>
          ) : (
            (() => {
              const q = deck[onlineIdx % deck.length];
              return (
                <div className="space-y-4">
                  <div className="text-xs font-bold text-slate-500 tabular-nums">
                    سؤال {onlineIdx + 1} من 5
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white leading-relaxed">
                    {q.question}
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {q.options.map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => answerOnline(idx)}
                        className="p-4 rounded-xl border-2 border-slate-200 dark:border-slate-700 hover:border-emerald-500 bg-slate-50 dark:bg-slate-800/70 text-right text-sm font-medium transition-colors cursor-pointer"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()
          )}
        </section>
      )}

      {/* Local Setup */}
      {mode === "local_setup" && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 lg:p-8 max-w-xl mx-auto space-y-5">
          <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
            أسماء المتنافسين
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                اللاعب الأول
              </label>
              <input
                type="text"
                value={p1Name}
                onChange={(e) => setP1Name(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                اللاعب الثاني
              </label>
              <input
                type="text"
                value={p2Name}
                onChange={(e) => setP2Name(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={startLocal}
            className="w-full h-12 rounded-xl bg-linear-to-l from-orange-500 to-amber-500 text-white font-display font-extrabold text-sm cursor-pointer"
          >
            ابدأ دور {p1Name || "اللاعب الأول"}
          </button>
        </section>
      )}

      {/* Local Pass-and-Play */}
      {mode === "local_play" && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 lg:p-8 max-w-3xl mx-auto space-y-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="font-display font-extrabold text-lg text-orange-600 dark:text-orange-400">
              دور: {turn === 1 ? p1Name : p2Name}
            </div>
            <div className="text-xs font-bold text-slate-500 tabular-nums">
              {p1Name}: {p1Score} · {p2Name}: {p2Score}
            </div>
          </div>

          {passPrompt ? (
            <div className="py-8 text-center space-y-4">
              <h3 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                أنهى {p1Name} جولته بنتيجة {p1Score} من 5!
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                سلّم الموبايل لـ <strong>{p2Name}</strong> عشان يبدأ أسئلته الـ 5.
              </p>
              <button
                type="button"
                onClick={nextPlayerTurn}
                className="h-12 px-8 rounded-xl bg-linear-to-l from-orange-500 to-amber-500 text-white font-display font-extrabold text-sm cursor-pointer"
              >
                أنا {p2Name} — جاهز أبدأ!
              </button>
            </div>
          ) : (
            (() => {
              const q = deck[(turn === 1 ? localQIdx : localQIdx + 5) % deck.length];
              return (
                <div className="space-y-4">
                  <div className="text-xs font-bold text-slate-500 tabular-nums">
                    سؤال {localQIdx + 1} من 5
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white leading-relaxed">
                    {q.question}
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {q.options.map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => answerLocal(idx)}
                        className="p-4 rounded-xl border-2 border-slate-200 dark:border-slate-700 hover:border-orange-500 bg-slate-50 dark:bg-slate-800/70 text-right text-sm font-medium transition-colors cursor-pointer"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()
          )}
        </section>
      )}

      {/* Local Done */}
      {mode === "local_done" && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 max-w-xl mx-auto text-center space-y-5">
          <Trophy className="w-14 h-14 text-amber-500 mx-auto" />
          <h2 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
            {p1Score > p2Score
              ? `الفائز: ${p1Name}!`
              : p2Score > p1Score
                ? `الفائز: ${p2Name}!`
                : "تعادل بطولي بينكما!"}
          </h2>
          <div className="grid grid-cols-2 gap-4 text-center tabular-nums">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800">
              <div className="text-xs text-slate-500">{p1Name}</div>
              <div className="font-display text-2xl font-extrabold text-royal-700 dark:text-blue-400">
                {p1Score} / 5
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800">
              <div className="text-xs text-slate-500">{p2Name}</div>
              <div className="font-display text-2xl font-extrabold text-orange-600 dark:text-orange-400">
                {p2Score} / 5
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={startLocal}
            className="h-11 px-7 rounded-xl bg-linear-to-l from-orange-500 to-amber-500 text-white font-display font-bold text-sm cursor-pointer"
          >
            جولة إعادة
          </button>
        </section>
      )}
    </div>
  );
}
