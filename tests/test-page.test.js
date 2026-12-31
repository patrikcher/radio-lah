// Run with: node tests/test-page.test.js   (needs Playwright)
// Real streams and the real Cast SDK are replaced with stand-ins, so this checks our logic only.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const root = path.join(__dirname, '..', 'docs');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };

function wav(seconds) {
  const n = 8000 * seconds, b = Buffer.alloc(44 + n, 128);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28);
  b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
  return b;
}

// Minimal imitation of the parts of the Cast SDK the page uses.
const fakeCast = `(() => {
  const bus = () => { const l = {}; return { addEventListener: (t, f) => (l[t] = l[t] || []).push(f), emit: (t, e) => (l[t] || []).forEach(f => f(e || {})) }; };
  const ctx = bus(), ctl = bus(); let session = null, rp;
  const T = window.fakeTV = { loads: [], failNext: false,
    state(s) { rp.playerState = s; ctl.emit('ps'); },
    end() { session = null; rp.isConnected = false; ctx.emit('ss', { sessionState: 'SESSION_ENDED' }); } };
  ctx.setOptions = o => { T.options = o; };
  ctx.getCastState = () => 'NOT_CONNECTED';
  ctx.getCurrentSession = () => session;
  ctx.endCurrentSession = () => T.end();
  ctx.requestSession = async () => {
    session = { getCastDevice: () => ({ friendlyName: 'Living Room TV' }),
      loadMedia: async r => { T.loads.push(r.media); if (T.failNext) { T.failNext = false; throw 'load_failed'; } setTimeout(() => T.state('PLAYING'), 50); } };
    rp.isConnected = true; ctx.emit('ss', { sessionState: 'SESSION_STARTED' });
  };
  window.cast = { framework: {
    CastContext: { getInstance: () => ctx }, CastState: { NO_DEVICES_AVAILABLE: 'NO_DEVICES_AVAILABLE' },
    CastContextEventType: { CAST_STATE_CHANGED: 'cs', SESSION_STATE_CHANGED: 'ss' },
    SessionState: { SESSION_STARTED: 'SESSION_STARTED', SESSION_ENDED: 'SESSION_ENDED' },
    RemotePlayerEventType: { PLAYER_STATE_CHANGED: 'ps' },
    RemotePlayer: function () { rp = this; this.volumeLevel = 0.5; this.isConnected = false; },
    RemotePlayerController: function () { return Object.assign(ctl, { stop: () => T.state('IDLE'), setVolumeLevel: () => { T.volume = rp.volumeLevel; } }); } } };
  window.chrome = window.chrome || {};
  chrome.cast = { AutoJoinPolicy: { ORIGIN_SCOPED: 'origin_scoped' }, Image: function (u) { this.url = u; },
    media: { DEFAULT_MEDIA_RECEIVER_APP_ID: 'CC1AD845', StreamType: { LIVE: 'LIVE' },
      PlayerState: { PLAYING: 'PLAYING', BUFFERING: 'BUFFERING', IDLE: 'IDLE' },
      MediaInfo: function (id, t) { this.contentId = id; this.contentType = t; },
      GenericMediaMetadata: function () {}, LoadRequest: function (m) { this.media = m; } } };
  window.__onGCastApiAvailable(true);
})();`;

