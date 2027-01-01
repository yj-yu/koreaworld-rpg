// The ground under one thing. It is looked at when the thing is set: whatever the running game has there that the bake did not know keeps its place.
import { frame, lowest } from '../../heritage-kr/place.js';
import * as field from '../field/ground.js';

/** Metres of height under a thing that its footing or its steps can make up for */
const STEEP = { wall: 5, fence: 5, dolmen: 1.8, beacon: 2.4, basin: 1.2, flagpoles: 1.2, honour: 1.4 };
const LEAST = 1.7;

/** What the forms of public/heritage-kr are drawn with: { far, near, out, at, env, seed }, or null where something stands or the ground is too steep */
export function stand({ x, z, yaw, seed, piece: { shape, w, d } }, env, out) {
  const f = field.frame(x, z, yaw);
  const { fall } = field.bed(env, f, w, d);
  if (!Number.isFinite(fall) || fall > (STEEP[shape] || LEAST) || !field.clear(env, f, w, d)) return null;
  const at = frame(env, x, z, yaw, lowest(env, x, z, w, d, yaw));
  return { far: out.far.at(x, at.y, z, yaw), near: out.near.at(x, at.y, z, yaw), out, at, env, seed };
}
