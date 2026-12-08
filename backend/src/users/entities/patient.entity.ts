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
import { ConsultationType, Gender } from '../../common/enums.js';
import { User } from './user.entity.js';

@Entity('patient')
export class Patient {
  @PrimaryColumn('uuid')
  userId: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: Relation<User>;

  @Column({ type: 'date', nullable: true })
  dateOfBirth: string | null;

  @Column({ type: 'enum', enum: Gender, nullable: true })
  gender: Gender | null;

  @Column({ type: 'varchar', nullable: true })
  address: string | null;

  @Column({ type: 'varchar', nullable: true })
  apptPreferences: string | null;

  /** The clinic the patient usually wants to visit; booking starts there. */
  @Column({ type: 'uuid', nullable: true })
  preferredClinicId: string | null;

  @ManyToOne(() => Clinic, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'preferred_clinic_id' })
  preferredClinic: Relation<Clinic> | null;

  @Column({ type: 'enum', enum: ConsultationType, nullable: true })
  preferredConsultationType: ConsultationType | null;
}
