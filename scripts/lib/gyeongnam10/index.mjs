import { jinhaeTower } from './jinhae-tower.mjs';
import { bluehouse } from './hapcheon-bluehouse.mjs';
import { choiHouse } from './hadong-choi.mjs';
import { solarTower } from './jinhae-solar-tower.mjs';

export const RECIPES = {
  // Museum on floors 1 and 2 under a lookout tower shaped after a warship: https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=b9538c18-4d7d-4f84-8c49-016dd22a510c
  'jinhae-jehwangsan-tower': { build: jinhaeTower, opts: { flat: 'all', matte: { rough: .72, metal: .05 } } },
  // Two thirds size film set of the presidential office: https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=355e8dbe-28e1-4eca-9189-fecea7464be7
  'hapcheon-bluehouse-set': { build: bluehouse, opts: { flat: 'all', matte: { rough: .66, metal: .04 } } },
  // House built after the novel Toji, fourteen tiled buildings: https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=ae28c3e3-2121-4366-a271-8cb81be19792
  'hadong-choi-champan-house': { build: choiHouse, opts: { flat: 'all', matte: { rough: .82, metal: 0 } } },
  // 136 m, a sail over a ship: https://m.go.seoul.co.kr/news/2013/11/11/20131111011003
  'jinhae-solar-tower': { build: solarTower, opts: { flat: true, matte: { rough: .42, metal: .22 }, emissive: [.8, .9, 1] } },
};
