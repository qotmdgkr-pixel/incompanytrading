import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne,
  JoinColumn, OneToMany, CreateDateColumn, UpdateDateColumn, Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { ListingImage } from './listing-image.entity';

export type ListingStatus = 'sale' | 'reserved' | 'completed' | 'hidden';
export type ListingType = 'sale' | 'share';
export type ListingCategory =
  | 'electronics' | 'fashion' | 'books' | 'furniture'
  | 'food' | 'sports' | 'living' | 'etc';

@Entity('listings')
export class Listing {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => User, { eager: false })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'int', default: 0 })
  price: number;

  @Column({ name: 'negotiate_price', default: false })
  negotiatePrice: boolean;

  @Column({ default: 'etc' })
  category: ListingCategory;

  @Column({ default: 'sale' })
  status: ListingStatus;

  @Column({ name: 'listing_type', default: 'sale' })
  type: ListingType;

  @Column({ nullable: true })
  location: string;

  @Column({ name: 'view_count', default: 0 })
  viewCount: number;

  @OneToMany(() => ListingImage, (img) => img.listing, { cascade: true, eager: true })
  images: ListingImage[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
