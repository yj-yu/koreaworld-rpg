// Samaksan, Uiamho station only. The lower end is the point of reference,
// so both the rig and this building move as finer terrain arrives.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHeritageBuilder, exportLeveled } from '../../lib/leveled-kit.mjs';
import { markHeritageGlb } from '../../lib/heritage-watermark.mjs';
import { bakeEntryLight, glass } from '../../lib/entry-light.mjs';
import { createLine } from '../../../public/cableways/line.js';
import { xz } from '../../../public/visit/places.js';

const id = 'cablecar-chuncheon-samaksan';
const path = p => fileURLToPath(new URL(p, import.meta.url));
const line = JSON.parse(readFileSync(path('../../../public/data/cableways/ropeways.json'))).lines
  .find(l => l.ends[0].hero === id);
const route = createLine(line, xz);
const yaw = -.764, angle = route.legs[0].yaw - yaw;
const { cos, sin, abs, max, exp } = Math, c = cos(yaw), s = sin(yaw);
const radius = 49, deck = route.at[0].deck;
const ring = (a,b,f,r) => [[a,f],[b,f],[b,r],[a,r]];
const turn = (x,z,ry) => [x*cos(ry) + z*sin(ry), z*cos(ry) - x*sin(ry)];
const places = [[-6.75,-13.82],[-.85,-13.92],[10.96,-13.92],[16.12,-13.72]];
const x0 = 35.8, count = 16, riser = .175, tread = .34, landing = 1.48, first = deck - 3*count*riser;
const lo = -15.56, hi = -11.16;
const flights = Array.from({length:3}, (_,i) => [x0-i*(count*tread+landing),first+i*count*riser]);
const joinX = +(flights[2][0] - count*tread).toFixed(3);
const tables = [-7.15,-1.68];
const wing = [-18,-5.5,.505];
const plan = { tables, wing, places, deck, angle, gauge: route.gauge, joinX,
  flights, count, riser, tread, landing, lo, hi };

// Register exactly the treads authored in Blender. platformAt uses offsets in
// the unrotated world axes. Collision rectangles instead use GLB local axes.
function registration() {
  const round = v => +v.toFixed(6);
  const world = pts => pts.map(([x,z])=>turn(x,z,yaw).map(round));
  const lift = (pts,h) => ({pts:world(pts),h:round(h)});
  const cafe = (a,b,f,r) => ring(a,b,f,r).map(([u,v]) => turn(u,v,wing[2]).map((n,i)=>n+wing[i]));
  const [cx,cz] = turn(...wing.slice(0,2),-wing[2]), ry = round(yaw+wing[2]);
  const shopBlock = (a,b,f,r,h) => [a+cx,b+cx,f+cz,r+cz,h,ry].map(round);
  const coll = [
    [-8,12,-8.15,20.6,deck],[-8,12,-8.35,-7.6,19],
    [12,35.4,-11,1.5,13.9],[12,32,1.5,7.6,deck],
    [-7.9,-7.1,19.8,20.6,18],[11.1,11.9,19.8,20.6,18],
    shopBlock(-13.62,11.5,-12.27,4.8,13.7),
    {pts:[[-27.5,5.2],[-5.6,-6.9],[-2.6,-1.4],[-24.5,10.7]],h:7.3},
    {pts:ring(-1.87,1.87,28.28,33).map(([u,v])=>turn(u,v,angle).map(round)),h:14.7},
    [-7.9,12,-9.58,-8,5.96],[-.45,10.2,-9.77,-9.4,1.5],
    // Kiosks stand to the left when facing the counter.
    [12.48,14.97,-11.95,-11,2.37],
    ...places.map(([u,v])=>[round(u-.18),round(u+.18),round(v-.18),round(v+.18),6.48]),
    [joinX,x0,-15.66,-15.44,8.42],[joinX,x0,-11.28,-11.02,8.42],
    [16.38,29.92,-16.19,lo,.91],
    // Deck and guard are overhead on the walk from the square.
    [-7.9,joinX,-16.01,-8.12,deck,null,6.27],
    [-7.9,joinX,lo-.06,lo+.09,8.43,null,7.26],
    [-8,-7.87,lo,-8.15,8.43,null,7.25],
    [-.67,10.4,-10.42,-9.15,5.12,null,4.89],
    [-8,12,-10.16,-8.28,12.5,null,12.18],
    [12,15.94,-11.74,-11,10.77,null,7.29],
    [16.53,16.7,lo,hi,7.1],
    ...tables.map(x=>shopBlock(x-.98,x+.98,-15.34,-13.78,1.55)),
    shopBlock(-13.48,-13.23,-16.49,-12,1.34),
    shopBlock(11.19,11.44,-16.49,-12,1.34),
    [-33.21,-32.79,7.79,8.21,3.4],
    [-27.18,-26.82,12.52,12.88,3.2],
    [16.84,17.16,12.84,13.16,2.7],
  ];
  const plat = [lift(ring(-7.94,joinX+.003,lo,hi+2.96),deck)];
  for (const [i,[x,h]] of flights.entries()) {
    const a=x-count*tread, grade=riser/tread;
    plat.push({pts:world(ring(a+.0001,x,lo,hi)),
      slope:[round(h+riser),s*grade,round(s*x),-c*grade,round(-c*x),riser]});
    if (i<2) plat.push(lift(ring(a-landing-.002,a+.002,lo,hi),h+count*riser));
  }
  // A shallow apron meets the existing ground. No alteration of road heights.
  for(const [pts,k,u] of [
    [ring(-3,8.55,-14.4,-9.4),0,0],
    [[[-3,-14.4],[-3,-9.4],[-7.4,-9.4]],.61/4.4,-3],
    [[[8.55,-14.4],[12,-9.4],[8.55,-9.4]],-.61/3.45,8.55],
  ]) plat.push({pts:world(pts),slope:[round(-.17+.122*14.4-k*u),round(.122*c-k*s),0,round(.122*s+k*c)]});
  // All the cafe steps have the bearing of the original chamfered wing.
  plat.push(lift(cafe(-13.48,11.44,-16.502,-12),.4));
  const [fx,fz]=turn(wing[0],wing[1],yaw);
  const grade=.16/.34;
  plat.push({pts:world(cafe(-13.48,11.44,-18.2,-16.5001)),
    slope:[-.24,cos(ry)*grade,round(18.2*cos(ry)-fz),sin(ry)*grade,round(18.2*sin(ry)-fx),.16]});
  return {coll,plat,walkSlope:true,viewColl:coll.map((_,i)=>i)};
}

