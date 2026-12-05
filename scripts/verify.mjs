import puppeteer from 'puppeteer-core';

const url = process.env.SITE_URL || 'http://127.0.0.1:5174/';
const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: 'new',
  args: ['--enable-unsafe-swiftshader', '--disable-gpu-sandbox', '--hide-scrollbars'],
});

const result = {};

async function run(label, { disableWebgl = false } = {}) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  await page.setViewport({ width: 1440, height: 900 });

  if (disableWebgl) {
    await page.evaluateOnNewDocument(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function patched(type, ...rest) {
        if (String(type).includes('webgl')) return null;
        return original.call(this, type, ...rest);
      };
    });
  }

  await page.goto(url, { waitUntil: 'networkidle0', timeout: 60000 });
  await new Promise((r) => setTimeout(r, 3000));

  const noWebgl = await page.evaluate(() => document.documentElement.classList.contains('no-webgl'));

  // 输入所问，摇满六爻
  await page.type('#question', '明日出行是否顺利');
  const started = Date.now();
  for (let i = 0; i < 6; i += 1) {
    await page.click('#castBtn');
    await page.waitForFunction(
      (n) => document.querySelector('#count').textContent === String(n),
      { timeout: 15000, polling: 60 },
      i + 1,
    );
  }
  await page.waitForFunction(() => !document.querySelector('#reading').hidden, { timeout: 15000, polling: 60 });
  await new Promise((r) => setTimeout(r, 1200));

  const reading = await page.evaluate(() => ({
    name: document.querySelector('#primaryName').textContent,
    meta: document.querySelector('#primaryMeta').textContent,
    quote: document.querySelector('#primaryQuote').textContent,
    changing: document.querySelector('#changingLines').textContent,
    secondary: document.querySelector('#secondaryName').textContent,
    echo: document.querySelector('#questionEcho').textContent,
    values: [...document.querySelectorAll('.line-read')].map((el) => el.textContent),
  }));

  // 复制卦象
  await page.click('#copyBtn');
  await new Promise((r) => setTimeout(r, 400));
  const copy = await page.evaluate(() => ({
    toast: document.querySelector('#toast').textContent,
    visible: document.querySelector('#toast').classList.contains('is-visible'),
  }));

  await page.screenshot({ path: `.shots/verify-${label}.png` });

  // 再摇一卦，确认重置
  await page.click('#againBtn');
  await new Promise((r) => setTimeout(r, 1400));
  const afterReset = await page.evaluate(() => ({
    readingHidden: document.querySelector('#reading').hidden,
    count: document.querySelector('#count').textContent,
    label: document.querySelector('#castLabel').textContent,
  }));

  result[label] = { noWebgl, errors, reading, copy, afterReset, castMs: Date.now() - started };
  await page.close();
}

await run('webgl');
await run('no-webgl', { disableWebgl: true });

console.log(JSON.stringify(result, null, 2));
await browser.close();
