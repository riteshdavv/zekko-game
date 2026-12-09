'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Award, Calendar, CheckCircle2, Plus, Users } from 'lucide-react';
import type { Difficulty, SeasonInfo, SupportedLanguage, TournamentSummary } from '@zekko/shared';
import { Navbar } from '@/components/Navbar';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';

export default function TournamentsPage() {
  const router = useRouter();
  const { token, user } = useAuthStore();
  const [season, setSeason] = useState<SeasonInfo | null>(null);
  const [tournaments, setTournaments] = useState<TournamentSummary[]>([]);
  const [title, setTitle] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('INTERMEDIATE');
  const [language, setLanguage] = useState<SupportedLanguage>('typescript');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setError(null);
    try {
      const data = await apiFetch<{ season: SeasonInfo; tournaments: TournamentSummary[] }>(
        '/tournaments',
        { token },
      );
      setSeason(data.season);
      setTournaments(data.tournaments);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tournaments');
    }
  }

  useEffect(() => {
    load();
  }, [token]);

  async function createTournament(e: React.FormEvent) {
    e.preventDefault();
    if (!token) {
      router.push('/login');
      return;
    }
    setCreating(true);
    try {
      await apiFetch('/tournaments', {
        method: 'POST',
        token,
        body: JSON.stringify({ title, difficulty, language, maxPlayers: 16 }),
      });
      setTitle('');
      await load();
    } finally {
      setCreating(false);
    }
  }

  async function join(id: string) {
    if (!token) {
      router.push('/login');
      return;
    }
    await apiFetch(`/tournaments/${id}/join`, { method: 'POST', token });
    await load();
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-10">
        {error && (
          <div className="mb-6 rounded-lg border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs text-rose-300">
            {error}
          </div>
        )}

        {season && (
          <div className="mb-8 rounded-2xl border border-[#E7CBA8]/30 bg-gradient-to-r from-indigo-500/15 via-space-900 to-sky-500/10 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#E7CBA8]">
                  <Calendar className="h-4 w-4" />
                  ACTIVE COMPETITIVE SEASON
                </div>
                <h1 className="mt-1 text-2xl font-extrabold text-white">{season.name}</h1>
                <p className="mt-1 text-xs text-[#F2EDE8]">
                  Ends {new Date(season.endsAt).toLocaleDateString()} • Climb the Global Rank & enter official brackets.
                </p>
              </div>
              {user && (
                <div className="rounded-xl border border-[#413044] bg-[#0B080D]/80 px-4 py-2.5 text-right">
                  <div className="font-mono text-lg font-bold text-[#FF6B67]">{user.rating} ELO</div>
                  <div className="text-[11px] text-[#B8AAB8]">{user.rank.replace('_', ' ')}</div>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FF6B67]">
              <Award className="h-4 w-4" />
              Open Tournaments ({tournaments.length})
            </div>

            {tournaments.length === 0 ? (
              <div className="rounded-xl border border-[#413044] bg-[#302333]/80 p-8 text-center text-xs text-[#B8AAB8]">
                No tournaments scheduled yet. Launch the first bracket on the right!
              </div>
            ) : (
              <div className="space-y-3">
                {tournaments.map((t) => (
                  <div
                    key={t.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#413044] bg-[#302333]/90 p-5"
                  >
                    <div>
                      <h2 className="text-base font-bold text-white">{t.title}</h2>
                      <div className="mt-1 flex items-center gap-3 font-mono text-xs text-[#B8AAB8]">
                        <span className="text-[#E7CBA8]">{t.difficulty}</span>
                        <span className="uppercase">{t.language}</span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" /> {t.participantCount}/{t.maxPlayers}
                        </span>
                      </div>
                    </div>

                    {t.joined ? (
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-300">
                        <CheckCircle2 className="h-4 w-4" /> Registered
                      </span>
                    ) : (
                      <button
                        onClick={() => join(t.id)}
                        className="rounded-lg bg-[#FF6B67] px-4 py-2 text-xs font-semibold text-[#0B080D] hover:bg-[#FF8A86]"
                      >
                        Join Bracket
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-4">
            <form
              onSubmit={createTournament}
              className="rounded-2xl border border-[#413044] bg-[#302333]/90 p-5 space-y-4"
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#E7CBA8]">
                <Plus className="h-4 w-4" />
                Host a Tournament
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#F2EDE8]">Tournament Name</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Nebula Open Cup #1"
                  className="w-full rounded-lg border border-[#413044] bg-[#0B080D] px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs text-[#F2EDE8]">Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                    className="w-full rounded-lg border border-[#413044] bg-[#0B080D] px-2.5 py-2 text-xs text-white"
                  >
                    <option value="EASY">EASY</option>
                    <option value="INTERMEDIATE">INTERMEDIATE</option>
                    <option value="HARD">HARD</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#F2EDE8]">Language</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                    className="w-full rounded-lg border border-[#413044] bg-[#0B080D] px-2.5 py-2 text-xs text-white"
                  >
                    <option value="typescript">TypeScript</option>
                    <option value="python">Python</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                disabled={creating}
                className="w-full rounded-lg bg-[#413044] py-2.5 text-xs font-semibold text-white hover:bg-[#413044] disabled:opacity-50"
              >
                {creating ? 'Creating...' : 'Create Tournament'}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
