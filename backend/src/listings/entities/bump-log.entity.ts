import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('bump_logs')
export class BumpLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'listing_id' })
  listingId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
