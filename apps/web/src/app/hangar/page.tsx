'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Compass, Lock, Sparkles, Swords, Trophy, Zap } from 'lucide-react';
import { SHIP_CATALOG, TRAIL_CATALOG, type PlayerProfile } from '@zekko/shared';
import { Navbar } from '@/components/Navbar';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';

const InterceptorCanvas = dynamic(() => import('@/components/ship/InterceptorCanvas'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-xs text-[#B8AAB8]">
      Initializing 3D Hangar Bay...
    </div>
  ),
});

export default function HangarPage() {
  const router = useRouter();
  const { user, token, hydrated, refreshProfile, setAuth } = useAuthStore();
  const [savingCosmetic, setSavingCosmetic] = useState(false);

  useEffect(() => {
    if (hydrated && !user) {
      router.replace('/login');
    } else if (user) {
      refreshProfile();
    }
  }, [hydrated, user, router, refreshProfile]);

  async function equip(patch: { shipModel?: string; engineTrail?: string }) {
    if (!token || !user) return;
    setSavingCosmetic(true);
    try {
      const updated = await apiFetch<PlayerProfile>('/auth/cosmetics', {
        method: 'PATCH',
        token,
        body: JSON.stringify(patch),
      });
      setAuth(token, updated);
    } finally {
      setSavingCosmetic(false);
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="mx-auto max-w-6xl px-4 pt-16 text-sm text-[#B8AAB8]">Loading hangar...</div>
      </div>
    );
  }

  const activeShipName = SHIP_CATALOG.find((s) => s.id === user.shipModel)?.name ?? 'Interceptor MK-I';

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#FF6B67]">
              HANGAR BAY 01 • {user.rank.replace('_', ' ')}
            </p>
            <h1 className="mt-1 text-3xl font-bold text-white">Welcome back, {user.username}</h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/duel"
              className="inline-flex items-center gap-2 rounded-lg bg-[#FF6B67] px-4 py-2.5 text-sm font-semibold text-[#0B080D] shadow-[0_0_20px_rgba(56,189,248,0.3)] transition hover:bg-[#FF8A86]"
            >
              <Swords className="h-4 w-4" />
              Enter 1v1 Debug Duel
            </Link>
            <Link
              href="/campaign"
              className="inline-flex items-center gap-2 rounded-lg border border-[#413044] bg-[#302333] px-4 py-2.5 text-sm font-medium text-[#F2EDE8] transition hover:border-slate-600"
            >
              <Compass className="h-4 w-4 text-[#E7CBA8]" />
              Galaxy Map
            </Link>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#413044] bg-[#302333]/90 p-6 lg:col-span-7">
            <div className="mb-3 flex items-center justify-between text-xs text-[#B8AAB8]">
              <span>ACTIVE SPACECRAFT: {activeShipName.toUpperCase()}</span>
              <span className="font-mono text-[#E7CBA8]">LVL {user.level} • {user.xp} XP</span>
            </div>
            <div className="h-72 overflow-hidden rounded-xl border border-[#413044] bg-[#151019]">
              <InterceptorCanvas />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg border border-[#413044] bg-[#0B080D]/70 p-3">
                <div className="font-mono text-lg font-bold text-[#E7CBA8]">{user.rating}</div>
                <div className="text-[11px] text-[#B8AAB8]">Ranked Elo</div>
              </div>
              <div className="rounded-lg border border-[#413044] bg-[#0B080D]/70 p-3">
                <div className="font-mono text-lg font-bold text-emerald-300">{user.wins}</div>
                <div className="text-[11px] text-[#B8AAB8]">Duel Wins</div>
              </div>
              <div className="rounded-lg border border-[#413044] bg-[#0B080D]/70 p-3">
                <div className="font-mono text-lg font-bold text-[#F2EDE8]">{user.losses}</div>
                <div className="text-[11px] text-[#B8AAB8]">Duel Losses</div>
              </div>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-[#413044] bg-[#302333]/90 p-5">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                <Zap className="h-4 w-4" />
                Daily Directive
              </div>
              <h2 className="text-base font-semibold text-white">Complete 1 Ranked Debug Duel</h2>
              <p className="mt-1 text-xs text-[#B8AAB8]">
                Test your TypeScript debugging speed against a live rival and earn +200 XP on victory.
              </p>
              <Link
                href="/duel"
                className="mt-4 inline-block text-xs font-semibold text-[#FF6B67] hover:underline"
              >
                Queue for Ranked Match →
              </Link>
            </div>

            <div className="rounded-2xl border border-[#413044] bg-[#302333]/90 p-5">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#E7CBA8]">
                <Trophy className="h-4 w-4" />
                Competitive Universe
              </div>
              <p className="text-xs text-[#B8AAB8]">
                Climb from Cadet to Galactic Legend. Your Elo rating updates only on authoritative hidden-test victories.
              </p>
              <Link
                href="/leaderboard"
                className="mt-3 inline-block text-xs font-semibold text-[#E7CBA8] hover:underline"
              >
                View Global Standings →
              </Link>
            </div>
          </div>
        </div>

        {/* Spacecraft Customization Bay */}
        <div className="mt-8 rounded-2xl border border-[#413044] bg-[#302333]/90 p-6">
          <div className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FF6B67]">
            <Sparkles className="h-4 w-4" />
            Spacecraft Customization (Earned by Level)
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="mb-2.5 text-xs font-semibold text-[#F2EDE8]">Ship Hulls</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {SHIP_CATALOG.map((ship) => {
                  const unlocked = user.level >= ship.unlockLevel;
                  const equipped = user.shipModel === ship.id;
                  return (
                    <button
                      key={ship.id}
                      disabled={!unlocked || savingCosmetic}
                      onClick={() => equip({ shipModel: ship.id })}
                      className={`rounded-xl border p-3 text-left transition ${
                        equipped
                          ? 'border-[#FF6B67] bg-[#FF6B67]/15'
                          : unlocked
                            ? 'border-[#413044] bg-[#0B080D]/80 hover:border-slate-600'
                            : 'cursor-not-allowed border-[#413044]/60 bg-[#0B080D]/40 opacity-55'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-white">
                        <span>{ship.name}</span>
                        {equipped ? (
                          <Check className="h-3.5 w-3.5 text-[#FF6B67]" />
                        ) : !unlocked ? (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-amber-300">
                            <Lock className="h-3 w-3" /> LVL {ship.unlockLevel}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-[11px] text-[#B8AAB8]">{ship.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="mb-2.5 text-xs font-semibold text-[#F2EDE8]">Engine Trails</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {TRAIL_CATALOG.map((trail) => {
                  const unlocked = user.level >= trail.unlockLevel;
                  const equipped = (user.engineTrail ?? 'cyan-ion') === trail.id;
                  return (
                    <button
                      key={trail.id}
                      disabled={!unlocked || savingCosmetic}
                      onClick={() => equip({ engineTrail: trail.id })}
                      className={`rounded-xl border p-3 text-left transition ${
                        equipped
                          ? 'border-[#E7CBA8] bg-[#413044]/15'
                          : unlocked
                            ? 'border-[#413044] bg-[#0B080D]/80 hover:border-slate-600'
                            : 'cursor-not-allowed border-[#413044]/60 bg-[#0B080D]/40 opacity-55'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-white">
                        <span>{trail.name}</span>
                        {equipped ? (
                          <Check className="h-3.5 w-3.5 text-[#E7CBA8]" />
                        ) : !unlocked ? (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-amber-300">
                            <Lock className="h-3 w-3" /> LVL {trail.unlockLevel}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-[11px] text-[#B8AAB8]">{trail.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
