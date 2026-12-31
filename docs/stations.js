// Station list shared by every page. Plain ES5 so older TV browsers can run it.
// `mount` is the station's stream name; streamUrl() builds the AAC or MP3 address.
// Keep each language in frequency order, lowest first: every page lists them in this order.
var STATIONS = [
  { name: 'MONEY FM 89.3', mount: 'MONEY_893', fm: 89.3, about: 'Business and finance', language: 'English' },
  { name: 'GOLD 905', mount: 'GOLD905', fm: 90.5, about: 'Classic hits', language: 'English' },
  { name: 'ONE FM 91.3', mount: 'ONE_FM_913', fm: 91.3, about: 'Hits from the 80s to now', language: 'English' },
  { name: 'Kiss92', mount: 'KISS_92', fm: 92.0, about: 'Pop hits from the 2000s to now', language: 'English' },
  { name: 'SYMPHONY 924', mount: 'SYMPHONY924', fm: 92.4, about: 'Classical music', language: 'English' },
  { name: 'CNA938', mount: '938NOW', fm: 93.8, about: 'News and talk', language: 'English' },
  { name: 'CLASS 95', mount: 'CLASS95', fm: 95.0, about: 'Adult contemporary hits', language: 'English' },
  { name: 'Power 98', mount: 'POWER98_LOVESONGS', fm: 98.0, about: 'Love songs, online only', language: 'English' },
  { name: '987', mount: '987FM', fm: 98.7, about: "Today's pop hits", language: 'English' },
  { name: '88.3JIA', mount: '883JIA', fm: 88.3, about: 'Mandarin and English hits, online only', language: 'Chinese' },
  { name: 'YES 933', mount: 'YES933', fm: 93.3, about: 'Mandopop and K-pop hits', language: 'Chinese' },
  { name: 'CAPITAL 958', mount: 'CAPITAL958FM', fm: 95.8, about: 'Mandarin classic hits and talk', language: 'Chinese' },
  { name: '96.3 Hao FM', mount: 'HAO_963', fm: 96.3, about: 'Mandarin classic hits and infotainment', language: 'Chinese' },
  { name: 'LOVE 972', mount: 'LOVE972FM', fm: 97.2, about: 'Mandarin pop', language: 'Chinese' },
  { name: 'UFM100.3', mount: 'UFM_1003', fm: 100.3, about: 'Mandarin pop', language: 'Chinese' },
  { name: 'RIA 897', mount: 'RIA897FM', fm: 89.7, about: 'Malay pop hits', language: 'Malay' },
  { name: 'WARNA 942', mount: 'WARNA942FM', fm: 94.2, about: 'Malay music, news and religious shows', language: 'Malay' },
  { name: 'OLI 968', mount: 'OLI968FM', fm: 96.8, about: 'Tamil music and infotainment', language: 'Tamil' }
];

function streamUrl(station, format) {
  return 'https://playerservices.streamtheworld.com/api/livestream-redirect/' +
    station.mount + (format === 'mp3' ? '.mp3' : 'AAC.aac');
}

// Colour follows the station's place on the FM dial, so neighbours look related.
// Lightness is tuned per hue so white text stays readable.
function stationColour(station) {
  var hue = Math.round(205 + (station.fm - 88) / 12.5 * 190) % 360;
  var light = hue < 75 ? 36 : (hue > 285 ? 42 : (hue > 215 ? 50 : 36));
  return 'hsl(' + hue + ', 68%, ' + light + '%)';
}

// Finds which station an address belongs to, for example one already playing on the TV.
function stationForUrl(url) {
  return STATIONS.filter(function (s) { return url === streamUrl(s, 'aac') || url === streamUrl(s, 'mp3'); })[0] || null;
}

// Calls done({ title, artist, ends }) if the station says what is playing.
// Without an end time we could not tell when a song is stale, so it is left out.
function fetchSong(station, done) {
  var xhr = new XMLHttpRequest();
  xhr.open('GET', 'https://np.tritondigital.com/public/nowplaying?mountName=' + station.mount + 'AAC&numberToFetch=1&eventType=track');
  xhr.onload = function () {
    var p = {};
    var nodes = xhr.responseXML ? xhr.responseXML.getElementsByTagName('property') : [];
    for (var i = 0; i < nodes.length; i++) { p[nodes[i].getAttribute('name')] = nodes[i].textContent.trim(); }
    var ends = Number(p.cue_time_start) + Number(p.cue_time_duration);
    if (p.cue_title && ends) { done({ title: p.cue_title, artist: p.track_artist_name || '', ends: ends }); }
  };
  xhr.send();
}

// Fills an element with FM dial marks, `step` units apart per 0.1 MHz, measured from 87.0.
function drawDial(ticks, step, unit) {
  function mark(tag, t, text) {
    var n = document.createElement(tag);
    n.style.left = (t - 870) * step + unit;
    if (text) { n.textContent = text; } else if (t % 10 === 0) { n.className = 'major'; }
    ticks.appendChild(n);
  }
  for (var t = 790; t <= 1090; t += 2) {
    mark('i', t);
    if (t % 10 === 0) { mark('b', t, String(t / 10)); }
  }
}
function dialOffset(station, step, unit) { return 'translateX(' + (-(station.fm - 87) * 10 * step) + unit + ')'; }
