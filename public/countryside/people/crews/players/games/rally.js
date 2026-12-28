// Games over a net: tennis and badminton for two or four, jokgu (foot volleyball, four a side) and volleyball. One loop is one rally: the serve, the hits one
// after another, the ball that falls, and the ball on its way back to the one who serves.
//   Jokgu: three touches a side with the foot, the head or the knee, and the ball may bounce once between two of them; net 1.05 m (rules of the Korean Jokgu
//     Association in the edition of 6 February 2021, as quoted by a club, m.cafe.daum.net/yesangun/MYG6/27).
//   Volleyball: three touches, no bounce (FIVB rule 9). Tennis and badminton: ITF rules 16 to 24, BWF laws 9 to 13; morning clubs play doubles.
//   ESTIMATED: who stands where, the seconds between two hits.
// The net is at a = 0; side 0 plays at a < 0, side 1 at a > 0. Places of side 1 are told as if it were side 0 and turned round.
import { hash } from '../../../../../nature/kit.js';
import { pathOf } from '../../../sport/play.js';
import { beats, clamp, meet, relax, toward } from '../script.js';

const { PI } = Math;
const GROUND = 0;

/**
 * hits: BEATS times [side, who, a, b, act, path, height], or for a ball on the ground { ball: [a, b], path }. a, b: where the body stands, in the frame of its side
 * homes: where the players of a side stand otherwise
 */
function rally({ hits, homes, beat, fast, roles, name, radius, ready, seed, cycle = beat, end, side }) {
  const count = homes.length;
  const turn = (s, [a, b]) => (s ? [-a, -b] : [a, b]);
  const holder = hits.map(h => (h.ball ? -1 : h[0] * count + h[1]));
  const inside = ([a, b]) => [clamp(a, -end, end), clamp(b, -side, side)];
  const ways = [0, 1].flatMap(s => homes.map((home, i) => beats(k => {
    const h = hits[k];
    if (holder[k] === s * count + i) return inside(turn(s, [h[2], h[3]]));
    return inside(turn(s, [home[0] + .5 * (hash(seed, i + s * 9, k) - .5), home[1] + .5 * (hash(seed, k, i + s * 9) - .5)]));
  })));
  relax(ways, fast * beat, (i, k) => holder[k] === i, 1.2);
  const across = s => (s ? -PI / 2 : PI / 2); // looks to the net
  const body = k => ways[holder[k]][k];
  const looks = beats(k => {
    if (holder[k] < 0) return 0;
    const s = hits[k][0];
    const same = holder[(k + 1) % 12];
    // the last touch goes over the net, the others to the next one of the same side; nobody turns away from the net altogether
    const aim = same >= 0 && Math.floor(same / count) === s ? toward(body(k), ways[same][(k + 1) % 12]) : across(s);
    const off = ((aim - across(s) + 3 * PI) % (2 * PI)) - PI;
    return across(s) + clamp(off, -1.1, 1.1);
  });
  const at = beats(k => (holder[k] < 0 ? [...hits[k].ball, radius + (hits[k].up || GROUND)] : meet(body(k), looks[k], hits[k][4])));
  const path = beats(k => (holder[k] < 0 ? pathOf(hits[k].path || 'fly', hits[k].high || 0) : pathOf(hits[k][5], hits[k][6] || 0)));
  const people = ways.map((w, i) => ({
    role: roles[i % roles.length], side: Math.floor(i / count), at: w, cycle,
    yaw: beats(k => (holder[k] === i ? looks[k] : toward(w[k], at[k]))),
    act: beats(k => (holder[k] === i ? hits[k][4] : ready)),
  }));
  return { beat, people, balls: [{ name, at, path }], still: [] };
}

/** One who gets the ball back to serve holds it before the body */
const held = (a, b, extra) => ({ ball: [a, b], up: 1.05, ...extra });

const pairs = (seed, women) => [0, 1, 2, 3].map(i => (hash(seed, i, 21) < women ? 'racketWoman' : 'racketMan'));

export function tennis({ long, wide, seed, end, side }) {
  const L = long / 2;
  const w = wide / 10.97;
  const four = hash(seed, 22) < .75;
  const homes = four ? [[-L - .3, 1.6 * w], [-3.2, -2.1 * w]] : [[-L - .3, .4]];
  const partner = four ? 1 : 0;
  const deep = (s, i, b, act, high = 1.1) => [s, i, -L - .3, b * w, act, 'bounce', high];
  const hits = [
    [0, 0, -L - .4, 1.1 * w, 'overhead', 'bounce', .7], deep(1, 0, 2.2, 'forehand'), deep(0, 0, 2.4, 'forehand'), deep(1, 0, .9, 'backhand'),
    deep(0, 0, 1.2, 'backhand', 1.2), four ? [1, 0, -L - .3, 1.6 * w, 'forehand', 'fly', 1.2] : deep(1, 0, 1.6, 'forehand', 1.2), [0, partner, four ? -3 : -L - .1, (four ? -1.3 : .8) * w, 'forehand', 'bounce', four ? 1 : 1.2],
    { ball: [Math.min(end - .3, L + 2.6), 1.8 * w], path: 'fly' }, { ball: [Math.min(end - .3, L + 3.2), 2 * w], path: 'gone' }, { ball: [0, 0], path: 'gone' }, { ball: [0, 0], path: 'gone' },
    held(-L - .15, 1.3 * w, { path: 'fly', high: .5 }),
  ];
  return rally({ hits, homes, beat: 1.5, cycle: 1.3, fast: 3.6, roles: four ? pairs(seed, .4) : pairs(seed, .3).slice(0, 2), name: 'tennisBall', radius: .033, ready: 'racketReady', seed, end, side });
}

