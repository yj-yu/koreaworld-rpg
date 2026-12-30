import assert from 'node:assert/strict';
import fs from 'node:fs';
import {checkCivic} from './helpers/civic-landmark.mjs';
import {checkGroundPoints} from './helpers/landmark-grounds.mjs';

// Leave the lamps along the hillside path alone. From the bend
// onwards their replacements stand on the deck or the roof garden.
checkGroundPoints({
  keep:[['lamp',153999.1,299415.9],['lamp',153978.2,299393.2]],
  replace:[['lamp',154003.3,299420.4],['lamp',154022.2,299448.1],['lamp',154050.8,299532.3]],
});

const data=k=>JSON.parse(fs.readFileSync('public/'+k+'.json','utf8'));
const site='geoje-arts-center';
const entry=.34,garden=13.94,quay=24.82;
const base=(tx,u,v)=>105*(51+v/10)+(tx===153?102:2)+u/10;
const pads=data('data/korea-atlas').cfg.pads;
function points(tx,u,v){
  const k=base(tx,u,v);
  const matches=pads.filter(([a,d,p])=>a===tx&&d===299&&k===p);
  assert.equal(matches.length,1);
  const [,,,cells]=matches[0];
  const map=new Map(cells.map(([n,y])=>[n+k,y]));
  assert.equal(map.size,cells.length);
  assert.ok(!map.has(k));
  for(const [j,y] of map)assert.ok(j>=0&&j<105**2&&Number.isInteger(y));
  return map;
}
const west=points(153,0,80),east=points(154,0,80);
assert.ok(west.size>70&&east.size>65);
for(let v=-80;v<=70;v+=10)for(let u=-20;u<=20;u+=10)
  assert.equal(west.get(base(153,u,v)),east.get(base(154,u,v)),'split hillside at '+[u,v]);
// The southern parking rows follow their own hillside. Both tiles
// must stop grading before they flatten the upper end of each bay.
for(const [u,v] of [[-20,50],[-10,60],[0,60],[-10,70],[0,70]]){
  assert.ok(!west.has(base(153,u,v))&&!east.has(base(154,u,v)),'parking grade at '+[u,v]);
}
const street=points(154,90,20),terrace=points(154,80,20);
assert.equal(street.get(base(154,80,20)),-2);
for(const k of terrace.keys())assert.ok(!street.has(k));

// At its western corner the garden starts 5.32 m into a ten metre
// terrain cell. Check the slope under the slab, including the offset
// of the terrace datum from the harbour entrance.
const datum=street.get(base(154,80,20));
for(let v=-30;v<=20;v+=10){
  const height=u=>(datum+terrace.get(base(154,u,v)))/10;
  const corner=height(40)*.468+height(50)*.532;
  assert.ok(Math.max(corner,height(50))<garden-.82,'hillside cuts the garden at '+v);
}

