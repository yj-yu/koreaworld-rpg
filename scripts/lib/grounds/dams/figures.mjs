// Published figures of mapped dams that public/waterworks does not have: the dams of irrigation and town water that are known by name. By the first letters of their
// id in data/grounds/dams.json.gz. Everything that is not here is ESTIMATED by the rules in body.mjs and spill.mjs, also for these dams.
//   type: rock zoned rockfill with a core, faced rockfill with a slab of concrete on the lake side, fill earth, wall concrete gravity    high, long: metres of the body
//   crest, full, flood: metres above the sea    top: width of the crest    inward, outward: metres out for a metre down, lake side and valley side
//   town: 1 keeps drinking or factory water
//   spill: bank of the spillway seen by the water    open: metres of an overflow sill without gates    gates: [number, width, height], null where not found
const ENCY = 'Encyclopedia of Korean Culture, encykorea.aks.ac.kr/Article/';
const KWATER = 'K-water, facilities on the Yeongsan and Seomjin, kwater.or.kr/busi/sub02/facilitiespresent09Page.do?s_mid=1515';

export const FIGURES = {
  a3dec71f: { name: '광주댐', type: 'rock', high: 25, long: 505, crest: 78.9, full: 74.6, inward: 2.2, outward: 2, spill: 'right', open: 60, source: ENCY + 'E0005239' },
  '6bf58a95': { name: '나주댐', type: 'rock', high: 31, long: 496, crest: 67.5, full: 63.9, spill: 'left', gates: [4, 9.5, 6], source: ENCY + 'E0011468' },
  '39afad91': { name: '담양댐', type: 'rock', high: 46, long: 306, crest: 124, flood: 121.1, source: ENCY + 'E0013805' },
  '748e9196': { name: '동복댐', town: 1, type: 'faced', high: 44.7, long: 188, crest: 174, flood: 171, spill: 'right', open: 80, source: ENCY + 'E0016513' },
  '200e16fb': { name: '보성강댐', type: 'wall', high: 11.9, long: 274, full: 127.27, gates: [8, 10, 5], source: ENCY + 'E0023401; concrete body and all of its gates ESTIMATED' },
  '1c6e93ed': { name: '사연댐', town: 1, type: 'rock', high: 46, long: 300, full: 60, flood: 63.2, source: ENCY + 'E0025816 (an earth fill dam there)' },
  '17350959': { name: '회야댐', town: 1, type: 'rock', high: 24.5, long: 424, full: 30, flood: 33.27, source: ENCY + 'E0065535' },
  '9dc194eb': { name: '안계댐', town: 1, type: 'fill', high: 32.5, long: 233.5, full: 43.9, flood: 44.97, source: ENCY + 'E0034509' },
  d0190c1e: { name: '수어댐', town: 1, type: 'rock', high: 67, long: 437, source: KWATER },
  b9e7496e: { name: '평림댐', town: 1, type: 'rock', high: 37.3, long: 390.5, source: KWATER },
  '27bd8433': { name: '성주댐', type: 'rock', high: 60, long: 430, source: 'seongju.grandculture.net GC08401358; rockfill ESTIMATED' },
  '3d33a47b': { name: '가창댐', town: 1, type: 'rock', high: 45, long: 360, crest: 144, full: 140, source: 'dalseong.grandculture.net GC40801098, GC40801097' },
  ddbb079e: { name: '오봉댐', type: 'rock', high: 50.6, long: 268, top: 5, crest: 121, gates: [4, null, null], source: 'gangneung.grandculture.net GC00300138, GC00303070; rockfill ESTIMATED' },
  f9e1684b: { name: '하동댐', type: 'rock', high: 58.6, long: 486, source: 'grandculture.net/hadong GC03400198; rockfill ESTIMATED' },
  '16d8fe90': { name: '탑정저수지', type: 'fill', high: 17.8, long: 573, top: 6, source: 'grandculture.net GC02002444' },
  f2e3533a: { name: '대아댐', type: 'rock', high: 56.5, long: 255, top: 8, source: 'wanju.grandculture.net GC07000819' },
  '75e4cb25': { name: '회동댐', town: 1, type: 'wall', source: 'busan.grandculture.net GC04213524 (concrete gravity dam)' },
};

export const figuresOf = id => FIGURES[id.slice(0, 8)] || {};
