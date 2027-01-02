// The things of gear.js, drawn with the other player who uses them: the same shapes as under the player themselves (visit/east/*/build.js).
// Fetched the first time somebody near by rides one. One mesh, one draw call for each player.
import { shapes, puppet } from '../visit/rig.js';

const { sin, cos, atan, atan2, hypot, PI } = Math, SEAT = 1.15;          // from the hips under a wing down to the feet
let seatIn = null;
const tilt = e => atan2(-e.vy, hypot(e.vx, e.vz) || 1);
// parts: bones. make(T): the shapes. put(R, e, a, t): where they are, seen from the feet of the player
const moonBoat = () => import('../visit/east/moonbridge/index.js');
const tackle = () => import('../visit/east/icefish/tackle.js');
const KINDS = {
  ski: {
    parts: 4, make: async T => { const B = await import('../visit/east/ski/build.js'); B.ski(T, 0, 0x2f6fc4); B.ski(T, 1, 0x2f6fc4); B.pole(T, 2); B.pole(T, 3); },
    put(R, e) { e.gear.link.draw(R, 0, 2, -1, 0, 0, 0, e.yaw); },
  },
  snowboard: {
    parts: 1, make: async T => (await import('../visit/east/ski/build.js')).snowboard(T, 0, 0xd8862c),
    put(R, e) { e.gear.link.draw(R, -1, -1, 0, 0, 0, 0, e.yaw); },
  },
  // between the chairs that are drawn here, because their lift runs faster just now
  chair: { parts: 1, make: async T => { const [B, P] = await Promise.all([import('../visit/east/ski/build.js'), import('../visit/east/ski/plan.js')]); B.chair(T, 0, P.LIFT.chair_lift.hang); }, put(R, e, a) { const k = (a.seat - 1.5) * .56; R.put(0, cos(e.yaw) * k, .46, -sin(e.yaw) * k, e.yaw); } },
  gondola: { parts: 1, make: async T => { const [B, P] = await Promise.all([import('../visit/east/ski/build.js'), import('../visit/east/ski/plan.js')]); B.cabin(T, 0, P.LIFT.gondola.hang); seatIn = n => P.seatAt(P.LIFT.gondola, n); },
    put(R, e, a) { const q = seatIn(a.seat), y = e.yaw - q.turn, c = cos(y), s = sin(y); R.put(0, c * q.side - s * q.along, -.1, -s * q.side - c * q.along, y); } },
  surfboard: {
    parts: 1, make: async T => (await import('../visit/east/surf/build.js')).board(T, 0),
    put(R, e, a) {
      const P = e.gear.poses, d = e.act.do, ahead = P.boardAhead(d);
      R.put(0, sin(e.yaw) * ahead, .03 - P.bodyHeight(d), cos(e.yaw) * ahead, e.yaw, a.pitch, a.roll);
    },
  },
  sled: { parts: 1, make: async T => (await import('../visit/east/snowfest/build.js')).sled(T, 0, 0x2f6fc4), put(R, e) { R.put(0, 0, -.06, 0, e.yaw, tilt(e)); } },
  wing: { parts: 2, make: async T => { const B = await import('../visit/east/para/build.js'); B.wing(T, 0, 0x2f6fc4, 0xf4f1e6); B.pilot(T, 1); }, put(R, e, a) { over(R, e, a, .06, .45); } },
  chute: { parts: 2, make: async T => { const B = await import('../visit/east/dive/build.js'); B.canopy(T, 0); B.mate(T, 1); }, put(R, e, a) { over(R, e, a, .05, .5); } },
  fall: { parts: 1, make: async T => (await import('../visit/east/dive/build.js')).fall(T, 0), put(R, e) { R.put(0, 0, .08, 0, e.yaw); } },
  plane: { parts: 2, make: async T => { const B = await import('../visit/east/dive/build.js'); B.plane(T, 0); B.prop(T, 1); }, put(R, e, a, t) { const p = tilt(e); R.put(0, 0, .65, 0, e.yaw, p, a.lean); R.put(1, 0, .65, 0, e.yaw, p, a.lean + t * 31 % (2 * PI)); } },
  pulley: { parts: 1, make: async T => { const [B, P] = await Promise.all([import('../visit/east/zip/build.js'), import('../visit/east/zip/plan.js')]); B.pulley(T, 0, P.LINE.hang); }, put(R, e) { R.put(0, sin(e.yaw) * .3, 1.75, cos(e.yaw) * .3, e.yaw, tilt(e)); } },
  // z of the horse is its middle, the rider sits a little behind it
  horse: { parts: 12, make: async T => { const B = await import('../visit/east/horse/build.js'); B.horse(T, 0, B.COATS[0]); },
    put(R, e, a, t) { const g = e.gear, B = g.poses.BACK; g.poses.stride(R, 0, g.gait, sin(e.yaw) * B, 0, cos(e.yaw) * B, e.yaw, g.slope, t); } },
  // Seen from the crew, who sits out on the side the wind comes over. The message has no rudder and no wind: the tiller stays in the
  // middle, and the vane points a little further ahead than the boom lies off (estimates).
  dinghy: { parts: 4, make: async T => { const B = await import('../visit/east/sail/build.js'); B.hull(T, 0); B.sail(T, 1); B.rudder(T, 2); B.vane(T, 3); },
    put(R, e, a) {
      const g = e.gear, B = g.poses, boom = B.boomFrom(a.down), q = B.crewAt(e.yaw, a.lean, g.out, Math.abs(a.lean) > 1, g.at ||= {});
      B.rigged(R, 0, -q.x, -q.y, -q.z, e.yaw, hypot(e.vx, e.vz), a.lean, boom, 0, g.out * (Math.abs(boom) + 18) * PI / 180);
    } },
  // The line hangs straight into the hole in front of the stool, as under the player.
  angler: { parts: 4, make: async T => { const B = await tackle(); B.stool(T, 0); B.rod(T, 1); B.line(T, 2); B.trout(T, 3); },
    put(R, e, a) {
      const { SEAT_BACK, grip, hookHeight, onHook } = e.gear.poses, y = e.yaw, p = a.lean, h = grip(p), hand = SEAT_BACK - .5;
      const tip = hand + .5 * cos(p) + .34 * sin(p), high = h + .34 * cos(p) - .5 * sin(p), off = SEAT_BACK - tip;
      R.put(0, 0, 0, 0, y); R.put(1, sin(y) * hand, h, cos(y) * hand, y, p);
      const g = e.gear, hook = g.cm ? hookHeight(g.lift) : 0, drop = high - hook;
      R.put(2, sin(y) * tip, high, cos(y) * tip, y, -atan2(off, drop), 0, hypot(off, drop));
      if (g.cm) onHook(R, 3, sin(y) * SEAT_BACK, hook, cos(y) * SEAT_BACK, y, g.cm, g.t, g.lift);
      else R.hide(3);
    } },
  moonboat: { parts: 1, make: async T => (await moonBoat()).hull(T, 0, 1),
    put(R, e) { const { BACK, FLOOR } = e.gear.poses; R.put(0, sin(e.yaw) * BACK, -FLOOR, cos(e.yaw) * BACK, e.yaw); } },
};
function over(R, e, a, back, low) { R.put(0, 0, SEAT + .25, 0, e.yaw, back, -a.lean * .8); R.put(1, 0, SEAT - low, 0, e.yaw, 0, -a.lean * .5); }

