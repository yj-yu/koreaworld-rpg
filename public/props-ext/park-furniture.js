// Park bench, litter bin and notice board built from small boxes for the shared street box pool (box-pool.js, no draw call of their own).
//   Every function takes box(lx, y, lz, [sx, sy, sz], linearRgb, pitch) in the piece's own frame: +x along the seat, +z the way it
//   faces, y up from the ground. Sizes follow the usual Seoul park pieces (1.7 m slatted bench on dark steel frames, twin 0.9 m
//   recycling bins, 2 m notice board with a small roof); they are estimates, not a survey. Out of the main bundle.
const lin = c => c.map(v => v ** 2.2);
const SLAT = [lin([.47, .36, .26]), lin([.43, .33, .24]), lin([.50, .39, .29])], IRON = lin([.17, .18, .18]);
const STEEL = lin([.62, .63, .62]), DARK = lin([.1, .1, .1]), BLUE = lin([.2, .36, .55]), LEAF = lin([.24, .42, .27]);
const FRAME = lin([.36, .25, .17]), PAPER = lin([.86, .87, .82]), MAP = lin([.60, .72, .53]);
export const BENCH_BOXES = 20;
// 1.7 m bench: five seat slats, three leaning back slats, two frames with splayed feet and arm rests
export function bench(box, half = .85) {
  for (let i = 0; i < 5; i++) box(0, .455 - (i ? 0 : .008), .2 - i * .092, [half * 2, .032, .078], SLAT[i % 3]);
  for (let i = 0; i < 3; i++) box(0, .575 + i * .115, -.235 - i * .026, [half * 2, .09, .028], SLAT[(i + 1) % 3], -.22);
  for (const s of [-1, 1]) {
    const x = s * (half - .16);
    box(x, .42, .01, [.045, .045, .46], IRON);
    box(x, .205, .19, [.045, .43, .045], IRON, .1); box(x, .205, -.18, [.045, .43, .045], IRON, -.1);
    box(x, .66, -.265, [.04, .5, .035], IRON, -.22);
    box(x, .645, .0, [.05, .03, .44], IRON); box(x, .54, .2, [.035, .2, .035], IRON);
  }
}
// two bins side by side: general waste and recycling
export function bins(box) {
  for (const [s, col] of [[-1, STEEL], [1, BLUE]]) {
    const x = s * .25;
    box(x, .45, 0, [.42, .78, .4], STEEL); box(x, .42, .203, [.34, .5, .008], col);
    box(x, .74, .203, [.24, .1, .01], DARK); box(x, .87, 0, [.45, .05, .43], IRON); box(x, .03, 0, [.38, .06, .36], IRON);
  }
}
// notice board: two posts, framed panel with a map field and text lines, small roof
export function board(box) {
  for (const s of [-1, 1]) box(s * .7, 1.0, 0, [.09, 2.0, .09], FRAME);
  box(0, 1.35, 0, [1.36, .95, .06], FRAME); box(0, 1.3, .034, [1.24, .72, .008], PAPER);
  box(0, 1.72, .036, [1.24, .12, .01], LEAF); box(-.27, 1.27, .04, [.58, .52, .006], MAP);
  for (let i = 0; i < 5; i++) box(.34, 1.46 - i * .09, .04, [i % 2 ? .36 : .44, .022, .006], IRON);
  box(0, 2.0, .1, [1.75, .04, .3], FRAME, .3); box(0, 2.0, -.1, [1.75, .04, .3], FRAME, -.3);
}
