// Independent of the mesh fitter. Sample the original A2 lane centres
// between cross sections and check the corners of the same sedan each time.
import assert from 'node:assert/strict';
import { setFleetSpecs } from '../../src/fleet/specs.js';
import { readFileSync } from 'node:fs';
const data = JSON.parse(readFileSync(new URL('../../data/roads/approach-sections.json', import.meta.url)));
const { sections, street, step } = data;
const fleet = JSON.parse(readFileSync(new URL('../../public/data/world-static.json', import.meta.url)));
const { width, length } = setFleetSpecs(fleet.fleetSpecs).sedan_c;

function trace(coll, id, points, surface, accept) {
  let count=0, prev;
  for (let i=1; i<points.length; i++) {
    const {x,z} = points[i-1], vx = points[i].x-x, vz = points[i].z-z;
    const len=Math.hypot(vx,vz), dx=vx/len, dz=vz/len, n=Math.ceil(len*2);
    for (let j=0; j<n; j++) {
      const u=x+vx*j/n, v=z+vz*j/n;
      if (!accept(u,v)) continue;
      const h=surface(u,v,dx,dz), y=coll.roadAt(u,v,h+2.8,h);
      const msg=id+' '+[u,v,y,h].map(a=>Number(a).toFixed(2));
      assert.ok(Number.isFinite(y) && Math.abs(y-h)<1.5,'wrong level '+msg);
      if (prev!=null) assert.ok(Math.abs(y-prev)<.16,'step '+msg);
      assert.ok(!coll.push({x:u,z:v},width*.88,y+.6),'barrier '+msg);
      assert.equal(coll.roadCeilAt(u,v,y,y+4.5),Infinity,'ceiling '+msg);
      for (const a of [-.5,.5]) for (const b of [-.5,.5]) {
        const X=u+dx*length*a-dz*width*b, Z=v+dz*length*a+dx*width*b;
        assert.ok(Math.abs(coll.roadAt(X,Z,y+2.8,y)-y)<.5,'corner '+msg);
      }
      prev=y;
      count++;
    }
  }
  assert.ok(count>65,'too few lane samples '+id);
  return count;
}

export function through(coll, name, from, to, project, surface) {
  const { start, lanes }=sections[name];
  let count=0;
  for (const {dir,values,links} of lanes) {
    const points=[];
    for (let t=from; t<=to; t+=step) points.push(project(t,values[(t-start)/step]));
    if (dir<0) points.reverse();
    count+=trace(coll,links[0].id,points,surface,()=>true);
  }
  return count;
}

export function lowerTurns(coll, terrain) {
  let count=0;
  assert.equal(Object.keys(street).length,18);
  for (const [id,{approach,values}] of Object.entries(street)) {
    const points=[];
    for (let k=0;k<values.length;k+=2) points.push({x:values[k],z:values[k+1]});
    count+=trace(coll,id,points,terrain,approach ? (x)=>x>=423 && x<=644 :
      (x,z)=>z>=9948 && z<=10012);
  }
  return count;
}
