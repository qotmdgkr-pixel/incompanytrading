import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne,
  JoinColumn, CreateDateColumn, UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('notices')
export class Notice {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'admin_id' })
  adminId: string;

  @ManyToOne(() => User, { eager: false })
  @JoinColumn({ name: 'admin_id' })
  admin: User;

  @Column()
  title: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ default: false, name: 'is_banner' })
  isBanner: boolean;

  @Column({ default: false, name: 'is_push' })
  isPush: boolean;

  @Column({ nullable: true, name: 'published_from' })
  publishedFrom: Date;

  @Column({ nullable: true, name: 'published_until' })
  publishedUntil: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
