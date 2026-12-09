'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Lock, Plus, Shield, Wrench } from 'lucide-react';
import type { CommunityIssueDetail, CommunityIssueSummary } from '@zekko/shared';
import { Navbar } from '@/components/Navbar';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';

export default function CommunityBoardPage() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const [issues, setIssues] = useState<CommunityIssueSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<CommunityIssueSummary[]>('/community/issues')
      .then(setIssues)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load Community Board'))
      .finally(() => setLoading(false));
  }, []);

  async function openPrivateInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    setError(null);
    try {
      const detail = await apiFetch<CommunityIssueDetail>(
        `/community/issues/invite/${inviteCode.trim().toUpperCase()}`,
        { token },
      );
      router.push(`/community/${detail.id}?invite=${inviteCode.trim().toUpperCase()}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid invite code');
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#FF6B67]">
              <Wrench className="h-4 w-4" />
              COMMUNITY FIXES
            </div>
            <h1 className="mt-1 text-3xl font-bold text-white">Community Fix Board</h1>
            <p className="mt-1 text-sm text-[#B8AAB8]">
              Real developer bugs verified by automated reproduction. Submit a validated fix or review patches on your own missions.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/community/mine"
              className="rounded-lg border border-[#413044] bg-[#302333] px-3.5 py-2 text-xs font-semibold text-[#F2EDE8] hover:border-slate-600"
            >
              My Missions
            </Link>
            <Link
              href="/community/create"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6B67] px-4 py-2 text-xs font-semibold text-[#0B080D] hover:bg-[#FF8A86]"
            >
              <Plus className="h-4 w-4" />
              Post a Bug
            </Link>
          </div>
        </div>

        <form
          onSubmit={openPrivateInvite}
          className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-[#413044] bg-[#302333]/80 p-3"
        >
          <Lock className="h-4 w-4 text-[#E7CBA8]" />
          <span className="text-xs text-[#F2EDE8]">Have a private mission invite code?</span>
          <input
            type="text"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            placeholder="e.g. A1B2C3D4"
            className="rounded-md border border-[#413044] bg-[#0B080D] px-3 py-1.5 font-mono text-xs uppercase text-white outline-none focus:border-[#E7CBA8]"
          />
          <button
            type="submit"
            className="rounded-md bg-[#413044] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#413044]"
          >
            Open Private Mission
          </button>
        </form>

        {error && (
          <div className="mb-6 rounded-lg border border-rose-500/40 bg-rose-500/15 px-4 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-sm text-[#B8AAB8]">Scanning community fix requests...</div>
        ) : issues.length === 0 ? (
          <div className="rounded-2xl border border-[#413044] bg-[#302333]/80 p-8 text-center">
            <p className="text-sm text-[#F2EDE8]">No public community bugs posted yet.</p>
            <Link
              href="/community/create"
              className="mt-3 inline-block text-xs font-semibold text-[#FF6B67] hover:underline"
            >
              Be the first to post a reproducible TypeScript bug →
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {issues.map((issue) => (
              <div
                key={issue.id}
                className="flex flex-col justify-between rounded-xl border border-[#413044] bg-[#302333]/90 p-5"
              >
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[#B8AAB8]">
                      by @{issue.authorUsername}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {issue.reproduced && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Reproduced
                        </span>
                      )}
                      {issue.hiddenFileCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#413044]/15 px-2 py-0.5 text-[10px] font-semibold text-[#E7CBA8]">
                          <Shield className="h-3 w-3" /> {issue.hiddenFileCount} Hidden
                        </span>
                      )}
                      <span className="rounded-full border border-[#413044] px-2 py-0.5 text-[10px] font-semibold text-[#E7CBA8]">
                        {issue.difficulty}
                      </span>
                    </div>
                  </div>

                  <h2 className="text-base font-bold text-white">{issue.title}</h2>
                  <p className="mt-1 line-clamp-2 text-xs text-[#B8AAB8]">{issue.description}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#413044]/80 pt-3 text-xs">
                  <div className="flex items-center gap-3 font-mono text-[#B8AAB8]">
                    <span className="text-[#FF6B67]">+{issue.xpReward} XP</span>
                    <span>{issue.attempts} attempts</span>
                    <span className={issue.status === 'RESOLVED' ? 'text-emerald-400' : 'text-amber-300'}>
                      {issue.status}
                    </span>
                  </div>
                  <Link
                    href={`/community/${issue.id}`}
                    className="rounded-md bg-[#FF6B67]/15 px-3 py-1.5 font-semibold text-[#E7CBA8] ring-1 ring-[#FF6B67]/30 hover:bg-[#FF6B67]/25"
                  >
                    Investigate →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