export function createGear({ THREE, seen = () => {}, heightAt }) {
  const shapesOf = new Map();
  function shape(is) {
    let s = shapesOf.get(is); if (s) return s; s = { geo: null }; shapesOf.set(is, s); const T = shapes(THREE);
    const pose = is === 'ski' || is === 'snowboard' ? import('../visit/east/ski/bindings.js') : is === 'surfboard' ? import('../visit/east/surf/pose.js') : is === 'fall' ? import('../visit/east/dive/pose.js') : is === 'horse' ? import('../visit/east/horse/build.js') : is === 'dinghy' ? import('../visit/east/sail/build.js') : is === 'moonboat' ? moonBoat() : is === 'angler' ? tackle() : null;
    Promise.all([KINDS[is].make(T), pose]).then(([, poses]) => { s.poses = poses; s.geo = T.finish(false); }).catch(e => { console.warn('[gear]', is, e); }); return s;
  }
  function off(e) { const g = e.gear; if (!g) return; e.gear = null; g.R.mesh.removeFromParent(); g.R.free(); g.R.mat.dispose(); }
  return {
    off, KINDS,
    /** Before the body moves, give it the same stance as the one who sent the turn. */
    step(e, dt, own, now) {
      const is = e.act.gear, K = KINDS[is]; if (e.gear && e.gear.is !== is) off(e); if (!K) return;
      if (own) { if (e.gear) e.gear.R.mesh.visible = false; return; }
      let g = e.gear;
      if (!g) {
        const s = shape(is); if (!s.geo) return;
        const R = puppet(THREE, { finish: () => s.geo }, K.parts, { name: 'mp-gear', x: 0, y: 0, z: 0, reach: 14 });
        R.mesh.castShadow = false; seen(R.mesh); e.root.add(R.mesh);
        g = e.gear = { is, R, t: 0, poses: s.poses, link: s.poses?.createBindings?.(THREE, is === 'snowboard') };
      }
      g.R.mesh.visible = true; g.t += dt;
      const a = e.gearArg;
      if (g.link) {
        const p = e.root.position, dx = sin(e.yaw) * 1.6, dz = cos(e.yaw) * 1.6, s = atan((heightAt(p.x + dx, p.z + dz) - heightAt(p.x - dx, p.z - dz)) / 3.2);
        g.slope = Number.isFinite(g.slope) ? g.slope + (s - g.slope) * Math.min(1, dt * 12) : s;
        g.link.place(a, g.slope, e.av?.obj?.scale?.y);
      } else if (is === 'horse') {
        // Its gait follows the speed and the turn that are seen here; the ground gives the slope, and the saddle carries the rider up and down.
        const p = e.root.position, dx = sin(e.yaw) * .4, dz = cos(e.yaw) * .4, s = atan((heightAt(p.x + dx, p.z + dz) - heightAt(p.x - dx, p.z - dz)) / .8), turn = g.yaw === undefined || !(dt > 0) ? 0 : atan2(sin(e.yaw - g.yaw), cos(e.yaw - g.yaw)) / dt;
        g.gait ||= g.poses.createGait(g.poses.PONY.speeds, g.poses.PONY.H); g.yaw = e.yaw; g.rate = (g.rate || 0) + (Math.max(-2, Math.min(2, turn)) - (g.rate || 0)) * Math.min(1, dt * 6);
        g.slope = Number.isFinite(g.slope) ? g.slope + (s - g.slope) * Math.min(1, dt * 8) : s || 0;
        g.gait.step(dt, hypot(e.vx, e.vz), g.rate); g.poses.fitRider(a, g.gait, g.slope, e.av?.obj?.scale?.y);
      } else if (is === 'dinghy') {
        // The crew changes sides as the boom does, at the pace of the one who sails, and slips to the middle when the boat goes over.
        const boom = g.poses.boomFrom(a.down); if (Math.abs(boom) > 6) g.side = boom > 0 ? -1 : 1;
        g.out = (g.out || 0) + ((Math.abs(a.lean) > 1 ? 0 : g.side || 0) - (g.out || 0)) * Math.min(1, dt * 3);
      } else if (is === 'angler') {
        // The size is a state, not an eased control. A recast clears it
        // immediately. A late observer sees the already raised catch.
        const cm = g.poses.lengthAt(e.act.arg?.down);
        // A faraway rider is not drawn or stepped. Measure the gap
        // between visible frames, not how often a standing peer sends.
        const late = g.cm === undefined || now - g.drawAt >= g.poses.LANDING * 1000;
        g.drawAt = now;
        g.lift = !cm ? 0 : late ? g.poses.LANDING : (g.cm === cm ? g.lift : 0) + dt;
        g.cm = cm;
        a.pitch = a.lean; a.height = g.poses.grip(a.lean);
        a.poseRide ??= o => { if (e.gearArg === o.arg) g.poses.holdRod(o); };
      } else if (is === 'moonboat') {
        a.poseRide ??= g.poses.fitPassenger(arg => e.gearArg === arg);
      } else if (is === 'fall') {
        a.scale = e.av?.obj?.scale?.y || 1;
        a.poseRide ??= g.poses.fitFall(arg => e.gearArg === arg);
      } else if (is === 'surfboard') {
        // The message has no wave angles. Estimate bank from lean, keeping the deck level fore and aft.
        const d = e.act.do;
        a.pitch = 0; a.roll = d === 'snowboard' ? a.lean * .5 : 0; a.push = +(d === 'crawl');
        if (a.poseRide === undefined) a.poseRide = g.poses.fitBoard(d, arg => e.gearArg === arg);
      }
    },
    /** The grips follow this frame's hands. The sight itself may be drawing the chair. */
    draw(e) {
      const g = e.gear; if (!g?.R.mesh.visible) return;
      KINDS[g.is].put(g.R, e, e.gearArg, g.t); g.R.flush();
    },
  };
}
