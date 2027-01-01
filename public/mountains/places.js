// The shelters (대피소) of the high mountains; shelters.js builds their yards.
// Places: middle of the largest building of each group in public/korea/m_*.bin, recognised by its lonely spot on the ridge and by the published walking
//   distances between neighbours (never shorter than the straight line: tests/mountain-peaks.mjs). Distances: safety map of Jirisan national park (Chibatmok to Saejae: 1.8 and 3.0 km added).
export const SHELTERS = [
  { k: 'jangteomok', name: '장터목대피소', lat: 35.33252, lon: 127.71625, to: [['천왕봉', 1.7], ['세석대피소', 3.4], ['백무동', 5.8], ['중산리', 5.3]] },
  { k: 'seseok', name: '세석대피소', lat: 35.31811, lon: 127.6934, to: [['장터목대피소', 3.4], ['백무동', 6.5], ['거림', 6]] },
  { k: 'chibatmok', name: '치밭목대피소', lat: 35.34863, lon: 127.75038, to: [['새재', 4.8]] },
  { k: 'huiungak', name: '희운각대피소', lat: 38.1328, lon: 128.46499, to: [] },
  { k: 'hyangjeokbong', name: '향적봉대피소', lat: 35.85856, lon: 127.74685, to: [] },
];
