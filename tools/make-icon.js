// Makes the app icons in docs/ from the logo in docs/index.html, a radio shaped like a speech bubble.
// The maskable one has extra space because Android trims the edges.
// Run: node tools/make-icon.js   (needs Playwright). If the picture changes, raise ?v= in index.html and
// manifest.webmanifest so that phones fetch the new one.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const docs = path.join(__dirname, '..', 'docs');
const logo = fs.readFileSync(docs + '/index.html', 'utf8').match(/<symbol id="i-logo"[^>]*>(.*?)<\/symbol>/)[1];
(async () => {
  const browser = await chromium.launch();
  const make = async (name, size, scale) => {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<body style="margin:0;background:#b42346;color:#fff"><svg viewBox="0 0 512 512" width="${size}" height="${size}" style="display:block">
      <g transform="translate(256 256) scale(${scale}) translate(-256 -252)">${logo}</g></svg>`);
    await page.screenshot({ path: path.join(docs, name) });
  };
  await Promise.all([make('app-icon.png', 512, 1), make('app-icon-192.png', 192, 1), make('app-icon-maskable.png', 512, 0.84)]);
  await browser.close();
})();
