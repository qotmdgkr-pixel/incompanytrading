import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne,
  JoinColumn, OneToMany, CreateDateColumn, DeleteDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Listing } from '../../listings/entities/listing.entity';
import { Message } from './message.entity';

@Entity('chat_rooms')
export class ChatRoom {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'listing_id' })
  listingId: string;

  @ManyToOne(() => Listing, { eager: true })
  @JoinColumn({ name: 'listing_id' })
  listing: Listing;

  @Column({ name: 'seller_id' })
  sellerId: string;

  @ManyToOne(() => User, { eager: true })
  @JoinColumn({ name: 'seller_id' })
  seller: User;

  @Column({ name: 'buyer_id' })
  buyerId: string;

  @ManyToOne(() => User, { eager: true })
  @JoinColumn({ name: 'buyer_id' })
  buyer: User;

  @OneToMany(() => Message, (m) => m.room)
  messages: Message[];

  @Column({ name: 'seller_left_at', type: 'timestamptz', nullable: true })
  sellerLeftAt: Date | null;

  @Column({ name: 'buyer_left_at', type: 'timestamptz', nullable: true })
  buyerLeftAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
