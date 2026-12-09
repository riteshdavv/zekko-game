import type { BossFightFull, BossFightPublic } from '@zekko/shared';

export const BOSS_FIGHTS: BossFightFull[] = [
  {
    id: 'boss-reactor-gateway',
    title: 'Reactor Gateway Meltdown',
    subtitle: '3 interacting subsystems failing across Auth, Cache, and API Gateway',
    difficulty: 'HARD',
    xpReward: 400,
    description: `### Boss Encounter Briefing
The station's Reactor Gateway is failing under load because three coupled subsystems have interacting defects:
1. **Auth Guard (\`src/auth.ts\`)**: Accepts empty/expired tokens and forgets to trim \`Bearer \` prefixes.
2. **Response Cache (\`src/cache.ts\`)**: Never expires stale entries when \`nowMs >= entry.expiresAt\`.
3. **Gateway Router (\`src/gateway.ts\`)**: Caches \`401\` unauthorized responses and serves cached responses even when the caller's token is invalid!

### Victory Condition
Pass all 3 subsystem recovery phases (Auth -> Cache -> Gateway Integration).`,
    files: [
      {
        path: 'src/auth.ts',
        content: `export interface AuthToken {
  pilotId: string;
  expiresAtMs: number;
}

export function verifyPilotHeader(
  header: string | undefined,
  tokens: Record<string, AuthToken>,
  nowMs: number,
): string | null {
  if (!header) return null;
  const raw = header.replace('Bearer', '');
  const entry = tokens[raw];
  if (!entry) return null;
  return entry.pilotId;
}
`,
      },
      {
        path: 'src/cache.ts',
        content: `interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class TtlCache<T> {
  private store = new Map<string, CacheEntry<T>>();

  set(key: string, value: T, ttlMs: number, nowMs: number): void {
    this.store.set(key, { value, expiresAt: nowMs + ttlMs });
  }

  get(key: string, nowMs: number): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    return entry.value;
  }
}
`,
      },
      {
        path: 'src/gateway.ts',
        content: `import { verifyPilotHeader, type AuthToken } from './auth';
import { TtlCache } from './cache';

export interface GatewayResponse {
  status: number;
  body: string;
  cached: boolean;
}

export class ReactorGateway {
  private cache = new TtlCache<string>();

  constructor(private readonly tokens: Record<string, AuthToken>) {}

  handleRequest(
    path: string,
    authHeader: string | undefined,
    nowMs: number,
    fetchUpstream: (p: string) => { status: number; body: string },
  ): GatewayResponse {
    const cached = this.cache.get(path, nowMs);
    if (cached) {
      return { status: 200, body: cached, cached: true };
    }

    const pilotId = verifyPilotHeader(authHeader, this.tokens, nowMs);
    if (!pilotId) {
      this.cache.set(path, 'UNAUTHORIZED', 5000, nowMs);
      return { status: 401, body: 'UNAUTHORIZED', cached: false };
    }

    const res = fetchUpstream(path);
    if (res.status === 200) {
      this.cache.set(path, res.body, 5000, nowMs);
    }
    return { status: res.status, body: res.body, cached: false };
  }
}
`,
      },
    ],
    phases: [
      { id: 'phase-auth', title: 'Phase 1: Auth Token Guard', subsystem: 'src/auth.ts', critical: true },
      { id: 'phase-cache', title: 'Phase 2: TTL Cache Expiry', subsystem: 'src/cache.ts', critical: true },
      { id: 'phase-gateway', title: 'Phase 3: Gateway Integration', subsystem: 'src/gateway.ts', critical: true },
    ],
    phaseSpecs: [
      {
        id: 'phase-auth',
        title: 'Phase 1: Auth Token Guard',
        subsystem: 'src/auth.ts',
        critical: true,
        testFile: {
          path: 'tests/phase1-auth.test.ts',
          content: `import { describe, it, expect } from 'vitest';
import { verifyPilotHeader } from '../src/auth';

describe('Phase 1: Auth Guard', () => {
  const tokens = {
    'tok-1': { pilotId: 'nova', expiresAtMs: 1000 },
  };

  it('extracts Bearer token with trimming and validates expiry', () => {
    expect(verifyPilotHeader('Bearer tok-1', tokens, 500)).toBe('nova');
    expect(verifyPilotHeader('Bearer tok-1', tokens, 1000)).toBeNull();
    expect(verifyPilotHeader('Bearer bad', tokens, 500)).toBeNull();
  });
});
`,
        },
      },
      {
        id: 'phase-cache',
        title: 'Phase 2: TTL Cache Expiry',
        subsystem: 'src/cache.ts',
        critical: true,
        testFile: {
          path: 'tests/phase2-cache.test.ts',
          content: `import { describe, it, expect } from 'vitest';
import { TtlCache } from '../src/cache';

describe('Phase 2: TTL Cache', () => {
  it('returns value before expiry and evicts when expired', () => {
    const cache = new TtlCache<string>();
    cache.set('core', 'nominal', 1000, 100);
    expect(cache.get('core', 500)).toBe('nominal');
    expect(cache.get('core', 1100)).toBeUndefined();
  });
});
`,
        },
      },
      {
        id: 'phase-gateway',
        title: 'Phase 3: Gateway Integration',
        subsystem: 'src/gateway.ts',
        critical: true,
        testFile: {
          path: 'tests/phase3-gateway.test.ts',
          content: `import { describe, it, expect, vi } from 'vitest';
import { ReactorGateway } from '../src/gateway';

describe('Phase 3: ReactorGateway', () => {
  it('never serves cached data to unauthenticated callers and does not cache 401', () => {
    const gw = new ReactorGateway({
      'valid-tok': { pilotId: 'aria', expiresAtMs: 10000 },
    });
    const upstream = vi.fn(() => ({ status: 200, body: 'REACTOR_OK' }));

    expect(gw.handleRequest('/status', undefined, 1000, upstream)).toEqual({
      status: 401,
      body: 'UNAUTHORIZED',
      cached: false,
    });

    expect(gw.handleRequest('/status', 'Bearer valid-tok', 1100, upstream)).toEqual({
      status: 200,
      body: 'REACTOR_OK',
      cached: false,
    });

    // Unauthenticated caller must still get 401 even when /status is cached!
    expect(gw.handleRequest('/status', undefined, 1200, upstream)).toEqual({
      status: 401,
      body: 'UNAUTHORIZED',
      cached: false,
    });

    // Valid caller gets cached hit
    expect(gw.handleRequest('/status', 'Bearer valid-tok', 1300, upstream)).toEqual({
      status: 200,
      body: 'REACTOR_OK',
      cached: true,
    });
  });
});
`,
        },
      },
    ],
  },
];

export function toPublicBossFight(b: BossFightFull): BossFightPublic {
  const { phaseSpecs: _p, ...pub } = b;
  return pub;
}
