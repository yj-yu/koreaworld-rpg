// Digging for clams on the bared tidal flats: which kinds live where, how thick the bed is at a spot, what one hole gives. Pure rules, no DOM, no three.js.
//   One looks for breathing holes first. They are thick in patches a few metres wide, so it pays to walk about. A hole that has been dug is empty until the next tide.
//   Small ones go straight back, and the rest are counted and buried again: most flats belong to a village fishery, whose leave one needs to take any.
//   ESTIMATED: how thick the beds are, the usual sizes and the size below which one goes back. The ground each kind likes is common knowledge of the west coast.
export const MOST = 5;
export const CLAM_XP = 10;
export const DIG_MS = 3000;
export const SPACING = 1.1; // metres between two holes
const TIDE_MS = 447e5; // twelve hours and 25 minutes: the next tide has filled the hole

/** name, share of mud it likes [from, to], height as a share of the tide [from, to], size in mm [least, most], goes back below, how common */
export const CLAMS = [
  { name: '바지락', mud: [.15, .8], up: [.1, .65], mm: [18, 52], least: 30, share: 5 },
  { name: '동죽', mud: [.05, .6], up: [.25, .8], mm: [16, 46], least: 28, share: 4 },
  { name: '가무락', mud: [.45, 1], up: [.3, .85], mm: [20, 52], least: 30, share: 2 },
  { name: '참꼬막', mud: [.65, 1], up: [.15, .7], mm: [14, 44], least: 25, share: 3 },
  { name: '백합조개', mud: [0, .4], up: [.05, .5], mm: [25, 85], least: 45, share: 1.2 },
  { name: '맛조개', mud: [0, .5], up: [.05, .45], mm: [50, 130], least: 80, share: 1.6 },
];

const { floor, sin, min, max, round, hypot } = Math;
const within = ([a, b], v) => max(0, min(1, (v - a + .08) / .08, (b + .08 - v) / .08));

/** Kinds that live in this ground, each with its share */
export function kindsIn({ mud, up }) {
  return CLAMS.map(c => [c, c.share * within(c.mud, mud) * within(c.up, up)]).filter(([, s]) => s > .01);
}

function cell(i, j) {
  const v = sin(i * 127.1 + j * 311.7) * 43758.5453;
  return v - floor(v);
}
/** How thick the clams lie at a spot, 0 to 1. Patches about 6 m wide, the same every time, a new pattern with every day */
export function bed(x, z, ground, day = 0) {
  if (!(ground?.dry > .02) || ground.creek > .5 || !kindsIn(ground).length) return 0;
  const [u, v] = [x / 6 + day * 17, z / 6];
  const [i, j] = [floor(u), floor(v)];
  const s = t => t * t * (3 - 2 * t);
  const [a, b] = [s(u - i), s(v - j)];
  const top = cell(i, j) * (1 - a) + cell(i + 1, j) * a;
  const low = cell(i, j + 1) * (1 - a) + cell(i + 1, j + 1) * a;
  return max(0, min(1, ((top * (1 - b) + low * b) - .22) / .5));
}
/** What the ground shows before one digs: 0 no holes, 1 a few, 2 many */
export const sign = thick => (thick < .12 ? 0 : thick < .55 ? 1 : 2);

function pick(kinds, rnd) {
  let r = rnd() * kinds.reduce((n, [, s]) => n + s, 0);
  for (const [clam, s] of kinds) {
    r -= s;
    if (r < 0) return clam;
  }
  return kinds[kinds.length - 1][0];
}

const plain = o => o && typeof o === 'object' && !Array.isArray(o);

/** saved.clams = { log: { name: { n, best, first } }, digs } */
export function createClams(saved, rnd = () => Math.random()) {
  if (!plain(saved.clams)) saved.clams = {};
  const book = saved.clams;
  if (!plain(book.log)) book.log = {};
  if (!Number.isInteger(book.digs) || book.digs < 0) book.digs = 0;
  // Keep holes in time order for the next tide, and in 8 m cells
  // for spacing. A lookup touches at most four small buckets even
  // when the player has crossed several tidal flats since low water.
  const cells = new Map();
  const key = (i, j) => i * 1048576 + j;
  let oldest = null, newest = null;

  function remember(x, z, now) {
    const id = key(floor(x / 8), floor(z / 8));
    let bucket = cells.get(id);
    if (!bucket) cells.set(id, bucket = []);
    const hole = { x, z, now, id, next:null };
    bucket.push(hole);
    if (newest) newest.next = hole;
    else oldest = hole;
    newest = hole;
  }

  function dug(x, z, now) {
    while (oldest && now - oldest.now > TIDE_MS) {
      const bucket = cells.get(oldest.id);
      bucket.shift();
      if (!bucket.length) cells.delete(oldest.id);
      oldest = oldest.next;
      if (!oldest) newest = null;
    }
    if (!oldest) return false;
    const left = floor((x - SPACING) / 8), top = floor((z - SPACING) / 8);
    const right = floor((x + SPACING) / 8), bottom = floor((z + SPACING) / 8);
    if (!Number.isSafeInteger(right) || !Number.isSafeInteger(bottom)) return false;
    for (let i = left; i <= right; i++) for (let j = top; j <= bottom; j++) {
      const bucket = cells.get(key(i, j));
      if (bucket) for (const h of bucket) {
        if (hypot(h.x - x, h.z - z) < SPACING) return true;
      }
    }
    return false;
  }

  /** Turns the ground over. Returns { found: [{ name, mm, small }], news: [names met for the first time], total } or null where one has dug already */
  function dig(x, z, ground, day, now) {
    if (!Number.isFinite(x + z) || !Number.isFinite(now) || dug(x, z, now)) return null;
    remember(x, z, now);
    book.digs++;
    const thick = bed(x, z, ground, day);
    const kinds = kindsIn(ground);
    const found = [];
    const news = [];
    // two kinds at most in one hole, and mostly one
    const main = kinds.length && pick(kinds, rnd);
    const count = min(MOST, floor(thick * MOST + rnd() * .9));
    for (let k = 0; main && k < count; k++) {
      const clam = rnd() < .85 ? main : pick(kinds, rnd);
      const mm = round(clam.mm[0] + (clam.mm[1] - clam.mm[0]) * (rnd() + rnd()) / 2);
      found.push({ name: clam.name, mm, small: mm < clam.least });
      const seen = book.log[clam.name];
      if (!seen) news.push(clam.name);
      const line = seen || (book.log[clam.name] = { n: 0, best: 0, first: now });
      line.n++;
      line.best = max(line.best, mm);
    }
    return { found, news, total: Object.keys(book.log).length };
  }
  return { dig, dug, book, get met() { return CLAMS.filter(c => book.log[c.name]).map(c => c.name); } };
}
