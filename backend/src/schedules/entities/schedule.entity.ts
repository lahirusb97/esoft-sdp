import {
  Column,
  Entity,
  Index,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  VersionColumn,
  type Relation,
} from 'typeorm';
import { Appointment } from '../../appointments/entities/appointment.entity.js';
import { Clinic } from '../../clinics/entities/clinic.entity.js';
import { ConsultationType, ScheduleStatus } from '../../common/enums.js';
import { Doctor } from '../../users/entities/doctor.entity.js';

@Entity('schedule')
@Index(['doctor', 'date'])
export class Schedule {
  @PrimaryGeneratedColumn('uuid', { name: 'schedule_id' })
  id: string;

  @ManyToOne(() => Doctor, { nullable: false })
  doctor: Relation<Doctor>;

  @ManyToOne(() => Clinic, { nullable: false })
  clinic: Relation<Clinic>;

  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'time' })
  startTime: string;

  @Column({ type: 'time' })
  endTime: string;

  @Column({
    type: 'enum',
    enum: ConsultationType,
    default: ConsultationType.IN_PERSON,
  })
  consultationType: ConsultationType;

  @Column({ type: 'enum', enum: ScheduleStatus, default: ScheduleStatus.OPEN })
  status: ScheduleStatus;

  @VersionColumn()
  version: number;

  @OneToMany(() => Appointment, (a) => a.schedule)
  appointments: Relation<Appointment[]>;
}
