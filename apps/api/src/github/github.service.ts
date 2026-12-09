import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { ChallengeFile, CommunityFileItem } from '@zekko/shared';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class GithubService {
  constructor(private readonly prisma: PrismaService) {}

  private parseRepo(input: string): { owner: string; repo: string } {
    const cleaned = input
      .trim()
      .replace(/^https?:\/\/github\.com\//i, '')
      .replace(/\.git$/i, '')
      .replace(/^\/+|\/+$/g, '');
    const parts = cleaned.split('/');
    if (parts.length < 2 || !parts[0] || !parts[1]) {
      throw new BadRequestException('Provide a valid GitHub repository (e.g. owner/repo).');
    }
    return { owner: parts[0], repo: parts[1] };
  }

  private ghHeaders(token?: string) {
    const tok = token?.trim() || process.env.GITHUB_TOKEN?.trim();
    return {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Zekko-Platform',
      ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
    };
  }

  async importFiles(repoInput: string, paths: string[], ref = 'main', githubToken?: string) {
    const { owner, repo } = this.parseRepo(repoInput);
    if (!paths || paths.length === 0) {
      throw new BadRequestException('At least one file path is required.');
    }

    const imported: Array<{ path: string; content: string }> = [];

    for (const rawPath of paths.slice(0, 6)) {
      const cleanPath = rawPath.trim().replace(/^\/+/, '');
      if (!cleanPath || cleanPath.includes('..')) continue;

      const url = `https://api.github.com/repos/${owner}/${repo}/contents/${cleanPath}?ref=${encodeURIComponent(ref)}`;
      const res = await fetch(url, { headers: this.ghHeaders(githubToken) });
      if (!res.ok) {
        throw new BadRequestException(`GitHub fetch failed for "${cleanPath}" (${res.status}).`);
      }
      const data = (await res.json()) as { content?: string; encoding?: string };
      if (!data.content) {
        throw new BadRequestException(`"${cleanPath}" is not a file.`);
      }
      const decoded =
        data.encoding === 'base64'
          ? Buffer.from(data.content, 'base64').toString('utf8')
          : data.content;
      imported.push({ path: cleanPath, content: decoded });
    }

    return imported;
  }

  async generatePatch(submissionId: string) {
    const sub = await this.prisma.communitySubmission.findUnique({
      where: { id: submissionId },
      include: { issue: true, solver: { select: { username: true } } },
    });
    if (!sub) throw new NotFoundException('Submission not found.');

    const origFiles = JSON.parse(sub.issue.filesJson) as CommunityFileItem[];
    const fixedFiles = JSON.parse(sub.filesJson) as ChallengeFile[];

    const diffs: string[] = [];
    for (const fixed of fixedFiles) {
      const orig = origFiles.find((o) => o.path === fixed.path);
      const oldLines = (orig?.content ?? '').split('\n').map((l) => `-${l}`);
      const newLines = fixed.content.split('\n').map((l) => `+${l}`);
      diffs.push(
        `--- a/${fixed.path}\n+++ b/${fixed.path}\n@@ -1,${oldLines.length} +1,${newLines.length} @@\n${oldLines.join('\n')}\n${newLines.join('\n')}`,
      );
    }

    return {
      submissionId: sub.id,
      issueTitle: sub.issue.title,
      solverUsername: sub.solver.username,
      patch: diffs.join('\n\n'),
    };
  }

  async createPullRequest(
    submissionId: string,
    repoInput: string,
    githubToken: string,
    baseBranch = 'main',
  ) {
    if (!githubToken?.trim()) {
      throw new BadRequestException('A GitHub Personal Access Token (with repo scope) is required to open a PR.');
    }

    const sub = await this.prisma.communitySubmission.findUnique({
      where: { id: submissionId },
      include: { issue: true, solver: { select: { username: true } } },
    });
    if (!sub) throw new NotFoundException('Submission not found.');

    const { owner, repo } = this.parseRepo(repoInput);
    const headers = { ...this.ghHeaders(githubToken), 'Content-Type': 'application/json' };
    const fixedFiles = JSON.parse(sub.filesJson) as ChallengeFile[];

    // 1. Get base branch SHA
    const refRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/git/ref/heads/${encodeURIComponent(baseBranch)}`,
      { headers },
    );
    if (!refRes.ok) {
      throw new BadRequestException(`Could not read base branch "${baseBranch}" (${refRes.status}).`);
    }
    const refData = (await refRes.json()) as { object: { sha: string } };
    const branchName = `zekko-fix-${sub.id.slice(-6)}`;

    // 2. Create branch
    const createRefRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/refs`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ ref: `refs/heads/${branchName}`, sha: refData.object.sha }),
    });
    if (!createRefRes.ok && createRefRes.status !== 422) {
      throw new BadRequestException(`Failed to create branch (${createRefRes.status}).`);
    }

    // 3. Commit each fixed file
    for (const file of fixedFiles) {
      const existingRes = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/contents/${file.path}?ref=${branchName}`,
        { headers },
      );
      const existingSha = existingRes.ok
        ? ((await existingRes.json()) as { sha?: string }).sha
        : undefined;

      const putRes = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/contents/${file.path}`,
        {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            message: `fix: ${sub.issue.title} (via Zekko @${sub.solver.username})`,
            content: Buffer.from(file.content, 'utf8').toString('base64'),
            branch: branchName,
            ...(existingSha ? { sha: existingSha } : {}),
          }),
        },
      );
      if (!putRes.ok) {
        throw new BadRequestException(`Failed to commit ${file.path} (${putRes.status}).`);
      }
    }

    // 4. Open Pull Request
    const prRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        title: `fix: ${sub.issue.title}`,
        head: branchName,
        base: baseBranch,
        body: `Validated fix submitted on **Zekko** by \`@${sub.solver.username}\`.\n\n- Public tests: ${sub.publicPassed}/${sub.publicTotal}\n- Hidden tests: ${sub.hiddenPassed}/${sub.hiddenTotal}`,
      }),
    });

    if (!prRes.ok) {
      throw new BadRequestException(`Failed to open PR (${prRes.status}).`);
    }
    const pr = (await prRes.json()) as { html_url: string; number: number };
    return { prUrl: pr.html_url, number: pr.number, branch: branchName };
  }
}
