'use client';

import { motion } from 'framer-motion';
import type { PropulsionStage } from '@zekko/shared';

interface SpacecraftVisualProps {
  propulsion?: PropulsionStage;
  accent?: 'coral' | 'champagne' | 'cyan' | 'violet';
  shipModel?: string;
  engineTrail?: string;
  shieldHit?: boolean;
  size?: 'sm' | 'lg';
}

const TRAIL_COLORS: Record<string, string> = {
  'cyan-ion': '#FF6B67',
  'violet-plasma': '#E7CBA8',
  'emerald-flux': '#F2EDE8',
  'solar-gold': '#E7CBA8',
};

export function SpacecraftVisual({
  propulsion = 'IGNITION',
  accent = 'coral',
  shipModel = 'interceptor-mk1',
  engineTrail,
  shieldHit = false,
  size = 'sm',
}: SpacecraftVisualProps) {
  const isRival = accent === 'champagne' || accent === 'violet';
  const hullStroke = isRival ? '#E7CBA8' : '#FF6B67';
  const trailColor =
    (engineTrail && TRAIL_COLORS[engineTrail]) ??
    (isRival ? '#E7CBA8' : '#FF6B67');

  const thrusterLength =
    propulsion === 'WARP'
      ? 48
      : propulsion === 'OVERDRIVE'
        ? 34
        : propulsion === 'ACCELERATION'
          ? 22
          : 12;

  const width = size === 'lg' ? 190 : 68;
  const height = size === 'lg' ? 102 : 36;

  return (
    <motion.div
      animate={
        shieldHit
          ? { x: [0, -4, 4, -2, 0], rotate: [0, -3, 3, 0] }
          : { y: [0, -2, 0] }
      }
      transition={
        shieldHit
          ? { duration: 0.35 }
          : { repeat: Infinity, duration: 2.8, ease: 'easeInOut' }
      }
      className="relative inline-flex items-center"
    >
      {shieldHit && (
        <motion.div
          initial={{ opacity: 0.9, scale: 0.85 }}
          animate={{ opacity: 0, scale: 1.35 }}
          transition={{ duration: 0.5 }}
          className="pointer-events-none absolute -inset-2 rounded-full border-2 border-[#FF6B67]/80 shadow-[0_0_24px_rgba(255,107,103,0.6)]"
        />
      )}

      <svg
        width={width}
        height={height}
        viewBox="0 0 120 60"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <motion.polygon
          points={`22,25 ${22 - thrusterLength},30 22,35`}
          fill={trailColor}
          opacity={0.9}
          animate={{ opacity: [0.65, 1, 0.7] }}
          transition={{ repeat: Infinity, duration: 0.45 }}
        />

        {shipModel === 'phantom-wing' ? (
          <>
            <path d="M22 24 L84 18 L112 30 L84 42 L22 36 L34 30 Z" fill="#151019" stroke={hullStroke} strokeWidth="2" />
            <path d="M32 22 L18 6 L66 18 Z" fill="#302333" stroke={hullStroke} strokeWidth="1.5" />
            <path d="M32 38 L18 54 L66 42 Z" fill="#302333" stroke={hullStroke} strokeWidth="1.5" />
          </>
        ) : shipModel === 'solar-spear' ? (
          <>
            <path d="M20 26 L92 22 L116 30 L92 38 L20 34 Z" fill="#151019" stroke={hullStroke} strokeWidth="2" />
            <path d="M46 22 L72 6 L88 22 Z" fill="#302333" stroke={hullStroke} strokeWidth="1.5" />
            <path d="M46 38 L72 54 L88 38 Z" fill="#302333" stroke={hullStroke} strokeWidth="1.5" />
          </>
        ) : shipModel === 'nebula-dreadnought' ? (
          <>
            <path d="M18 18 L82 14 L112 30 L82 46 L18 42 L28 30 Z" fill="#151019" stroke={hullStroke} strokeWidth="2.2" />
            <path d="M36 14 L64 4 L86 15 Z" fill="#302333" stroke={hullStroke} strokeWidth="1.5" />
            <path d="M36 46 L64 56 L86 45 Z" fill="#302333" stroke={hullStroke} strokeWidth="1.5" />
            <rect x="44" y="24" width="24" height="12" rx="3" fill="#302333" stroke={trailColor} strokeWidth="1" />
          </>
        ) : (
          <>
            <path d="M24 22 L76 16 L108 30 L76 44 L24 38 L30 30 Z" fill="#151019" stroke={hullStroke} strokeWidth="2" />
            <path d="M40 20 L62 8 L76 18 Z" fill="#302333" stroke={hullStroke} strokeWidth="1.5" />
            <path d="M40 40 L62 52 L76 42 Z" fill="#302333" stroke={hullStroke} strokeWidth="1.5" />
          </>
        )}

        <ellipse
          cx="78"
          cy="30"
          rx="11"
          ry="4.5"
          fill={hullStroke}
          fillOpacity="0.28"
          stroke="#F2EDE8"
          strokeWidth="1"
        />
      </svg>
    </motion.div>
  );
}
