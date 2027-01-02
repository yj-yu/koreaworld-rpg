// Surfing at a beach break: the day, the swell, how a wave shoals, breaks and peels over a sloping sand bed, and what a board does on it.
// No page and no drawing here: the test (tests/visit-east-surf.mjs) runs these rules alone.
//   u: metres out to sea from the waterline, v: metres along the shore. Waves come in along -u.
// REAL: the beach (Jukdo, Hyeonnam-myeon, Yangyang) and its place; board and suit rental 30,000 won and shops open from 9 (listing of a
//   surf shop between Jukdo and Ingu beach, read 2026-12); shallow water speed of a wave sqrt(g d); a wave breaks at about 0.78 of the depth.
// ESTIMATES: the slope of the bed, the mean wave height of each month and its period (no buoy record is used; the live wave height of the
//   weather takes its place when there is one), how fast the break peels along the crest, paddling speed, every limit of the board.
export const SITE = { name: '죽도해변', at: [37.9754, 128.7602] };
export const RENT = 30000, OPEN = 9, CLOSE = 18;
export const G = 9.81, SLOPE = 1 / 40, BREAK = .78, PERIOD = 7, FAR = 170, WIDE = 110, PEEL = 4.2;
/** mean significant wave height off Yangyang by month, metres: high in the north-east swell of autumn and winter, low in summer */
export const MONTH_H = [1.2, 1.1, 1.0, .8, .6, .5, .6, .7, 1.0, 1.1, 1.2, 1.2];
export const FLAT = .3, BIG = 2.2;
// The wave is sampled in sections alongshore. The playing width ends before the mesh tapers into the open sea.
export const SPAN = 16, SECTIONS = 16;
export function profile(d) { const L = d < 0 ? 3.2 : 9; return abs(d) < L ? cos(d / L * PI / 2) ** 2 : 0; }
export const BOARD = { paddle: 1.4, turn: 1.3, catch: 1.0, trimMax: 1.0, trimProne: .35, trim: 1.6, pop: .7, wash: 2.6, shallow: .3, long: 2.7 };
const { sqrt, min, max, abs, sin, cos, PI, hypot, tan } = Math;

/** the height of the swell today. live: metres from the weather when it is live, else the month's mean with a little of the day in it */
export const swell = (month, dayN = 0, live = null) => (live > 0 ? live : MONTH_H[(month + 11) % 12] * (.8 + .4 * (((dayN * 7919) % 13) / 12)));
/** 'closed' outside the hours and in a storm, 'flat' when nothing breaks, 'big' when it is over the head of a learner, else 'on' */
export function state(hour, H, storm) { return hour < OPEN || hour >= CLOSE || storm ? 'closed' : H < FLAT ? 'flat' : H > BIG ? 'big' : 'on'; }
export const depth = u => max(0, u) * SLOPE;
/** how fast a crest travels over the bed at u */
export const speed = u => sqrt(G * max(.35, depth(u)));
/** the height of an unbroken wave of deep height h at u: it grows a little as the water shoals (Green's law from the outer edge) */
export const shoal = (h, u) => h * min(1.4, (depth(FAR) / max(.2, depth(u))) ** .25);
/** where a wave of deep height h breaks: the first u at which it is higher than BREAK times the depth */
export function breakAt(h) { let u = FAR; while (u > 1 && shoal(h, u) < BREAK * depth(u)) u -= .5; return u; }

/** The waves of one stretch of shore. H: deep height today. A new crest every PERIOD seconds, each a little different, some in sets. */
export function createSea(H, seed = 1) {
  let n = seed * 97 + 3, clock = PERIOD; const rnd = () => { n = (n * 1103515245 + 12345) % 2147483648; return n / 2147483648; };
  const sea = {
    H, t: 0, waves: [], count: 0,
    step(dt) {
      sea.t += dt; clock += dt;
      if (clock >= PERIOD) { clock -= PERIOD; const set = sea.count % 6 >= 3; sea.waves.push({ id: ++sea.count, u: FAR, was: FAR, h: H * (set ? 1.05 + .25 * rnd() : .6 + .35 * rnd()), peak: (rnd() * 2 - 1) * WIDE * .5, tb: -1, all: false, hb: 0 }); }
      for (const w of sea.waves) {
        w.was = w.u; w.u -= speed(w.u) * dt;
        if (w.tb < 0) { if (shoal(w.h, w.u) >= BREAK * depth(w.u)) { w.tb = 0; w.hb = shoal(w.h, w.u); w.ub = w.u; } }
        else { w.tb += dt; if (!w.all && (PEEL * w.tb > WIDE * 1.6 || w.u < w.ub * .55)) w.all = true; }
      }
      while (sea.waves.length && sea.waves[0].u < 1.5) sea.waves.shift();
    },
    /** has the wave broken at v yet */
    broken: (w, v) => w.tb >= 0 && (w.all || abs(v - w.peak) < PEEL * w.tb + 2),
    /** height of the crest at v: the unbroken wave is highest at its peak, the broken one is a bore that the shallows wear down */
    high(w, v) { const lean = 1 - .3 * min(1, abs(v - w.peak) / 90); return sea.broken(w, v) ? min(w.hb * .55 * lean, depth(w.u) * .9 + .1) : shoal(w.h, w.u) * lean; },
    /** height at the join of two sections, fading where the wave first comes into view */
    crest(w, i) {
      const v = (i - SECTIONS / 2) * SPAN;
      return sea.high(w, v) * min(1, max(0, (SECTIONS * SPAN / 2 - abs(v)) / SPAN)) * min(1, (FAR - w.u) / 25);
    },
    /** The board follows the same surface as the mesh. Each crest is a hump, steep in front and long behind. */
    lift(u, v) {
      const q = v / SPAN + SECTIONS / 2, i = Math.floor(q), k = q - i; let y = 0;
      for (const w of sea.waves) { const h = profile(u - w.u); if (h) y += h * ((1 - k) * sea.crest(w, i) + k * sea.crest(w, i + 1)); }
      return y;
    },
    /** the crest that is next to reach u from the sea */
    next(u) { let b = null; for (const w of sea.waves) if (w.u > u && (!b || w.u < b.u)) b = w; return b; },
  };
  return sea;
}

