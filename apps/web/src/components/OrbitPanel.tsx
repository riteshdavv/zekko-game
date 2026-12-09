'use client';

import { useState } from 'react';
import { Lock, Sparkles } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';

interface OrbitPanelProps {
  challengeId: string;
  contextMode: 'PRACTICE' | 'CLASSIC_DUEL' | 'COPILOT_DUEL';
  codeContext?: string;
  problemDescription?: string;
}

export function OrbitPanel({
  challengeId,
  contextMode,
  codeContext,
  problemDescription,
}: OrbitPanelProps) {
  const token = useAuthStore((s) => s.token);
  const [unlockedLevel, setUnlockedLevel] = useState(0);
  const [hints, setHints] = useState<Array<{ level: number; message: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const disabled = contextMode === 'CLASSIC_DUEL';

  async function requestNextHint(level: 1 | 2 | 3 | 4) {
    if (!token || disabled) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ level: number; message: string }>('/orbit/hint', {
        method: 'POST',
        token,
        body: JSON.stringify({
          challengeId,
          level,
          contextMode,
          codeContext,
          problemDescription,
        }),
      });
      setHints((prev) => {
        if (prev.some((h) => h.level === res.level)) return prev;
        return [...prev, res];
      });
      setUnlockedLevel(Math.max(unlockedLevel, level));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ORBIT unavailable');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-[#413044] bg-[#302333]/85 p-3.5">
      <div className="mb-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {/* ORBIT Visual Identity: luminous ivory core + electric coral ring */}
          <span className="relative inline-flex h-6 w-6 items-center justify-center">
            <span className="absolute inset-0 rounded-full border border-[#FF6B67]/70 shadow-[0_0_10px_rgba(255,107,103,0.45)]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#F2EDE8] shadow-[0_0_8px_rgba(242,237,232,0.8)]" />
          </span>
          <span className="font-display text-xs font-semibold tracking-wider text-[#F2EDE8]">
            ORBIT ONBOARD AI
          </span>
        </div>
        {disabled && (
          <span className="inline-flex items-center gap-1 rounded bg-[#151019] px-2 py-0.5 text-[10px] text-[#B8AAB8]">
            <Lock className="h-3 w-3 text-[#FF6B67]" /> Classic Duel
          </span>
        )}
      </div>

      {disabled ? (
        <p className="text-xs text-[#B8AAB8]">
          Classic Duel enforces pure pilot skill. Queue for Co-Pilot Duel or Practice mode to consult ORBIT.
        </p>
      ) : (
        <>
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {([1, 2, 3] as const).map((lvl) => (
              <button
                key={lvl}
                onClick={() => requestNextHint(lvl)}
                disabled={loading}
                className="inline-flex items-center gap-1 rounded-md border border-[#FF6B67]/35 bg-[#FF6B67]/10 px-2.5 py-1 text-[11px] font-medium text-[#FF6B67] transition hover:bg-[#FF6B67]/20 disabled:opacity-50"
              >
                <Sparkles className="h-3 w-3" />
                Hint {lvl}
              </button>
            ))}
            {contextMode === 'PRACTICE' && (
              <button
                onClick={() => requestNextHint(4)}
                disabled={loading}
                className="inline-flex items-center gap-1 rounded-md border border-[#E7CBA8]/35 bg-[#E7CBA8]/10 px-2.5 py-1 text-[11px] font-medium text-[#E7CBA8] transition hover:bg-[#E7CBA8]/20 disabled:opacity-50"
              >
                Explain Fix
              </button>
            )}
          </div>

          {error && <p className="mb-2 text-xs text-[#FF6B67]">{error}</p>}

          <div className="space-y-2">
            {hints.length === 0 ? (
              <p className="text-xs text-[#B8AAB8]">
                Need a nudge? Request a progressive hint from ORBIT.
              </p>
            ) : (
              hints.map((h) => (
                <div
                  key={h.level}
                  className="rounded-lg border border-[#413044] bg-[#151019]/90 p-2.5 text-xs text-[#F2EDE8]"
                >
                  <span className="mr-1.5 font-semibold text-[#E7CBA8]">
                    {h.level === 4 ? 'Solution:' : `Hint ${h.level}:`}
                  </span>
                  {h.message}
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
