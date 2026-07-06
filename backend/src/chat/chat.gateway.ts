import {
  WebSocketGateway, WebSocketServer, SubscribeMessage,
  MessageBody, ConnectedSocket, OnGatewayConnection, OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ChatService } from './chat.service';

@WebSocketGateway({
  cors: { origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true },
  namespace: '/chat',
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private userSocketMap = new Map<string, string>();

  constructor(
    private readonly chatService: ChatService,
    private readonly jwtService: JwtService,
  ) {}

  handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.query?.token;
      const payload = this.jwtService.verify(token as string, {
        secret: process.env.JWT_ACCESS_SECRET || 'access-secret',
      });
      client.data.userId = payload.sub;
      this.userSocketMap.set(payload.sub, client.id);
      // Join personal room so we can emit to this user from anywhere
      client.join(`user:${payload.sub}`);
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    if (client.data.userId) {
      this.userSocketMap.delete(client.data.userId);
    }
  }

  @SubscribeMessage('joinRoom')
  handleJoinRoom(@ConnectedSocket() client: Socket, @MessageBody() roomId: string) {
    client.join(roomId);
    this.chatService.markRead(roomId, client.data.userId);
  }

  @SubscribeMessage('leaveRoom')
  handleLeaveRoom(@ConnectedSocket() client: Socket, @MessageBody() roomId: string) {
    client.leave(roomId);
  }

  @SubscribeMessage('sendMessage')
  async handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: string; content: string; type?: 'text' | 'image' },
  ) {
    const msg = await this.chatService.saveMessage(
      data.roomId,
      client.data.userId,
      data.content,
      data.type || 'text',
    );
    this.server.to(data.roomId).emit('newMessage', msg);

    // Notify recipient's personal room for real-time badge update
    const recipientId = await this.chatService.getRecipientId(data.roomId, client.data.userId);
    if (recipientId) {
      this.server.to(`user:${recipientId}`).emit('chatUpdate', { roomId: data.roomId });
    }

    return msg;
  }

  @SubscribeMessage('markRead')
  handleMarkRead(@ConnectedSocket() client: Socket, @MessageBody() roomId: string) {
    this.chatService.markRead(roomId, client.data.userId);
    this.server.to(roomId).emit('messagesRead', { roomId, userId: client.data.userId });
  }
}
