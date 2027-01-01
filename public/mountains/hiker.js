// Who rests on a summit: one hiker sits on the rocks or stands beside the name stone, drinks, eats, takes a picture, stretches, and waves or bows to whoever
//   comes up. A realistic person of the game (visit/kit.js person), by day; season.js resting says when. Who is where is an ESTIMATE.
import { hash } from '../nature/kit.js';
const { sin, cos, hypot, atan2, floor } = Math, DOING = ['cup', 'eat', 'photo', 'stretch', 'selfie', 'cup'];
/** The place of the hiker of a day: 3.6 to 5 m from the top t { x, z, i } on its gentle side (yaw), looking out over the slope; standing on every third day */
export function place(t, yaw, day) {
  const q = k => hash(t.i, k, day), spot = floor(q(1) * 3), a = yaw + [-.95, 1.05, .35][spot] + (q(2) - .5) * .4, d = 3.6 + 1.4 * q(3);
  return { x: t.x + sin(a) * d, z: t.z + cos(a) * d, yaw: a, sit: spot < 2, doing: DOING[floor(q(4) * DOING.length)], age: 34 + floor(q(5) * 34), body: q(6) < .5 ? 'f' : 'm' };
}
export function createHiker(K, t, yaw, free) {
  let A = null, dead = false, busy = false;
  return {
    get who() { return A; },
    /** Comes or goes only while the player is far off (metres), so that nobody appears before their eyes. Blocked ground: nobody today */
    async want(on, day, far) {
      if (busy || dead || on === !!A) return; if (!on) { if (far > 45) { A.leave(); A = null; } return; }
      const p = place(t, yaw, day); if (far < 25 || !free(p.x, p.z, .4)) return;
      busy = true; const B = await K.person({ id: `hiker-${t.id}-${day}`, age: p.age, body: p.body, x: p.x, z: p.z, yaw: p.yaw }).catch(() => null); busy = false;
      if (!B || dead) return void B?.leave(); if (p.sit) { B.pose.sit = true; B.pose.st = { seatHeight: .42 }; } B.home = p; A = B;
    },
    step(dt, P) {
      if (!A) return; const d = hypot(P.x - A.x, P.z - A.z); A.meet = d < 5 ? (A.meet || 0) + dt : d > 9 ? 0 : A.meet; const hello = A.meet > 0 && A.meet < 2.6;
      A.pose.gesture = hello ? (A.home.sit ? 'wave' : 'bow') : A.home.doing; if (!A.home.sit) A.yaw = hello ? atan2(P.x - A.x, P.z - A.z) : A.home.yaw; A.step(dt, 0);
    },
    dispose() { dead = true; A?.leave(); A = null; },
  };
}
