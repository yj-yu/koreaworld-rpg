import { gayaPalace } from './gaya-palace.mjs';
import { hamanMuseum } from './haman-museum.mjs';
import { sancheongMuseum } from './sancheong-museum.mjs';
import { waterfallTower } from './waterfall-tower.mjs';
import { wireFactory } from './wire-factory.mjs';

export const RECIPES = {
  // Palace courts beside the gate shown at https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=b76fe769-c980-49d7-aa8f-e3af8929a065
  'gimhae-gaya-palace': { build: gayaPalace, opts: { matte: { rough: .8, metal: 0 } } },
  // Aerial photo of the whole front: https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=ebfd4f74-7701-4de9-b88f-ecf5576a21c7
  'haman-museum': { build: hamanMuseum, opts: { matte: { rough: .76, metal: .03 } } },
  // Court, pool garden gables and blue mesh front: https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=8877fee6-874a-45e7-8fa9-25f7de2485cf
  'busan-mangmi-culture-factory': { build: wireFactory, opts: { matte: { rough: .7, metal: .08 } } },
  // Photos 9 to 11 of https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=a2f42a83-5d13-4219-a25d-1be6597b8ae0
  'busan-citizens-park-waterfall': { build: waterfallTower, opts: { matte: { rough: .62, metal: .15 } } },
  // Whole site from the hill: https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=8b2b5bff-3810-4d69-9a3a-0815b4271d64
  'sancheong-korean-medicine-museum': { build: sancheongMuseum, opts: { matte: { rough: .74, metal: .05 } } },
};
