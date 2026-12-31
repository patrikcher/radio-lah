/* Runs on the TV as our Google Cast receiver. Looks up songs itself, so they stay current
   even when the phone is locked. */
(function () {
  'use strict';

  var DIAL_STEP = 0.9;             // vw per 0.1 MHz
  var $ = function (id) { return document.getElementById(id); };
  var station = null;
  var song = null;
  var status = '';

  function render() {
    var now = new Date();
    $('clock').textContent = now.getHours() + ':' + ('0' + now.getMinutes()).slice(-2);
    $('live').textContent = status;
    $('dial').style.visibility = station ? 'visible' : 'hidden';
    if (!station) { return; }
    if (song && song.ends < Date.now()) { song = null; }
    $('screen').style.setProperty('--c', stationColour(station));
    $('freq').textContent = station.fm.toFixed(1);
    $('ticks').style.transform = dialOffset(station, DIAL_STEP, 'vw');
    $('name').textContent = station.name;
    $('song').textContent = song ? song.title : station.about;
    $('artist').textContent = song ? song.artist : '';
  }
  function setStatus(text) { status = text; render(); }
  function show(next) {
    if (next !== station) { station = next; song = null; }
    render();
    updateSong();
  }
  function updateSong() {
    var asked = station;
    if (!asked || song) { return; }
    fetchSong(asked, function (found) {
      if (asked === station && found.ends > Date.now()) { song = found; render(); }
    });
  }

  drawDial($('ticks'), DIAL_STEP, 'vw');
  render();
  setInterval(function () { render(); updateSong(); }, 15000);

  var demo = /[?&]demo=(\w+)/.exec(location.search);
  if (demo) {
    status = 'Live';
    show(STATIONS.filter(function (s) { return s.mount === demo[1]; })[0]);
    return;
  }

  var script = document.createElement('script');
  script.src = 'https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js';
  script.onload = function () {
    var fw = cast.framework;
    var context = fw.CastReceiverContext.getInstance();
    var player = context.getPlayerManager();
    player.setMessageInterceptor(fw.messages.MessageType.LOAD, function (request) {
      status = 'Connecting…';
      show(stationForUrl(request.media.contentId));
      return request;
    });
    player.addEventListener(fw.events.EventType.PLAYING, function () { setStatus('Live'); });
    player.addEventListener(fw.events.EventType.BUFFERING, function (e) { if (e.isBuffering) { setStatus('Connecting…'); } });
    player.addEventListener(fw.events.EventType.ERROR, function () { setStatus('Can\'t play this station right now'); });
    player.addEventListener(fw.events.EventType.MEDIA_FINISHED, function () { setStatus('Stopped'); });
    context.start();
  };
  document.head.appendChild(script);
})();
