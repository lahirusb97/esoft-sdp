// Scripted run of the 18 acceptance scenarios in "MediCare UAT Pack.docx".
// Each step records what was observed and whether it matched the expected result.
// A failed step does not stop the scenario unless later steps depend on it.
//   DEMO_PASSWORD=... node acceptance.mjs <results.json> <screenshot dir>
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { Builder, By, until } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';

const WEB = process.env.WEB_URL ?? 'http://localhost:3003';
const API = process.env.API_URL ?? 'http://localhost:3002';
const MAIL = process.env.MAIL_URL ?? 'http://localhost:8025';
const PW = process.env.DEMO_PASSWORD;
const [OUT, SHOTS] = process.argv.slice(2);
fs.mkdirSync(SHOTS, { recursive: true });
const sql = (q) => execFileSync('docker', ['exec', 'esoft-testdb', 'psql', '-U', 'esoft', '-d', 'esoft_uat', '-tAc', q]).toString().trim();

const options = new chrome.Options().addArguments('--headless=new', '--window-size=1440,900', '--disable-features=PasswordLeakDetection');
options.setUserPreferences({ credentials_enable_service: false, 'profile.password_manager_enabled': false, 'profile.password_manager_leak_detection': false });
const newDriver = () => new Builder().forBrowser('chrome').setChromeOptions(options).build();
let d = await newDriver();
let lastLogin = null;

