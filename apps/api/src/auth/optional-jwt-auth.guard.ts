import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class OptionalJwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const authHeader: string | undefined = req.headers?.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const payload = await this.jwtService.verifyAsync<{
          sub: string;
          username: string;
        }>(authHeader.slice(7));
        req.user = { userId: payload.sub, username: payload.username };
      } catch {
        // Ignore invalid optional token
      }
    }
    return true;
  }
}
