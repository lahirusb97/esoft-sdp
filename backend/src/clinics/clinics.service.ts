import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Service } from '../services/entities/service.entity.js';
import { defined, findAll } from '../users/users.service.js';
import type { CreateClinicDto, UpdateClinicDto } from './dto/clinic.dto.js';
import { Clinic } from './entities/clinic.entity.js';

@Injectable()
export class ClinicsService {
  constructor(
    @InjectRepository(Clinic) private readonly clinics: Repository<Clinic>,
  ) {}

  list(activeOnly: boolean) {
    return this.clinics.find({
      where: activeOnly ? { isActive: true } : {},
      relations: { services: true },
      order: { name: 'ASC' },
    });
  }

  async create({ serviceIds, ...dto }: CreateClinicDto) {
    const services = await findAll(this.clinics.manager, Service, serviceIds);
    return this.clinics.save(this.clinics.create({ ...dto, services }));
  }

  async update(id: string, { serviceIds, ...dto }: UpdateClinicDto) {
    const clinic = await this.clinics.findOne({
      where: { id },
      relations: { services: true },
    });
    if (!clinic) throw new NotFoundException('Clinic not found');
    Object.assign(clinic, defined(dto));
    if (serviceIds) {
      clinic.services = await findAll(
        this.clinics.manager,
        Service,
        serviceIds,
      );
    }
    return this.clinics.save(clinic);
  }
}
