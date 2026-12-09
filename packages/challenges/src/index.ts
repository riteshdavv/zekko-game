import type { ChallengeDebrief, ChallengeFull, ChallengePublic } from '@zekko/shared';
import { CURATED_CHALLENGES } from './data.js';

export { CURATED_CHALLENGES };
export { BOSS_FIGHTS, toPublicBossFight } from './boss-fights.js';
export { COOP_SCENARIOS } from './coop-scenarios.js';

export function toPublicChallenge(ch: ChallengeFull): ChallengePublic {
  const { hiddenTests: _h, referenceSolution: _r, hints: _hi, debrief: _d, ...pub } = ch;
  return pub;
}

export function getChallengeById(id: string): ChallengeFull | undefined {
  return CURATED_CHALLENGES.find((c) => c.id === id || c.slug === id);
}

export function getChallengeDebrief(id: string): ChallengeDebrief | undefined {
  return getChallengeById(id)?.debrief;
}

export function listPublicChallenges(): ChallengePublic[] {
  return [...CURATED_CHALLENGES]
    .sort((a, b) => a.order - b.order)
    .map(toPublicChallenge);
}
