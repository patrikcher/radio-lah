// Run with: node tests/app.test.js   (needs Playwright). Streams and song details are simulated.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', 'docs');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const n = 480000, wav = Buffer.alloc(44 + n, 128);
wav.write('RIFF', 0); wav.writeUInt32LE(36 + n, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(8000, 28); wav.writeUInt16LE(1, 32); wav.writeUInt16LE(8, 34); wav.write('data', 36); wav.writeUInt32LE(n, 40);

(async () => {
  const server = http.createServer((q, s) => {
    const f = path.join(root, q.url.split('?')[0]);
    if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'content-type': types[path.extname(f)] }); s.end(fs.readFileSync(f));
  }).listen(0);
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  async function open(width, hang) {
    const context = await browser.newContext({ viewport: { width, height: 800 } });
    const p = await context.newPage();
    p.errors = []; p.on('pageerror', e => p.errors.push(e.message));
    await p.route(u => u.hostname !== 'localhost', r => {
      const u = r.request().url();
      if (u.includes('redirect')) return hang ? undefined : u.includes('GOLD905') ? r.fulfill({ status: 404 }) : r.fulfill({ contentType: 'audio/wav', body: wav });
      const start = u.includes('YES933') ? Date.now() - 9e6 : Date.now() - 1000;   // YES 933 has a stale song
      return r.fulfill({ contentType: 'text/xml', headers: { 'access-control-allow-origin': '*' }, body:
        `<l><i><property name="cue_title">Test Song</property><property name="cue_time_start">${start}</property><property name="cue_time_duration">200000</property></i></l>` });
    });
    await p.goto(`http://localhost:${server.address().port}/preview.html`);
    return p;
  }
  const row = (p, name) => p.locator('.station', { hasText: name });
  const says = (p, sel, t, ms) => p.waitForFunction(([s, x]) => document.querySelector(s).textContent.includes(x), [sel, t], { timeout: ms || 5000 });
  const tests = {
    async 'plays, opens the player, stops, and closes'() {
      const p = await open(390);
      assert.equal(await p.locator('.station').count(), 17);
      assert(await p.locator('#mini').isHidden());
      await row(p, 'CLASS 95').click(); await says(p, '.rowline.current', 'Playing');
      await says(p, '#miniSub', 'Test Song');
      await p.click('#open'); await says(p, '#fullState', 'Live on this device');
      await p.click('#fullToggle'); await says(p, '#fullState', 'Stopped');
      await p.keyboard.press('Escape'); assert(await p.locator('#full').isHidden());
      assert.deepEqual(p.errors, []);
    },
    async 'old song details are not shown'() {
      const p = await open(390); await says(p, '#list', 'Test Song');
      assert.match(await row(p, 'YES 933').textContent(), /Mandarin pop hits/);
    },
    async 'a broken station explains itself and others still play'() {
      const p = await open(390);
      await row(p, 'GOLD 905').click(); await says(p, '#miniSub', "Can't play");
      await p.click('#open'); await says(p, '#fullState', "Can't play GOLD 905 right now");
      await p.click('#close'); await row(p, 'CLASS 95').click(); await says(p, '.rowline.current', 'Playing');
    },
    async 'a silent station fails after 10 seconds'() {
      const p = await open(390, true); await row(p, 'CLASS 95').click();
      await says(p, '#miniSub', 'Connecting'); await says(p, '#miniSub', "Can't play", 12000);
    },
    async 'favourites move to the top and are remembered'() {
      const p = await open(390);
      await p.getByRole('button', { name: 'Favourite OLI 968' }).click();
      await p.reload();
      assert.match(await p.locator('.group').first().textContent(), /Favourites.*OLI 968/);
      assert.equal(await p.locator('.station').count(), 17);
    },
    async 'TV remote reaches every station and the player'() {
      const p = await open(1280); await row(p, 'CLASS 95').click(); await says(p, '.rowline.current', 'Playing');
      const seen = new Set(); const at = async () => seen.add(await p.evaluate(() => document.activeElement.getAttribute('data-key') || document.activeElement.id));
      for (let i = 0; i < 12; i++) {
        for (const k of ['ArrowLeft', 'ArrowRight']) for (let j = 0; j < 6; j++) { await at(); await p.keyboard.press(k); }
        await p.keyboard.press('ArrowDown');
      }
      const all = await p.evaluate(() => [...document.querySelectorAll('[data-key]')].map(b => b.getAttribute('data-key')).concat('open', 'miniToggle'));
      assert.deepEqual(all.filter(k => !seen.has(k)), []);
      await p.keyboard.press('ArrowUp');
      assert(await p.evaluate(() => !!document.activeElement.getAttribute('data-key')), 'up returns to the list');
    },
    async 'no sideways scrolling at 320 px'() {
      const p = await open(320); await row(p, 'CLASS 95').click(); await says(p, '.rowline.current', 'Playing');
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= 320));
      await p.click('#open'); assert(await p.evaluate(() => { const f = document.getElementById('full'); return f.scrollWidth <= f.clientWidth || getComputedStyle(f).overflowX === 'hidden'; }));
    }
  };
  const ok = await Promise.all(Object.entries(tests).map(async ([name, fn]) => {
    try { await fn(); console.log('ok   ' + name); return true; } catch (e) { console.log('FAIL ' + name + '\n' + e.message.slice(0, 500)); return false; }
  }));
  await browser.close(); server.close(); process.exit(ok.every(Boolean) ? 0 : 1);
})();
