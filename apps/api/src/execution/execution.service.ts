import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Queue, QueueEvents } from 'bullmq';
import { Redis } from 'ioredis';
import type { ExecutionJobPayload, ExecutionResult } from '@zekko/shared';

@Injectable()
export class ExecutionService implements OnModuleDestroy {
  private readonly queueConn: Redis;
  private readonly eventsConn: Redis;
  private readonly queue: Queue<ExecutionJobPayload, ExecutionResult>;
  private readonly queueEvents: QueueEvents;

  constructor() {
    const url = process.env.REDIS_URL ?? 'redis://localhost:6379';
    this.queueConn = new Redis(url, { maxRetriesPerRequest: null });
    this.eventsConn = new Redis(url, { maxRetriesPerRequest: null });
    this.queue = new Queue('zekko-execution', { connection: this.queueConn });
    this.queueEvents = new QueueEvents('zekko-execution', {
      connection: this.eventsConn,
    });
  }

  async runAndAwait(payload: ExecutionJobPayload): Promise<ExecutionResult> {
    const job = await this.queue.add(payload.mode, payload, {
      jobId: payload.jobId,
      removeOnComplete: 100,
      removeOnFail: 100,
    });

    const timeoutMs = Number(process.env.SANDBOX_TIMEOUT_MS ?? 8000) + 5000;
    const result = await job.waitUntilFinished(this.queueEvents, timeoutMs);
    return result;
  }

  async onModuleDestroy() {
    await this.queueEvents.close();
    await this.queue.close();
    await this.queueConn.quit();
    await this.eventsConn.quit();
  }
}
