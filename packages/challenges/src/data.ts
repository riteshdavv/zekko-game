import type { ChallengeFull } from '@zekko/shared';

export const CURATED_CHALLENGES: ChallengeFull[] = [
  {
    id: 'ch-broken-promise',
    slug: 'broken-promise',
    title: 'Broken Promise',
    subtitle: 'Async API client returns undefined on failure',
    difficulty: 'INTERMEDIATE',
    language: 'typescript',
    sector: 'Nebula Relay',
    order: 1,
    xpReward: 150,
    timeLimitSeconds: 600,
    description: `### Mission Briefing
The telemetry relay's \`fetchUser\` helper is dropping errors and returning \`undefined\` when an upstream API request fails, and it also forgets to \`await\` the JSON payload before returning the user's name.

### Requirements
1. \`fetchUser(id, fetcher)\` must return \`{ ok: true, name: string }\` when \`fetcher(id)\` resolves with \`{ ok: true, json: async () => ({ name }) }\`.
2. When \`ok\` is \`false\`, return \`{ ok: false, error: 'HTTP_ERROR', status }\` instead of \`undefined\`.
3. When \`fetcher(id)\` rejects or throws, catch it and return \`{ ok: false, error: 'NETWORK_ERROR', message }\`.
4. Reject empty/whitespace \`id\` values immediately with \`{ ok: false, error: 'INVALID_ID' }\` without calling \`fetcher\`.`,
    concepts: [
      'fetch() only rejects on network failures, not HTTP 4xx/5xx — always check response.ok.',
      'Awaiting both the response promise and response.json() inside try/catch ensures async rejections are caught.',
      'Discriminated union return types ({ ok: true, ... } | { ok: false, ... }) prevent silent undefined returns.',
    ],
    docs: [
      {
        title: 'MDN: Using the Fetch API (Checking Response.ok)',
        url: 'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#checking_that_the_fetch_was_successful',
        summary: 'Why fetch() does not reject on HTTP error statuses and how to handle !response.ok.',
      },
      {
        title: 'TypeScript Handbook: Narrowing Discriminated Unions',
        url: 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions',
        summary: 'Modeling success and error branches with a shared literal discriminant (`ok`).',
      },
    ],
    files: [
      {
        path: 'src/solution.ts',
        content: `export interface ApiResponse {
  ok: boolean;
  status: number;
  json: () => Promise<{ name?: string }>;
}

export type Fetcher = (id: string) => Promise<ApiResponse>;

export type FetchUserResult =
  | { ok: true; name: string }
  | { ok: false; error: 'HTTP_ERROR'; status: number }
  | { ok: false; error: 'NETWORK_ERROR'; message: string }
  | { ok: false; error: 'INVALID_ID' };

export async function fetchUser(
  id: string,
  fetcher: Fetcher,
): Promise<FetchUserResult> {
  try {
    const res = fetcher(id) as unknown as ApiResponse;
    if (!res.ok) {
      return undefined as unknown as FetchUserResult;
    }
    const data = res.json() as unknown as { name?: string };
    return { ok: true, name: data.name ?? 'Unknown' };
  } catch (err) {
    return {
      ok: false,
      error: 'NETWORK_ERROR',
      message: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}
`,
      },
    ],
    publicTests: {
      path: 'tests/public.test.ts',
      content: `import { describe, it, expect, vi } from 'vitest';
import { fetchUser } from '../src/solution';

describe('fetchUser (public)', () => {
  it('returns user name on successful response', async () => {
    const fetcher = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ name: 'Nova' }),
    }));
    const result = await fetchUser('pilot-1', fetcher);
    expect(result).toEqual({ ok: true, name: 'Nova' });
  });

  it('returns HTTP_ERROR when response is not ok', async () => {
    const fetcher = vi.fn(async () => ({
      ok: false,
      status: 503,
      json: async () => ({}),
    }));
    const result = await fetchUser('pilot-1', fetcher);
    expect(result).toEqual({ ok: false, error: 'HTTP_ERROR', status: 503 });
  });

  it('catches rejected fetcher calls as NETWORK_ERROR', async () => {
    const fetcher = vi.fn(async () => {
      throw new Error('ECONNREFUSED');
    });
    const result = await fetchUser('pilot-1', fetcher);
    expect(result).toEqual({
      ok: false,
      error: 'NETWORK_ERROR',
      message: 'ECONNREFUSED',
    });
  });
});
`,
    },
    hiddenTests: {
      path: 'tests/hidden.test.ts',
      content: `import { describe, it, expect, vi } from 'vitest';
import { fetchUser } from '../src/solution';

describe('fetchUser (hidden)', () => {
  it('returns INVALID_ID for empty or whitespace id without calling fetcher', async () => {
    const fetcher = vi.fn();
    expect(await fetchUser('   ', fetcher)).toEqual({ ok: false, error: 'INVALID_ID' });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('falls back to Unknown if json payload omits name', async () => {
    const fetcher = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({}),
    }));
    expect(await fetchUser('pilot-9', fetcher)).toEqual({ ok: true, name: 'Unknown' });
  });
});
`,
    },
    referenceSolution: `export interface ApiResponse {
  ok: boolean;
  status: number;
  json: () => Promise<{ name?: string }>;
}

export type Fetcher = (id: string) => Promise<ApiResponse>;

export type FetchUserResult =
  | { ok: true; name: string }
  | { ok: false; error: 'HTTP_ERROR'; status: number }
  | { ok: false; error: 'NETWORK_ERROR'; message: string }
  | { ok: false; error: 'INVALID_ID' };

export async function fetchUser(
  id: string,
  fetcher: Fetcher,
): Promise<FetchUserResult> {
  if (!id || !id.trim()) {
    return { ok: false, error: 'INVALID_ID' };
  }
  try {
    const res = await fetcher(id);
    if (!res.ok) {
      return { ok: false, error: 'HTTP_ERROR', status: res.status };
    }
    const data = await res.json();
    return { ok: true, name: data.name ?? 'Unknown' };
  } catch (err) {
    return {
      ok: false,
      error: 'NETWORK_ERROR',
      message: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}
`,
    hints: {
      level1: 'Look closely at how asynchronous calls are handled inside `fetchUser` and what happens when `!res.ok`.',
      level2: 'Check lines 20–26 in `src/solution.ts`: `fetcher(id)` and `res.json()` are missing `await`, and `!res.ok` returns `undefined`.',
      level3: 'Validate `id.trim()` at the top, `await fetcher(id)`, return `{ ok: false, error: "HTTP_ERROR", status: res.status }`, and `await res.json()`.',
      solutionExplanation: 'Both `fetcher(id)` and `res.json()` return Promises that must be awaited. Without `await`, `res.ok` is checked on a Promise object (truthy!) and `try/catch` never catches async rejections.',
    },
    debrief: {
      codeBreakdown: [
        {
          section: 'Input guard (`!id || !id.trim()`)',
          explanation: 'Fails fast before touching the network, avoiding wasted HTTP calls and preventing malformed URL paths.',
        },
        {
          section: '`const res = await fetcher(id)` & `await res.json()`',
          explanation: 'Without `await`, `res` is a Promise object (where `res.ok` is `undefined`, falsy!) and `try/catch` cannot catch rejected promises.',
        },
        {
          section: '`if (!res.ok)` branch',
          explanation: 'Returns a typed `{ ok: false, error: "HTTP_ERROR", status: res.status }` object instead of `undefined`, preserving the discriminated union contract.',
        },
      ],
      realWorldScenarios: [
        {
          title: 'Microservice API Wrappers & SDKs',
          context: 'In Node/Next.js BFFs, forgetting `await` or returning `undefined` on `!res.ok` causes downstream `Cannot read properties of undefined` crashes in production.',
          prevention: 'Enable `@typescript-eslint/no-floating-promises` and return discriminated Result types instead of throwing or returning `undefined`.',
        },
      ],
    },
  },
  {
    id: 'ch-thruster-sort',
    slug: 'thruster-sort',
    title: 'Thruster Calibration',
    subtitle: 'Incorrect numeric sorting mutates caller array',
    difficulty: 'EASY',
    language: 'typescript',
    sector: 'Orbital Dock',
    order: 2,
    xpReward: 100,
    timeLimitSeconds: 420,
    description: `### Mission Briefing
The thruster calibration module sorts power levels lexicographically (so \`100\` comes before \`20\`) and mutates the input array in place.

### Requirements
1. \`sortPowerLevels(levels)\` must return a **new** array sorted in ascending numeric order.
2. Do **not** mutate the original \`levels\` array.
3. Filter out \`NaN\` or non-finite values before sorting.`,
    concepts: [
      'Array.prototype.sort() converts values to strings and sorts in UTF-16 code unit order unless given a comparator.',
      'Array.prototype.sort() mutates the array in place — copy or filter first to keep functions pure.',
      'Number.isFinite(n) excludes NaN, Infinity, and -Infinity in a single check.',
    ],
    docs: [
      {
        title: 'MDN: Array.prototype.sort()',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort',
        summary: 'Why default sort() is lexicographic and how numeric comparators `(a, b) => a - b` work.',
      },
      {
        title: 'MDN: Number.isFinite()',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite',
        summary: 'Safely filtering out NaN and +/-Infinity without type coercion.',
      },
    ],
    files: [
      {
        path: 'src/solution.ts',
        content: `export function sortPowerLevels(levels: number[]): number[] {
  return levels.sort();
}
`,
      },
    ],
    publicTests: {
      path: 'tests/public.test.ts',
      content: `import { describe, it, expect } from 'vitest';
import { sortPowerLevels } from '../src/solution';

describe('sortPowerLevels (public)', () => {
  it('sorts numbers numerically in ascending order', () => {
    expect(sortPowerLevels([100, 20, 5, 42])).toEqual([5, 20, 42, 100]);
  });

  it('does not mutate the original array', () => {
    const input = [30, 10, 20];
    const result = sortPowerLevels(input);
    expect(result).toEqual([10, 20, 30]);
    expect(input).toEqual([30, 10, 20]);
  });
});
`,
    },
    hiddenTests: {
      path: 'tests/hidden.test.ts',
      content: `import { describe, it, expect } from 'vitest';
import { sortPowerLevels } from '../src/solution';

describe('sortPowerLevels (hidden)', () => {
  it('handles negative numbers and decimals', () => {
    expect(sortPowerLevels([-5, 1.5, -10, 0])).toEqual([-10, -5, 0, 1.5]);
  });

  it('filters out NaN and Infinity', () => {
    expect(sortPowerLevels([10, NaN, Infinity, 2, -Infinity])).toEqual([2, 10]);
  });
});
`,
    },
    referenceSolution: `export function sortPowerLevels(levels: number[]): number[] {
  return levels
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => a - b);
}
`,
    hints: {
      level1: '`Array.prototype.sort()` converts elements to strings by default and sorts in place.',
      level2: 'Use `.filter(Number.isFinite)` to create a new clean array, then pass a numeric comparator to `.sort(...)`.',
      level3: '`levels.filter((n) => Number.isFinite(n)).sort((a, b) => a - b)`',
      solutionExplanation: 'JavaScript `Array.sort()` without a comparator sorts UTF-16 code units (`"100" < "20"`) and mutates the array. Filtering first creates a shallow copy and removes `NaN`/`Infinity`.',
    },
    debrief: {
      codeBreakdown: [
        {
          section: '`.filter((n) => Number.isFinite(n))`',
          explanation: 'Creates a brand-new array (preserving immutability) while removing `NaN`, `Infinity`, and `-Infinity` that would break numeric ordering.',
        },
        {
          section: '`.sort((a, b) => a - b)`',
          explanation: 'Provides an explicit numeric comparator so `20` sorts before `100` instead of comparing `"100" < "20"` as strings.',
        },
      ],
      realWorldScenarios: [
        {
          title: 'React / Redux State Mutation Bugs',
          context: 'Calling `items.sort()` directly on a prop or state array mutates it in place and causes React to skip re-renders or corrupt sibling components.',
          prevention: 'Use `.toSorted((a, b) => a - b)` (ES2023) or copy via `[...items].sort(...)` / `.filter(...)` first.',
        },
      ],
    },
  },
  {
    id: 'ch-rate-limiter',
    slug: 'rate-limiter',
    title: 'Warp Gate Limiter',
    subtitle: 'Sliding-window rate limiter leaks expired timestamps',
    difficulty: 'INTERMEDIATE',
    language: 'typescript',
    sector: 'Hyperion Belt',
    order: 3,
    xpReward: 160,
    timeLimitSeconds: 600,
    description: `### Mission Briefing
The Warp Gate rate limiter is supposed to allow at most \`maxRequests\` per \`windowMs\` using a sliding window, but it currently blocks pilots forever once they hit the limit and counts rejected attempts toward the window.

### Requirements
1. \`allowRequest(pilotId, nowMs)\` returns \`true\` if the pilot has fewer than \`maxRequests\` recorded timestamps within \`(nowMs - windowMs, nowMs]\`.
2. Expired timestamps (\`ts <= nowMs - windowMs\`) must be evicted.
3. Rejected requests must **not** be recorded in the window.`,
    concepts: [
      'Sliding-window rate limiting tracks per-key timestamps within `(nowMs - windowMs, nowMs]`.',
      'Always evict expired timestamps before checking capacity so stale hits do not block new traffic.',
      'Only record a timestamp after the request is accepted; recording rejected attempts extends the lockout.',
    ],
    docs: [
      {
        title: 'MDN: Map',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map',
        summary: 'Using Map<string, number[]> for isolated per-client state.',
      },
      {
        title: 'Cloudflare Docs: Rate Limiting Best Practices',
        url: 'https://developers.cloudflare.com/waf/rate-limiting-rules/',
        summary: 'How sliding-window counters prevent burst abuse at window boundaries.',
      },
    ],
    files: [
      {
        path: 'src/solution.ts',
        content: `export class SlidingWindowLimiter {
  private hits = new Map<string, number[]>();

  constructor(
    private readonly maxRequests: number,
    private readonly windowMs: number,
  ) {}

  allowRequest(pilotId: string, nowMs: number): boolean {
    const list = this.hits.get(pilotId) ?? [];
    list.push(nowMs);
    this.hits.set(pilotId, list);
    return list.length <= this.maxRequests;
  }
}
`,
      },
    ],
    publicTests: {
      path: 'tests/public.test.ts',
      content: `import { describe, it, expect } from 'vitest';
import { SlidingWindowLimiter } from '../src/solution';

describe('SlidingWindowLimiter (public)', () => {
  it('allows up to maxRequests within the window and blocks excess', () => {
    const limiter = new SlidingWindowLimiter(2, 1000);
    expect(limiter.allowRequest('p1', 100)).toBe(true);
    expect(limiter.allowRequest('p1', 200)).toBe(true);
    expect(limiter.allowRequest('p1', 300)).toBe(false);
  });

  it('allows requests again after the window expires', () => {
    const limiter = new SlidingWindowLimiter(2, 1000);
    expect(limiter.allowRequest('p1', 100)).toBe(true);
    expect(limiter.allowRequest('p1', 200)).toBe(true);
    expect(limiter.allowRequest('p1', 1100)).toBe(true);
  });
});
`,
    },
    hiddenTests: {
      path: 'tests/hidden.test.ts',
      content: `import { describe, it, expect } from 'vitest';
import { SlidingWindowLimiter } from '../src/solution';

describe('SlidingWindowLimiter (hidden)', () => {
  it('does not record rejected requests in the window', () => {
    const limiter = new SlidingWindowLimiter(1, 1000);
    expect(limiter.allowRequest('p1', 100)).toBe(true);
    expect(limiter.allowRequest('p1', 500)).toBe(false);
    expect(limiter.allowRequest('p1', 1100)).toBe(true);
  });

  it('tracks pilots independently', () => {
    const limiter = new SlidingWindowLimiter(1, 1000);
    expect(limiter.allowRequest('p1', 100)).toBe(true);
    expect(limiter.allowRequest('p2', 100)).toBe(true);
  });
});
`,
    },
    referenceSolution: `export class SlidingWindowLimiter {
  private hits = new Map<string, number[]>();

  constructor(
    private readonly maxRequests: number,
    private readonly windowMs: number,
  ) {}

  allowRequest(pilotId: string, nowMs: number): boolean {
    const cutoff = nowMs - this.windowMs;
    const active = (this.hits.get(pilotId) ?? []).filter((ts) => ts > cutoff);
    if (active.length >= this.maxRequests) {
      this.hits.set(pilotId, active);
      return false;
    }
    active.push(nowMs);
    this.hits.set(pilotId, active);
    return true;
  }
}
`,
    hints: {
      level1: 'Evict old timestamps before checking the count, and only push `nowMs` when the request is allowed.',
      level2: 'In `allowRequest`, filter `list` to keep only timestamps `> nowMs - this.windowMs`.',
      level3: 'If `active.length >= this.maxRequests`, save `active` and return `false` without pushing `nowMs`.',
      solutionExplanation: 'Filtering out timestamps `<= nowMs - windowMs` before checking `active.length >= maxRequests` ensures expired hits do not block new requests and rejected hits do not extend the block.',
    },
    debrief: {
      codeBreakdown: [
        {
          section: '`const cutoff = nowMs - this.windowMs` & `.filter(ts => ts > cutoff)`',
          explanation: 'Evicts expired timestamps before evaluating the limit, keeping memory bounded and freeing capacity as the window slides.',
        },
        {
          section: 'Early return `false` before `active.push(nowMs)`',
          explanation: 'Ensures blocked requests do not count against the user’s quota in the next window.',
        },
      ],
      realWorldScenarios: [
        {
          title: 'API Gateways & Auth Brute-Force Protection',
          context: 'In Express/NestJS/Redis rate limiters (like `rate-limiter-flexible`), counting rejected 429 requests toward the sliding window can lock legitimate users out indefinitely if a client retries.',
          prevention: 'Evaluate and prune the window first; only increment or push on allowed requests.',
        },
      ],
    },
  },
  {
    id: 'ch-jwt-expiry',
    slug: 'jwt-expiry',
    title: 'Broken Beacon Token',
    subtitle: 'Token validator ignores expiration and algorithm mismatch',
    difficulty: 'HARD',
    language: 'typescript',
    sector: 'Cipher Void',
    order: 4,
    xpReward: 220,
    timeLimitSeconds: 600,
    description: `### Mission Briefing
Our docking beacon parses signed base64url JSON tokens (\`header.payload.signature\`), but it accepts expired tokens, \`alg: "none"\`, and fails to verify the HMAC-SHA256 signature.

### Requirements
1. \`verifyBeaconToken(token, secret, nowSec)\` must reject malformed tokens (not 3 parts), \`alg !== 'HS256'\`, or invalid signatures.
2. Compare signatures using \`crypto.timingSafeEqual\`.
3. Reject tokens where \`payload.exp <= nowSec\` or \`typeof payload.exp !== 'number'\`.
4. Return \`{ valid: true, sub: string }\` on success, or \`{ valid: false, reason: string }\` on failure.`,
    concepts: [
      'Never trust the JWT header `alg` field blindly — explicitly require `header.alg === "HS256"` to block `alg: "none"` bypasses.',
      'Use `crypto.createHmac("sha256", secret).update(h + "." + p).digest()` to verify the signature.',
      'Use `crypto.timingSafeEqual(actual, expected)` (after checking equal Buffer lengths) to prevent timing side-channel attacks.',
      'Always validate `typeof payload.exp === "number"` and `payload.exp > nowSec`.',
    ],
    docs: [
      {
        title: 'Node.js Docs: crypto.timingSafeEqual()',
        url: 'https://nodejs.org/api/crypto.html#cryptotimingsafeequala-b',
        summary: 'Constant-time Buffer comparison and why lengths must match before calling it.',
      },
      {
        title: 'Node.js Docs: crypto.createHmac()',
        url: 'https://nodejs.org/api/crypto.html#cryptocreatehmacalgorithm-key-options',
        summary: 'Computing HMAC-SHA256 digests in Node.js.',
      },
      {
        title: 'OWASP JWT Cheat Sheet (alg: none & Expiration)',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_for_Java_Cheat_Sheet.html',
        summary: 'Why trusting unverified token headers or missing `exp` leads to authentication bypasses.',
      },
    ],
    files: [
      {
        path: 'src/solution.ts',
        content: `import crypto from 'node:crypto';

export type VerifyResult =
  | { valid: true; sub: string }
  | { valid: false; reason: string };

function b64urlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

export function verifyBeaconToken(
  token: string,
  secret: string,
  nowSec: number,
): VerifyResult {
  try {
    const parts = token.split('.');
    const payload = JSON.parse(b64urlDecode(parts[1])) as { sub?: string; exp?: number };
    if (!payload.sub) {
      return { valid: false, reason: 'MISSING_SUB' };
    }
    return { valid: true, sub: payload.sub };
  } catch {
    return { valid: false, reason: 'MALFORMED' };
  }
}
`,
      },
    ],
    publicTests: {
      path: 'tests/public.test.ts',
      content: `import crypto from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { verifyBeaconToken } from '../src/solution';

function sign(header: object, payload: object, secret: string): string {
  const h = Buffer.from(JSON.stringify(header)).toString('base64url');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(\`\${h}.\${p}\`).digest('base64url');
  return \`\${h}.\${p}.\${sig}\`;
}

describe('verifyBeaconToken (public)', () => {
  const secret = 'zekko-secret';

  it('accepts a valid HS256 token before exp', () => {
    const tok = sign({ alg: 'HS256', typ: 'JWT' }, { sub: 'pilot-7', exp: 2000 }, secret);
    expect(verifyBeaconToken(tok, secret, 1500)).toEqual({ valid: true, sub: 'pilot-7' });
  });

  it('rejects expired tokens', () => {
    const tok = sign({ alg: 'HS256', typ: 'JWT' }, { sub: 'pilot-7', exp: 1000 }, secret);
    const res = verifyBeaconToken(tok, secret, 1000);
    expect(res.valid).toBe(false);
  });

  it('rejects tampered signatures', () => {
    const tok = sign({ alg: 'HS256', typ: 'JWT' }, { sub: 'pilot-7', exp: 2000 }, 'wrong');
    const res = verifyBeaconToken(tok, secret, 1500);
    expect(res.valid).toBe(false);
  });
});
`,
    },
    hiddenTests: {
      path: 'tests/hidden.test.ts',
      content: `import crypto from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { verifyBeaconToken } from '../src/solution';

function sign(header: object, payload: object, secret: string): string {
  const h = Buffer.from(JSON.stringify(header)).toString('base64url');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(\`\${h}.\${p}\`).digest('base64url');
  return \`\${h}.\${p}.\${sig}\`;
}

describe('verifyBeaconToken (hidden)', () => {
  it('rejects alg: none tokens', () => {
    const tok = sign({ alg: 'none' }, { sub: 'admin', exp: 9999 }, 's');
    expect(verifyBeaconToken(tok, 's', 100).valid).toBe(false);
  });

  it('rejects tokens missing exp', () => {
    const tok = sign({ alg: 'HS256' }, { sub: 'admin' }, 's');
    expect(verifyBeaconToken(tok, 's', 100).valid).toBe(false);
  });
});
`,
    },
    referenceSolution: `import crypto from 'node:crypto';

export type VerifyResult =
  | { valid: true; sub: string }
  | { valid: false; reason: string };

function b64urlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

export function verifyBeaconToken(
  token: string,
  secret: string,
  nowSec: number,
): VerifyResult {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return { valid: false, reason: 'MALFORMED' };
    }
    const [h, p, sig] = parts;
    const header = JSON.parse(b64urlDecode(h)) as { alg?: string };
    if (header.alg !== 'HS256') {
      return { valid: false, reason: 'INVALID_ALG' };
    }
    const expected = crypto
      .createHmac('sha256', secret)
      .update(\`\${h}.\${p}\`)
      .digest();
    const actual = Buffer.from(sig, 'base64url');
    if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) {
      return { valid: false, reason: 'INVALID_SIGNATURE' };
    }
    const payload = JSON.parse(b64urlDecode(p)) as { sub?: string; exp?: number };
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
      return { valid: false, reason: 'EXPIRED' };
    }
    if (!payload.sub) {
      return { valid: false, reason: 'MISSING_SUB' };
    }
    return { valid: true, sub: payload.sub };
  } catch {
    return { valid: false, reason: 'MALFORMED' };
  }
}
`,
    hints: {
      level1: 'Verify the token structure, `header.alg`, HMAC-SHA256 signature, and `payload.exp` before trusting `payload.sub`.',
      level2: 'Compute `crypto.createHmac("sha256", secret).update(h + "." + p).digest()` and compare with `Buffer.from(sig, "base64url")`.',
      level3: 'Check `actual.length === expected.length` before `crypto.timingSafeEqual(actual, expected)` to avoid length-mismatch throws, and verify `typeof payload.exp === "number" && payload.exp > nowSec`.',
      solutionExplanation: 'JWT validation must enforce `parts.length === 3`, strict `alg === "HS256"`, constant-time HMAC signature verification, and numeric `exp > nowSec`.',
    },
    debrief: {
      codeBreakdown: [
        {
          section: '`if (header.alg !== "HS256")`',
          explanation: 'Prevents the classic `alg: "none"` attack where an attacker strips the signature and sets `alg` to `"none"`.',
        },
        {
          section: '`crypto.createHmac("sha256", secret).update(`${h}.${p}`).digest()` + `timingSafeEqual`',
          explanation: 'Recomputes the expected signature over the raw base64url header+payload and compares bytes in constant time to avoid timing leaks.',
        },
        {
          section: '`typeof payload.exp !== "number" || payload.exp <= nowSec`',
          explanation: 'Rejects both expired tokens and tokens that omit `exp` altogether.',
        },
      ],
      realWorldScenarios: [
        {
          title: 'CVE-2015-9235 & Production Auth Middleware Bypasses',
          context: 'Early JWT libraries accepted `alg: "none"` or confused RS256 public keys with HS256 secrets, letting attackers forge admin tokens.',
          prevention: 'Use battle-tested libraries (`jose`, `jsonwebtoken`) with an explicit `algorithms: ["HS256"]` allowlist and required `exp` claims.',
        },
      ],
    },
  },
  {
    id: 'ch-deep-merge',
    slug: 'deep-merge',
    title: 'Telemetry Config Merge',
    subtitle: 'Deep merge overwrites nested objects and is vulnerable to prototype pollution',
    difficulty: 'INTERMEDIATE',
    language: 'typescript',
    sector: 'Orbital Dock',
    order: 5,
    xpReward: 150,
    timeLimitSeconds: 540,
    description: `### Mission Briefing
\`mergeConfig(base, override)\` is used to apply ship telemetry overrides, but it shallow-overwrites nested objects instead of merging them recursively, and it doesn't guard against \`__proto__\` / \`constructor\` keys.

### Requirements
1. Recursively merge plain objects without mutating \`base\` or \`override\`.
2. Arrays and primitives in \`override\` replace those in \`base\`.
3. Ignore dangerous keys: \`__proto__\`, \`constructor\`, \`prototype\`.`,
    concepts: [
      'Object spread (`{ ...base, ...override }`) is shallow and overwrites nested objects instead of merging them.',
      'Arrays should be treated as leaf values (`!Array.isArray(val)`), not plain objects.',
      'Copying untrusted keys like `__proto__` or `constructor` can trigger Prototype Pollution.',
    ],
    docs: [
      {
        title: 'MDN: Object.entries()',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/entries',
        summary: 'Iterating over own enumerable string-keyed properties safely.',
      },
      {
        title: 'OWASP: Prototype Pollution Prevention',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Prototype_Pollution_Prevention_Cheat_Sheet.html',
        summary: 'Why `__proto__`, `constructor`, and `prototype` must be blocked in recursive merge utilities.',
      },
    ],
    files: [
      {
        path: 'src/solution.ts',
        content: `export function mergeConfig<T extends Record<string, unknown>>(
  base: T,
  override: Record<string, unknown>,
): T {
  return { ...base, ...override } as T;
}
`,
      },
    ],
    publicTests: {
      path: 'tests/public.test.ts',
      content: `import { describe, it, expect } from 'vitest';
import { mergeConfig } from '../src/solution';

describe('mergeConfig (public)', () => {
  it('merges nested plain objects without mutating inputs', () => {
    const base = { engine: { thrust: 50, cooling: true }, name: 'MK-1' };
    const override = { engine: { thrust: 90 } };
    expect(mergeConfig(base, override)).toEqual({
      engine: { thrust: 90, cooling: true },
      name: 'MK-1',
    });
    expect(base.engine.thrust).toBe(50);
  });

  it('replaces arrays rather than merging indices', () => {
    const base = { tags: ['a', 'b'] };
    expect(mergeConfig(base, { tags: ['c'] })).toEqual({ tags: ['c'] });
  });
});
`,
    },
    hiddenTests: {
      path: 'tests/hidden.test.ts',
      content: `import { describe, it, expect } from 'vitest';
import { mergeConfig } from '../src/solution';

describe('mergeConfig (hidden)', () => {
  it('ignores __proto__ and constructor keys', () => {
    const payload = JSON.parse('{"__proto__":{"polluted":true},"safe":1}');
    const res = mergeConfig({ safe: 0 }, payload) as Record<string, unknown>;
    expect(res.safe).toBe(1);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});
`,
    },
    referenceSolution: `const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

export function mergeConfig<T extends Record<string, unknown>>(
  base: T,
  override: Record<string, unknown>,
): T {
  const result: Record<string, unknown> = { ...base };
  for (const [key, val] of Object.entries(override)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    const existing = result[key];
    if (isPlainObject(existing) && isPlainObject(val)) {
      result[key] = mergeConfig(existing, val);
    } else {
      result[key] = val;
    }
  }
  return result as T;
}
`,
    hints: {
      level1: 'Spread syntax `{ ...base, ...override }` only performs a shallow copy.',
      level2: 'Iterate over `Object.entries(override)`, recurse when both `result[key]` and `val` are plain objects, and skip forbidden prototype keys.',
      level3: 'Guard against `"__proto__"`, `"constructor"`, and `"prototype"`, and check `!Array.isArray(val)` in your plain-object helper.',
      solutionExplanation: 'Recursive merging preserves sibling keys in nested objects while replacing arrays/primitives, and a key allowlist/denylist prevents prototype pollution.',
    },
    debrief: {
      codeBreakdown: [
        {
          section: '`FORBIDDEN_KEYS.has(key)` guard',
          explanation: 'Skips `__proto__`, `constructor`, and `prototype` so JSON payloads cannot mutate `Object.prototype`.',
        },
        {
          section: '`isPlainObject(existing) && isPlainObject(val)`',
          explanation: 'Recurses only when both sides are non-null, non-array objects; arrays and primitives replace cleanly.',
        },
      ],
      realWorldScenarios: [
        {
          title: 'Lodash `_.merge` & Config Loader CVEs',
          context: 'Numerous Node.js CVEs (e.g., `lodash.merge`, `hoek`) stemmed from recursive merge helpers accepting `__proto__` from user JSON bodies.',
          prevention: 'Filter dangerous keys or use `Object.create(null)` / `Map` for untrusted dynamic dictionaries.',
        },
      ],
    },
  },
  {
    id: 'ch-lru-cache',
    slug: 'lru-cache',
    title: 'Star-Chart LRU Cache',
    subtitle: 'Eviction removes newest item instead of least-recently-used',
    difficulty: 'INTERMEDIATE',
    language: 'typescript',
    sector: 'Hyperion Belt',
    order: 6,
    xpReward: 170,
    timeLimitSeconds: 600,
    description: `### Mission Briefing
The navigation cache is supposed to evict the **least recently used** sector when at capacity, but \`get\` doesn't refresh recency and \`set\` evicts the wrong entry.

### Requirements
1. \`get(key)\` returns the value (or \`undefined\`) and marks the key as most recently used.
2. \`set(key, value)\` inserts or updates the key as most recently used.
3. When capacity is exceeded, evict the least recently used key.`,
    concepts: [
      'JavaScript `Map` preserves insertion order: the first key (`map.keys().next().value`) is the oldest.',
      'Deleting and re-inserting an existing key moves it to the end (most recently used) in O(1) time.',
      'Both `get(key)` and `set(key, val)` must refresh recency.',
    ],
    docs: [
      {
        title: 'MDN: Map Iteration Order',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map#description',
        summary: 'How Map guarantees insertion-order iteration for O(1) LRU eviction.',
      },
    ],
    files: [
      {
        path: 'src/solution.ts',
        content: `export class LRUCache<K, V> {
  private map = new Map<K, V>();

  constructor(private readonly capacity: number) {}

  get(key: K): V | undefined {
    return this.map.get(key);
  }

  set(key: K, value: V): void {
    this.map.set(key, value);
    if (this.map.size > this.capacity) {
      const keys = Array.from(this.map.keys());
      this.map.delete(keys[keys.length - 1]);
    }
  }
}
`,
      },
    ],
    publicTests: {
      path: 'tests/public.test.ts',
      content: `import { describe, it, expect } from 'vitest';
import { LRUCache } from '../src/solution';

describe('LRUCache (public)', () => {
  it('evicts the least recently used key', () => {
    const cache = new LRUCache<string, number>(2);
    cache.set('a', 1);
    cache.set('b', 2);
    expect(cache.get('a')).toBe(1);
    cache.set('c', 3);
    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('a')).toBe(1);
    expect(cache.get('c')).toBe(3);
  });
});
`,
    },
    hiddenTests: {
      path: 'tests/hidden.test.ts',
      content: `import { describe, it, expect } from 'vitest';
import { LRUCache } from '../src/solution';

describe('LRUCache (hidden)', () => {
  it('updates existing key recency on set', () => {
    const cache = new LRUCache<string, number>(2);
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('a', 10);
    cache.set('c', 3);
    expect(cache.get('a')).toBe(10);
    expect(cache.get('b')).toBeUndefined();
  });
});
`,
    },
    referenceSolution: `export class LRUCache<K, V> {
  private map = new Map<K, V>();

  constructor(private readonly capacity: number) {}

  get(key: K): V | undefined {
    if (!this.map.has(key)) return undefined;
    const val = this.map.get(key) as V;
    this.map.delete(key);
    this.map.set(key, val);
    return val;
  }

  set(key: K, value: V): void {
    if (this.map.has(key)) {
      this.map.delete(key);
    }
    this.map.set(key, value);
    if (this.map.size > this.capacity) {
      const oldest = this.map.keys().next().value as K;
      this.map.delete(oldest);
    }
  }
}
`,
    hints: {
      level1: 'JavaScript `Map` preserves insertion order: the first key is the oldest.',
      level2: 'On `get` and `set`, delete the key and re-insert it so it moves to the end (most recent).',
      level3: 'When `this.map.size > this.capacity`, delete `this.map.keys().next().value`.',
      solutionExplanation: 'Deleting and re-inserting in a `Map` moves the entry to the tail in O(1), making `map.keys().next().value` the exact least-recently-used key.',
    },
    debrief: {
      codeBreakdown: [
        {
          section: '`this.map.delete(key); this.map.set(key, val);`',
          explanation: 'Moves the accessed or updated key to the tail of the `Map` so it is marked most-recently-used.',
        },
        {
          section: '`this.map.keys().next().value`',
          explanation: 'Retrieves the head of the `Map` (the oldest untouched key) in O(1) without allocating an array via `Array.from()`.',
        },
      ],
      realWorldScenarios: [
        {
          title: 'In-Memory Caching in Node/TypeScript Services',
          context: 'Libraries like `lru-cache` power DNS, GraphQL, and SSR caches; forgetting to refresh recency on `get()` turns an LRU cache into a FIFO cache and drops hot keys.',
          prevention: 'Test both `get()` recency promotion and `set()` update promotion explicitly.',
        },
      ],
    },
  },
  {
    id: 'ch-event-emitter',
    slug: 'event-emitter',
    title: 'Comms Bus Leak',
    subtitle: 'once() listeners cannot be removed and fire multiple times',
    difficulty: 'EASY',
    language: 'typescript',
    sector: 'Nebula Relay',
    order: 7,
    xpReward: 120,
    timeLimitSeconds: 480,
    description: `### Mission Briefing
The ship's internal event bus has a broken \`once\` method: it registers a normal listener that never unsubscribes, and \`emit\` crashes if a listener unsubscribes itself during emission.

### Requirements
1. \`on(event, fn)\` registers a listener and returns an unsubscribe function.
2. \`once(event, fn)\` fires at most once, then automatically unsubscribes.
3. \`off(event, fn)\` removes \`fn\` even if it was registered via \`once\`.
4. \`emit(event, payload)\` safely invokes listeners even if a listener mutates subscriptions during \`emit\`.`,
    concepts: [
      '`once()` wraps the user callback so it unsubscribes itself before running.',
      'Tagging the wrapper with `_orig` lets `off(event, originalFn)` cancel a `once()` listener before it fires.',
      'Iterating over a shallow snapshot (`[...set]`) prevents skipped or broken listeners if a handler calls `off()` during `emit()`.',
    ],
    docs: [
      {
        title: 'Node.js Docs: EventEmitter.once()',
        url: 'https://nodejs.org/api/events.html#emitteronceeventname-listener',
        summary: 'How Node’s EventEmitter implements one-time listeners and snapshots listeners during emit.',
      },
    ],
    files: [
      {
        path: 'src/solution.ts',
        content: `type Listener<T = unknown> = (payload: T) => void;

export class CommsBus {
  private listeners = new Map<string, Set<Listener>>();

  on<T>(event: string, fn: Listener<T>): () => void {
    const set = this.listeners.get(event) ?? new Set();
    set.add(fn as Listener);
    this.listeners.set(event, set);
    return () => this.off(event, fn);
  }

  once<T>(event: string, fn: Listener<T>): () => void {
    return this.on(event, fn);
  }

  off<T>(event: string, fn: Listener<T>): void {
    this.listeners.get(event)?.delete(fn as Listener);
  }

  emit<T>(event: string, payload: T): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of set) {
      fn(payload);
    }
  }
}
`,
      },
    ],
    publicTests: {
      path: 'tests/public.test.ts',
      content: `import { describe, it, expect, vi } from 'vitest';
import { CommsBus } from '../src/solution';

describe('CommsBus (public)', () => {
  it('fires once() listener only a single time', () => {
    const bus = new CommsBus();
    const fn = vi.fn();
    bus.once('ping', fn);
    bus.emit('ping', 1);
    bus.emit('ping', 2);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith(1);
  });

  it('allows off() to cancel a once() listener before it fires', () => {
    const bus = new CommsBus();
    const fn = vi.fn();
    bus.once('ping', fn);
    bus.off('ping', fn);
    bus.emit('ping', 1);
    expect(fn).not.toHaveBeenCalled();
  });
});
`,
    },
    hiddenTests: {
      path: 'tests/hidden.test.ts',
      content: `import { describe, it, expect, vi } from 'vitest';
import { CommsBus } from '../src/solution';

describe('CommsBus (hidden)', () => {
  it('invokes all current listeners even if one unsubscribes itself', () => {
    const bus = new CommsBus();
    const calls: string[] = [];
    const first = () => {
      calls.push('first');
      bus.off('go', first);
    };
    const second = vi.fn(() => calls.push('second'));
    bus.on('go', first);
    bus.on('go', second);
    bus.emit('go', null);
    expect(calls).toEqual(['first', 'second']);
  });
});
`,
    },
    referenceSolution: `type Listener<T = unknown> = ((payload: T) => void) & { _orig?: Listener<T> };

export class CommsBus {
  private listeners = new Map<string, Set<Listener>>();

  on<T>(event: string, fn: Listener<T>): () => void {
    const set = this.listeners.get(event) ?? new Set();
    set.add(fn as Listener);
    this.listeners.set(event, set);
    return () => this.off(event, fn);
  }

  once<T>(event: string, fn: Listener<T>): () => void {
    const wrapper: Listener<T> = (payload: T) => {
      this.off(event, wrapper);
      fn(payload);
    };
    wrapper._orig = fn;
    return this.on(event, wrapper);
  }

  off<T>(event: string, fn: Listener<T>): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const entry of set) {
      if (entry === fn || entry._orig === fn) {
        set.delete(entry);
      }
    }
  }

  emit<T>(event: string, payload: T): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of [...set]) {
      fn(payload);
    }
  }
}
`,
    hints: {
      level1: '`once` needs a wrapper that calls `off` before invoking `fn`, and `off` needs to recognize that wrapper.',
      level2: 'Attach `_orig = fn` to the wrapper so `off(event, fn)` can find and delete it.',
      level3: 'Snapshot `[...set]` in `emit` so iterating over listeners is safe when a listener removes itself.',
      solutionExplanation: 'Tagging the `once` wrapper with `_orig` allows `off(event, originalFn)` to remove it, and iterating over `[...set]` prevents mutation-during-iteration bugs.',
    },
    debrief: {
      codeBreakdown: [
        {
          section: '`wrapper._orig = fn` & `off()` check',
          explanation: 'Allows callers who only hold a reference to `fn` to cancel a `once()` subscription before it ever fires.',
        },
        {
          section: '`for (const fn of [...set])` in `emit()`',
          explanation: 'Snapshots the active listener list so a `once()` listener unsubscribing itself mid-loop does not interfere with other listeners.',
        },
      ],
      realWorldScenarios: [
        {
          title: 'WebSocket / PubSub Event Buses',
          context: 'In real-time UIs and Socket.IO clients, `once()` listeners that cannot be cancelled with `off()` cause memory leaks and ghost handlers after component unmount.',
          prevention: 'Always return an unsubscribe function or tag `once` wrappers so `off()` can match them.',
        },
      ],
    },
  },
  {
    id: 'ch-retry-backoff',
    slug: 'retry-backoff',
    title: 'Ion Thruster Retry',
    subtitle: 'Retry loop swallows final error and ignores maxAttempts',
    difficulty: 'HARD',
    language: 'typescript',
    sector: 'Cipher Void',
    order: 8,
    xpReward: 240,
    timeLimitSeconds: 600,
    description: `### Mission Briefing
\`retryWithBackoff(task, maxAttempts, baseDelayMs, sleep)\` is supposed to retry a failing async operation with exponential backoff (\`baseDelayMs * 2 ** attemptIndex\`), but it currently runs one too few attempts, sleeps after the final failure, and returns \`undefined\` instead of throwing the last error.

### Requirements
1. Try \`task()\` up to \`maxAttempts\` times (1-based: \`maxAttempts = 3\` means up to 3 calls to \`task\`).
2. Between failed attempts \`i\` (0-indexed) and \`i + 1\`, await \`sleep(baseDelayMs * 2 ** i)\`.
3. Do **not** call \`sleep\` after the final failed attempt or after a successful attempt.
4. If all attempts fail, throw the **last** error thrown by \`task\`.`,
    concepts: [
      'A 0-indexed loop `for (let i = 0; i < maxAttempts; i++)` executes `maxAttempts` total tries.',
      'Exponential backoff doubles the wait on each retry: `baseDelayMs * 2 ** i`.',
      'Only sleep when `i < maxAttempts - 1` so you never waste time sleeping after the final failure.',
      'Store `lastError` and rethrow it after the loop instead of returning `undefined`.',
    ],
    docs: [
      {
        title: 'MDN: Exponentiation (`**`) & Async/Await',
        url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Exponentiation',
        summary: 'Computing exponential backoff delays cleanly with `2 ** i`.',
      },
      {
        title: 'AWS Architecture Blog: Exponential Backoff and Jitter',
        url: 'https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/',
        summary: 'Why production distributed systems use exponential backoff on transient failures.',
      },
    ],
    files: [
      {
        path: 'src/solution.ts',
        content: `export async function retryWithBackoff<T>(
  task: () => Promise<T>,
  maxAttempts: number,
  baseDelayMs: number,
  sleep: (ms: number) => Promise<void>,
): Promise<T> {
  for (let i = 1; i < maxAttempts; i++) {
    try {
      return await task();
    } catch {
      await sleep(baseDelayMs * i);
    }
  }
  return undefined as unknown as T;
}
`,
      },
    ],
    publicTests: {
      path: 'tests/public.test.ts',
      content: `import { describe, it, expect, vi } from 'vitest';
import { retryWithBackoff } from '../src/solution';

describe('retryWithBackoff (public)', () => {
  it('succeeds on retry with exponential backoff', async () => {
    let calls = 0;
    const task = vi.fn(async () => {
      calls++;
      if (calls < 3) throw new Error('flaky');
      return 'ignited';
    });
    const sleep = vi.fn(async () => {});

    const res = await retryWithBackoff(task, 3, 100, sleep);
    expect(res).toBe('ignited');
    expect(task).toHaveBeenCalledTimes(3);
    expect(sleep.mock.calls).toEqual([[100], [200]]);
  });
});
`,
    },
    hiddenTests: {
      path: 'tests/hidden.test.ts',
      content: `import { describe, it, expect, vi } from 'vitest';
import { retryWithBackoff } from '../src/solution';

describe('retryWithBackoff (hidden)', () => {
  it('throws the final error and does not sleep after last attempt', async () => {
    let n = 0;
    const task = vi.fn(async () => {
      n++;
      throw new Error(\`err-\${n}\`);
    });
    const sleep = vi.fn(async () => {});

    await expect(retryWithBackoff(task, 3, 50, sleep)).rejects.toThrow('err-3');
    expect(task).toHaveBeenCalledTimes(3);
    expect(sleep.mock.calls).toEqual([[50], [100]]);
  });
});
`,
    },
    referenceSolution: `export async function retryWithBackoff<T>(
  task: () => Promise<T>,
  maxAttempts: number,
  baseDelayMs: number,
  sleep: (ms: number) => Promise<void>,
): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < maxAttempts; i++) {
    try {
      return await task();
    } catch (err) {
      lastError = err;
      if (i < maxAttempts - 1) {
        await sleep(baseDelayMs * 2 ** i);
      }
    }
  }
  throw lastError;
}
`,
    hints: {
      level1: 'Check the loop bounds (`i = 0; i < maxAttempts`), the backoff formula (`2 ** i`), and what happens when all attempts fail.',
      level2: 'Save the caught error in `lastError`, only call `sleep` when `i < maxAttempts - 1`, and `throw lastError` after the loop.',
      level3: 'Use `await sleep(baseDelayMs * 2 ** i)` inside `if (i < maxAttempts - 1)`.',
      solutionExplanation: 'Starting at `i = 0` gives exact `maxAttempts` tries, `i < maxAttempts - 1` avoids sleeping after the final failure, and rethrowing `lastError` surfaces the actual failure.',
    },
    debrief: {
      codeBreakdown: [
        {
          section: '`for (let i = 0; i < maxAttempts; i++)`',
          explanation: 'Fixes the off-by-one bug where `i = 1; i < maxAttempts` skipped an attempt.',
        },
        {
          section: '`if (i < maxAttempts - 1) await sleep(baseDelayMs * 2 ** i)`',
          explanation: 'Applies true exponential backoff (`100ms`, `200ms`, `400ms`...) and avoids a pointless sleep after the final attempt.',
        },
        {
          section: '`throw lastError`',
          explanation: 'Preserves the original error stack and message when all retries are exhausted instead of silently returning `undefined`.',
        },
      ],
      realWorldScenarios: [
        {
          title: 'HTTP Clients, Webhook Deliveries & DB Connections',
          context: 'Swallowing the final error in a retry helper causes callers to think an operation succeeded with `undefined`, while sleeping after the last attempt adds tail latency to failed requests.',
          prevention: 'Always rethrow `lastError` and guard `sleep()` with `i < maxAttempts - 1`.',
        },
      ],
    },
  },
  {
    id: 'ch-py-mutable-bag',
    slug: 'py-mutable-bag',
    title: 'Orbital Cargo Manifest (Python)',
    subtitle: 'Mutable default argument leaks cargo across independent flights',
    difficulty: 'EASY',
    language: 'python',
    sector: 'Python Nebula',
    order: 9,
    xpReward: 130,
    timeLimitSeconds: 480,
    description: `### Mission Briefing
Our Python cargo manifest helper \`add_cargo(item, manifest=[])\` shares a single list across separate calls whenever \`manifest\` is omitted!

### Requirements
1. When \`manifest\` is omitted or \`None\`, create a fresh list on every call.
2. Append \`item\` (stripped of leading/trailing whitespace) and return the list.
3. Ignore empty/whitespace-only \`item\` strings without adding them.`,
    concepts: [
      'Python evaluates default function arguments once at function definition time, not on each call.',
      'Using a mutable default like `manifest=[]` causes all calls omitting it to share the same list.',
      'The idiomatic fix is `manifest=None` and `if manifest is None: manifest = []`.',
    ],
    docs: [
      {
        title: 'Python Docs: Default Argument Values',
        url: 'https://docs.python.org/3/tutorial/controlflow.html#default-argument-values',
        summary: 'Why default values are evaluated only once and how to avoid mutable default bugs.',
      },
    ],
    files: [
      {
        path: 'solution.py',
        content: `def add_cargo(item: str, manifest: list = []) -> list:
    manifest.append(item)
    return manifest
`,
      },
    ],
    publicTests: {
      path: 'test_public.py',
      content: `import unittest
from solution import add_cargo

class TestPublic(unittest.TestCase):
    def test_independent_manifests(self):
        m1 = add_cargo("fuel")
        m2 = add_cargo("coolant")
        self.assertEqual(m1, ["fuel"])
        self.assertEqual(m2, ["coolant"])

    def test_strips_and_ignores_blank(self):
        m = add_cargo("  oxygen  ", [])
        add_cargo("   ", m)
        self.assertEqual(m, ["oxygen"])
`,
    },
    hiddenTests: {
      path: 'test_hidden.py',
      content: `import unittest
from solution import add_cargo

class TestHidden(unittest.TestCase):
    def test_none_creates_new_list(self):
        self.assertEqual(add_cargo("cell", None), ["cell"])
`,
    },
    referenceSolution: `def add_cargo(item: str, manifest=None):
    if manifest is None:
        manifest = []
    cleaned = item.strip()
    if cleaned:
        manifest.append(cleaned)
    return manifest
`,
    hints: {
      level1: 'In Python, `manifest=[]` is created once when `def add_cargo` is parsed, not each time it is called.',
      level2: 'Change the signature to `manifest=None` and initialize `manifest = []` inside the function.',
      level3: 'Use `cleaned = item.strip()` and only append if `cleaned` is non-empty.',
      solutionExplanation: 'Replacing `manifest=[]` with `manifest=None` ensures each call gets a fresh list, preventing cross-request state leakage.',
    },
    debrief: {
      codeBreakdown: [
        {
          section: '`def add_cargo(item: str, manifest=None):`',
          explanation: 'Avoids Python’s mutable default argument trap where a single list instance is reused across every call.',
        },
        {
          section: '`cleaned = item.strip()`',
          explanation: 'Normalizes whitespace and prevents blank strings from polluting the manifest.',
        },
      ],
      realWorldScenarios: [
        {
          title: 'FastAPI / Django Request Handler State Leaks',
          context: 'Using `tags=[]` or `cache={}` as a default parameter in a Python service helper causes data from User A to leak into User B’s response.',
          prevention: 'Always use `None` as the default for mutable parameters and enable Ruff/Flake8 rule `B006`.',
        },
      ],
    },
  },
];
