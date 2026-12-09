'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, MessageSquareWarning } from 'lucide-react';
import type { CommunityIssueSummary, CommunitySubmissionItem } from '@zekko/shared';
import { Navbar } from '@/components/Navbar';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';

interface AuthoredIssue extends CommunityIssueSummary {
  inviteCode?: string;
  submissions: CommunitySubmissionItem[];
}

export default function MyMissionsPage() {
  const router = useRouter();
  const { token, user, hydrated } = useAuthStore();
  const [authored, setAuthored] = useState<AuthoredIssue[]>([]);
  const [submissions, setSubmissions] = useState<CommunitySubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [patchModal, setPatchModal] = useState<{ subId: string; patch: string } | null>(null);
  const [prRepo, setPrRepo] = useState('');
  const [prToken, setPrToken] = useState('');
  const [prResult, setPrResult] = useState<string | null>(null);

  async function viewPatch(subId: string) {
    if (!token) return;
    setPrResult(null);
    const res = await apiFetch<{ patch: string }>(`/github/patch/${subId}`, { token });
    setPatchModal({ subId, patch: res.patch });
  }

  async function openPr() {
    if (!token || !patchModal || !prRepo.trim() || !prToken.trim()) return;
    const res = await apiFetch<{ prUrl: string; number: number }>('/github/create-pr', {
      method: 'POST',
      token,
      body: JSON.stringify({
        submissionId: patchModal.subId,
        repo: prRepo.trim(),
        githubToken: prToken.trim(),
      }),
    });
    setPrResult(`Opened PR #${res.number}: ${res.prUrl}`);
  }

  async function load() {
    if (!token) return;
    try {
      const data = await apiFetch<{
        authored: AuthoredIssue[];
        submissions: CommunitySubmissionItem[];
      }>('/community/issues/mine', { token });
      setAuthored(data.authored);
      setSubmissions(data.submissions);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (hydrated && !user) {
      router.replace('/login');
    } else if (token) {
      load();
    }
  }, [hydrated, user, token, router]);

  async function review(subId: string, decision: 'ACCEPTED' | 'CHANGES_REQUESTED') {
    if (!token) return;
    await apiFetch(`/community/submissions/${subId}/review`, {
      method: 'POST',
      token,
      body: JSON.stringify({ decision }),
    });
    load();
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">My Missions & Reviews</h1>
            <p className="mt-1 text-sm text-[#B8AAB8]">
              Inspect proposed fixes on bugs you posted and track your own community submissions.
            </p>
          </div>
          <Link
            href="/community/create"
            className="rounded-lg bg-[#FF6B67] px-4 py-2 text-xs font-semibold text-[#0B080D] hover:bg-[#FF8A86]"
          >
            + Post New Bug
          </Link>
        </div>

        {loading ? (
          <div className="text-sm text-[#B8AAB8]">Loading your missions...</div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-2">
            <section className="space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#FF6B67]">
                Bugs I Posted ({authored.length})
              </h2>
              {authored.map((issue) => (
                <div
                  key={issue.id}
                  className="rounded-xl border border-[#413044] bg-[#302333]/90 p-4"
                >
                  <div className="flex items-center justify-between">
                    <Link href={`/community/${issue.id}`} className="font-bold text-white hover:text-[#E7CBA8]">
                      {issue.title}
                    </Link>
                    <span className="text-xs font-mono text-emerald-300">{issue.status}</span>
                  </div>
                  {issue.inviteCode && (
                    <div className="mt-1 font-mono text-[11px] text-[#E7CBA8]">
                      Private Invite Code: {issue.inviteCode}
                    </div>
                  )}

                  <div className="mt-3 space-y-2">
                    {issue.submissions.length === 0 ? (
                      <p className="text-xs text-[#B8AAB8]">No submissions yet.</p>
                    ) : (
                      issue.submissions.map((sub) => (
                        <div
                          key={sub.id}
                          className="rounded-lg border border-[#413044] bg-[#0B080D]/80 p-3 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-white">@{sub.solverUsername}</span>
                            <span className="font-mono text-[#E7CBA8]">{sub.status}</span>
                          </div>
                          <pre className="mt-2 max-h-36 overflow-auto rounded bg-black/50 p-2 font-mono text-[11px] text-[#F2EDE8]">
                            {sub.files[0]?.content}
                          </pre>
                          {sub.allPassed && (
                            <div className="mt-2 flex flex-wrap gap-2">
                              {sub.status !== 'ACCEPTED' && (
                                <>
                                  <button
                                    onClick={() => review(sub.id, 'ACCEPTED')}
                                    className="inline-flex items-center gap-1 rounded bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-[#0B080D] hover:bg-emerald-400"
                                  >
                                    <Check className="h-3 w-3" /> Accept Fix
                                  </button>
                                  <button
                                    onClick={() => review(sub.id, 'CHANGES_REQUESTED')}
                                    className="inline-flex items-center gap-1 rounded border border-amber-500/40 px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/10"
                                  >
                                    <MessageSquareWarning className="h-3 w-3" /> Request Changes
                                  </button>
                                </>
                              )}
                              <button
                                onClick={() => viewPatch(sub.id)}
                                className="inline-flex items-center gap-1 rounded border border-[#E7CBA8]/40 bg-[#413044]/10 px-2.5 py-1 text-[11px] font-semibold text-[#E7CBA8] hover:bg-[#413044]/20"
                              >
                                Git Patch / Open PR
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </section>

            <section className="space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#E7CBA8]">
                My Submitted Fixes ({submissions.length})
              </h2>
              {submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="rounded-xl border border-[#413044] bg-[#302333]/90 p-4 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <Link
                      href={`/community/${sub.issueId}`}
                      className="font-bold text-white hover:text-[#E7CBA8]"
                    >
                      {sub.issueTitle ?? sub.issueId}
                    </Link>
                    <span className="rounded bg-[#413044]/15 px-2 py-0.5 font-mono text-[11px] text-[#E7CBA8]">
                      {sub.status}
                    </span>
                  </div>
                  <div className="mt-1 text-[#B8AAB8]">
                    Public: {sub.publicPassed}/{sub.publicTotal} • Hidden: {sub.hiddenPassed}/{sub.hiddenTotal}
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}
      </main>

      {patchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl border border-[#413044] bg-[#302333] p-6 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Unified Git Patch & GitHub PR</h3>
              <button
                onClick={() => setPatchModal(null)}
                className="text-xs text-[#B8AAB8] hover:text-white"
              >
                Close
              </button>
            </div>
            <pre className="max-h-60 overflow-auto rounded-lg border border-[#413044] bg-[#0B080D] p-3 font-mono text-[11px] text-[#F2EDE8]">
              {patchModal.patch}
            </pre>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={prRepo}
                onChange={(e) => setPrRepo(e.target.value)}
                placeholder="owner/repo"
                className="rounded border border-[#413044] bg-[#0B080D] px-3 py-1.5 font-mono text-xs text-white"
              />
              <input
                type="password"
                value={prToken}
                onChange={(e) => setPrToken(e.target.value)}
                placeholder="GitHub PAT (repo scope)"
                className="rounded border border-[#413044] bg-[#0B080D] px-3 py-1.5 font-mono text-xs text-white"
              />
            </div>
            {prResult && <p className="mt-2 text-xs text-emerald-300">{prResult}</p>}
            <button
              onClick={openPr}
              className="mt-3 rounded-lg bg-[#413044] px-4 py-2 text-xs font-semibold text-white hover:bg-[#413044]"
            >
              Open Pull Request on GitHub
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
