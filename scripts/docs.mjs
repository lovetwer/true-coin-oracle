import { mkdir } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';

const url = process.env.SITE_URL || 'http://127.0.0.1:5174/';
const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const shot = { type: 'jpeg', quality: 90 };

await mkdir('docs', { recursive: true });

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: 'new',
  args: ['--enable-unsafe-swiftshader', '--disable-gpu-sandbox', '--hide-scrollbars', '--font-render-hinting=none'],
});

// 桌面首屏
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1.5 });
await page.goto(url, { waitUntil: 'networkidle0', timeout: 60000 });
await new Promise((r) => setTimeout(r, 5200));
await page.screenshot({ path: 'docs/preview.jpg', ...shot });

// 摇满六爻后的卦象
await page.type('#question', '这一趟远行，几时动身为宜');
for (let i = 0; i < 6; i += 1) {
  await page.click('#castBtn');
  await page.waitForFunction((n) => document.querySelector('#count').textContent === String(n), { timeout: 15000, polling: 60 }, i + 1);
}
await page.waitForFunction(() => !document.querySelector('#reading').hidden, { timeout: 15000, polling: 60 });
await new Promise((r) => setTimeout(r, 1800));
await page.screenshot({ path: 'docs/reading.jpg', ...shot });
await page.close();

// 手机端
const phone = await browser.newPage();
await phone.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await phone.goto(url, { waitUntil: 'networkidle0', timeout: 60000 });
await new Promise((r) => setTimeout(r, 4800));
await phone.screenshot({ path: 'docs/mobile.jpg', ...shot });
await phone.close();

await browser.close();
console.log('docs/preview.jpg · docs/reading.jpg · docs/mobile.jpg 已生成');
