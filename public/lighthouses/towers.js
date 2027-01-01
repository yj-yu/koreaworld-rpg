// The towers, one builder per form, each from the ground at y = 0 to the tip at `high`. The plinth reaches 3 m into the ground, because headlands slope.
import { GLASS, STONE, TRIM, WHITE, door, gallery, lantern, shaft, windows } from './parts.js';

const { PI } = Math;
const RED = [.70, .13, .10];
const BLUE = [.30, .48, .62];
const plinth = (S, r, n, top = .4) => shaft(S, [[-3, r * 1.02], [top, r, STONE]], n);

const FORMS = {
  /** Daejin: octagon out of a one storey octagonal house, a glazed room round it at two thirds of its height */
  observatory(S, high, a) {
    const n = 8;
    const turn = a + PI / n;
    plinth(S, 6.1, n);
    shaft(S, [[.4, 5.9], [3.7, 5.9, WHITE], [3.7, 6.25, TRIM], [4.05, 6.25, TRIM]], n, turn);
    for (let i = 1; i < n; i++) windows(S, [[2.1, 5.9 * Math.cos(PI / n)]], a + i / n * 2 * PI, { w: 1.9, h: 1.2 });
    const wall = y => 2.35 - (y - 4) * .028;
    shaft(S, [[4.05, wall(4)], [high * .60, wall(high * .60), WHITE], [high * .64, 3.7, WHITE], [high * .665, 3.7, WHITE]], n, turn);
    S.mark(0, .35);
    shaft(S, [[high * .665, 3.6], [high * .735, 3.75, GLASS]], n, turn);
    S.mark();
    shaft(S, [[high * .735, 3.95], [high * .755, 3.95, WHITE], [high * .775, wall(high * .7), WHITE], [high * .845, 1.75, WHITE]], n, turn);
    windows(S, [8, 12, 16].map(y => [y, wall(y) * Math.cos(PI / n)]), a);
    gallery(S, high * .85, 2.7, 16);
    lantern(S, high * .85, 1.5, high);
    door(S, 5.9 * Math.cos(PI / n), a, { w: 1.6, h: 2.4 });
    return 6.1;
  },
  /** Geojin: a slender white round tower */
  round(S, high, a) {
    plinth(S, 2.1, 16);
    shaft(S, [[.4, 1.75], [high * .66, 1.42, WHITE], [high * .69, 1.7, WHITE]], 16);
    windows(S, [[3.6, 1.62], [6.4, 1.53]], a);
    gallery(S, high * .70, 2.1, 16);
    lantern(S, high * .70, 1.12, high);
    door(S, 1.76, a);
    return 2.1;
  },
  /** Sokcho: the drum of the museum with a glass band and a roof terrace, the tower standing out of it */
  drum(S, high, a) {
    const n = 24;
    plinth(S, 7.1, n, .5);
    shaft(S, [[.5, 6.9], [high * .33, 6.9, WHITE]], n);
    S.mark(0, .4);
    shaft(S, [[high * .33, 6.8], [high * .43, 6.8, GLASS]], n);
    S.mark();
    shaft(S, [[high * .43, 7.0], [high * .52, 7.0, WHITE]], n);
    gallery(S, high * .53, 7.3, n, { posts: 28 });
    shaft(S, [[high * .53, 2.5], [high * .74, 2.2, WHITE], [high * .77, 2.9, WHITE]], n);
    gallery(S, high * .78, 3.5, n, { posts: 18 });
    lantern(S, high * .78, 1.7, high);
    door(S, 6.92, a, { w: 2.2, h: 2.6 });
    // the blue roof over the stairs to the door
    for (const side of [-1.7, 1.7]) S.bar([Math.sin(a) * 7 + Math.cos(a) * side, 3.2, Math.cos(a) * 7 - Math.sin(a) * side], [Math.sin(a) * 12 + Math.cos(a) * side, 2.7, Math.cos(a) * 12 - Math.sin(a) * side], .12, .12, 5, BLUE);
    return 7.1;
  },
  /** Hupo: a short white octagon */
  octagon(S, high, a) {
    const n = 8;
    const turn = a + PI / n;
    plinth(S, 2.3, n);
    shaft(S, [[.4, 1.95], [high * .60, 1.6, WHITE], [high * .64, 1.95, WHITE]], n, turn);
    windows(S, [[4.2, 1.74 * Math.cos(PI / n)]], a);
    gallery(S, high * .65, 2.3, 16);
    lantern(S, high * .65, 1.2, high);
    door(S, 1.95 * Math.cos(PI / n), a);
    return 2.3;
  },
  /** Hajodo: a white round tower of 1909 with a broad gallery on corbels, a red cap and a small porch */
  gallery(S, high, a) {
    plinth(S, 1.85, 16);
    shaft(S, [[.4, 1.72], [high * .56, 1.59, WHITE], [high * .60, 1.85, WHITE], [high * .63, 2.2, WHITE]], 16);
    windows(S, [[4.4, 1.68], [6.6, 1.64]], a + PI / 2);
    gallery(S, high * .65, 2.45, 16);
    lantern(S, high * .65, 1.3, high, { roof: RED });
    const [x, z] = [Math.sin(a) * 2.4, Math.cos(a) * 2.4];
    S.box(x, -.6, z, 1.9, 3.2, 2.1, WHITE, { yaw: a, top: TRIM });
    door(S, 3.46, a);
    return 1.85;
  },
  /** a breakwater light: round, tapered, all in the colour of its side, on a round head of concrete */
  pier(S, high, a, { lamp }) {
    const col = lamp === 'red' ? RED : WHITE;
    shaft(S, [[-7, 4.4], [.25, 4.1, STONE]], 14);
    shaft(S, [[.25, 1.45], [high * .62, 1.05, col], [high * .66, 1.4, col]], 14);
    windows(S, [[high * .4, 1.24]], a);
    gallery(S, high * .67, 1.7, 14, { col, posts: 10 });
    lantern(S, high * .67, .85, high, { roof: col, n: 8 });
    door(S, 1.47, a, { w: .8, h: 1.9 });
    return 1.45;
  },
};

/** Builds one station at the origin of S. -> radius of its foot */
export const buildTower = (S, s) => FORMS[s.form](S, s.high, PI - s.door * PI / 180, s);
