// Where overhead lines reach a substation: the pylons that stand on the place of a gantry go, and the last span ends at the strings of the gantry instead.
//   Fetched by power-lines.js once the player is outside Seoul. The gantries themselves are drawn by public/countryside/substation/index.js from the same plan.
import { decode, hooks, levelOf, world } from '../countryside/substation/plan.js';

export const HOME = 13000; // as in public/countryside/index.js: nearer to Seoul City Hall no yard is drawn
export const outside = (x, z) => Math.hypot(x, z) > HOME;

export async function loadYards() {
  const r = await fetch(new URL('data/country/substations.json', document.baseURI));
  if (!r.ok) throw Error('substations ' + r.status);
  return (await r.json()).sites.map(decode);
}

/** Changes the map of pylons round (px, pz) and returns the last spans: [{ tower: name, hooks: eight [x, y, z] in the order of the arms, right: the way the first of each pair lies }] */
export function meetYards(yards, towers, px, pz, reach, heightAt) {
  const out = [];
  for (const s of yards) {
    if (Math.hypot(s.x - px, s.z - pz) > reach) continue;
    const level = levelOf(s, heightAt);
    if (!level) continue;
    for (const k of s.gone) towers.delete(k);
    for (const l of s.lines) {
      const e = s.flip ? -1 : 1;
      out.push({ tower: l.tower, right: [e * s.cos, -e * s.sin], hooks: hooks(s, l.side, l.bay).map(([u, h, v]) => { const [x, z] = world(s, u, v); return [x, level.y + h, z]; }) });
    }
  }
  return out;
}
