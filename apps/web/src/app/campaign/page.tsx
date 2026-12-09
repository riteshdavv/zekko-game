'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Circle, Compass, Play } from 'lucide-react';
import type { ChallengePublic } from '@zekko/shared';
import { Navbar } from '@/components/Navbar';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';

interface ChallengeWithProgress extends ChallengePublic {
  progress?: {
    completed: boolean;
    bestTimeMs: number | null;
    attempts: number;
  };
}

export default function CampaignPage() {
  const token = useAuthStore((s) => s.token);
  const [missions, setMissions] = useState<ChallengeWithProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setError(null);
      try {
        if (token) {
          const data = await apiFetch<ChallengeWithProgress[]>('/challenges/campaign/me', { token });
          setMissions(data);
        } else {
          const data = await apiFetch<ChallengePublic[]>('/challenges');
          setMissions(data);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load missions');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [token]);

  const diffColor = (d: string) =>
    d === 'EASY'
      ? 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30'
      : d === 'INTERMEDIATE'
        ? 'text-[#E7CBA8] bg-[#FF6B67]/15 border-[#FF6B67]/30'
        : 'text-amber-300 bg-amber-500/15 border-amber-500/30';

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#E7CBA8]">
              <Compass className="h-4 w-4" />
              CAMPAIGN PROGRESSION
            </div>
            <h1 className="mt-1 text-3xl font-bold text-white">Galaxy Map</h1>
            <p className="mt-1 text-sm text-[#B8AAB8]">
              Master curated TypeScript debugging missions across Zekko sectors. ORBIT hints are available in practice mode.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs text-rose-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-sm text-[#B8AAB8]">Scanning sectors...</div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {missions.map((m) => {
              const done = m.progress?.completed;
              return (
                <div
                  key={m.id}
                  className="flex flex-col justify-between rounded-xl border border-[#413044] bg-[#302333]/85 p-5 transition hover:border-[#413044]"
                >
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[#B8AAB8]">
                        SECTOR: {m.sector}
                      </span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${diffColor(m.difficulty)}`}>
                        {m.difficulty}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-slate-600" />
                      )}
                      <h2 className="text-base font-semibold text-white">{m.title}</h2>
                    </div>
                    <p className="mt-1.5 text-xs text-[#B8AAB8]">{m.subtitle}</p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#413044]/80 pt-3">
                    <span className="font-mono text-xs text-[#FF6B67]">+{m.xpReward} XP</span>
                    <Link
                      href={`/campaign/${m.id}`}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#FF6B67]/15 px-3 py-1.5 text-xs font-semibold text-[#E7CBA8] ring-1 ring-[#FF6B67]/30 transition hover:bg-[#FF6B67]/25"
                    >
                      <Play className="h-3 w-3" />
                      {done ? 'Replay Mission' : 'Launch Mission'}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
