import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { CoopService } from './coop.service';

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
export class CoopGateway implements OnGatewayConnection {
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly coopService: CoopService,
  ) {}

  async handleConnection(client: AuthedSocket) {
    try {
      const token =
        (client.handshake.auth?.token as string | undefined) ??
        client.handshake.headers.authorization?.replace('Bearer ', '');
      if (!token) return;
      const payload = await this.jwtService.verifyAsync<{ sub: string; username: string }>(token);
      client.data.userId = payload.sub;
      client.data.username = payload.username;
    } catch {
      // Handled by primary gateway
    }
  }

  @SubscribeMessage('coop:create_room')
  async handleCreate(@ConnectedSocket() client: AuthedSocket) {
    if (!client.data.userId || !client.data.username) return;
    const state = await this.coopService.createRoom(client.data.userId, client.data.username);
    await client.join(`coop:${state.roomId}`);
    client.emit('coop:state_update', state);
  }

  @SubscribeMessage('coop:join_room')
  async handleJoin(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { inviteCode: string },
  ) {
    if (!client.data.userId || !client.data.username) return;
    try {
      const state = await this.coopService.joinRoom(
        body.inviteCode,
        client.data.userId,
        client.data.username,
      );
      await client.join(`coop:${state.roomId}`);
      this.server.to(`coop:${state.roomId}`).emit('coop:state_update', state);
    } catch (err) {
      client.emit('coop:error', {
        message: err instanceof Error ? err.message : 'Unable to join room',
      });
    }
  }

  @SubscribeMessage('coop:claim_file')
  async handleClaim(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { roomId: string; path: string },
  ) {
    if (!client.data.userId || !client.data.username) return;
    const state = await this.coopService.claimFile(
      body.roomId,
      body.path,
      client.data.userId,
      client.data.username,
    );
    this.server.to(`coop:${state.roomId}`).emit('coop:state_update', state);
  }

  @SubscribeMessage('coop:edit_file')
  async handleEdit(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { roomId: string; path: string; content: string },
  ) {
    if (!client.data.userId) return;
    const state = await this.coopService.updateFile(body.roomId, body.path, body.content);
    client.to(`coop:${state.roomId}`).emit('coop:state_update', state);
  }

  @SubscribeMessage('coop:run_recovery')
  async handleRun(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { roomId: string },
  ) {
    if (!client.data.userId) return;
    try {
      const { state, result } = await this.coopService.runRecovery(body.roomId, client.data.userId);
      this.server.to(`coop:${state.roomId}`).emit('coop:state_update', state);
      this.server.to(`coop:${state.roomId}`).emit('coop:test_result', result);
    } catch (err) {
      client.emit('coop:error', {
        message: err instanceof Error ? err.message : 'Recovery check failed',
      });
    }
  }
}
