'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, Loader2, Swords, Users } from 'lucide-react';
import type { DuelMatchState, DuelQueueMode } from '@zekko/shared';
import { Navbar } from '@/components/Navbar';
import { getDuelSocket } from '@/lib/socket';
import { useAuthStore } from '@/store/useAuthStore';

export default function DuelLobbyPage() {
  const router = useRouter();
  const { token, user, hydrated } = useAuthStore();
  const [queueMode, setQueueMode] = useState<DuelQueueMode>('CLASSIC_DUEL');
  const [searching, setSearching] = useState(false);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (hydrated && !user) {
      router.replace('/login');
    }
  }, [hydrated, user, router]);

  useEffect(() => {
    if (!token) return;
    const socket = getDuelSocket(token);

    const onSearching = () => setSearching(true);
    const onLeft = () => setSearching(false);
    const onInvite = (data: { code: string }) => setInviteCode(data.code);
    const onError = (data: { message: string }) => {
      setError(data.message);
      setSearching(false);
    };
    const onMatchFound = (match: DuelMatchState) => {
      sessionStorage.setItem(`zekko_match_${match.matchId}`, JSON.stringify(match));
      router.push(`/arena/${match.matchId}`);
    };

    socket.on('duel:searching', onSearching);
    socket.on('duel:left_queue', onLeft);
    socket.on('duel:invite_created', onInvite);
    socket.on('duel:error', onError);
    socket.on('duel:match_found', onMatchFound);

    return () => {
      socket.off('duel:searching', onSearching);
      socket.off('duel:left_queue', onLeft);
      socket.off('duel:invite_created', onInvite);
      socket.off('duel:error', onError);
      socket.off('duel:match_found', onMatchFound);
    };
  }, [token, router]);

  function startSearch() {
    if (!token) return;
    setError(null);
    const socket = getDuelSocket(token);
    socket.emit('duel:join_queue', { queueMode });
  }

  function cancelSearch() {
    if (!token) return;
    const socket = getDuelSocket(token);
    socket.emit('duel:leave_queue');
  }

  function createInvite() {
    if (!token) return;
    setError(null);
    const socket = getDuelSocket(token);
    socket.emit('duel:create_invite', { queueMode });
  }

  function acceptInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !joinCode.trim()) return;
    setError(null);
    const socket = getDuelSocket(token);
    socket.emit('duel:join_invite', { code: joinCode.trim().toUpperCase() });
  }

  if (!user) return null;

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-10">
        <div className="mb-8">
          <p className="font-mono text-xs uppercase tracking-widest text-[#FF6B67]">
            COMPETITIVE 1V1 DEBUGGING
          </p>
          <h1 className="mt-1 text-3xl font-bold text-white">1v1 Debug Duel Lobby</h1>
          <p className="mt-1 text-sm text-[#B8AAB8]">
            Both pilots receive the exact same broken TypeScript project and race to the first fully validated fix.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-rose-500/40 bg-rose-500/15 px-4 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          <button
            onClick={() => setQueueMode('CLASSIC_DUEL')}
            className={`rounded-xl border p-4 text-left transition ${
              queueMode === 'CLASSIC_DUEL'
                ? 'border-[#FF6B67] bg-[#FF6B67]/10'
                : 'border-[#413044] bg-[#302333]/80 hover:border-[#413044]'
            }`}
          >
            <div className="text-sm font-bold text-white">Classic Duel</div>
            <p className="mt-1 text-xs text-[#B8AAB8]">
              Pure debugging skill. ORBIT AI hints are disabled for both pilots.
            </p>
          </button>

          <button
            onClick={() => setQueueMode('COPILOT_DUEL')}
            className={`rounded-xl border p-4 text-left transition ${
              queueMode === 'COPILOT_DUEL'
                ? 'border-[#E7CBA8] bg-[#413044]/10'
                : 'border-[#413044] bg-[#302333]/80 hover:border-[#413044]'
            }`}
          >
            <div className="text-sm font-bold text-white">Co-Pilot Duel</div>
            <p className="mt-1 text-xs text-[#B8AAB8]">
              Both pilots have equal access to ORBIT progressive hints during the match.
            </p>
          </button>

          <button
            onClick={() => setQueueMode('BUG_HUNT')}
            className={`rounded-xl border p-4 text-left transition ${
              queueMode === 'BUG_HUNT'
                ? 'border-amber-400 bg-amber-500/10'
                : 'border-[#413044] bg-[#302333]/80 hover:border-[#413044]'
            }`}
          >
            <div className="text-sm font-bold text-white">Bug Hunt (1v1)</div>
            <p className="mt-1 text-xs text-[#B8AAB8]">
              Defect location is hidden. Investigate, diagnose root cause, and fix first.
            </p>
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#413044] bg-[#302333]/90 p-6">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FF6B67]">
              <Swords className="h-4 w-4" />
              Ranked Matchmaking
            </div>
            <div className="mb-4 rounded-lg border border-[#413044] bg-[#0B080D]/70 p-3 text-xs text-[#F2EDE8]">
              <div>Pilot: <span className="font-semibold text-white">{user.username}</span></div>
              <div className="mt-1">Rating: <span className="font-mono text-[#FF6B67]">{user.rating} ELO</span> • Language: TypeScript</div>
            </div>

            {searching ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-[#E7CBA8]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  RANKED MATCHMAKING — Finding your rival...
                </div>
                <button
                  onClick={cancelSearch}
                  className="w-full rounded-lg border border-[#413044] py-2 text-xs font-semibold text-[#F2EDE8] hover:bg-slate-800"
                >
                  Cancel Search
                </button>
              </div>
            ) : (
              <button
                onClick={startSearch}
                className="w-full rounded-lg bg-[#FF6B67] py-3 text-sm font-semibold text-[#0B080D] shadow-[0_0_20px_rgba(56,189,248,0.3)] transition hover:bg-[#FF8A86]"
              >
                Find Ranked Rival
              </button>
            )}
          </div>

          <div className="rounded-2xl border border-[#413044] bg-[#302333]/90 p-6">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#E7CBA8]">
              <Users className="h-4 w-4" />
              Challenge a Friend
            </div>

            <button
              onClick={createInvite}
              className="w-full rounded-lg border border-[#E7CBA8]/40 bg-[#413044]/15 py-2.5 text-xs font-semibold text-[#E7CBA8] transition hover:bg-[#413044]/25"
            >
              Generate Duel Invite Code
            </button>

            {inviteCode && (
              <div className="mt-3 flex items-center justify-between rounded-lg border border-[#E7CBA8]/30 bg-[#0B080D] px-3 py-2">
                <span className="font-mono text-sm font-bold tracking-widest text-[#E7CBA8]">
                  {inviteCode}
                </span>
                <button
                  onClick={() => navigator.clipboard.writeText(inviteCode)}
                  className="inline-flex items-center gap-1 text-[11px] text-[#B8AAB8] hover:text-white"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </button>
              </div>
            )}

            <form onSubmit={acceptInvite} className="mt-4 flex gap-2">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Enter invite code"
                className="flex-1 rounded-lg border border-[#413044] bg-[#0B080D] px-3 py-2 font-mono text-xs uppercase text-white outline-none focus:border-[#E7CBA8]"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#413044] px-4 py-2 text-xs font-semibold text-white hover:bg-[#413044]"
              >
                Join
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
