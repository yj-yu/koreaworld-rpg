// Puts a scene (script.js) on its ground: from the frame of a court to the land, every place at the height of the painted ground, and makes the rows for the
// shader. Nobody plays where something of the game stands in the way.
import { BEATS } from '../../sport/play.js';
import { ball, player, thing } from '../../sport/cast.js';
import { person } from '../../tasks.js';

const BLOCKED = .15; // share of the people whose place is not free, from which nobody plays here

/**
 * spot: { x, z, yaw, at(a, b) -> [x, z], y(a, b) -> height of the surface, turn }: the court. turn: what its yaw adds to that of the scene
 */
export function* perform(scene, spot, env, seed, put) {
  const { beat, people, balls, still } = scene;
  const yaw = spot.yaw + (spot.turn || 0);
  const place = (u, v) => {
    const [x, z] = spot.at(u, v);
    return [x, spot.y(u, v), z];
  };
  let out = 0;
  for (const p of people) if (!env.free(...spot.at(...p.at[0]), .2)) out++;
  yield;
  if (out > people.length * BLOCKED) return;
  for (const [i, p] of people.entries()) {
    const places = Array.from({ length: BEATS }, (_, k) => [...place(...p.at[k]), p.yaw[k] + yaw, p.act[k]]);
    if (places.every(q => Number.isFinite(q[1]))) put(player(p.role, places, seed + i, { beat, ...p }));
    yield;
  }
  for (const b of balls) {
    const ground = (x, z) => spot.y(...spot.back(x, z));
    const places = b.at.map(([u, v, h], k) => {
      const [x, y, z] = place(u, v);
      return [x, y + h, z, b.path[k]];
    });
    const [x, z] = spot.at(0, 0);
    const slope = [ground(x + 4, z) - ground(x - 4, z), ground(x, z + 4) - ground(x, z - 4)].map(d => d / 8);
    put(ball(b.name, places, { beat, delay: b.delay, ground, slope }));
    yield;
  }
  yield* beside(still, spot, env, seed + 40, put);
}

/** Those who stay where they are */
export function* beside(list, spot, env, seed, put) {
  for (const [i, s] of list.entries()) {
    const [x, z] = spot.at(s.u, s.v);
    if (!env.free(x, z, .25)) continue;
    const y = spot.y(s.u, s.v);
    if (Number.isFinite(y)) put(s.thing ? thing(s.thing, { x, y, z }, s.yaw + spot.yaw) : person(s.role, { x, y, z }, s.yaw + spot.yaw + (spot.turn || 0), seed + i));
    yield;
  }
}
