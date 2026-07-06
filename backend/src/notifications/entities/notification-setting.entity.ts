import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('notification_settings')
export class NotificationSetting {
  @PrimaryColumn({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ default: true, name: 'new_message' })
  newMessage: boolean;

  @Column({ default: true, name: 'favorite_status_change' })
  favoriteStatusChange: boolean;

  @Column({ default: true, name: 'new_chat_on_my_listing' })
  newChatOnMyListing: boolean;

  @Column({ default: true, name: 'review_request' })
  reviewRequest: boolean;

  @Column({ default: true })
  notice: boolean;
}