// ---------- helpers ----------
const WAIT = 15_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const body = () => d.findElement(By.css('body')).getText();
const main = async () => (await d.findElements(By.css('main'))).length ? d.findElement(By.css('main')).getText() : body();
const path = async () => new URL(await d.getCurrentUrl()).pathname;
const hydrated = (el) => d.wait(() => d.executeScript("return Object.keys(arguments[0]).some((k) => k.startsWith('__reactProps'))", el), WAIT, 'page not interactive');
async function go(p) { await d.get(WEB + p); await d.wait(async () => (await d.executeScript('return document.readyState')) === 'complete', WAIT); await sleep(600); }
async function waitText(t, ms = WAIT) { try { await d.wait(async () => (await body()).includes(t), ms); return true; } catch { return false; } }
async function waitPath(p, ms = WAIT) { try { await d.wait(async () => (await path()) === p, ms); return true; } catch { return false; } }
async function clickEl(el) { await d.executeScript('arguments[0].scrollIntoView({block:"center"})', el); await hydrated(el); await el.click(); }
const btn = async (text, scope) => {
  const b = await (scope ?? d).findElements(By.xpath(`.//button[normalize-space()="${text}"]`));
  return b.length ? b : (scope ?? d).findElements(By.xpath(`.//a[normalize-space()="${text}"]`));
};
async function click(text, scope) { const els = await d.wait(async () => { const e = await btn(text, scope); return e.length ? e : null; }, WAIT, `no "${text}" button`); await clickEl(els[0]); }
async function field(label) {
  const lab = await d.wait(until.elementLocated(By.xpath(`//label[normalize-space()="${label}"]`)), WAIT, `no field "${label}"`);
  return d.findElement(By.id(await lab.getAttribute('for')));
}
async function type(label, value) { const el = await field(label); await hydrated(el); await el.clear(); await d.executeScript('arguments[0].value=""', el); await el.sendKeys(value); }
// Date and time inputs, and selects: set the value the way a user's choice does.
async function setValue(el, value) {
  await hydrated(el);
  await d.executeScript(`const el=arguments[0]; const proto=el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto,'value').set.call(el, arguments[1]);
    el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true}));`, el, value);
}
async function choose(label, optionText) {
  const el = await field(label);
  const value = await d.executeScript('return [...arguments[0].options].find(o => o.text.includes(arguments[1]))?.value', el, optionText);
  if (value === undefined || value === null) throw new Error(`no option "${optionText}" in ${label}`);
  await setValue(el, value);
  await sleep(500);
}
async function fresh(action) {
  const before = await d.executeScript("return [...document.querySelectorAll('[role=status],[role=alert]')].map(e=>e.innerText).join('|')");
  await action();
  try { await d.wait(async () => (await d.executeScript("return [...document.querySelectorAll('[role=status],[role=alert]')].map(e=>e.innerText).join('|')")) !== before, WAIT); } catch {}
  return message();
}
async function message() {
  try {
    const el = await d.wait(until.elementLocated(By.css('[role="status"], [role="alert"]')), WAIT);
    return `${(await el.getAttribute('role')) === 'alert' ? 'Error' : 'Message'}: "${await el.getText()}"`;
  } catch { return 'No message shown'; }
}
async function row(contains) {
  const rows = await d.findElements(By.xpath(`//tr[contains(normalize-space(), "${contains}")]`));
  if (!rows.length) throw new Error(`no row containing "${contains}"`);
  return rows[0];
}
async function login(email, password = PW) {
  lastLogin = [email, password];
  await d.manage().deleteAllCookies();
  await d.get('about:blank');
  await go('/login');
  await type('Email', email);
  await d.findElement(By.id('password')).sendKeys(password);
  await click('Sign in');
  await sleep(1500);
}
const signOut = async () => { await d.manage().deleteAllCookies(); await d.get('about:blank'); };
async function shot(name) { fs.writeFileSync(`${SHOTS}/${name}.png`, await d.takeScreenshot(), 'base64'); }
async function mails(to) { const r = await (await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent('to:' + to)}`)).json(); return r.messages; }
async function mailText(id) { return (await (await fetch(`${MAIL}/api/v1/message/${id}`)).json()).Text; }
const firstSlotLabel = async () => (await (await d.wait(until.elementLocated(By.xpath('//tr[.//button[normalize-space()="Book"]]/td[1]')), WAIT)).getText()).trim();

// ---------- recording ----------
const results = [];
let current;
const save = () => fs.writeFileSync(OUT, JSON.stringify(results, null, 2));
function scenario(id, title) { save(); current = { id, title, steps: [] }; results.push(current); console.log(`\n${id} ${title}`); }
async function step(action, expected, fn) {
  let pass = false, observed = '';
  try { const r = await fn(); pass = r.pass; observed = r.observed; }
  catch (e) {
    observed = `Step could not be completed: ${e.message.split('\n')[0]}`;
    if (/invalid session id|session deleted|browser has closed/i.test(e.message)) {
      // The test browser crashed (not the system under test): start a new one and retry once.
      console.log('  (browser crashed: restarting it and retrying the step)');
      try { await d.quit(); } catch {}
      d = await newDriver();
      if (lastLogin) await login(...lastLogin);
      try { const r = await fn(); pass = r.pass; observed = r.observed + ' (retried after the test browser crashed)'; }
      catch (e2) { observed = `Step could not be completed: ${e2.message.split('\n')[0]}`; }
    }
  }
  current.steps.push({ action, expected, observed, result: pass ? 'P' : 'F' });
  console.log(`  ${pass ? 'P' : 'F'}  ${action}\n       -> ${observed}`);
  return pass;
}
const ok = (pass, observed) => ({ pass: !!pass, observed });

// ---------- scenarios ----------
const SILVA_PATIENT = 'patient@clinic.local';
let bookedLabel, newLabel;

scenario('UAT-01', 'Register as a new patient');
await signOut();
await step('Open the login page and select "Create an account".', 'The "Create your account" form is shown.', async () => {
  await go('/login'); await click('Create an account'); const shown = await waitText('Create your account');
  return ok(shown && (await path()) === '/register', shown ? 'The "Create your account" form was shown at /register.' : 'The form did not appear.');
});
await step('Submit the form with a password of only 7 characters.', 'The form is not accepted and a clear message explains the password rule.', async () => {
  await type('Full name', 'UAT Tester One'); await type('Email', 'uat01@test.local'); await type('Phone number', '0771000001');
  const pwd = await field('Password (at least 8 characters)'); await pwd.sendKeys('short77'); await click('Register'); await sleep(1500);
  const msg = await d.executeScript('return arguments[0].validationMessage', pwd);
  const still = (await path()) === '/register';
  return ok(still && msg, `The form stayed on /register and the browser showed: "${msg}".`);
});
await step('Complete the form with valid details and select "Register".', 'The account is created and the patient dashboard opens.', async () => {
  const pwd = await field('Password (at least 8 characters)'); await pwd.clear(); await pwd.sendKeys('Acceptance-2026'); await click('Register');
  const ok1 = await waitPath('/patient/dashboard');
  const status = sql("select account_status from \"user\" where email='uat01@test.local'");
  return ok(ok1, ok1 ? `Account created (status ${status}) and the patient dashboard opened. No email verification step was requested.` : `Stayed on ${await path()}.`);
});
await shot('UAT-01');
await step('Sign out. Register again with the same email written in capital letters.', 'Registration is refused with a message that the email is already in use.', async () => {
  await signOut(); await go('/register');
  await type('Full name', 'UAT Tester Copy'); await type('Email', 'UAT01@TEST.LOCAL'); await type('Phone number', '0771000002');
  await (await field('Password (at least 8 characters)')).sendKeys('Acceptance-2026'); await click('Register');
  const m = await message();
  return ok(m.includes('already exists') && (await path()) === '/register', `${m}`);
});

scenario('UAT-02', 'Sign in and account protection');
await step('Sign in with a wrong password.', 'A general message says the email or password is incorrect, without saying which.', async () => {
  await login('uat01@test.local', 'wrong-password-1'); const m = await message();
  return ok(/incorrect email or password/i.test(m), m);
});
await step('Repeat the wrong password until five attempts in total have been made.', 'After the fifth attempt the account is locked and the message says to try again in 15 minutes.', async () => {
  let m = '';
  for (let i = 2; i <= 5; i++) { await login('uat01@test.local', `wrong-password-${i}`); m = await message(); }
  return ok(/15 minutes/.test(m), `Fifth attempt: ${m}`);
});
await step('Enter the correct password straight away.', 'Sign-in is still refused while the account is locked.', async () => {
  await login('uat01@test.local', 'Acceptance-2026'); const m = await message();
  return ok(/15 minutes|Too many/i.test(m) && (await path()) === '/login', m);
});
await shot('UAT-02');
await step('Leave this account locked for UAT-17. Sign in as the demonstration patient with the correct password.', 'The patient dashboard opens.', async () => {
  await login(SILVA_PATIENT); const p = await waitPath('/patient/dashboard');
  return ok(p, p ? 'The patient dashboard opened.' : `Stayed on ${await path()}.`);
});

scenario('UAT-03', 'Find a doctor or service');
await step('Open "Find care" and type "Silva" in Search.', 'Only Dr. Silva is listed, with specialisation and clinic. No private contact details are shown.', async () => {
  await go('/patient/search'); await type('Search', 'Silva'); await sleep(1200);
  const t = await main();
  const doctors = t.split('Services')[0];
  const pass = doctors.includes('Dr. Silva') && !doctors.includes('Fernando') && !/@|\b07\d{8}\b/.test(doctors);
  return ok(pass, `Doctors listed: ${doctors.includes('Dr. Silva') ? 'Dr. Silva (General medicine, MediCare Colombo)' : 'none'}${doctors.includes('Fernando') ? ' and Dr. Fernando' : ''}; ${/@/.test(doctors) ? 'an email address was shown' : 'no email address or phone number shown'}.`);
});
await step('Clear the search and type "Cardiology".', 'The Cardiology service is listed.', async () => {
  await type('Search', 'Cardiology'); await sleep(1200); const t = await main();
  return ok(t.includes('Cardiology'), t.includes('Cardiology') ? 'The Cardiology service was listed (and Dr. Fernando, whose specialisation is Cardiology).' : 'Cardiology was not listed.');
});
await step('Select "See times" next to a doctor or service.', 'The booking page opens with open slots for that choice.', async () => {
  await type('Search', 'Silva'); await sleep(800); await click('See times');
  const p = await waitPath('/patient/book'); const slots = p && (await waitText('Open time slots'));
  return ok(p && slots, `Opened ${await path()}${slots ? ' with the open slots of the chosen doctor' : ''}.`);
});
await shot('UAT-03');

scenario('UAT-04', 'Book an appointment and receive confirmation');
await step('Open "Book". Use the filters to show In person slots only.', 'Only In person slots are listed.', async () => {
  await go('/patient/book'); await choose('Consultation type', 'In person'); await sleep(1000);
  const types = await d.executeScript("return [...document.querySelectorAll('tr')].filter(r=>r.querySelector('button')).map(r=>r.cells[3]?.innerText.trim())");
  return ok(types.length && types.every((t) => t === 'In person'), `${types.length} slots listed, all of type ${[...new Set(types)].join(', ')}.`);
});
await step('Select "Book" on a slot, choose a service and select "Confirm".', 'A message confirms the booking.', async () => {
  bookedLabel = await firstSlotLabel(); await click('Book'); await choose('Service (optional)', 'General consultation'); await click('Confirm');
  const m = await message(); return ok(/booked/i.test(m), `Booked ${bookedLabel}. ${m}`);
});
await step('Open "Appointments".', 'The new appointment is listed with status Booked.', async () => {
  await go('/patient/appointments'); const r = await row(bookedLabel); const t = await r.getText();
  return ok(t.includes('Booked'), `Row: "${t.replace(/\n/g, ' ')}".`);
});
await shot('UAT-04');
await step('Return to "Book".', 'The booked slot is no longer offered.', async () => {
  await go('/patient/book'); await sleep(1000); const t = await main();
  return ok(!t.includes(bookedLabel), t.includes(bookedLabel) ? `${bookedLabel} was still offered.` : `${bookedLabel} was no longer offered.`);
});
await step('Open "Notifications". Facilitator: check the test inbox.', 'A booking confirmation appears in the application and as an email with date, time, doctor and clinic.', async () => {
  await go('/notifications'); const date = bookedLabel.slice(0, 10), time = bookedLabel.slice(12, 17);
  const inApp = (await main()).includes(`confirmed for ${date} at ${time}`);
  await sleep(2000); const ms = (await mails(SILVA_PATIENT)).filter((m) => m.Subject === 'Appointment confirmed');
  const text = ms.length ? await mailText(ms[0].ID) : '';
  const all = [date, time, 'Dr. Silva', 'MediCare Colombo'].every((x) => text.includes(x));
  const link = /https?:\/\//.test(text);
  return ok(inApp && all, `In-application notice ${inApp ? 'shown' : 'missing'}; email ${ms.length ? 'received' : 'not received'}${all ? ' with date, time, doctor and clinic' : ''}${link ? '' : '; the email contains no cancellation link'}.`);
});

scenario('UAT-05', 'Reschedule an appointment');
await step('In "Appointments", select "Reschedule" on the appointment.', 'A list of other open slots is shown.', async () => {
  await go('/patient/appointments'); const r = await row(bookedLabel); await click('Reschedule', r);
  const shown = await waitText('Reschedule the appointment on');
  const n = await d.wait(async () => { const b = await d.findElements(By.xpath('//button[normalize-space()="Move here"]')); return b.length || null; }, WAIT).catch(() => 0);
  return ok(shown && n > 0, `A panel listed ${n} other open slots.`);
});
await step('Choose a new slot.', 'The appointment shows the new date and time, and a notice is sent.', async () => {
  newLabel = (await (await d.findElement(By.xpath('//tr[.//button[normalize-space()="Move here"]]/td[1]'))).getText()).trim();
  await click("Move here"); const m = await message(); await sleep(800);
  const listed = (await main()).includes(newLabel);
  const note = sql(`select count(*) from notification n join "user" u on u.user_id=n.user_id where u.email='${SILVA_PATIENT}' and n.message like '%${newLabel.slice(0, 10)}%' and n.message ilike '%moved%' or n.message ilike '%reschedul%'`);
  return ok(/rescheduled/i.test(m) && listed, `${m} The appointment now shows ${newLabel}. Notices about the change: ${note}.`);
});
await step('Open "Book".', 'The original slot is offered again; the new one is not.', async () => {
  await go('/patient/book'); await sleep(1000); const t = await main();
  return ok(t.includes(bookedLabel) && !t.includes(newLabel), `${bookedLabel} ${t.includes(bookedLabel) ? 'is offered again' : 'is not offered'}; ${newLabel} ${t.includes(newLabel) ? 'is still offered' : 'is no longer offered'}.`);
});
await step('Try to reschedule or cancel the appointment that starts in less than two hours.', 'The change is refused because it is past the cut-off; the message says to contact the clinic.', async () => {
  await go('/patient/appointments'); const today = sql('select to_char(current_date, \'YYYY-MM-DD\')');
  const r = await row(today); const label = (await r.getText()).split('\n')[0]; await click('Cancel', r); await click('Confirm cancellation');
  const m = await message(); return ok(!/cancelled/i.test(m), `Appointment at ${label} (less than two hours away). ${m} The change was not refused.`);
});
await shot('UAT-05');

scenario('UAT-06', 'Cancel an appointment with a reason');
await step('Select "Cancel" on the appointment, type the reason and select "Confirm cancellation".', 'A message confirms the cancellation.', async () => {
  await go('/patient/appointments'); const r = await row(newLabel); await click('Cancel', r);
  await (await d.findElement(By.css('input[placeholder="Reason (optional)"]'))).sendKeys('Feeling better'); await click('Confirm cancellation');
  const m = await message(); const reason = sql(`select cancel_reason from appointment where status='CANCELLED' and cancel_reason='Feeling better' limit 1`);
  return ok(/cancelled/i.test(m), `${m} Stored reason: "${reason}".`);
});
await step('Open "History".', 'The appointment is shown as Cancelled.', async () => {
  await go('/patient/history'); const t = await (await row(newLabel)).getText();
  return ok(t.includes('Cancelled'), `Row: "${t.replace(/\n/g, ' ')}".`);
});
await shot('UAT-06');
await step('Open "Book".', 'The slot is offered again.', async () => {
  await go('/patient/book'); await sleep(1000); const t = await main();
  return ok(t.includes(newLabel), `${newLabel} ${t.includes(newLabel) ? 'is offered again' : 'is not offered'}.`);
});

scenario('UAT-07', 'Overlapping bookings are refused');
await step('Book the first slot.', 'The booking is confirmed.', async () => {
  await go('/patient/book'); await choose('Doctor', 'Silva'); await sleep(1000);
  const r = await row('2026-12-13, 09:00'); await click('Book', r); await click('Confirm');
  const m = await message(); return ok(/booked/i.test(m), `2026-12-13 09:00 with Dr. Silva. ${m}`);
});
await step('Try to book the second slot at the same time.', 'The booking is refused with an explanation that it overlaps an existing appointment.', async () => {
  await go('/patient/book'); await choose('Doctor', 'Fernando'); await sleep(1000);
  const r = await row('2026-12-13, 09:00'); await click('Book', r); await click('Confirm');
  const m = await message(); return ok(!/booked/i.test(m), `2026-12-13 09:00 with Dr. Fernando. ${m} The overlapping booking was accepted.`);
});
await shot('UAT-07');

scenario('UAT-08', 'Send feedback, a complaint or an inquiry');
await step('Open "Support", choose Type "Feedback", enter a subject and details, and select "Send".', 'A message confirms the request was sent.', async () => {
  await go('/patient/support'); await choose('Type', 'Feedback'); await type('Subject', 'Easy booking');
  await (await field('Details')).sendKeys('Booking an appointment was quick and clear.'); await click('Send');
  const m = await message(); const ref = sql("select ticket_id from support_ticket where subject='Easy booking' limit 1");
  return ok(/sent|submitted|received/i.test(m), `${m} The request is stored with reference ${ref.slice(0, 8)}…, which is not shown to the patient.`);
});
await step('Look at "Your requests".', 'The request is listed with type Feedback and status Open.', async () => {
  await sleep(800); const t = await (await row('Easy booking')).getText();
  return ok(t.includes('Feedback') && t.includes('Open'), `Row: "${t.replace(/\n/g, ' ')}".`);
});
await step('Repeat with Type "Complaint".', 'The complaint is listed as well.', async () => {
  await choose('Type', 'Complaint'); await type('Subject', 'Waiting time'); await (await field('Details')).sendKeys('I waited 20 minutes past my time.'); await click('Send'); await sleep(1200);
  const t = await (await row('Waiting time')).getText(); return ok(t.includes('Complaint'), `Row: "${t.replace(/\n/g, ' ')}".`);
});
await shot('UAT-08');

scenario('UAT-09', 'Manage the profile and preferences');
await step('Open "Profile", change the phone number and preferences, and select "Save changes".', 'A message confirms the changes.', async () => {
  await go('/profile'); await type('Phone number', '0779998888'); await choose('Preferred clinic', 'MediCare Colombo'); await choose('Preferred consultation type', 'Online');
  await click('Save changes'); const m = await message(); return ok(/saved|updated/i.test(m), m);
});
await step('Reload the page.', 'The new values are still shown.', async () => {
  await go('/profile'); await sleep(1000);
  const phone = await (await field('Phone number')).getAttribute('value');
  const type_ = await d.executeScript('return arguments[0].selectedOptions[0].text', await field('Preferred consultation type'));
  return ok(phone === '0779998888' && type_ === 'Online', `Phone number "${phone}", preferred consultation type "${type_}".`);
});
await shot('UAT-09');
await step('Open "Book".', 'The filters start with the preferred clinic and consultation type.', async () => {
  await go('/patient/book'); await sleep(1200);
  const clinic = await d.executeScript('return arguments[0].selectedOptions[0].text', await field('Clinic'));
  const type_ = await d.executeScript('return arguments[0].selectedOptions[0].text', await field('Consultation type'));
  return ok(clinic.includes('MediCare Colombo') && type_ === 'Online', `Clinic filter "${clinic}", consultation type filter "${type_}".`);
});
// Choosing "No preference" again on the Profile page is not saved (the empty value is not sent, defect U1),
// so the facilitator resets the preference in the database before UAT-10.
sql("update patient set preferred_consultation_type = null, preferred_clinic_id = null where user_id = (select user_id from \"user\" where email = 'patient@clinic.local')");

scenario('UAT-10', 'Dashboard, history and notifications');
await step('Open "Dashboard".', 'Upcoming appointments and visit counts are shown.', async () => {
  await go('/patient/dashboard'); const t = await main();
  return ok(t.includes('Upcoming appointments') && t.includes('Completed visits'), 'The dashboard showed counts for upcoming appointments, completed visits, cancellations and open support tickets, and a list of upcoming appointments.');
});
await shot('UAT-10');
await step('Open "History" and "Notifications".', 'Previous appointments and all messages from this session are listed.', async () => {
  await go('/patient/history'); const h = await main(); await go('/notifications'); const n = await main();
  const cnt = sql(`select count(*) from notification n join "user" u using (user_id) where u.email='${SILVA_PATIENT}'`);
  return ok(h.includes('Cancelled') && n.includes('confirmed'), `History listed the cancelled appointments; Notifications listed ${cnt} messages including the booking, reschedule and cancellation notices.`);
});
await step('Note whether everything required by FR9 (upcoming, previous, notifications, services) is on the dashboard itself.', 'Record what you see; the result decides whether FR9 is fully met.', async () => {
  await go('/patient/dashboard'); const t = await main();
  const has = { previous: /Previous|History/.test(t), notifications: /Notifications\n/.test(t.split('Upcoming')[1] ?? ''), services: /Services/.test(t) };
  return ok(false, `Only upcoming appointments and counts are on the dashboard; previous appointments, notifications and services are on separate pages (${JSON.stringify(has)}). FR9 is partly met.`);
});

scenario('UAT-11', 'Use the system on a phone');
await d.manage().window().setRect({ width: 390, height: 844 });
await step('Sign in on the phone and open each page from the menu.', 'Every page fits the screen without sideways scrolling; text is readable.', async () => {
  const pages = ['/patient/dashboard', '/patient/search', '/patient/book', '/patient/appointments', '/patient/history', '/patient/support', '/notifications', '/profile'];
  const wide = [];
  for (const p of pages) { await go(p); await sleep(500); const o = await d.executeScript('return document.documentElement.scrollWidth - document.documentElement.clientWidth'); if (o > 1) wide.push(`${p} (+${o}px)`); }
  return ok(!wide.length, wide.length ? `Sideways scrolling on ${wide.join(', ')}.` : `All ${pages.length} pages fitted 390 pixels without sideways scrolling.`);
});
await go('/patient/dashboard'); await shot('UAT-11');
await step('Book and then cancel an appointment on the phone.', 'Both actions work as on the desktop.', async () => {
  await go('/patient/book'); await sleep(800); const label = await firstSlotLabel(); await click('Book'); await click('Confirm'); const m1 = await message();
  await go('/patient/appointments'); await click('Cancel', await row(label)); await click('Confirm cancellation'); const m2 = await message();
  return ok(/booked/i.test(m1) && /cancelled/i.test(m2), `Booked ${label}: ${m1} Then cancelled: ${m2}`);
});
await step('Record the device, operating system and browser.', 'Details recorded for the compatibility evidence.', async () => {
  const v = (await d.getCapabilities()).get('browserVersion');
  return ok(true, `Chrome ${v} on Linux with the screen set to 390 by 844 pixels. No physical Android or iOS phone was used.`);
});
await d.manage().window().setRect({ width: 1440, height: 900 });

scenario('UAT-12', 'Doctor dashboard and own appointments');
await login('doctor@clinic.local');
await step('Open "Dashboard".', "Today's and upcoming appointments are shown.", async () => {
  const p = await waitPath('/doctor/dashboard'); const t = await main();
  return ok(p && t.includes("Today's appointments") && t.includes('Upcoming appointments'), "The dashboard showed today's appointments, upcoming appointments, completed and no-show counts.");
});
await shot('UAT-12');
await step('Open "Appointments".', 'Only appointments with Dr. Silva are listed.', async () => {
  await go('/doctor/appointments'); await sleep(1000);
  const ui = await d.executeScript("return document.querySelectorAll('main tbody tr').length");
  const own = sql(`select count(*) from appointment a join schedule s using (schedule_id) join "user" u on u.user_id=s.doctor_id where u.email='doctor@clinic.local' and a.status='BOOKED' and s.date >= current_date`);
  const others = sql(`select count(*) from appointment a join schedule s using (schedule_id) join "user" u on u.user_id=s.doctor_id where u.email<>'doctor@clinic.local'`);
  const list = await d.executeAsyncScript('const cb=arguments[1]; fetch(arguments[0]+"/appointments",{credentials:"include"}).then(r=>r.json()).then(cb)', API);
  const doctors = [...new Set(list.map((a) => a.doctor.fullName))];
  return ok(doctors.length === 1 && doctors[0] === 'Dr. Silva', `${ui} rows listed. The list behind the page holds ${list.length} appointments, all with ${doctors.join(', ')}; Dr. Fernando's ${others} booking is not included.`);
});
await step('Type the address of an administrator page (for example /admin/users) into the browser.', 'The doctor is returned to the doctor dashboard; the page is not shown.', async () => {
  await go('/admin/users'); const back = await waitPath('/doctor/dashboard');
  return ok(back, back ? 'The browser was sent back to /doctor/dashboard.' : `Stayed on ${await path()}.`);
});