const bell = (x,r)=>exp(-((x/r)**2));
function lighting(x,y,z,r,g,b) {
  const pane = glass(r,g,b) && r>.02;
  let warm=0, cool=0;
  const white=r>.8 && g>.69 && b>.60;
  const lamp=r>.95 && g>.61 && g<.85 && b<.51;
  if (lamp) return [.56,.07];
  if (z< -15.9 && x>14 && x<31 && white) return [.45,.17]; // existing lettering
  if (z< -7.4) {
    const front = bell(max(0,abs(x-3.7)-11.8),3.7);
    const ticket = bell(max(0,abs(x-4.86)-4.36),1.2)*bell(y-2,1.86);
    const porch = (bell(z+10.3,2.64)+.41*bell(z+13.6,1.7)) * front;
    const lobby = bell(y-9.45,2.67)*bell(z+8.7,2.8)*front;
    warm += porch*(.013*ticket+.037*bell(y-6.28,.95)+.029*bell(y-.26,.85))+.009*lobby;
    cool += .015*front*bell(y-7,3)*bell(z+13,4);
    if (pane) {
      const bay = (.62+.38*cos(x*1.12)) * (.73+.27*sin(2.73*x+1));
      warm += (.055 + .198*bay)*ticket*(y<2.8 ? 1:.18) +
        (.068 + .198*bay)*lobby*(y>10.7 ? .22:1) + (.013+.052*bay)*bell(y-2,1.36);
      cool += .009+.013*bell(y-3.65,2);
    }
    if (x>12 && x<15 && z< -11.93 && y>1.3 && y<2.1 && pane) cool+=.138;
    if (x>14 && z< -11) warm+=.057*bell(z+15,2.5)*bell(y-(35.8-x)*.43+1,1.8);
    if (x< -7) {
      // Under the awning of the angled cafe wing.
      warm += .039*bell(y-4.5,1.35);
      const paneDepth=sin(wing[2])*(x-wing[0])+cos(wing[2])*(z-wing[1])+12.14;
      if (pane && abs(paneDepth)<.24)
        warm += (.082+.051*cos(1.64*x+z))*bell(y-1.98,1.58);
    }
  }
  // Keep the cafe shade fabric non-luminous.
  if (x<-8 && z<-10 && pane && y>2.8 && y<3.55) return [.003,.004];
  if (z>0 && y>6) {
    warm+=.036*bell(y-10,3.65)*bell(x+1,15);
    cool+=.036*bell(y-14,3.2)*bell(x+1,11.5);
  }
  if (pane && z>=-7.4) { warm+=.032+.026*cos(x*1.4); cool+=.017; }
  return [warm,cool];
}

export async function finishStation(b) {
  const d=createHeritageBuilder(), dir=mkdtempSync(join(tmpdir(),'samaksan-'));
  try {
    const input=join(dir,'layout.json'), output=join(dir,'mesh.json');
    writeFileSync(input,JSON.stringify(plan));
    execFileSync(process.env.BLENDER || 'blender', [
      '-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1','-P',
      path('../../blender/gen_hero_cablecar_chuncheon_samaksan.py'),'--',input,output,
    ],{stdio:'inherit'});
    for (const [detail,colour,normal,points] of JSON.parse(readFileSync(output))) {
      const bucket = detail ? d : b;
      if (points.length===3) bucket.pushTri(0,...points,colour,normal);
      else bucket.pushQuad(0,...points,colour,normal);
    }
  } finally { rmSync(dir,{recursive:true,force:true}); }

  b.flat='all';
  const root=path('../../../public');
  const out=await exportLeveled({b,d,everyDevice:true,fineMargin:145},id,{
    root,finish:doc=>bakeEntryLight(doc,id+'_panel',lighting),
  });
  out.bytes=markHeritageGlb(id,join(root,'models/heroes',id+'.glb'));
  const file=path('./chuncheon.json'), data=readFileSync(file,'utf8');
  const pattern=/^\{"hero":\{"id":"cablecar-chuncheon-samaksan".*?\}(?=,?$)/gm;
  if (data.match(pattern)?.length!==1) throw Error('Expected one Samaksan row');
  const updated=data.replace(pattern,row=>{
    const e=JSON.parse(row);
    if(e.meta.ry!==yaw || e.hero.lat!==line.ends[0].at[0] || e.hero.lon!==line.ends[0].at[1]) throw Error('Station moved');
    e.hero.h=out.max[1];
    Object.assign(e.meta,{r:radius,yOff:0},registration());
    return JSON.stringify(e);
  });
  if (data!==updated) writeFileSync(file,updated);
  console.log(out);
}
