import { arrivals, gateway } from './forum-entry.js';

// Door centres and outward normals in the local frame of daejeon-convention-center-2.
export const venue = {
  id: 'daejeon-convention-center-2',
  code: 'DCC',
  building: 2,
  color: '#233861',
  name: '대전컨벤션센터 제2전시장',
  label: '대전컨벤션센터 제2전시장 들어가기',
  welcome: '로비를 따라 1홀부터 4홀까지 이어져요. 위성 모형을 돌려 보세요.',
  // The light box sits forward of the mullions, above the clear opening.
  mount: [0.44, 0.29],
  doors: [
    gateway(43.631, 17.444, 1.668246, 9.5, 0.62, 1, 'DCC   A   제2전시장'),
    gateway(34.999, 76.439, -0.004299, 4.75, 0.205, 3, 'DCC   B   제2전시장'),
    gateway(37.1, -49.92, -3.141593, 2.29, 1.46, 0, 'DCC   C'),
  ],
};

export function create(K) {
  return arrivals(K, venue, () => import('./dcc-inside.js'));
}
