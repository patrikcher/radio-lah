// Station list shared by every page. Plain ES5 so older TV browsers can run it.
// `mount` is the station's stream name; streamUrl() builds the AAC or MP3 address.
var STATIONS = [
  { name: 'CLASS 95', mount: 'CLASS95', language: 'English' },
  { name: 'GOLD 905', mount: 'GOLD905', language: 'English' },
  { name: '987', mount: '987FM', language: 'English' },
  { name: 'CNA938', mount: '938NOW', language: 'English' },
  { name: 'SYMPHONY 924', mount: 'SYMPHONY924', language: 'English' },
  { name: 'Kiss92', mount: 'KISS_92', language: 'English' },
  { name: 'ONE FM 91.3', mount: 'ONE_FM_913', language: 'English' },
  { name: 'MONEY FM 89.3', mount: 'MONEY_893', language: 'English' },
  { name: 'YES 933', mount: 'YES933', language: 'Chinese' },
  { name: 'LOVE 972', mount: 'LOVE972FM', language: 'Chinese' },
  { name: 'CAPITAL 958', mount: 'CAPITAL958FM', language: 'Chinese' },
  { name: 'UFM100.3', mount: 'UFM_1003', language: 'Chinese' },
  { name: '96.3 Hao FM', mount: 'HAO_963', language: 'Chinese' },
  { name: '88.3JIA', mount: '883JIA', language: 'Chinese' },
  { name: 'RIA 897', mount: 'RIA897FM', language: 'Malay' },
  { name: 'WARNA 942', mount: 'WARNA942FM', language: 'Malay' },
  { name: 'OLI 968', mount: 'OLI968FM', language: 'Tamil' }
];

function streamUrl(station, format) {
  return 'https://playerservices.streamtheworld.com/api/livestream-redirect/' +
    station.mount + (format === 'mp3' ? '.mp3' : 'AAC.aac');
}
