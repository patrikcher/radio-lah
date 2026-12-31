// Minimal imitation of the parts of the Cast SDK the page uses.
module.exports = `(() => {
  const bus = () => { const l = {}; return { addEventListener: (t, f) => (l[t] = l[t] || []).push(f), emit: (t, e) => (l[t] || []).forEach(f => f(e || {})) }; };
  const ctx = bus(), ctl = bus(); let session = null, rp;
  const T = window.fakeTV = { loads: [], failNext: false,
    state(s) { rp.playerState = s; ctl.emit('ps'); },
    resume(url) { session = { getCastDevice: () => ({ friendlyName: 'Living Room TV' }) }; rp.isConnected = true; rp.mediaInfo = { contentId: url }; rp.playerState = 'PLAYING'; ctx.emit('ss', { sessionState: 'SESSION_RESUMED' }); },
    end() { session = null; rp.isConnected = false; ctx.emit('ss', { sessionState: 'SESSION_ENDED' }); } };
  ctx.setOptions = o => { T.options = o; };
  ctx.getCastState = () => 'NOT_CONNECTED';
  ctx.getCurrentSession = () => session;
  ctx.endCurrentSession = () => T.end();
  ctx.requestSession = async () => {
    session = { getCastDevice: () => ({ friendlyName: 'Living Room TV' }), getMediaSession: () => ({ idleReason: T.idleReason }),
      loadMedia: async r => { T.loads.push(r.media); rp.mediaInfo = r.media; if (T.failNext > 0) { T.failNext--; throw 'load_failed'; } setTimeout(() => T.state('PLAYING'), 50); } };
    rp.isConnected = true; ctx.emit('ss', { sessionState: 'SESSION_STARTED' });
  };
  window.cast = { framework: {
    CastContext: { getInstance: () => ctx }, CastState: { NO_DEVICES_AVAILABLE: 'NO_DEVICES_AVAILABLE' },
    CastContextEventType: { CAST_STATE_CHANGED: 'cs', SESSION_STATE_CHANGED: 'ss' },
    SessionState: { SESSION_STARTED: 'SESSION_STARTED', SESSION_RESUMED: 'SESSION_RESUMED', SESSION_ENDED: 'SESSION_ENDED' },
    RemotePlayerEventType: { PLAYER_STATE_CHANGED: 'ps', VOLUME_LEVEL_CHANGED: 'vl' },
    RemotePlayer: function () { rp = this; this.volumeLevel = 0.5; this.isConnected = false; },
    RemotePlayerController: function () { return Object.assign(ctl, { stop: () => T.state('IDLE'), setVolumeLevel: () => { T.volume = rp.volumeLevel; } }); } } };
  window.chrome = window.chrome || {};
  chrome.cast = { AutoJoinPolicy: { ORIGIN_SCOPED: 'origin_scoped' }, Image: function (u) { this.url = u; },
    media: { DEFAULT_MEDIA_RECEIVER_APP_ID: 'CC1AD845', StreamType: { LIVE: 'LIVE' }, IdleReason: { ERROR: 'ERROR' },
      PlayerState: { PLAYING: 'PLAYING', BUFFERING: 'BUFFERING', IDLE: 'IDLE' },
      MediaInfo: function (id, t) { this.contentId = id; this.contentType = t; },
      GenericMediaMetadata: function () {}, LoadRequest: function (m) { this.media = m; } } };
  window.__onGCastApiAvailable(true);
})();`;
