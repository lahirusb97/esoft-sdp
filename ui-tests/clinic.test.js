// System tests of the MediCare Clinic web application, driven through a real
// browser with Selenium WebDriver. Run against seeded test data, never real data:
//   WEB_URL=http://localhost:3003 DEMO_PASSWORD=... npm run test:chrome
// The authentication endpoints allow ten requests a minute, so the suite logs in
// only four times and reuses each session.
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { Builder, By, until } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';
import firefox from 'selenium-webdriver/firefox.js';

const WEB = process.env.WEB_URL ?? 'http://localhost:3003';
const PASSWORD = process.env.DEMO_PASSWORD;
const BROWSER = process.env.BROWSER ?? 'chrome';
const WAIT = 20_000;
assert.ok(PASSWORD, 'Set DEMO_PASSWORD to the password of the seeded demo accounts');

let driver;

const byText = (tag, text) => By.xpath(`//${tag}[normalize-space()="${text}"]`);
const find = (locator) => driver.wait(until.elementLocated(locator), WAIT);
const visible = async (locator) => driver.wait(until.elementIsVisible(await find(locator)), WAIT);
// Pages are rendered on the server first, so a button can be visible before
// React has attached its handlers. Wait for that before clicking.
const hydrated = (el) =>
  driver.wait(
    () => driver.executeScript("return Object.keys(arguments[0]).some((k) => k.startsWith('__reactProps'))", el),
    WAIT,
    'the page did not become interactive',
  );
const clickEl = async (el) => {
  await hydrated(el);
  await el.click();
};
const click = async (locator) => clickEl(await visible(locator));
const pageText = () => driver.findElement(By.css('body')).getText();
const waitForText = (text) =>
  driver.wait(async () => (await pageText()).includes(text), WAIT, `"${text}" did not appear`);
const waitForPath = (path) =>
  driver.wait(async () => new URL(await driver.getCurrentUrl()).pathname === path, WAIT, `did not reach ${path}`);

async function login(email, password = PASSWORD) {
  await driver.manage().deleteAllCookies();
  // Leave the old page first: an open dashboard notices the missing cookie and
  // redirects to /login itself, which would reset the form while we type.
  await driver.get('about:blank');
  await driver.get(`${WEB}/login`);
  const emailBox = await visible(By.id('email'));
  await hydrated(emailBox);
  await emailBox.clear();
  await emailBox.sendKeys(email);
  const passwordBox = await visible(By.id('password'));
  await passwordBox.clear();
  await passwordBox.sendKeys(password);
  await click(By.css('button[type="submit"]'));
}

describe(`MediCare Clinic in ${BROWSER}`, () => {
  before(async () => {
    const builder = new Builder().forBrowser(BROWSER);
    if (BROWSER === 'chrome') {
      const options = new chrome.Options().addArguments(
        '--headless=new',
        '--window-size=1440,900',
        '--disable-features=PasswordLeakDetection',
      );
      // The demo password is on public breach lists, so Chrome's password manager
      // would open a "change your password" dialog that takes focus from the page.
      options.setUserPreferences({
        credentials_enable_service: false,
        'profile.password_manager_enabled': false,
        'profile.password_manager_leak_detection': false,
      });
      builder.setChromeOptions(options);
    } else {
      const options = new firefox.Options().addArguments('-headless', '--width=1440', '--height=900');
      // A Snap or other wrapped install needs the real binary and its own driver.
      if (process.env.FIREFOX_BIN) options.setBinary(process.env.FIREFOX_BIN);
      builder.setFirefoxOptions(options);
      if (process.env.GECKODRIVER) builder.setFirefoxService(new firefox.ServiceBuilder(process.env.GECKODRIVER));
    }
    driver = await builder.build();
  });

  after(async () => {
    await driver?.quit();
  });

  it('UI-01 refuses a wrong password with a general message (FR4, SR5)', async () => {
    await login('patient@clinic.local', 'not-the-password');
    const alert = await visible(By.css('[role="alert"]'));
    assert.match(await alert.getText(), /incorrect email or password/i);
    assert.equal(new URL(await driver.getCurrentUrl()).pathname, '/login');
  });

  describe('as a patient', () => {
    before(() => login('patient@clinic.local'));

    it('UI-02 opens the patient dashboard after login (FR9)', async () => {
      await waitForPath('/patient/dashboard');
      await waitForText('Upcoming appointments');
    });

    it('UI-03 cannot open an administrator page (FR6, SR8)', async () => {
      await driver.get(`${WEB}/admin/users`);
      await waitForPath('/patient/dashboard');
    });

    it('UI-04 books an open time slot (FR15, FR25)', async () => {
      await driver.get(`${WEB}/patient/book`);
      await click(byText('button', 'Book'));
      await click(byText('button', 'Confirm'));
      const notice = await visible(By.css('[role="status"]'));
      assert.match(await notice.getText(), /appointment booked/i);
    });

    it('UI-05 cancels the new booking with a reason (FR20)', async () => {
      await driver.get(`${WEB}/patient/appointments`);
      await click(byText('button', 'Cancel'));
      await (await visible(By.css('input[placeholder="Reason (optional)"]'))).sendKeys('Selenium test');
      await click(byText('button', 'Confirm cancellation'));
      const notice = await visible(By.css('[role="status"]'));
      assert.match(await notice.getText(), /appointment cancelled/i);
    });

    it('UI-06 keeps the menu usable on a phone-sized screen (NFR9)', async () => {
      await driver.manage().window().setRect({ width: 390, height: 844 });
      try {
        await driver.get(`${WEB}/patient/dashboard`);
        await waitForText('Upcoming appointments');
        const overflow = await driver.executeScript(
          'return document.documentElement.scrollWidth - document.documentElement.clientWidth',
        );
        assert.ok(overflow <= 1, `page scrolls sideways by ${overflow}px`);
        // The sidebar is hidden on a phone, so use the visible top menu link.
        const links = await driver.findElements(By.css('a[href="/patient/search"]'));
        const shown = [];
        for (const link of links) if (await link.isDisplayed()) shown.push(link);
        assert.ok(shown.length > 0, 'no visible link to Find care');
        await clickEl(shown[0]);
        await waitForPath('/patient/search');
      } finally {
        await driver.manage().window().setRect({ width: 1440, height: 900 });
      }
    });
  });

  it('UI-07 shows a doctor only the doctor menu and schedule (FR30, SR8)', async () => {
    await login('doctor@clinic.local');
    await waitForPath('/doctor/dashboard');
    await driver.get(`${WEB}/doctor/schedule`);
    await waitForText('Upcoming slots');
    const links = await driver.findElements(By.css('a[href^="/admin"], a[href^="/patient"]'));
    assert.equal(links.length, 0, 'the doctor can see links to other areas');
  });

  describe('as an administrator', () => {
    before(() => login('admin@clinic.local'));

    it('UI-08 filters the audit log to failed logins (FR38)', async () => {
      await waitForPath('/admin/dashboard');
      await driver.get(`${WEB}/admin/audit`);
      await (await visible(By.css('input[name="action"]'))).sendKeys('login_failed');
      await click(byText('button', 'Search'));
      // UI-01 caused at least one failed login for the patient.
      await waitForText('auth.login_failed');
      const text = await pageText();
      assert.ok(!/\bauth\.login\b(?!_)/.test(text), 'successful logins were not filtered out');
    });

    it('UI-09 lists the demo users on the Users page (FR36)', async () => {
      await driver.get(`${WEB}/admin/users`);
      await waitForText('patient@clinic.local');
      await waitForText('doctor@clinic.local');
    });
  });
});
