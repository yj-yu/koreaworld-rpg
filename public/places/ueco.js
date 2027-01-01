import { arrivals, gateway } from './forum-entry.js';

// Door centres and outward normals in the local frame of civic-ulsan-ueco.
export const venue = {
  id: 'civic-ulsan-ueco',
  code: 'UECO',
  building: 1,
  color: '#005964',
  name: '울산전시컨벤션센터',
  label: '울산전시컨벤션센터 들어가기',
  welcome: '1층 A1~B2는 산업 전시예요. 승강기는 로비 유리창 쪽에 있어요.',
  mount: [0.2, 0.36],
  doors: [
    gateway(40.350228, -47.181283, 2.628599, 4.2, 1.77, 0, 'UECO   A1'),
    gateway(29.894628, -53.070883, 2.628599, 4.2, 1.77, 1, 'UECO   A2'),
    gateway(19.439028, -58.960483, 2.628599, 4.2, 1.77, 2, 'UECO   B1'),
    gateway(8.983428, -64.850083, 2.628599, 4.2, 1.77, 3, 'UECO   B2'),
  ],
};

export function create(K) {
  return arrivals(K, venue, () => import('./ueco-inside.js'));
}
