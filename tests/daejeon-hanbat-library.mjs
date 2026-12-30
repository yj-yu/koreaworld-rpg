import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {terracePads} from '../src/korea-stream.js';
import {checkCivic} from './helpers/civic-landmark.mjs';

// Using the full DEM and the overview should leave the entrance
// anchors alone. None of the changed samples can be on the tile seam.
const rows=JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads.filter(
  ([tx,tz,q])=>tx===38&&tz===139&&(q===5154||q===4733));
assert.deepEqual(rows.map(a=>[a[2],a[4]??0]),[[5154,0],[4733,1]]);
for(const [a,d,missing]of [[93.3,93,0],[93.1,92.8,0],[121.4,120.9,1]]){
  const N=105*105,Y=new Float32Array(N).fill(50),C=new Uint8Array(N);
  Y[5154]=missing?122.6:93.6;Y[4733]=d;
  terracePads(38,139,Y,C,new Uint8Array(N).fill(missing),rows);
  assert.ok(Math.abs(Y[4838]-(missing?122.5:a))<.001&&Math.abs(Y[4733]-d)<.001);
  assert.ok(Math.abs(Y[4942]-(missing?122.5:a)+.5)<.11);
  for(let q=0;q<N;q++)if(Y[q]!==50){
    assert.ok(q%105>=5&&q%105<14&&q>=42*105&&q<54*105);
  }
}

await checkCivic({
  id:'daejeon-hanbat-library',x:38064,z:139439,ry:-.9765,h:24.56,dem:93.27,
  entry:[-2.12,4.23],fallback:122.45,hidden:[4,4],clearance:5.74,pathClearance:1.14,meshClearance:1.14,excludeYards:true,
  clearWalk:[[-2.12,4.41],[-28.65,9.76],[-32.7,12.35],[16.44,26.7],[43.83,12.87],[-14.16,74.39]],
  check({walk,wall,roof,sight}){
    // Look down from below the lining. The shelf used to run across
    // the open centre of the barrel and the collision filled it in.
    for(const u of [14.23,15.45,15.98]){
      for(const v of [25.17,26.7,28.23])roof?.(u,v,.774,.028,6.22);
      wall(u,26.7,5.76,false);
      wall(u,26.7,7.44,true);
    }
    if(sight){
      for(const v of [25.17,26.08,27.32,28.23]){
        assert.ok(sight(12.96,v,5.76,16.56,v).map,'arched glazing at '+v);
      }
      // The glass handles have a narrower return at each end.
      // Check the shoulder from the side, clear of the vertical pull.
      for(let j=-1;j<=1;j++)for(const side of [-1,1]){
        const u=-2.12+1.744*j+.136*side;
        for(const y of [2.652,3.512]){
          assert.ok(!sight(u-.073,4.152,y,u-.019,4.152,.003).map);
        }
      }
      // The projecting gutters cap both ends of the auditorium arch.
      for(const v of [23.44,29.96]){
        assert.ok(!sight(9.31,v,4.37,10.078,v,.008).map);
      }
      for(let i=0;i<4;i++){
        // At the crown the rib must connect to the outer shell.
        const u=10.224+2.02*i;
        // The auditorium overhangs the two inner ribs.
        roof(u+.042,26.7,7.619,.008,8.35);
        assert.ok(!sight(u-.054,26.7,7.607,u,26.7,.006).map);
      }
    }
    const landing=.344;
    const plaza=v=>landing-.046*Math.max(0,v-16.28);
    // Sample real treads on both sides of their risers. The top landings
    // are covered. Start the vertical ray underneath the two canopies.
    for(const u of [-3.864,-2.12,-.376]){
      const flight=[[u,4.6,1.944],[u,7.17,1.944]];
      for(let i=0;i<10;i++){
        const v=7.23+(i+.5)*.421,h=1.944-.16*(i+1);
        flight.push([u,v,h]);
        roof?.(u,v,h,.05,4.88);
      }
      flight.push([u,16.28,landing],[u,40.58,plaza(40.58)]);
      walk(flight);
      roof?.(u,4.86,1.944,.05,4.88);
      wall(u,3.96,3.54,true);
    }
    const approach=[[43.681,13.87,-.05528]];
    for(let i=5;i>=0;i--)approach.push([41.64+.314*(i+.5),13.87,1.06472-.16*(i+1)]);
    approach.push([41.58,13.87,1.0634],[8.91,13.87,.34466],[-14.22,13.87,landing]);
    walk(approach);
    walk([[-2.12,5.08,1.944],[-13.12,5.08,1.944],[-27.48,5.08,1.144],
      [-28.76,5.08,1.144],[-28.76,9.68,1.144],[-27.48,9.68,1.144],
      [-14.22,9.68,landing+.8*1.1/14.36],[-14.22,11.38,landing+.8*1.1/14.36],
      [-14.22,11.5,landing],[-14.22,13.87,landing]]);
    for(const v of [24.824,26.7,28.576]){
      const h=plaza(v),points=[[-2.12,v,h],[8.84,v,h]];
      for(let i=0;i<6;i++){
        const u=8.88+.366*(i+.5),y=h+(.774-h)*(i+1)/6;
        points.push([u,v,y]);
        roof?.(u,v,y,.05,3.83);
      }
      points.push([16.42,v,.774]);
      walk(points);
      wall(16.78,v,2.14,true);
      roof?.(14.5,v,.774,.05,3.83);
    }
    const lower=plaza(32.68);
    const mid=.774-(.774-lower)*8.75/19.05;
    walk([[16.42,26.7,.774],[12.32,26.7,.774],[12.32,34.23,.774],[12.32,42.98,mid],
      [12.32,44.12,mid],[9.87,44.12,mid],[9.87,42.98,mid],[9.87,32.68,lower],
      [9.87,31.24,plaza(31.24)],[-2.12,31.24,plaza(31.24)]]);
    for(const v of [12.35,13.85,15.35]){
      const west=[[-2.12,v,landing],[-23.84,v,landing]];
      for(let i=0;i<25;i++){
        const u=-23.86-.353*(i+.5),y=landing-.126*(i+1);
        west.push([u,v,y]);
        roof?.(u,v,y,.05,.434);
      }
      walk(west);
    }
    for(const u of [-4.24,1.17]){
      const edge=plaza(40.64);
      const hill=edge-.14*(59.96-40.64);
      walk([[u,40.64,edge],[u,59.96,hill],[u,74.38,hill-.19*14.42]]);
    }
    wall(-10.49,21.3,1.4,true);
    wall(7.24,34.08,2.4,true);
    wall(7.14,17.43,2.4,true);
    roof?.(-15.5,-45.36,24.56);
    roof?.(-8.42,-35.63,22.714);
    roof?.(28.2,53.45,18.6);
    wall(-1.13,5.82,5.57,true);
    wall(11.98,26.7,5.32,false);
    wall(11.98,23.52,5.32,true);
    wall(11.98,26.7,2.66,false);
  }
});
