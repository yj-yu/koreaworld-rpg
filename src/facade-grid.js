// A streamed facade batch can span a whole district. Record the footprint
// of its actual triangles so a large open junction need not render four
// panorama faces for windows beyond the reflection shader's 150 m radius.
const CELL = 8;

export function* facadeGrid(packs, sliced) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const pack of packs) {
    if (!pack) continue;
    if (!pack.box || !pack.pos?.length || !pack.idx?.length) return;
    x0 = Math.min(x0, pack.box[0]); z0 = Math.min(z0, pack.box[2]);
    x1 = Math.max(x1, pack.box[3]); z1 = Math.max(z1, pack.box[5]);
  }
  x0 = Math.floor(x0/CELL); z0 = Math.floor(z0/CELL);
  const nx = Math.floor(x1/CELL)-x0+1, nz = Math.floor(z1/CELL)-z0+1;
  if (!(nx > 0 && nz > 0 && nx*nz <= 16384)) return;
  const cells = new Uint8Array(nx*nz);
  // Carry the slice across wall, detail, glass and shop packs. Resetting
  // at each boundary could run four nearly full batches without yielding.
  let triangles = 0;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const pack of packs) {
    if (!pack) continue;
    const {pos, idx} = pack;
    for (let i=0; i<idx.length; i+=3) {
      if (sliced && ++triangles > 512) { triangles = 1; yield; }
      const a=idx[i]*3, b=idx[i+1]*3, c=idx[i+2]*3;
      // A triangle inside the last filled rectangle cannot add a cell.
      // Keep upper edges exclusive for vertices exactly on a cell boundary.
      if (pos[a]>=minX && pos[a]<maxX && pos[a+2]>=minZ && pos[a+2]<maxZ &&
          pos[b]>=minX && pos[b]<maxX && pos[b+2]>=minZ && pos[b+2]<maxZ &&
          pos[c]>=minX && pos[c]<maxX && pos[c+2]>=minZ && pos[c+2]<maxZ) continue;
      const left=Math.floor(Math.min(pos[a],pos[b],pos[c])/CELL)-x0;
      const right=Math.floor(Math.max(pos[a],pos[b],pos[c])/CELL)-x0;
      const top=Math.floor(Math.min(pos[a+2],pos[b+2],pos[c+2])/CELL)-z0;
      const bottom=Math.floor(Math.max(pos[a+2],pos[b+2],pos[c+2])/CELL)-z0;
      minX=(left+x0)*CELL; maxX=(right+x0+1)*CELL;
      minZ=(top+z0)*CELL; maxZ=(bottom+z0+1)*CELL;
      // Include interiors, not just vertices. A single long pane may span
      // several cells and its centre can be much nearer than its ends.
      for (let row=top*nx; row<=bottom*nx; row+=nx) {
        if (left===right) cells[row+left]=1;
        else cells.fill(1,row+left,row+right+1);
      }
    }
  }
  return {cells,x0,z0,nx,nz,cell:CELL};
}
