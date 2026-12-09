import { io, type Socket } from 'socket.io-client';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? 'http://localhost:4000';

let socketInstance: Socket | null = null;
let socketToken: string | null = null;

export function getDuelSocket(token: string): Socket {
  if (socketInstance && socketToken === token) {
    if (!socketInstance.connected && !socketInstance.active) {
      socketInstance.connect();
    }
    return socketInstance;
  }
  if (socketInstance) {
    socketInstance.disconnect();
  }
  socketToken = token;
  socketInstance = io(WS_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });
  return socketInstance;
}

export function disconnectDuelSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
    socketToken = null;
  }
}
