'use client';

import { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { apiFetch } from '@/lib/api';

interface GlobalEntry {
  id: string;
  username: string;
  rating: number;
  rank: string;
  level: number;
  wins: number;
  losses: number;
}

interface CampaignEntry {
  id: string;
  username: string;
  xp: number;
  level: number;
  rank: string;
}

interface CommunityHeroEntry {
  id: string;
  username: string;
  reputation: number;
  rank: string;
  level: number;
  acceptedFixes: number;
}

export default function LeaderboardPage() {
  const [globalRank, setGlobalRank] = useState<GlobalEntry[]>([]);
  const [campaignLegends, setCampaignLegends] = useState<CampaignEntry[]>([]);
  const [communityHeroes, setCommunityHeroes] = useState<CommunityHeroEntry[]>([]);
  const [tab, setTab] = useState<'global' | 'campaign' | 'community'>('global');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{
      globalRank: GlobalEntry[];
      campaignLegends: CampaignEntry[];
      communityHeroes: CommunityHeroEntry[];
    }>('/leaderboard')
      .then((data) => {
        setGlobalRank(data.globalRank);
        setCampaignLegends(data.campaignLegends);
        setCommunityHeroes(data.communityHeroes ?? []);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load leaderboard');
      });
  }, []);

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-amber-300">
              <Trophy className="h-4 w-4" />
              COMPETITIVE UNIVERSE
            </div>
            <h1 className="mt-1 text-3xl font-bold text-white">Leaderboards</h1>
          </div>

          <div className="flex rounded-lg border border-[#413044] bg-[#302333] p-1 text-xs">
            <button
              onClick={() => setTab('global')}
              className={`rounded-md px-3 py-1.5 font-medium transition ${
                tab === 'global' ? 'bg-[#FF6B67] text-[#0B080D]' : 'text-[#B8AAB8] hover:text-white'
              }`}
            >
              Global Rank (Elo)
            </button>
            <button
              onClick={() => setTab('campaign')}
              className={`rounded-md px-3 py-1.5 font-medium transition ${
                tab === 'campaign' ? 'bg-[#FF6B67] text-[#0B080D]' : 'text-[#B8AAB8] hover:text-white'
              }`}
            >
              Campaign Legends (XP)
            </button>
            <button
              onClick={() => setTab('community')}
              className={`rounded-md px-3 py-1.5 font-medium transition ${
                tab === 'community' ? 'bg-[#FF6B67] text-[#0B080D]' : 'text-[#B8AAB8] hover:text-white'
              }`}
            >
              Community Heroes
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs text-rose-300">
            {error}
          </div>
        )}

        <div className="overflow-hidden rounded-xl border border-[#413044] bg-[#302333]/90">
          {tab === 'global' ? (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#413044] bg-[#0B080D]/60 text-[#B8AAB8]">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Pilot</th>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">W / L</th>
                  <th className="px-4 py-3 text-right">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {globalRank.map((row, idx) => (
                  <tr key={row.id} className="hover:bg-[#413044]/40">
                    <td className="px-4 py-3 font-mono text-[#B8AAB8]">{idx + 1}</td>
                    <td className="px-4 py-3 font-semibold text-white">{row.username}</td>
                    <td className="px-4 py-3 text-[#E7CBA8]">{row.rank.replace('_', ' ')}</td>
                    <td className="px-4 py-3 font-mono text-[#F2EDE8]">
                      {row.wins}W / {row.losses}L
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-[#FF6B67]">
                      {row.rating}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : tab === 'campaign' ? (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#413044] bg-[#0B080D]/60 text-[#B8AAB8]">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Pilot</th>
                  <th className="px-4 py-3">Level</th>
                  <th className="px-4 py-3 text-right">Total XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {campaignLegends.map((row, idx) => (
                  <tr key={row.id} className="hover:bg-[#413044]/40">
                    <td className="px-4 py-3 font-mono text-[#B8AAB8]">{idx + 1}</td>
                    <td className="px-4 py-3 font-semibold text-white">{row.username}</td>
                    <td className="px-4 py-3 text-[#E7CBA8]">LVL {row.level}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-emerald-400">
                      {row.xp} XP
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#413044] bg-[#0B080D]/60 text-[#B8AAB8]">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Pilot</th>
                  <th className="px-4 py-3">Accepted Fixes</th>
                  <th className="px-4 py-3 text-right">Reputation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {communityHeroes.map((row, idx) => (
                  <tr key={row.id} className="hover:bg-[#413044]/40">
                    <td className="px-4 py-3 font-mono text-[#B8AAB8]">{idx + 1}</td>
                    <td className="px-4 py-3 font-semibold text-white">{row.username}</td>
                    <td className="px-4 py-3 font-mono text-emerald-300">{row.acceptedFixes}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-amber-300">
                      {row.reputation} REP
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
