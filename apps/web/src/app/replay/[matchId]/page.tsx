'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, History } from 'lucide-react';
import type { MatchReplayData } from '@zekko/shared';
import { CodeEditor } from '@/components/CodeEditor';
import { Navbar } from '@/components/Navbar';
import { apiFetch } from '@/lib/api';

export default function ReplayViewerPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const [replay, setReplay] = useState<MatchReplayData | null>(null);
  const [idx, setIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<MatchReplayData>(`/duel/${matchId}/replay`)
      .then((data) => {
        setReplay(data);
        setIdx(Math.max(0, data.events.length - 1));
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Replay not found'));
  }, [matchId]);

  if (error) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="mx-auto max-w-4xl px-4 pt-12 text-sm text-rose-400">{error}</div>
      </div>
    );
  }

  if (!replay) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="mx-auto max-w-4xl px-4 pt-12 text-sm text-[#B8AAB8]">Loading Replay...</div>
      </div>
    );
  }

  const currentEvent = replay.events[idx];

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/hangar" className="text-[#B8AAB8] hover:text-white">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#FF6B67]">
                <History className="h-4 w-4" />
                MISSION REPLAY
              </div>
              <h1 className="text-2xl font-bold text-white">{replay.challengeTitle}</h1>
            </div>
          </div>
          {replay.durationMs && (
            <span className="font-mono text-xs text-[#B8AAB8]">
              Match Duration: {(replay.durationMs / 1000).toFixed(1)}s
            </span>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#B8AAB8]">
              Event Timeline ({replay.events.length} milestones)
            </div>
            {replay.events.map((ev, i) => (
              <button
                key={ev.id}
                onClick={() => setIdx(i)}
                className={`w-full rounded-xl border p-3 text-left text-xs transition ${
                  i === idx
                    ? 'border-[#FF6B67] bg-[#FF6B67]/15'
                    : 'border-[#413044] bg-[#302333]/80 hover:border-[#413044]'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[11px] text-[#E7CBA8]">
                  <span>{ev.type}</span>
                  <span>+{(ev.offsetMs / 1000).toFixed(1)}s</span>
                </div>
                <div className="mt-1 font-medium text-white">{ev.summary}</div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8">
            <div className="overflow-hidden rounded-xl border border-[#413044] bg-[#1e1e1e]">
              <CodeEditor
                height="460px"
                value={
                  currentEvent?.codeSnapshot ??
                  '// Select a RUN_TESTS or SUBMIT milestone on the left to inspect the code snapshot.'
                }
                readOnly
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
