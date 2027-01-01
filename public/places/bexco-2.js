import { arrivals, gateway } from './forum-entry.js';

// Door centres and outward normals in the local frame of bexco-exhibition-center-2.
export const venue = {
  id: 'bexco-exhibition-center-2',
  code: 'BEXCO',
  building: 2,
  color: '#114875',
  name: '벡스코 제2전시장',
  label: '벡스코 제2전시장 들어가기',
  welcome: '1층은 4A~4F홀, 3층은 5A~5E홀이에요. 승강기는 로비 유리창 쪽에 있어요.',
  // The light box sits forward of the mullions, above the clear opening.
  mount: [0.86, 0.47],
  doors: [
    gateway(-11.196645, -35.323587, -2.553417, 3.25, 0.343, 0, 'BEXCO    4A   4B'),
    gateway(-20.515364, -29.108774, -2.553417, 3.25, 0.343, 2, 'BEXCO    4C   4D'),
    gateway(-29.834082, -22.893962, -2.553417, 3.25, 0.343, 4, 'BEXCO    4E   4F'),
    gateway(-92.319626, 49.372951, -0.98262, 3.25, 0.343, 5, 'BEXCO    4F'),
  ],
};

export function create(K) {
  return arrivals(K, venue, () => import('./bexco-inside.js'));
}
