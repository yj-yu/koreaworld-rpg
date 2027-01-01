import { arrivals, gateway } from './forum-entry.js';

// Door centres and outward normals in the local frame of civic-daejeon-convention.
export const venue = {
  id: 'civic-daejeon-convention',
  code: 'DCC',
  building: 1,
  forecourt,
  color: '#233861',
  name: '대전컨벤션센터 제1전시장',
  label: '대전컨벤션센터 제1전시장 들어가기',
  welcome: '정면은 109~112호예요. 승강기로 2층 그랜드볼룸에 갈 수 있어요.',
  // Clear the projecting colonnade at z = 44.2 on the east wing.
  mount: [3.97, 0.37],
  doors: [
    gateway(-51, 55.85, 0, 5, 2.1, 0, 'DCC   109 / 110'),
    gateway(30, 40.5, 0, 4, 2.1, 3, 'DCC   111 / 112'),
    gateway(-9, -2.35, 0, 4, 2.1, 1, 'DCC   제1전시장'),
  ],
};

// The deck and glazing are part of the landmark. Add the close-up
// thresholds, push bars and paving only at walking distance.
function forecourt(S) {
  const steel = '#c0c9c9',
    shadow = '#495965',
    dark = '#223749';
  for (const [i, d] of venue.doors.entries()) {
    const n = i === 0 ? 5 : 4;
    const width = n * 2.2;
    S.move(d.x, d.y, d.z);
    // The middle passage is sheltered by the slab between both wings.
    const depth = i === 2 ? 1.88 : 3.51;
    S.box(0, 3.42, depth, width + 1, 0.36, 0.22, dark);
    S.box(0, 3.75, depth, width + 1, 0.05, 0.28, steel);
    S.box(0, 3.38, depth, width + 0.85, 0.046, 0.13, '#ffebc0');
    S.box(0, 2.82, 0.23, width + 0.36, 0.18, 0.31, shadow);
    S.box(0, 2.86, 0.402, width + 0.23, 0.055, 0.026, '#dbe2e1');
    for (let b = 0; b < n; b++) {
      const x = (b - (n - 1) / 2) * 2.2;
      for (const k of [-1, 1]) {
        const u = x + k * 0.56;
        S.box(u, 0.07, 0.21, 1.054, 2.7, 0.044, b % 2 ? '#527585' : '#5b808d');
        S.box(u, 0.07, 0.249, 1.04, 0.12, 0.038, steel);
        for (const h of [1.33, 1.42]) S.box(u, h, 0.245, 1.055, 0.033, 0.025, '#c1deea');
        S.box(u, 2.48, 0.248, 1.04, 0.206, 0.031, '#456373');
        S.box(x + k * 0.032, 0.07, 0.24, 0.048, 2.75, 0.047, steel);
        S.box(x + k * 1.07, 0.07, 0.24, 0.046, 2.75, 0.047, steel);
        const a = x + k * 0.155;
        S.tube(a, 0.83, 0.38, 0.025, 0.025, 0.79, steel, 8);
        for (const h of [0.89, 1.56]) S.box(a, h, 0.32, 0.046, 0.052, 0.119, shadow);
      }
      S.box(x, 0.017, 0.45, 2.18, 0.025, 0.49, steel);
      S.box(x, 0.019, 1.38, 2.16, 0.026, 1.34, '#465862');
      for (let j = 0; j < 11; j++) S.box(x, 0.047, 0.79 + j * 0.11, 2.08, 0.008, 0.022, shadow);
      S.box(x, 3.385, 1.4, 1.1, 0.02, 0.12, '#fff5d2');
    }
    for (let j = 0; j < 8; j++) {
      S.box(0, 0.008, j + 0.51, width + 3, 0.009, 0.018, '#969a9d');
      S.box(j * 1.55 - 5.5, 0.008, 4, 0.018, 0.009, 8, '#969a9d');
    }
    for (const k of [-1, 1]) {
      S.box(k * 2.2, 0.021, 5.33, 0.28, 0.016, 6.5, '#cba854');
      for (const dx of [-0.084, 0, 0.084]) S.box(k * 2.2 + dx, 0.037, 5.33, 0.034, 0.014, 6.5, '#ebca7c');
      const x = k * (width / 2 + 0.68);
      S.box(x, 0, 0.65, 0.7, 0.65, 0.76, '#7b756f');
      S.box(x, 0.59, 0.65, 0.77, 0.11, 0.79, '#bbb6af');
      for (let t = 0; t < 12; t++) {
        S.ball(
          x + Math.sin(t * 3) * 0.22,
          0.84 + 0.25 * Math.cos(t),
          0.65 + Math.cos(t * 3) * 0.25,
          0.184,
          t % 3 ? '#39604a' : '#568058',
          6,
          1.57,
        );
      }
    }
  }
}

export function create(K) {
  return arrivals(K, venue, () => import('./dcc-inside.js'));
}