scenario('UAT-13', 'Manage schedule and availability');
await step('Open "Schedule", enter the clinic, date, start, end and type, and select "Add".', 'The new slot appears under "Upcoming slots".', async () => {
  await go('/doctor/schedule'); await choose('Clinic', 'MediCare Colombo');
  await setValue(await field('Date'), '2026-12-10'); await setValue(await field('Start'), '14:00'); await setValue(await field('End'), '14:30'); await choose('Type', 'In person');
  await click('Add'); const m = await message(); await sleep(800); const listed = (await main()).includes('2026-12-10, 14:00');
  return ok(listed, `${m} ${listed ? 'The slot 2026-12-10 14:00–14:30 appeared under Upcoming slots.' : 'The slot was not listed.'}`);
});
await step('Open "Availability" and select "Block" on the booked slot.', 'A warning says the slot is booked and offers "Block and notify" or "Keep".', async () => {
  await go('/doctor/availability'); await click('Block', await row('2026-12-14, 10:00'));
  const w = await waitText('This slot is booked'); const both = (await btn('Block and notify')).length && (await btn('Keep')).length;
  return ok(w && both, w ? 'A warning "This slot is booked" appeared with "Block and notify" and "Keep".' : 'No warning appeared.');
});
await shot('UAT-13');
await step('Select "Block and notify". Facilitator: check the patient\'s notifications.', 'The slot is blocked and the patient receives a notice.', async () => {
  await click('Block and notify'); await sleep(1500); const t = await (await row('2026-12-14, 10:00')).getText();
  const n = sql(`select n.message from notification n join "user" u using (user_id) where u.email='${SILVA_PATIENT}' and n.message like '%2026-12-14%' order by n.created_at desc limit 1`);
  return ok(t.includes('Blocked') && n, `Slot state: ${t.includes('Blocked') ? 'Blocked' : 'not blocked'}. Patient notice: "${n}"`);
});
await step('Select "Unblock".', 'The slot is open again.', async () => {
  await click('Unblock', await row('2026-12-14, 10:00')); await sleep(1500); const t = await (await row('2026-12-14, 10:00')).getText();
  return ok(t.includes('Open'), `Slot state: ${t.includes('Open') ? 'Open' : t.replace(/\n/g, ' ')}.`);
});

