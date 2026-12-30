// Where the player's own 119 run goes (carjack.js; pure, tests/carjack-em-base.mjs): the hospital for the patient in the ambulance and
// the fire station named with a fire call.
// The place list carjack.js has always used (data/seoul-emergency.json, Overture Maps) only reaches Seoul and the towns next to it.
// Outside it the real emergency bases answer (data/bases through traffic-ext/dispatch.js: emergency rooms, fire stations and 119
// centres from the official lists). Until now a patient picked up in Busan had no hospital, and a fire there named a station of the
// capital area.
// MAX: how far counts as near, in metres straight. hospital 6000 is the old rule of carjack.js. fire 15000 is an estimate: the
// nearest station is named as the one in charge, which is a simplification of the real districts.
export const MAX = { hospital: 6000, fire: 15000 };

// listed: nearest row of the place list { n, x, z, d } | null. base: dispatch.nearest(kind, x, z, MAX[kind]) | null.
// The list wins where it reaches, so nothing changes in Seoul. { n, x, z, d } | null
export function pick(kind, listed, base) {
  const max = MAX[kind];
  if (listed && listed.d <= max) return listed;
  return base && base.d <= max ? { n: base.name, x: base.x, z: base.z, d: base.d } : null;
}
