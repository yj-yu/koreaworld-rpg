// Independent coverage test for the walking map. Walk through indexed faces
// in a near road mesh. Orphaned survey vertices must not open a crossing.
import assert from 'node:assert/strict';
import { plan, cellOf } from '../../public/nav/nav.js';

export async function checkCrossingGrid(g, meshes, x, z, span) {
  const { grid } = await plan(g,x-span,z-span,x+span,z+span,{cache:false,budget:1e9});
  assert.equal(grid.C,1);
  const marks = new Uint8Array(grid.kind.length);
  for (const {idx,detail,uv,pos,norm} of meshes) {
    for (let t=0;t<idx.length;t+=3) {
      const a=idx[t], b=idx[t+1], c=idx[t+2];
      if (detail[a]!==2 || norm[3*a+1]+norm[3*b+1]+norm[3*c+1]<=1.35) continue;
      const ax=pos[3*a], az=pos[3*a+2], bx=pos[3*b], bz=pos[3*b+2], cx=pos[3*c], cz=pos[3*c+2];
      if (Math.max(pos[3*a+1],pos[3*b+1],pos[3*c+1])>g.heightAt((ax+bx+cx)/3,(az+bz+cz)/3)+2.5) continue;
      const u=bx-ax, v=bz-az, q=cx-ax, r=cz-az, det=u*r-v*q;
      if (Math.abs(det)<1e-9) continue;
      const x1=Math.max(ax,bx,cx), z1=Math.max(az,bz,cz);
      // Short trips start at a fractional offset even with metre cells.
      const x0=grid.x0+Math.ceil(Math.min(ax,bx,cx)-grid.x0);
      const z0=grid.z0+Math.ceil(Math.min(az,bz,cz)-grid.z0);
      for (let j=z0;j<=z1;j++) for (let i=x0;i<=x1;i++){
        const s=(r*(i-ax)-q*(j-az))/det, w=(u*(j-az)-v*(i-ax))/det;
        if (s<-1e-6 || w<-1e-6 || s+w>1+1e-6) continue;
        const k=cellOf(grid,i,j);
        if (k<0 || grid.kind[k]===2) continue;
        const lane=uv[2*a+1]*(1-s-w)+uv[2*b+1]*s+uv[2*c+1]*w;
        marks[k] |= lane>=-1e-5 && lane<=3.60001 ? 1 : 2;
      }
    }
  }
  const result={zebra:0,extra:0,stopOrArrow:0,missing:0};
  for(let i=0;i<marks.length;i++) {
    const route=grid.kind[i]===3;
    if (marks[i]&1) {
      result.zebra++;
      if(!route) result.missing++;
    } else if(route) {
      result.extra++;
      if(marks[i]&2) result.stopOrArrow++;
    }
  }
  console.log('Pedestrian map',x,z,grid.kind.length,result);
  assert.ok(result.zebra>0);
  assert.equal(result.missing,0,'visible crossing missing from the walking map');
  assert.equal(result.extra,0,'unmarked path was classified as a crossing');
}
