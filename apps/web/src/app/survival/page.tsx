'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Flame, Heart, Send, Skull, Trophy } from 'lucide-react';
import type { ExecutionResult, SurvivalSessionState } from '@zekko/shared';
import { CodeEditor } from '@/components/CodeEditor';
import { MissionBriefingCard } from '@/components/MissionBriefingCard';
import { Navbar } from '@/components/Navbar';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';

export default function CodeSurvivalPage() {
  const router = useRouter();
  const { token, user, hydrated, refreshProfile } = useAuthStore();

  const [session, setSession] = useState<SurvivalSessionState | null>(null);
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<ExecutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (hydrated && !user) {
      router.replace('/login');
    }
  }, [hydrated, user, router]);

  async function startRun() {
    if (!token) return;
    setError(null);
    setLastResult(null);
    const s = await apiFetch<SurvivalSessionState>('/survival/start', {
      method: 'POST',
      token,
    });
    setSession(s);
    setCode(s.currentChallenge.files[0]?.content ?? '');
  }

  async function submitPatch() {
    if (!token || !session) return;
    setSubmitting(true);
    setError(null);
    try {
      const idempotencyKey = `${session.sessionId}-${session.round}-${Date.now()}`;
      const res = await apiFetch<{ state: SurvivalSessionState; result: ExecutionResult }>(
        `/survival/${session.sessionId}/submit`,
        {
          method: 'POST',
          token,
          body: JSON.stringify({
            files: [{ path: session.currentChallenge.files[0].path, content: code }],
            idempotencyKey,
          }),
        },
      );
      setLastResult(res.result);
      if (res.state.currentChallenge.id !== session.currentChallenge.id) {
        setCode(res.state.currentChallenge.files[0]?.content ?? '');
      }
      setSession(res.state);
      refreshProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  }

  if (!user) return null;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 py-6">
        {!session ? (
          <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-[#413044] bg-[#302333]/90 p-8 text-center">
            <Flame className="mx-auto mb-3 h-10 w-10 text-amber-400" />
            <h1 className="text-2xl font-bold text-white">Code Survival</h1>
            <p className="mt-2 text-xs leading-relaxed text-[#B8AAB8]">
              Face 5 consecutive debugging encounters with 3 server-authoritative lives. Every failed patch deducts one life. Clear all 5 rounds to survive.
            </p>
            <button
              onClick={startRun}
              className="mt-6 rounded-lg bg-amber-500 px-6 py-3 text-sm font-semibold text-[#0B080D] hover:bg-amber-400"
            >
              Start Survival Run
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#413044] bg-[#302333]/90 px-4 py-3">
              <div className="flex items-center gap-4">
                <span className="font-mono text-xs font-bold text-amber-300">
                  ROUND {session.round} / 5
                </span>
                <div className="flex items-center gap-1">
                  {Array.from({ length: session.maxLives }).map((_, i) => (
                    <Heart
                      key={i}
                      className={`h-4 w-4 ${
                        i < session.livesRemaining
                          ? 'fill-rose-500 text-rose-500'
                          : 'text-slate-700'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-mono text-xs text-[#E7CBA8]">SCORE: {session.score}</span>
              </div>

              <div className="flex items-center gap-2">
                {session.status === 'ACTIVE' ? (
                  <button
                    onClick={submitPatch}
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-semibold text-[#0B080D] hover:bg-amber-400 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {submitting ? 'Validating...' : 'Submit Patch'}
                  </button>
                ) : (
                  <button
                    onClick={startRun}
                    className="rounded-lg bg-[#FF6B67] px-4 py-1.5 text-xs font-semibold text-[#0B080D] hover:bg-[#FF8A86]"
                  >
                    Play Again
                  </button>
                )}
              </div>
            </div>

            {session.status !== 'ACTIVE' && (
              <div
                className={`flex items-center gap-3 rounded-xl border p-4 text-sm font-bold ${
                  session.status === 'VICTORY'
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                }`}
              >
                {session.status === 'VICTORY' ? (
                  <Trophy className="h-5 w-5" />
                ) : (
                  <Skull className="h-5 w-5" />
                )}
                <span>
                  {session.status === 'VICTORY'
                    ? `SURVIVED ALL 5 ROUNDS! Final Score: ${session.score}`
                    : `ELIMINATED at Round ${session.round}. Final Score: ${session.score}`}
                </span>
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}

            <div className="grid flex-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <MissionBriefingCard challenge={session.currentChallenge} />
              </div>

              <div className="flex flex-col gap-3 lg:col-span-8">
                <div className="overflow-hidden rounded-xl border border-[#413044] bg-[#1e1e1e]">
                  <CodeEditor
                    height="420px"
                    value={code}
                    onChange={(val) => setCode(val ?? '')}
                    readOnly={session.status !== 'ACTIVE'}
                  />
                </div>

                {lastResult && !lastResult.allPassed && (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-3 text-xs text-rose-300">
                    Validation failed ({lastResult.publicPassed}/{lastResult.publicTotal} public,{' '}
                    {lastResult.hiddenPassed}/{lastResult.hiddenTotal} hidden) — 1 life deducted.
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
