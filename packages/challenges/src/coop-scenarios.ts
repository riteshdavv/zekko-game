import type { ChallengeFile } from '@zekko/shared';

export interface CoopScenario {
  id: string;
  title: string;
  description: string;
  timeLimitSeconds: number;
  files: ChallengeFile[];
  testFile: ChallengeFile;
}

export const COOP_SCENARIOS: CoopScenario[] = [
  {
    id: 'coop-telemetry-outage',
    title: 'Orbital Telemetry Outage',
    description: `### Incident Context
Three modules in the telemetry pipeline are failing simultaneously. Claim files with your teammates and restore 100% service health before the deadline:
1. \`src/parser.ts\`: \`parseTelemetryLine\` crashes on extra whitespace and returns \`NaN\` instead of \`null\` for invalid readings.
2. \`src/aggregator.ts\`: \`averageReading\` divides by total array length instead of valid non-null readings.
3. \`src/health.ts\`: \`getServiceStatus\` reports \`HEALTHY\` even when \`average === null\` or \`average > 90\`.`,
    timeLimitSeconds: 600,
    files: [
      {
        path: 'src/parser.ts',
        content: `export function parseTelemetryLine(line: string): number | null {
  const parts = line.split(':');
  return Number(parts[1]);
}
`,
      },
      {
        path: 'src/aggregator.ts',
        content: `export function averageReading(values: Array<number | null>): number | null {
  if (values.length === 0) return null;
  let sum = 0;
  for (const v of values) {
    sum += v ?? 0;
  }
  return sum / values.length;
}
`,
      },
      {
        path: 'src/health.ts',
        content: `import { parseTelemetryLine } from './parser';
import { averageReading } from './aggregator';

export function getServiceStatus(lines: string[]): 'HEALTHY' | 'DEGRADED' | 'CRITICAL' {
  const parsed = lines.map(parseTelemetryLine);
  const avg = averageReading(parsed);
  if (avg !== null && avg > 95) return 'CRITICAL';
  return 'HEALTHY';
}
`,
      },
    ],
    testFile: {
      path: 'tests/coop.test.ts',
      content: `import { describe, it, expect } from 'vitest';
import { parseTelemetryLine } from '../src/parser';
import { averageReading } from '../src/aggregator';
import { getServiceStatus } from '../src/health';

describe('Orbital Telemetry Recovery', () => {
  it('parses valid telemetry lines and returns null for invalid ones', () => {
    expect(parseTelemetryLine('temp: 42.5 ')).toBe(42.5);
    expect(parseTelemetryLine('temp:bad')).toBeNull();
    expect(parseTelemetryLine('malformed')).toBeNull();
  });

  it('computes average over non-null readings only', () => {
    expect(averageReading([10, null, 20])).toBe(15);
    expect(averageReading([null, null])).toBeNull();
  });

  it('reports DEGRADED when average is null and CRITICAL when average > 90', () => {
    expect(getServiceStatus(['bad', 'none'])).toBe('DEGRADED');
    expect(getServiceStatus(['temp:92', 'temp:94'])).toBe('CRITICAL');
    expect(getServiceStatus(['temp:40', 'bad', 'temp:60'])).toBe('HEALTHY');
  });
});
`,
    },
  },
];
