/* Radio Lah app. Plain ES5 so older TV browsers can run it.
   Plays on this device, or on a TV through Google Cast or AirPlay. */
(function () {
  'use strict';

  var START_TIMEOUT = 10000;       // for each address
  var RETRY_EVERY = 15000;
  var GIVE_UP_AFTER = 5 * 60000;   // so the radio never bursts into life much later
  var RESUME_WITHIN = 30 * 60000;  // after an interruption, restart on return to the app if within this
  var SETTLED = 30000;             // after playing this long, a drop may use the backup again
  // Paste the ID from the Google Cast developer console here to use our own TV screen (tv.html).
  // While empty, the TV shows Google's standard screen.
  var CAST_APP_ID = '';
  var DIAL_STEP = 12;              // pixels per 0.1 MHz
  var $ = function (id) { return document.getElementById(id); };
  var audio = $('audio');
  var current = null;
  var state = 'idle';              // idle | connecting | playing | waiting (to reconnect) | failed | paused (by another app or the phone)
  var attempt = 0;                 // ignores late events from an earlier station
  var failTimer = null;
  var format = 'aac';              // address in use: 'aac' or 'mp3'
  var backupUsed = false;
  var playingSince = 0;
  var wasPlaying = false;          // sound had started, so a failure means it dropped
  var resumeUntil = 0;             // while reconnecting: when to give up
  var retryTimer = null;
  var startedOnTv = false;
  var pausedAt = 0;                // when another app or the phone interrupted us
  var resuming = false;            // restarting by ourselves after that
  var behindLive = false;          // the phone resumed the old sound while we were out of sight
  var bestFormat = {};             // mount -> the format that last worked, until the page closes
  var songs = {};                  // mount -> { title, artist, ends }
  var rows = [];
  var favourites = readFavourites();
  var castContext = null;
  var remote = null;               // what the TV is doing
  var controller = null;

  // In a TV's own browser, enlarge the page so it reads from the sofa. Add ?tv=1 to force it.
  var onTvBrowser = /BRAVIA|Android ?TV|SMART-?TV|GoogleTV|AFT[A-Z]/i.test(navigator.userAgent) || /[?&]tv=1/.test(location.search);
  function fitTv() { document.body.style.zoom = Math.max(1, window.innerWidth / 960); }
  if (onTvBrowser) {
    document.documentElement.className = 'tv';
    fitTv();
    window.addEventListener('resize', fitTv);
  }

  function freq(station) { return station.fm.toFixed(1); }

  function readFavourites() {
    try { return JSON.parse(localStorage.getItem('favourites')) || []; } catch (e) { return []; }
  }
  function isFavourite(s) { return favourites.indexOf(s.mount) >= 0; }
  // Movement is skipped on the TV, which may be slow, and when the device asks for less of it.
  function canMove() {
    return !onTvBrowser && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  var moveTimer = null;
  function toggleFavourite(s) {
    favourites = isFavourite(s) ? favourites.filter(function (m) { return m !== s.mount; }) : favourites.concat(s.mount);
    try { localStorage.setItem('favourites', JSON.stringify(favourites)); } catch (e) { /* private mode */ }
    $('say').textContent = s.name + (isFavourite(s) ? ' added to favourites' : ' removed from favourites');
    render();
    // Let the heart fill and pop where it was tapped, then move the station.
    clearTimeout(moveTimer);
    if (isFavourite(s) && canMove()) {
      rows.concat({ station: current, heart: $('fullHeart') }).forEach(function (r) {
        if (r.station === s) { r.heart.classList.add('pop'); }
      });
      moveTimer = setTimeout(function () { $('fullHeart').classList.remove('pop'); buildList(); render(); }, 320);
    } else { $('fullHeart').classList.remove('pop'); buildList(); render(); }
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text) { n.textContent = text; }
    return n;
  }
  function setIcon(button, name, label) {
    if (button.getAttribute('data-icon') !== name) {
      button.innerHTML = '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>';
      button.setAttribute('data-icon', name);
    }
    button.setAttribute('aria-label', label);
  }
  function text(node, value) { if (node.textContent !== value) { node.textContent = value; } }

  // ---------- list ----------
  function buildList() {
    var focused = document.activeElement && document.activeElement.getAttribute('data-key');
    var groups = [];
    var fav = STATIONS.filter(isFavourite).sort(function (a, b) { return a.fm - b.fm; });
    if (fav.length) { groups.push(['Favourites', fav]); }
    ['English', 'Chinese', 'Malay', 'Tamil'].forEach(function (language) {
      var rest = STATIONS.filter(function (s) { return s.language === language && !isFavourite(s); });
      if (rest.length) { groups.push([language, rest]); }
    });
    $('list').innerHTML = '';
    rows = [];
    groups.forEach(function (g) {
      var section = el('section', 'group');
      section.appendChild(el('h2', '', g[0]));
      var ul = el('ul', 'rows');
      g[1].forEach(function (s) { ul.appendChild(buildRow(s)); });
      section.appendChild(ul);
      $('list').appendChild(section);
    });
    if (focused) {
      var again = document.querySelector('[data-key="' + focused + '"]');
      if (again) { again.focus(); }
    }
  }

  function buildRow(s) {
    var li = el('li', 'rowline');
    var button = el('button', 'station');
    button.type = 'button';
    button.setAttribute('data-key', 'play-' + s.mount);
    var tile = el('span', 'tile', freq(s));
    tile.style.setProperty('--c', stationColour(s));
    tile.setAttribute('aria-hidden', 'true');
    var words = el('span', 'words');
    var sub = el('span', 'sub');
    words.appendChild(el('span', 'name', s.name));
    words.appendChild(sub);
    button.appendChild(tile);
    button.appendChild(words);
    button.addEventListener('click', function () {
      if (current === s && (state === 'playing' || state === 'connecting' || state === 'waiting')) { openFull(); } else { play(s); }
    });
    var heart = el('button', 'icon heart');
    heart.type = 'button';
    heart.setAttribute('data-key', 'heart-' + s.mount);
    setIcon(heart, 'heart', 'Favourite ' + s.name);
    heart.setAttribute('aria-pressed', String(isFavourite(s)));
    heart.addEventListener('click', function () { toggleFavourite(s); });
    li.appendChild(button);
    li.appendChild(heart);
    rows.push({ station: s, li: li, sub: sub, button: button, heart: heart });
    return li;
  }

  // ---------- drawing ----------
  function songFor(s) {
    var song = songs[s.mount];
    return song && song.ends > Date.now() ? song : null;
  }
  // Writes "flag · song – artist" with a music note, or "flag · description" without one.
  function writeLine(node, flag, s) {
    var song = s && songFor(s);
    var line = song ? song.title + (song.artist ? ' – ' + song.artist : '') : (s ? s.about : '');
    var want = [flag, song ? 'song' : '', line].join('|');
    if (node.shown === want) { return; }
    node.shown = want;
    node.textContent = '';
    if (flag === WORDS.playing) {
      var bars = el('span', 'bars');
      bars.setAttribute('aria-hidden', 'true');
      bars.innerHTML = '<i></i><i></i><i></i>';
      node.appendChild(bars);
    }
    if (flag) { node.appendChild(el('span', 'flag', flag)); }
    if (flag && line) { node.appendChild(document.createTextNode(' · ')); }
    if (song) {
      var note = el('span', 'note-in');
      note.innerHTML = '<svg class="note" role="img" aria-label="Song:"><use href="#i-note"/></svg>';
      node.appendChild(note);
    }
    node.appendChild(document.createTextNode(line));
  }
  var WORDS = { idle: 'Stopped', connecting: 'Connecting…', playing: 'Playing', waiting: 'Reconnecting…', paused: 'Paused', failed: 'Can\'t play' };

  function render() {
    // Show one steady message while reconnecting, not every attempt.
    var view = resumeUntil && state === 'connecting' ? 'waiting' : state;
    rows.forEach(function (r) {
      var on = r.station === current && view !== 'idle';
      r.li.className = 'rowline' + (on ? ' current ' + view : '');
      writeLine(r.sub, on ? WORDS[view] : '', r.station);
      r.heart.setAttribute('aria-pressed', String(isFavourite(r.station)));
      if (on) { r.button.setAttribute('aria-current', 'true'); } else { r.button.removeAttribute('aria-current'); }
    });
    text($('offline'), navigator.onLine === false ? 'You\'re offline' : '');
    if (!current) { return; }

    var c = stationColour(current);
    var song = songFor(current);
    var busy = view === 'playing' || view === 'connecting' || view === 'waiting';
    var icon = busy ? 'stop' : (view === 'failed' ? 'retry' : 'play');
    var label = (busy ? 'Stop ' : (view === 'failed' ? 'Try again: ' : 'Play ')) + current.name;
    $('mini').hidden = false;
    $('mini').className = 'mini ' + view;
    $('mini').style.setProperty('--c', c);
    text($('miniTile'), freq(current));
    text($('miniName'), current.name);
    if (view === 'playing') { writeLine($('miniSub'), onTv() ? 'On ' + deviceName() : '', current); } else { writeLine($('miniSub'), WORDS[view], null); }
    setIcon($('miniToggle'), icon, label);

    $('full').className = 'full ' + view;
    $('full').style.setProperty('--c', c);
    text($('freq'), freq(current));
    $('ticks').style.transform = dialOffset(current, DIAL_STEP, 'px');
    text($('fullName'), current.name);
    $('fullLines').className = song ? 'lines is-song' : 'lines';
    text($('fullSong'), song ? song.title : current.about);
    text($('fullArtist'), song ? song.artist : '');
    text($('fullState'), view === 'playing' ? 'Live on ' + deviceName()
      : view === 'connecting' ? 'Connecting…'
      : view === 'waiting' ? 'Connection lost. ' + current.name + ' will restart when it\'s back.'
      : view === 'idle' ? 'Stopped'
      : view === 'paused' ? 'Paused by another app or your phone. Tap play to go back to live.'
      : navigator.onLine === false ? 'You\'re offline. Reconnect, then try again.'
      : 'Can\'t play ' + current.name + ' right now. Check your connection, or try another station.');
    setIcon($('fullToggle'), icon, label);
    $('fullHeart').setAttribute('aria-label', 'Favourite ' + current.name);
    $('fullHeart').setAttribute('aria-pressed', String(isFavourite(current)));
    document.title = view === 'playing' ? current.name + ' · Radio Lah' : 'Radio Lah';
    renderTvButtons();
    updateLockScreen(song);
  }

  // ---------- playback ----------
  function setState(next) {
    if (state !== next && !(resumeUntil && next === 'connecting')) {
      text($('say'), next === 'failed'
        ? 'Can\'t play ' + current.name + ' right now. Check your connection, or try another station.'
        : WORDS[next] + ' ' + current.name);
    }
    state = next;
    render();
  }
  function silence() { audio.pause(); audio.removeAttribute('src'); audio.load(); }
  function cancelRetry() { clearTimeout(retryTimer); wasPlaying = false; resumeUntil = 0; }
  function fail() {
    attempt++;
    clearTimeout(failTimer);
    clearTimeout(retryTimer);
    silence();
    if (wasPlaying && !resumeUntil) { resumeUntil = Date.now() + GIVE_UP_AFTER; }
    if (wasPlaying && Date.now() < resumeUntil) {
      setState('waiting');
      retryTimer = setTimeout(retry, RETRY_EVERY);
    } else {
      cancelRetry();
      setState('failed');
    }
  }
  function retry() {
    if (state !== 'waiting') { return; }
    // Also stops us moving to this device when it was the TV that was playing.
    if (Date.now() >= resumeUntil || navigator.onLine === false || startedOnTv !== isCasting()) { fail(); return; }
    backupUsed = false;
    start();
  }

  // Each station has two addresses. Try the other one before giving up.
  function streamFailed() {
    if (state === 'playing' && Date.now() - playingSince > SETTLED) { backupUsed = false; }
    if (backupUsed || navigator.onLine === false || startedOnTv !== isCasting()) { fail(); return; }
    backupUsed = true;
    format = format === 'aac' ? 'mp3' : 'aac';
    start();
  }
  function nowPlaying() {
    clearTimeout(failTimer);
    if (state !== 'playing') { playingSince = Date.now(); }
    bestFormat[current.mount] = format;
    clearTimeout(retryTimer);
    wasPlaying = true;
    resumeUntil = 0;
    resuming = false;
    setState('playing');
  }
  function armTimeout() {
    var mine = attempt;
    clearTimeout(failTimer);
    failTimer = setTimeout(function () { if (mine === attempt && state === 'connecting') { streamFailed(); } }, START_TIMEOUT);
  }
  function play(s) {
    current = s;
    format = bestFormat[s.mount] || 'aac';
    backupUsed = false;
    cancelRetry();
    resuming = false;
    startedOnTv = isCasting();
    state = 'idle';
    start();
    loadSong(s);
  }
  function start() {
    var mine = ++attempt;
    behindLive = false;
    setState('connecting');
    armTimeout();
    if (isCasting()) { playOnTv(current, mine); return; }
    nudging = false;
    audio.src = streamUrl(current, format);
    var promise = audio.play();
    checkAirPlay();
    if (promise && promise.catch) {
      promise.catch(function (e) {
        if (mine !== attempt) { return; }
        // The browser wants a tap first, so another address would not help.
        if (e.name === 'NotAllowedError' && resuming) { attempt++; clearTimeout(failTimer); resuming = false; setState('paused'); }
        else if (e.name === 'NotAllowedError') { cancelRetry(); fail(); } else { streamFailed(); }
      });
    }
  }
  function stop() {
    attempt++;
    cancelRetry();
    clearTimeout(failTimer);
    if (isCasting()) { controller.stop(); }
    silence();
    setState('idle');
  }
  function toggle() { if (state === 'playing' || state === 'connecting' || state === 'waiting') { stop(); } else { play(current); } }

  // Some AirPlay receivers miss "play" while still loading the station, and then wait for their own
  // remote. Check twice after each start, and say "play" again if the sound is not moving.
  var nudgeTimers = [];
  var nudging = false;
  function checkAirPlay() {
    nudgeTimers.forEach(clearTimeout);
    nudgeTimers = [];
    if (!isAirPlaying()) { return; }
    var since = Date.now();
    [3000, 10000].forEach(function (wait) {            // a real TV took about 3 seconds to start after the first
      nudgeTimers.push(setTimeout(function () {
        var before = audio.currentTime;
        nudgeTimers.push(setTimeout(function () {
          var pausedBySwitch = state === 'paused' && pausedAt > since - 5000;
          var stuck = audio.paused || audio.currentTime === before;
          note('AirPlay check: ' + (stuck ? 'not moving' : 'moving'));
          if (!isAirPlaying() || !stuck || !(pausedBySwitch || state === 'playing' || state === 'connecting')) { return; }
          note('Sending play again');
          if (!audio.paused) { nudging = true; audio.pause(); }
          var again = audio.play();
          if (again && again.catch) { again.catch(function (e) { note('Play refused: ' + e.name); }); }
        }, 1200));
      }, wait));
    });
  }

  // Add ?log=1 to the address to see what the player is doing, for finding faults on a real device.
  var logging = /[?&]log=1/.test(location.search);
  function note(what) {
    if (!logging) { return; }
    var line = el('p', 'reason', new Date().toTimeString().slice(0, 8) + ' ' + what + ' [' + state + ', ' + audio.currentTime.toFixed(1) + 's' +
      (audio.paused ? ', paused' : '') + (isAirPlaying() ? ', AirPlay' : '') + ']');
    $('home').insertBefore(line, $('list'));
  }
  ['play', 'playing', 'pause', 'waiting', 'stalled', 'error', 'ended'].forEach(function (name) {
    audio.addEventListener(name, function () { note(name); });
  });
  if (logging) {
    document.addEventListener('visibilitychange', function () { note(document.hidden ? 'SCREEN LOCKED OR APP HIDDEN' : 'APP VISIBLE AGAIN'); });
    document.addEventListener('freeze', function () { note('Phone froze the app'); });
    document.addEventListener('resume', function () { note('Phone unfroze the app'); });
    window.addEventListener('offline', function () { note('Connection lost'); });
    window.addEventListener('online', function () { note('Connection back'); });
    var tick = Date.now();
    var heard = 0;
    setInterval(function () {
      var gap = Math.round((Date.now() - tick) / 1000);
      if (gap > 8) { note('App was asleep for ' + gap + ' seconds'); }
      else if (document.hidden && state === 'playing' && audio.currentTime === heard) { note('Sound not moving'); }
      tick = Date.now();
      heard = audio.currentTime;
    }, 3000);
    setTimeout(function () { note('Browser: ' + navigator.userAgent + (document.wasDiscarded ? ' (page was closed by the phone)' : '')); }, 0);
  }

  audio.addEventListener('playing', function () {
    if (isCasting()) { return; }
    if (state === 'connecting') { nowPlaying(); }
    else if (state === 'paused') {                     // the phone resumed us
      var late = Date.now() - pausedAt > 10000;
      if (late && !document.hidden) { resume(); } else { nowPlaying(); behindLive = late; }
    }
  });
  audio.addEventListener('waiting', function () {
    if (state === 'playing' && !isCasting()) { setState('connecting'); armTimeout(); }
  });
  audio.addEventListener('error', function () {
    if (audio.getAttribute('src') && (state === 'connecting' || state === 'playing')) { streamFailed(); }
  });
  audio.addEventListener('ended', function () { if (state === 'playing' && !isCasting()) { streamFailed(); } });
  audio.addEventListener('pause', function () {
    if (nudging) { nudging = false; return; }
    if (audio.getAttribute('src') && !audio.ended && state === 'playing') {
      if (navigator.onLine === false) { streamFailed(); return; }
      if (!controlsHandled) { stop(); return; }
      // Our own buttons and the lock screen call stop(), so this is an interruption: another app, a
      // call, or headphones unplugged. Keep the stream attached so the phone can resume it by itself.
      pausedAt = Date.now();
      setState('paused');
    }
  });
  function resume() { resuming = true; backupUsed = false; start(); }
  // Back in the app: return to live. Never done from behind, which would cut off the other app.
  function backInApp() {
    if (document.hidden || isCasting()) { return; }
    if ((state === 'paused' && Date.now() - pausedAt < RESUME_WITHIN) || (state === 'playing' && behindLive)) { resume(); }
  }

  var lockShown = '';
  function updateLockScreen(song) {
    if (!('mediaSession' in navigator) || !window.MediaMetadata) { return; }
    if (isCasting()) { return; }
    var key = current.name + (song ? song.title : '');
    if (key === lockShown) { return; }
    lockShown = key;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: song ? song.title : current.name,
      artist: song ? song.artist : current.about,
      album: current.name,
      artwork: [{ src: artUrl(current), sizes: '800x800', type: 'image/png' }]
    });
  }
  var controlsHandled = false;
  if ('mediaSession' in navigator) {
    [['play', function () { if (current) { play(current); } }], ['pause', stop], ['stop', stop]].forEach(function (a) {
      try { navigator.mediaSession.setActionHandler(a[0], a[1]); if (a[0] === 'pause') { controlsHandled = true; } } catch (e) { /* not supported */ }
    });
  }

  // ---------- current songs ----------
  function loadSong(s) { fetchSong(s, function (song) { songs[s.mount] = song; render(); }); }
  function refreshSongs(all) {
    if (document.hidden && state !== 'playing') { return; }
    STATIONS.forEach(function (s) {
      if (!songFor(s) && (all || s === current)) { loadSong(s); }
    });
    render();
  }

  // ---------- full player ----------
  var fullOpen = false;
  var closeTimer = null;
  function openFull() {
    clearTimeout(closeTimer);
    fullOpen = true;
    $('full').removeAttribute('data-closing');
    $('full').hidden = false;
    $('home').setAttribute('aria-hidden', 'true');
    document.body.style.overflow = 'hidden';
    $('fullToggle').focus();
  }
  function closeFull() {
    fullOpen = false;
    if (canMove()) {
      $('full').setAttribute('data-closing', '');      // slides down, then hides
      closeTimer = setTimeout(function () { $('full').hidden = true; }, 220);
    } else { $('full').hidden = true; }
    $('home').removeAttribute('aria-hidden');
    document.body.style.overflow = '';
    $('open').focus();
  }
  $('open').addEventListener('click', openFull);
  $('close').addEventListener('click', closeFull);
  $('miniToggle').addEventListener('click', toggle);
  $('fullToggle').addEventListener('click', toggle);
  $('fullHeart').addEventListener('click', function () { toggleFavourite(current); });
  $('volume').addEventListener('input', function () {
    var level = Number($('volume').value);
    if (isCasting()) { remote.volumeLevel = level; controller.setVolumeLevel(); } else { audio.volume = level; }
  });
  audio.volume = 0.5;                                  // iPhones ignore this, so hide the slider there
  var canSetVolume = audio.volume === 0.5;
  audio.volume = 1;
  $('volumeWrap').hidden = !canSetVolume;

  // ---------- playing on the TV ----------
  function isCasting() { return !!(remote && remote.isConnected); }
  function isAirPlaying() { return !!audio.webkitCurrentPlaybackTargetIsWireless; }
  function onTv() { return isCasting() || isAirPlaying(); }
  function deviceName() {
    var session = isCasting() && castContext.getCurrentSession();
    return session ? session.getCastDevice().friendlyName : (isAirPlaying() ? 'your TV' : (onTvBrowser ? 'this TV' : 'this device'));
  }
  function artUrl(s) { return new URL('art/' + s.mount + '.png', location.href).href; }

  var airPlayFound = false;
  function renderTvButtons() {
    var available = !!castContext || airPlayFound;
    [$('miniCast'), $('fullCast')].forEach(function (b) {
      b.hidden = !available;
      b.setAttribute('aria-pressed', String(onTv()));
      b.setAttribute('aria-label', isCasting() ? 'Stop playing on ' + deviceName() : 'Play on TV');
    });
    $('tvHelp').hidden = available;
    text($('tvHelp'), window.WebKitPlaybackTargetAvailabilityEvent
      ? 'To play on your TV, open an AirPlay receiver app on it.'
      : 'To play on your TV, open Radio Lah in Chrome on Android or a computer.');
  }
  function toggleTv() {
    if (isCasting()) {
      castContext.endCurrentSession(true);
    } else if (castContext) {
      castContext.requestSession().catch(function () { render(); });   // closing the picker is fine
    } else {
      audio.webkitShowPlaybackTargetPicker();
    }
  }
  $('miniCast').addEventListener('click', toggleTv);
  $('fullCast').addEventListener('click', toggleTv);

  function playOnTv(s, mine) {
    var media = chrome.cast.media;
    var info = new media.MediaInfo(streamUrl(s, format), format === 'mp3' ? 'audio/mpeg' : 'audio/aac');
    info.streamType = media.StreamType.LIVE;
    info.metadata = new media.GenericMediaMetadata();
    info.metadata.title = s.name;
    info.metadata.subtitle = s.about;
    info.metadata.images = [new chrome.cast.Image(artUrl(s))];
    castContext.getCurrentSession().loadMedia(new media.LoadRequest(info))
      .catch(function () { if (mine === attempt) { streamFailed(); } });
  }

  // Bring the app in line with whatever the TV is doing.
  function followTv() {
    if (!isCasting()) { return; }
    var S = chrome.cast.media.PlayerState;
    var s = remote.playerState;
    var station = remote.mediaInfo && stationForUrl(remote.mediaInfo.contentId);
    if (s === S.PLAYING) {
      // Ignore the previous station's last moments while a new one is loading.
      if (state === 'connecting' && station && station !== current) { return; }
      if (station && !current) { current = station; loadSong(station); }
      startedOnTv = true;
      if (!current) { return; }
      if (station) { format = remote.mediaInfo.contentId === streamUrl(station, 'mp3') ? 'mp3' : 'aac'; }
      nowPlaying();
    } else if (s === S.BUFFERING && state === 'playing') {
      setState('connecting');
      armTimeout();
    } else if ((!s || s === S.IDLE) && state === 'playing') {
      var session = castContext.getCurrentSession();
      var media = session && session.getMediaSession && session.getMediaSession();
      if (media && media.idleReason === chrome.cast.media.IdleReason.ERROR) { streamFailed(); return; }
      cancelRetry();
      attempt++;                                       // stopped with the TV remote or another phone
      setState('idle');
    }
  }

  function setUpCast() {
    var fw = cast.framework;
    var context = fw.CastContext.getInstance();
    context.setOptions({
      receiverApplicationId: CAST_APP_ID || chrome.cast.media.DEFAULT_MEDIA_RECEIVER_APP_ID,
      autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED
    });
    remote = new fw.RemotePlayer();
    controller = new fw.RemotePlayerController(remote);
    context.addEventListener(fw.CastContextEventType.SESSION_STATE_CHANGED, function (e) {
      if (e.sessionState === fw.SessionState.SESSION_STARTED) {
        silence();
        if (current && (state === 'playing' || state === 'connecting' || state === 'waiting')) { play(current); }
      } else if (e.sessionState === fw.SessionState.SESSION_RESUMED) {
        followTv();
      } else if (e.sessionState === fw.SessionState.SESSION_ENDED) {
        // Never start playing on this device just because the TV disconnected.
        attempt++;
        clearTimeout(failTimer);
        cancelRetry();
        if (current && state !== 'failed') { setState('idle'); }
        $('volume').value = audio.volume;
      }
      $('volumeWrap').hidden = !canSetVolume && !isCasting();
      render();
    });
    controller.addEventListener(fw.RemotePlayerEventType.PLAYER_STATE_CHANGED, followTv);
    controller.addEventListener(fw.RemotePlayerEventType.VOLUME_LEVEL_CHANGED, function () {
      if (isCasting()) { $('volume').value = remote.volumeLevel; }
    });
    castContext = context;
    render();
  }
  window.__onGCastApiAvailable = function (available) { if (available) { setUpCast(); } };
  // Google Cast cannot work in iPhone, iPad or Safari browsers, so do not contact Google from them.
  (function () {
    if (/iPhone|iPad|iPod/.test(navigator.userAgent) || window.WebKitPlaybackTargetAvailabilityEvent) { return; }
    var script = document.createElement('script');
    script.src = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1';
    document.head.appendChild(script);
  })();

  if (window.WebKitPlaybackTargetAvailabilityEvent) {
    audio.addEventListener('webkitplaybacktargetavailabilitychanged', function (e) {
      airPlayFound = e.availability === 'available';
      render();
    });
    audio.addEventListener('webkitcurrentplaybacktargetiswirelesschanged', function () { note('AirPlay switched'); render(); checkAirPlay(); });
  }

  // ---------- keyboard and TV remote ----------
  function focusable() {
    var scope = fullOpen ? $('full') : $('home').parentNode;
    return [].slice.call(scope.querySelectorAll('button, input')).filter(function (n) { return n.offsetWidth > 0; });
  }
  document.addEventListener('keydown', function (e) {
    var open = fullOpen;
    if (open && e.keyCode === 27) { closeFull(); return; }
    var items = focusable();
    var here = document.activeElement;
    if (open && e.keyCode === 9) {
      var edge = e.shiftKey ? items[0] : items[items.length - 1];
      if (here === edge) { (e.shiftKey ? items[items.length - 1] : items[0]).focus(); e.preventDefault(); }
      return;
    }
    var dir = { 37: [-1, 0], 38: [0, -1], 39: [1, 0], 40: [0, 1] }[e.keyCode];
    if (!dir || (here.type === 'range' && dir[0])) { return; }
    e.preventDefault();
    if (items.indexOf(here) < 0) { items[0].focus(); return; }
    var a = here.getBoundingClientRect();
    var best = null;
    var bestScore = Infinity;
    items.forEach(function (n) {
      if (n === here) { return; }
      // The mini player floats over the list, so it is only reached from the last row.
      var r = n.getBoundingClientRect();
      var floating = !open && $('mini').contains(n);
      var fromMini = !open && $('mini').contains(here);
      if (floating !== fromMini && (dir[0] || (floating ? dir[1] < 0 : dir[1] > 0))) { return; }
      var dx = (r.left + r.width / 2) - (a.left + a.width / 2);
      var dy = (r.top + r.height / 2) - (a.top + a.height / 2);
      var along = floating !== fromMini ? 5000 : (dir[0] ? dx * dir[0] : dy * dir[1]);
      if (fromMini && !floating) { along = 5000 - r.top; }
      var across = Math.abs(dir[0] ? dy : dx);
      if (along < 5 || (dir[0] && across > a.height / 2)) { return; }
      var score = along * (dir[0] ? 1 : 100) + across;
      if (score < bestScore) { bestScore = score; best = n; }
    });
    if (best) { best.focus(); if (best.scrollIntoView && !$('mini').contains(best)) { best.scrollIntoView({ block: 'center' }); } }
  });

  // ---------- start ----------
  document.addEventListener('touchstart', function () {}, false);   // iPhone shows pressed states only with this
  drawDial($('ticks'), DIAL_STEP, 'px');
  window.addEventListener('online', function () { retry(); render(); });
  window.addEventListener('offline', render);
  // Phones can keep showing a saved copy of the page. On opening or returning to the app, ask the
  // site which files are current and reopen if they changed, but never while the radio is in use.
  function versionsIn(html) { return (html.match(/(app\.css|stations\.js|app\.js)\?v=\w+/g) || []).join(); }
  var running = versionsIn(document.documentElement.outerHTML);
  function checkForUpdate() {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', location.pathname + '?fresh=' + Date.now());
    xhr.onload = function () {
      var latest = xhr.status === 200 ? versionsIn(xhr.responseText) : '';
      if (!latest || latest === running || onTv() || (state !== 'idle' && state !== 'failed')) { return; }
      var tag = 'u=' + latest.replace(/[^,]*=/g, '').replace(/,/g, '-');
      if (location.search.indexOf(tag) >= 0) { return; }   // already tried: do not loop
      location.replace(location.pathname + '?' + (logging ? 'log=1&' : '') + (/[?&]tv=1/.test(location.search) ? 'tv=1&' : '') + tag);
    };
    xhr.send();
  }
  checkForUpdate();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { backInApp(); refreshSongs(true); checkForUpdate(); } });
  buildList();
  render();
  refreshSongs(true);
  setInterval(function () { refreshSongs(false); }, 15000);
  setInterval(function () { refreshSongs(true); }, 60000);
})();