(async () => {
  const server = http.createServer((q, s) => {
    const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]);
    if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'content-type': types[path.extname(f)] }); s.end(fs.readFileSync(f));
  }).listen(0);
  const url = 'http://localhost:' + server.address().port + '/';
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const audio = wav(60);

  async function open(o = {}) {
    const page = await browser.newPage({ viewport: { width: o.width || 390, height: 800 } });
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    await page.route(u => u.hostname !== 'localhost', async r => {
      const u = r.request().url();
      if (u.includes('cast_sender')) return o.cast ? r.fulfill({ contentType: 'text/javascript', body: fakeCast }) : r.abort();
      if (u.includes('livestream-redirect')) {
        if (o.hang) return;
        return u.includes('GOLD905') ? r.fulfill({ status: 404 }) : r.fulfill({ contentType: 'audio/wav', body: audio });
      }
      if (u.includes('nowplaying')) return r.fulfill({ contentType: 'text/xml', headers: { 'access-control-allow-origin': '*' },
        body: '<nowplaying-info-list><nowplaying-info><property name="cue_title">Test Song</property><property name="track_artist_name">Test Artist</property></nowplaying-info></nowplaying-info-list>' });
      return r.abort();
    });
    await page.goto(url);
    return page;
  }
  const status = (p, t, ms) => p.waitForFunction(x => document.getElementById('status').textContent.includes(x), t, { timeout: ms || 5000 });
  const tap = (p, n) => p.getByRole('button', { name: n, exact: true }).click();
  const localSrc = p => p.evaluate(() => document.getElementById('audio').getAttribute('src'));

  const tests = {
    async 'lists 17 stations and plays, switches and stops'() {
      const p = await open();
      assert.equal(await p.locator('#stations button').count(), 17);
      await tap(p, 'CLASS 95'); await status(p, 'Playing CLASS 95');
      await p.waitForFunction(() => document.getElementById('song').textContent.includes('Test Song'));
      await tap(p, 'YES 933'); await status(p, 'Playing YES 933');
      assert.equal(await p.locator('#stations [aria-pressed=true]').count(), 1);
      await tap(p, 'Stop'); await status(p, 'Stopped');
      assert.equal(await localSrc(p), null);
      await tap(p, 'Play'); await status(p, 'Playing YES 933');
      assert.deepEqual(p.errors, []);
    },
    async 'a broken station shows a message and others still work'() {
      const p = await open();
      await tap(p, 'GOLD 905'); await status(p, "Can't play GOLD 905");
      assert(await p.getByRole('button', { name: 'Try again' }).isVisible());
      await tap(p, 'CLASS 95'); await status(p, 'Playing CLASS 95');
    },
    async 'a silent station fails after 10 seconds'() {
      const p = await open({ hang: true });
      await tap(p, 'CLASS 95'); await status(p, 'Connecting');
      await status(p, "Can't play CLASS 95", 12000);
    },
    async 'a device pause is reported and does not restart by itself'() {
      const p = await open();
      await tap(p, 'CLASS 95'); await status(p, 'Playing');
      await p.evaluate(() => document.getElementById('audio').pause());
      await status(p, 'Stopped');
    },
    async 'without Cast or AirPlay the page says so'() {
      const p = await open();
      await p.waitForFunction(() => /not supported/.test(document.getElementById('castNote').textContent));
      assert.match(await p.locator('#airplayNote').textContent(), /not supported/);
    },
    async 'casting moves sound to the TV and controls it'() {
      const p = await open({ cast: true });
      await tap(p, 'CLASS 95'); await status(p, 'Playing CLASS 95');
      await tap(p, 'Cast to TV');
      await p.waitForFunction(() => document.getElementById('output').textContent.includes('Living Room TV'));
      await status(p, 'Playing CLASS 95');
      assert.equal(await localSrc(p), null);
      const m = await p.evaluate(() => fakeTV.loads[0]);
      assert.equal(m.contentType, 'audio/aac'); assert.equal(m.streamType, 'LIVE'); assert.equal(m.metadata.title, 'CLASS 95');
      await tap(p, 'Volume +'); assert.equal(await p.evaluate(() => fakeTV.volume), 0.6);
      await tap(p, 'YES 933'); await status(p, 'Playing YES 933');
      assert.equal(await localSrc(p), null);
      await p.evaluate(() => { fakeTV.failNext = true; });
      await tap(p, 'CLASS 95'); await status(p, "Can't play CLASS 95");
      await tap(p, 'Try again'); await status(p, 'Playing CLASS 95');
      await tap(p, 'Stop'); await status(p, 'Stopped');
      await tap(p, 'Play'); await status(p, 'Playing');
      await p.evaluate(() => fakeTV.end()); await status(p, 'Stopped');
      assert.equal(await localSrc(p), null, 'must not resume on this device');
      assert.deepEqual(p.errors, []);
    },
    async 'arrow keys reach every enabled button'() {
      const p = await open({ width: 1280 });
      const seen = new Set();
      for (const k of ['ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight']) await p.keyboard.press(k);
      for (let i = 0; i < 14; i++) {
        for (let j = 0; j < 9; j++) { seen.add(await p.evaluate(() => document.activeElement.textContent)); await p.keyboard.press('ArrowLeft'); }
        for (let j = 0; j < 9; j++) { seen.add(await p.evaluate(() => document.activeElement.textContent)); await p.keyboard.press('ArrowRight'); }
        await p.keyboard.press('ArrowDown');
      }
      const all = await p.locator('button:not([disabled])').allTextContents();
      assert.deepEqual(all.filter(b => !seen.has(b)), []);
    },
    async 'no sideways scrolling at 320 px'() {
      const p = await open({ width: 320 });
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= 320));
    }
  };

  const results = await Promise.all(Object.entries(tests).map(async ([name, fn]) => {
    try { await fn(); console.log('ok   ' + name); return true; }
    catch (e) { console.log('FAIL ' + name + '\n     ' + e.message.split('\n').slice(0, 6).join('\n     ')); return false; }
  }));
  if (process.env.SHOTS) {
    for (const [w, n] of [[390, 'phone'], [1280, 'tv']]) {
      const p = await open({ width: w, cast: true });
      await tap(p, 'CLASS 95'); await status(p, 'Playing');
      await p.screenshot({ path: process.env.SHOTS + '/' + n + '.png' });
    }
  }
  await browser.close(); server.close();
  process.exit(results.every(Boolean) ? 0 : 1);
})();
