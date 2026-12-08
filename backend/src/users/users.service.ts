import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, ILike, In, Repository } from 'typeorm';
import { Clinic } from '../clinics/entities/clinic.entity.js';
import { AccountStatus, Role } from '../common/enums.js';
import { Service } from '../services/entities/service.entity.js';
import type {
  CreateUserDto,
  ProfileDto,
  UpdateUserDto,
  WalkInDto,
} from './dto/users.dto.js';
import { Administrator } from './entities/administrator.entity.js';
import { Doctor } from './entities/doctor.entity.js';
import { Patient } from './entities/patient.entity.js';
import { Receptionist } from './entities/receptionist.entity.js';
import { User } from './entities/user.entity.js';
import { PasswordTokensService } from './password-tokens.service.js';

export async function findAll<T extends Clinic | Service>(
  manager: EntityManager,
  entity: new () => T,
  ids: string[] = [],
): Promise<T[]> {
  if (!ids.length) return [];
  const unique = [...new Set(ids)];
  const found = (await manager.findBy(entity, {
    id: In(unique),
  } as never)) as T[];
  if (found.length !== unique.length) {
    throw new BadRequestException(
      `Unknown ${entity.name.toLowerCase()} selected`,
    );
  }
  return found;
}

/** A patient may only prefer a clinic that exists and is open. */
async function assertClinicChoosable(
  manager: EntityManager,
  clinicId: string | undefined,
): Promise<void> {
  if (
    clinicId &&
    !(await manager.existsBy(Clinic, { id: clinicId, isActive: true }))
  ) {
    throw new BadRequestException('Choose an open clinic');
  }
}

@Injectable()
export class UsersService {
  constructor(
    @InjectDataSource() private readonly db: DataSource,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Patient) private readonly patients: Repository<Patient>,
    private readonly passwordTokens: PasswordTokensService,
  ) {}

  /** Creates the shared user row and the matching role row together. */
  async create(
    dto: CreateUserDto & ProfileDto,
    passwordHash: string | null,
  ): Promise<User> {
    const email = dto.email.trim().toLowerCase();
    if (await this.users.existsBy({ email })) {
      throw new ConflictException('An account with this email already exists');
    }
    return this.db.transaction(async (m) => {
      const user = await m.save(
        m.create(User, {
          fullName: dto.fullName,
          email,
          phoneNumber: dto.phoneNumber ?? null,
          passwordHash,
          role: dto.role,
        }),
      );
      if (dto.role === Role.PATIENT) {
        await assertClinicChoosable(m, dto.preferredClinicId);
        await m.insert(Patient, {
          userId: user.id,
          user,
          dateOfBirth: dto.dateOfBirth ?? null,
          gender: dto.gender ?? null,
          address: dto.address ?? null,
          apptPreferences: dto.apptPreferences ?? null,
          preferredClinicId: dto.preferredClinicId ?? null,
          preferredConsultationType: dto.preferredConsultationType ?? null,
        });
      } else if (dto.role === Role.DOCTOR) {
        if (await m.existsBy(Doctor, { licenseNumber: dto.licenseNumber! })) {
          throw new ConflictException(
            'This license number is already registered',
          );
        }
        await m.save(
          m.create(Doctor, {
            userId: user.id,
            user,
            specialisation: dto.specialisation!,
            licenseNumber: dto.licenseNumber!,
            clinics: await findAll(m, Clinic, dto.clinicIds),
            services: await findAll(m, Service, dto.serviceIds),
          }),
        );
      } else if (dto.role === Role.RECEPTIONIST) {
        const [clinic] = await findAll(m, Clinic, [dto.clinicId!]);
        await m.save(
          m.create(Receptionist, {
            userId: user.id,
            user,
            clinic,
            deskExtension: dto.deskExtension ?? null,
          }),
        );
      } else {
        await m.save(
          m.create(Administrator, {
            userId: user.id,
            user,
            adminLevel: dto.adminLevel,
            clinics: await findAll(m, Clinic, dto.clinicIds),
          }),
        );
      }
      return user;
    });
  }

  async invite(dto: CreateUserDto & ProfileDto): Promise<User> {
    const user = await this.create(dto, null);
    await this.passwordTokens.sendLink(user.id, 'invite');
    return user;
  }

  registerWalkIn(dto: WalkInDto) {
    return this.invite({ ...dto, role: Role.PATIENT });
  }

  list(role?: Role, search?: string) {
    const base = role ? { role } : {};
    return this.users.find({
      where: search
        ? [
            { ...base, fullName: ILike(`%${search}%`) },
            { ...base, email: ILike(`%${search}%`) },
          ]
        : base,
      order: { fullName: 'ASC' },
    });
  }

  searchPatients(search = '') {
    const like = ILike(`%${search}%`);
    return this.patients.find({
      where: [
        { user: { fullName: like } },
        { user: { email: like } },
        { user: { phoneNumber: like } },
      ],
      relations: { user: true },
      order: { user: { fullName: 'ASC' } },
      take: 50,
    });
  }

  async profile(userId: string) {
    const user = await this.users.findOneByOrFail({ id: userId });
    const patient =
      user.role === Role.PATIENT
        ? await this.patients.findOneBy({ userId })
        : null;
    const receptionist =
      user.role === Role.RECEPTIONIST
        ? await this.db.getRepository(Receptionist).findOne({
            where: { userId },
            relations: { clinic: true },
          })
        : null;
    const doctor =
      user.role === Role.DOCTOR
        ? await this.db.getRepository(Doctor).findOne({
            where: { userId },
            relations: { clinics: true, services: true },
          })
        : null;
    return { ...user, patient, receptionist, doctor };
  }

  async updateProfile(userId: string, dto: ProfileDto) {
    const { fullName, phoneNumber, ...patientFields } = dto;
    const user = await this.users.findOneByOrFail({ id: userId });
    Object.assign(user, defined({ fullName, phoneNumber }));
    await this.users.save(user);
    const changes = defined(patientFields);
    if (user.role === Role.PATIENT && Object.keys(changes).length) {
      await assertClinicChoosable(this.db.manager, dto.preferredClinicId);
      await this.patients.update({ userId }, changes);
    }
    return this.profile(userId);
  }

  async update(actorId: string, id: string, dto: UpdateUserDto) {
    if (id === actorId && dto.accountStatus === AccountStatus.DISABLED) {
      throw new BadRequestException('You cannot disable your own account');
    }
    const user = await this.get(id);
    Object.assign(user, defined(dto));
    return this.users.save(user);
  }

  async unlock(id: string) {
    await this.get(id);
    await this.users.update(id, { failedLoginAttempts: 0, lockedUntil: null });
    return this.get(id);
  }

  async get(id: string): Promise<User> {
    const user = await this.users.findOneBy({ id });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }
}

/** Drops keys that were not sent, so partial updates keep existing values. */
export function defined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined),
  ) as Partial<T>;
}
