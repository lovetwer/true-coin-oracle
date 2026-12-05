import puppeteer from 'puppeteer-core';

const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: 'new',
  args: ['--enable-unsafe-swiftshader', '--disable-gpu-sandbox', '--hide-scrollbars', '--font-render-hinting=none'],
  defaultViewport: { width: 1440, height: 900, deviceScaleFactor: 1 },
});

const page = await browser.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console: ${message.text()}`);
});

await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle0', timeout: 60000 });
await new Promise((resolve) => setTimeout(resolve, 3800));
await page.screenshot({ path: '.shots/coins-idle.png', clip: { x: 380, y: 180, width: 680, height: 460 } });

for (let i = 0; i < 5; i += 1) {
  await page.click('#castBtn');
  await new Promise((resolve) => setTimeout(resolve, 2350));
}

await page.click('#castBtn');
await page.waitForFunction(() => document.querySelector('#sealFlash').classList.contains('is-showing'), { timeout: 12000, polling: 40 });
await new Promise((resolve) => setTimeout(resolve, 520));
await page.screenshot({ path: '.shots/seal.png' });

await page.waitForFunction(() => !document.querySelector('#reading').hidden, { timeout: 8000, polling: 60 });
await new Promise((resolve) => setTimeout(resolve, 1500));
await page.screenshot({ path: '.shots/reading-seal.png' });

const afterReading = await page.evaluate(() => ({
  name: document.querySelector('#primaryName').textContent,
  meta: document.querySelector('#primaryMeta').textContent,
  secondary: document.querySelector('#secondaryName').textContent,
  changing: document.querySelector('#changingLines').textContent,
  focus: document.activeElement?.id,
}));

await page.keyboard.press('Escape');
await new Promise((resolve) => setTimeout(resolve, 800));
const afterClose = await page.evaluate(() => ({
  hidden: document.querySelector('#reading').hidden,
  focus: document.activeElement?.id,
  castLabel: document.querySelector('#castLabel').textContent,
  count: document.querySelector('#count').textContent,
  panelState: document.querySelector('#panelState').textContent,
}));

await page.click('#castBtn');
await new Promise((resolve) => setTimeout(resolve, 700));
const afterRestart = await page.evaluate(() => ({
  count: document.querySelector('#count').textContent,
  status: document.querySelector('#statusMain').textContent,
  castLabel: document.querySelector('#castLabel').textContent,
  busy: document.querySelector('#castBtn').getAttribute('aria-busy'),
  panelState: document.querySelector('#panelState').textContent,
  chips: [...document.querySelectorAll('.coin-chip')].map((el) => el.textContent.replace(/\s+/g, ' ').trim()),
}));
await new Promise((resolve) => setTimeout(resolve, 1800));

console.log(JSON.stringify({ afterReading, afterClose, afterRestart, errors }, null, 2));
await browser.close();