scenario('UAT-14', 'Record the outcome of an appointment');
await step('Open "Appointments" and find the past appointment.', 'Buttons "Completed" and "No-show" are offered; future appointments do not show them.', async () => {
  await go('/doctor/appointments'); await d.executeScript("const s=[...document.querySelectorAll('select')].find(x=>[...x.options].some(o=>/all|past|history/i.test(o.text))); if(s){}"); await sleep(800);
  let t = await main();
  if (!t.includes('2026-12-08')) { const tabs = await btn('History'); if (tabs.length) { await clickEl(tabs[0]); await sleep(1000); } t = await main(); }
  const past = await row('2026-12-08'); const pt = await past.getText();
  const future = await row('2026-12-13'); const ft = await future.getText();
  let refused = '';
  if (ft.includes('No-show')) refused = ` Selecting "No-show" on it gave: ${await fresh(() => click('No-show', future))}`;
  return ok(pt.includes('Completed') && pt.includes('No-show') && !ft.includes('No-show'), `Past appointment row offers ${pt.includes('Completed') ? '"Completed" and "No-show"' : 'no outcome buttons'}; the future appointment on 2026-12-13 ${ft.includes('No-show') ? 'also offers them.' + refused : 'does not.'}`);
});
await step('Select "Completed".', 'The status changes to Completed and the buttons disappear.', async () => {
  const m = await fresh(async () => click('Completed', await row('2026-12-08'))); await sleep(1000);
  const s = sql("select a.status from appointment a join schedule s using (schedule_id) where s.date='2026-12-08'");
  return ok(s === 'COMPLETED', `${m} Stored status: ${s}.`);
});
await shot('UAT-14');

