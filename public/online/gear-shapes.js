// The things of gear.js, drawn with the other player who uses them: the same shapes as under the player themselves (visit/east/*/build.js).
// Fetched the first time somebody near by rides one. One mesh, one draw call for each player.
import { shapes, puppet } from '../visit/rig.js';

const { sin, cos, atan, atan2, hypot, PI } = Math, SEAT = 1.15;          // from the hips under a wing down to the feet
let seatIn = null;
const tilt = e => atan2(-e.vy, hypot(e.vx, e.vz) || 1);
// parts: bones. make(T): the shapes. put(R, e, a, t): where they are, seen from the feet of the player
const KINDS = {
  ski: {
    parts: 4, make: async T => { const B = await import('../visit/east/ski/build.js'); B.ski(T, 0, 0x2f6fc4); B.ski(T, 1, 0x2f6fc4); B.pole(T, 2); B.pole(T, 3); },
    put(R, e, a) {
      const c = cos(e.yaw), s = sin(e.yaw), V = a.plough * .3 - a.down * .5, rx = a.air > .5 ? -.15 : -e.slope;
      R.put(0, c * .12, .04, -s * .12, e.yaw - V, rx, a.lean * .6); R.put(1, -c * .12, .04, s * .12, e.yaw + V, rx, a.lean * .6);
      // the poles hang from the wrists as the body stood when it was drawn last
      const w = wrists(e), m = e.root.matrixWorld.elements; w.forEach((o, i) => { if (!o) return R.hide(2 + i); const q = o.matrixWorld.elements; R.put(2 + i, q[12] - m[12], q[13] - m[13] - .03, q[14] - m[14], e.yaw, .85 + .4 * a.tuck, (i ? -1 : 1) * .12); });
    },
  },
  snowboard: {
    parts: 1, make: async T => (await import('../visit/east/ski/build.js')).snowboard(T, 0, 0xd8862c),
    put(R, e, a) { const t = a.plough * 1.25; R.put(0, 0, .04, 0, e.yaw + t, (a.air > .5 ? -.15 : -e.slope) * cos(t), a.lean * .5); },
  },
  // between the chairs that are drawn here, because their lift runs faster just now
  chair: { parts: 1, make: async T => { const [B, P] = await Promise.all([import('../visit/east/ski/build.js'), import('../visit/east/ski/plan.js')]); B.chair(T, 0, P.LIFT.chair_lift.hang); }, put(R, e, a) { const k = (a.seat - 1.5) * .56; R.put(0, cos(e.yaw) * k, .46, -sin(e.yaw) * k, e.yaw); } },
  gondola: { parts: 1, make: async T => { const [B, P] = await Promise.all([import('../visit/east/ski/build.js'), import('../visit/east/ski/plan.js')]); B.cabin(T, 0, P.LIFT.gondola.hang); seatIn = n => P.seatAt(P.LIFT.gondola, n); },
    put(R, e, a) { const q = seatIn(a.seat), y = e.yaw - q.turn, c = cos(y), s = sin(y); R.put(0, c * q.side - s * q.along, -.1, -s * q.side - c * q.along, y); } },
  surfboard: {
    parts: 1, make: async T => (await import('../visit/east/surf/build.js')).board(T, 0),
    put(R, e) { const d = e.act.do, fwd = d === 'tread' ? 1.8 : d === 'crawl' || d === 'fly' ? .3 : 0, y = d === 'tread' ? 1.33 : d === 'snowboard' ? -.07 : d === 'hands_lap' ? .25 : -.09; R.put(0, sin(e.yaw) * fwd, y, cos(e.yaw) * fwd, e.yaw, 0, d === 'snowboard' ? e.gearArg.lean * .5 : 0); },
  },
  sled: { parts: 1, make: async T => (await import('../visit/east/snowfest/build.js')).sled(T, 0, 0x2f6fc4), put(R, e) { R.put(0, 0, -.06, 0, e.yaw, tilt(e)); } },
  wing: { parts: 2, make: async T => { const B = await import('../visit/east/para/build.js'); B.wing(T, 0, 0x2f6fc4, 0xf4f1e6); B.pilot(T, 1); }, put(R, e, a) { over(R, e, a, .06, .45); } },
  chute: { parts: 2, make: async T => { const B = await import('../visit/east/dive/build.js'); B.canopy(T, 0); B.mate(T, 1); }, put(R, e, a) { over(R, e, a, .05, .5); } },
  fall: { parts: 1, make: async T => (await import('../visit/east/dive/build.js')).fall(T, 0), put(R, e) { R.put(0, 0, .08, 0, e.yaw); } },
  plane: { parts: 2, make: async T => { const B = await import('../visit/east/dive/build.js'); B.plane(T, 0); B.prop(T, 1); }, put(R, e, a, t) { const p = tilt(e); R.put(0, 0, .65, 0, e.yaw, p, a.lean); R.put(1, 0, .65, 0, e.yaw, p, a.lean + t * 31 % (2 * PI)); } },
  pulley: { parts: 1, make: async T => { const [B, P] = await Promise.all([import('../visit/east/zip/build.js'), import('../visit/east/zip/plan.js')]); B.pulley(T, 0, P.LINE.hang); }, put(R, e) { R.put(0, sin(e.yaw) * .3, 1.75, cos(e.yaw) * .3, e.yaw, tilt(e)); } },
  moonboat: { parts: 1, make: async T => (await import('../visit/east/moonbridge/index.js')).hull(T, 0, 1), put(R, e) { R.put(0, sin(e.yaw) * .25, -.12, cos(e.yaw) * .25, e.yaw); } },
};
function over(R, e, a, back, low) { R.put(0, 0, SEAT + .25, 0, e.yaw, back, -a.lean * .8); R.put(1, 0, SEAT - low, 0, e.yaw, 0, -a.lean * .5); }
function wrists(e) { const o = e.av?.obj; if (e.gearOf !== o) { e.gearOf = o; e.wrists = ['WristL', 'WristR'].map(n => o?.getObjectByName(n) || null); } return e.wrists || [null, null]; }

