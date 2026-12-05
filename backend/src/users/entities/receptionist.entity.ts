import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryColumn,
  type Relation,
} from 'typeorm';
import { Clinic } from '../../clinics/entities/clinic.entity.js';
import { User } from './user.entity.js';

@Entity('receptionist')
export class Receptionist {
  @PrimaryColumn('uuid')
  userId: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: Relation<User>;

  @ManyToOne(() => Clinic, { nullable: false })
  clinic: Relation<Clinic>;

  @Column({ type: 'varchar', nullable: true })
  deskExtension: string | null;
}
