import crypto from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  ChallengeFile,
  CommunityChallengeType,
  CommunityFileItem,
  CommunityIssueDetail,
  CommunityIssueSummary,
  CommunityVisibility,
  Difficulty,
} from '@zekko/shared';
import { ExecutionService } from '../execution/execution.service';
import { PrismaService } from '../prisma/prisma.service';
import { scanCommunityFiles } from './secret-scanner';

export interface CreateCommunityIssueDto {
  title: string;
  description: string;
  difficulty: Difficulty;
  visibility: CommunityVisibility;
  challengeType: CommunityChallengeType;
  files: CommunityFileItem[];
  publicTests: ChallengeFile;
  hiddenTests?: ChallengeFile;
}

@Injectable()
export class CommunityService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly execution: ExecutionService,
  ) {}

  scanFiles(files: CommunityFileItem[]) {
    return scanCommunityFiles(files);
  }

  async createIssue(authorId: string, dto: CreateCommunityIssueDto) {
    if (!dto.title?.trim() || !dto.description?.trim()) {
      throw new BadRequestException('Title and description are required.');
    }
    if (!dto.files || dto.files.length === 0) {
      throw new BadRequestException('At least one source file is required.');
    }
    const editableCount = dto.files.filter((f) => f.visibility === 'PUBLIC_EDITABLE').length;
    if (editableCount === 0) {
      throw new BadRequestException('At least one file must be marked PUBLIC_EDITABLE so solvers can fix it.');
    }

    const findings = scanCommunityFiles(dto.files);
    const highSeverity = findings.filter((f) => f.severity === 'HIGH');
    if (highSeverity.length > 0) {
      throw new BadRequestException(
        `Secret scan blocked upload: ${highSeverity.map((f) => `${f.rule} in ${f.path}`).join(', ')}`,
      );
    }

    // Automated bug reproduction: starting code MUST fail publicTests
    const reproResult = await this.execution.runAndAwait({
      jobId: `repro-${authorId}-${crypto.randomUUID()}`,
      userId: authorId,
      challengeId: 'community-repro',
      mode: 'CAMPAIGN',
      files: dto.files.map((f) => ({ path: f.path, content: f.content })),
      publicTestFile: dto.publicTests,
      submittedAt: Date.now(),
    });

    if (reproResult.compiled && reproResult.allPassed) {
      throw new BadRequestException(
        'Bug reproduction failed: your starting code already passes all public tests. Please include a failing test case that demonstrates the bug.',
      );
    }

    const inviteCode =
      dto.visibility === 'PRIVATE'
        ? crypto.randomBytes(4).toString('hex').toUpperCase()
        : null;

    const xpReward =
      dto.difficulty === 'HARD' ? 240 : dto.difficulty === 'INTERMEDIATE' ? 180 : 120;

    const created = await this.prisma.communityIssue.create({
      data: {
        authorId,
        title: dto.title.trim(),
        description: dto.description.trim(),
        difficulty: dto.difficulty ?? 'INTERMEDIATE',
        visibility: dto.visibility ?? 'PRIVATE',
        inviteCode,
        challengeType: dto.challengeType ?? 'COMMUNITY_FIX',
        status: 'OPEN',
        reproduced: true,
        filesJson: JSON.stringify(dto.files),
        publicTestsJson: JSON.stringify(dto.publicTests),
        hiddenTestsJson: dto.hiddenTests ? JSON.stringify(dto.hiddenTests) : null,
        xpReward,
      },
      include: { author: { select: { username: true } } },
    });

    return this.toDetail(created, true);
  }

  async listPublicIssues(): Promise<CommunityIssueSummary[]> {
    const rows = await this.prisma.communityIssue.findMany({
      where: { visibility: 'PUBLIC' },
      orderBy: { createdAt: 'desc' },
      include: { author: { select: { username: true } } },
    });

    return rows.map((row) => this.toSummary(row));
  }

  async getIssueDetail(
    id: string,
    viewerId?: string,
    inviteCode?: string,
  ): Promise<CommunityIssueDetail> {
    const row = await this.prisma.communityIssue.findUnique({
      where: { id },
      include: { author: { select: { username: true } } },
    });
    if (!row) {
      throw new NotFoundException('Community issue not found.');
    }

    const isAuthor = Boolean(viewerId && row.authorId === viewerId);
    if (row.visibility === 'PRIVATE' && !isAuthor) {
      if (!inviteCode || inviteCode.trim().toUpperCase() !== row.inviteCode) {
        throw new ForbiddenException(
          'This is a private fix request. Provide a valid invite code to access it.',
        );
      }
    }

    return this.toDetail(row, isAuthor);
  }

  async lookupByInvite(code: string, viewerId?: string): Promise<CommunityIssueDetail> {
    const row = await this.prisma.communityIssue.findUnique({
      where: { inviteCode: code.trim().toUpperCase() },
      include: { author: { select: { username: true } } },
    });
    if (!row) {
      throw new NotFoundException('No private mission matches that invite code.');
    }
    return this.toDetail(row, Boolean(viewerId && row.authorId === viewerId));
  }

  async solveIssue(
    id: string,
    solverId: string,
    submittedFiles: ChallengeFile[],
    submit: boolean,
    inviteCode?: string,
  ) {
    const row = await this.prisma.communityIssue.findUnique({
      where: { id },
    });
    if (!row) {
      throw new NotFoundException('Community issue not found.');
    }

    const isAuthor = row.authorId === solverId;
    if (row.visibility === 'PRIVATE' && !isAuthor) {
      if (!inviteCode || inviteCode.trim().toUpperCase() !== row.inviteCode) {
        throw new ForbiddenException('Invalid invite code for private issue.');
      }
    }

    const storedFiles = JSON.parse(row.filesJson) as CommunityFileItem[];
    const publicTests = JSON.parse(row.publicTestsJson) as ChallengeFile;
    const hiddenTests = row.hiddenTestsJson
      ? (JSON.parse(row.hiddenTestsJson) as ChallengeFile)
      : undefined;

    // Merge: solver can only override PUBLIC_EDITABLE files;
    // PUBLIC_READONLY and SERVER_HIDDEN remain authoritative from the server!
    const submittedMap = new Map(submittedFiles.map((f) => [f.path, f.content]));
    const mergedFiles: ChallengeFile[] = storedFiles.map((f) => ({
      path: f.path,
      content:
        f.visibility === 'PUBLIC_EDITABLE' && submittedMap.has(f.path)
          ? (submittedMap.get(f.path) as string)
          : f.content,
    }));

    const result = await this.execution.runAndAwait({
      jobId: `comm-${id}-${solverId}-${crypto.randomUUID()}`,
      userId: solverId,
      challengeId: id,
      mode: 'CAMPAIGN',
      files: mergedFiles,
      publicTestFile: publicTests,
      hiddenTestFile: submit ? hiddenTests : undefined,
      submittedAt: Date.now(),
    });

    let submission = null;
    if (submit) {
      await this.prisma.communityIssue.update({
        where: { id },
        data: { attempts: { increment: 1 } },
      });

      const editableOnly = mergedFiles.filter((mf) => {
        const orig = storedFiles.find((sf) => sf.path === mf.path);
        return orig?.visibility === 'PUBLIC_EDITABLE';
      });

      submission = await this.prisma.communitySubmission.create({
        data: {
          issueId: id,
          solverId,
          filesJson: JSON.stringify(editableOnly),
          allPassed: result.allPassed,
          publicPassed: result.publicPassed,
          publicTotal: result.publicTotal,
          hiddenPassed: result.hiddenPassed,
          hiddenTotal: result.hiddenTotal,
          status: result.allPassed ? 'VALIDATED' : 'PENDING',
        },
        include: { solver: { select: { username: true } } },
      });

      if (result.allPassed) {
        await this.prisma.user.update({
          where: { id: solverId },
          data: { xp: { increment: row.xpReward } },
        });
      }
    }

    return { result, submission };
  }

  async listMyMissions(userId: string) {
    const [authored, mySubmissions] = await Promise.all([
      this.prisma.communityIssue.findMany({
        where: { authorId: userId },
        orderBy: { createdAt: 'desc' },
        include: {
          author: { select: { username: true } },
          submissions: {
            orderBy: { createdAt: 'desc' },
            include: { solver: { select: { username: true } } },
          },
        },
      }),
      this.prisma.communitySubmission.findMany({
        where: { solverId: userId },
        orderBy: { createdAt: 'desc' },
        include: {
          issue: { select: { title: true } },
          solver: { select: { username: true } },
        },
      }),
    ]);

    return {
      authored: authored.map((issue) => ({
        ...this.toSummary(issue),
        inviteCode: issue.inviteCode ?? undefined,
        submissions: issue.submissions.map((s) => ({
          id: s.id,
          issueId: s.issueId,
          solverId: s.solverId,
          solverUsername: s.solver.username,
          files: JSON.parse(s.filesJson) as ChallengeFile[],
          allPassed: s.allPassed,
          publicPassed: s.publicPassed,
          publicTotal: s.publicTotal,
          hiddenPassed: s.hiddenPassed,
          hiddenTotal: s.hiddenTotal,
          status: s.status,
          authorNote: s.authorNote,
          createdAt: s.createdAt.toISOString(),
        })),
      })),
      submissions: mySubmissions.map((s) => ({
        id: s.id,
        issueId: s.issueId,
        issueTitle: s.issue.title,
        solverId: s.solverId,
        solverUsername: s.solver.username,
        files: JSON.parse(s.filesJson) as ChallengeFile[],
        allPassed: s.allPassed,
        publicPassed: s.publicPassed,
        publicTotal: s.publicTotal,
        hiddenPassed: s.hiddenPassed,
        hiddenTotal: s.hiddenTotal,
        status: s.status,
        authorNote: s.authorNote,
        createdAt: s.createdAt.toISOString(),
      })),
    };
  }

  async reviewSubmission(
    subId: string,
    authorId: string,
    decision: 'ACCEPTED' | 'CHANGES_REQUESTED',
    authorNote?: string,
  ) {
    const sub = await this.prisma.communitySubmission.findUnique({
      where: { id: subId },
      include: { issue: true },
    });
    if (!sub) {
      throw new NotFoundException('Submission not found.');
    }
    if (sub.issue.authorId !== authorId) {
      throw new ForbiddenException('Only the original author can accept or request changes.');
    }

    const updated = await this.prisma.communitySubmission.update({
      where: { id: subId },
      data: {
        status: decision,
        authorNote: authorNote?.trim() || null,
      },
    });

    if (decision === 'ACCEPTED') {
      await Promise.all([
        this.prisma.communityIssue.update({
          where: { id: sub.issueId },
          data: { status: 'RESOLVED' },
        }),
        this.prisma.user.update({
          where: { id: sub.solverId },
          data: { reputation: { increment: 50 } },
        }),
      ]);
    }

    return updated;
  }

  private toSummary(row: {
    id: string;
    authorId: string;
    author: { username: string };
    title: string;
    description: string;
    difficulty: string;
    language: string;
    visibility: string;
    challengeType: string;
    status: string;
    reproduced: boolean;
    attempts: number;
    xpReward: number;
    filesJson: string;
    createdAt: Date;
  }): CommunityIssueSummary {
    const files = JSON.parse(row.filesJson) as CommunityFileItem[];
    return {
      id: row.id,
      authorId: row.authorId,
      authorUsername: row.author.username,
      title: row.title,
      description: row.description,
      difficulty: row.difficulty as Difficulty,
      language: 'typescript',
      visibility: row.visibility as CommunityVisibility,
      challengeType: row.challengeType as CommunityChallengeType,
      status: row.status as 'OPEN' | 'RESOLVED',
      reproduced: row.reproduced,
      attempts: row.attempts,
      xpReward: row.xpReward,
      hiddenFileCount: files.filter((f) => f.visibility === 'SERVER_HIDDEN').length,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private toDetail(
    row: Parameters<CommunityService['toSummary']>[0] & {
      inviteCode: string | null;
      publicTestsJson: string;
    },
    isAuthor: boolean,
  ): CommunityIssueDetail {
    const allFiles = JSON.parse(row.filesJson) as CommunityFileItem[];
    const visibleFiles = isAuthor
      ? allFiles
      : allFiles.filter((f) => f.visibility !== 'SERVER_HIDDEN');

    return {
      ...this.toSummary(row),
      inviteCode: isAuthor ? (row.inviteCode ?? undefined) : undefined,
      files: visibleFiles,
      publicTests: JSON.parse(row.publicTestsJson) as ChallengeFile,
    };
  }
}