/** Somebody on a board. heading a: 0 looks out to sea, PI to the shore. mode: 'paddle', 'ride', 'swim' (washed off), 'out' (in the shallows) */
export function createSurfer(sea, u, v, B = BOARD) {
  const s = {
    u, v, a: 0, sp: 0, mode: 'paddle', wave: null, stand: 0, trim: 0, t: 0, push: 0, rides: 0, best: null, ride: null, note: '', wash: 0,
    get standing() { return s.mode === 'ride' && s.stand >= 1; },
    /** steer: 1 left of the way one looks, -1 right; go: 1 paddle, -1 hold back; up: stand up (on a wave) */
    step(dt, steer = 0, go = 0, up = false) {
      s.t += dt; s.note = '';
      if (s.mode === 'out') return;
      if (s.mode === 'swim') { s.wash -= dt; s.u = max(4, s.u - 1.2 * dt); if (s.wash <= 0) { s.mode = 'paddle'; s.sp = 0; } return edge(); }
      if (s.mode === 'paddle') {
        s.a += steer * B.turn * dt; const want = go > 0 ? B.paddle : 0; s.sp += max(-dt * 1.2, min(dt * 1.2, want - s.sp)); s.push *= max(0, 1 - dt * 1.5);
        s.u += (cos(s.a) * s.sp - s.push) * dt; s.v += -sin(s.a) * s.sp * dt;
        for (const w of sea.waves) if (w.was > s.u && w.u <= s.u && abs(s.v) < WIDE * 1.5) meet(w);
        return edge();
      }
      // on a wave: carried in front of the crest at its speed, sliding along it by the trim of the board
      const w = s.wave, foam = sea.broken(w, s.v);
      // The white water hits the board at its incoming angle, before it limits the next turn to .3 radians.
      if (foam && !s.ride.foam) { s.ride.foam = true; if (s.standing && abs(s.trim) > .5) return fall('foam'); }
      const most = s.stand >= 1 ? (foam ? .3 : B.trimMax) : B.trimProne;
      if (up && s.stand === 0) s.stand = 1e-3; if (s.stand > 0 && s.stand < 1) s.stand = min(1, s.stand + dt / B.pop);
      s.trim = max(-most, min(most, s.trim + steer * B.trim * dt)); if (!steer) s.trim *= max(0, 1 - dt * .8);
      // Settle onto the face over one pop-up, preserving the board's position and heading at the catch.
      const r = s.ride, f = min(1, (r.t + dt) / B.pop), k = 1 - f * f * (3 - 2 * f);
      const u = w.u - 1.6 + k * r.takeoff, along = speed(w.u) * tan(s.trim) * (s.stand >= 1 ? 1.5 : 1);
      // A shoreward ride can reach the end of the playable beach. Count
      // the board's actual displacement, including the last partial step.
      const oldU = s.u, oldV = s.v;
      s.u = u; s.v += along * dt; s.a = PI + s.trim + k * r.heading;
      edge();
      s.sp = dt > 0 ? hypot(s.u - oldU, s.v - oldV) / dt : 0;
      r.t += dt; r.far += s.sp * dt; if (!foam) r.clean += dt; if (s.stand >= 1) r.stood += dt;
      // the foam takes a standing rider who is still across the wave; a wave that is not steep any more lets the board go; it is spent in the shallows
      if (!foam && sea.high(w, s.v) < .4 * BREAK * depth(s.u) || sea.high(w, s.v) < .12 || !sea.waves.includes(w)) return end('shoulder');
      if (depth(s.u) < B.shallow) return end('beach');
    },
  };
  function meet(w) {
    const toShore = -cos(s.a), foam = sea.broken(w, s.v), h = sea.high(w, s.v), steep = h >= .6 * BREAK * depth(s.u);
    if (toShore > .6 && h > .2 && (foam ? s.sp >= B.catch * .5 : steep && s.sp >= B.catch)) {
      s.mode = 'ride'; s.wave = w; s.stand = 0; s.trim = 0;
      s.ride = { t: 0, far: 0, clean: 0, stood: 0, foam, h, takeoff: s.u - w.u + 1.6, heading: Math.atan2(-sin(s.a), toShore) };
      s.note = 'caught'; return;
    }
    // a broken wave washes over whoever is in its way and carries the board back; an unbroken one only lifts
    if (foam && h > .25) { s.push = min(B.wash * min(1.5, h), .8 * speed(s.u)); s.note = 'washed'; } else if (toShore > .6 && s.sp >= B.catch * .5) s.note = steep ? 'slow' : 'early';
  }
  function fall(why) { close(why); s.mode = 'swim'; s.wash = 3; s.stand = 0; s.trim = 0; s.a = 0; }
  function end(why) { close(why); s.stand = 0; s.trim = 0; s.sp = 0; if (why === 'beach') { s.mode = 'out'; } else { s.mode = 'paddle'; s.a = PI; } }
  function close(why) { const r = s.ride; r.why = why; s.rides++; if (!s.best || r.far > s.best.far) s.best = r; s.last = r; s.wave = null; s.note = why; }
  function edge() { s.v = max(-WIDE, min(WIDE, s.v)); s.u = min(FAR - 12, s.u); if (s.mode === 'paddle' && depth(s.u) < .12) s.mode = 'out'; }
  return s;
}
