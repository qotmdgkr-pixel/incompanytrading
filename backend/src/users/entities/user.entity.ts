import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne,
  JoinColumn, CreateDateColumn, UpdateDateColumn,
} from 'typeorm';
import { Division } from '../../meta/entities/division.entity';
import { Team } from '../../meta/entities/team.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  password: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  nickname: string;

  @Column({ nullable: true, name: 'profile_image_url' })
  profileImageUrl: string;

  @Column({ nullable: true, name: 'division_id' })
  divisionId: string;

  @ManyToOne(() => Division, { nullable: true, eager: false })
  @JoinColumn({ name: 'division_id' })
  division: Division;

  @Column({ nullable: true, name: 'team_id' })
  teamId: string;

  @ManyToOne(() => Team, { nullable: true, eager: false })
  @JoinColumn({ name: 'team_id' })
  team: Team;

  @Column({ nullable: true, name: 'division_name' })
  divisionName: string;

  @Column({ nullable: true, name: 'team_name' })
  teamName: string;

  @Column({ nullable: true, name: 'role_name' })
  roleName: string;

  @Column({ default: false })
  isAdmin: boolean;

  @Column({ nullable: true, name: 'refresh_token' })
  refreshToken: string;

  @Column({ nullable: true, name: 'biometric_token' })
  biometricToken: string;

  @Column({ default: 'active' })
  status: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
