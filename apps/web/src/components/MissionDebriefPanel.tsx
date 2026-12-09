'use client';

import { Code2, ExternalLink, Globe, ShieldCheck } from 'lucide-react';
import type { ChallengeDebrief, ChallengeDocRef } from '@zekko/shared';

interface MissionDebriefPanelProps {
  debrief: ChallengeDebrief;
  docs?: ChallengeDocRef[];
}

export function MissionDebriefPanel({ debrief, docs }: MissionDebriefPanelProps) {
  return (
    <div className="rounded-xl border border-emerald-500/30 bg-space-900/95 p-4">
      <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
        <ShieldCheck className="h-4 w-4" />
        Post-Mission Debrief
      </div>

      <div className="space-y-4 text-xs">
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-300">
            <Code2 className="h-3.5 w-3.5" />
            What Each Part of the Fix Does
          </div>
          <div className="space-y-2">
            {debrief.codeBreakdown.map((item, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-slate-800 bg-space-950/80 p-3"
              >
                <div className="font-mono text-[11px] font-semibold text-sky-300">
                  {item.section}
                </div>
                <p className="mt-1 leading-relaxed text-slate-300">{item.explanation}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
            <Globe className="h-3.5 w-3.5" />
            Real-World Repository Scenarios
          </div>
          <div className="space-y-2">
            {debrief.realWorldScenarios.map((sc, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-slate-800 bg-space-950/80 p-3"
              >
                <div className="font-semibold text-white">{sc.title}</div>
                <p className="mt-1 leading-relaxed text-slate-300">{sc.context}</p>
                <p className="mt-1.5 text-[11px] text-emerald-300">
                  <span className="font-semibold">Prevention:</span> {sc.prevention}
                </p>
              </div>
            ))}
          </div>
        </div>

        {docs && docs.length > 0 && (
          <div>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Reference Documentation
            </div>
            <div className="flex flex-wrap gap-2">
              {docs.map((d, idx) => (
                <a
                  key={idx}
                  href={d.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-space-950 px-2.5 py-1 text-[11px] text-sky-300 hover:border-sky-500/40"
                >
                  {d.title}
                  <ExternalLink className="h-3 w-3" />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
