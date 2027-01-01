// Jeju's 12 bathing beaches (Hyeopjae and Geumneung share a shore), plus two Udo beaches. Format: public/beach/index.js.
//   Measured: colour of the dry sand (reflectance in Copernicus Sentinel-2 pictures of 2026-05-06 and 2026-10-28, linear). Published: season and
//   hours of 2026 (https://www.jeju.com/blog/spot-beaches-guide, https://www.segye.com/newsView/20260623503263), rentals are parasols and
//   wooden platforms, one half of Jungmun for swimmers and one for surfers in the season
//   (https://www.doopedia.co.kr/travel/viewContent.do?idx=220821000153608).
//   ESTIMATED: which half of Jungmun is which, every row, tower and rope, the slope of the bed.
import { BEACHES } from '../../props/beaches-data.js';
import { LINES } from '../local/jeju.js';
import { mappedShore } from '../local/jeju-mapped.js';

const lonlat = (id, x, z) => { const [, [cx, cz]] = BEACHES.find(b => b[0] === id); return [126.978 + (cx + x) / 88237.38, 37.5665 - (cz + z) / 110950]; };
const SUN = [0xe2683c, 0x2f6fae, 0xf0ece0], ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], REST = [1, 2, 3, 4, 5, 9, 10, 11, 12];
const site = (id, name, x, z, r, o) => ({ id, name, at: lonlat(id, x, z), r, line: LINES[id].map(p => lonlat(id, ...p)), open: ['06-24', '09-06'], hours: [10, 19], people: 1, extra: () => import('../local/jeju.js').then(m => ({ site: m[id] })), ...o, keep: (o.keep || []).map(([a, b, c]) => [...lonlat(id, a, b), c]) });

// The other surveyed bathing beaches were mapped sand but had no guards,
// bathers or beach equipment. These shores reuse that same OSM outline.
// The exact furniture, patrol positions and sea-bed slopes are estimates.
// Hyeopjae and Geumneung already share the long original Hyeopjae site.
const mapped = (id, name, sea, sand = 'pale', bed = .012, people = .55) => {
  const coast = mappedShore(id, sea), n = coast.length;
  return {
    id, name, at: coast.at, line: coast.line, r: Math.max(700, n / 2 + 160),
    // Keep the two shared meshes within two draws, including shadow passes.
    castShadow: false, sand, bed, people, open: ['06-24', '09-06'], hours: [10, 19],
    rows: [{ a: n * .24, b: n * .66, back: 12, ranks: 1,
      gap: 6.5, kind: 'mat', colors: SUN }],
    swim: [{ a: n * .20, b: n * .78, out: 58 }],
    towers: [n * .48],
  };
};

export const SITES = [
  site('hyeopjae', '협재해수욕장', -80, 140, 900, {
    sand: [.44, .381, .324], bed: .011, late: ['07-15', '08-15', 21],
    rows: [
      { a: 6, b: 100, back: 16, ranks: 3, gap: 4.5, kind: 'mat', colors: SUN }, { a: 8, b: 96, back: 40, ranks: 2, gap: 5.5, kind: 'platform', colors: SUN },
      { a: 716, b: 800, back: 19, ranks: 1, gap: 6, kind: 'platform', colors: SUN }, { a: 830, b: 940, back: 11, ranks: 2, gap: 5, kind: 'mat', colors: SUN },
    ],
    swim: [{ a: 4, b: 104, out: 75 }, { a: 720, b: 950, out: 80 }], towers: [54, 770, 900],
    keep: [[118, -21, 27]],
  }),
  site('hamdeok', '함덕해수욕장', -60, -10, 900, {
    sand: [.471, .439, .408], bed: .011,
    rows: [{ a: 46, b: 126, back: 18, ranks: 3, gap: 4.5, kind: 'mat', colors: SUN }, { a: 52, b: 134, back: 44, ranks: 2, gap: 5.5, kind: 'platform', colors: SUN }, { a: 500, b: 548, back: 14, ranks: 2, gap: 4.5, kind: 'mat', colors: SUN }],
    swim: [{ a: 46, b: 122, out: 70 }], towers: [88, 524],
    keep: [[-58, -26, 7]],
  }),
  site('woljeong', '월정리해수욕장', 20, 20, 700, {
    sand: [.461, .407, .355], bed: .012,
    rows: [{ a: 232, b: 300, back: 19, ranks: 1, gap: 6, kind: 'platform', colors: SUN }, { a: 196, b: 300, back: 9, ranks: 2, gap: 4.5, kind: 'mat', colors: SUN }],
    swim: [{ a: 200, b: 320, out: 60 }], towers: [252],
    surf: [{ a: 40, b: 180, months: ALL }],
  }),
  site('jungmun', '중문색달해수욕장', -10, 20, 900, {
    sand: [.18, .148, .11], bed: .035,
    rows: [{ a: 330, b: 490, back: 14, ranks: 2, gap: 5, kind: 'mat', colors: SUN }, { a: 390, b: 486, back: 26, ranks: 2, gap: 5.5, kind: 'platform', colors: SUN }],
    swim: [{ a: 320, b: 495, out: 60 }], towers: [410],
    surf: [{ a: 50, b: 290, months: [6, 7, 8] }, { a: 50, b: 480, months: REST }],
  }),
  // Additional bathing strands. Four first sites keep their hand-fitted
  // Sentinel-2 tones, these use mapped sand with estimated colour.
  mapped('iho', '이호테우해수욕장', 'north'),
  mapped('gwakji', '곽지해수욕장', 'north'),
  mapped('samyang', '삼양해수욕장', 'north', 'black', .015),
  mapped('gimnyeong', '김녕해수욕장', 'north', 'white', .011),
  mapped('pyoseon', '표선해수욕장', 'south', 'white', .010),
  mapped('sinyang', '신양섭지해수욕장', 'south', 'pale', .014, .35),
  mapped('hwasun', '화순금모래해수욕장', 'south', 'tan', .018, .4),
  // Udo is a real neighbouring island, not a copy of Jeju's beach mesh.
  mapped('udo-coral', '우도 산호해수욕장', 'west', 'white', .011, .4),
  mapped('hagosudong', '우도 하고수동해수욕장', 'east', 'white', .011, .45),
];
