'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Copy, Hand, Play, Users } from 'lucide-react';
import type { CoopRoomState, ExecutionResult } from '@zekko/shared';
import { CodeEditor } from '@/components/CodeEditor';
import { Navbar } from '@/components/Navbar';
import { getDuelSocket } from '@/lib/socket';
import { useAuthStore } from '@/store/useAuthStore';

export default function CoopRescuePage() {
  const router = useRouter();
  const { token, user, hydrated } = useAuthStore();
  const [room, setRoom] = useState<CoopRoomState | null>(null);
  const [activePath, setActivePath] = useState('src/parser.ts');
  const [joinCode, setJoinCode] = useState('');
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (hydrated && !user) {
      router.replace('/login');
    }
  }, [hydrated, user, router]);

  useEffect(() => {
    if (!token) return;
    const socket = getDuelSocket(token);

    const onState = (state: CoopRoomState) => {
      setRoom(state);
      setActivePath((prev) =>
        state.files.some((f) => f.path === prev) ? prev : (state.files[0]?.path ?? ''),
      );
    };
    const onRes = (res: ExecutionResult) => setResult(res);
    const onErr = (e: { message: string }) => setError(e.message);

    socket.on('coop:state_update', onState);
    socket.on('coop:test_result', onRes);
    socket.on('coop:error', onErr);

    return () => {
      socket.off('coop:state_update', onState);
      socket.off('coop:test_result', onRes);
      socket.off('coop:error', onErr);
    };
  }, [token]);

  function createRoom() {
    if (!token) return;
    setError(null);
    getDuelSocket(token).emit('coop:create_room');
  }

  function joinRoom(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !joinCode.trim()) return;
    setError(null);
    getDuelSocket(token).emit('coop:join_room', { inviteCode: joinCode.trim().toUpperCase() });
  }

  function claimFile(path: string) {
    if (!token || !room) return;
    getDuelSocket(token).emit('coop:claim_file', { roomId: room.roomId, path });
  }

  function handleCodeChange(val: string | undefined) {
    if (!token || !room) return;
    const next = val ?? '';
    setRoom((prev) =>
      prev
        ? { ...prev, files: prev.files.map((f) => (f.path === activePath ? { ...f, content: next } : f)) }
        : prev,
    );
    getDuelSocket(token).emit('coop:edit_file', {
      roomId: room.roomId,
      path: activePath,
      content: next,
    });
  }

  function runRecovery() {
    if (!token || !room) return;
    getDuelSocket(token).emit('coop:run_recovery', { roomId: room.roomId });
  }

  if (!user) return null;

  const activeFile = room?.files.find((f) => f.path === activePath);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 py-6">
        {!room ? (
          <div className="mx-auto mt-10 w-full max-w-lg rounded-2xl border border-[#413044] bg-[#302333]/90 p-8">
            <Users className="mb-3 h-8 w-8 text-[#E7CBA8]" />
            <h1 className="text-2xl font-bold text-white">Co-op Rescue</h1>
            <p className="mt-1 text-xs text-[#B8AAB8]">
              Team up in a shared incident room, claim files, sync edits in real time, and restore 100% service health.
            </p>

            {error && <p className="mt-3 text-xs text-rose-400">{error}</p>}

            <button
              onClick={createRoom}
              className="mt-6 w-full rounded-lg bg-[#413044] py-3 text-sm font-semibold text-white hover:bg-[#413044]"
            >
              Create Rescue Room
            </button>

            <form onSubmit={joinRoom} className="mt-4 flex gap-2">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Enter teammate invite code"
                className="flex-1 rounded-lg border border-[#413044] bg-[#0B080D] px-3 py-2 font-mono text-xs uppercase text-white"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#FF6B67] px-4 py-2 text-xs font-semibold text-[#0B080D] hover:bg-[#FF8A86]"
              >
                Join
              </button>
            </form>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#413044] bg-[#302333]/90 px-4 py-3">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#E7CBA8]">
                  <span className="font-bold">{room.title}</span>
                  <span>•</span>
                  <button
                    onClick={() => navigator.clipboard.writeText(room.inviteCode)}
                    className="inline-flex items-center gap-1 rounded bg-[#413044]/15 px-2 py-0.5 font-mono text-[11px]"
                  >
                    Invite: {room.inviteCode} <Copy className="h-3 w-3" />
                  </button>
                </div>
                <div className="mt-1 flex items-center gap-2 text-[11px] text-[#B8AAB8]">
                  <span>Team: {room.members.map((m) => m.username).join(', ')}</span>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-40">
                  <div className="mb-1 flex justify-between text-[11px] font-mono">
                    <span className="text-[#B8AAB8]">SERVICE HEALTH</span>
                    <span className="text-emerald-300">{room.serviceHealthPct}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-emerald-400 transition-all duration-300"
                      style={{ width: `${room.serviceHealthPct}%` }}
                    />
                  </div>
                </div>

                <button
                  onClick={runRecovery}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#0B080D] hover:bg-emerald-400"
                >
                  <Play className="h-3.5 w-3.5" />
                  Run Recovery Checks
                </button>
              </div>
            </div>

            {room.status === 'RESCUED' && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm font-bold text-emerald-300">
                <CheckCircle2 className="h-5 w-5" />
                SERVICE RESTORED! Team successfully resolved the incident.
              </div>
            )}

            <div className="grid flex-1 gap-4 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-4">
                <div className="rounded-xl border border-[#413044] bg-[#302333]/90 p-4">
                  <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#E7CBA8]">
                    File Ownership
                  </h2>
                  <div className="space-y-2">
                    {room.files.map((f) => {
                      const owner = room.fileOwners[f.path];
                      return (
                        <div
                          key={f.path}
                          className="flex items-center justify-between rounded-lg border border-[#413044] bg-[#0B080D]/80 px-3 py-2 text-xs"
                        >
                          <button
                            onClick={() => setActivePath(f.path)}
                            className="font-mono text-[#E7CBA8] hover:underline"
                          >
                            {f.path}
                          </button>
                          <button
                            onClick={() => claimFile(f.path)}
                            className="inline-flex items-center gap-1 rounded border border-[#413044] px-2 py-0.5 text-[11px] text-[#F2EDE8] hover:border-[#E7CBA8]"
                          >
                            <Hand className="h-3 w-3" />
                            {owner ? owner.username : 'Claim'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-[#413044] bg-[#302333]/90 p-4">
                  <div className="whitespace-pre-wrap text-xs leading-relaxed text-[#F2EDE8]">
                    {room.description}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 lg:col-span-8">
                <div className="overflow-hidden rounded-xl border border-[#413044] bg-[#1e1e1e]">
                  <CodeEditor
                    height="420px"
                    value={activeFile?.content ?? ''}
                    onChange={handleCodeChange}
                  />
                </div>
                {result && (
                  <div className="rounded-xl border border-[#413044] bg-[#302333]/90 p-3 text-xs text-[#F2EDE8]">
                    Recovery Checks: {result.publicPassed}/{result.publicTotal} passed ({result.durationMs}ms)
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