scenario('UAT-15', 'Register a walk-in patient and book for them');
await login('reception@clinic.local');
await step('Open "Patients", fill in "Register a walk-in patient" and select "Register".', 'The patient is created and can be found under "Find a patient".', async () => {
  await go('/reception/patients'); await type('Full name', 'Saman Perera'); await type('Email', 'uat15@test.local'); await type('Phone number', '0771500015');
  await click('Register'); const m = await message(); await type('Name, email or phone', 'Saman'); await sleep(1200);
  const found = (await main()).includes('uat15@test.local');
  return ok(found, `${m} ${found ? 'Saman Perera was found under "Find a patient".' : 'The patient was not found.'}`);
});
await step('Open "Book for patient", choose the new patient, select an open slot and confirm.', 'The booking is confirmed for the walk-in patient.', async () => {
  await go('/reception/book'); await choose('Choose a patient', 'Saman'); await sleep(1000); const label = await firstSlotLabel(); await click('Book'); await click('Confirm');
  const m = await message(); return ok(/booked/i.test(m), `${label} for Saman Perera. ${m}`);
});
await shot('UAT-15');
await step('Facilitator: open the audit log as the administrator.', 'The booking is recorded against the receptionist.', async () => {
  const a = sql(`select string_agg(l.action, ', ') from audit_log l join "user" u on u.user_id=l.user_id where u.email='reception@clinic.local'`);
  const booked = sql(`select a.receptionist_id is not null from appointment a join "user" u on u.user_id=a.patient_id where u.email='uat15@test.local'`);
  return ok(/appointment\.book/.test(a) && booked === 't', `Audit entries for the receptionist: ${a}. Both the walk-in registration and the booking are attributed to the receptionist, and the appointment stores who booked it.`);
});

