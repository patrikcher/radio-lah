/* Device test page. Plain ES5 on purpose: the 2018 TV's browser may be old.
   Nothing is sent anywhere; results stay on this device until copied. */
(function () {
  'use strict';

  var START_TIMEOUT = 10000;
  var $ = function (id) { return document.getElementById(id); };
  var audio = $('audio');
  var station = null;
  var format = 'aac';
  var state = 'idle';        // idle | connecting | playing | failed
  var attempt = 0;           // increases on each play/stop, so late events are ignored
  var failTimer = null;
  var playedSeconds = 0;
  var lastTick = 0;
  var castContext = null;
  var remote = null;
  var controller = null;
  var songSource = null;
  var logLines = [];
  var stationButtons = [];

  // ---------- log ----------
  function log(text) {
    logLines.push(new Date().toTimeString().slice(0, 8) + '  ' + text);
    if (logLines.length > 400) { logLines.shift(); }
    $('log').textContent = logLines.join('\n');
    $('log').scrollTop = $('log').scrollHeight;
  }

  function clock(seconds) {
    var s = Math.floor(seconds % 60);
    return Math.floor(seconds / 60) + ':' + (s < 10 ? '0' : '') + s;
  }

  // ---------- state ----------
  function isCasting() { return !!(remote && remote.isConnected); }

  function deviceName() {
    var session = isCasting() && castContext.getCurrentSession();
    return session ? session.getCastDevice().friendlyName : 'TV';
  }

  function render() {
    var text = 'Choose a station to start.';
    if (station) {
      text = {
        idle: 'Stopped: ' + station.name,
        connecting: 'Connecting to ' + station.name + '…',
        playing: 'Playing ' + station.name,
        failed: navigator.onLine === false
          ? 'You\'re offline. Reconnect, then try again.'
          : 'Can\'t play ' + station.name + ' right now. Check your connection, or try another station.'
      }[state];
    }
    if ($('status').textContent !== text) { $('status').textContent = text; }
    $('toggle').disabled = !station;
    $('toggle').textContent = state === 'failed' ? 'Try again'
      : (state === 'idle' ? 'Play' : 'Stop');
    $('output').textContent = isCasting() ? deviceName() + ' (Google Cast)'
      : (audio.webkitCurrentPlaybackTargetIsWireless ? 'AirPlay device' : 'This device');
    $('cast').textContent = isCasting() ? 'Stop casting' : 'Cast to TV';
    stationButtons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(STATIONS[b.stationIndex] === station));
    });
  }

  function setState(next, reason) {
    if (next !== state) {
      if (state === 'playing') { log('Played for ' + clock(playedSeconds)); }
      log(next.toUpperCase() + (station ? ': ' + station.name : '') + (reason ? ' (' + reason + ')' : ''));
      if (next === 'playing') { lastTick = Date.now(); }
    }
    state = next;
    render();
  }

  function armTimeout(reason) {
    var mine = attempt;
    clearTimeout(failTimer);
    failTimer = setTimeout(function () {
      if (mine === attempt && state === 'connecting') { fail(reason); }
    }, START_TIMEOUT);
  }

  function fail(reason) {
    attempt++;
    clearTimeout(failTimer);
    silenceLocal();
    closeSong();
    setState('failed', reason);
  }

  // ---------- playback ----------
  function silenceLocal() {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  }

  function play() {
    if (!station) { return; }
    attempt++;
    playedSeconds = 0;
    $('timer').textContent = '0:00';
    setState('connecting', format.toUpperCase() + ', ' + (isCasting() ? 'Cast' : 'local'));
    armTimeout('no sound after 10 seconds');
    if (isCasting()) { playOnCast(); } else { playLocally(); }
    loadSong();
  }

  function playLocally() {
    var mine = attempt;
    audio.src = streamUrl(station, format);
    var promise = audio.play();
    if (promise && promise.catch) {
      promise.catch(function (e) {
        if (mine === attempt) { fail(e.name + ': ' + e.message); }
      });
    }
    if ('mediaSession' in navigator && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: station.name, artist: 'Radio Lah test',
        artwork: [{ src: new URL('art/' + station.mount + '.png', location.href).href, sizes: '800x800', type: 'image/png' }]
      });
    }
  }

  function playOnCast() {
    var mine = attempt;
    var media = chrome.cast.media;
    var info = new media.MediaInfo(streamUrl(station, format), format === 'mp3' ? 'audio/mpeg' : 'audio/aac');
    info.streamType = media.StreamType.LIVE;
    info.metadata = new media.GenericMediaMetadata();
    info.metadata.title = station.name;
    info.metadata.subtitle = 'Radio Lah test';
    info.metadata.images = [new chrome.cast.Image(new URL('art/' + station.mount + '.png', location.href).href)];
    castContext.getCurrentSession().loadMedia(new media.LoadRequest(info)).then(
      function () { if (mine === attempt) { log('TV accepted the station'); } },
      function (code) { if (mine === attempt) { fail('Cast error: ' + code); } }
    );
  }

  function stop() {
    attempt++;
    clearTimeout(failTimer);
    if (isCasting()) { controller.stop(); }
    silenceLocal();
    closeSong();
    setState('idle', 'stopped');
  }

  audio.addEventListener('playing', function () {
    if (isCasting() || state !== 'connecting') { return; }
    clearTimeout(failTimer);
    setState('playing');
  });
  audio.addEventListener('waiting', function () {
    if (isCasting() || state !== 'playing') { return; }
    setState('connecting', 'buffering');
    armTimeout('sound did not return within 10 seconds');
  });
  audio.addEventListener('error', function () {
    if (isCasting() || !audio.getAttribute('src') || (state !== 'connecting' && state !== 'playing')) { return; }
    fail('audio error ' + (audio.error ? audio.error.code + ' ' + (audio.error.message || '') : ''));
  });
  audio.addEventListener('ended', function () {
    if (!isCasting() && state === 'playing') { fail('stream ended'); }
  });
  // The phone, a call or the TV can pause playback without our Stop button.
  audio.addEventListener('pause', function () {
    if (isCasting() || !audio.getAttribute('src') || audio.ended || state !== 'playing') { return; }
    attempt++;
    silenceLocal();
    closeSong();
    setState('idle', 'paused by the device');
  });

  setInterval(function () {
    var now = Date.now();
    if (state === 'playing') {
      playedSeconds += (now - lastTick) / 1000;
      $('timer').textContent = clock(playedSeconds);
    }
    lastTick = now;
  }, 1000);

  // ---------- Google Cast ----------
  function setUpCast() {
    var fw = cast.framework;
    castContext = fw.CastContext.getInstance();
    castContext.setOptions({
      receiverApplicationId: chrome.cast.media.DEFAULT_MEDIA_RECEIVER_APP_ID,
      autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED
    });
    remote = new fw.RemotePlayer();
    controller = new fw.RemotePlayerController(remote);

    function castAvailability() {
      var none = castContext.getCastState() === fw.CastState.NO_DEVICES_AVAILABLE;
      $('cast').disabled = none;
      $('castNote').textContent = none
        ? 'Google Cast: supported, but no TV found. Check both devices use the same Wi-Fi.'
        : 'Google Cast: ready.';
      log($('castNote').textContent);
    }
    castContext.addEventListener(fw.CastContextEventType.CAST_STATE_CHANGED, castAvailability);
    castAvailability();

    castContext.addEventListener(fw.CastContextEventType.SESSION_STATE_CHANGED, function (e) {
      log('Cast session: ' + e.sessionState + (e.errorCode ? ' (' + e.errorCode + ')' : ''));
      if (e.sessionState === fw.SessionState.SESSION_STARTED) {
        silenceLocal();
        if (station && (state === 'playing' || state === 'connecting')) { play(); }
      }
      if (e.sessionState === fw.SessionState.SESSION_ENDED) {
        // Never start playing on this device just because the TV disconnected.
        attempt++;
        clearTimeout(failTimer);
        closeSong();
        if (state !== 'failed') { setState('idle', 'cast ended'); }
      }
      render();
    });

    controller.addEventListener(fw.RemotePlayerEventType.PLAYER_STATE_CHANGED, function () {
      if (!isCasting()) { return; }
      var s = remote.playerState;
      log('TV player: ' + (s || 'none'));
      if (s === chrome.cast.media.PlayerState.PLAYING) {
        if (!station && remote.mediaInfo) { adoptStation(remote.mediaInfo.contentId); }
        clearTimeout(failTimer);
        if (station) { setState('playing', 'on TV'); }
      } else if (s === chrome.cast.media.PlayerState.BUFFERING && state === 'playing') {
        setState('connecting', 'TV buffering');
        armTimeout('TV sound did not return within 10 seconds');
      } else if ((!s || s === chrome.cast.media.PlayerState.IDLE) && state === 'playing') {
        attempt++;
        closeSong();
        setState('idle', 'TV stopped');
      }
    });
    log('Cast code loaded');
  }

  // After reopening the page, pick up whatever the TV is already playing.
  function adoptStation(url) {
    STATIONS.forEach(function (s) {
      if (url === streamUrl(s, 'aac') || url === streamUrl(s, 'mp3')) { station = s; }
    });
  }

  $('cast').addEventListener('click', function () {
    if (isCasting()) { castContext.endCurrentSession(true); return; }
    castContext.requestSession().catch(function (code) { log('Cast not started: ' + code); });
  });

  window.__onGCastApiAvailable = function (available) {
    if (!available) {
      $('castNote').textContent = 'Google Cast: not supported in this browser.';
      log($('castNote').textContent);
      return;
    }
    try { setUpCast(); } catch (e) { log('Cast setup failed: ' + e.message); }
  };
  (function () {
    var script = document.createElement('script');
    script.src = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1';
    script.onerror = function () { window.__onGCastApiAvailable(false); };
    document.head.appendChild(script);
    // Browsers without Cast may never call back.
    setTimeout(function () {
      if (!castContext && /checking/.test($('castNote').textContent)) { window.__onGCastApiAvailable(false); }
    }, 8000);
  })();

  // ---------- AirPlay (Safari only) ----------
  if (window.WebKitPlaybackTargetAvailabilityEvent) {
    $('airplayNote').textContent = 'AirPlay: supported, looking for a TV…';
    audio.addEventListener('webkitplaybacktargetavailabilitychanged', function (e) {
      var found = e.availability === 'available';
      $('airplay').disabled = !found;
      $('airplayNote').textContent = found ? 'AirPlay: ready.' : 'AirPlay: supported, but no TV found.';
      log($('airplayNote').textContent);
    });
    audio.addEventListener('webkitcurrentplaybacktargetiswirelesschanged', function () {
      log('AirPlay ' + (audio.webkitCurrentPlaybackTargetIsWireless ? 'connected' : 'disconnected'));
      render();
    });
    $('airplay').addEventListener('click', function () { audio.webkitShowPlaybackTargetPicker(); });
  } else {
    $('airplayNote').textContent = 'AirPlay: not supported in this browser.';
  }

  // ---------- song details (experiment: we do not yet know what stations send) ----------
  function closeSong() {
    if (songSource) { songSource.close(); songSource = null; }
    $('song').textContent = 'None yet';
  }

  function loadSong() {
    closeSong();
    var mine = attempt;
    var mount = station.mount + 'AAC';
    var xhr = new XMLHttpRequest();
    xhr.open('GET', 'https://np.tritondigital.com/public/nowplaying?mountName=' + mount +
      '&numberToFetch=1&eventType=track');
    xhr.onload = function () {
      if (mine !== attempt) { return; }
      var found = {};
      var props = xhr.responseXML ? xhr.responseXML.getElementsByTagName('property') : [];
      for (var i = 0; i < props.length; i++) { found[props[i].getAttribute('name')] = props[i].textContent; }
      log('Song list ' + xhr.status + ': ' + xhr.responseText.replace(/\s+/g, ' ').slice(0, 300));
      if (found.cue_title) {
        $('song').textContent = found.cue_title + (found.track_artist_name ? ' – ' + found.track_artist_name : '');
      }
    };
    xhr.onerror = function () { if (mine === attempt) { log('Song list: blocked or unavailable'); } };
    xhr.send();
    listenForSongs(mount, mine);
  }

  function listenForSongs(mount, mine) {
    if (!window.EventSource) { log('Live song feed: not supported in this browser'); return; }
    var xhr = new XMLHttpRequest();
    xhr.open('GET', 'https://playerservices.streamtheworld.com/api/livestream?version=1.9&mount=' + mount);
    xhr.onload = function () {
      var ip = xhr.responseXML && xhr.responseXML.getElementsByTagName('ip')[0];
      if (mine !== attempt || !ip) { return; }
      var count = 0;
      songSource = new EventSource('https://' + ip.textContent + '/' + mount + '_SBM');
      songSource.onmessage = function (e) {
        if (mine === attempt && count++ < 5) { log('Live song feed: ' + e.data.slice(0, 300)); }
      };
      songSource.onerror = function () {
        if (mine !== attempt) { return; }
        log('Live song feed: could not connect');
        songSource.close();
      };
    };
    xhr.send();
  }

  // ---------- controls ----------
  $('toggle').addEventListener('click', function () {
    if (state === 'connecting' || state === 'playing') { stop(); } else { play(); }
  });

  function changeVolume(step) {
    var from = isCasting() ? remote.volumeLevel : audio.volume;
    var to = Math.min(1, Math.max(0, Math.round((from + step) * 10) / 10));
    if (isCasting()) { remote.volumeLevel = to; controller.setVolumeLevel(); } else { audio.volume = to; }
    log('Volume set to ' + Math.round(to * 100) + '%' +
      (!isCasting() && audio.volume !== to ? ' (ignored: use the device buttons)' : ''));
  }
  $('quieter').addEventListener('click', function () { changeVolume(-0.1); });
  $('louder').addEventListener('click', function () { changeVolume(0.1); });

  $('format').addEventListener('click', function () {
    format = format === 'aac' ? 'mp3' : 'aac';
    $('format').textContent = 'Format: ' + format.toUpperCase();
    if (state === 'connecting' || state === 'playing') { play(); }
  });

  $('copy').addEventListener('click', function () {
    var text = $('log').textContent;
    var done = function () { $('copyNote').textContent = 'Copied.'; };
    var manual = function () {
      var range = document.createRange();
      range.selectNodeContents($('log'));
      var selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { /* fall through to the message */ }
      $('copyNote').textContent = ok ? 'Copied.' : 'Could not copy. Take a photo of the log instead.';
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, manual);
    } else { manual(); }
  });

  // ---------- station buttons ----------
  (function () {
    var language = '';
    var row = null;
    STATIONS.forEach(function (s, i) {
      if (s.language !== language) {
        language = s.language;
        var heading = document.createElement('h2');
        heading.textContent = language;
        row = document.createElement('div');
        row.className = 'row';
        $('stations').appendChild(heading);
        $('stations').appendChild(row);
      }
      var button = document.createElement('button');
      button.type = 'button';
      button.textContent = s.name;
      button.stationIndex = i;
      button.addEventListener('click', function () { station = s; play(); });
      row.appendChild(button);
      stationButtons.push(button);
    });
  })();

  // ---------- TV remote: arrow keys move between buttons ----------
  document.addEventListener('keydown', function (e) {
    var dir = { 37: [-1, 0], 38: [0, -1], 39: [1, 0], 40: [0, 1] }[e.keyCode];
    if (!dir || document.activeElement === $('log')) { return; }
    var buttons = [].slice.call(document.querySelectorAll('button:not([disabled])'));
    var here = document.activeElement;
    if (buttons.indexOf(here) < 0) { buttons[0].focus(); e.preventDefault(); return; }
    var a = here.getBoundingClientRect();
    var best = null;
    var bestScore = Infinity;
    buttons.forEach(function (b) {
      if (b === here) { return; }
      var r = b.getBoundingClientRect();
      var dx = (r.left + r.width / 2) - (a.left + a.width / 2);
      var dy = (r.top + r.height / 2) - (a.top + a.height / 2);
      var along = dir[0] ? dx * dir[0] : dy * dir[1];
      var across = Math.abs(dir[0] ? dy : dx);
      if (along < 5 || (dir[0] && across > a.height / 2)) { return; }
      // Up and down always go to the nearest row, so wrapped rows are never skipped.
      var score = along * (dir[0] ? 1 : 100) + across;
      if (score < bestScore) { bestScore = score; best = b; }
    });
    if (best) { best.focus(); e.preventDefault(); }
  });

  window.addEventListener('offline', function () { log('Device went offline'); });
  window.addEventListener('online', function () { log('Device back online'); });
  document.addEventListener('visibilitychange', function () {
    log(document.hidden ? 'Page hidden or screen locked' : 'Page visible again');
  });

  log('Browser: ' + navigator.userAgent);
  log('Screen: ' + window.innerWidth + '×' + window.innerHeight);
  log('Can play AAC: ' + (audio.canPlayType('audio/aac') || 'no') +
    ', MP3: ' + (audio.canPlayType('audio/mpeg') || 'no'));
  log($('airplayNote').textContent);
  render();
})();
