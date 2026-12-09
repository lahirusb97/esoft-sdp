// Facilitator preparation for the acceptance run (UAT pack, section 3).
// Usage: DEMO_PASSWORD=... node prepare.mjs
import { execFileSync } from 'node:child_process';

const API = process.env.API_URL ?? 'http://localhost:3002';
const PW = process.env.DEMO_PASSWORD;
const sql = (q) => execFileSync('docker', ['exec', 'esoft-testdb', 'psql', '-U', 'esoft', '-d', 'esoft_uat', '-tAc', q]).toString().trim();

async function session(email) {
  const r = await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: PW }) });
  if (r.status !== 200) throw new Error(`login ${email}: ${r.status}`);
  const cookie = r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  return async (method, path, body) => {
    const res = await fetch(`${API}${path}`, { method, headers: { 'Content-Type': 'application/json', Cookie: cookie }, body: body && JSON.stringify(body) });
    const text = await res.text();
    if (res.status >= 300) throw new Error(`${method} ${path}: ${res.status} ${text}`);
    return text ? JSON.parse(text) : null;
  };
}

const pad = (n) => String(n).padStart(2, '0');
const now = new Date();
const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
// A slot starting about 75 minutes from now: inside the 2-hour cut-off for UAT-05.
const soon = new Date(now.getTime() + 75 * 60_000);
const soonStart = `${pad(soon.getHours())}:${pad(Math.floor(soon.getMinutes() / 5) * 5)}`;
const soonEndD = new Date(soon.getTime() + 30 * 60_000);
const soonEnd = `${pad(soonEndD.getHours())}:${pad(Math.floor(soonEndD.getMinutes() / 5) * 5)}`;

const doctor = await session('doctor@clinic.local');
const patient = await session('patient@clinic.local');
const admin = await session('admin@clinic.local');
const clinic = (await admin('GET', '/clinics'))[0];

// UAT-05: a booking that starts in less than two hours.
const near = await doctor('POST', '/schedules', { clinicId: clinic.id, date: today, startTime: soonStart, endTime: soonEnd });
await patient('POST', '/appointments', { scheduleId: near.id, reason: 'UAT-05 cut-off check' });

// UAT-14: a booked appointment whose start time has passed (booked in the future, then moved back).
const later = await doctor('POST', '/schedules', { clinicId: clinic.id, date: '2026-12-15', startTime: '11:00', endTime: '11:30' });
await patient('POST', '/appointments', { scheduleId: later.id, reason: 'UAT-14 past visit' });
sql(`update schedule set date = '2026-12-08' where schedule_id = '${later.id}'`);

// UAT-13: a future booked slot for the doctor.
const open = await patient('GET', '/schedules/available');
const blockMe = open.find((s) => s.date === '2026-12-14' && s.startTime.startsWith('10:00'));
await patient('POST', '/appointments', { scheduleId: blockMe.id, reason: 'UAT-13 block check' });

// UAT-07: a second doctor with a slot at the same time as one of Dr. Silva's.
await admin('POST', '/users', { fullName: 'Dr. Fernando', email: 'fernando@clinic.local', role: 'DOCTOR', specialisation: 'Cardiology', licenseNumber: 'SLMC-1002' });
const d2 = sql(`select user_id from "user" where email = 'fernando@clinic.local'`);
sql(`insert into doctor_clinic (doctor_id, clinic_id) values ('${d2}', '${clinic.id}') on conflict do nothing`);
sql(`insert into schedule (schedule_id, date, start_time, end_time, consultation_type, status, version, doctor_id, clinic_id) values (gen_random_uuid(), '2026-12-13', '09:00', '09:30', 'IN_PERSON', 'OPEN', 1, '${d2}', '${clinic.id}')`);

console.log(JSON.stringify({ today, cutoffSlot: `${today} ${soonStart}`, pastSlot: '2026-12-08 11:00', blockSlot: '2026-12-14 10:00', overlap: '2026-12-13 09:00 (Dr. Silva and Dr. Fernando)' }));
