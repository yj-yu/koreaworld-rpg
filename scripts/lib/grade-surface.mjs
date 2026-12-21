import {decodeTerrainTile,quadFlip} from '../../src/chunk-format.js';

// The writable grid stores integer decimetres. The worker corrects
// some narrow channels on decode, sometimes to a half decimetre.
// Keep those heights in metres, separate from the bytes written back.
export function gradeSurface(H,C,V,nx,nz,gx0,gz0,CELL) {
  const adjusted=new Map();
  function refresh(buf) {
    const {heights,cover,n,x0,z0}=decodeTerrainTile(buf,true);
    if(!cover.includes(3))return;
    const start=(z0-gz0)/CELL*nx+(x0-gx0)/CELL;
    // Leave the outer row to a neighbouring tile. It cannot see the
    // other bank. The inner halo resolves both sides of a shared cell.
    for(let z=1;z<n-1;z++)for(let x=1;x<n-1;x++) {
      const q=z*n+x;
      if(cover[q]!==3)continue;
      const g=start+z*nx+x;
      if(Math.abs(heights[q]*10-H[g])>.01)adjusted.set(g,heights[q]);
      else adjusted.delete(g);
    }
  }
  const height=g=>C[g]===3 ? (adjusted.get(g) ?? H[g]/10) : H[g]/10;
  function whOf(g) {
    const y=height(g);
    return C[g]===3 && y<5.8 ? Math.min(y,3.2) : y;
  }
  // Most samples are clear. Only materialise the three vertices
  // and their barycentric weights when a road intersects the surface.
  function terrainTri(x, z, roadY=-Infinity, tolerance=0) {
    const fx = (x - gx0) / CELL, fz = (z - gz0) / CELL, i = Math.floor(fx), j = Math.floor(fz);
    if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return null;
    const u = fx - i, v = fz - j, a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    if (!V[a] || !V[b] || !V[c] || !V[d]) return null;
    // Every dry cell uses the same diagonal. Only mixed cells need
    // the worker's comparison of the four decoded heights.
    const flip = (C[a]===3 || C[b]===3 || C[c]===3 || C[d]===3) &&
      quadFlip([height(a),height(b),height(c),height(d)],[C[a],C[b],C[c],C[d]],0,2);
    let p, q, r, l, m, w;
    if (flip) {
      p=a; r=d;
      if (u>=v) { q=b; l=1-u; m=u-v; w=v; }
      else { q=c; l=1-v; m=v-u; w=u; }
    } else if (u+v<=1) {
      p=a; q=b; r=c; l=1-u-v; m=u; w=v;
    } else {
      p=d; q=c; r=b; l=u+v-1; m=1-u; w=1-v;
    }
    const y=whOf(p)*l+whOf(q)*m+whOf(r)*w;
    if(y-roadY<=tolerance)return null;
    return [y, [[p,l],[q,m],[r,w]]];
  }
  return {terrainTri,refresh};
}
