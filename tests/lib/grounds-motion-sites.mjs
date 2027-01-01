// What a still site hands over when its moving parts are taken from it
import { take } from '../../public/grounds/motion/claims.js';
import { sculpt } from '../../public/nature/kit.js';
import { stateOf } from '../../public/grounds/rides/season.js';
import { stateOf as waterOf } from '../../public/grounds/standing/fountains.js';

/** Builds a site with a module. taken: without its moving parts. Answers { far, near, place } */
export function buildStill(m, site, env, taken) {
  let place = null;
  take(new Set(taken ? [site] : []), function* (_, p) { place = p; return p; });
  if (m.id.startsWith('rides')) site.state = stateOf(site, env);
  if (site.kind === 'basin' || site.kind === 'pavement') site.state = waterOf(env.day, env.hour);
  const out = { far: sculpt(), near: sculpt(), coll: [], solid() {}, text() {}, path() {}, crown() {} };
  for (const _ of m.build(site, env, out));
  take(new Set(), null);
  return { far: out.far.done(), near: out.near.done(), place };
}
export const register = (m, site, env) => buildStill(m, site, env, true).place;
