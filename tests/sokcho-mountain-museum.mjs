import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';
import {toLocal} from '../scripts/lib/modern-kit.mjs';

// Measure the two oblique elevations from their original map corners.
// Test both the rendered treads and the surface the walker follows.
const ry=2.0944;
const local=(x,z)=>toLocal(x,z,ry);
function edge([x,z],[X,Z]){
  const span=Math.hypot(X-x,Z-z),c=(X-x)/span,s=(Z-z)/span;
  return (u,d,h)=>[x+u*c-d*s,z+u*s+d*c,...(h==null?[]:[h])];
}
const main=edge(local(30.24,3.87),local(23.9,-10.25));
const side=edge(local(22.79,11.01),local(21.64,4.21));
const pool=edge(local(-38.58,-12.12),local(-10.18,10.14));
const wing=edge(local(-8.28,21.55),local(41.31,21.92));
const street=edge(local(14.24,-7.82),local(-35.17,-31.01));
const garden=edge(local(-10.18,10.14),street(-8,-17.3));
await checkCivic({
  id:'sokcho-mountain-museum',x:137872,z:-70593,ry,h:22.76,dem:55.46,
  excludeYards:true,entry:local(20,-10),fallback:44.46,hidden:[12],clearance:28.53,pathClearance:25.07,meshClearance:25.07,
  clearWalk:[main(10.9,17.51),side(1.86,.87),pool(10.26,7.74),pool(28.14,17.24),wing(43.72,-4.6)],
  check({wall,floor,walk,roof,sight}){
    for(const u of [9.68,10.99,12.27]){
      walk([main(u,.82,.564),main(u,10.8,.564),main(u,20.19,.914),main(u,39.47,.914-19.28*3.944/20.51)]);
      wall(...main(u,.136),1.91,true);
      wall(...main(u,1.14),4.49,false);
      wall(...main(u,1.14),4.85,true);
      roof?.(...main(u,1.09),5.19,.03,6.21);
      roof?.(...main(u,2.76),.564,.06,3.1);
    }
    for(const u of [1.06,1.86,2.73]){
      walk([main(u-6.21,9.22,.564),side(u,11.63,.564),side(u,.79,.564)]);
      wall(...side(u,.03),2.1,true);
      wall(...side(u,1.15),4.29,true);
      roof?.(...side(u,1.07),4.82,.04,5.13);
    }
    if(sight){
      // The narrow door is on the right of two fixed panes. Check
      // the transom, the pull and the joins in the bronze fascia.
      const across=(u,y,d)=>sight(...side(u,2.4),y,...side(u,d),.005);
      for(const u of [.58,1.76,2.88]){
        assert.ok(across(u,1.87,.035).map);
        assert.ok(across(u,3.6,.035).map);
      }
      across(2.88,2.86,.114);
      across(2.47,1.78,.142);
      across(1.76,1.296,.089);
      across(1.26,4.51,1.783);
      wall(...side(1.4,1.1),4.093,true);
      wall(...side(1.4,1.1),3.91,false);
    }
    wall(...main(.19,10.14),2.87,true);
    // Climb both flights, turn into the gallery and leave through
    // the second opening. The garden and flight have different axes.
    for(const i of [-1,0,1]){
      const u=10.41+.78*i,d=8.34+.65*i,a=28.17+1.46*i;
      const v=-2.51+.81*i,q=6+.97*i,g=-4.12+2.72*i;
      walk([pool(a,40.73,1.84-21.66*6.46/22.81),pool(a,19.07,1.84),pool(a,d,1.84),
        pool(25.18,d,1.84),pool(20.86,d,3.76),pool(19.28,d,3.76),pool(14.96,d,5.68),
        pool(u,d,5.68),pool(u,v,5.68),pool(36.92,v,5.68),
        garden(q,-1.53,5.68),garden(q,1.89,5.68),wing(4.39,g,5.68),wing(16.35,g,5.68),
        wing(25.74,g,9.12),wing(45.85,g,9.12)]);
      wall(...pool(u,.211),9.21,true);
      wall(...garden(q,.14),9.83,true);
      roof?.(...pool(u,1.29),5.68,.03,8.36);
      roof?.(...pool(u,-2.37),5.68,.06,8.36);
      roof?.(...garden(q,1.52),5.68,.05,7.98);
      roof?.(...wing(45,g),9.12,.09);
    }
    for(const a of [14.96,20.86])for(let j=0;j<12;j++)
      roof?.(...pool(a+.36*j+.17,8.36),(a===14.96?5.68:3.76)-.16*j,.05);
    for(let j=0;j<22;j++)
      roof?.(...wing(16.35+9.39*(j+.5)/22,-5.4),5.68+3.44*(j+1)/22,.04);
    for(const d of [7.07,9.62]){
      wall(...pool(17.21,d),5.56,true);
      wall(...pool(23.51,d),3.08,true);
    }
    walk([[11.07,-3.72],[21.18,-3.72],[25.14,-4.18],[28.48,-7.98],
      [30.05,-9.76],[35.68,-9.76],[36.39,-7.32],[36.82,-2.29]].map(([u,d])=>pool(u,d,5.68)));
    // A landing on the observation roof must leave the floor and
    // benches solid, even directly above the lower walk.
    for(const v of [-4.19,-8.51,-11.44]){
      walk([street(6.62,v,16.63),street(46.7,v,16.63)]);
      roof?.(...street(21.89,v),16.63,.04);
      wall(...street(2.51,v),18.1,true);
    }
    wall(...street(24.4,-.13),17.72,true);
    wall(...street(25.71,-15.15),16.98,true);
    wall(...garden(4.12,1.2),6.91,true);
    wall(...garden(7.97,1.2),6.91,true);
    roof?.(...garden(5.33,1.69),9.88,.04);
    wall(...pool(32.61,-6.54),7.12,true);
    wall(...pool(29.87,.02),6.57,true);
    wall(...pool(29.87,.02),2.91,true);
    wall(...pool(20.06,8.33),3.34,true);
    floor?.(...pool(20.06,8.33),3.76,3.74);
    roof?.(...pool(18.83,3.49),1.69,.05);
    roof?.(...pool(18.83,-3.88),16.63,.09);
  },
});