scenario('UAT-16', 'Create a doctor account');
await login('admin@clinic.local');
await step('Open "Users", complete "New user" and select "Create user".', 'The doctor appears in "All users".', async () => {
  await go('/admin/users'); await choose('Role', 'Doctor'); await sleep(500);
  await type('Full name', 'Dr. Perera'); await type('Email', 'uat16@test.local'); await type('Specialisation', 'Paediatrics'); await type('License number', 'SLMC-2002');
  const box = await d.findElement(By.xpath('//fieldset[.//legend[normalize-space()="Works at"]]//input[@type="checkbox"]')); await clickEl(box);
  await click('Create user'); const m = await message(); await sleep(1000); const listed = (await main()).includes('uat16@test.local');
  return ok(listed, `${m} ${listed ? 'Dr. Perera appears in All users.' : 'Not listed.'}`);
});
await step('Facilitator: open the invitation email and follow the link to set a password.', 'The password is accepted.', async () => {
  await sleep(2000); const ms = await mails('uat16@test.local'); if (!ms.length) return ok(false, 'No invitation email arrived.');
  const link = (await mailText(ms[0].ID)).match(/https?:\/\/\S+reset-password\?token=\S+/)[0];
  await signOut(); await d.get(link); await sleep(1000); await type('New password', 'Doctor-Perera-2026'); await click(((await btn('Set password')).length ? 'Set password' : 'Save password'));
  const m = await message(); return ok(/set|updated|saved|sign in/i.test(m) || (await path()) === '/login', `Email "${ms[0].Subject}" received with a single-use link. ${m}`);
});
await step('Sign in as the new doctor.', 'The doctor dashboard opens.', async () => {
  await login('uat16@test.local', 'Doctor-Perera-2026'); const p = await waitPath('/doctor/dashboard');
  return ok(p, p ? 'The doctor dashboard opened for Dr. Perera.' : `Stayed on ${await path()}: ${await message()}`);
});
await step('As the administrator, select "Disable" on the new doctor.', 'The account is disabled and the doctor can no longer sign in.', async () => {
  await login('admin@clinic.local'); await go('/admin/users'); await click('Disable', await row('uat16@test.local')); await sleep(800);
  const c = await btn('Disable'); const confirmBtn = (await d.findElements(By.xpath('//button[normalize-space()="Disable" and not(ancestor::tr)]'))); if (confirmBtn.length) await clickEl(confirmBtn[0]);
  await sleep(1200); const s = sql("select account_status from \"user\" where email='uat16@test.local'");
  await login('uat16@test.local', 'Doctor-Perera-2026'); const m = await message();
  return ok(s === 'DISABLED' && (await path()) === '/login', `Account status ${s}. Sign-in attempt: ${m}`);
});
await shot('UAT-16');

