import { arrivals, gateway } from './forum-entry.js';

// Door centres and outward normals in the local frame of civic-busan-bexco.
export const venue = {
  id: 'civic-busan-bexco',
  code: 'BEXCO',
  building: 1,
  color: '#114875',
  name: '벡스코 제1전시장',
  label: '벡스코 제1전시장 들어가기',
  welcome: '1~3홀과 오디토리움이 있어요. 로비 승강기로 객석에 갈 수 있어요.',
  // The light box sits forward of the mullions, above the clear opening.
  mount: [1.92, 0.62],
  doors: [
    gateway(-84.125536, 10.850278, -1.041312, 3.25, 0.046875, 4, 'BEXCO    3B'),
    gateway(-80.148187, 17.652308, -1.043754, 3.25, 0.046875, 3, 'BEXCO    3A'),
    gateway(-68.577558, 38.594238, -1.096827, 3.25, 0.046875, 2, 'BEXCO    2B'),
    gateway(-64.621554, 46.549323, -1.119112, 3.25, 0.046875, 1, 'BEXCO    2A'),
    gateway(-52.553645, 72.826834, -1.160329, 3.25, 0.046875, 0, 'BEXCO    1'),
    gateway(-48.558579, 82.180422, -1.173757, 3.25, 0.046875, 0, 'BEXCO    1'),
  ],
};

export function create(K) {
  return arrivals(K, venue, () => import('./bexco-inside.js'));
}
