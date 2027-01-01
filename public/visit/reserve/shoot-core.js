// Target practice at the reserve training centre: the sway of the hands, the paper target and how a group is judged. No page, no THREE.
// Published reports name twenty lanes, targets that come forward by themselves, a monitor at each lane, a rifle held in a frame with a lock and clear
// panels between the lanes. The 25 m, the number of rounds, the rings and the pass mark are made for the game (추정).
export const LANES = 20, DIST = 25, SIGHTERS = 5, ROUNDS = 10, PASS = 60;
const { sin, hypot, max, min, floor } = Math;
/** Rings of the paper: radius in metres for ten points down to five. Outside the last ring the paper gives nothing */
export const RINGS = [.02, .04, .06, .085, .11, .14], PAPER = .46;

/** The front sight never stands still: radians to the side and up. calm 0..1, how much the breath is held */
export function sway(t, calm = 0) {
  const k = .0024 * (1 - .78 * calm);
  return [k * (sin(t * 1.13) + .5 * sin(t * 2.71 + 1) + .18 * sin(t * 7.3)), k * (sin(t * .87 + 2) + .6 * sin(t * 1.9 + .4) + .18 * sin(t * 6.1 + 1))];
}
/** Breath: held for a while it steadies the hands, held too long it shakes them. b: { air 0..1 } */
export function breathe(b, dt, held) { b.air = max(0, min(1, b.air + (held ? -dt / 6 : dt / 2.5))); return held && b.air > 0 ? min(1, b.air * 3) : 0; }
/** Points for a hole at x, y metres from the middle */
export function ring(x, y) { const d = hypot(x, y), i = RINGS.findIndex(r => d <= r); return i < 0 ? 0 : 10 - i; }
/** Widest distance between two holes, in metres */
export function spread(shots) { let w = 0; for (let i = 0; i < shots.length; i++) for (let j = 0; j < i; j++) w = max(w, hypot(shots[i].x - shots[j].x, shots[i].y - shots[j].y)); return w; }
export const middle = shots => { const n = shots.length || 1; return { x: shots.reduce((a, s) => a + s.x, 0) / n, y: shots.reduce((a, s) => a + s.y, 0) / n }; };
/** A borrowed rifle is not set for this shooter: where its group falls before the sights are moved (metres on the paper) */
export function offset(seed) { const a = (seed % 360) / 57.3, r = .045 + (floor(seed / 7) % 4) * .012; return { x: r * Math.cos(a), y: r * sin(a) }; }
export function judge(shots) {
  const score = min(100, Math.round(shots.reduce((a, s) => a + ring(s.x, s.y), 0) / ROUNDS * 10));
  return { score, pass: shots.length >= ROUNDS && score >= PASS, on: shots.filter(s => ring(s.x, s.y) > 0).length, group: spread(shots) };
}
/** The order at the line. Each step is one press; the rifle stays locked in its frame until it is loaded */
export const ORDER = [
  ['gear', '헬멧과 귀마개를 쓰세요', '착용하기'],
  ['frame', '총이 고정틀에 잠겨 있는지 확인하세요', '잠금 확인'],
  ['load', '통제관 구령에 따라 탄창을 끼우세요', '탄창 끼우기'],
];
