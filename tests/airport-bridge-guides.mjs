import assert from 'node:assert/strict';
import * as T from '../src/three-ns.js';
import { batch } from '../public/airports/geometry.js';
import { terminalInterior } from '../public/airports/terminal.js';
import { elbow, sill } from '../public/airports/boarding.js';

// Use local walking coordinates so the same checks apply at any heading.
const labels=[], marks=new Map(), empty={quad() {}};
const trim={
  quad(a,b,c,d,color) {
    if(a[2] <= elbow+4 || a[2] >= -19 || ![0x65e0bf,0xf6bd47].includes(color)) return;
    const dir=color===0x65e0bf ? 1 : -1;
    const points=[a,b,c,d];
    for(const [x,y] of points) {
      assert.ok(x*dir<0 && Math.abs(x)<.96,'keep right within the edge stripes');
      assert.ok(y>sill+.018 && y<sill+.04,'paint clears the deck joints');
    }
    const [tip,,wing]=points.sort((p,q)=>Math.abs(p[0]+dir*.46)-Math.abs(q[0]+dir*.46));
    assert.ok((tip[2]-wing[2])*dir>0,'point toward the matching destination');
    const station=Math.round(a[2]);
    const pair=marks.get(station) || [];
    pair.push(dir);
    marks.set(station,pair);
  }
};
terminalInterior({t:{door:0,u:1,v:0}}, {
  trim, light:empty, sleeve:empty, panes:empty, barrier:empty,
  security:batch(T,new T.Group(),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})), box() {}, lightbox() {},
  pt:(_,x,z,y)=>[x,y,z], label:(text,points)=>labels.push({text,points})
});
const exit=labels.find(({text,points})=>text.includes('Exit') && points.every(p=>p[2]<-18.5 && p[2]>-19));
assert.ok(exit,'hall exit faces people coming down the bridge');
assert.ok(exit.points[0][0]>exit.points[1][0]);
for(const [,y] of exit.points) assert.ok(y>sill+2 && y<sill+2.68,'visible below roof and above heads');
assert.ok(marks.size>=5);
for(const pair of marks.values()) assert.deepEqual(pair.sort(),[-1,-1,1,1]);
console.log('Bridge exit clearance and opposing floor directions passed');
