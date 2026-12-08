import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { TicketStatus, TicketType } from '../../common/enums.js';
import { Administrator } from '../../users/entities/administrator.entity.js';
import { Patient } from '../../users/entities/patient.entity.js';

@Entity('support_ticket')
// Each patient's own tickets on the Support page.
@Index('idx_support_ticket_patient', ['patient'])
export class SupportTicket {
  @PrimaryGeneratedColumn('uuid', { name: 'ticket_id' })
  id: string;

  @ManyToOne(() => Patient, { nullable: false })
  patient: Relation<Patient>;

  @ManyToOne(() => Administrator, { nullable: true })
  admin: Relation<Administrator> | null;

  @Column({ type: 'enum', enum: TicketType })
  type: TicketType;

  @Column()
  subject: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'enum', enum: TicketStatus, default: TicketStatus.OPEN })
  status: TicketStatus;

  @Column({ type: 'text', nullable: true })
  resolution: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  submittedDate: Date;

  @Column({ type: 'timestamptz', nullable: true })
  resolvedDate: Date | null;
}
