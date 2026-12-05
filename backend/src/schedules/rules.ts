import { BadRequestException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { Clinic } from '../clinics/entities/clinic.entity.js';
import { Doctor } from '../users/entities/doctor.entity.js';

/** The clinic must offer the service and the doctor must provide it. */
export async function assertServiceAvailable(
  m: EntityManager,
  serviceId: string,
  doctorId: string,
  clinicId: string,
): Promise<void> {
  const offered = await m.existsBy(Clinic, {
    id: clinicId,
    services: { id: serviceId, isActive: true },
  });
  const provided = await m.existsBy(Doctor, {
    userId: doctorId,
    services: { id: serviceId },
  });
  if (!offered || !provided) {
    throw new BadRequestException(
      'This service is not available with that doctor at that clinic',
    );
  }
}
