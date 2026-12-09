import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { ExecutionJobPayload, ExecutionResult, TestCaseResult } from '@zekko/shared';

const TIMEOUT_MS = Number(process.env.SANDBOX_TIMEOUT_MS ?? 8000);
const MAX_OUTPUT = Number(process.env.SANDBOX_MAX_OUTPUT_BYTES ?? 65536);

function sanitizeRelativePath(relPath: string): string {
  const normalized = path.posix.normalize(relPath).replace(/^\/+/, '');
  if (!normalized || normalized.startsWith('..') || path.isAbsolute(normalized)) {
    throw new Error(`Unsafe file path rejected: ${relPath}`);
  }
  return normalized;
}

function runCommand(
  cmd: string,
  args: string[],
  cwd: string,
  timeoutMs: number,
): Promise<{ code: number | null; stdout: string; stderr: string; timedOut: boolean }> {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, {
      cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
      // Strip all sensitive host/service environment variables
      env: {
        PATH: process.env.PATH ?? '/usr/local/bin:/usr/bin:/bin',
        NODE_ENV: 'test',
        NO_COLOR: '1',
      },
    });

    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);

    child.stdout.on('data', (chunk: Buffer) => {
      if (stdout.length < MAX_OUTPUT) {
        stdout += chunk.toString('utf8').slice(0, MAX_OUTPUT - stdout.length);
      }
    });

    child.stderr.on('data', (chunk: Buffer) => {
      if (stderr.length < MAX_OUTPUT) {
        stderr += chunk.toString('utf8').slice(0, MAX_OUTPUT - stderr.length);
      }
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr, timedOut });
    });

    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ code: 1, stdout, stderr: err.message, timedOut });
    });
  });
}

interface VitestJsonOutput {
  testResults?: Array<{
    name: string;
    assertionResults?: Array<{
      fullName: string;
      title: string;
      status: 'passed' | 'failed' | 'pending';
      duration?: number;
      failureMessages?: string[];
    }>;
  }>;
}

function parseVitestJson(raw: string): {
  passed: number;
  total: number;
  cases: TestCaseResult[];
} {
  const jsonStart = raw.indexOf('{');
  if (jsonStart === -1) {
    return { passed: 0, total: 0, cases: [] };
  }
  try {
    const parsed = JSON.parse(raw.slice(jsonStart)) as VitestJsonOutput;
    const cases: TestCaseResult[] = [];
    let passed = 0;
    let total = 0;

    for (const suite of parsed.testResults ?? []) {
      for (const assertion of suite.assertionResults ?? []) {
        total++;
        const ok = assertion.status === 'passed';
        if (ok) passed++;
        cases.push({
          name: assertion.title || assertion.fullName,
          status: ok ? 'passed' : 'failed',
          durationMs: assertion.duration,
          error: ok ? undefined : assertion.failureMessages?.[0]?.slice(0, 500),
        });
      }
    }

    return { passed, total, cases };
  } catch {
    return { passed: 0, total: 0, cases: [] };
  }
}

