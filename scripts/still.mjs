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
await new Promise((resolve) => setTimeout(resolve, 3500));
await page.type('#question', '这段合作，是否值得继续？');
await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointerdown')));
await new Promise((resolve) => setTimeout(resolve, 300));

for (let i = 0; i < 6; i += 1) {
  await page.evaluate(() => {
    const orig = Math.random;
    const values = [0.1, 0.9, 0.9];
    let cursor = 0;
    Math.random = () => (cursor < values.length ? values[cursor++] : orig());
    document.querySelector('#castBtn').click();
    Math.random = orig;
  });
  await new Promise((resolve) => setTimeout(resolve, 2400));
}

await page.waitForFunction(() => !document.querySelector('#reading').hidden, { timeout: 8000, polling: 60 });
await new Promise((resolve) => setTimeout(resolve, 1600));
await page.screenshot({ path: '.shots/reading-still.png' });

const state = await page.evaluate(() => {
  const reading = document.querySelector('#reading');
  const inner = document.querySelector('.reading-inner').getBoundingClientRect();
  return {
    name: document.querySelector('#primaryName').textContent,
    lines: [...document.querySelectorAll('.line-read')].map((el) => el.textContent),
    question: document.querySelector('#questionEcho').textContent,
    questionHidden: document.querySelector('#questionEcho').hidden,
    turningHidden: document.querySelector('#turningBlock').hidden,
    stillHidden: document.querySelector('#stillBlock').hidden,
    stillText: document.querySelector('#stillBlock p:not(.block-label)').textContent,
    innerTop: Math.round(inner.top),
    innerBottom: Math.round(inner.bottom),
    viewportH: innerHeight,
    scrollH: reading.scrollHeight,
    scrollTop: reading.scrollTop,
    clientH: reading.clientHeight,
    footerVisible: inner.bottom <= innerHeight,
  };
});

console.log(JSON.stringify({ state, errors }, null, 2));
await browser.close();
