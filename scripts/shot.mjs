import puppeteer from 'puppeteer-core';

const width = Number(process.argv[2] || 1440);
const height = Number(process.argv[3] || 900);
const out = process.argv[4] || `.shots/desktop-${width}x${height}.png`;
const flow = process.argv[5] || 'idle';

const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: 'new',
  args: ['--enable-unsafe-swiftshader', '--disable-gpu-sandbox', '--hide-scrollbars', '--font-render-hinting=none'],
  defaultViewport: { width, height, deviceScaleFactor: 1 },
});

const page = await browser.newPage();
if (flow === 'reduced') {
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
}
const errors = [];
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console: ${message.text()}`);
});

await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle0', timeout: 60000 });
await new Promise((resolve) => setTimeout(resolve, 4500));

const metrics = await page.evaluate(() => {
  const sels = ['.masthead', '.stage', '.rail', '.rail .eyebrow', '.intro-title', '.intro-copy', '.ask', '.rules', '.panel', '.cast-zone', '.site-foot', '.cast-btn', '.mobile-intro'];
  const boxes = {};
  for (const sel of sels) {
    const el = document.querySelector(sel);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    boxes[sel] = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), display: getComputedStyle(el).display, opacity: getComputedStyle(el).opacity };
  }
  return { innerWidth, innerHeight, scrollHeight: document.documentElement.scrollHeight, boxes };
});

if (flow === 'single') {
  await page.click('#castBtn');
  await new Promise((resolve) => setTimeout(resolve, 650));
  await page.screenshot({ path: '.shots/single-mid.png', fullPage: false });
  await new Promise((resolve) => setTimeout(resolve, 1900));
}

if (flow === 'cast' || flow === 'review') {
  for (let i = 0; i < 6; i += 1) {
    await page.click('#castBtn');
    await new Promise((resolve) => setTimeout(resolve, 2400));
  }
  await new Promise((resolve) => setTimeout(resolve, 3200));
}

if (flow === 'review') {
  await page.screenshot({ path: '.shots/reading-turning.png', fullPage: false });
  const before = await page.evaluate(() => document.querySelector('#primaryName').textContent);
  await page.click('#reviewBtn');
  await new Promise((resolve) => setTimeout(resolve, 900));
  metrics.afterReview = await page.evaluate(() => ({
    readingHidden: document.querySelector('#reading').hidden,
    castLabel: document.querySelector('#castLabel').textContent,
    panelState: document.querySelector('#panelState').textContent,
    statusMain: document.querySelector('#statusMain').textContent,
    lineReads: [...document.querySelectorAll('.line-read')].map((el) => el.textContent),
    chips: [...document.querySelectorAll('.coin-chip')].map((el) => el.textContent.replace(/\s+/g, ' ').trim()),
    count: document.querySelector('#count').textContent,
  }));
  metrics.afterReview.before = before;
}

if (flow === 'reduced') {
  metrics.reduced = await page.evaluate(() => ({
    htmlClass: document.documentElement.className,
    motion: getComputedStyle(document.querySelector('.m-enter')).opacity,
    canvasOpacity: getComputedStyle(document.querySelector('.canvas-wrap')).opacity,
    questionH: document.querySelector('.ask').getBoundingClientRect().height,
  }));
  await page.screenshot({ path: '.shots/reduced.png' });
  await page.click('#castBtn');
  await new Promise((resolve) => setTimeout(resolve, 1200));
  metrics.reducedCast = await page.evaluate(() => ({
    status: document.querySelector('#statusMain').textContent,
    busy: document.querySelector('#castBtn').getAttribute('aria-busy'),
  }));
}

if (flow === 'method') {
  await page.click('#methodBtn');
  await new Promise((resolve) => setTimeout(resolve, 700));
  metrics.method = await page.evaluate(() => ({
    open: document.querySelector('#methodDialog').open,
    focused: document.activeElement?.id,
  }));
  await page.screenshot({ path: '.shots/method.png', fullPage: false });
  await page.click('#methodEnter');
  await new Promise((resolve) => setTimeout(resolve, 600));
  await page.click('#soundBtn');
  await new Promise((resolve) => setTimeout(resolve, 450));
  metrics.sound = await page.evaluate(() => ({
    text: document.querySelector('#soundText').textContent,
    pressed: document.querySelector('#soundBtn').getAttribute('aria-pressed'),
    toast: document.querySelector('#toast').textContent,
  }));
  await page.screenshot({ path: '.shots/method-closed.png', fullPage: false });
  await page.click('#soundBtn');
  await page.click('#methodBtn');
  await new Promise((resolve) => setTimeout(resolve, 500));
  await page.keyboard.press('Escape');
  await new Promise((resolve) => setTimeout(resolve, 500));
  metrics.methodEscape = await page.evaluate(() => ({
    open: document.querySelector('#methodDialog').open,
    focused: document.activeElement?.id,
  }));
  await page.keyboard.press('Space');
  await new Promise((resolve) => setTimeout(resolve, 900));
  metrics.spaceCast = await page.evaluate(() => ({
    count: document.querySelector('#count').textContent,
    status: document.querySelector('#statusMain').textContent,
    label: document.querySelector('#castLabel').textContent,
    busy: document.querySelector('#castBtn').getAttribute('aria-busy'),
  }));
}

if (flow === 'reading' || flow === 'cast' || flow === 'review') {
  const reading = await page.evaluate(() => {
    const el = document.querySelector('#reading');
    return {
      hidden: el.hidden,
      name: document.querySelector('#primaryName').textContent,
      meta: document.querySelector('#primaryMeta').textContent,
      quote: document.querySelector('#primaryQuote').textContent,
      changing: document.querySelector('#changingLines').textContent,
      turningHidden: document.querySelector('#turningBlock').hidden,
    };
  });
  metrics.reading = reading;
}

metrics.errors = errors;
await page.screenshot({ path: out, fullPage: false });
console.log(JSON.stringify(metrics, null, 2));
await browser.close();
