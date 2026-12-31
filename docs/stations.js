// Station list shared by every page. Plain ES5 so older TV browsers can run it.
// `mount` is the station's stream name; streamUrl() builds the AAC or MP3 address.
var STATIONS = [
  { name: 'CLASS 95', mount: 'CLASS95', fm: 95.0, about: 'Hits from the 90s to now', language: 'English' },
  { name: 'GOLD 905', mount: 'GOLD905', fm: 90.5, about: 'Classic hits', language: 'English' },
  { name: '987', mount: '987FM', fm: 98.7, about: "Today's pop hits", language: 'English' },
  { name: 'CNA938', mount: '938NOW', fm: 93.8, about: 'News and talk', language: 'English' },
  { name: 'SYMPHONY 924', mount: 'SYMPHONY924', fm: 92.4, about: 'Classical, jazz and more', language: 'English' },
  { name: 'Kiss92', mount: 'KISS_92', fm: 92.0, about: 'Feel-good pop', language: 'English' },
  { name: 'ONE FM 91.3', mount: 'ONE_FM_913', fm: 91.3, about: 'Rock and pop classics', language: 'English' },
  { name: 'MONEY FM 89.3', mount: 'MONEY_893', fm: 89.3, about: 'Business and finance', language: 'English' },
  { name: 'YES 933', mount: 'YES933', fm: 93.3, about: 'Mandarin pop hits', language: 'Chinese' },
  { name: 'LOVE 972', mount: 'LOVE972FM', fm: 97.2, about: 'Mandarin love songs and classics', language: 'Chinese' },
  { name: 'CAPITAL 958', mount: 'CAPITAL958FM', fm: 95.8, about: 'Mandarin news and oldies', language: 'Chinese' },
  { name: 'UFM100.3', mount: 'UFM_1003', fm: 100.3, about: 'Mandarin music and lifestyle', language: 'Chinese' },
  { name: '96.3 Hao FM', mount: 'HAO_963', fm: 96.3, about: 'Mandarin music and wellness', language: 'Chinese' },
  { name: '88.3JIA', mount: '883JIA', fm: 88.3, about: 'Mandarin and English pop', language: 'Chinese' },
  { name: 'RIA 897', mount: 'RIA897FM', fm: 89.7, about: 'Malay pop hits', language: 'Malay' },
  { name: 'WARNA 942', mount: 'WARNA942FM', fm: 94.2, about: 'Malay news and music', language: 'Malay' },
  { name: 'OLI 968', mount: 'OLI968FM', fm: 96.8, about: 'Tamil music and talk', language: 'Tamil' }
];

function streamUrl(station, format) {
  return 'https://playerservices.streamtheworld.com/api/livestream-redirect/' +
    station.mount + (format === 'mp3' ? '.mp3' : 'AAC.aac');
}
