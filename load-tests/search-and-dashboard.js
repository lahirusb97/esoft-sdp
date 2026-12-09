// k6 load test for Non-Functional Requirement 1: 95% of requests complete within
// 2 seconds at 200 concurrent users. Run against seeded test data only:
//   k6 run -e API_URL=http://localhost:3002 -e DEMO_PASSWORD=... search-and-dashboard.js
// Login is rate limited to ten requests a minute per address, so the session is
// created once in setup() and shared by all virtual users.
import http from 'k6/http';
import { check, sleep } from 'k6';

const API = __ENV.API_URL || 'http://localhost:3002';

export const options = {
  scenarios: {
    patients: {
      executor: 'ramping-vus',
      stages: [
        { duration: '30s', target: 200 }, // ramp up to 200 concurrent users
        { duration: '60s', target: 200 }, // hold
        { duration: '10s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<2000'], // NFR1
    http_req_failed: ['rate<0.01'],
  },
};

export function setup() {
  const res = http.post(
    `${API}/auth/login`,
    JSON.stringify({ email: 'patient@clinic.local', password: __ENV.DEMO_PASSWORD }),
    { headers: { 'Content-Type': 'application/json' } },
  );
  check(res, { 'login succeeded': (r) => r.status === 200 });
  return { token: res.cookies.access_token[0].value };
}

export default function (data) {
  const params = { cookies: { access_token: data.token } };
  // A typical patient visit: dashboard, doctor search, open slots, appointments.
  const responses = http.batch([
    ['GET', `${API}/dashboard`, null, params],
    ['GET', `${API}/doctors`, null, params],
    ['GET', `${API}/schedules/available`, null, params],
    ['GET', `${API}/appointments`, null, params],
  ]);
  for (const r of responses) check(r, { 'status 200': (x) => x.status === 200 });
  sleep(1 + Math.random() * 2); // think time between pages
}
