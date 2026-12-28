// The list of public cemeteries, public/data/country/cemeteries.json: a row for each is
//   [name, 1 with walls for urns, x, z, lanes [[x, z, x, z ...] ...], fields [x, z ...], stone, car park, office]
// with everything after the middle x, z in decimetres from it (compact.js). A field is the middle of a circle of FIELD metres in which graves lie in terraces.
// Stone and car park are [x, z, direction] or 0. The office is a building of the map [outline, front side, height] or free ground [x, z, direction] or 0.
import { packHouse, packLine, packSpot, unpackHouse, unpackLine, unpackSpot } from '../compact.js';

export const FIELD = 13.5;
export const LANE = 1.6; // half the width of a lane

export function encodeCemetery({ name, memorial, lanes, stone, park, office }) {
  const fields = lanes.flatMap(l => l.fields);
  const m = {
    x: Math.round(fields.reduce((s, f) => s + f[0], 0) / fields.length),
    z: Math.round(fields.reduce((s, f) => s + f[1], 0) / fields.length),
  };
  return [name, +memorial, m.x, m.z, lanes.map(l => packLine(l.points.flat(), m)), packLine(fields.flat(), m),
    stone ? packSpot(stone, m) : 0, park ? packSpot(park, m) : 0, office ? (office.P ? packHouse(office, m) : packSpot(office, m)) : 0];
}

const pairs = P => Array.from({ length: P.length / 2 }, (_, i) => [P[2 * i], P[2 * i + 1]]);

export function decodeCemetery([name, memorial, x, z, lanes, fields, stone, park, office]) {
  const m = { x, z };
  return {
    name, memorial: !!memorial, x, z,
    lanes: lanes.map(l => pairs(unpackLine(l, m))),
    fields: pairs(unpackLine(fields, m)),
    stone: stone && unpackSpot(stone, m),
    park: park && unpackSpot(park, m),
    office: office && (Array.isArray(office[0]) ? { house: unpackHouse(office, m) } : unpackSpot(office, m)),
  };
}
