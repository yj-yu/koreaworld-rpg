// Cable cars outside Seoul that can be ridden, and rail bikes on their real lines: where a module wakes, metres round the middle of the line.
// Everything about a line is in data/cableways/*.json. Namsan has its own modules (public/sites/namsan-cable*.js), chair lifts and gondolas of
// ski resorts are in public/visit/east/ski.
const ropeway = id => () => import('./index.js').then(m => m.open(id));
const railBike = id => () => import('./rails/index.js').then(m => m.open(id));
export const CABLEWAYS = [
  ['cable-tongyeong', 34.81761, 128.42236, 1850, ropeway('tongyeong')],
  ['cable-yeosu', 34.73549, 127.74718, 1650, ropeway('yeosu')],
  ['cable-mokpo', 34.78691, 126.36543, 2350, ropeway('mokpo')],
  ['cable-sacheon', 34.93718, 128.05320, 2100, ropeway('sacheon')],
  ['cable-songdo', 35.06900, 129.02216, 1800, ropeway('songdo')],
  ['cable-samaksan', 37.85402, 127.67542, 2750, ropeway('samaksan')],
  ['cable-cheongpung', 37.00479, 128.15511, 2000, ropeway('cheongpung')],
  ['cable-miryang', 35.57570, 128.98962, 1750, ropeway('miryang')],
  ['cable-duryunsan', 34.49042, 126.62846, 1700, ropeway('duryunsan')],
  ['cable-daedunsan', 36.11982, 127.32716, 1350, ropeway('daedunsan')],
  ['cable-seoraksan', 38.16849, 128.48795, 1450, ropeway('seoraksan')],
  ['cable-palgongsan', 35.99602, 128.69454, 1500, ropeway('palgongsan')],
  ['cable-jebudo', 37.17908, 126.63980, 2000, ropeway('jebudo')],
  ['cable-samcheok', 37.28847, 129.31351, 1350, ropeway('samcheok')],
  ['cable-naejangsan', 35.48401, 126.90964, 1250, ropeway('naejangsan')],
  ['cable-gariwangsan', 37.46041, 128.60055, 2600, ropeway('gariwangsan')],
  ['cable-geoje', 34.78418, 128.62469, 1650, ropeway('geoje')],
  ['cable-imjingak', 37.89349, 126.73631, 1350, ropeway('imjingak')],
  ['cable-sogeumsan', 37.36473, 127.83072, 1400, ropeway('sogeumsan')],
  ['cable-myeongnyang', 34.56939, 126.30577, 1400, ropeway('myeongnyang')],
  ['rail-jeongseon', 37.49705, 128.71807, 3000, railBike('jeongseon')],
  ['rail-samcheok', 37.30677, 129.28489, 3100, railBike('samcheok')],
  ['rail-gangchon', 37.82089, 127.68387, 3300, railBike('gangchon')],
  ['rail-yangpyeong', 37.47701, 127.57375, 1900, railBike('yangpyeong')],
  ['rail-jeonju', 35.82303, 127.17985, 1350, railBike('jeonju')],
];
