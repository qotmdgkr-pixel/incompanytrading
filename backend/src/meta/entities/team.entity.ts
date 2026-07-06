import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Division } from './division.entity';

@Entity('teams')
export class Team {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ name: 'division_id' })
  divisionId: string;

  @ManyToOne(() => Division, (div) => div.teams)
  @JoinColumn({ name: 'division_id' })
  division: Division;
}
