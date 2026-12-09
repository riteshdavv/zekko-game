'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Play, Send, CheckCircle2, XCircle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import type { ChallengeDebrief, ChallengePublic, ExecutionResult } from '@zekko/shared';
import { CodeEditor } from '@/components/CodeEditor';
import { FloatingDebriefNotch } from '@/components/FloatingDebriefNotch';
import { MissionBriefingCard } from '@/components/MissionBriefingCard';
import { Navbar } from '@/components/Navbar';
import { OrbitPanel } from '@/components/OrbitPanel';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';

export default function CampaignMissionPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { token, refreshProfile } = useAuthStore();
  const [challenge, setChallenge] = useState<ChallengePublic | null>(null);
  const [code, setCode] = useState('');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [xpBanner, setXpBanner] = useState<string | null>(null);
  const [debrief, setDebrief] = useState<ChallengeDebrief | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const ch = await apiFetch<ChallengePublic>(`/challenges/${id}`);
        setChallenge(ch);
        setCode(ch.files[0]?.content ?? '');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load mission');
      }
    }
    load();
  }, [id]);

  async function execute(submit: boolean) {
    if (!token) {
      router.push('/login');
      return;
    }
    if (!challenge) return;
    setRunning(true);
    setXpBanner(null);
    try {
      const res = await apiFetch<{
        result: ExecutionResult;
        xpEarned: number;
        firstCompletion: boolean;
        debrief?: ChallengeDebrief;
      }>(`/challenges/${challenge.id}/run`, {
        method: 'POST',
        token,
        body: JSON.stringify({
          files: [{ path: challenge.files[0].path, content: code }],
          submit,
        }),
      });
      setResult(res.result);
      if (res.debrief) {
        setDebrief(res.debrief);
      }
      if (res.xpEarned > 0) {
        setXpBanner(`Mission Validated! +${res.xpEarned} XP awarded.`);
        await refreshProfile();
      } else if (submit && res.result.allPassed) {
        setXpBanner('All public and hidden tests passed!');
        await refreshProfile();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Execution failed');
    } finally {
      setRunning(false);
    }
  }

  if (!challenge) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="mx-auto max-w-7xl px-4 pt-12 text-sm text-[#B8AAB8]">
          {error ? <span className="text-rose-400">{error}</span> : 'Loading mission...'}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#413044] bg-[#302333]/90 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <Link href="/campaign" className="text-[#B8AAB8] hover:text-white">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-sm font-bold text-white">{challenge.title}</h1>
              <p className="text-[11px] text-[#B8AAB8]">
                {challenge.sector} • {challenge.difficulty} • +{challenge.xpReward} XP
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => execute(false)}
              disabled={running}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#413044] bg-[#0B080D] px-3.5 py-1.5 text-xs font-semibold text-[#F2EDE8] transition hover:border-slate-600 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5 text-[#FF6B67]" />
              {running ? 'Running...' : 'Run Public Tests'}
            </button>
            <button
              onClick={() => execute(true)}
              disabled={running}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6B67] px-3.5 py-1.5 text-xs font-semibold text-[#0B080D] transition hover:bg-[#FF8A86] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              Submit Fix
            </button>
          </div>
        </div>

        {xpBanner && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-300">
            {xpBanner}
          </div>
        )}

        <div className="grid flex-1 gap-4 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-4">
            <MissionBriefingCard challenge={challenge} />

            <OrbitPanel challengeId={challenge.id} contextMode="PRACTICE" />
          </div>

          <div className="flex flex-col gap-3 lg:col-span-8">
            <div className="relative min-h-[420px] flex-1 overflow-hidden rounded-xl border border-[#413044] bg-[#1e1e1e]">
              {debrief && <FloatingDebriefNotch debrief={debrief} docs={challenge.docs} />}
              <CodeEditor
                height="440px"
                language={challenge.language}
                value={code}
                onChange={(val) => setCode(val ?? '')}
              />
            </div>

            {result && (
              <div className="rounded-xl border border-[#413044] bg-[#302333]/90 p-4">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">
                    Execution Output ({result.durationMs}ms)
                  </span>
                  <span className="font-mono text-[#F2EDE8]">
                    Public: {result.publicPassed}/{result.publicTotal}
                    {result.hiddenTotal > 0 && ` • Hidden: ${result.hiddenPassed}/${result.hiddenTotal}`}
                  </span>
                </div>

                {!result.compiled && result.compileError && (
                  <pre className="overflow-x-auto rounded-lg bg-rose-950/40 p-3 font-mono text-xs text-rose-300">
                    {result.compileError}
                  </pre>
                )}

                <div className="space-y-1.5">
                  {result.testCases.map((tc, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 rounded-lg border border-[#413044]/80 bg-[#0B080D]/70 px-3 py-2 text-xs"
                    >
                      {tc.status === 'passed' ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      ) : (
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                      )}
                      <div>
                        <div className="font-medium text-[#F2EDE8]">{tc.name}</div>
                        {tc.error && (
                          <div className="mt-1 font-mono text-[11px] text-rose-300">{tc.error}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
