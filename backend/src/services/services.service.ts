import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { defined } from '../users/users.service.js';
import type { CreateServiceDto, UpdateServiceDto } from './dto/service.dto.js';
import { Service } from './entities/service.entity.js';

@Injectable()
export class ServicesService {
  constructor(
    @InjectRepository(Service) private readonly services: Repository<Service>,
  ) {}

  list(activeOnly: boolean, search?: string) {
    return this.services.find({
      where: {
        ...(activeOnly && { isActive: true }),
        ...(search && { serviceName: ILike(`%${search}%`) }),
      },
      order: { serviceName: 'ASC' },
    });
  }

  create(dto: CreateServiceDto) {
    return this.services.save(this.services.create(dto));
  }

  async update(id: string, dto: UpdateServiceDto) {
    const service = await this.services.findOneBy({ id });
    if (!service) throw new NotFoundException('Service not found');
    Object.assign(service, defined(dto));
    return this.services.save(service);
  }
}
