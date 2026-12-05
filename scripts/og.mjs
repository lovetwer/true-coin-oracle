import puppeteer from 'puppeteer-core';

const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const url = process.env.SITE_URL || 'http://127.0.0.1:5174/';

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: 'new',
  args: ['--enable-unsafe-swiftshader', '--disable-gpu-sandbox', '--hide-scrollbars', '--font-render-hinting=none'],
});

// 1200×630 社交分享图：取首屏原貌，等铜钱与入场动画都落定
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
await page.goto(url, { waitUntil: 'networkidle0', timeout: 60000 });
await new Promise((r) => setTimeout(r, 5200));
await page.screenshot({ path: 'public/og.jpg', type: 'jpeg', quality: 88 });
await page.close();

// 180×180 主屏图标：把 favicon 的矢量图直接渲染出来
const icon = await browser.newPage();
await icon.setViewport({ width: 180, height: 180, deviceScaleFactor: 1 });
await icon.setContent(`<!doctype html><html><body style="margin:0;background:#050403">
  <img src="${url}favicon.svg" width="180" height="180" style="display:block" />
</body></html>`);
await new Promise((r) => setTimeout(r, 600));
await icon.screenshot({ path: 'public/apple-touch-icon.png' });
await icon.close();

await browser.close();
console.log('og.jpg / apple-touch-icon.png 已生成');
