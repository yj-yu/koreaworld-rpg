// Rows of the NGII HD road map this bake reads: lamps (C1), stop lines (B2 kind 530) and lane links (A2).
// In: survey-3d of the data-hdmap branch. Coordinates come back as metres of the game, [x east, z south].

export const STOP_LINE = '530';
// LinkType, table 9.18 of the source
export const THROUGH_JUNCTION = 1;
// RoadType, table 9.17: only an ordinary road at ground level can say that a junction has no lamp
export const AT_GRADE = 1;
export const EXPRESSWAY = 1;

// The survey was made in batches: two digits of the year and two of the area, characters 3 to 6 of every object number.
export const batchOf = id => (id || '').slice(2, 6);

function points(path) {
  const P = [];
  let x = 0, z = 0;
  for (let i = 0; i < path.length; i += 3) { x += path[i]; z += path[i + 1]; P.push([x / 100, z / 100]); }
  return P;
}

// visit: { C1(lamp), B2(line), A2(link) }, any of them. wanted(bounds) picks the tiles, bounds in metres.
export function readRows(reader, visit, wanted = () => true) {
  const F = Object.fromEntries(Object.entries(reader.index.layers).map(([k, l]) => [k, Object.fromEntries(l.fields.map((f, i) => [f, i]))]));
  const make = {
    C1: ([, , , , p, shape]) => ({
      id: p[F.C1.id], type: Number(p[F.C1.type]), link: p[F.C1.linkid] || '', lanes: Number(p[F.C1.ref_lane]) || 0,
      post: p[F.C1.postid] || '', x: shape[0] / 100, z: shape[1] / 100,
    }),
    B2: ([, , , , , shape]) => { const P = points(shape[0]); return [...P[0], ...P.at(-1)]; },
    A2: ([, , , , p, shape]) => ({
      id: p[F.A2.id], rank: Number(p[F.A2.roadrank]), road: Number(p[F.A2.roadtype]), kind: Number(p[F.A2.linktype]), paths: shape.map(points),
    }),
  };
  for (const [id, meta] of Object.entries(reader.index.tiles)) {
    if (!Object.keys(visit).some(k => meta.counts[k]) || !wanted(meta.bounds.map(v => v / 100))) continue;
    for (const line of reader.tile(id).split('\n')) {
      const layer = line.slice(2, 4);
      if (!visit[layer] || layer === 'B2' && !line.includes(`"${STOP_LINE}"`)) continue;
      const row = JSON.parse(line);
      if (layer === 'B2' && row[4][F.B2.type] !== STOP_LINE && row[4][F.B2.kind] !== STOP_LINE) continue;
      visit[layer](make[layer](row));
    }
  }
}
