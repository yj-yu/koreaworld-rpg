// Where speed limit signs stand outside Seoul: candidates for the sign renderer (speed-signs.js), which checks the kerb,
// keeps signs 80 m apart and draws them in its one instanced mesh. No DOM, no three. Asked for only once a street graph
// outside Seoul carries posted limits (traffic-ext/speed-survey).
//
// Only roads whose limit is posted (e.vo: OpenStreetMap maxspeed) get a sign. A road with an estimated limit gets none.
// The data has limits, not sign positions, so the spots are estimates by the usual practice: a sign a little after the start
// of a road piece of MIN_L m or more, on the right, where a driver needs telling:
//   1. the limit changes there (the piece behind, back along the same road, has another limit), or
//   2. another road of class 3 or better joins at the start (drivers turn in from it). Alleys and farm tracks do not count.
// Not on expressways (class 0) and elevated decks, as in Seoul.
export const MIN_L = 60;
const kmhOf = e => Math.round(e.vl * 3.6);

// true when a sign belongs at the start of edge e
export function signAtStart(e, edges, nodes) {
  const kmh = kmhOf(e);
  for (const id of nodes[e.u]?.[3] || []) {
    const o = edges[id];
    if (!o || o === e || o.dead) continue;
    const dot = e.dx0 * o.dx0 + e.dz0 * o.dz0;
    if (dot < -.8) { if (o.vl && kmhOf(o) !== kmh) return true; } else if (dot < .8 && o.c <= 3) return true;
  }
  return false;
}

// graph: the street graph ({ edges, nodes, vlFrom }). Returns [[spots, face cell, id, 0], ...] for signs whose first spot is within r of (px, pz).
// signSpots(row, oneWay) and values (the atlas faces) are the renderer's own.
export function regionalSigns(graph, px, pz, r, values, signSpots) {
  const { edges, nodes } = graph, out = [];
  // Keep existing signs in the same places. Fill only the remaining gaps
  // between them with newly supported 20 km/h faces.
  let slow;
  for (let i = graph.vlFrom | 0; i < edges.length; i++) { // past the Seoul edges, which come first
    const e = edges[i];
    if (!e || !e.kr || e.dead || !e.vo || !e.vl || e.ys || !(e.c >= 1) || !(e.L >= MIN_L)) continue;
    if (Math.abs(e.mx - px) > r + e.L || Math.abs(e.mz - pz) > r + e.L) continue;
    const kmh = kmhOf(e), cell = values.indexOf(kmh);
    if (cell < 0 || !signAtStart(e, edges, nodes)) continue;
    // an edge runs one way: the other direction of the road is an edge of its own
    const spots = signSpots([e.c, e.w, ...e.pts], true)[0];
    if (!spots || (spots[0][0] - px) ** 2 + (spots[0][1] - pz) ** 2 > r * r) continue;
    const list = kmh === 20 ? (slow ??= []) : out;
    list.push([spots, cell, 'k' + Math.round(e.pts[0]) + ',' + Math.round(e.pts[1]) + ',' + Math.round(e.mx) + ',' + Math.round(e.mz), 0]);
  }
  if (slow) for (const sign of slow) out.push(sign);
  return out;
}