async function executePythonInSandbox(
  payload: ExecutionJobPayload,
  sandboxDir: string,
  startedAt: number,
): Promise<ExecutionResult> {
  // Write user files
  for (const file of payload.files) {
    const safePath = sanitizeRelativePath(file.path);
    const target = path.join(sandboxDir, safePath);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, file.content, 'utf8');
  }

  const publicTestPath = sanitizeRelativePath(payload.publicTestFile.path);
  await fs.mkdir(path.dirname(path.join(sandboxDir, publicTestPath)), { recursive: true });
  await fs.writeFile(path.join(sandboxDir, publicTestPath), payload.publicTestFile.content, 'utf8');

  const runnerScript = `
import json, sys, unittest
loader = unittest.TestLoader()
suite = loader.discover(sys.argv[1], pattern=sys.argv[2])
class JsonResult(unittest.TextTestResult):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.cases = []
    def addSuccess(self, test):
        super().addSuccess(test)
        self.cases.append({"name": test._testMethodName, "status": "passed"})
    def addFailure(self, test, err):
        super().addFailure(test, err)
        self.cases.append({"name": test._testMethodName, "status": "failed", "error": self._exc_info_to_string(err, test)[:400]})
    def addError(self, test, err):
        super().addError(test, err)
        self.cases.append({"name": test._testMethodName, "status": "failed", "error": self._exc_info_to_string(err, test)[:400]})

runner = unittest.TextTestRunner(stream=open('/dev/null', 'w'), resultclass=JsonResult)
res = runner.run(suite)
print(json.dumps({"passed": sum(1 for c in res.cases if c["status"] == "passed"), "total": len(res.cases), "cases": res.cases}))
`;
  await fs.writeFile(path.join(sandboxDir, '_zekko_runner.py'), runnerScript, 'utf8');

  const pubRes = await runCommand(
    'python3',
    ['_zekko_runner.py', path.dirname(publicTestPath) || '.', path.basename(publicTestPath)],
    sandboxDir,
    TIMEOUT_MS,
  );

  if (pubRes.timedOut) {
    return {
      jobId: payload.jobId,
      compiled: true,
      publicPassed: 0,
      publicTotal: 0,
      hiddenPassed: 0,
      hiddenTotal: 0,
      allPassed: false,
      durationMs: Date.now() - startedAt,
      testCases: [],
      stdout: '',
      stderr: 'Python test execution timed out.',
      timedOut: true,
    };
  }

  let pubParsed = { passed: 0, total: 0, cases: [] as TestCaseResult[] };
  try {
    pubParsed = JSON.parse(pubRes.stdout.trim()) as typeof pubParsed;
  } catch {
    return {
      jobId: payload.jobId,
      compiled: false,
      compileError: (pubRes.stderr || pubRes.stdout || 'Python execution error').slice(0, 1500),
      publicPassed: 0,
      publicTotal: 0,
      hiddenPassed: 0,
      hiddenTotal: 0,
      allPassed: false,
      durationMs: Date.now() - startedAt,
      testCases: [],
      stdout: '',
      stderr: pubRes.stderr,
      timedOut: false,
    };
  }

  let hiddenPassed = 0;
  let hiddenTotal = 0;

  if (payload.hiddenTestFile) {
    const hiddenTestPath = sanitizeRelativePath(payload.hiddenTestFile.path);
    await fs.mkdir(path.dirname(path.join(sandboxDir, hiddenTestPath)), { recursive: true });
    await fs.writeFile(path.join(sandboxDir, hiddenTestPath), payload.hiddenTestFile.content, 'utf8');

    const hidRes = await runCommand(
      'python3',
      ['_zekko_runner.py', path.dirname(hiddenTestPath) || '.', path.basename(hiddenTestPath)],
      sandboxDir,
      TIMEOUT_MS,
    );
    try {
      const hidParsed = JSON.parse(hidRes.stdout.trim()) as { passed: number; total: number };
      hiddenPassed = hidParsed.passed;
      hiddenTotal = hidParsed.total;
    } catch {
      hiddenTotal = 1;
    }
  }

  const allPublicPassed = pubParsed.total > 0 && pubParsed.passed === pubParsed.total;
  const allHiddenPassed =
    !payload.hiddenTestFile || (hiddenTotal > 0 && hiddenPassed === hiddenTotal);

  return {
    jobId: payload.jobId,
    compiled: true,
    publicPassed: pubParsed.passed,
    publicTotal: pubParsed.total,
    hiddenPassed,
    hiddenTotal,
    allPassed: allPublicPassed && allHiddenPassed,
    durationMs: Date.now() - startedAt,
    testCases: pubParsed.cases,
    stdout: '',
    stderr: pubRes.stderr,
    timedOut: false,
  };
}

