// Visitors and guests of the temple stay, on bones of the mesh of the monks (monks.js): no draw call of their own, and nothing in the street crowd, which would think
// for each of them in every frame. They come in by the way from the gate, stand, look, bow before the hall, sit on the platform, and leave again.
// Sources: guests of the temple stay arrive in the afternoon and leave around noon of the next day, walk in the yard in the clothes of the temple and join the
//   services (Woljeongsa, Magoksa); more people come at weekends, in the weeks of the lanterns and of the autumn leaves.
// ESTIMATED: how many there are, their ages, how long they stay at a place.
import { hash } from '../../nature/kit.js';
import { isRestDay } from '../../lib/kr-holidays.js';
import { gateAt } from '../day.js';
import { SWEEP } from './crew.js';
import { bend, routeOf } from './walker.js';

const VISITORS = [7, 3]; // places in the mesh: usual, weak phone
const GUESTS = [3, 2];
const NEAR = 25; // metres from the player within which nobody appears or is gone
const PAUSE = [4, 9]; // seconds at a place: at least, and up to so many more
const LINGER = 40; // seconds
const [BOW, LOOK] = [2.6, 3];
const BUSY = [.35, .35, .5, .7, .85, .55, .5, .6, .6, 1, .9, .4]; // by month, of a day off
const HOURS = [[8, .3], [10, .8], [16, 1], [18, .5]]; // until this hour that share

/** How many visitors and guests are shown. Pure */
export function folkCount(place, t, { low = false, wet = false, off = isRestDay(t.ms) } = {}) {
  const [visiting, stay] = [VISITORS[+low], GUESTS[+low]];
  const most = visiting + 2;
  const gate = gateAt(place, t.hour, t.winter);
  const [, hour] = HOURS.find(([h]) => t.hour < h) || [0, .2];
  const lively = t.birthday ? 1 : t.lanterns ? .9 : BUSY[t.month - 1];
  const visitors = gate === 'open' && t.hour >= 6 ? Math.round(most * lively * hour * (off || t.birthday ? 1 : .45) * (wet || t.snow ? .4 : 1)) : 0;
  const staying = t.hour >= place.day.round + .3 && t.hour < place.day.out - .5 && !(t.hour > 12 && t.hour < 14.5);
  const guests = staying ? Math.min(stay, Math.round((off ? 3 : 1.5) * (low ? .7 : 1))) : 0;
  return { visitors: Math.min(visitors, visiting), guests };
}

/** One visitor. Moved like a walker of walker.js, but freely over the yard */
function visitor(i, guest, draw) {
  return {
    i, guest, on: false, out: false, late: 0, sits: false, level: 0,
    x: 0, z: 0, face: 0, want: 0, step: 0, going: false, there: true, speed: .85 + .25 * draw(5),
    gx: 0, gz: 0, at: null, left: 0, gest: '', rest: 0, long: 1,
    get seen() { return this.on; },
    move(dt) {
      if (this.rest > 0 && (this.rest -= dt) <= 0) this.gest = '';
      if (!this.going) return;
      const [dx, dz] = [this.gx - this.x, this.gz - this.z];
      const d = Math.hypot(dx, dz);
      const go = this.speed * dt;
      if (d <= go) { this.x = this.gx; this.z = this.gz; this.going = false; this.arrive?.(this); return; }
      this.x += dx / d * go;
      this.z += dz / d * go;
      this.step += go;
      this.want = Math.atan2(dx, dz);
    },
    turn(dt) { this.face += bend(this.want - this.face) * Math.min(1, dt * 6); },
    go(x, z) { this.gx = x; this.gz = z; this.going = true; this.gest = ''; this.rest = 0; },
    act(gest, seconds) { this.gest = gest; this.rest = this.long = seconds; },
  };
}

