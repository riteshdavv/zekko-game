export type RankTier =
  | 'CADET'
  | 'NAVIGATOR'
  | 'ACE_PILOT'
  | 'STELLAR_CAPTAIN'
  | 'GALACTIC_LEGEND';

export type Difficulty = 'EASY' | 'INTERMEDIATE' | 'HARD';

export type GameMode =
  | 'DEBUG_DUEL'
  | 'BUG_HUNT'
  | 'CODE_SURVIVAL'
  | 'BOSS_FIGHT'
  | 'CO_OP_RESCUE';

export type FileVisibility = 'PUBLIC_EDITABLE' | 'PUBLIC_READONLY' | 'SERVER_HIDDEN';

export type CommunityVisibility = 'PUBLIC' | 'PRIVATE';

export type CommunityChallengeType = 'COMMUNITY_FIX' | 'COMMUNITY_FIX_DUEL';

export type SubmissionReviewStatus =
  | 'PENDING'
  | 'VALIDATED'
  | 'ACCEPTED'
  | 'CHANGES_REQUESTED';

export interface CommunityFileItem {
  path: string;
  content: string;
  visibility: FileVisibility;
}

export interface SecretScanFinding {
  path: string;
  rule: string;
  severity: 'HIGH' | 'MEDIUM';
  snippet: string;
}

export interface CommunityIssueSummary {
  id: string;
  authorId: string;
  authorUsername: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  language: SupportedLanguage;
  visibility: CommunityVisibility;
  challengeType: CommunityChallengeType;
  status: 'OPEN' | 'RESOLVED';
  reproduced: boolean;
  attempts: number;
  xpReward: number;
  hiddenFileCount: number;
  createdAt: string;
}

export interface CommunityIssueDetail extends CommunityIssueSummary {
  inviteCode?: string;
  files: CommunityFileItem[];
  publicTests: ChallengeFile;
}

export interface CommunitySubmissionItem {
  id: string;
  issueId: string;
  issueTitle?: string;
  solverId: string;
  solverUsername: string;
  files: ChallengeFile[];
  allPassed: boolean;
  publicPassed: number;
  publicTotal: number;
  hiddenPassed: number;
  hiddenTotal: number;
  status: SubmissionReviewStatus;
  authorNote?: string | null;
  createdAt: string;
}

export interface SurvivalSessionState {
  sessionId: string;
  userId: string;
  livesRemaining: number;
  maxLives: number;
  round: number;
  clearedChallengeIds: string[];
  currentChallenge: ChallengePublic;
  status: 'ACTIVE' | 'ELIMINATED' | 'VICTORY';
  score: number;
}

export interface BossPhaseSpec {
  id: string;
  title: string;
  subsystem: string;
  critical: boolean;
  testFile: ChallengeFile;
}

export interface BossFightPublic {
  id: string;
  title: string;
  subtitle: string;
  difficulty: Difficulty;
  xpReward: number;
  description: string;
  files: ChallengeFile[];
  phases: Array<{ id: string; title: string; subsystem: string; critical: boolean }>;
}

export interface BossFightFull extends BossFightPublic {
  phaseSpecs: BossPhaseSpec[];
}

export interface CoopMember {
  userId: string;
  username: string;
}

export interface CoopRoomState {
  roomId: string;
  inviteCode: string;
  scenarioId: string;
  title: string;
  description: string;
  files: ChallengeFile[];
  fileOwners: Record<string, CoopMember>;
  members: CoopMember[];
  serviceHealthPct: number;
  testsPassed: number;
  testsTotal: number;
  status: 'ACTIVE' | 'RESCUED' | 'EXPIRED';
  startedAt: number;
  endsAt: number;
}

export interface ReplayEvent {
  id: string;
  timestamp: number;
  offsetMs: number;
  userId: string;
  username: string;
  type: 'MATCH_START' | 'RUN_TESTS' | 'SUBMIT' | 'COMPLETED';
  publicPassed: number;
  publicTotal: number;
  allPassed: boolean;
  codeSnapshot?: string;
  summary: string;
}

export interface MatchReplayData {
  matchId: string;
  challengeTitle: string;
  winnerId: string | null;
  durationMs: number | null;
  events: ReplayEvent[];
}

export interface SeasonInfo {
  id: string;
  name: string;
  number: number;
  active: boolean;
  startsAt: string;
  endsAt: string;
}

export interface TournamentSummary {
  id: string;
  title: string;
  difficulty: Difficulty;
  language: SupportedLanguage;
  maxPlayers: number;
  status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED';
  participantCount: number;
  joined: boolean;
  startsAt: string;
}

export type DuelQueueMode = 'CLASSIC_DUEL' | 'COPILOT_DUEL' | 'BUG_HUNT';

export type PropulsionStage = 'IGNITION' | 'ACCELERATION' | 'OVERDRIVE' | 'WARP';

export type ImpactEffectType =
  | 'PARTICLES'
  | 'CLUSTER'
  | 'SMALL_ASTEROID'
  | 'ASTEROID_WAVE'
  | 'ENERGY_PROJECTILE'
  | 'WARP_BURST';

export interface PlayerProfile {
  id: string;
  username: string;
  email?: string;
  rating: number;
  rank: RankTier;
  xp: number;
  level: number;
  wins: number;
  losses: number;
  shipModel: string;
  engineTrail: string;
  createdAt: string;
}