export function createGear({ THREE, seen = () => {}, heightAt }) {
  const shapesOf = new Map();
  function shape(is) {
    let s = shapesOf.get(is); if (s) return s; s = { geo: null }; shapesOf.set(is, s); const T = shapes(THREE);
    KINDS[is].make(T).then(() => { s.geo = T.finish(false); }).catch(e => { console.warn('[gear]', is, e); }); return s;
  }
  function off(e) { const g = e.gear; if (!g) return; e.gear = null; g.R.mesh.removeFromParent(); g.R.free(); g.R.mat.dispose(); }
  return {
    off, KINDS,
    /** After the body has been stepped. own: the sight draws the thing itself */
    step(e, dt, own) {
      const is = e.act.gear, K = KINDS[is]; if (e.gear && e.gear.is !== is) off(e); if (!K) return;
      if (own) { if (e.gear) e.gear.R.mesh.visible = false; return; }
      let g = e.gear; if (!g) { const s = shape(is); if (!s.geo) return; const R = puppet(THREE, { finish: () => s.geo }, K.parts, { name: 'mp-gear', x: 0, y: 0, z: 0, reach: 14 }); R.mesh.castShadow = false; seen(R.mesh); e.root.add(R.mesh); g = e.gear = { is, R, t: 0 }; }
      g.R.mesh.visible = true; g.t += dt;
      if (is === 'ski' || is === 'snowboard') { const p = e.root.position, dx = sin(e.yaw) * 1.6, dz = cos(e.yaw) * 1.6, s = atan((heightAt(p.x + dx, p.z + dz) - heightAt(p.x - dx, p.z - dz)) / 3.2); e.slope = Number.isFinite(e.slope) ? e.slope + (s - e.slope) * Math.min(1, dt * 12) : s; }
      K.put(g.R, e, e.gearArg, g.t); g.R.flush();
    },
  };
}
