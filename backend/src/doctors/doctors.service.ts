import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Clinic } from '../clinics/entities/clinic.entity.js';
import { AccountStatus } from '../common/enums.js';
import { doctorView } from '../common/views.js';
import { Service } from '../services/entities/service.entity.js';
import type { UpdateDoctorDto } from '../users/dto/users.dto.js';
import { Doctor } from '../users/entities/doctor.entity.js';
import { findAll } from '../users/users.service.js';

export interface DoctorFilter {
  search?: string;
  clinicId?: string;
  serviceId?: string;
}

@Injectable()
export class DoctorsService {
  constructor(
    @InjectRepository(Doctor) private readonly doctors: Repository<Doctor>,
  ) {}

  async list(filter: DoctorFilter, activeOnly: boolean) {
    const doctors = await this.doctors.find({
      where: activeOnly
        ? { user: { accountStatus: AccountStatus.ACTIVE } }
        : {},
      relations: { user: true, clinics: true, services: true },
      order: { user: { fullName: 'ASC' } },
    });
    const term = filter.search?.trim().toLowerCase();
    // Filtered here so each doctor keeps their full list of clinics and services.
    return doctors
      .filter(
        (d) =>
          (!term ||
            `${d.user.fullName} ${d.specialisation}`
              .toLowerCase()
              .includes(term)) &&
          (!filter.clinicId ||
            d.clinics.some((c) => c.id === filter.clinicId)) &&
          (!filter.serviceId ||
            d.services.some((s) => s.id === filter.serviceId)),
      )
      .map(doctorView);
  }

  async update(id: string, dto: UpdateDoctorDto) {
    const doctor = await this.doctors.findOne({
      where: { userId: id },
      relations: { user: true, clinics: true, services: true },
    });
    if (!doctor) throw new NotFoundException('Doctor not found');
    if (dto.specialisation) doctor.specialisation = dto.specialisation;
    if (dto.licenseNumber && dto.licenseNumber !== doctor.licenseNumber) {
      if (await this.doctors.existsBy({ licenseNumber: dto.licenseNumber })) {
        throw new ConflictException(
          'This license number is already registered',
        );
      }
      doctor.licenseNumber = dto.licenseNumber;
    }
    const manager = this.doctors.manager;
    if (dto.clinicIds)
      doctor.clinics = await findAll(manager, Clinic, dto.clinicIds);
    if (dto.serviceIds)
      doctor.services = await findAll(manager, Service, dto.serviceIds);
    await this.doctors.save(doctor);
    return doctorView(doctor);
  }
}
