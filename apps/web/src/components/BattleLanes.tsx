'use client';

import { motion, AnimatePresence } from 'framer-motion';
import type { DuelPlayerState, ImpactEffectType } from '@zekko/shared';
import { SpacecraftVisual } from './SpacecraftVisual';

interface BattleLanesProps {
  me: DuelPlayerState;
  rival: DuelPlayerState;
  incomingImpact: { effect: ImpactEffectType; id: number } | null;
}

export function BattleLanes({ me, rival, incomingImpact }: BattleLanesProps) {
  const calcProgress = (p: DuelPlayerState) => {
    if (p.finished) return 92;
    if (p.publicTotal > 0) {
      return Math.min(84, 14 + Math.round((p.publicPassed / p.publicTotal) * 68));
    }
    if (p.compiled) return 18;
    return 8;
  };

  const myPct = calcProgress(me);
  const rivalPct = calcProgress(rival);

  return (
    <div className="relative overflow-hidden rounded-xl border border-[#413044] bg-[#302333]/80 p-3">
      <AnimatePresence>
        {incomingImpact && (
          <motion.div
            key={incomingImpact.id}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="absolute right-3 top-2 z-20 rounded-full border border-[#FF6B67]/60 bg-[#FF6B67]/20 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#FF6B67]"
          >
            INCOMING CODE IMPACT • {incomingImpact.effect.replace('_', ' ')}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Player Lane (Electric Coral) */}
      <div className="mb-2.5">
        <div className="mb-1 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#F2EDE8]">{me.username} (YOU)</span>
            <span className="rounded bg-[#FF6B67]/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#FF6B67]">
              {me.propulsion}
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#B8AAB8]">
            {me.publicTotal > 0 ? `${me.publicPassed}/${me.publicTotal} public tests` : me.compiled ? 'Compiled' : 'Investigating'}
          </span>
        </div>
        <div className="relative h-10 overflow-hidden rounded-lg border border-[#413044] bg-[#0B080D]">
          <div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#FF6B67]/10 to-[#FF6B67]/30 transition-all duration-500"
            style={{ width: `${myPct}%` }}
          />
          <motion.div
            className="absolute top-0.5"
            animate={{ left: `calc(${myPct}% - 44px)` }}
            transition={{ type: 'spring', stiffness: 120, damping: 18 }}
          >
            <SpacecraftVisual
              propulsion={me.propulsion}
              accent="coral"
              shipModel={me.shipModel}
              shieldHit={Boolean(incomingImpact)}
            />
          </motion.div>
        </div>
      </div>

      {/* Rival Lane (Champagne) */}
      <div>
        <div className="mb-1 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#E7CBA8]">{rival.username} (RIVAL)</span>
            <span className="rounded bg-[#E7CBA8]/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#E7CBA8]">
              {rival.propulsion}
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#B8AAB8]">
            {rival.publicTotal > 0 ? `${rival.publicPassed}/${rival.publicTotal} public tests` : rival.compiled ? 'Compiled' : 'Investigating'}
          </span>
        </div>
        <div className="relative h-10 overflow-hidden rounded-lg border border-[#413044] bg-[#0B080D]">
          <div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#E7CBA8]/10 to-[#E7CBA8]/25 transition-all duration-500"
            style={{ width: `${rivalPct}%` }}
          />
          <motion.div
            className="absolute top-0.5"
            animate={{ left: `calc(${rivalPct}% - 44px)` }}
            transition={{ type: 'spring', stiffness: 120, damping: 18 }}
          >
            <SpacecraftVisual propulsion={rival.propulsion} accent="champagne" shipModel={rival.shipModel} />
          </motion.div>
        </div>
      </div>
    </div>
  );
}
