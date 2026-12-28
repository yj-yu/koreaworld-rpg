// The field inside a running track: the pitch that is mapped there, or lines that such a field usually has (ESTIMATED)
import { local, plate } from './overlap.mjs';
import { layField } from './fit.mjs';
import { USUAL } from './sport.mjs';

/** The largest rectangle of the wanted shape whose corners stay off the lanes */
export function inscribed({ straight, radius }, long, wide) {
  let k = 1;
  const fits = () => {
    const [a, b] = [Math.max(0, long * k / 2 - straight / 2), wide * k / 2];
    return Math.hypot(a, b) < radius - .6;
  };
  while (!fits() && k > .3) k -= .01;
  return { long: long * k, wide: wide * k };
}

/** The mapped pitches that are the field of this track, as good as in its middle and a large part of it */
const isField = (p, t) => {
  const [u, v] = local(t, p.x, p.z);
  const [L, W] = [t.straight + 2 * t.radius, 2 * t.radius];
  return Math.hypot(u, v) < Math.max(10, W * .2) && plate(p).long * plate(p).wide > .35 * L * W && plate(p).long < 1.15 * L;
};

/**
 * Takes those pitches out and answers the field that replaces them, or null where several smaller ones share the ground.
 * inner: pitches whose middle lies inside the lanes. gone(p): called for each one that became the field
 */
export function fieldOf(t, inner, gone) {
  const mapped = inner.filter(p => isField(p, t));
  mapped.forEach(gone);
  const main = mapped.find(p => p.kind === 'soccer') || mapped[0];
  t.infield = main?.surface || (inner.length ? null : USUAL[t.lap >= 300 ? 'soccer' : 'yard']) || 'dirt';
  if (!main && inner.length) return null;
  if (main && !['soccer', 'yard', 'plain'].includes(main.kind)) return null;
  const known = main?.kind === 'soccer' && !main.estimated;
  const { long, wide } = inscribed(t, ...(known ? [main.long, main.wide] : [Math.min(108, t.straight + 1.6 * t.radius), Math.min(71, 1.8 * t.radius)]));
  const lay = layField(t.infield === 'dirt' ? 'yard' : 'soccer', { long, wide });
  if (!lay) return null;
  return { id: main?.id || t.id, kind: t.infield === 'dirt' ? 'yard' : 'soccer', x: t.x, z: t.z, yaw: t.yaw, ...lay, surface: t.infield, estimated: !known, lit: main?.lit, raised: true };
}
