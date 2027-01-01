// Placement and record shared by the eight sites of the civic-west group.
import { finishSite, toWorld } from '../../../lib/modern-kit.mjs';
import { latLonToXZ, xzToLatLon } from '../../../lib/heritage-park-kit.mjs';
import { wallFrame } from '../../../lib/honam-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';

const TOWN = { jeju: ['제주', 'Jeju'], gwangyang: ['광양', 'Gwangyang'], gokseong: ['곡성', 'Gokseong'], gurye: ['구례', 'Gurye'], gochang: ['고창', 'Gochang'], buan: ['부안', 'Buan'], boseong: ['보성', 'Boseong'] };

// k draws in turned frames (Kit), k.b is the plain builder that the wall parts of modern-west take.
export const start = seed => new Kit({ seed, rough: .88, emissive: [.95, .72, .4] });

// Origin of a model: a point x, z in the survey frame of heading `map` around the official point, and the model's own heading.
export function anchor([lat, lon], map, [x, z], ry) {
  const [X, Z] = latLonToXZ(lat, lon), [dx, dz] = toWorld(x, z, map), [la, lo] = xzToLatLon(X + dx, Z + dz);
  return { lat: la, lon: lo, ry: Math.atan2(Math.sin(ry), Math.cos(ry)) };
}

// Wall frames of a rectangle with u measured in model coordinates: along x for front and back, along z for the sides.
export const sides = (x0, x1, z0, z1) => ({ front: wallFrame('front', z1), back: wallFrame('back', -z0), right: wallFrame('right', x1), left: wallFrame('left', -x0) });

export function publish(k, { town, record, documented, estimated, ...site }) {
  const [gu, enGu] = TOWN[town];
  return finishSite(k.b, { gu, enGu, near: 1500, ...site, notes: `${documented} Source: Korea Heritage Service open API (https://www.khs.go.kr), record ${record}; official photographs were compared by eye only. Estimated: ${estimated}` });
}