export interface CosmeticItem {
  id: string;
  name: string;
  unlockLevel: number;
  description: string;
}

export const SHIP_CATALOG: CosmeticItem[] = [
  { id: 'interceptor-mk1', name: 'Interceptor MK-I', unlockLevel: 1, description: 'Standard-issue Hangar interceptor.' },
  { id: 'phantom-wing', name: 'Phantom Wing', unlockLevel: 2, description: 'Swept-wing stealth debugger.' },
  { id: 'solar-spear', name: 'Solar Spear', unlockLevel: 4, description: 'High-velocity twin-fin cruiser.' },
  { id: 'nebula-dreadnought', name: 'Nebula Sovereign', unlockLevel: 6, description: 'Apex command hull for veteran pilots.' },
];

export const TRAIL_CATALOG: CosmeticItem[] = [
  { id: 'cyan-ion', name: 'Cyan Ion', unlockLevel: 1, description: 'Classic electric-blue thruster.' },
  { id: 'violet-plasma', name: 'Violet Plasma', unlockLevel: 2, description: 'Cosmic violet plasma stream.' },
  { id: 'emerald-flux', name: 'Emerald Flux', unlockLevel: 3, description: 'High-efficiency emerald burn.' },
  { id: 'solar-gold', name: 'Solar Gold', unlockLevel: 5, description: 'Radiant gold overdrive trail.' },
];

export interface ChallengeHintSet {
  level1: string; // Conceptual nudge
  level2: string; // Relevant code section
  level3: string; // Specific debugging clue
  solutionExplanation: string; // Post-submission or practice explanation
}

export interface ChallengeFile {
  path: string;
  content: string;
  readOnly?: boolean;
}

export interface ChallengeDocRef {
  title: string;
  url: string;
  summary: string;
}

export interface ChallengeDebrief {
  codeBreakdown: Array<{
    section: string;
    explanation: string;
  }>;
  realWorldScenarios: Array<{
    title: string;
    context: string;
    prevention: string;
  }>;
}

export type SupportedLanguage = 'typescript' | 'python';

export interface ChallengePublic {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  difficulty: Difficulty;
  language: SupportedLanguage;
  sector: string; // Campaign planet/sector name
  order: number;
  xpReward: number;
  timeLimitSeconds: number;
  description: string;
  concepts: string[];
  docs: ChallengeDocRef[];
  files: ChallengeFile[];
  publicTests: ChallengeFile;
}

export interface ChallengeFull extends ChallengePublic {
  hiddenTests: ChallengeFile;
  referenceSolution: string;
  hints: ChallengeHintSet;
  debrief: ChallengeDebrief;
}

export interface TestCaseResult {
  name: string;
  status: 'passed' | 'failed';
  durationMs?: number;
  error?: string;
}

export interface ExecutionResult {
  jobId: string;
  compiled: boolean;
  compileError?: string;
  publicPassed: number;
  publicTotal: number;
  hiddenPassed: number;
  hiddenTotal: number;
  allPassed: boolean;
  durationMs: number;
  testCases: TestCaseResult[];
  stdout: string;
  stderr: string;
  timedOut: boolean;
}

export interface ExecutionJobPayload {
  jobId: string;
  userId: string;
  challengeId: string;
  matchId?: string;
  language?: SupportedLanguage;
  mode: 'CAMPAIGN' | 'DUEL_RUN' | 'DUEL_SUBMIT';
  files: ChallengeFile[];
  publicTestFile: ChallengeFile;
  hiddenTestFile?: ChallengeFile;
  submittedAt: number;
}

export interface DuelPlayerState {
  userId: string;
  username: string;
  rating: number;
  rank: RankTier;
  level: number;
  shipModel: string;
  propulsion: PropulsionStage;
  publicPassed: number;
  publicTotal: number;
  compiled: boolean;
  lastImpact?: ImpactEffectType;
  finished: boolean;
  isWinner: boolean;
}

export interface DuelMatchState {
  matchId: string;
  challenge: ChallengePublic;
  queueMode: DuelQueueMode;
  status: 'WAITING' | 'ACTIVE' | 'COMPLETED' | 'EXPIRED';
  startedAt: number;
  endsAt: number;
  players: [DuelPlayerState, DuelPlayerState];
  winnerId: string | null;
  ratingChanges?: Record<string, { before: number; after: number; delta: number }>;
}

export function getRankFromRating(rating: number): RankTier {
  if (rating >= 1800) return 'GALACTIC_LEGEND';
  if (rating >= 1550) return 'STELLAR_CAPTAIN';
  if (rating >= 1350) return 'ACE_PILOT';
  if (rating >= 1150) return 'NAVIGATOR';
  return 'CADET';
}

export function getLevelFromXp(xp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(xp / 100)) + 1);
}

export function getPropulsionFromProgress(
  compiled: boolean,
  passed: number,
  total: number,
  allValidated: boolean,
): PropulsionStage {
  if (allValidated) return 'WARP';
  if (total > 0 && passed === total) return 'OVERDRIVE';
  if (passed > 0 || compiled) return 'ACCELERATION';
  return 'IGNITION';
}
