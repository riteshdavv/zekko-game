'use client';

import { useState } from 'react';
import { BookOpen, ExternalLink, FileText } from 'lucide-react';
import type { ChallengePublic } from '@zekko/shared';

function renderInlineCode(text: string) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="rounded bg-[#151019] px-1.5 py-0.5 font-mono text-[11px] text-[#E7CBA8]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[#F2EDE8]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedBriefing({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-2 text-xs leading-relaxed text-[#B8AAB8]">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (trimmed.startsWith('### ')) {
          return (
            <h3
              key={i}
              className="pt-1 font-display text-[11px] font-bold uppercase tracking-wider text-[#E7CBA8]"
            >
              {trimmed.slice(4)}
            </h3>
          );
        }
        return <p key={i}>{renderInlineCode(trimmed)}</p>;
      })}
    </div>
  );
}

export function MissionBriefingCard({ challenge }: { challenge: ChallengePublic }) {
  const [tab, setTab] = useState<'briefing' | 'manual'>('briefing');

  return (
    <div className="rounded-xl border border-[#413044] bg-[#302333]/85 p-4">
      <div className="mb-3 flex items-center gap-1 rounded-lg border border-[#413044] bg-[#151019] p-1 text-[11px]">
        <button
          onClick={() => setTab('briefing')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 font-semibold transition ${
            tab === 'briefing'
              ? 'bg-[#FF6B67]/15 text-[#FF6B67] ring-1 ring-[#FF6B67]/35'
              : 'text-[#B8AAB8] hover:text-[#F2EDE8]'
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          Briefing
        </button>
        <button
          onClick={() => setTab('manual')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 font-semibold transition ${
            tab === 'manual'
              ? 'bg-[#E7CBA8]/15 text-[#E7CBA8] ring-1 ring-[#E7CBA8]/35'
              : 'text-[#B8AAB8] hover:text-[#F2EDE8]'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          Field Manual
        </button>
      </div>

      {tab === 'briefing' ? (
        <FormattedBriefing text={challenge.description} />
      ) : (
        <div className="space-y-4 text-xs">
          <div>
            <h3 className="mb-2 font-display text-[11px] font-bold uppercase tracking-wider text-[#E7CBA8]">
              Key Concepts
            </h3>
            <ul className="space-y-1.5 text-[#F2EDE8]">
              {(challenge.concepts ?? []).map((concept, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="text-[#FF6B67]">•</span>
                  <span>{renderInlineCode(concept)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-2 font-display text-[11px] font-bold uppercase tracking-wider text-[#FF6B67]">
              Official Docs & References
            </h3>
            <div className="space-y-2">
              {(challenge.docs ?? []).map((doc, idx) => (
                <a
                  key={idx}
                  href={doc.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-lg border border-[#413044] bg-[#151019]/90 p-2.5 transition hover:border-[#E7CBA8]/50"
                >
                  <div className="flex items-center justify-between gap-2 font-semibold text-[#E7CBA8]">
                    <span>{doc.title}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </div>
                  <p className="mt-1 text-[11px] text-[#B8AAB8]">{doc.summary}</p>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
