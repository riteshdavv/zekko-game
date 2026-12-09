import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { ChallengeFile, DuelQueueMode } from '@zekko/shared';
import type { Server, Socket } from 'socket.io';
import { DuelService } from './duel.service';

interface AuthedSocket extends Socket {
  data: {
    userId?: string;
    username?: string;
  };
}

@WebSocketGateway({
  cors: {
    origin: process.env.WEB_URL ?? 'http://localhost:3000',
    credentials: true,
  },
})
export class DuelGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly duelService: DuelService,
  ) {}

  async handleConnection(client: AuthedSocket) {
    try {
      const token =
        (client.handshake.auth?.token as string | undefined) ??
        client.handshake.headers.authorization?.replace('Bearer ', '');
      if (!token) {
        client.disconnect();
        return;
      }
      const payload = await this.jwtService.verifyAsync<{ sub: string; username: string }>(token);
      client.data.userId = payload.sub;
      client.data.username = payload.username;
    } catch {
      client.disconnect();
    }
  }

  async handleDisconnect(client: AuthedSocket) {
    if (client.data.userId) {
      await this.duelService.leaveQueue(client.data.userId);
    }
  }

  @SubscribeMessage('duel:join_queue')
  async handleJoinQueue(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { queueMode?: DuelQueueMode },
  ) {
    const userId = client.data.userId;
    if (!userId) return;

    const outcome = await this.duelService.joinQueue(
      userId,
      client.id,
      body?.queueMode ?? 'CLASSIC_DUEL',
    );

    if (!outcome.matched) {
      client.emit('duel:searching', { status: 'SEARCHING' });
      return;
    }

    const { match, socketIds } = outcome;
    for (const sid of socketIds) {
      const sock = this.server.sockets.sockets.get(sid);
      if (sock) {
        await sock.join(`match:${match.matchId}`);
      }
    }
    this.server.to(`match:${match.matchId}`).emit('duel:match_found', match);
  }

  @SubscribeMessage('duel:leave_queue')
  async handleLeaveQueue(@ConnectedSocket() client: AuthedSocket) {
    if (client.data.userId) {
      await this.duelService.leaveQueue(client.data.userId);
      client.emit('duel:left_queue');
    }
  }

  @SubscribeMessage('duel:create_invite')
  async handleCreateInvite(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { queueMode?: DuelQueueMode },
  ) {
    const userId = client.data.userId;
    if (!userId) return;
    const code = await this.duelService.createInvite(
      userId,
      client.id,
      body?.queueMode ?? 'CLASSIC_DUEL',
    );
    client.emit('duel:invite_created', { code });
  }

  @SubscribeMessage('duel:join_invite')
  async handleJoinInvite(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { code: string },
  ) {
    const userId = client.data.userId;
    if (!userId) return;
    try {
      const { match, socketIds } = await this.duelService.acceptInvite(
        body.code,
        userId,
        client.id,
      );
      for (const sid of socketIds) {
        const sock = this.server.sockets.sockets.get(sid);
        if (sock) {
          await sock.join(`match:${match.matchId}`);
        }
      }
      this.server.to(`match:${match.matchId}`).emit('duel:match_found', match);
    } catch (err) {
      client.emit('duel:error', {
        message: err instanceof Error ? err.message : 'Unable to join invite',
      });
    }
  }

  @SubscribeMessage('duel:join_match_room')
  async handleJoinMatchRoom(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { matchId: string },
  ) {
    const state = await this.duelService.getMatchState(body.matchId);
    if (!state) {
      client.emit('duel:error', { message: 'Match not found.' });
      return;
    }
    await client.join(`match:${body.matchId}`);
    client.emit('duel:state_update', state);
  }

  @SubscribeMessage('duel:typing_pulse')
  async handleTypingPulse(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { matchId: string },
  ) {
    if (!client.data.userId) return;
    client.to(`match:${body.matchId}`).emit('duel:impact', {
      fromUserId: client.data.userId,
      effect: 'PARTICLES',
    });
  }

  @SubscribeMessage('duel:run_tests')
  async handleRunTests(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { matchId: string; files: ChallengeFile[] },
  ) {
    const userId = client.data.userId;
    if (!userId) return;
    try {
      await client.join(`match:${body.matchId}`);
      const { match, result, impact } = await this.duelService.runOrSubmit(
        body.matchId,
        userId,
        body.files,
        false,
      );
      client.emit('duel:test_result', result);
      this.server.to(`match:${body.matchId}`).emit('duel:state_update', match);
      if (impact) {
        this.server.to(`match:${body.matchId}`).emit('duel:impact', impact);
      }
    } catch (err) {
      client.emit('duel:error', {
        message: err instanceof Error ? err.message : 'Test run failed',
      });
    }
  }

  @SubscribeMessage('duel:submit')
  async handleSubmit(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { matchId: string; files: ChallengeFile[] },
  ) {
    const userId = client.data.userId;
    if (!userId) return;
    try {
      await client.join(`match:${body.matchId}`);
      const { match, result, impact, newlyCompleted } = await this.duelService.runOrSubmit(
        body.matchId,
        userId,
        body.files,
        true,
      );
      client.emit('duel:test_result', result);
      this.server.to(`match:${body.matchId}`).emit('duel:state_update', match);
      if (impact) {
        this.server.to(`match:${body.matchId}`).emit('duel:impact', impact);
      }
      if (newlyCompleted) {
        this.server.to(`match:${body.matchId}`).emit('duel:completed', match);
      }
    } catch (err) {
      client.emit('duel:error', {
        message: err instanceof Error ? err.message : 'Submission failed',
      });
    }
  }
}
