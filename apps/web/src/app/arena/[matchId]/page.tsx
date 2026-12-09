'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { CheckCircle2, Clock, Play, Send, Trophy, XCircle } from 'lucide-react';
import Link from 'next/link';
import type { ChallengeDebrief, DuelMatchState, ExecutionResult, ImpactEffectType } from '@zekko/shared';
import { BattleLanes } from '@/components/BattleLanes';
import { CodeEditor } from '@/components/CodeEditor';
import { FloatingDebriefNotch } from '@/components/FloatingDebriefNotch';
import { MissionBriefingCard } from '@/components/MissionBriefingCard';
import { MissionDebriefPanel } from '@/components/MissionDebriefPanel';
import { Navbar } from '@/components/Navbar';
import { OrbitPanel } from '@/components/OrbitPanel';
import { apiFetch } from '@/lib/api';
import { getDuelSocket } from '@/lib/socket';
import { useAuthStore } from '@/store/useAuthStore';

export default function BattleArenaPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const router = useRouter();
  const { token, user, refreshProfile } = useAuthStore();

  const [match, setMatch] = useState<DuelMatchState | null>(null);
  const [code, setCode] = useState('');
  const [running, setRunning] = useState(false);
  const [testResult, setTestResult] = useState<ExecutionResult | null>(null);
  const [remainingSec, setRemainingSec] = useState(0);
  const [incomingImpact, setIncomingImpact] = useState<{ effect: ImpactEffectType; id: number } | null>(null);
  const [debrief, setDebrief] = useState<ChallengeDebrief | null>(null);
  const lastPulseRef = useRef(0);

  useEffect(() => {
    const cached = sessionStorage.getItem(`zekko_match_${matchId}`);
    if (cached) {
      const parsed = JSON.parse(cached) as DuelMatchState;
      setMatch(parsed);
      setCode(parsed.challenge.files[0]?.content ?? '');
    }
  }, [matchId]);

  useEffect(() => {
    if (!token || !user) return;
    const socket = getDuelSocket(token);
    const joinRoom = () => {
      socket.emit('duel:join_match_room', { matchId });
    };
    joinRoom();

    const onState = (state: DuelMatchState) => {
      setMatch(state);
      setCode((prev) => prev || state.challenge.files[0]?.content || '');
    };
    const onTestResult = (res: ExecutionResult) => {
      setTestResult(res);
      setRunning(false);
    };
    const onImpact = (payload: { fromUserId: string; effect: ImpactEffectType }) => {
      if (payload.fromUserId !== user.id) {
        setIncomingImpact({ effect: payload.effect, id: Date.now() });
      }
    };
    const onCompleted = (state: DuelMatchState) => {
      setMatch(state);
      setRunning(false);
      refreshProfile();
      apiFetch<ChallengeDebrief>(`/challenges/${state.challenge.id}/debrief`, { token })
        .then(setDebrief)
        .catch(() => {});
    };
    const onError = () => {
      setRunning(false);
    };

    socket.on('connect', joinRoom);
    socket.on('duel:state_update', onState);
    socket.on('duel:test_result', onTestResult);
    socket.on('duel:impact', onImpact);
    socket.on('duel:completed', onCompleted);
    socket.on('duel:error', onError);

    return () => {
      socket.off('connect', joinRoom);
      socket.off('duel:state_update', onState);
      socket.off('duel:test_result', onTestResult);
      socket.off('duel:impact', onImpact);
      socket.off('duel:completed', onCompleted);
      socket.off('duel:error', onError);
    };
  }, [token, user, matchId, refreshProfile]);

  useEffect(() => {
    if (!match) return;
    const tick = () => {
      const diff = Math.max(0, Math.floor((match.endsAt - Date.now()) / 1000));
      setRemainingSec(diff);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [match]);

  const { me, rival } = useMemo(() => {
    if (!match || !user) return { me: null, rival: null };
    const m = match.players.find((p) => p.userId === user.id) ?? match.players[0];
    const r = match.players.find((p) => p.userId !== m.userId) ?? match.players[1];
    return { me: m, rival: r };
  }, [match, user]);

  function handleEditorChange(val: string | undefined) {
    const next = val ?? '';
    setCode(next);
    if (token && Date.now() - lastPulseRef.current > 2500) {
      lastPulseRef.current = Date.now();
      getDuelSocket(token).emit('duel:typing_pulse', { matchId });
    }
  }

  function runTests() {
    if (!token || !match) return;
    setRunning(true);
    getDuelSocket(token).emit('duel:run_tests', {
      matchId,
      files: [{ path: match.challenge.files[0].path, content: code }],
    });
  }

  function submitFix() {
    if (!token || !match) return;
    setRunning(true);
    getDuelSocket(token).emit('duel:submit', {
      matchId,
      files: [{ path: match.challenge.files[0].path, content: code }],
    });
  }

  if (!match || !me || !rival || !user) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="mx-auto max-w-7xl px-4 pt-12 text-sm text-[#B8AAB8]">
          Synchronizing Battle Arena...
        </div>
      </div>
    );
  }

  const mins = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const secs = String(remainingSec % 60).padStart(2, '0');
  const isCompleted = match.status === 'COMPLETED';
  const iWon = match.winnerId === user.id;
  const myRatingDelta = match.ratingChanges?.[user.id];

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-3 px-4 py-3">
        {/* Match Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#413044] bg-[#302333]/90 px-4 py-2.5">
          <div>
            <div className="text-xs font-semibold text-[#FF6B67]">
              ZEKKO • {match.queueMode === 'CLASSIC_DUEL' ? 'RANKED CLASSIC DUEL' : 'CO-PILOT DUEL'}
            </div>
            <div className="text-sm font-bold text-white">
              Mission: {match.challenge.title} ({match.challenge.difficulty})
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#413044] bg-[#0B080D] px-3 py-1.5 font-mono text-sm font-bold text-[#E7CBA8]">
              <Clock className="h-4 w-4" />
              {mins}:{secs}
            </div>
            <button
              onClick={runTests}
              disabled={running || isCompleted}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#413044] bg-[#0B080D] px-3.5 py-1.5 text-xs font-semibold text-[#F2EDE8] hover:border-slate-600 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5 text-[#FF6B67]" />
              Run Tests
            </button>
            <button
              onClick={submitFix}
              disabled={running || isCompleted}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6B67] px-3.5 py-1.5 text-xs font-semibold text-[#0B080D] hover:bg-[#FF8A86] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              Submit Fix
            </button>
          </div>
        </div>

        {/* Parallel Space Lanes */}
        <BattleLanes me={me} rival={rival} incomingImpact={incomingImpact} />

        {/* Main Workspace */}
        <div className="grid flex-1 gap-3 lg:grid-cols-12">
          <div className="flex flex-col gap-3 lg:col-span-4">
            <MissionBriefingCard challenge={match.challenge} />

            <OrbitPanel
              challengeId={match.challenge.id}
              contextMode={match.queueMode === 'COPILOT_DUEL' ? 'COPILOT_DUEL' : 'CLASSIC_DUEL'}
            />
          </div>

          <div className="flex flex-col gap-3 lg:col-span-8">
            <div className="relative min-h-[400px] overflow-hidden rounded-xl border border-[#413044] bg-[#1e1e1e]">
              {isCompleted && debrief && (
                <FloatingDebriefNotch debrief={debrief} docs={match.challenge.docs} />
              )}
              <CodeEditor
                height="420px"
                language={match.challenge.language}
                value={code}
                onChange={handleEditorChange}
                readOnly={isCompleted}
              />
            </div>

            {testResult && (
              <div className="rounded-xl border border-[#413044] bg-[#302333]/90 p-3.5">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">
                    Sandbox Output ({testResult.durationMs}ms)
                  </span>
                  <span className="font-mono text-[#F2EDE8]">
                    Public: {testResult.publicPassed}/{testResult.publicTotal}
                    {testResult.hiddenTotal > 0 && ` • Hidden: ${testResult.hiddenPassed}/${testResult.hiddenTotal}`}
                  </span>
                </div>
                {!testResult.compiled && testResult.compileError && (
                  <pre className="rounded-lg bg-rose-950/40 p-2.5 font-mono text-xs text-rose-300">
                    {testResult.compileError}
                  </pre>
                )}
                <div className="space-y-1">
                  {testResult.testCases.map((tc, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      {tc.status === 'passed' ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-rose-400" />
                      )}
                      <span className="text-[#F2EDE8]">{tc.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Victory / Defeat Shareable Result Modal */}
      {isCompleted && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-2xl rounded-2xl border border-[#413044] bg-[#302333] p-6 shadow-2xl">
            <div className="mb-1 font-mono text-xs tracking-widest text-[#FF6B67]">
              ZEKKO / RANKED DUEL RESULT
            </div>
            <div className="flex items-center gap-2">
              <Trophy className={`h-6 w-6 ${iWon ? 'text-amber-400' : 'text-[#B8AAB8]'}`} />
              <h2 className="text-2xl font-extrabold text-white">
                {iWon ? 'VICTORY!' : 'DEFEAT'}
              </h2>
            </div>

            <div className="mt-4 space-y-2 rounded-xl border border-[#413044] bg-[#0B080D] p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-[#B8AAB8]">Mission</span>
                <span className="font-semibold text-white">{match.challenge.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#B8AAB8]">Rival Pilot</span>
                <span className="font-semibold text-[#E7CBA8]">{rival.username}</span>
              </div>
              {myRatingDelta && (
                <div className="flex justify-between">
                  <span className="text-[#B8AAB8]">Elo Rating</span>
                  <span className={`font-mono font-bold ${myRatingDelta.delta >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {myRatingDelta.after} ({myRatingDelta.delta >= 0 ? `+${myRatingDelta.delta}` : myRatingDelta.delta})
                  </span>
                </div>
              )}
            </div>

            {debrief && (
              <div className="mt-4 max-h-80 overflow-y-auto">
                <MissionDebriefPanel debrief={debrief} docs={match.challenge.docs} />
              </div>
            )}

            <div className="mt-6 flex gap-3">
              <Link
                href={`/replay/${match.matchId}`}
                className="flex-1 rounded-lg border border-[#E7CBA8]/40 bg-[#413044]/15 py-2.5 text-center text-xs font-semibold text-[#E7CBA8] hover:bg-[#413044]/25"
              >
                Watch Replay
              </Link>
              <Link
                href="/duel"
                className="flex-1 rounded-lg bg-[#FF6B67] py-2.5 text-center text-xs font-semibold text-[#0B080D] hover:bg-[#FF8A86]"
              >
                Play Again
              </Link>
              <Link
                href="/hangar"
                className="flex-1 rounded-lg border border-[#413044] py-2.5 text-center text-xs font-semibold text-[#F2EDE8] hover:bg-slate-800"
              >
                Hangar
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
