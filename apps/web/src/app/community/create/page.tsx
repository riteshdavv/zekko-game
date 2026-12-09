'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Lock, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import type {
  CommunityFileItem,
  CommunityIssueDetail,
  CommunityVisibility,
  Difficulty,
  FileVisibility,
  SecretScanFinding,
} from '@zekko/shared';
import { CodeEditor } from '@/components/CodeEditor';
import { Navbar } from '@/components/Navbar';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';

export default function CreateCommunityMissionPage() {
  const router = useRouter();
  const { token, user, hydrated } = useAuthStore();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('INTERMEDIATE');
  const [visibility, setVisibility] = useState<CommunityVisibility>('PRIVATE');
  const [files, setFiles] = useState<CommunityFileItem[]>([
    {
      path: 'src/buggy.ts',
      content: `export function parseAmount(input: string): number {\n  return parseInt(input);\n}\n`,
      visibility: 'PUBLIC_EDITABLE',
    },
  ]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [publicTests, setPublicTests] = useState(
    `import { describe, it, expect } from 'vitest';\nimport { parseAmount } from '../src/buggy';\n\ndescribe('parseAmount', () => {\n  it('preserves decimals', () => {\n    expect(parseAmount('12.50')).toBe(12.5);\n  });\n});\n`,
  );
  const [hiddenTests, setHiddenTests] = useState('');
  const [scanFindings, setScanFindings] = useState<SecretScanFinding[]>([]);
  const [ghRepo, setGhRepo] = useState('');
  const [ghPath, setGhPath] = useState('');
  const [importingGh, setImportingGh] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function importFromGithub() {
    if (!token || !ghRepo.trim() || !ghPath.trim()) return;
    setImportingGh(true);
    setError(null);
    try {
      const imported = await apiFetch<Array<{ path: string; content: string }>>('/github/import', {
        method: 'POST',
        token,
        body: JSON.stringify({ repo: ghRepo.trim(), paths: [ghPath.trim()] }),
      });
      if (imported[0]) {
        setFiles((prev) => [
          ...prev,
          { path: imported[0].path, content: imported[0].content, visibility: 'PUBLIC_EDITABLE' },
        ]);
        setActiveIdx(files.length);
        setGhPath('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'GitHub import failed');
    } finally {
      setImportingGh(false);
    }
  }

  useEffect(() => {
    if (hydrated && !user) {
      router.replace('/login');
    }
  }, [hydrated, user, router]);

  function addFile() {
    const nextPath = `src/helper${files.length}.ts`;
    setFiles((prev) => [
      ...prev,
      { path: nextPath, content: '// Supporting module\n', visibility: 'SERVER_HIDDEN' },
    ]);
    setActiveIdx(files.length);
  }

  function updateActiveFile(patch: Partial<CommunityFileItem>) {
    setFiles((prev) => prev.map((f, i) => (i === activeIdx ? { ...f, ...patch } : f)));
  }

  function removeFile(idx: number) {
    if (files.length <= 1) return;
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    setActiveIdx(0);
  }

  async function runSecretScan() {
    const findings = await apiFetch<SecretScanFinding[]>('/community/scan', {
      method: 'POST',
      body: JSON.stringify({ files }),
    });
    setScanFindings(findings);
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSubmitting(true);
    setError(null);
    try {
      const created = await apiFetch<CommunityIssueDetail>('/community/issues', {
        method: 'POST',
        token,
        body: JSON.stringify({
          title,
          description,
          difficulty,
          visibility,
          challengeType: 'COMMUNITY_FIX',
          files,
          publicTests: { path: 'tests/public.test.ts', content: publicTests },
          hiddenTests: hiddenTests.trim()
            ? { path: 'tests/hidden.test.ts', content: hiddenTests }
            : undefined,
        }),
      });
      router.push(
        created.inviteCode
          ? `/community/${created.id}?invite=${created.inviteCode}`
          : `/community/${created.id}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish mission');
    } finally {
      setSubmitting(false);
    }
  }

  const activeFile = files[activeIdx] ?? files[0];

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6">
          <p className="font-mono text-xs uppercase tracking-widest text-[#FF6B67]">
            CREATE FIX REQUEST
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white">Post a Reproducible Bug</h1>
          <p className="mt-1 text-xs text-[#B8AAB8]">
            Control per-file visibility (<code className="text-[#E7CBA8]">PUBLIC_EDITABLE</code>,{' '}
            <code className="text-[#E7CBA8]">PUBLIC_READONLY</code>, or{' '}
            <code className="text-amber-300">SERVER_HIDDEN</code>). Zekko scans for secrets and verifies your test fails before publishing.
          </p>
        </div>

        <form onSubmit={handlePublish} className="space-y-6">
          <div className="grid gap-4 rounded-xl border border-[#413044] bg-[#302333]/90 p-5 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#F2EDE8]">Mission Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Fix decimal truncation in parseAmount"
                className="w-full rounded-lg border border-[#413044] bg-[#0B080D] px-3 py-2 text-sm text-white outline-none focus:border-[#FF6B67]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#F2EDE8]">Difficulty</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                  className="w-full rounded-lg border border-[#413044] bg-[#0B080D] px-3 py-2 text-xs text-white outline-none"
                >
                  <option value="EASY">EASY</option>
                  <option value="INTERMEDIATE">INTERMEDIATE</option>
                  <option value="HARD">HARD</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#F2EDE8]">Challenge Visibility</label>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as CommunityVisibility)}
                  className="w-full rounded-lg border border-[#413044] bg-[#0B080D] px-3 py-2 text-xs text-white outline-none"
                >
                  <option value="PRIVATE">PRIVATE (Invite Only)</option>
                  <option value="PUBLIC">PUBLIC (Community Board)</option>
                </select>
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[#F2EDE8]">
                Expected vs. Current Incorrect Behavior
              </label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain what the function currently does wrong and what behavior is expected..."
                className="w-full rounded-lg border border-[#413044] bg-[#0B080D] px-3 py-2 text-xs text-white outline-none focus:border-[#FF6B67]"
              />
            </div>
          </div>

          {/* Multi-file editor with per-file visibility */}
          <div className="rounded-xl border border-[#413044] bg-[#302333]/90 p-5">
            <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-[#413044] bg-[#0B080D]/70 p-2.5 text-xs">
              <span className="font-semibold text-[#F2EDE8]">Import from GitHub:</span>
              <input
                type="text"
                value={ghRepo}
                onChange={(e) => setGhRepo(e.target.value)}
                placeholder="owner/repo"
                className="rounded border border-[#413044] bg-[#302333] px-2.5 py-1 font-mono text-xs text-white"
              />
              <input
                type="text"
                value={ghPath}
                onChange={(e) => setGhPath(e.target.value)}
                placeholder="src/index.ts"
                className="flex-1 rounded border border-[#413044] bg-[#302333] px-2.5 py-1 font-mono text-xs text-white"
              />
              <button
                type="button"
                onClick={importFromGithub}
                disabled={importingGh}
                className="rounded bg-[#413044] px-3 py-1 font-semibold text-white hover:bg-[#413044] disabled:opacity-50"
              >
                {importingGh ? 'Importing...' : 'Fetch File'}
              </button>
            </div>

            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {files.map((f, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs ${
                      idx === activeIdx
                        ? 'border-[#FF6B67] bg-[#FF6B67]/15 text-white'
                        : 'border-[#413044] bg-[#0B080D] text-[#B8AAB8]'
                    }`}
                  >
                    <button type="button" onClick={() => setActiveIdx(idx)} className="font-mono">
                      {f.path}
                    </button>
                    {f.visibility === 'SERVER_HIDDEN' ? (
                      <EyeOff className="h-3 w-3 text-amber-300" />
                    ) : f.visibility === 'PUBLIC_READONLY' ? (
                      <Lock className="h-3 w-3 text-[#E7CBA8]" />
                    ) : (
                      <Eye className="h-3 w-3 text-[#E7CBA8]" />
                    )}
                    {files.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        className="text-[#B8AAB8] hover:text-rose-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addFile}
                  className="inline-flex items-center gap-1 rounded-md border border-dashed border-[#413044] px-2.5 py-1 text-xs text-[#F2EDE8] hover:border-[#FF6B67]"
                >
                  <Plus className="h-3 w-3" /> Add File
                </button>
              </div>

              <button
                type="button"
                onClick={runSecretScan}
                className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Run Secret Scan
              </button>
            </div>

            {activeFile && (
              <div className="mb-3 grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={activeFile.path}
                  onChange={(e) => updateActiveFile({ path: e.target.value })}
                  className="rounded-md border border-[#413044] bg-[#0B080D] px-3 py-1.5 font-mono text-xs text-white"
                />
                <select
                  value={activeFile.visibility}
                  onChange={(e) =>
                    updateActiveFile({ visibility: e.target.value as FileVisibility })
                  }
                  className="rounded-md border border-[#413044] bg-[#0B080D] px-3 py-1.5 text-xs text-white"
                >
                  <option value="PUBLIC_EDITABLE">PUBLIC_EDITABLE (Solver can view & edit)</option>
                  <option value="PUBLIC_READONLY">PUBLIC_READONLY (Solver can view only)</option>
                  <option value="SERVER_HIDDEN">SERVER_HIDDEN (Confidential, sandbox-only)</option>
                </select>
              </div>
            )}

            <div className="overflow-hidden rounded-lg border border-[#413044] bg-[#1e1e1e]">
              <CodeEditor
                height="280px"
                value={activeFile?.content ?? ''}
                onChange={(val) => updateActiveFile({ content: val ?? '' })}
              />
            </div>

            {scanFindings.length > 0 && (
              <div className="mt-3 space-y-1 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                {scanFindings.map((f, i) => (
                  <div key={i}>
                    [{f.severity}] {f.rule} in <code className="font-mono">{f.path}</code>: {f.snippet}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Public & Hidden Tests */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#413044] bg-[#302333]/90 p-4">
              <div className="mb-2 text-xs font-semibold text-[#E7CBA8]">
                Public Reproducible Test (tests/public.test.ts)
              </div>
              <div className="overflow-hidden rounded-lg border border-[#413044] bg-[#1e1e1e]">
                <CodeEditor
                  height="220px"
                  value={publicTests}
                  onChange={(val) => setPublicTests(val ?? '')}
                />
              </div>
            </div>

            <div className="rounded-xl border border-[#413044] bg-[#302333]/90 p-4">
              <div className="mb-2 text-xs font-semibold text-[#E7CBA8]">
                Optional Hidden Validation Tests (tests/hidden.test.ts)
              </div>
              <div className="overflow-hidden rounded-lg border border-[#413044] bg-[#1e1e1e]">
                <CodeEditor
                  height="220px"
                  value={hiddenTests}
                  onChange={(val) => setHiddenTests(val ?? '')}
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#FF6B67] px-6 py-3 text-sm font-semibold text-[#0B080D] hover:bg-[#FF8A86] disabled:opacity-50"
          >
            {submitting ? 'Reproducing Bug in Sandbox...' : 'Verify & Publish Fix Request'}
          </button>
        </form>
      </main>
    </div>
  );
}
