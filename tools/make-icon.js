// Makes docs/app-icon.png. Run: node tools/make-icon.js   (needs Playwright)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const docs = path.join(__dirname, '..', 'docs');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
  const font = fs.readFileSync(docs + '/fonts/barlow-condensed-latin-600-normal.woff2', 'base64');
  const ticks = [-4, -3, -2, -1, 1, 2, 3, 4].map(i => `<i style="left:${256 + i * 48}px;height:${i % 2 ? 34 : 56}px"></i>`).join('');
  await page.setContent(`<style>@font-face { font-family: BC; src: url(data:font/woff2;base64,${font}); }
    body { margin: 0; width: 512px; height: 512px; background: hsl(345, 68%, 42%); color: #fff; font: 270px/1 BC; position: relative; overflow: hidden; }
    p { position: absolute; margin: 0; top: 68px; width: 100%; text-align: center; letter-spacing: -.01em; }
    i { position: absolute; top: 358px; width: 10px; margin-left: -5px; background: rgba(255,255,255,.75); border-radius: 3px; }
    b { position: absolute; left: 248px; top: 358px; width: 16px; height: 92px; background: #fff; border-radius: 6px; }</style><p>Lah</p>${ticks}<b></b>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: docs + '/app-icon.png' });
  await browser.close();
})();
