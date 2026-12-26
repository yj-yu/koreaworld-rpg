// Placement and record shared by the sites of the schools-west group.
import { startModel } from '../../../lib/honam-kit.mjs';
import { latLonToXZ, xzToLatLon } from '../../../lib/heritage-park-kit.mjs';
import { finishSite, groundAt, toWorld } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';

export const start = seed => startModel(seed, [.95, .74, .42]);
// The garden parts of modern-east draw on a Kit: the same builder seen as one.
export const kitOf = b => Object.assign(Object.create(Kit.prototype), { b, rng: b.rng, m: [0, 0, 0, 0] });

// Origin of a model x, z metres from the official point, measured in the frame of ry (as survey.mjs prints outlines).
export function placeAt([lat, lon], ry, [x, z]) {
  const [X, Z] = latLonToXZ(lat, lon), [dx, dz] = toWorld(x, z, ry), [la, lo] = xzToLatLon(X + dx, Z + dz);
  return { lat: la, lon: lo, ry };
}

export const publish = (b, { record, documented, estimated, ...site }) => finishSite(b, { ...site,
  notes: `${documented} Source: Korea Heritage Service open API (https://www.khs.go.kr), record ${record}; its photographs were compared by eye only. Outline and heading from the regional map. Estimated: ${estimated}` });
// Ground heights at points [x, z] of a frame at the official point, as the game smooths them in towns, above the ground there.
export function groundIn([lat, lon], pts, ry = 0) {
  const [X, Z] = latLonToXZ(lat, lon), [g0, ...g] = groundAt([[0, 0], ...pts].map(([x, z]) => { const [dx, dz] = toWorld(x, z, ry); return [X + dx, Z + dz]; }));
  return g.map(v => v - g0);
}