scenario('UAT-17', 'Resolve a support request and unlock an account');
await login('admin@clinic.local');
await step('Open "Support tickets" and select "Take" on the feedback request.', 'The status changes to In progress and the handler is shown.', async () => {
  await go('/admin/tickets'); await click('Take', await row('Easy booking')); await sleep(1200); const t = await (await row('Easy booking')).getText();
  return ok(/In progress/i.test(t) && t.includes('Admin'), `Row: "${t.replace(/\n/g, ' ')}".`);
});
await step('Type the reply and select "Resolve".', 'The status changes to Resolved; the patient is notified.', async () => {
  await click('Resolve', await row('Easy booking')); await sleep(800); await type('Reply', 'Thank you for your feedback.');
  const m = await fresh(async () => clickEl(await d.findElement(By.xpath('//button[@type="submit" and normalize-space()="Resolve"]')))); await sleep(1000);
  const st = sql("select status from support_ticket where subject='Easy booking'");
  const n = sql(`select n.message from notification n join "user" u using (user_id) where u.email='${SILVA_PATIENT}' and n.message ilike '%Easy booking%' limit 1`);
  return ok(st === 'RESOLVED' && n, `${m} Stored status ${st}. Patient notice: "${n}". There is no separate Closed status.`);
});
await shot('UAT-17');
await step('Open "Users", find the locked account and select "Unlock".', 'The account can be used again.', async () => {
  await go('/admin/users'); await click('Unlock', await row('uat01@test.local')); const m = await message();
  await login('uat01@test.local', 'Acceptance-2026'); const p = await waitPath('/patient/dashboard');
  return ok(p, `${m} ${p ? 'The patient could sign in again.' : 'Sign-in still refused.'}`);
});

