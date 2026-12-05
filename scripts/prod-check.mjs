import puppeteer from 'puppeteer-core';

const url = process.env.SITE_URL || 'http://127.0.0.1:8199/true-coin-oracle/';
const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: 'new',
  args: ['--enable-unsafe-swiftshader', '--disable-gpu-sandbox', '--hide-scrollbars'],
});
const page = await browser.newPage();
const failures = [];
const errors = [];
page.on('requestfailed', (r) => failures.push(`${r.failure()?.errorText} ${r.url()}`));
page.on('response', (r) => { if (r.status() >= 400) failures.push(`${r.status()} ${r.url()}`); });
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

await page.setViewport({ width: 1440, height: 900 });
await page.goto(url, { waitUntil: 'networkidle0', timeout: 60000 });
await new Promise((r) => setTimeout(r, 4200));

for (let i = 0; i < 6; i += 1) {
  await page.click('#castBtn');
  await page.waitForFunction((n) => document.querySelector('#count').textContent === String(n), { timeout: 15000, polling: 60 }, i + 1);
}
await page.waitForFunction(() => !document.querySelector('#reading').hidden, { timeout: 15000, polling: 60 });
await new Promise((r) => setTimeout(r, 1200));

const out = await page.evaluate(() => ({
  name: document.querySelector('#primaryName').textContent,
  meta: document.querySelector('#primaryMeta').textContent,
  fontLoaded: document.fonts.check('16px "Noto Serif SC"'),
  icon: document.querySelector('link[rel="icon"]').href,
}));

await page.screenshot({ path: '.shots/prod-subpath.png' });
console.log(JSON.stringify({ ...out, failures, errors }, null, 2));
await browser.close();
