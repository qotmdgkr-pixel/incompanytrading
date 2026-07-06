import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, IsNull, Repository } from 'typeorm';
import { ChatRoom } from './entities/chat-room.entity';
import { Message } from './entities/message.entity';
import { Listing } from '../listings/entities/listing.entity';
import { Notification } from '../notifications/entities/notification.entity';

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(ChatRoom)
    private readonly roomRepo: Repository<ChatRoom>,
    @InjectRepository(Message)
    private readonly messageRepo: Repository<Message>,
    @InjectRepository(Listing)
    private readonly listingRepo: Repository<Listing>,
    @InjectRepository(Notification)
    private readonly notifRepo: Repository<Notification>,
  ) {}

  async getOrCreateRoom(listingId: string, buyerId: string) {
    const listing = await this.listingRepo.findOne({ where: { id: listingId } });
    if (!listing) throw new NotFoundException('게시글을 찾을 수 없습니다.');
    if (listing.userId === buyerId) throw new ForbiddenException('본인 게시글에는 채팅할 수 없습니다.');

    let room = await this.roomRepo.findOne({
      where: { listingId, buyerId },
    });
    if (!room) {
      room = await this.roomRepo.save({
        listingId,
        sellerId: listing.userId,
        buyerId,
      });

      await this.notifRepo.save({
        userId: listing.userId,
        type: 'new_chat',
        title: '새 채팅',
        body: `"${listing.title}" 게시글에 새 채팅이 시작되었습니다.`,
        targetUrl: `/chat/${room.id}`,
      });
    }

    return this.roomRepo.findOne({
      where: { id: room.id },
      relations: ['listing', 'listing.images', 'seller', 'buyer'],
    });
  }

  async getUserRooms(userId: string) {
    const rooms = await this.roomRepo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.listing', 'l')
      .leftJoinAndSelect('l.images', 'img')
      .leftJoinAndSelect('r.seller', 'seller')
      .leftJoinAndSelect('r.buyer', 'buyer')
      .where(
        '(r.sellerId = :uid AND r.sellerLeftAt IS NULL) OR (r.buyerId = :uid AND r.buyerLeftAt IS NULL)',
        { uid: userId },
      )
      .orderBy('r.createdAt', 'DESC')
      .getMany();

    return Promise.all(
      rooms.map(async (room) => {
        const lastMessage = await this.messageRepo.findOne({
          where: { roomId: room.id },
          order: { createdAt: 'DESC' },
        });
        const unreadCount = await this.messageRepo.count({
          where: { roomId: room.id, senderId: Not(userId), readAt: IsNull() },
        });
        return { ...room, lastMessage, unreadCount };
      }),
    );
  }

  async getMessages(roomId: string, userId: string) {
    const room = await this.roomRepo.findOne({ where: { id: roomId } });
    if (!room) throw new NotFoundException();
    if (room.sellerId !== userId && room.buyerId !== userId) throw new ForbiddenException();

    await this.messageRepo
      .createQueryBuilder()
      .update(Message)
      .set({ readAt: new Date() })
      .where('roomId = :roomId AND senderId != :userId AND readAt IS NULL', { roomId, userId })
      .execute();

    return this.messageRepo.find({
      where: { roomId },
      relations: ['sender'],
      order: { createdAt: 'ASC' },
    });
  }

  async saveMessage(
    roomId: string,
    senderId: string,
    content: string,
    type: 'text' | 'image' | 'system' = 'text',
  ) {
    const room = await this.roomRepo.findOne({ where: { id: roomId } });
    if (!room) throw new NotFoundException();

    const msg = await this.messageRepo.save({ roomId, senderId, content, type });
    const full = await this.messageRepo.findOne({
      where: { id: msg.id },
      relations: ['sender'],
    });

    const recipientId = room.sellerId === senderId ? room.buyerId : room.sellerId;
    await this.notifRepo.save({
      userId: recipientId,
      type: 'new_message',
      title: '새 메시지',
      body: type === 'image' ? '사진을 보냈습니다.' : content,
      targetUrl: `/chat/${roomId}`,
    });

    return full;
  }

  async markRead(roomId: string, userId: string) {
    await this.messageRepo
      .createQueryBuilder()
      .update(Message)
      .set({ readAt: new Date() })
      .where('roomId = :roomId AND senderId != :userId AND readAt IS NULL', { roomId, userId })
      .execute();
  }

  async getRecipientId(roomId: string, senderId: string): Promise<string | null> {
    const room = await this.roomRepo.findOne({ where: { id: roomId } });
    if (!room) return null;
    return room.sellerId === senderId ? room.buyerId : room.sellerId;
  }

  async leaveRoom(roomId: string, userId: string): Promise<void> {
    const room = await this.roomRepo.findOne({ where: { id: roomId } });
    if (!room) throw new NotFoundException('채팅방을 찾을 수 없습니다.');
    if (room.sellerId !== userId && room.buyerId !== userId) {
      throw new ForbiddenException();
    }

    if (room.sellerId === userId) {
      room.sellerLeftAt = new Date();
    } else {
      room.buyerLeftAt = new Date();
    }
    await this.roomRepo.save(room);

    // 양쪽 모두 나갔으면 메시지도 삭제 후 방 삭제
    if (room.sellerLeftAt && room.buyerLeftAt) {
      await this.messageRepo.delete({ roomId });
      await this.roomRepo.delete(roomId);
    }
  }
}
