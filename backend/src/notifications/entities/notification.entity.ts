import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { Appointment } from '../../appointments/entities/appointment.entity.js';
import {
  NotificationChannel,
  NotificationStatus,
  NotificationType,
} from '../../common/enums.js';
import { User } from '../../users/entities/user.entity.js';

@Entity('notification')
// Each user's notification page, newest first.
@Index('idx_notification_user_created', ['user', 'createdAt'])
export class Notification {
  @PrimaryGeneratedColumn('uuid', { name: 'notification_id' })
  id: string;

  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  user: Relation<User>;

  @ManyToOne(() => Appointment, { nullable: true, onDelete: 'SET NULL' })
  appointment: Relation<Appointment> | null;

  @Column({ type: 'enum', enum: NotificationType })
  type: NotificationType;

  @Column({
    type: 'enum',
    enum: NotificationChannel,
    default: NotificationChannel.EMAIL,
  })
  channel: NotificationChannel;

  @Column({ type: 'text' })
  message: string;

  @Column({
    type: 'enum',
    enum: NotificationStatus,
    default: NotificationStatus.PENDING,
  })
  status: NotificationStatus;

  @Column({ type: 'timestamptz', nullable: true })
  sentTime: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
