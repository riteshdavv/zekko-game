import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { getLevelFromXp, getRankFromRating, SHIP_CATALOG, TRAIL_CATALOG } from '@zekko/shared';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(username: string, email: string, password: string) {
    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanUsername || cleanUsername.length < 3) {
      throw new ConflictException('Username must be at least 3 characters.');
    }
    if (!cleanEmail.includes('@')) {
      throw new ConflictException('Valid email is required.');
    }
    if (!password || password.length < 6) {
      throw new ConflictException('Password must be at least 6 characters.');
    }

    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [{ username: cleanUsername }, { email: cleanEmail }],
      },
    });
    if (existing) {
      throw new ConflictException('Username or email already registered.');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await this.prisma.user.create({
      data: {
        username: cleanUsername,
        email: cleanEmail,
        passwordHash,
        rating: 1000,
        rank: getRankFromRating(1000),
        xp: 0,
        level: getLevelFromXp(0),
      },
    });

    const token = await this.jwtService.signAsync({
      sub: user.id,
      username: user.username,
    });

    return { token, user: this.sanitizeUser(user) };
  }

  async login(identifier: string, password: string) {
    const clean = identifier.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: clean }, { username: clean }],
      },
    });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    const token = await this.jwtService.signAsync({
      sub: user.id,
      username: user.username,
    });

    return { token, user: this.sanitizeUser(user) };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('Pilot not found.');
    }
    return this.sanitizeUser(user);
  }

  async updateCosmetics(userId: string, shipModel?: string, engineTrail?: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('Pilot not found.');
    }

    if (shipModel) {
      const ship = SHIP_CATALOG.find((s) => s.id === shipModel);
      if (!ship) throw new ConflictException('Unknown ship model.');
      if (user.level < ship.unlockLevel) {
        throw new ForbiddenException(`Reach Level ${ship.unlockLevel} to unlock ${ship.name}.`);
      }
    }

    if (engineTrail) {
      const trail = TRAIL_CATALOG.find((t) => t.id === engineTrail);
      if (!trail) throw new ConflictException('Unknown engine trail.');
      if (user.level < trail.unlockLevel) {
        throw new ForbiddenException(`Reach Level ${trail.unlockLevel} to unlock ${trail.name}.`);
      }
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(shipModel ? { shipModel } : {}),
        ...(engineTrail ? { engineTrail } : {}),
      },
    });
    return this.sanitizeUser(updated);
  }

  sanitizeUser(user: {
    id: string;
    username: string;
    email: string;
    rating: number;
    rank: string;
    xp: number;
    level: number;
    wins: number;
    losses: number;
    shipModel: string;
    engineTrail: string;
    createdAt: Date;
  }) {
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      rating: user.rating,
      rank: user.rank,
      xp: user.xp,
      level: user.level,
      wins: user.wins,
      losses: user.losses,
      shipModel: user.shipModel,
      engineTrail: user.engineTrail,
      createdAt: user.createdAt.toISOString(),
    };
  }
}
