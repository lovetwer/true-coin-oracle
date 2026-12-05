import puppeteer from 'puppeteer-core';

const url = process.env.AUDIT_URL || 'http://127.0.0.1:5174/';
const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sizes = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'laptop', width: 1280, height: 800 },
  { name: 'tablet', width: 834, height: 1112 },
  { name: 'phone', width: 390, height: 844 },
  { name: 'phone-small', width: 360, height: 640 },
];

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: 'new',
  args: ['--enable-unsafe-swiftshader', '--disable-gpu-sandbox', '--hide-scrollbars', '--font-render-hinting=none'],
});

const report = {};

for (const size of sizes) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  await page.setViewport({ width: size.width, height: size.height, deviceScaleFactor: 1 });
  await page.goto(url, { waitUntil: 'networkidle0', timeout: 60000 });
  await new Promise((r) => setTimeout(r, 3200));

  const layout = await page.evaluate(() => {
    const doc = document.documentElement;
    const overflowX = doc.scrollWidth - doc.clientWidth;
    const sels = ['.masthead', '.rail', '.panel', '.cast-zone', '.site-foot', '.cast-btn', '.ask', '.rules'];
    const boxes = {};
    for (const s of sels) {
      const el = document.querySelector(s);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      boxes[s] = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), vis: getComputedStyle(el).visibility, op: Number(getComputedStyle(el).opacity).toFixed(2) };
    }
    // 元素重叠检测（可见元素之间）
    const rects = [...document.querySelectorAll('.rail, .panel, .cast-zone, .site-foot, .masthead')].map((el) => {
      const r = el.getBoundingClientRect();
      return { cls: el.className, x: r.x, y: r.y, w: r.width, h: r.height, op: Number(getComputedStyle(el).opacity) };
    }).filter((r) => r.w > 0 && r.h > 0);
    const overlaps = [];
    for (let i = 0; i < rects.length; i += 1) {
      for (let j = i + 1; j < rects.length; j += 1) {
        const a = rects[i];
        const b = rects[j];
        const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        if (ox > 2 && oy > 2) overlaps.push({ a: a.cls, b: b.cls, ox: Math.round(ox), oy: Math.round(oy) });
      }
    }
    return { overflowX, boxes, overlaps, scrollHeight: doc.scrollHeight, innerHeight };
  });

  await page.screenshot({ path: `.shots/audit-${size.name}.png` });

  // 走完一卦，检查结果层
  for (let i = 0; i < 6; i += 1) {
    await page.click('#castBtn');
    await new Promise((r) => setTimeout(r, 2300));
  }
  await new Promise((r) => setTimeout(r, 2600));
  const reading = await page.evaluate(() => {
    const el = document.querySelector('#reading');
    const inner = document.querySelector('.reading-inner').getBoundingClientRect();
    return {
      open: !el.hidden,
      name: document.querySelector('#primaryName').textContent,
      meta: document.querySelector('#primaryMeta').textContent,
      secondary: document.querySelector('#secondaryName').textContent,
      changing: document.querySelector('#changingLines').textContent,
      innerOverflow: Math.round(inner.width - document.querySelector('.reading-inner').clientWidth),
      docOverflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  await page.screenshot({ path: `.shots/audit-${size.name}-reading.png` });

  report[size.name] = { errors, layout, reading };
  await page.close();
}

console.log(JSON.stringify(report, null, 2));
await browser.close();
