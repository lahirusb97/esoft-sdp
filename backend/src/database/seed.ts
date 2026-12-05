import argon2 from 'argon2';
import { Clinic } from '../clinics/entities/clinic.entity.js';
import { AdminLevel, Role } from '../common/enums.js';
import { today } from '../common/time.js';
import { Schedule } from '../schedules/entities/schedule.entity.js';
import { Service } from '../services/entities/service.entity.js';
import { Administrator } from '../users/entities/administrator.entity.js';
import { Doctor } from '../users/entities/doctor.entity.js';
import { Patient } from '../users/entities/patient.entity.js';
import { Receptionist } from '../users/entities/receptionist.entity.js';
import { User } from '../users/entities/user.entity.js';
import dataSource from './data-source.js';

export const DEMO_PASSWORD = 'Password123!';

await dataSource.initialize();
try {
  await dataSource.transaction(async (m) => {
    if (await m.existsBy(User, { email: 'admin@clinic.local' })) {
      console.log('Demo data already exists, nothing to do.');
      return;
    }
    const passwordHash = await argon2.hash(DEMO_PASSWORD);
    const user = (fullName: string, email: string, role: Role) =>
      m.save(m.create(User, { fullName, email, role, passwordHash }));

    const services = await m.save(
      ['General consultation', 'Cardiology', 'Paediatrics'].map((serviceName) =>
        m.create(Service, { serviceName }),
      ),
    );
    const clinic = await m.save(
      m.create(Clinic, {
        name: 'MediCare Colombo',
        location: 'Colombo 05',
        contactEmail: 'colombo@clinic.local',
        services,
      }),
    );

    const admin = await user('Admin User', 'admin@clinic.local', Role.ADMIN);
    await m.save(
      m.create(Administrator, {
        userId: admin.id,
        user: admin,
        adminLevel: AdminLevel.SUPER,
        clinics: [clinic],
      }),
    );

    const doctorUser = await user(
      'Dr. Silva',
      'doctor@clinic.local',
      Role.DOCTOR,
    );
    const doctor = await m.save(
      m.create(Doctor, {
        userId: doctorUser.id,
        user: doctorUser,
        specialisation: 'General medicine',
        licenseNumber: 'SLMC-1001',
        clinics: [clinic],
        services,
      }),
    );

    const desk = await user(
      'Kamala Perera',
      'reception@clinic.local',
      Role.RECEPTIONIST,
    );
    await m.save(
      m.create(Receptionist, {
        userId: desk.id,
        user: desk,
        clinic,
        deskExtension: '101',
      }),
    );

    const patient = await user(
      'Nimal Fernando',
      'patient@clinic.local',
      Role.PATIENT,
    );
    await m.save(m.create(Patient, { userId: patient.id, user: patient }));

    // Slots for the next five days.
    const base = new Date(`${today()}T12:00:00`);
    for (let day = 1; day <= 5; day++) {
      const date = new Date(base.getTime() + day * 86_400_000)
        .toISOString()
        .slice(0, 10);
      for (const [startTime, endTime] of [
        ['09:00', '09:30'],
        ['09:30', '10:00'],
        ['10:00', '10:30'],
      ]) {
        await m.save(
          m.create(Schedule, { doctor, clinic, date, startTime, endTime }),
        );
      }
    }
    console.log(
      `Demo data created. Password for every demo account: ${DEMO_PASSWORD}`,
    );
  });
} finally {
  await dataSource.destroy();
}
