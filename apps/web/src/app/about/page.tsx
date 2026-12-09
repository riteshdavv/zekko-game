'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Code2, ShieldCheck, Swords, Zap } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { SpacecraftVisual } from '@/components/SpacecraftVisual';
import { useAuthStore } from '@/store/useAuthStore';

export default function LandingPage() {
  const user = useAuthStore((s) => s.user);

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-14">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#413044] bg-[#302333]/80 px-3 py-1 font-mono text-xs font-medium text-[#E7CBA8]">
              <span className="h-2 w-2 rounded-full bg-[#FF6B67]" />
              <span>ZEKKO UNIVERSE</span>
              <span className="text-[#413044]">•</span>
              <span>COMPETITIVE DEBUGGING</span>
            </div>

            <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#F2EDE8] sm:text-6xl">
              DEBUG. DUEL.{' '}
              <span className="bg-gradient-to-r from-[#FF6B67] to-[#E7CBA8] bg-clip-text text-transparent">
                DOMINATE.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#B8AAB8]">
              Zekko is a competitive debugging universe where every bug becomes a mission,
              every validated fix fuels spacecraft propulsion, and developers race head-to-head
              in real-time 1v1 Debug Duels.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={user ? '/hangar' : '/register'}
                className="inline-flex items-center gap-2 rounded-lg bg-[#FF6B67] px-5 py-3 text-sm font-semibold text-[#0B080D] shadow-[0_0_28px_rgba(255,107,103,0.35)] transition hover:bg-[#FF8A86]"
              >
                {user ? 'Enter Hangar' : 'Launch Pilot Career'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/campaign"
                className="inline-flex items-center gap-2 rounded-lg border border-[#413044] bg-[#302333]/80 px-5 py-3 text-sm font-medium text-[#F2EDE8] transition hover:border-[#E7CBA8]/50 hover:bg-[#413044]"
              >
                Explore Galaxy Map
              </Link>
              <Link
                href="/ship-lab"
                className="inline-flex items-center gap-2 rounded-lg border border-[#413044] bg-[#151019] px-4 py-3 text-sm font-medium text-[#E7CBA8] transition hover:border-[#FF6B67]/50"
              >
                3D Ship Lab
              </Link>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-5"
          >
            <div className="relative overflow-hidden rounded-2xl border border-[#413044] bg-[#302333]/90 p-6 shadow-2xl">
              <div className="mb-4 flex items-center justify-between text-xs text-[#B8AAB8]">
                <span className="font-mono text-[#E7CBA8]">HANGAR BAY 01 // INTERCEPTOR MK-I</span>
                <span className="rounded border border-[#FF6B67]/40 bg-[#FF6B67]/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#FF6B67]">
                  SYSTEMS ONLINE
                </span>
              </div>

              <div className="flex h-44 items-center justify-center rounded-xl border border-[#413044] bg-[#151019]">
                <SpacecraftVisual propulsion="OVERDRIVE" accent="coral" size="lg" />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg border border-[#413044] bg-[#151019] p-2.5">
                  <div className="font-mono text-sm font-bold text-[#FF6B67]">5</div>
                  <div className="text-[11px] text-[#B8AAB8]">Game Modes</div>
                </div>
                <div className="rounded-lg border border-[#413044] bg-[#151019] p-2.5">
                  <div className="font-mono text-sm font-bold text-[#E7CBA8]">TS + PY</div>
                  <div className="text-[11px] text-[#B8AAB8]">Sandboxed</div>
                </div>
                <div className="rounded-lg border border-[#413044] bg-[#151019] p-2.5">
                  <div className="font-mono text-sm font-bold text-[#F2EDE8]">ELO</div>
                  <div className="text-[11px] text-[#B8AAB8]">Server Graded</div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        <div className="mt-20 grid gap-5 md:grid-cols-4">
          {[
            {
              icon: Swords,
              title: '1v1 Debug Duels',
              desc: 'Race another developer on the same broken codebase with synchronized server clocks.',
            },
            {
              icon: ShieldCheck,
              title: 'Isolated Sandbox',
              desc: 'Submissions execute in ephemeral workers with hidden tests and authoritative grading.',
            },
            {
              icon: Zap,
              title: 'Code-Driven Propulsion',
              desc: 'Passing tests fires coral energy impacts and accelerates your ship toward Warp.',
            },
            {
              icon: Code2,
              title: 'ORBIT Onboard AI',
              desc: 'Progressive 3-tier debugging hints in Campaign Practice and Co-Pilot Duel queues.',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-xl border border-[#413044] bg-[#302333]/75 p-5"
              >
                <Icon className="mb-3 h-5 w-5 text-[#FF6B67]" />
                <h3 className="font-display text-sm font-semibold text-[#F2EDE8]">{feat.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#B8AAB8]">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
