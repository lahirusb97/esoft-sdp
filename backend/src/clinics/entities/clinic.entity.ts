import {
  Column,
  Entity,
  JoinTable,
  ManyToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { Service } from '../../services/entities/service.entity.js';

@Entity('clinic')
export class Clinic {
  @PrimaryGeneratedColumn('uuid', { name: 'clinic_id' })
  id: string;

  @Column()
  name: string;

  @Column()
  location: string;

  @Column()
  contactEmail: string;

  @Column({ default: true })
  isActive: boolean;

  @ManyToMany(() => Service)
  @JoinTable({ name: 'clinic_service' })
  services: Relation<Service[]>;
}
