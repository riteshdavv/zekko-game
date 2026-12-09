import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('zekko-pilot-2026', 10);

  const demoPilots = [
    { username: 'aria_vanguard', email: 'aria@zekko.dev', rating: 1840, rank: 'GALACTIC_LEGEND', xp: 4200, level: 7, wins: 28, losses: 4 },
    { username: 'kael_orbit', email: 'kael@zekko.dev', rating: 1610, rank: 'STELLAR_CAPTAIN', xp: 2850, level: 6, wins: 19, losses: 6 },
    { username: 'nova_pulse', email: 'nova@zekko.dev', rating: 1410, rank: 'ACE_PILOT', xp: 1900, level: 5, wins: 14, losses: 7 },
    { username: 'lyra_async', email: 'lyra@zekko.dev', rating: 1220, rank: 'NAVIGATOR', xp: 980, level: 4, wins: 8, losses: 5 },
  ];

  for (const pilot of demoPilots) {
    await prisma.user.upsert({
      where: { username: pilot.username },
      update: {},
      create: {
        ...pilot,
        passwordHash,
      },
    });
  }

  console.log('Seeded Zekko demo pilots.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
