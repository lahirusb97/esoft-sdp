import {
  Column,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  OneToOne,
  PrimaryColumn,
  type Relation,
} from 'typeorm';
import { Clinic } from '../../clinics/entities/clinic.entity.js';
import { AdminLevel } from '../../common/enums.js';
import { User } from './user.entity.js';

@Entity('administrator')
export class Administrator {
  @PrimaryColumn('uuid')
  userId: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: Relation<User>;

  @Column({ type: 'enum', enum: AdminLevel, default: AdminLevel.STANDARD })
  adminLevel: AdminLevel;

  @ManyToMany(() => Clinic)
  @JoinTable({ name: 'administrator_clinic' })
  clinics: Relation<Clinic[]>;
}