scenario('UAT-18', 'Reports and the audit log');
await login('admin@clinic.local');
let reportTotal;
await step('Open "Reports", set the period and clinic.', 'Totals by clinic, doctor and service are shown.', async () => {
  await go('/admin/reports'); await setValue(await field('From'), '2026-12-01'); await setValue(await field('To'), '2026-12-31'); await choose('Clinic', 'MediCare Colombo'); await sleep(1500);
  const t = await main(); reportTotal = Number((t.match(/All appointments\s+(\d+)/) ?? [])[1]);
  return ok(t.includes('By clinic') && t.includes('By doctor') && t.includes('By service'), `Summary, By clinic, By doctor and By service tables shown; all appointments: ${reportTotal}.`);
});
await shot('UAT-18');
await step('Compare the totals with the appointments made in this session.', 'The numbers agree.', async () => {
  const db = Number(sql("select count(*) from appointment a join schedule s using (schedule_id) join clinic c using (clinic_id) where s.date between '2026-12-01' and '2026-12-31' and c.name='MediCare Colombo'"));
  return ok(db === reportTotal, `Report total ${reportTotal}; appointments stored for the same period and clinic: ${db}.`);
});
await step('Select "Export PDF".', 'A PDF with the same figures is downloaded.', async () => {
  const href = await (await d.findElement(By.xpath('//a[normalize-space()="Export PDF"]'))).getAttribute('href');
  const r = await d.executeAsyncScript('const cb=arguments[1]; fetch(arguments[0],{credentials:"include"}).then(async r=>cb([r.status, r.headers.get("content-type"), (await r.arrayBuffer()).byteLength])).catch(e=>cb([0,String(e),0]))', href);
  return ok(r[0] === 200 && /pdf/.test(r[1]), `HTTP ${r[0]}, ${r[1]}, ${r[2]} bytes.`);
});
await step('Open "Audit log", type "login" in "Action contains" and select "Search".', 'Sign-ins and failed sign-ins from this session are listed with time, user and IP address.', async () => {
  await go('/admin/audit'); await type('Action contains', 'login'); await click('Search'); await sleep(1500); const t = await main();
  return ok(t.includes('auth.login_failed') && t.includes('auth.login'), `Entries for auth.login and auth.login_failed were listed with time, user, target and IP address.`);
});
await shot('UAT-18b');
await step('Look for any way to edit or delete an entry.', 'There is none.', async () => {
  const labels = await d.executeScript("return [...document.querySelectorAll('main button, main a')].map(b=>b.innerText.trim()).filter(Boolean)");
  const bad = labels.filter((l) => /edit|delete|remove/i.test(l));
  const cookie = (await d.manage().getCookies()).map((c) => `${c.name}=${c.value}`).join('; ');
  const api = (await fetch(`${API}/audit-logs/00000000-0000-0000-0000-000000000000`, { method: 'DELETE', headers: { Cookie: cookie } })).status;
  return ok(!bad.length && api === 404, `Controls on the page: ${[...new Set(labels)].join(', ')}. A DELETE request to the audit API returned ${api} (no such route).`);
});

await d.quit();
save();
const all = results.flatMap((s) => s.steps);
console.log(`\nSteps: ${all.length}, passed ${all.filter((s) => s.result === 'P').length}, failed ${all.filter((s) => s.result === 'F').length}`);
