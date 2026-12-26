// The villages of the countryside as one module of public/nature/index.js (its header has the interface). Only this file is fetched at the start.
// The rest comes when the player is outside Seoul and Jeju for the first time.
export const id = 'village';
export const R = 380;
export const FINE = 60;
export const follows = 'now:'; // a site that is no longer listed goes: its rope, its season or its village has changed

const SEOUL = 13000; // metres round the City Hall without villages
const JEJU = 43e4;
const none = [];
let asked = false;
let parts = null;

export function sites(data, x, z, reach, env) {
  if (z > JEJU || Math.hypot(x, z) < SEOUL) {
    parts?.leave();
    return none;
  }
  if (!asked) {
    asked = true;
    import('./near.js').then(async m => { parts = await m.open(env); }, () => { asked = false; });
  }
  return parts ? parts.sites(x, z, reach) : none;
}

export const build = (site, env, out) => parts.build(site, env, out);
export function dispose() {
  parts?.leave();
  parts = null;
}
