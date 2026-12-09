import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { getChallengeById } from '@zekko/challenges';

interface HintRequest {
  challengeId: string;
  level: 1 | 2 | 3 | 4;
  contextMode: 'PRACTICE' | 'CLASSIC_DUEL' | 'COPILOT_DUEL';
  codeContext?: string;
  problemDescription?: string;
}

@Injectable()
export class OrbitService {
  async getHint(req: HintRequest) {
    if (req.contextMode === 'CLASSIC_DUEL') {
      throw new ForbiddenException('ORBIT hints are disabled in Classic Duel mode.');
    }

    if (req.level === 4 && req.contextMode !== 'PRACTICE') {
      throw new ForbiddenException(
        'Full solution explanation is only available in Practice mode or post-match.',
      );
    }

    const challenge = getChallengeById(req.challengeId);

    // Try live LLM if GEMINI_API_KEY or OPENAI_API_KEY is configured and codeContext is provided
    const llmHint = await this.tryLiveLlmHint(
      req.level,
      req.problemDescription ?? challenge?.description ?? '',
      req.codeContext ?? '',
    );

    if (llmHint) {
      return {
        companion: 'ORBIT (Live AI)',
        level: req.level,
        message: llmHint,
      };
    }

    if (!challenge) {
      throw new NotFoundException(
        `Challenge ${req.challengeId} has no curated hints (set GEMINI_API_KEY or OPENAI_API_KEY for live ORBIT hints).`,
      );
    }

    const hintMap: Record<1 | 2 | 3 | 4, string> = {
      1: challenge.hints.level1,
      2: challenge.hints.level2,
      3: challenge.hints.level3,
      4: challenge.hints.solutionExplanation,
    };

    return {
      companion: 'ORBIT',
      level: req.level,
      message: hintMap[req.level],
    };
  }

  private async tryLiveLlmHint(
    level: 1 | 2 | 3 | 4,
    description: string,
    codeContext: string,
  ): Promise<string | null> {
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const openaiKey = process.env.OPENAI_API_KEY?.trim();
    if (!geminiKey && !openaiKey) return null;
    if (!codeContext.trim()) return null;

    const levelInstruction =
      level === 1
        ? 'Give a brief 1-2 sentence conceptual nudge without revealing the exact line or code fix.'
        : level === 2
          ? 'Point out the specific function or section of code that has the bug, in 2 sentences, without writing the full fix.'
          : level === 3
            ? 'Give a specific debugging clue explaining what is wrong and what needs to change, without pasting the full solution.'
            : 'Explain the complete root cause and the clean fix concisely.';

    const prompt = `You are ORBIT, an onboard AI debugging companion in Zekko.
${levelInstruction}

Mission description:
${description.slice(0, 1200)}

Current code:
\`\`\`ts
${codeContext.slice(0, 3000)}
\`\`\``;

    try {
      if (geminiKey) {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
            }),
          },
        );
        if (res.ok) {
          const data = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (text) return text;
        }
      }

      if (openaiKey) {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 220,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const text = data.choices?.[0]?.message?.content?.trim();
          if (text) return text;
        }
      }
    } catch {
      // Fall back to curated hints on transient network errors
    }

    return null;
  }
}
