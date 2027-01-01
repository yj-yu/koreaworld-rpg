// Steps up to shop doors on a slope. A shop front stands level at the height of the ground before its middle, so further down
// the hill its doors hang above the pavement. Here come a landing of granite and steps along the wall, down to the side where the
// ground is higher, with a steel rail before the landing and down the steps. The rise is measured on the terrain. Sizes are the usual ones of
// such stairs (risers 16.5 cm, treads 28 cm), which shop has one is an estimate. They are drawn only: nobody is stopped by them.
export const RISER = .165, TREAD = .28, OUT = 1.15;
const LOW = .17, HIGH = 2.6, COURSE = .42, STONE = [.34, .322, .295], TOP = [.40, .382, .352], JOINT = [.13, .12, .11], STEEL = [.40, .41, .42];

// a, b: the doorway, metres along the wall. ground(s, d): height of the ground over the floor of the shop, d metres before the wall.
// Boxes: [from, to, bottom, top, start, depth, colour, how much higher the end `to` is], metres, heights over the floor.
export function doorSteps(a, b, ground, close = true) {
  const out = [], box = (x0, x1, y0, y1, d0, d, c, lift = 0) => out.push([x0, x1, y0, y1, d0, d, c, lift]);
  const at = s => Math.min(ground(s, .3), ground(s, OUT)), low = Math.min(at(a), at((a + b) / 2), at(b)), gap = -low;
  if (!(gap >= LOW && gap <= HIGH)) return out;
  const p = a - .12, q = b + .12, foot = low - .15;
  if (gap < .5) {
    // Low enough for steps straight ahead.
    const n = Math.ceil(gap / RISER) - 1;
    box(p, q, foot, -.012, 0, .6, STONE); box(p, q, -.045, 0, 0, .62, TOP);
    for (let i = 1; i <= n; i++) box(p, q, foot, -i * gap / (n + 1), .6 + (i - 1) * TREAD, TREAD, TOP);
    return out;
  }
  const up = ground(q + 1.5, .6) >= ground(p - 1.5, .6) ? 1 : -1, edge = up > 0 ? q : p, steps = [];
  for (let i = 1; i < 16; i++) {
    const s = edge + up * (i - .5) * TREAD, g = at(s), y = -i * RISER;
    if (y <= g + .03) break;
    steps.push([s, g, y]);
  }
  if (steps.length > 14) return out;
  // The landing is faced with slabs in courses. Their joints are what shows of a darker core, 1 cm further back.
  const tone = (c, i) => c.map(v => v * [1, .93, 1.05, .97][i & 3]);
  if (close) box(p + .01, q - .01, foot, -.045, 0, OUT - .01, JOINT);
  for (let y = -.045, i = 0; y > foot; y -= COURSE, i++) box(p, q, Math.max(foot, y - COURSE + (close ? .012 : 0)), y, 0, OUT, tone(STONE, i));
  box(p, q, -.045, 0, 0, OUT + .03, TOP);
  // One block a step, with a slab on it that stands out a little.
  steps.forEach(([s, g, y], i) => {
    box(s - TREAD / 2, s + TREAD / 2, g - .15, close ? y - .035 : y, 0, OUT, tone(STONE, i + 1));
    if (close) box(s - TREAD / 2 - .015, s + TREAD / 2 + .015, y - .035, y, 0, OUT + .02, tone(TOP, i));
  });
  // The rail: before the landing and across its lower end.
  const end = up > 0 ? p : q - .04, front = OUT - .06;
  for (const y of close ? [.5, .92] : [.92]) { box(p, q, y, y + .04, front, .04, STEEL); box(end, end + .04, y, y + .04, .05, front - .05, STEEL); }
  for (const s of [p, q - .04]) box(s, s + .04, 0, .94, front, .04, STEEL);
  // Down the steps, parallel to their edges, with a post on the last one.
  if (steps.length > 1) {
    const run = (steps.length - .35) * TREAD, fall = run / TREAD * RISER, far = edge + up * run;
    for (const y of close ? [.5, .92] : [.92]) box(Math.min(edge, far), Math.max(edge, far), y - fall / 2, y - fall / 2 + .04, front, .04, STEEL, -up * fall);
    box(far - .02, far + .02, steps.at(-1)[2], .94 - fall, front, .04, STEEL);
  }
  return out;
}
