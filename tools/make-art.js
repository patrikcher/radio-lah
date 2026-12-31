// Makes docs/art/<station>.png: the picture shown on the TV and lock screen.
// Run after changing a station or its colour: node tools/make-art.js   (needs Playwright)
const { chromium } = require('playwright');
const path = require('path');
const docs = path.join(__dirname, '..', 'docs');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 800, height: 800 } });
  await page.setContent(`<style>
    @font-face { font-family: BC; src: url(data:font/woff2;base64,${require('fs').readFileSync(docs + '/fonts/barlow-condensed-latin-600-normal.woff2', 'base64')}); }
    body { margin: 0; width: 800px; height: 800px; overflow: hidden; color: #fff; font-family: BC; position: relative; }
    #f { position: absolute; top: 185px; width: 100%; text-align: center; font-size: 400px; line-height: .8; letter-spacing: -.02em; }
    #d { position: absolute; left: 0; right: 0; bottom: 90px; height: 110px; } #t { position: absolute; left: 50%; top: 0; }
    i { position: absolute; width: 4px; height: 28px; margin-left: -2px; background: rgba(255,255,255,.55); } i.major { height: 48px; background: #fff; }
    b { position: absolute; top: 64px; width: 80px; margin-left: -40px; text-align: center; font-size: 38px; line-height: 1; font-weight: 400; }
    #n { position: absolute; left: 50%; width: 9px; height: 110px; margin-left: -4px; border-radius: 4px; background: #fff; }
    </style><div id="f"></div><div id="d"><div id="t"></div><div id="n"></div></div>`);
  await page.addScriptTag({ path: docs + '/stations.js' });
  await page.evaluate(() => drawDial(document.getElementById('t'), 24, 'px'));
  for (const mount of await page.evaluate(() => STATIONS.map(s => s.mount))) {
    await page.evaluate(async m => {
      const s = STATIONS.find(x => x.mount === m);
      document.body.style.background = stationColour(s);
      document.getElementById('f').textContent = s.fm.toFixed(1);
      document.getElementById('t').style.transform = dialOffset(s, 24, 'px');
      await document.fonts.ready;
    }, mount);
    await page.screenshot({ path: `${docs}/art/${mount}.png` });
  }
  await browser.close();
})();
