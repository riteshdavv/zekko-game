'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Code2, ExternalLink, Globe, Maximize2, ShieldCheck, X } from 'lucide-react';
import type { ChallengeDebrief, ChallengeDocRef } from '@zekko/shared';

interface FloatingDebriefNotchProps {
  debrief: ChallengeDebrief;
  docs?: ChallengeDocRef[];
}

export function FloatingDebriefNotch({ debrief, docs }: FloatingDebriefNotchProps) {
  const [expanded, setExpanded] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  return (
    <div className="pointer-events-none absolute inset-x-3 top-3 z-30 flex justify-end">
      <AnimatePresence mode="wait">
        {!expanded ? (
          <motion.div
            key="compact-notch"
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto relative flex max-w-full flex-wrap items-center gap-1.5 rounded-full border border-[#E7CBA8]/45 bg-[#302333]/95 px-3 py-1.5 shadow-[0_8px_30px_rgba(11,8,13,0.75)] backdrop-blur-md"
          >
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="inline-flex items-center gap-1.5 pr-1 font-display text-[11px] font-bold tracking-wider text-[#E7CBA8] hover:text-[#F2EDE8]"
              title="Expand Post-Mission Debrief"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#FF6B67]" />
              <span>DEBRIEF</span>
            </button>

            <span className="h-3.5 w-px bg-[#413044]" />

            <div className="flex flex-wrap items-center gap-1.5">
              {debrief.codeBreakdown.map((item, idx) => (
                <div
                  key={idx}
                  className="relative"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx((cur) => (cur === idx ? null : cur))}
                >
                  <button
                    type="button"
                    onClick={() => setExpanded(true)}
                    className="max-w-[170px] truncate rounded-full border border-[#413044] bg-[#151019] px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#E7CBA8] transition hover:border-[#FF6B67] hover:text-[#F2EDE8]"
                  >
                    {item.section.replace(/`/g, '')}
                  </button>

                  <AnimatePresence>
                    {hoveredIdx === idx && (
                      <motion.div
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        transition={{ duration: 0.14 }}
                        className="absolute right-0 top-full z-40 mt-2 w-72 rounded-xl border border-[#E7CBA8]/40 bg-[#151019]/95 p-3 text-left shadow-2xl backdrop-blur-md"
                      >
                        <div className="font-mono text-[11px] font-semibold text-[#E7CBA8]">
                          {item.section.replace(/`/g, '')}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#F2EDE8]">
                          {item.explanation}
                        </p>
                        <div className="mt-1.5 text-[10px] font-medium text-[#FF6B67]">
                          Click to expand full debrief →
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="ml-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-[#B8AAB8] transition hover:bg-[#413044] hover:text-[#F2EDE8]"
              title="Expand debrief"
            >
              <Maximize2 className="h-3 w-3" />
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="expanded-notch"
            initial={{ opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto relative max-h-[395px] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E7CBA8]/45 bg-[#302333]/95 p-4 shadow-[0_16px_48px_rgba(11,8,13,0.85)] backdrop-blur-md"
          >
            <div className="mb-3 flex items-center justify-between border-b border-[#413044] pb-2.5">
              <div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-[#E7CBA8]">
                <ShieldCheck className="h-4 w-4 text-[#FF6B67]" />
                Post-Mission Debrief
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#413044] bg-[#151019] text-[#B8AAB8] transition hover:border-[#FF6B67] hover:text-[#F2EDE8]"
                aria-label="Shrink debrief notch"
                title="Shrink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#E7CBA8]">
                  <Code2 className="h-3.5 w-3.5 text-[#FF6B67]" />
                  Code Breakdown
                </div>
                <div className="space-y-2">
                  {debrief.codeBreakdown.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-[#413044] bg-[#151019]/90 p-2.5"
                    >
                      <div className="font-mono text-[11px] font-semibold text-[#E7CBA8]">
                        {item.section.replace(/`/g, '')}
                      </div>
                      <p className="mt-1 leading-relaxed text-[#F2EDE8]">
                        {item.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#FF6B67]">
                  <Globe className="h-3.5 w-3.5" />
                  Real-World Repository Scenarios
                </div>
                <div className="space-y-2">
                  {debrief.realWorldScenarios.map((sc, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-[#413044] bg-[#151019]/90 p-2.5"
                    >
                      <div className="font-semibold text-[#F2EDE8]">{sc.title}</div>
                      <p className="mt-1 leading-relaxed text-[#B8AAB8]">{sc.context}</p>
                      <p className="mt-1.5 text-[11px] text-[#E7CBA8]">
                        <span className="font-semibold">Prevention:</span> {sc.prevention}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {docs && docs.length > 0 && (
                <div>
                  <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#B8AAB8]">
                    Reference Documentation
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {docs.map((d, idx) => (
                      <a
                        key={idx}
                        href={d.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-[#413044] bg-[#151019] px-2.5 py-1 text-[11px] text-[#E7CBA8] hover:border-[#FF6B67]"
                      >
                        {d.title}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
