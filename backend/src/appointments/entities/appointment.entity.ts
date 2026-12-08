import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  type Relation,
} from 'typeorm';
import { AppointmentStatus } from '../../common/enums.js';
import { Schedule } from '../../schedules/entities/schedule.entity.js';
import { Service } from '../../services/entities/service.entity.js';
import { Patient } from '../../users/entities/patient.entity.js';
import { Receptionist } from '../../users/entities/receptionist.entity.js';

@Entity('appointment')
// A slot can hold only one appointment that has not been cancelled.
@Index('uq_appointment_active_slot', ['schedule'], {
  unique: true,
  where: `"status" <> 'CANCELLED'`,
})
// Patients' own lists and status filters (dashboards, reports, reminders).
@Index('idx_appointment_patient', ['patient'])
@Index('idx_appointment_status', ['status'])
export class Appointment {
  @PrimaryGeneratedColumn('uuid', { name: 'appointment_id' })
  id: string;

  @ManyToOne(() => Patient, { nullable: false })
  patient: Relation<Patient>;

  @ManyToOne(() => Schedule, (s) => s.appointments, { nullable: false })
  schedule: Relation<Schedule>;

  @ManyToOne(() => Service, { nullable: true })
  service: Relation<Service> | null;

  @ManyToOne(() => Receptionist, { nullable: true })
  receptionist: Relation<Receptionist> | null;

  @Column({
    type: 'enum',
    enum: AppointmentStatus,
    default: AppointmentStatus.BOOKED,
  })
  status: AppointmentStatus;

  @CreateDateColumn({ type: 'timestamptz' })
  bookedDate: Date;

  @Column({ type: 'varchar', nullable: true })
  reason: string | null;

  @Column({ type: 'varchar', nullable: true })
  cancelReason: string | null;

  /** When the "appointment is approaching" reminder was sent; null if not yet. */
  @Column({ type: 'timestamptz', nullable: true })
  reminderSentAt: Date | null;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