export function badminton({ long, wide, seed, end, side }) {
  const L = long / 2;
  const w = wide / 6.1;
  const homes = [[-L * .42, 1.2 * w], [-L * .5, -1.3 * w]];
  const far = (s, i, a, b, act, high) => [s, i, -L * a, b * w, act, 'fly', high];
  const hits = [
    far(0, 0, .36, .9, 'forehand', 2), far(1, 1, .72, -1.4, 'overhead', 1.6), far(0, 1, .7, -1.2, 'forehand', 3), far(1, 0, .78, 1.3, 'overhead', .9),
    far(0, 0, .5, 1.4, 'backhand', 2.6), far(1, 1, .8, -1.1, 'overhead', 1.4), far(0, 1, .76, -1.5, 'overhead', 1.6), far(1, 0, .6, 1, 'forehand', 2.8),
    far(0, 0, .74, .8, 'overhead', 1), { ball: [L * .62, -1.6 * w], path: 'fly' }, { ball: [L * .62, -1.6 * w], path: 'gone' }, held(-L * .3, .9 * w, { path: 'fly' }),
  ];
  return rally({ hits, homes, beat: 1.2, cycle: 1.1, fast: 2.8, roles: pairs(seed, .5), name: 'shuttle', radius: .032, ready: 'racketReady', seed, end, side });
}

/** Four a side: two behind who receive, one who sets the ball up and one who kicks it over */
export function jokgu({ long, wide, seed, roles, end, side }) {
  const L = long / 2;
  const w = wide / 6.5;
  const homes = [[-L * .86, 1.7 * w], [-L * .86, -1.7 * w], [-L * .4, 1.1 * w], [-L * .36, -1.3 * w]];
  const attack = (s, i, b) => [[s, i, -L * .95, b * w, 'lift', 'fly', 2.2], [s, 2, -L * .42, .8 * w, 'lift', 'bounce', 2.4], [s, 3, -1.75, -.9 * w, 'highKick', 'bounce', .9]];
  const hits = [
    [0, 0, -L - .9, 1.2 * w, 'kick', 'bounce', 1.9], ...attack(1, 1, -1.2), ...attack(0, 0, 1.3), ...attack(1, 0, 1.5),
    { ball: [-Math.min(end - .3, L + 1.2), -.6 * w], path: 'fly' }, [0, 0, -L - .6, .8 * w, 'gather', 'fly', .3],
  ];
  return rally({ hits, homes, beat: 1.5, cycle: 1.35, fast: 3, roles: [...Array(4).fill(roles[0]), ...Array(4).fill(roles[1])], name: 'jokguBall', radius: .105, ready: 'footReady', seed, end, side });
}

/** beach: two a side, in the hall and on school courts six */
export function volleyball({ long, wide, seed, roles, end, side, beach = false }) {
  const L = long / 2;
  const w = wide / 9;
  const six = [[-L * .8, 3 * w], [-L * .84, 0], [-L * .8, -3 * w], [-2.4, 2.7 * w], [-1.7, .1], [-2.4, -2.7 * w]];
  const homes = beach ? [[-L * .7, 1.9 * w], [-L * .7, -1.9 * w]] : six;
  const [set, hit] = beach ? [1, 0] : [4, 3];
  const attack = (s, i, b) => [[s, i, -L * .82, b * w, 'dig', 'fly', 2.4], [s, set, beach ? -2.6 : -1.7, (beach ? -.8 : .1) * w, 'setUp', 'fly', 2], [s, hit, -1.25, (beach ? 1.4 : 2.3) * w, 'spike', 'fly', 1.4]];
  const hits = [
    [0, 0, -L - .8, 2 * w, 'serveHand', 'fly', 1.7], ...attack(1, beach ? 0 : 1, .4), ...attack(0, beach ? 0 : 2, beach ? 1 : -2.4), ...attack(1, 0, beach ? 1.6 : 2.4),
    { ball: [-L * .7, .8 * w], path: 'fly', high: .2 }, held(-L - .4, 1.8 * w, { path: 'fly', high: .4 }),
  ];
  return rally({ hits, homes, beat: 1.4, cycle: 1.3, fast: 3.6, roles: [...Array(homes.length).fill(roles[0]), ...Array(homes.length).fill(roles[1])], name: 'volleyball', radius: .105, ready: 'hoopReady', seed, end, side });
}

