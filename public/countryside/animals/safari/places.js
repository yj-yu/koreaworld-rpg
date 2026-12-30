// Where the animals of Everland live: Safari World and Lost Valley, metres east and south of the frame of the park (scripts/regional-landmarks/everland/plan.mjs).
// The outlines of both parts, the roads and the waterway come from OpenStreetMap (ODbL), ways 614628767, 614628768, 614628742, 614628744, 614628743.
// Species: lions, tigers, brown bears, black bears and hyenas in Safari World (dailian.co.kr/news/view/989627, 10 May 2021; heraldk.com, 31 March 2026: open
//   savanna for lions, wood for tigers, northern wood for bears); giraffes, elephants, zebras, rhinos and more in Lost Valley, twenty species and 150 animals
//   (jjan.kr/article/20130418467904). ESTIMATED: which field belongs to whom, how many are out, and every single place. Far fewer are shown than live there.
export const FRAME = [37.29318, 127.20135];

/** { breed, n, at: middle of the field, r: its radius, apart: metres between two of them } */
export const FIELDS = [
  { part: 'safari', breed: 'lion', n: 2, at: [684, 332], r: 9, apart: 7 },
  { part: 'safari', breed: 'lioness', n: 5, at: [689, 330], r: 14, apart: 5.2 },
  { part: 'safari', breed: 'whiteLion', n: 2, at: [676, 315], r: 8, apart: 5 },
  { part: 'safari', breed: 'hyena', n: 4, at: [622, 315], r: 12, apart: 4.6 },
  { part: 'safari', breed: 'tiger', n: 5, at: [566, 300], r: 25, apart: 8 },
  { part: 'safari', breed: 'whiteTiger', n: 2, at: [556, 280], r: 9, apart: 7 },
  { part: 'safari', breed: 'brownBear', n: 6, at: [446, 286], r: 22, apart: 8 },
  { part: 'safari', breed: 'blackBear', n: 5, at: [386, 288], r: 14, apart: 6 },
  { part: 'valley', breed: 'giraffe', n: 6, at: [590, 206], r: 23, apart: 9 },
  { part: 'valley', breed: 'zebra', n: 7, at: [610, 219], r: 21, apart: 6 },
  { part: 'valley', breed: 'eland', n: 5, at: [575, 212], r: 17, apart: 6.4 },
  { part: 'valley', breed: 'elephant', n: 2, at: [694, 246], r: 11, apart: 9 },
  { part: 'valley', breed: 'rhino', n: 3, at: [660, 266], r: 12, apart: 8 },
  { part: 'valley', breed: 'camel', n: 4, at: [728, 272], r: 13, apart: 7 },
  { part: 'valley', breed: 'barbary', n: 7, at: [770, 285], r: 10, apart: 3.8 },
];

/** Metres to which a kind is drawn in full and at all, for slots.js */
export const SAFARI_REACH = {
  lion: [70, 230], lioness: [70, 230], tiger: [70, 230], hyena: [50, 190], bear: [70, 230],
  elephant: [110, 320], rhino: [85, 280], giraffe: [120, 340], zebra: [70, 240], eland: [70, 240], camel: [80, 260],
};
