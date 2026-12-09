'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Play, Send, ShieldAlert, XCircle } from 'lucide-react';
import type { BossFightPublic } from '@zekko/shared';
import { CodeEditor } from '@/components/CodeEditor';
import { Navbar } from '@/components/Navbar';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';

interface PhaseResult {
  phaseId: string;
  title: string;
  subsystem: string;
  passed: boolean;
  publicPassed: number;
  publicTotal: number;
  compileError?: string;
}

export default function BossFightPage() {
  const router = useRouter();
  const { token, refreshProfile } = useAuthStore();
  const [boss, setBoss] = useState<BossFightPublic | null>(null);
  const [filesMap, setFilesMap] = useState<Record<string, string>>({});
  const [activePath, setActivePath] = useState('');
  const [running, setRunning] = useState(false);
  const [phaseResults, setPhaseResults] = useState<PhaseResult[]>([]);
  const [banner, setBanner] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<BossFightPublic[]>('/boss').then((list) => {
      if (list[0]) {
        setBoss(list[0]);
        const map: Record<string, string> = {};
        for (const f of list[0].files) map[f.path] = f.content;
        setFilesMap(map);
        setActivePath(list[0].files[0]?.path ?? '');
      }
    });
  }, []);

  async function execute(submit: boolean) {
    if (!token) {
      router.push('/login');
      return;
    }
    if (!boss) return;
    setRunning(true);
    setBanner(null);
    try {
      const files = boss.files.map((f) => ({ path: f.path, content: filesMap[f.path] ?? f.content }));
      const res = await apiFetch<{ defeated: boolean; xpEarned: number; phases: PhaseResult[] }>(
        `/boss/${boss.id}/run`,
        {
          method: 'POST',
          token,
          body: JSON.stringify({ files, submit }),
        },
      );
      setPhaseResults(res.phases);
      if (submit && res.defeated) {
        setBanner(`BOSS DEFEATED! All 3 subsystems restored (+${res.xpEarned} XP).`);
        refreshProfile();
      }
    } finally {
      setRunning(false);
    }
  }

  if (!boss) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="mx-auto max-w-6xl px-4 pt-12 text-sm text-[#B8AAB8]">Loading Boss Encounter...</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-[#302333]/90 px-4 py-3">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-5 w-5 text-rose-400" />
            <div>
              <h1 className="text-sm font-bold text-white">{boss.title}</h1>
              <p className="text-[11px] text-[#B8AAB8]">{boss.subtitle} • +{boss.xpReward} XP</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => execute(false)}
              disabled={running}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#413044] bg-[#0B080D] px-3.5 py-1.5 text-xs font-semibold text-[#F2EDE8] disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5 text-[#FF6B67]" />
              {running ? 'Testing Phases...' : 'Run All Phases'}
            </button>
            <button
              onClick={() => execute(true)}
              disabled={running}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-400 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              Defeat Boss
            </button>
          </div>
        </div>

        {banner && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-300">
            {banner}
          </div>
        )}

        <div className="grid flex-1 gap-4 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-xl border border-[#413044] bg-[#302333]/90 p-4">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-rose-400">
                Subsystem Phases
              </h2>
              <div className="space-y-2">
                {boss.phases.map((p) => {
                  const res = phaseResults.find((r) => r.phaseId === p.id);
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-lg border border-[#413044] bg-[#0B080D]/80 px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-white">{p.title}</div>
                        <div className="font-mono text-[11px] text-[#B8AAB8]">{p.subsystem}</div>
                      </div>
                      {res ? (
                        res.passed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-400" />
                        )
                      ) : (
                        <span className="text-[11px] text-[#B8AAB8]">Pending</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-[#413044] bg-[#302333]/90 p-4">
              <div className="whitespace-pre-wrap text-xs leading-relaxed text-[#F2EDE8]">
                {boss.description}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 lg:col-span-8">
            <div className="flex flex-wrap gap-1.5">
              {boss.files.map((f) => (
                <button
                  key={f.path}
                  onClick={() => setActivePath(f.path)}
                  className={`rounded-md border px-3 py-1 font-mono text-xs ${
                    activePath === f.path
                      ? 'border-[#FF6B67] bg-[#FF6B67]/15 text-white'
                      : 'border-[#413044] bg-[#302333] text-[#B8AAB8]'
                  }`}
                >
                  {f.path}
                </button>
              ))}
            </div>

            <div className="overflow-hidden rounded-xl border border-[#413044] bg-[#1e1e1e]">
              <CodeEditor
                height="440px"
                value={filesMap[activePath] ?? ''}
                onChange={(val) => setFilesMap((prev) => ({ ...prev, [activePath]: val ?? '' }))}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
