import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import argon2 from 'argon2';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';
import { RemindersService } from '../src/appointments/reminders.service.js';
import { AdminLevel, Role } from '../src/common/enums.js';
import { Administrator } from '../src/users/entities/administrator.entity.js';
import { User } from '../src/users/entities/user.entity.js';

const PASSWORD = 'Password123!';
type Agent = ReturnType<typeof request.agent>;

describe('Clinic platform (e2e)', () => {
  let app: INestApplication<App>;
  let db: DataSource;
  let admin: Agent, doctor: Agent, desk: Agent, alice: Agent, bob: Agent;
  const ids: Record<string, string> = {};
  const slots: string[] = [];
  const day = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);

  const login = async (email: string) => {
    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/auth/login')
      .send({ email, password: PASSWORD })
      .expect(200);
    return agent;
  };

  /** Invited users have no password, so tests set one directly. */
  const setPassword = async (email: string) =>
    db
      .getRepository(User)
      .update({ email }, { passwordHash: await argon2.hash(PASSWORD) });

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    setupApp(app);
    await app.init();
    db = app.get(DataSource);
    if (!String(db.options.database).endsWith('_test'))
      throw new Error('Not a test database');
    await db.synchronize(true);

    const root = await db.getRepository(User).save({
      fullName: 'Root',
      email: 'root@test.local',
      role: Role.ADMIN,
      passwordHash: await argon2.hash(PASSWORD),
    });
    await db
      .getRepository(Administrator)
      .insert({ userId: root.id, user: root, adminLevel: AdminLevel.SUPER });
    admin = await login('root@test.local');

    ids.service = (
      await admin.post('/services').send({ serviceName: 'General' }).expect(201)
    ).body.id;
    ids.clinic = (
      await admin
        .post('/clinics')
        .send({
          name: 'Central',
          location: 'Colombo',
          contactEmail: 'c@test.local',
          serviceIds: [ids.service],
        })
        .expect(201)
    ).body.id;
    ids.doctor = (
      await admin
        .post('/users')
        .send({
          fullName: 'Dr. Test',
          email: 'doc@test.local',
          role: Role.DOCTOR,
          specialisation: 'General',
          licenseNumber: 'L-1',
          clinicIds: [ids.clinic],
          serviceIds: [ids.service],
        })
        .expect(201)
    ).body.id;
    await admin
      .post('/users')
      .send({
        fullName: 'Desk',
        email: 'desk@test.local',
        role: Role.RECEPTIONIST,
        clinicId: ids.clinic,
      })
      .expect(201);
    await setPassword('doc@test.local');
    await setPassword('desk@test.local');
    doctor = await login('doc@test.local');
    desk = await login('desk@test.local');

    for (const name of ['alice', 'bob']) {
      const agent = request.agent(app.getHttpServer());
      ids[name] = (
        await agent
          .post('/auth/register')
          .send({
            fullName: name,
            email: `${name}@test.local`,
            password: PASSWORD,
          })
          .expect(201)
      ).body.id;
      if (name === 'alice') alice = agent;
      else bob = agent;
    }

    for (const [startTime, endTime] of [
      ['09:00', '09:30'],
      ['09:30', '10:00'],
      ['10:00', '10:30'],
      ['10:30', '11:00'],
    ]) {
      slots.push(
        (
          await doctor
            .post('/schedules')
            .send({ clinicId: ids.clinic, date: day, startTime, endTime })
            .expect(201)
        ).body.id,
      );
    }
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects anonymous users and wrong roles', async () => {
    await request(app.getHttpServer()).get('/appointments').expect(401);
    await alice.get('/users').expect(403);
    await alice.post('/services').send({ serviceName: 'x' }).expect(403);
    await desk
      .get('/reports/summary?from=2026-01-01&to=2027-01-01')
      .expect(403);
  });

  it('does not let registration choose a role', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        fullName: 'x',
        email: 'x@test.local',
        password: PASSWORD,
        role: Role.ADMIN,
      })
      .expect(400);
  });

  it('treats SQL in search terms as plain text', async () => {
    for (const search of ["' OR '1'='1", "'; DROP TABLE appointment; --"]) {
      const found = (await alice.get('/doctors').query({ search }).expect(200))
        .body as unknown[];
      expect(found).toEqual([]);
      await admin.get('/users').query({ search }).expect(200);
    }
    // The tables are still there.
    await alice.get('/appointments').expect(200);
  });

  it('refuses a session token that has been altered', async () => {
    const cookie = (
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'alice@test.local', password: PASSWORD })
        .expect(200)
    ).headers['set-cookie'] as unknown as string[];
    const token = /access_token=([^;]+)/.exec(cookie.join(';'))![1];
    const [head, , signature] = token.split('.');
    // Claim to be the administrator while keeping the old signature.
    const adminId = (
      (await admin.get('/auth/me').expect(200)).body as {
        id: string;
      }
    ).id;
    const payload = Buffer.from(JSON.stringify({ sub: adminId })).toString(
      'base64url',
    );
    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', `access_token=${head}.${payload}.${signature}`)
      .expect(401);
  });

  it('stores a script typed into a form as plain text', async () => {
    const subject = '<script>alert(1)</script>';
    await alice
      .post('/tickets')
      .send({
        type: 'INQUIRY',
        subject,
        description: '<img src=x onerror=alert(1)>',
      })
      .expect(201);
    const tickets = (await alice.get('/tickets').expect(200)).body as {
      subject: string;
    }[];
    expect(tickets.some((t) => t.subject === subject)).toBe(true);
  });

  it('requires a name at registration', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'noname@test.local', password: PASSWORD })
      .expect(400);
  });

  it('rejects overlapping slots', async () => {
    await doctor
      .post('/schedules')
      .send({
        clinicId: ids.clinic,
        date: day,
        startTime: '09:15',
        endTime: '09:45',
      })
      .expect(409);
  });

  it('gives a contested slot to exactly one patient', async () => {
    const results = await Promise.all(
      [alice, bob].map((a) =>
        a
          .post('/appointments')
          .send({ scheduleId: slots[0], serviceId: ids.service }),
      ),
    );
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it('frees the old slot on reschedule and hides other patients', async () => {
    const booked = (
      await alice
        .post('/appointments')
        .send({ scheduleId: slots[1] })
        .expect(201)
    ).body;
    await bob.post(`/appointments/${booked.id}/cancel`).send({}).expect(404);
    await alice
      .post(`/appointments/${booked.id}/reschedule`)
      .send({ scheduleId: slots[2] })
      .expect(200);
    const open = (await alice.get('/schedules/available').expect(200)).body.map(
      (s: { id: string }) => s.id,
    );
    expect(open).toContain(slots[1]);
    expect(open).not.toContain(slots[2]);
    await alice
      .post(`/appointments/${booked.id}/cancel`)
      .send({ reason: 'busy' })
      .expect(200);
    await alice
      .post('/appointments')
      .send({ scheduleId: slots[2] })
      .expect(201);
  });

  it('cancels and notifies when a booked slot is blocked', async () => {
    const result = await doctor
      .post(`/schedules/${slots[2]}/block`)
      .expect(200);
    expect(result.body.notified).toBe(1);
    const notes = (await alice.get('/notifications').expect(200)).body;
    expect(
      notes.some((n: { type: string }) => n.type === 'SCHEDULE_CHANGE'),
    ).toBe(true);
  });

  it('lets the receptionist register a walk-in and book for them', async () => {
    const walkIn = (
      await desk
        .post('/patients')
        .send({ fullName: 'Walk In', email: 'walk@test.local' })
        .expect(201)
    ).body;
    const booked = (
      await desk
        .post('/appointments')
        .send({ scheduleId: slots[3], patientId: walkIn.id })
        .expect(201)
    ).body;
    expect(booked.patient.fullName).toBe('Walk In');
    expect(booked.patient.passwordHash).toBeUndefined();
    await desk
      .post(`/appointments/${booked.id}/outcome`)
      .send({ status: 'COMPLETED' })
      .expect(400);
  });

  it('resolves a support ticket and exports a PDF report', async () => {
    const ticket = (
      await alice
        .post('/tickets')
        .send({ type: 'COMPLAINT', subject: 'Wait', description: 'Too long' })
        .expect(201)
    ).body;
    const done = await admin
      .post(`/tickets/${ticket.id}/resolve`)
      .send({ resolution: 'Sorry' })
      .expect(200);
    expect(done.body.status).toBe('RESOLVED');
    const pdf = await admin
      .get(`/reports/summary.pdf?from=${day}&to=${day}`)
      .expect(200);
    expect(pdf.headers['content-type']).toContain('application/pdf');
    for (const agent of [admin, doctor, desk, alice])
      await agent.get('/dashboard').expect(200);
  });

  it('filters open slots by consultation type', async () => {
    slots.push(
      (
        await doctor
          .post('/schedules')
          .send({
            clinicId: ids.clinic,
            date: day,
            startTime: '11:00',
            endTime: '11:30',
            consultationType: 'ONLINE',
          })
          .expect(201)
      ).body.id,
    );
    const online = (
      await alice
        .get('/schedules/available?consultationType=ONLINE')
        .expect(200)
    ).body as { id: string; consultationType: string }[];
    expect(online.map((s) => s.id)).toEqual([slots[4]]);
    const inPerson = (
      await alice
        .get('/schedules/available?consultationType=IN_PERSON')
        .expect(200)
    ).body as { id: string; consultationType: string }[];
    expect(inPerson.map((s) => s.id)).not.toContain(slots[4]);
    await alice.get('/schedules/available?consultationType=PHONE').expect(400);
  });

  it('reminds a patient once when the appointment is within 24 hours', async () => {
    await alice
      .post('/appointments')
      .send({ scheduleId: slots[4] })
      .expect(201);
    const reminders = app.get(RemindersService);
    const start = new Date(`${day}T11:00`).getTime();
    // Earlier tests book 09:00 to 10:30 on the same day, so the "too early"
    // check must be more than 24 hours before the first of them.
    const firstOfDay = new Date(`${day}T09:00`).getTime();
    expect(await reminders.sendDue(new Date(firstOfDay - 25 * 3_600_000))).toBe(
      0,
    );
    expect(
      await reminders.sendDue(new Date(start - 3_600_000)),
    ).toBeGreaterThan(0);
    const notes = (await alice.get('/notifications').expect(200)).body;
    expect(notes.some((n: { type: string }) => n.type === 'REMINDER')).toBe(
      true,
    );
    // Nothing is sent twice.
    expect(await reminders.sendDue(new Date(start - 1_800_000))).toBe(0);
  });

  it('stores patient preferences and accepts feedback', async () => {
    await alice
      .patch('/profile')
      .send({
        preferredClinicId: ids.clinic,
        preferredConsultationType: 'ONLINE',
      })
      .expect(200);
    const profile = (await alice.get('/profile').expect(200)).body;
    expect(profile.patient.preferredClinicId).toBe(ids.clinic);
    expect(profile.patient.preferredConsultationType).toBe('ONLINE');
    await alice
      .patch('/profile')
      .send({ preferredClinicId: '00000000-0000-4000-8000-000000000000' })
      .expect(400);
    await alice
      .post('/tickets')
      .send({ type: 'FEEDBACK', subject: 'Thanks', description: 'Great care' })
      .expect(201);
  });

  it('pages and filters the audit log for administrators only', async () => {
    await alice.get('/audit-logs').expect(403);
    const page = (
      await admin.get('/audit-logs?action=auth.register&pageSize=1').expect(200)
    ).body;
    expect(page.total).toBeGreaterThanOrEqual(2);
    expect(page.items).toHaveLength(1);
    expect(page.items[0].action).toBe('auth.register');
    expect(page.items[0].user.passwordHash).toBeUndefined();
  });

  it('sends security headers', async () => {
    const res = await request(app.getHttpServer()).get('/auth/me');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toBeDefined();
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
  });

  it('locks an account after five failures until an admin unlocks it', async () => {
    const attempt = (password: string) =>
      request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'bob@test.local', password });
    for (let i = 0; i < 4; i++) await attempt('wrong-password').expect(401);
    await attempt('wrong-password').expect(423);
    await attempt(PASSWORD).expect(423);
    await admin.post(`/users/${ids.bob}/unlock`).expect(201);
    await attempt(PASSWORD).expect(200);
  });

  it('blocks a disabled account at once', async () => {
    await admin
      .patch(`/users/${ids.bob}`)
      .send({ accountStatus: 'DISABLED' })
      .expect(200);
    await bob.get('/appointments').expect(401);
  });
});
