// Run with: node tests/app.test.js   (needs Playwright). Streams and song details are simulated.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const fakeCast = require('./fake-cast');
const root = path.join(__dirname, '..', 'docs');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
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
  async function open(width, hang, cast, clock, userAgent) {
    const context = await browser.newContext({ viewport: { width, height: width === 1920 ? 1080 : 800 }, userAgent });
    const p = await context.newPage();
    p.errors = []; p.on('pageerror', e => p.errors.push(e.message));
    await p.route(u => u.hostname !== 'localhost', r => {
      const u = r.request().url();
      if (u.includes('cast_sender')) return cast ? r.fulfill({ contentType: 'text/javascript', body: fakeCast }) : r.abort();
      if (u.includes('redirect')) { p.asked = (p.asked || []).concat(u.split('/').pop()); return hang ? undefined : p.down || /GOLD905|KISS_92AAC/.test(u) ? r.fulfill({ status: 404 }) : r.fulfill({ contentType: 'audio/wav', body: wav }); }
      const start = u.includes('YES933') ? Date.now() - 9e6 : Date.now() - 1000;   // YES 933 has a stale song
      return r.fulfill({ contentType: 'text/xml', headers: { 'access-control-allow-origin': '*' }, body:
        `<l><i><property name="cue_title">Test Song</property><property name="cue_time_start">${start}</property><property name="cue_time_duration">200000</property></i></l>` });
    });
    if (clock) await p.clock.install();
    await p.goto(`http://localhost:${server.address().port}/index.html`);
    return p;
  }
  const row = (p, name) => p.locator('.station', { hasText: name });
  const drop = p => p.evaluate(() => document.getElementById('audio').dispatchEvent(new Event('ended')));
  const says = (p, sel, t, ms) => p.waitForFunction(([s, x]) => document.querySelector(s).textContent.includes(x), [sel, t], { timeout: ms || 5000 });
  const tests = {
    async 'plays, opens the player, stops, and closes'() {
      const p = await open(390);
      assert.equal(await p.locator('.station').count(), 18);
      assert(await p.locator('#mini').isHidden());
      await row(p, 'CLASS 95').click(); await says(p, '.rowline.current', 'Playing');
      await says(p, '#miniSub', 'Test Song');
      await p.click('#open'); await says(p, '#fullState', 'Live on this device');
      await p.click('#fullToggle'); await says(p, '#fullState', 'Stopped');
      await p.keyboard.press('Escape'); await p.locator('#full').waitFor({ state: 'hidden' });
      assert.deepEqual(p.errors, []);
    },
    async 'old song details are not shown'() {
      const p = await open(390); await says(p, '#list', 'Test Song');
      assert.match(await row(p, 'YES 933').textContent(), /Mandopop and K-pop hits/);
    },
    async 'songs have a music note and descriptions do not'() {
      const p = await open(390); await says(p, '#list', 'Test Song');
      assert.equal(await row(p, 'CLASS 95').locator('.note').count(), 1);
      assert.equal(await row(p, 'YES 933').locator('.note').count(), 0);
      await row(p, 'CLASS 95').click(); await says(p, '#miniSub', 'Test Song');
      assert.equal(await p.locator('#miniSub .note').count(), 1);
      await p.click('#open'); assert(await p.locator('#fullLines .note').isVisible());
      await p.click('#close'); await row(p, 'YES 933').click(); await says(p, '#miniSub', 'Mandopop');
      assert.equal(await p.locator('#miniSub .note').count(), 0);
      await p.click('#open'); assert(await p.locator('#fullLines .note').isHidden());
    },
    async 'an old saved copy updates itself, but never while playing'() {
      const p = await open(390); await p.waitForTimeout(300);
      assert(!p.url().includes('u='), 'the current version is left alone');
      let opened = 0; p.on('framenavigated', () => opened++);
      const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/app\.js\?v=\w+/, 'app.js?v=newer123');
      await p.route(/fresh=/, r => r.fulfill({ contentType: 'text/html', body: html }));
      const comeBack = () => p.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); });
      await row(p, 'CLASS 95').click(); await says(p, '.rowline.current', 'Playing');
      await comeBack(); await p.waitForTimeout(300); assert.equal(opened, 0);
      await p.click('#miniToggle'); await comeBack(); await p.waitForURL(/u=.*newer123/);
      await p.waitForTimeout(500); assert.equal(opened, 1, 'does not reload again and again');
      assert.equal(await p.locator('.station').count(), 18); assert.deepEqual(p.errors, []);
    },
    async 'a ring turns while connecting, and buttons respond to a press'() {
      const p = await open(390, true); await row(p, 'CLASS 95').click(); await says(p, '#miniSub', 'Connecting');
      const look = (sel, part, prop) => p.evaluate(([s, x, y]) => getComputedStyle(document.querySelector(s), x)[y], [sel, part, prop]);
      assert.equal(await look('#miniToggle', '::after', 'animationName'), 'turn');
      await p.click('#open'); assert.equal(await look('#fullToggle', '::after', 'animationName'), 'turn');
      await p.locator('#fullToggle').hover(); await p.mouse.down();
      assert.equal(await look('#fullToggle', '::before', 'opacity'), '0.25');
      await p.waitForTimeout(120); assert.notEqual(await look('#fullToggle', null, 'transform'), 'none');
      await p.emulateMedia({ reducedMotion: 'reduce' });
      assert.equal(await look('#fullToggle', '::after', 'animationName'), 'none'); assert.equal(await look('#fullToggle', null, 'transform'), 'none');
      assert.equal(await look('#fullToggle', '::before', 'opacity'), '0.25', 'the tint stays');
      await p.mouse.up(); await says(p, '#fullState', 'Stopped');
      assert.equal(await look('#fullToggle', '::after', 'content'), 'none');
      await p.click('#close'); await row(p, 'YES 933').hover(); await p.mouse.down();
      assert(await p.evaluate(() => [...document.querySelectorAll('.station')].some(b => getComputedStyle(b, '::before').opacity === '0.12')));
      await p.mouse.up();
    },
    async 'bars, player slide and heart pop'() {
      const p = await open(390);
      const anim = sel => p.evaluate(s => { const c = getComputedStyle(document.querySelector(s)); return [c.animationName, parseFloat(c.animationDuration) * c.animationIterationCount]; }, sel);
      await row(p, 'CLASS 95').click(); await says(p, '.rowline.current', 'Playing');
      assert.equal(await p.locator('.bars').count(), 1);
      for (const n of [1, 2, 3]) { const [name, secs] = await anim(`.bars i:nth-child(${n})`); assert.match(name, /^bar/); assert(secs < 5, 'bars rest within 5 seconds'); }
      await p.click('#open'); assert.equal((await anim('#full'))[0], 'slide-up');
      await p.click('#close'); assert.equal((await anim('#full'))[0], 'slide-down');
      assert.equal(await p.evaluate(() => document.activeElement.id), 'open');
      await p.evaluate(() => { document.getElementById('open').click(); }); await p.waitForTimeout(400);
      assert(await p.locator('#full').isVisible(), 'opening again while it closes keeps it open');
      await p.click('#close'); await p.locator('#full').waitFor({ state: 'hidden' });
      const heart = p.getByRole('button', { name: 'Favourite 987', exact: true });
      await heart.click(); assert.equal(await p.locator('.heart.pop').count(), 1);
      assert.equal(await heart.getAttribute('aria-pressed'), 'true');
      await says(p, '.group', 'Favourites');
      await heart.click(); assert.equal(await p.locator('.heart.pop').count(), 0);
      assert.doesNotMatch(await p.locator('#list').textContent(), /Favourites/);
      await p.click('#miniToggle'); await says(p, '#miniSub', 'Stopped'); assert.equal(await p.locator('.bars').count(), 0);
      await p.emulateMedia({ reducedMotion: 'reduce' });
      await p.click('#open'); await p.keyboard.press('Escape'); assert(await p.locator('#full').isHidden(), 'closes at once');
      await heart.click(); assert.equal(await p.locator('.heart.pop').count(), 0);
      assert.match(await p.locator('.group').first().textContent(), /Favourites/); assert.deepEqual(p.errors, []);
    },
    async 'the bottom bar takes the station colour in light and dark mode'() {
      const p = await open(390); const seen = [];
      for (const scheme of ['light', 'dark']) for (const n of ['CLASS 95', 'MONEY FM 89.3']) {
        await p.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
        if (!(await p.locator('#miniName').textContent()).includes(n)) await row(p, n).click();
        await says(p, '#miniName', n);
        const [bar, tile, page] = await p.evaluate(x => [getComputedStyle(document.getElementById('mini'), '::after').backgroundColor,
          getComputedStyle([...document.querySelectorAll('.station')].find(b => b.textContent.includes(x)).querySelector('.tile')).backgroundColor, getComputedStyle(document.body).backgroundColor], n);
        assert.equal(bar, tile); seen.push(scheme + page);
      }
      assert.equal(new Set(seen).size, 2, 'the page follows the device light or dark setting');
    },
    async 'another app interrupting pauses the radio, and it returns to live'() {
      const p = await open(390, false, false, true);
      const hide = h => p.evaluate(x => { Object.defineProperty(document, 'hidden', { value: x, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, h);
      const pause = () => p.evaluate(() => document.getElementById('audio').pause());
      const src = () => p.evaluate(() => document.getElementById('audio').getAttribute('src'));
      const asks = () => p.asked.filter(a => /CLASS95/.test(a)).length;
      await row(p, 'CLASS 95').click(); await says(p, '.rowline.current', 'Playing');
      await hide(true); await pause(); await says(p, '#miniSub', 'Paused');
      assert(await src(), 'the stream stays attached so the phone can resume it');
      const before = asks(); await p.clock.fastForward(60000); assert.equal(asks(), before, 'never barges in on the other app');
      await hide(false); await says(p, '.rowline.current', 'Playing'); assert.equal(asks(), before + 1, 'rejoins live');
      await hide(true); await pause(); await says(p, '#miniSub', 'Paused'); await p.clock.fastForward(20000);
      await p.evaluate(() => document.getElementById('audio').play()); await says(p, '.rowline.current', 'Playing');
      const n = asks(); await hide(false); await p.waitForTimeout(300); await says(p, '.rowline.current', 'Playing'); assert.equal(asks(), n + 1, 'catches up with live');
      await hide(true); await pause(); await says(p, '#miniSub', 'Paused'); await p.clock.fastForward(31 * 60000); await hide(false);
      await p.waitForTimeout(200); await says(p, '#miniSub', 'Paused');
      await p.evaluate(() => { const a = document.getElementById('audio'); a.realPlay = a.play; a.play = () => Promise.reject(new DOMException('', 'NotAllowedError')); });
      await p.click('#miniToggle'); await says(p, '#miniSub', "Can't play");
      await p.evaluate(() => { const a = document.getElementById('audio'); a.play = a.realPlay; });
      await p.click('#miniToggle'); await says(p, '.rowline.current', 'Playing');
      await pause(); await says(p, '#miniSub', 'Paused');
      await p.evaluate(() => { document.getElementById('audio').play = () => Promise.reject(new DOMException('', 'NotAllowedError')); });
      await hide(false); await p.waitForTimeout(200); await says(p, '#miniSub', 'Paused');
      await p.evaluate(() => { const a = document.getElementById('audio'); a.play = a.realPlay; });
      await p.click('#miniToggle'); await says(p, '.rowline.current', 'Playing');
      await p.click('#miniToggle'); await says(p, '#miniSub', 'Stopped'); await hide(true); await hide(false);
      await p.waitForTimeout(200); await says(p, '#miniSub', 'Stopped'); assert.deepEqual(p.errors, []);
    },
    async 'AirPlay: says play again only if the TV has not started'() {
      const p = await open(390, false, false, true);
      await p.evaluate(() => {
        const a = document.getElementById('audio'), play = a.play; window.plays = 0; window.stuck = true;
        a.webkitCurrentPlaybackTargetIsWireless = true;
        Object.defineProperty(a, 'currentTime', { get: () => window.stuck ? 0 : Date.now() / 1000 });
        a.play = function () { window.plays++; return play.call(a); };
      });
      const plays = () => p.evaluate(() => window.plays);
      const pass = async () => { for (const ms of [3100, 1300, 3000, 1300, 9000, 9000]) { await p.clock.runFor(ms); await p.waitForTimeout(50); } };
      await row(p, 'CLASS 95').click(); await says(p, '#miniSub', 'On your TV'); await pass();
      assert.equal(await plays(), 3, 'first play and two more'); await says(p, '#miniSub', 'On your TV');
      await p.evaluate(() => { window.plays = 0; window.stuck = false; });
      await row(p, 'YES 933').click(); await says(p, '.rowline.current', 'YES 933'); await pass(); assert.equal(await plays(), 1);
      await p.evaluate(() => { window.plays = 0; document.getElementById('audio').webkitCurrentPlaybackTargetIsWireless = false; window.stuck = true; });
      await row(p, 'LOVE 972').click(); await says(p, '.rowline.current', 'LOVE 972'); await pass(); assert.equal(await plays(), 1, 'the phone itself is left alone');
      await p.click('#miniToggle'); await says(p, '#miniSub', 'Stopped'); assert.deepEqual(p.errors, []);
      assert.equal(await p.locator('.reason').count(), 0);
      await p.goto(p.url().split('?')[0] + '?log=1'); await row(p, 'CLASS 95').click(); await says(p, '#home', 'playing [');
      await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await says(p, '#home', 'SCREEN LOCKED');
      assert.deepEqual(p.errors, []);
    },
    async 'a broken station explains itself and others still play'() {
      const p = await open(390);
      await row(p, 'GOLD 905').click(); await says(p, '#miniSub', "Can't play");
      await p.click('#open'); await says(p, '#fullState', "Can't play GOLD 905 right now");
      await p.click('#close'); await row(p, 'CLASS 95').click(); await says(p, '.rowline.current', 'Playing');
    },
    async 'a silent station tries both addresses, then fails'() {
      const p = await open(390, true); await row(p, 'CLASS 95').click();
      await says(p, '#miniSub', 'Connecting'); await says(p, '#miniSub', "Can't play", 22000);
      assert.deepEqual(p.asked, ['CLASS95AAC.aac', 'CLASS95.mp3']);
    },
    async 'switches to the backup address and remembers it'() {
      const p = await open(390);
      await row(p, 'Kiss92').click(); await says(p, '.rowline.current', 'Playing');
      assert.deepEqual(p.asked, ['KISS_92AAC.aac', 'KISS_92.mp3']);
      await p.click('#miniToggle'); await says(p, '#miniSub', 'Stopped');
      await p.click('#miniToggle'); await says(p, '.rowline.current', 'Playing');
      assert.equal(p.asked[2], 'KISS_92.mp3');
    },
    async 'a stream that ends midway carries on from the backup, without looping'() {
      const p = await open(390);
      const src = () => p.evaluate(() => document.getElementById('audio').src.split('/').pop());
      const end = () => p.evaluate(() => document.getElementById('audio').dispatchEvent(new Event('ended')));
      await row(p, 'CLASS 95').click(); await says(p, '.rowline.current', 'Playing');
      await end(); await says(p, '.rowline.current', 'Playing'); assert.equal(await src(), 'CLASS95.mp3');
      await end(); await says(p, '#miniSub', 'Reconnecting');
    },
    async 'restarts when the connection returns, on the same station'() {
      const p = await open(390); await row(p, 'CLASS 95').click(); await says(p, '.rowline.current', 'Playing');
      await p.context().setOffline(true); await drop(p); await says(p, '#miniSub', 'Reconnecting');
      await p.click('#open'); await says(p, '#fullState', 'Connection lost. CLASS 95 will restart');
      await p.context().setOffline(false); await says(p, '#fullState', 'Live on this device');
    },
    async 'keeps trying when Wi-Fi stays connected but the internet is down'() {
      const p = await open(390, false, false, true); await row(p, 'CLASS 95').click(); await says(p, '.rowline.current', 'Playing');
      p.down = true; await drop(p); await says(p, '#miniSub', 'Reconnecting');
      await p.waitForFunction(() => !document.getElementById('audio').getAttribute('src'));
      p.down = false; await p.clock.fastForward(15500); await says(p, '.rowline.current', 'Playing');
    },
    async 'Stop cancels the restart'() {
      const p = await open(390); await row(p, 'CLASS 95').click(); await says(p, '.rowline.current', 'Playing');
      await p.context().setOffline(true); await drop(p); await says(p, '#miniSub', 'Reconnecting');
      await p.click('#miniToggle'); await says(p, '#miniSub', 'Stopped');
      await p.context().setOffline(false); await p.waitForTimeout(500); await says(p, '#miniSub', 'Stopped');
    },
    async 'gives up after 5 minutes and stays silent'() {
      const p = await open(390, false, false, true); await row(p, 'CLASS 95').click(); await says(p, '.rowline.current', 'Playing');
      await p.context().setOffline(true); await drop(p); await says(p, '#miniSub', 'Reconnecting');
      await p.clock.fastForward(301000); await says(p, '#miniSub', "Can't play");
      await p.context().setOffline(false); await p.waitForTimeout(500); await says(p, '#miniSub', "Can't play");
    },
    async 'a TV drop never restarts on the phone'() {
      const p = await open(390, false, true); await row(p, 'CLASS 95').click(); await says(p, '.rowline.current', 'Playing');
      await p.click('#miniCast'); await says(p, '#miniSub', 'On Living Room TV');
      await p.evaluate(() => { fakeTV.failNext = 9; fakeTV.idleReason = 'ERROR'; fakeTV.state('IDLE'); }); await says(p, '#miniSub', 'Reconnecting');
      await p.evaluate(() => fakeTV.end()); await says(p, '#miniSub', 'Stopped');
      await p.context().setOffline(true); await p.context().setOffline(false); await p.waitForTimeout(500);
      assert.equal(await p.evaluate(() => document.getElementById('audio').getAttribute('src')), null);
      await says(p, '#miniSub', 'Stopped'); assert.deepEqual(p.errors, []);
    },
    async 'offline fails at once with the right message'() {
      const p = await open(390); await p.context().setOffline(true);
      await row(p, 'GOLD 905').click(); await says(p, '#miniSub', "Can't play");
      await p.click('#open'); await says(p, '#fullState', "You're offline"); assert((p.asked || []).length <= 1);
    },
    async 'the TV also uses the backup address'() {
      const p = await open(390, false, true); await row(p, 'CLASS 95').click(); await says(p, '.rowline.current', 'Playing');
      await p.evaluate(() => { fakeTV.failNext = 1; }); await p.click('#miniCast'); await says(p, '#miniSub', 'On Living Room TV');
      assert.deepEqual(await p.evaluate(() => fakeTV.loads.map(m => m.contentType)), ['audio/aac', 'audio/mpeg']);
      await p.evaluate(() => { fakeTV.idleReason = 'CANCELLED'; fakeTV.state('IDLE'); }); await says(p, '#miniSub', 'Stopped');
      await p.click('#miniToggle'); await says(p, '#miniSub', 'On Living Room TV');
      await p.evaluate(() => { fakeTV.idleReason = 'ERROR'; fakeTV.state('IDLE'); }); await says(p, '#miniSub', 'On Living Room TV');
      assert.equal(await p.evaluate(() => fakeTV.loads.length), 4);
    },
    async 'every section is in frequency order, favourites included'() {
      const p = await open(390);
      for (const n of ['OLI 968', '987', 'RIA 897']) await p.getByRole('button', { name: 'Favourite ' + n, exact: true }).click();
      await p.waitForTimeout(500);
      const groups = await p.locator('.group').evaluateAll(gs => gs.map(g => [...g.querySelectorAll('.tile')].map(t => parseFloat(t.textContent))));
      assert.deepEqual(groups[0], [89.7, 96.8, 98.7]);
      assert.equal(groups.flat().length, 18);
      for (const g of groups) assert.deepEqual(g, [...g].sort((a, b) => a - b));
    },
    async 'favourites move to the top and are remembered'() {
      const p = await open(390);
      await p.getByRole('button', { name: 'Favourite OLI 968' }).click();
      await p.reload();
      assert.match(await p.locator('.group').first().textContent(), /Favourites.*OLI 968/);
      assert.equal(await p.locator('.station').count(), 18);
    },
    async 'TV remote reaches every station and the player'() {
      const p = await open(1280); await p.locator('.station').first().click(); await says(p, '.rowline.current', 'Playing');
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
    async 'casts to the TV, controls it, and never restarts on the phone'() {
      const p = await open(390, false, true);
      const local = () => p.evaluate(() => document.getElementById('audio').getAttribute('src'));
      await row(p, 'CLASS 95').click(); await says(p, '.rowline.current', 'Playing');
      await p.click('#miniCast'); await says(p, '#miniSub', 'On Living Room TV');
      assert.equal(await local(), null);
      const m = await p.evaluate(() => fakeTV.loads[0]);
      assert.equal(m.metadata.title, 'CLASS 95'); assert.match(m.metadata.images[0].url, /art\/CLASS95\.png$/);
      const file = path.join(root, new URL(m.metadata.images[0].url).pathname); assert(fs.existsSync(file), 'artwork exists');
      await row(p, 'YES 933').click(); await says(p, '.rowline.current', 'YES 933'); await says(p, '.rowline.current', 'Playing');
      await p.click('#open'); await says(p, '#fullState', 'Live on Living Room TV');
      await p.locator('#volume').fill('0.3'); assert.equal(await p.evaluate(() => fakeTV.volume), 0.3);
      await p.evaluate(() => { fakeTV.failNext = 2; });
      await p.click('#fullToggle'); await says(p, '#fullState', 'Stopped');
      await p.click('#fullToggle'); await says(p, '#fullState', "Can't play YES 933");
      await p.click('#fullToggle'); await says(p, '#fullState', 'Live on Living Room TV');
      await p.click('#fullCast'); await says(p, '#fullState', 'Stopped');
      assert.equal(await local(), null); assert.deepEqual(p.errors, []);
    },
    async 'reopening the app picks up what the TV is playing'() {
      const p = await open(390, false, true);
      await p.evaluate(() => fakeTV.resume(streamUrl(STATIONS.find(s => s.name === 'LOVE 972'), 'aac')));
      await says(p, '#miniSub', 'On Living Room TV'); await says(p, '#miniName', 'LOVE 972');
    },
    async 'without TV support the app explains what to do'() {
      const p = await open(390); await row(p, 'CLASS 95').click(); await p.click('#open');
      assert(await p.locator('#fullCast').isHidden()); await says(p, '#tvHelp', 'open Radio Lah in Chrome');
    },
    async 'Chrome accepts the app as installable'() {
      const p = await open(390);
      const cdp = await p.context().newCDPSession(p);
      const manifest = await cdp.send('Page.getAppManifest');
      assert.deepEqual(manifest.errors, []); assert.equal(JSON.parse(manifest.data).name, 'Radio Lah');
      for (const icon of JSON.parse(manifest.data).icons) {
        const png = fs.readFileSync(path.join(root, icon.src.split('?')[0]));
        assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.sizes, icon.src);
      }
      const found = (await cdp.send('Page.getInstallabilityErrors')).installabilityErrors.map(e => e.errorId);
      assert.deepEqual(found.filter(e => e !== 'in-incognito'), []);   // test windows are always incognito
    },
    async 'iPhones never contact Google'() {
      const p = await open(390, false, true, false, 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Version/27.3 Mobile/15E148 Safari/604.1');
      assert.equal(await p.evaluate(() => document.querySelectorAll('script[src*="gstatic"]').length), 0);
      assert.equal(await p.locator('.station').count(), 18);
    },
    async 'a TV browser gets a large layout that fits the screen'() {
      const p = await open(1920, false, false, false, 'Mozilla/5.0 (Linux; Android 8.0.0; BRAVIA 4K GB) AppleWebKit/537.36 Chrome/67.0 Safari/537.36');
      await row(p, 'CLASS 95').click(); await says(p, '.rowline.current', 'Playing');
      assert(await p.evaluate(() => document.querySelector('.tile').getBoundingClientRect().height >= 110));
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await p.click('#open'); await says(p, '#fullState', 'Live on this TV');
      assert(await p.evaluate(() => document.getElementById('fullToggle').getBoundingClientRect().bottom < innerHeight));
    },
    async 'every station has artwork'() {
      const p = await open(390);
      for (const m of await p.evaluate(() => STATIONS.map(s => s.mount))) assert(fs.existsSync(path.join(root, 'art', m + '.png')), m);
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
