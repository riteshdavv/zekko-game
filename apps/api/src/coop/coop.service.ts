import crypto from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { COOP_SCENARIOS } from '@zekko/challenges';
import type { CoopRoomState } from '@zekko/shared';
import type { Redis } from 'ioredis';
import { ExecutionService } from '../execution/execution.service';
import { REDIS_CLIENT } from '../redis/redis.module';

@Injectable()
export class CoopService {
  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly execution: ExecutionService,
  ) {}

  private roomKey(roomId: string) {
    return `zekko:coop:room:${roomId}`;
  }

  private inviteKey(code: string) {
    return `zekko:coop:invite:${code}`;
  }

  async createRoom(userId: string, username: string): Promise<CoopRoomState> {
    const scenario = COOP_SCENARIOS[0];
    const roomId = `coop-${crypto.randomUUID()}`;
    const inviteCode = crypto.randomBytes(3).toString('hex').toUpperCase();
    const now = Date.now();

    const state: CoopRoomState = {
      roomId,
      inviteCode,
      scenarioId: scenario.id,
      title: scenario.title,
      description: scenario.description,
      files: scenario.files.map((f) => ({ ...f })),
      fileOwners: {},
      members: [{ userId, username }],
      serviceHealthPct: 0,
      testsPassed: 0,
      testsTotal: 3,
      status: 'ACTIVE',
      startedAt: now,
      endsAt: now + scenario.timeLimitSeconds * 1000,
    };

    await this.redis.set(this.roomKey(roomId), JSON.stringify(state), 'EX', 3600);
    await this.redis.set(this.inviteKey(inviteCode), roomId, 'EX', 3600);
    return state;
  }

  async joinRoom(inviteCode: string, userId: string, username: string): Promise<CoopRoomState> {
    const roomId = await this.redis.get(this.inviteKey(inviteCode.trim().toUpperCase()));
    if (!roomId) {
      throw new Error('Co-op invite code not found or expired.');
    }
    const raw = await this.redis.get(this.roomKey(roomId));
    if (!raw) {
      throw new Error('Co-op room expired.');
    }
    const state = JSON.parse(raw) as CoopRoomState;
    if (!state.members.some((m) => m.userId === userId)) {
      state.members.push({ userId, username });
      await this.redis.set(this.roomKey(roomId), JSON.stringify(state), 'EX', 3600);
    }
    return state;
  }

  async claimFile(roomId: string, path: string, userId: string, username: string): Promise<CoopRoomState> {
    const raw = await this.redis.get(this.roomKey(roomId));
    if (!raw) throw new Error('Co-op room not found.');
    const state = JSON.parse(raw) as CoopRoomState;

    const current = state.fileOwners[path];
    if (current && current.userId === userId) {
      delete state.fileOwners[path];
    } else {
      state.fileOwners[path] = { userId, username };
    }
    await this.redis.set(this.roomKey(roomId), JSON.stringify(state), 'EX', 3600);
    return state;
  }

  async updateFile(roomId: string, path: string, content: string): Promise<CoopRoomState> {
    const raw = await this.redis.get(this.roomKey(roomId));
    if (!raw) throw new Error('Co-op room not found.');
    const state = JSON.parse(raw) as CoopRoomState;
    state.files = state.files.map((f) => (f.path === path ? { ...f, content } : f));
    await this.redis.set(this.roomKey(roomId), JSON.stringify(state), 'EX', 3600);
    return state;
  }

  async runRecovery(roomId: string, userId: string) {
    const raw = await this.redis.get(this.roomKey(roomId));
    if (!raw) throw new Error('Co-op room not found.');
    const state = JSON.parse(raw) as CoopRoomState;
    const scenario = COOP_SCENARIOS.find((s) => s.id === state.scenarioId) ?? COOP_SCENARIOS[0];

    const result = await this.execution.runAndAwait({
      jobId: `coop-${roomId}-${crypto.randomUUID()}`,
      userId,
      challengeId: scenario.id,
      mode: 'CAMPAIGN',
      files: state.files,
      publicTestFile: scenario.testFile,
      submittedAt: Date.now(),
    });

    state.testsPassed = result.publicPassed;
    state.testsTotal = result.publicTotal || 3;
    state.serviceHealthPct =
      state.testsTotal > 0 ? Math.round((state.testsPassed / state.testsTotal) * 100) : 0;

    if (result.allPassed) {
      state.status = 'RESCUED';
    }

    await this.redis.set(this.roomKey(roomId), JSON.stringify(state), 'EX', 3600);
    return { state, result };
  }
}