function stair(x,v,y,count,run,rest){
  const line=[[x,v,y]];
  for(let i=0;i<count;i++){
    v+=run;
    y+=2.72;
    line.push([x,v,y]);
    if(i<count-1)line.push([x,v+=rest,y]);
  }
  return line;
}
await checkCivic({
  id:site,x:154000,z:299490,ry:0,h:46.12,dem:8.3,
  excludeYards:true,entry:[90,20],fallback:3.5,hidden:[15,15,15],
  clearance:4.3,pathClearance:4.3,meshClearance:4.3,
  // At five row ends the sides of a bay reach the cut in the hill
  // even when its centre is on the original ground. Exclude both
  // ends of each exposed stripe and check the next complete bay.
  parkingCells:{
    clip:[[153951,299533],[153959,299539],[153965,299537],[153981,299549],
      [153963,299539],[153979,299541],[153989,299549],[153993,299551],
      [153995,299549],[154047,299593],[154091,299573],[154095,299567],[154097,299563]],
    keep:[[153961,299541],[153979,299545],[153987,299551],[153991,299553],
      [154045,299595],[153979,299551],[153955,299541],[154093,299577],[154087,299579]],
  },
  check({wall,walk,roof,floor,sight,nightAt}){
    // Check the stone beneath each canopy and the ends of both
    // guide strips. Neither trim may introduce a change in level.
    for(const [x,z] of [[29.72,9.14],[16.38,-16.66]]){
      for(const [u,v] of [[1.14,.43],[6.71,-3.93],[6.71,3.93]]){
        roof?.(x+u,z+v,quay+.024,.005,quay+1.22);
        floor?.(x+u,z+v,quay,quay);
      }
    }
    // Sample the first raised stroke of each Korean name through
    // the shade. The backing stays dark between the strokes.
    if(nightAt){
      for(const [front,z,y,rise,offset] of [[33.532,9.14,quay,2.846,.371],
        [19.79,-16.66,quay,2.827,.327],[76.911,17.05,entry,2.796,.259]]){
        const v=z+offset;
        const rgb=nightAt(front+1.6,v,y+rise,front+.046,v,.007);
        assert.deepEqual([...rgb],[204,232,253]);
        assert.ok(!sight(front+1.6,z+.61,y+2.73,front+.024,z+.61,.007).emissiveMap);
      }
    }
    // One row skirts the upper balustrade, the other stands on the
    // annex garden. A lamp placed on bare terrain can vanish in a slab.
    for(const [x,z,h] of [[-1.57,-63.06,quay],[13.85,-51.51,quay],[41.22,-5.09,quay],
      [48.8,22.2,quay],[47.9,4.9,garden],[49,16.1,garden],[50.8,42.3,garden]]){
      wall(x,z,h+1.24,true);
      roof?.(x,z,h+4.46,.012,h+5.31);
      if(nightAt)for(const side of [-1,1]){
        const face=.118*Math.cos(Math.PI/6);
        const rgb=nightAt(x+side*.52,z,h+4.17,x+side*face,z,.006);
        assert.deepEqual([...rgb],[255,212,134]);
      }
    }
    for(const offset of [-1.81,0,1.81]){
      const x=86.17+offset,k=45.11+offset;
      walk([[94.91,17.05+offset,-.64078],[89.59,17.05+offset,entry],[74.71,17.05+offset,entry]]);
      walk([[x,17.05,entry],...stair(x,29.26,entry,5,6.96,1.45),
        [x,72.83,garden],[70,72.83,garden],[60,61.3,garden],[k,61.3,garden],
        ...stair(k,56.82,garden,4,-7.04,-5.02/3),
        [k,20.59,quay],[35.51,20.59,quay],[35.51,9.14+offset,quay],[30.52,9.14+offset,quay]]);
      walk([[36.64,9.14,quay],[36.64,-1.12,quay],[27.9,-16.66+offset,quay],[17.12,-16.66+offset,quay]]);
    }
    for(const [x,z,y] of [[73.95,17.05,entry],[29.72,9.14,quay],[16.38,-16.66,quay]]){
      wall(x-.03,z,y+1.46,true);
      // A fresh arrival has no previous floor. The roof garden must
      // not capture someone spawning outside the annex.
      floor?.(x+.76,z,y,Infinity);
      sight?.(x+2.1,z+.42,y+1.193,x+.067,z+.42);
      for(const edge of [-1.386,-1.134,1.134,1.386])
        sight?.(x+2.1,z+edge,y+1.193,x+.195,z+edge);
      roof?.(x+1.3,z,y,.04,y+2);
      roof?.(x+1.3,z,y+2.862,.06,y+3.31);
    }
    // The approach descends into the ground, with no exposed lip.
    // The east forecourt stands half a metre above the quay. Its
    // returns and the shoulders under the long stair need stone faces.
    for(const x of [82.04,89.59]){
      const out=x<86?-1:1;
      sight?.(x+out,25.634,.041,x,25.634);
    }
    sight?.(82.54,30.372,.066,82.54,29.26);
    sight?.(91.12,9.39,-.091,91.12,10.66);
    roof?.(94.78,17.1,-.617,.021);
    roof?.(86.17,36.94,3.06,.045);
    roof?.(60.2,61.4,garden,.06);
    // The serpentine walk and the large circle are separated by turf.
    // Look under the strings of lights to check all three surfaces.
    roof?.(66.84,44.26,garden+.017,.004,garden+1);
    roof?.(67.36,44.26,garden,.004,garden+1);
    roof?.(67.91,44.26,garden+.043,.004,garden+1);
    sight?.(67.34,44.26,garden+.011,67.02,44.26,.004);
    sight?.(66.98,44.26,garden+.026,67.72,44.26,.06);
    if(nightAt){
      const bulb=nightAt(73.36,28.75,garden+2.626,72.472,28.75,.004);
      assert.ok(bulb[0]>200&&bulb[2]<170,'warm pendant by the harbour rail');
    }
    roof?.(45.11,49.18,16.66,.045);
  }
});
