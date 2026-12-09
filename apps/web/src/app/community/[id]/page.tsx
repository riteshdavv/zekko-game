'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Lock, Play, Send, Shield, XCircle } from 'lucide-react';
import type { CommunityIssueDetail, ExecutionResult } from '@zekko/shared';
import { CodeEditor } from '@/components/CodeEditor';
import { Navbar } from '@/components/Navbar';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';

export default function CommunitySolvePage() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const invite = searchParams.get('invite') ?? undefined;
  const router = useRouter();
  const { token, refreshProfile } = useAuthStore();

  const [issue, setIssue] = useState<CommunityIssueDetail | null>(null);
  const [editedContents, setEditedContents] = useState<Record<string, string>>({});
  const [activePath, setActivePath] = useState<string>('');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const query = invite ? `?invite=${encodeURIComponent(invite)}` : '';
    apiFetch<CommunityIssueDetail>(`/community/issues/${id}${query}`, { token })
      .then((data) => {
        setIssue(data);
        const map: Record<string, string> = {};
        for (const f of data.files) {
          map[f.path] = f.content;
        }
        setEditedContents(map);
        setActivePath(data.files[0]?.path ?? '');
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load issue'));
  }, [id, invite, token]);

  async function execute(submit: boolean) {
    if (!token) {
      router.push('/login');
      return;
    }
    if (!issue) return;
    setRunning(true);
    setBanner(null);
    setError(null);
    try {
      const filesPayload = issue.files
        .filter((f) => f.visibility === 'PUBLIC_EDITABLE')
        .map((f) => ({ path: f.path, content: editedContents[f.path] ?? f.content }));

      const res = await apiFetch<{ result: ExecutionResult; submission: { id: string } | null }>(
        `/community/issues/${issue.id}/solve`,
        {
          method: 'POST',
          token,
          body: JSON.stringify({ files: filesPayload, submit, inviteCode: invite }),
        },
      );
      setResult(res.result);
      if (submit && res.result.allPassed) {
        setBanner(
          `Solution validated! Proposed fix submitted to @${issue.authorUsername} for acceptance (+${issue.xpReward} XP).`,
        );
        refreshProfile();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Execution failed');
    } finally {
      setRunning(false);
    }
  }

  if (error && !issue) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="mx-auto max-w-4xl px-4 pt-12 text-sm text-rose-400">{error}</div>
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="mx-auto max-w-4xl px-4 pt-12 text-sm text-[#B8AAB8]">Loading mission...</div>
      </div>
    );
  }

  const activeFile = issue.files.find((f) => f.path === activePath) ?? issue.files[0];

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#413044] bg-[#302333]/90 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <Link href="/community" className="text-[#B8AAB8] hover:text-white">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-sm font-bold text-white">{issue.title}</h1>
              <p className="text-[11px] text-[#B8AAB8]">
                Posted by @{issue.authorUsername} • {issue.difficulty} • +{issue.xpReward} XP
                {issue.inviteCode && (
                  <span className="ml-2 font-mono text-[#E7CBA8]">
                    • Private Invite: {issue.inviteCode}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => execute(false)}
              disabled={running}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#413044] bg-[#0B080D] px-3.5 py-1.5 text-xs font-semibold text-[#F2EDE8] hover:border-slate-600 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5 text-[#FF6B67]" />
              Run Public Tests
            </button>
            <button
              onClick={() => execute(true)}
              disabled={running}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6B67] px-3.5 py-1.5 text-xs font-semibold text-[#0B080D] hover:bg-[#FF8A86] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              Submit Proposed Fix
            </button>
          </div>
        </div>

        {banner && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-300">
            {banner}
          </div>
        )}
        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs text-rose-300">
            {error}
          </div>
        )}

        <div className="grid flex-1 gap-4 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-xl border border-[#413044] bg-[#302333]/90 p-4">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#FF6B67]">
                Bug Description
              </h2>
              <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#F2EDE8]">
                {issue.description}
              </p>
              {issue.hiddenFileCount > 0 && (
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#E7CBA8]/30 bg-[#413044]/10 p-2.5 text-[11px] text-[#E7CBA8]">
                  <Shield className="h-4 w-4 shrink-0" />
                  <span>
                    Author kept {issue.hiddenFileCount} confidential file(s) hidden on the server; they are mounted during sandbox test runs.
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-3 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-1.5">
              {issue.files.map((f) => (
                <button
                  key={f.path}
                  onClick={() => setActivePath(f.path)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1 font-mono text-xs ${
                    activeFile?.path === f.path
                      ? 'border-[#FF6B67] bg-[#FF6B67]/15 text-white'
                      : 'border-[#413044] bg-[#302333] text-[#B8AAB8]'
                  }`}
                >
                  {f.path}
                  {f.visibility === 'PUBLIC_READONLY' && <Lock className="h-3 w-3 text-[#E7CBA8]" />}
                </button>
              ))}
            </div>

            <div className="min-h-[380px] overflow-hidden rounded-xl border border-[#413044] bg-[#1e1e1e]">
              <CodeEditor
                height="400px"
                value={editedContents[activeFile?.path ?? ''] ?? activeFile?.content ?? ''}
                readOnly={activeFile?.visibility !== 'PUBLIC_EDITABLE'}
                onChange={(val) => {
                  if (activeFile?.visibility === 'PUBLIC_EDITABLE') {
                    setEditedContents((prev) => ({ ...prev, [activeFile.path]: val ?? '' }));
                  }
                }}
              />
            </div>

            {result && (
              <div className="rounded-xl border border-[#413044] bg-[#302333]/90 p-4">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">Sandbox Output ({result.durationMs}ms)</span>
                  <span className="font-mono text-[#F2EDE8]">
                    Public: {result.publicPassed}/{result.publicTotal}
                    {result.hiddenTotal > 0 && ` • Hidden: ${result.hiddenPassed}/${result.hiddenTotal}`}
                  </span>
                </div>
                {!result.compiled && result.compileError && (
                  <pre className="mb-2 overflow-x-auto rounded bg-rose-950/40 p-2 font-mono text-xs text-rose-300">
                    {result.compileError}
                  </pre>
                )}
                <div className="space-y-1">
                  {result.testCases.map((tc, i) => (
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
    </div>
  );
}
