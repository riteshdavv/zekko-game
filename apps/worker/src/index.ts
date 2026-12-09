import 'dotenv/config';
import { Worker } from 'bullmq';
import { Redis } from 'ioredis';
import type { ExecutionJobPayload, ExecutionResult } from '@zekko/shared';
import { executeInSandbox } from './sandbox.js';

const redisUrl = process.env.REDIS_URL ?? 'redis://localhost:6379';
const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });

const worker = new Worker<ExecutionJobPayload, ExecutionResult>(
  'zekko-execution',
  async (job) => {
    return executeInSandbox(job.data);
  },
  {
    connection,
    concurrency: 4,
  },
);

worker.on('ready', () => {
  console.log('[zekko-worker] Sandbox execution worker ready');
});

worker.on('completed', (job, result) => {
  console.log(
    `[zekko-worker] Job ${job.id} completed: compiled=${result.compiled} public=${result.publicPassed}/${result.publicTotal} hidden=${result.hiddenPassed}/${result.hiddenTotal}`,
  );
});

worker.on('failed', (job, err) => {
  console.error(`[zekko-worker] Job ${job?.id} failed:`, err);
});

process.on('SIGINT', async () => {
  await worker.close();
  await connection.quit();
  process.exit(0);
});