export function createFolk(K, place, { low }) {
  const gate = routeOf(place, 'gate');
  const draw = i => k => hash(place.pieces[0].seed + k, i, 71);
  const list = gate ? Array.from({ length: VISITORS[+low] + GUESTS[+low] }, (_, i) => visitor(i, i >= VISITORS[+low], draw(i))) : [];
  // the first stretches of the yard are left to those who sweep them
  const spots = place.pieces.filter(p => ((p.role === 'burner' || p.role === 'spring' || p.role === 'lanterns' || p.role === 'board')) || (p.role === 'sweep' && p.n >= SWEEP));
  const bench = place.pieces.find(p => p.role === 'bench');
  const from = { x: 0, z: 0 };
  const exit = { x: 0, z: 0 };
  if (bench && list.length && draw(0)(4) < .5) list[0].sits = true; // the figure is made for the bench and stays there
  let looks = 0; // the pieces of the yard may be built a little after the visit has begun

  /** Whether one can walk straight there */
  function clear(a, x, z) {
    const { collider } = K.G().streamer;
    const n = Math.ceil(Math.hypot(x - a.x, z - a.z) / .8);
    for (let i = 1; i <= n; i++) {
      from.x = a.x + (x - a.x) * i / n;
      from.z = a.z + (z - a.z) * i / n;
      if (collider.hits(from, .35)) return false;
    }
    return true;
  }
  const away = q => { const P = K.G().st.pos; return Math.hypot(q.x - P.x, q.z - P.z) > NEAR; };
  /** What somebody does at the place where they have just come */
  function arrive(q) {
    q.left = PAUSE[0] + PAUSE[1] * Math.random();
    if (!q.at) return;
    q.want = Math.atan2(q.at.x - q.x, q.at.z - q.z);
    if (q.at.role === 'burner') q.act('bow', BOW);
    else if (q.at.role === 'lanterns' || q.at.role === 'sweep') q.act(Math.random() < .4 ? 'photo' : 'look', LOOK);
  }
  /** One try at a time: a way that is not free is left for the next look */
  function onward(q) {
    q.left = .4;
    const p = spots[Math.floor(Math.random() * spots.length)];
    if (!p || p === q.at || (!p.spot && p.role !== 'sweep')) return;
    const a = Math.random() * 2 * Math.PI;
    const [x, z] = [p.x + Math.sin(a) * (p.r + .5), p.z + Math.cos(a) * (p.r + .5)];
    if (!clear(q, x, z)) return;
    q.at = p;
    q.go(x, z);
  }
  function join(q) {
    const d = draw(q.i);
    gate.at(gate.length * (!looks ? .3 + .7 * d(1) : d(1)), from);
    if (q.sits && !bench.spot) return;
    if (q.sits) {
      const [x, z] = bench.spot.point(-.45, .08);
      [q.x, q.z, q.want, q.level] = [x, z, bench.spot.yaw, bench.spot.y];
    } else [q.x, q.z, q.want] = [from.x, from.z, from.yaw];
    if (looks > (q.sits ? 20 : 0) && !away(q)) return;
    q.face = q.want;
    q.on = true;
    q.out = false;
    q.late = 0;
    q.going = false;
    q.at = null;
    q.arrive = arrive;
    q.gest = '';
    q.left = 1 + 5 * d(7);
  }
  /** Out by the way to the gate, as far along it as one can walk straight. Gone when far enough from the player, at the latest after LINGER */
  function depart(q) {
    q.late += .5;
    if (away(q) || q.late > LINGER) { q.on = q.going = false; return; }
    if (q.sits || (q.out && q.going)) return;
    q.out = true;
    gate.at(gate.length * (q.late * 2 % 5) / 5, exit);
    if (!clear(q, exit.x, exit.z)) return;
    q.at = null;
    q.go(exit.x, exit.z);
  }
  return {
    list,
    get count() { let n = 0; for (const q of list) n += q.on; return n; },
    /** Twice a second */
    tick(t, wet) {
      if (!gate) return;
      const { visitors, guests } = folkCount(place, t, { low, wet });
      const first = VISITORS[+low];
      for (const q of list) {
        const wanted = q.guest ? q.i - first < guests : q.i < visitors;
        if (wanted && !q.on) join(q);
        else if (!wanted && q.on) depart(q);
        else if (q.on && !q.sits && !q.going && (q.left -= .5) < 0) onward(q);
      }
      looks++;
    },
    /** Those who can hear the great bell turn to it and bow once */
    listen(x, z) {
      for (const q of list) if (q.on && !q.going && !q.sits) { q.want = Math.atan2(x - q.x, z - q.z); q.act('bow', BOW); }
    },
  };
}
