import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  DataSource,
  EntityManager,
  FindOptionsWhere,
  Not,
  QueryFailedError,
} from 'typeorm';
import type { AuthUser } from '../common/decorators.js';
import {
  AccountStatus,
  AppointmentStatus,
  NotificationType,
  Role,
  ScheduleStatus,
} from '../common/enums.js';
import { describeSlot, slotStart } from '../common/time.js';
import { appointmentRelations, appointmentView } from '../common/views.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { Schedule } from '../schedules/entities/schedule.entity.js';
import { assertServiceAvailable } from '../schedules/rules.js';
import { Patient } from '../users/entities/patient.entity.js';
import { Receptionist } from '../users/entities/receptionist.entity.js';
import type {
  AppointmentQueryDto,
  BookDto,
  CancelDto,
  OutcomeDto,
  RescheduleDto,
} from './dto/appointment.dto.js';
import { Appointment } from './entities/appointment.entity.js';

const SLOT_TAKEN = 'This time slot has just been taken';

@Injectable()
export class AppointmentsService {
  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly notifications: NotificationsService,
  ) {}

  async list(user: AuthUser, query: AppointmentQueryDto) {
    const where = await this.scope(user);
    if (query.status) where.status = query.status;
    if (query.patientId && user.role !== Role.PATIENT) {
      where.patient = { userId: query.patientId };
    }
    const all = await this.db.getRepository(Appointment).find({
      where,
      relations: appointmentRelations,
      order: { schedule: { date: 'ASC', startTime: 'ASC' } },
    });
    if (!query.view) return all.map(appointmentView);
    const now = new Date();
    const upcoming = (a: Appointment) =>
      a.status === AppointmentStatus.BOOKED && slotStart(a.schedule) > now;
    return query.view === 'upcoming'
      ? all.filter(upcoming).map(appointmentView)
      : all
          .filter((a) => !upcoming(a))
          .reverse()
          .map(appointmentView);
  }

  async book(user: AuthUser, dto: BookDto) {
    const patientId = user.role === Role.PATIENT ? user.id : dto.patientId;
    if (!patientId) throw new BadRequestException('Choose a patient');
    const desk =
      user.role === Role.RECEPTIONIST ? await this.desk(user.id) : null;

    const id = await this.claim(async (m) => {
      const patient = await m.findOne(Patient, {
        where: {
          userId: patientId,
          user: { accountStatus: AccountStatus.ACTIVE },
        },
      });
      if (!patient) throw new NotFoundException('Patient not found');
      const slot = await this.openSlot(m, dto.scheduleId);
      if (desk && slot.clinic.id !== desk.clinic.id) {
        throw new ForbiddenException('You can only book at your own clinic');
      }
      if (dto.serviceId) {
        await assertServiceAvailable(
          m,
          dto.serviceId,
          slot.doctor.userId,
          slot.clinic.id,
        );
      }
      const saved = await m.insert(Appointment, {
        patient: { userId: patientId },
        schedule: { id: slot.id },
        service: dto.serviceId ? { id: dto.serviceId } : null,
        receptionist: desk ? { userId: desk.userId } : null,
        reason: dto.reason ?? null,
      });
      return saved.identifiers[0].id as string;
    });
    return this.announce(
      id,
      NotificationType.BOOKING,
      'Appointment confirmed',
      'Your appointment is confirmed for',
    );
  }

  async reschedule(user: AuthUser, id: string, dto: RescheduleDto) {
    await this.claim(async (m) => {
      const appointment = await this.changeable(m, user, id);
      if (appointment.schedule.id === dto.scheduleId) {
        throw new BadRequestException('Choose a different time');
      }
      const slot = await this.openSlot(m, dto.scheduleId);
      if (
        user.role === Role.RECEPTIONIST &&
        slot.clinic.id !== appointment.schedule.clinic.id
      ) {
        throw new ForbiddenException('You can only book at your own clinic');
      }
      if (appointment.service) {
        await assertServiceAvailable(
          m,
          appointment.service.id,
          slot.doctor.userId,
          slot.clinic.id,
        );
      }
      // The new time gets its own reminder.
      await m.update(Appointment, id, {
        schedule: { id: slot.id },
        reminderSentAt: null,
      });
      return id;
    });
    return this.announce(
      id,
      NotificationType.RESCHEDULE,
      'Appointment rescheduled',
      'Your appointment was moved to',
    );
  }

  async cancel(user: AuthUser, id: string, dto: CancelDto) {
    await this.db.transaction(async (m) => {
      await this.changeable(m, user, id);
      await m.update(Appointment, id, {
        status: AppointmentStatus.CANCELLED,
        cancelReason: dto.reason ?? null,
      });
    });
    return this.announce(
      id,
      NotificationType.CANCELLATION,
      'Appointment cancelled',
      'Your appointment was cancelled. It was booked for',
    );
  }

  async outcome(user: AuthUser, id: string, dto: OutcomeDto) {
    await this.db.transaction(async (m) => {
      const appointment = await this.owned(m, user, id);
      if (appointment.status !== AppointmentStatus.BOOKED) {
        throw new BadRequestException('Only booked appointments can be closed');
      }
      if (slotStart(appointment.schedule) > new Date()) {
        throw new BadRequestException('This appointment has not started yet');
      }
      await m.update(Appointment, id, { status: dto.status });
    });
    return this.view(id);
  }

  /** Runs a booking change, turning a lost race for the slot into a 409. */
  private async claim<T>(work: (m: EntityManager) => Promise<T>): Promise<T> {
    try {
      return await this.db.transaction(work);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === '23505'
      ) {
        throw new ConflictException(SLOT_TAKEN);
      }
      throw error;
    }
  }

  private async openSlot(m: EntityManager, id: string): Promise<Schedule> {
    // Lock first, without joins, so concurrent bookings of this slot queue up.
    await m.findOne(Schedule, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    const slot = await m.findOne(Schedule, {
      where: { id },
      relations: { doctor: { user: true }, clinic: true },
    });
    if (!slot) throw new NotFoundException('Time slot not found');
    if (
      slot.status !== ScheduleStatus.OPEN ||
      !slot.clinic.isActive ||
      slot.doctor.user.accountStatus !== AccountStatus.ACTIVE ||
      slotStart(slot) <= new Date()
    ) {
      throw new BadRequestException('This time slot is not available');
    }
    const taken = await m.existsBy(Appointment, {
      schedule: { id },
      status: Not(AppointmentStatus.CANCELLED),
    });
    if (taken) throw new ConflictException(SLOT_TAKEN);
    return slot;
  }

  /** An appointment the user may reschedule or cancel. */
  private async changeable(m: EntityManager, user: AuthUser, id: string) {
    const appointment = await this.owned(m, user, id);
    if (appointment.status !== AppointmentStatus.BOOKED) {
      throw new BadRequestException('Only booked appointments can be changed');
    }
    if (
      user.role === Role.PATIENT &&
      slotStart(appointment.schedule) <= new Date()
    ) {
      throw new BadRequestException('Past appointments cannot be changed');
    }
    return appointment;
  }

  private async owned(m: EntityManager, user: AuthUser, id: string) {
    await m.findOne(Appointment, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    const appointment = await m.findOne(Appointment, {
      where: { ...(await this.scope(user)), id },
      relations: appointmentRelations,
    });
    if (!appointment) throw new NotFoundException('Appointment not found');
    return appointment;
  }

  /** Limits rows to what the user's role is allowed to see. */
  async scope(user: AuthUser): Promise<FindOptionsWhere<Appointment>> {
    switch (user.role) {
      case Role.PATIENT:
        return { patient: { userId: user.id } };
      case Role.DOCTOR:
        return { schedule: { doctor: { userId: user.id } } };
      case Role.RECEPTIONIST:
        return {
          schedule: { clinic: { id: (await this.desk(user.id)).clinic.id } },
        };
      default:
        return {};
    }
  }

  private async desk(userId: string) {
    const desk = await this.db.getRepository(Receptionist).findOne({
      where: { userId },
      relations: { clinic: true },
    });
    if (!desk) throw new ForbiddenException('No clinic assigned');
    return desk;
  }

  private async view(id: string) {
    const appointment = await this.db.getRepository(Appointment).findOneOrFail({
      where: { id },
      relations: appointmentRelations,
    });
    return appointmentView(appointment);
  }

  private async announce(
    id: string,
    type: NotificationType,
    subject: string,
    lead: string,
  ) {
    const view = await this.view(id);
    await this.notifications.notify({
      userId: view.patient.id,
      appointmentId: id,
      type,
      subject,
      message: `${lead} ${describeSlot(view.schedule)} with ${view.doctor.fullName} at ${view.clinic.name}.`,
    });
    return view;
  }
}
