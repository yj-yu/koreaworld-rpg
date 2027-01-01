// Procedural street furniture in the Gangnam Station tile. Exact source
// keys are in the decimetre grid used by bakeRow. Move only the inferred
// props, never a surveyed point. Keep sidewalk grade, bearing and part.
const curb = new Map([
  ['10,4352.2,7472.2', [4350.8,7468.4]], // YBM fence, parallel to the curb
  ['22,4221,7258.5', [4222.1,7261.3]],
  ['22,4308.1,7484.3', [4308.8,7486.2]],
  ['24,4520.4,7905.1', [4519,7901.4]],
  ['27,4111.8,7688.4', [4109.9,7689.1]], // leave the tree pit clear
]);

export function fitStationFixtures(man, rows) {
  const doors = ['8,14','8,15','9,15','9,14'].flatMap(key =>
    Object.values(man.roofParts?.[key] || {}).map(o => o.porch).filter(Boolean));
  if (!doors.length) return rows;
  const fitted = [];
  for (const row of rows) {
    const [s,x,,z] = row;
    if (x<4000 || x>=5000 || z<7000 || z>=8000) {
      fitted.push(row);
      continue;
    }
    // The porch, doors, handles and canopy are part of the Blender mesh.
    if ((s===4 || s===5 || s===17 || s===18) &&
        doors.some(([a,b,r]) => Math.hypot(x-a,z-b) < r+.7)) continue;
    const to = curb.get([s,x,z].join(','));
    fitted.push(to ? [s,to[0],row[2],to[1],...row.slice(4)] : row);
  }
  return fitted;
}
