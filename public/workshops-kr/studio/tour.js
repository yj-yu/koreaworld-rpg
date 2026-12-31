// Use the existing hall list, without decoding or building any distant sites.
import { boxFor, bandsAt } from './bands.js';
import { walked, yardFor } from './paths.js';
import { gongFor, gongProgress, gongCount } from './rim.js';
import { bestAt, galleryFor } from './pairs.js';
import { BENCHES } from '../benches.js';
import { patternFor, sampleAt } from './folds.js';
import { open } from '../calendar.js';
import { hallFor, pieceAt } from './lesson.js';
import { studioFor, clothAt, fibres } from './weave.js';

function station(place, role) {
  // Prefer the same interaction point used by the E key after placement.
  const [anchor] = BENCHES.get(role);
  const built = place.pieces?.find(p => p.role === role && p.spot && !p.nowhere);
  if (built) return built.spot.point(anchor.u, anchor.v);
  // A blocked plot cannot host a bench. Try another one at the same hall.
  const i = place.at.findIndex(([kind], index) => kind === role && !place.pieces?.[index]?.nowhere);
  if (i < 0) return null;
  const [, dx, dz, turn] = place.at[i];
  const yaw = turn * Math.PI / 128;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [place.x + dx + c * anchor.u + s * anchor.v, place.z + dz - s * anchor.u + c * anchor.v];
}

function lessonAt(place, kept) {
  const pot = hallFor(place);
  if (pot) return { role: 'wheel', title: pot.title, done: !!pieceAt(kept, pot) };
  const loom = studioFor(place);
  if (loom) return { role: 'loom', title: fibres[loom.yarn], done: !!clothAt(kept, loom) };
  const box = boxFor(place);
  if (box) return { role: 'culms', title: box.title, done: !!bandsAt(kept, box) };
  if (gongFor(place)) return { role: 'forge', title: '방짜 징 빛맞추기', done: gongProgress(kept) === gongCount };
  const gallery = galleryFor(place);
  if (gallery) return { role: 'still', title: gallery.title, done: !!bestAt(kept, gallery) };
  const yard = yardFor(place);
  if (yard) return { role: 'meju', title: yard.title, done: walked(kept, yard) };
  const fold = patternFor(place);
  if (fold) return { role: fold.kind === 'paper' ? 'sheets' : 'lines', title: fold.title, done: !!sampleAt(kept, fold) };
  return null;
}

export function tourStops(places, current, pos, moment, kept) {
  const out = [];
  for (const place of places) {
    const activity = lessonAt(place, kept);
    if (!activity) continue;
    const { role, title, done } = activity;
    const point = station(place, role);
    const blocked = !point;
    const [x, z] = point || [place.x, place.z];
    if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
    const distance = Math.hypot(pos.x - x, pos.z - z);
    out.push({
      name: place.name, x, z, distance, done, blocked, title,
      here: current.name === place.name, open: open(place, moment),
    });
  }
  return out.sort((a, b) => Number(a.here) - Number(b.here) || Number(a.blocked) - Number(b.blocked) || Number(a.done) - Number(b.done) ||
    Number(b.open) - Number(a.open) || a.distance - b.distance);
}

// The phone is lazy. Never replace a route if the player has left or
// switched screens while it was loading.
export async function guideTo(K, stop, current) {
  if (stop.blocked || stop.here || !current()) return false;
  const phone = await K.G().phone();
  if (!phone?.setNav || !current()) return false;
  phone.setNav({ name: K.L(stop.name), x: stop.x, z: stop.z, route: true });
  return true;
}
