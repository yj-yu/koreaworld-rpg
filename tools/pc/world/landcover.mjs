// KWM1 terrain already has a fourth vertex colour component. Use exact
// bytes, with neutral terrain between the two masks. Interpolation from
// woods to a street cannot turn the street edge into a crop. Untagged
// meshes and older readers keep the existing opaque alpha of 255.
import { COVER_COL } from '../../../src/chunk-format.js';
import { shapeGround } from '../../../public/app-ext/campus-ground.js';

export const woods=32,neutral=128,crops=224;
export const coverByte=c=>c===1?woods:c===11?crops:neutral;

// The ground worker includes a halo. Its rendered vertices start at the
// first interior sample. The far overview already has no halo.
export function landcover({cover,n,halo=0}) {
  const width=n-2*halo;
  if(!Number.isSafeInteger(width) || width<2 || halo<0 || cover.length!==n*n)
    throw Error('Invalid terrain cover grid');
  const out=new Uint8Array(width*width);
  for(let j=0;j<width;j++) {
    const row=(j+halo)*n+halo;
    for(let i=0;i<width;i++) out[j*width+i]=coverByte(cover[row+i]);
  }
  return out;
}

// floor(world / tile size) owns each boundary sample. Neighbour data is
// just the original decoded DEM, already used by chunkTerrainOffsets.
// Update only our display mask. Heights, water and source cover stay put.
export async function sharedLandcover(grid,neighbour) {
  const out=landcover(grid),last=grid.n-2*grid.halo-1;
  async function edge(dx,dz) {
    const next=await neighbour(dx,dz);
    if(!next || next.cell!==grid.cell || next.n-2*next.halo!==last+1) return;
    const offset=last*(dx+dz*(last+1)),start=(next.n+1)*next.halo;
    for(let i=0;i<(dx && dz?1:last);i++)
      out[offset+i*(dx?last+1:1)]=coverByte(next.cover[start+i*(dx?next.n:1)]);
  }
  await Promise.all([edge(1,0),edge(0,1),edge(1,1)]);
  return out;
}

// refineSteps keeps the 10 m grid and appends 51 by 51 metre patches
// and their edge joins. Reuse the shared owner at each coarse sample.
// HBM1 marks paved paths within the survey. Keep their paint clear even
// when the coarse cell is woodland. Never write back to the source grid.
export function surveyCover(grid,pos,coarse) {
  if (pos.length===coarse.length*3) return coarse;
  const width=grid.n-2*grid.halo,step=grid.cell,count=pos.length/3;
  const patches=grid.fine?.size??0,end=coarse.length+patches*2601;
  if (coarse.length!==width*width || !Number.isInteger(count) || count<end)
    throw Error('Unexpected terrain survey layout');
  const out=new Uint8Array(count);
  out.set(coarse);
  let points;
  for (let k=coarse.length;k<count;k++) {
    const x=pos[3*k],z=pos[3*k+2],t=(k-coarse.length)%2601;
    if (k<end && !t) {
      points=grid.fine.get(Math.floor(x/50)*2048+Math.floor(z/50));
      if (!points) throw Error('Unmatched terrain survey');
    }
    const i=Math.round((x-pos[0])/step),j=Math.round((z-pos[2])/step);
    if (i<0 || i>=width || j<0 || j>=width) throw Error('Survey outside tile');
    const paving=k<end && points.length>2601 && ((points[2601+(t>>3)]>>((t&7)*2))&3);
    out[k]=paving?neutral:coarse[j*width+i];
  }
  return out;
}

// Campus dressTile can split triangles into paved and planted patches.
// Replay its own cut list with one-hot colours to recover the exact class
// at every *new* vertex, including pavement using an existing corner.
// Only the few tiles with fitted grounds enter this path.
const markers=COVER_COL.map((_,c)=>c===1?[1,0,0]:c===11?[0,0,1]:[0,1,0]);
export function campusChannels(source,base,tile) {
  const mesh={...base,bs:tile.bs.slice(),col:new Float32Array(base.pos.length)};
  // The campus generator uses normal.y for its bank test and interpolates
  // the other two values at each cut. Pass UV1 through those two scratch
  // lanes to give the added vertices the original triangle's water data.
  const coast=tile.coast && new Float32Array(tile.pos.length/3*2);
  if(coast) {
    if(tile.coast.length!==base.pos.length/3*2) throw Error('Unmatched campus water data');
    coast.set(tile.coast);
    mesh.norm=base.norm.slice();
    for(let i=0;i<base.norm.length/3;i++) {
      mesh.norm[3*i]=coast[2*i];
      mesh.norm[3*i+2]=coast[2*i+1];
    }
  }
  shapeGround(source,mesh,markers);
  if(mesh.pos.length!==tile.pos.length) throw Error('Changed campus ground cuts');
  const out=new Uint8Array(mesh.pos.length/3);
  out.set(tile.landcover);
  for(let i=0;i<out.length;i++) {
    const k=i*3;
    if(mesh.col[k]) out[i]=woods;
    else if(mesh.col[k+1]) out[i]=neutral;
    else if(mesh.col[k+2]) out[i]=crops;
    if(coast && k>=base.pos.length) {
      coast[i*2]=mesh.norm[k];
      coast[i*2+1]=mesh.norm[k+2];
    }
  }
  return {landcover:out,coast};
}

export function terrainColours(col,cover) {
  if(col.length!==cover.length*3) throw Error('Unmatched terrain cover');
  const rgba=new Float32Array(cover.length*4);
  for(let i=0;i<cover.length;i++) {
    const tag=cover[i];
    if(tag!==woods && tag!==neutral && tag!==crops && tag!==255)
      throw Error('Unexpected terrain cover value');
    for(let k=0;k<3;k++) rgba[i*4+k]=Math.max(0,Math.min(1,col[i*3+k]));
    rgba[i*4+3]=tag/255;
  }
  return rgba;
}
