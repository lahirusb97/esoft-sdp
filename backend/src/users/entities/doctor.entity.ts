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
import { Service } from '../../services/entities/service.entity.js';
import { User } from './user.entity.js';

@Entity('doctor')
export class Doctor {
  @PrimaryColumn('uuid')
  userId: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: Relation<User>;

  @Column()
  specialisation: string;

  @Column({ unique: true })
  licenseNumber: string;

  @ManyToMany(() => Clinic)
  @JoinTable({ name: 'doctor_clinic' })
  clinics: Relation<Clinic[]>;

  @ManyToMany(() => Service)
  @JoinTable({ name: 'doctor_service' })
  services: Relation<Service[]>;
}
