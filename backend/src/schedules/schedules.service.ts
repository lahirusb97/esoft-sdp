import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  DataSource,
  EntityManager,
  LessThan,
  MoreThan,
  MoreThanOrEqual,
  Not,
} from 'typeorm';
import { Appointment } from '../appointments/entities/appointment.entity.js';
import {
  AccountStatus,
  AppointmentStatus,
  NotificationType,
  ScheduleStatus,
} from '../common/enums.js';
import { describeSlot, slotStart, today } from '../common/time.js';
import { patientView } from '../common/views.js';
import {
  NotificationsService,
  type NotifyInput,
} from '../notifications/notifications.service.js';
import { Doctor } from '../users/entities/doctor.entity.js';
import { defined } from '../users/users.service.js';
import type {
  CreateScheduleDto,
  SlotQueryDto,
  UpdateScheduleDto,
} from './dto/schedule.dto.js';
import { Schedule } from './entities/schedule.entity.js';
import { assertServiceAvailable } from './rules.js';

@Injectable()
export class SchedulesService {
  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly notifications: NotificationsService,
  ) {}

  /** Open future slots that nobody has booked. */
  async available(query: SlotQueryDto) {
    const slots = await this.db.getRepository(Schedule).find({
      where: {
        status: ScheduleStatus.OPEN,
        date: query.date ?? MoreThanOrEqual(today()),
        ...(query.consultationType && {
          consultationType: query.consultationType,
        }),
        doctor: {
          ...(query.doctorId && { userId: query.doctorId }),
          user: { accountStatus: AccountStatus.ACTIVE },
        },
        clinic: {
          isActive: true,
          ...(query.clinicId && { id: query.clinicId }),
        },
      },
      relations: {
        doctor: { user: true, services: true },
        clinic: { services: true },
        appointments: true,
      },
      order: { date: 'ASC', startTime: 'ASC' },
    });
    const now = new Date();
    return slots
      .filter(
        (s) =>
          slotStart(s) > now &&
          s.appointments.every((a) => a.status === AppointmentStatus.CANCELLED),
      )
      .map((s) => {
        const offered = new Set(
          s.clinic.services.filter((x) => x.isActive).map((x) => x.id),
        );
        return {
          id: s.id,
          date: s.date,
          startTime: s.startTime,
          endTime: s.endTime,
          consultationType: s.consultationType,
          doctor: {
            id: s.doctor.userId,
            fullName: s.doctor.user.fullName,
            specialisation: s.doctor.specialisation,
          },
          clinic: { id: s.clinic.id, name: s.clinic.name },
          services: s.doctor.services
            .filter((x) => offered.has(x.id))
            .map((x) => ({ id: x.id, serviceName: x.serviceName })),
        };
      })
      .filter(
        (s) =>
          !query.serviceId || s.services.some((x) => x.id === query.serviceId),
      );
  }

  async mine(doctorId: string, from = today()) {
    const slots = await this.db.getRepository(Schedule).find({
      where: {
        doctor: { userId: doctorId },
        date: MoreThanOrEqual(from),
        status: Not(ScheduleStatus.CANCELLED),
      },
      relations: { clinic: true, appointments: { patient: { user: true } } },
      order: { date: 'ASC', startTime: 'ASC' },
    });
    return slots.map(({ appointments, clinic, ...s }) => {
      const active = appointments.find(
        (a) => a.status !== AppointmentStatus.CANCELLED,
      );
      return {
        ...s,
        clinic: { id: clinic.id, name: clinic.name },
        appointment: active
          ? {
              id: active.id,
              status: active.status,
              patient: patientView(active.patient),
            }
          : null,
      };
    });
  }

  async create(doctorId: string, dto: CreateScheduleDto) {
    return this.db.transaction(async (m) => {
      await this.lockDoctor(m, doctorId);
      await this.validate(m, doctorId, dto);
      return m.save(
        m.create(Schedule, {
          doctor: { userId: doctorId },
          clinic: { id: dto.clinicId },
          date: dto.date,
          startTime: dto.startTime,
          endTime: dto.endTime,
          consultationType: dto.consultationType,
        }),
      );
    });
  }

  async update(doctorId: string, id: string, dto: UpdateScheduleDto) {
    const notices = await this.db.transaction(async (m) => {
      await this.lockDoctor(m, doctorId);
      const { slot, active } = await this.lockSlot(m, doctorId, id);
      const next = {
        clinicId: dto.clinicId ?? slot.clinic.id,
        date: dto.date ?? slot.date,
        startTime: dto.startTime ?? slot.startTime,
        endTime: dto.endTime ?? slot.endTime,
      };
      await this.validate(m, doctorId, next, id);
      if (active?.service) {
        await assertServiceAvailable(
          m,
          active.service.id,
          doctorId,
          next.clinicId,
        );
      }
      const moved =
        next.clinicId !== slot.clinic.id ||
        next.date !== slot.date ||
        next.startTime.slice(0, 5) !== slot.startTime.slice(0, 5) ||
        next.endTime.slice(0, 5) !== slot.endTime.slice(0, 5) ||
        (dto.consultationType !== undefined &&
          dto.consultationType !== slot.consultationType);
      const { clinicId, ...times } = next;
      Object.assign(
        slot,
        times,
        defined({ consultationType: dto.consultationType }),
        {
          clinic: { id: clinicId },
        },
      );
      await m.save(slot);
      // A moved appointment gets a reminder for its new time.
      if (moved && active) {
        await m.update(Appointment, active.id, { reminderSentAt: null });
      }
      return moved && active
        ? [
            this.notice(
              active,
              `Your appointment was changed by the clinic. It is now on ${describeSlot(slot)}.`,
              'Appointment changed',
            ),
          ]
        : [];
    });
    await this.send(notices);
    return { notified: notices.length };
  }

  block(doctorId: string, id: string) {
    return this.close(doctorId, id, ScheduleStatus.BLOCKED);
  }

  remove(doctorId: string, id: string) {
    return this.close(doctorId, id, ScheduleStatus.CANCELLED);
  }

  async unblock(doctorId: string, id: string) {
    await this.db.transaction(async (m) => {
      const { slot } = await this.lockSlot(m, doctorId, id);
      if (slot.status !== ScheduleStatus.BLOCKED) {
        throw new BadRequestException('This slot is not blocked');
      }
      slot.status = ScheduleStatus.OPEN;
      await m.save(slot);
    });
    return { notified: 0 };
  }

  /** Blocks or removes a slot, cancelling and notifying anyone booked into it. */
  private async close(doctorId: string, id: string, status: ScheduleStatus) {
    const notices = await this.db.transaction(async (m) => {
      const { slot, active } = await this.lockSlot(m, doctorId, id);
      slot.status = status;
      await m.save(slot);
      if (!active || active.status !== AppointmentStatus.BOOKED) return [];
      await m.update(Appointment, active.id, {
        status: AppointmentStatus.CANCELLED,
        cancelReason: 'The doctor is no longer available',
      });
      return [
        this.notice(
          active,
          `Your appointment on ${describeSlot(slot)} was cancelled because the doctor is no longer available. Please book another time.`,
          'Appointment cancelled by the clinic',
        ),
      ];
    });
    await this.send(notices);
    return { notified: notices.length };
  }

  private notice(
    a: Appointment,
    message: string,
    subject: string,
  ): NotifyInput {
    return {
      userId: a.patient.userId,
      appointmentId: a.id,
      type: NotificationType.SCHEDULE_CHANGE,
      subject,
      message,
    };
  }

  private async send(notices: NotifyInput[]) {
    for (const n of notices) await this.notifications.notify(n);
  }

  /** Serialises slot changes for one doctor so overlaps cannot slip through. */
  private async lockDoctor(m: EntityManager, doctorId: string) {
    await m.findOne(Doctor, {
      where: { userId: doctorId },
      lock: { mode: 'pessimistic_write' },
    });
  }

  private async lockSlot(m: EntityManager, doctorId: string, id: string) {
    await m.findOne(Schedule, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    const slot = await m.findOne(Schedule, {
      where: { id, doctor: { userId: doctorId } },
      relations: { clinic: true },
    });
    if (!slot || slot.status === ScheduleStatus.CANCELLED) {
      throw new NotFoundException('Slot not found');
    }
    if (slotStart(slot) <= new Date()) {
      throw new BadRequestException('Past slots cannot be changed');
    }
    const active = await m.findOne(Appointment, {
      where: { schedule: { id }, status: Not(AppointmentStatus.CANCELLED) },
      relations: { patient: true, service: true },
    });
    return { slot, active };
  }

  private async validate(
    m: EntityManager,
    doctorId: string,
    slot: {
      clinicId: string;
      date: string;
      startTime: string;
      endTime: string;
    },
    ignoreId?: string,
  ) {
    if (slot.endTime.slice(0, 5) <= slot.startTime.slice(0, 5)) {
      throw new BadRequestException('End time must be after start time');
    }
    if (slotStart(slot) <= new Date()) {
      throw new BadRequestException('The slot must be in the future');
    }
    const worksThere = await m.existsBy(Doctor, {
      userId: doctorId,
      clinics: { id: slot.clinicId, isActive: true },
    });
    if (!worksThere)
      throw new BadRequestException('You do not work at this clinic');
    const overlap = await m.existsBy(Schedule, {
      ...(ignoreId && { id: Not(ignoreId) }),
      doctor: { userId: doctorId },
      date: slot.date,
      status: Not(ScheduleStatus.CANCELLED),
      startTime: LessThan(slot.endTime),
      endTime: MoreThan(slot.startTime),
    });
    if (overlap)
      throw new ConflictException('This overlaps another of your slots');
  }
}