export async function executeInSandbox(
  payload: ExecutionJobPayload,
): Promise<ExecutionResult> {
  const startedAt = Date.now();
  const sandboxDir = path.join('/tmp', `zekko-sandbox-${crypto.randomUUID()}`);

  try {
    await fs.mkdir(sandboxDir, { recursive: true });

    if (payload.language === 'python') {
      return await executePythonInSandbox(payload, sandboxDir, startedAt);
    }

    // Minimal tsconfig for the isolated project
    await fs.writeFile(
      path.join(sandboxDir, 'tsconfig.json'),
      JSON.stringify(
        {
          compilerOptions: {
            target: 'ES2022',
            module: 'ESNext',
            moduleResolution: 'Bundler',
            strict: true,
            noEmit: true,
            skipLibCheck: true,
          },
          include: ['src/**/*', 'tests/**/*'],
        },
        null,
        2,
      ),
    );

    await fs.writeFile(
      path.join(sandboxDir, 'vitest.config.ts'),
      `import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    environment: 'node',
    pool: 'forks',
    testTimeout: 3000,
  },
});
`,
    );

    // Symlink node_modules from worker package so vitest/typescript resolve without network
    const workerNodeModules = path.resolve(process.cwd(), 'node_modules');
    const rootNodeModules = path.resolve(process.cwd(), '../../node_modules');
    try {
      await fs.symlink(rootNodeModules, path.join(sandboxDir, 'node_modules'), 'dir');
    } catch {
      try {
        await fs.symlink(workerNodeModules, path.join(sandboxDir, 'node_modules'), 'dir');
      } catch {
        // Ignore if already exists
      }
    }

    // Write user files
    for (const file of payload.files) {
      const safePath = sanitizeRelativePath(file.path);
      const target = path.join(sandboxDir, safePath);
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, file.content, 'utf8');
    }

    // Write public test file
    const publicTestPath = sanitizeRelativePath(payload.publicTestFile.path);
    await fs.mkdir(path.dirname(path.join(sandboxDir, publicTestPath)), {
      recursive: true,
    });
    await fs.writeFile(
      path.join(sandboxDir, publicTestPath),
      payload.publicTestFile.content,
      'utf8',
    );

    // 1. Type-check with tsc
    const tscBin = path.join(sandboxDir, 'node_modules', '.bin', 'tsc');
    const tscRes = await runCommand(tscBin, ['--noEmit'], sandboxDir, TIMEOUT_MS);
    if (tscRes.timedOut) {
      return {
        jobId: payload.jobId,
        compiled: false,
        compileError: 'Type-checking timed out.',
        publicPassed: 0,
        publicTotal: 0,
        hiddenPassed: 0,
        hiddenTotal: 0,
        allPassed: false,
        durationMs: Date.now() - startedAt,
        testCases: [],
        stdout: tscRes.stdout,
        stderr: tscRes.stderr,
        timedOut: true,
      };
    }

    if (tscRes.code !== 0) {
      return {
        jobId: payload.jobId,
        compiled: false,
        compileError: (tscRes.stdout || tscRes.stderr || 'TypeScript compilation failed').slice(0, 2000),
        publicPassed: 0,
        publicTotal: 0,
        hiddenPassed: 0,
        hiddenTotal: 0,
        allPassed: false,
        durationMs: Date.now() - startedAt,
        testCases: [],
        stdout: tscRes.stdout,
        stderr: tscRes.stderr,
        timedOut: false,
      };
    }

    // 2. Run public tests via Vitest
    const vitestBin = path.join(sandboxDir, 'node_modules', '.bin', 'vitest');
    const pubRes = await runCommand(
      vitestBin,
      ['run', publicTestPath, '--reporter=json'],
      sandboxDir,
      TIMEOUT_MS,
    );

    if (pubRes.timedOut) {
      return {
        jobId: payload.jobId,
        compiled: true,
        publicPassed: 0,
        publicTotal: 0,
        hiddenPassed: 0,
        hiddenTotal: 0,
        allPassed: false,
        durationMs: Date.now() - startedAt,
        testCases: [],
        stdout: pubRes.stdout,
        stderr: 'Test execution timed out.',
        timedOut: true,
      };
    }

    const pubParsed = parseVitestJson(pubRes.stdout);

    // 3. Run hidden tests if provided (never expose hidden test names or errors)
    let hiddenPassed = 0;
    let hiddenTotal = 0;

    if (payload.hiddenTestFile) {
      const hiddenTestPath = sanitizeRelativePath(payload.hiddenTestFile.path);
      await fs.mkdir(path.dirname(path.join(sandboxDir, hiddenTestPath)), {
        recursive: true,
      });
      await fs.writeFile(
        path.join(sandboxDir, hiddenTestPath),
        payload.hiddenTestFile.content,
        'utf8',
      );

      const hidRes = await runCommand(
        vitestBin,
        ['run', hiddenTestPath, '--reporter=json'],
        sandboxDir,
        TIMEOUT_MS,
      );

      if (hidRes.timedOut) {
        return {
          jobId: payload.jobId,
          compiled: true,
          publicPassed: pubParsed.passed,
          publicTotal: pubParsed.total,
          hiddenPassed: 0,
          hiddenTotal: 1,
          allPassed: false,
          durationMs: Date.now() - startedAt,
          testCases: pubParsed.cases,
          stdout: '',
          stderr: 'Hidden validation timed out.',
          timedOut: true,
        };
      }

      const hidParsed = parseVitestJson(hidRes.stdout);
      hiddenPassed = hidParsed.passed;
      hiddenTotal = hidParsed.total;
    }

    const allPublicPassed = pubParsed.total > 0 && pubParsed.passed === pubParsed.total;
    const allHiddenPassed =
      !payload.hiddenTestFile || (hiddenTotal > 0 && hiddenPassed === hiddenTotal);

    return {
      jobId: payload.jobId,
      compiled: true,
      publicPassed: pubParsed.passed,
      publicTotal: pubParsed.total,
      hiddenPassed,
      hiddenTotal,
      allPassed: allPublicPassed && allHiddenPassed,
      durationMs: Date.now() - startedAt,
      testCases: pubParsed.cases,
      stdout: pubRes.stderr ? '' : '',
      stderr: pubRes.stderr,
      timedOut: false,
    };
  } finally {
    await fs.rm(sandboxDir, { recursive: true, force: true }).catch(() => {});
  }
}
