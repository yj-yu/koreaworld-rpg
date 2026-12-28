// Daejeon Arts Center. The stage tower, wings, roof, skylight and anchor
// stay in daejeon-civic.mjs. This file owns only the foreground of the hall.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { latLonToXZ } from './heritage-park-kit.mjs';
import { markHeritageGlb } from './heritage-watermark.mjs';
import { finishSite, rect } from './modern-kit.mjs';
import { stageFinish } from './daejeon-stage-surfaces.mjs';

const { cos, sin, PI } = Math, rad = PI / 180, round = v => +v.toFixed(4) || 0;
// Heights here are relative to the streamed ground. Only the GLB has yOff.
const plan = {
  x: 24, z: 3, pivot: 1, deck: 2.32, drum: 25.5, post: 30.1,
  door: 25.82, glass: 2.71, brim: 3.02, gates: [22.5,37.5,52.5,67.5],
  top: 42.1, steps: 15, run: .44, rise: .15, base: 55.8,
  arc: 7.5, wing: 56.2, lower: 0, upper: 13.82, lamp: [60,54],
};
export const paving = plan.deck - plan.pivot;
const { x, z, deck, top, steps, rise, run, base, arc, wing, lower, upper } = plan;
const toe = top + (steps-1)*run, ground = round(deck - steps*rise);
function polar(t, r, side=0, u=x, v=z) {
  const c = cos(t*rad), s = sin(t*rad);
  return [round(u+r*c-side*s), round(v+r*s+side*c)];
}
function curve(a,b,r,n=Math.ceil((b-a)/arc),centre=[]) {
  return Array.from({length:n+1}, (_,i) => polar(a+(b-a)*i/n,r,0,...centre));
}
const band = (a,b,r,q,n) => [...curve(a,b,q,n),...curve(a,b,r,n).reverse()];
export const front = curve(0,90,top);

// Land a complete tread on both streamed terrain surfaces. Only nodes
// adjoining the foot of the stairs and the brick approach are adjusted.
// The first node supplies a reference height, never a surveyed elevation.
function grade(cx,cz) {
  const nodes=[[35790,133130,0]];
  for(let i=35780;i<=35870;i+=10) for(let j=133120;j<=133200;j+=10) {
    const u=i-cx,v=j-cz;
    const edge=Math.hypot(Math.max(0,u-x-10),Math.max(0,v-z-10));
    const plaza = u>=x-10 && v>=z-10 && edge<=base && Math.hypot(u-x+10,v-z+10)>=toe-.5;
    const landing = u>=lower-10 && u<=upper+10 && v>=wing+(toe-top)-10 && v<=wing+(toe-top)+12;
    if(plaza || landing) nodes.push([i,j,0]);
  }
  return [{nodes,level:null}];
}

function planSite(site, outline, sky) {
  const {gates, door, glass, post, drum, brim} = plan;
  const coll=[], plat=[];
  function wall(pts,h,low) {
    coll.push(low==null ? {pts,h} : {pts,h,low});
  }
  function surface(pts,...slope) {
    plat.push({pts,slope:slope.length===1?[...slope,0,0]:slope});
  }
  // The original raised podium had a visible top but no walking surface.
  // The solid blocks entry from the retaining faces, not from the steps.
  wall(outline,deck);
  surface(outline,deck);
  surface(band(0,90,toe-.03,base),ground);
  for(let a=0;a<90;a+=arc) {
    // Each planar fan points along its bisector. Use the game's discrete
    // slope to follow all 15 risers instead of storing individual polygons.
    const t=(a+arc/2)*rad, q=cos(arc*rad/2), k=-rise/(run*q);
    const pts=[polar(a,top-.04,-.003),polar(a,toe+.004,-.003),
      polar(a+arc,toe+.004,.003),polar(a+arc,top-.04,.003)];
    surface(pts,deck,k*sin(t),-z-top*q*sin(t),k*cos(t),-x-top*q*cos(t),rise);
  }
  surface(rect(lower,upper,wing-.04,wing+toe-top+.005),deck,-rise/run,-wing,0,0,rise);
  surface(rect(lower,upper,wing+toe-top-.04,wing+toe-top+1.92),ground);

  // Closed glass at the footprint and two different overhangs above it.
  wall(curve(0,180,drum,36),16.64);
  // Allow ten centimetres below the downlights for the elevated camera.
  wall(band(0,90,25.35,30.76,18),deck+4.38,deck+3.56);
  wall(band(0,90,25.35,26.14,18),deck+3.67,deck+2.47);
  for(const t of [7.5,82.5]) {
    wall([polar(t,25.1,-2.28),polar(t,25.73,-2.28),
      polar(t,25.73,2.28),polar(t,25.1,2.28)],deck+2.57);
  }
  for(const t of gates) {
    const centre=polar(t,door);
    wall(curve(t-90,t+90,glass,10,centre),deck+2.54);
    wall(curve(t-90,t+90,brim+.105,10,centre),deck+2.98,deck+2.41);
  }
  for(let t=0;t<=90;t+=15) wall(band(t-.84,t+.84,post-.46,post+.46,1),deck+3.85);
  wall(rect(1.64,11.4,29.87,34.59),deck+3.75);
  // Two stone returns close the entry beam at both ends. Keep the
  // side doors around the posts free, including the floor below.
  for(const t of [0,90])wall(band(t-.62,t+.62,25.32,29.81,1),deck+3.77);
  wall(sky,3.4);
  wall(rect(14.5,18.1,42,55.6),4.19);
  for(const u of [lower,upper])wall(rect(u-.09,u+.09,wing-.42,wing+toe-top+.45),deck+1);
  for(const a of [0,90])wall(band(a-.13,a+.13,top-.52,toe+.44,1),deck+1);
  const [lx,lz]=polar(...plan.lamp);
  wall(rect(lx-.21,lx+.21,lz-.21,lz+.21),9.7);
  // Keep the original solids. Their heights need to include the one metre
  // model offset, as do the posts, glazing and awnings above.
  for(const s of site.coll) {
    if(Array.isArray(s))coll.push([...s.slice(0,4),s[4]+site.yOff]);
    else wall(s.pts,s.h+site.yOff);
  }
  // A camera looking up from the plaza can meet the hull from below.
  wall(rect(-17.5,65.2,-31.8,35.4),25,17.99);
  const [cx,cz]=latLonToXZ(site.lat,site.lon);
  const pads=grade(cx,cz);
  const yard=[[19,-2],...curve(0,90,base+3),[19,66],[-3,66],[-3,50],[19,41]];
  const yards=[yard.map(([u,v])=>[round(cx+u),round(cz+v)])];
  return {coll,plat,viewColl:coll.map((_,i)=>i),walkSlope:true,pads,yards};
}

export async function finishStage(b, d, outline, sky, site) {
  const scratch=mkdtempSync(join(tmpdir(),'stage-'));
  try {
    const script=fileURLToPath(new URL('../blender/gen_hero_arts_daejeon_center.py',import.meta.url));
    const file=join(scratch,'layout.json'), mesh=join(scratch,'terrace.json');
    writeFileSync(file,JSON.stringify(plan));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1',
      '--python-exit-code','1','-P',script,'--',file,mesh],{stdio:'inherit'});
    for(const [i,[rows,indices]] of JSON.parse(readFileSync(mesh,'utf8')).entries()) {
      const count=(i?d:b).pushIndexedMesh(0,
        rows.map(p=>p.slice(0,3)),rows.map(p=>p.slice(3,6)),
        rows.map(p=>[(248+p[6])/255,p[7]/255,p[8]/255]),indices);
      if(count*3!==indices.length)throw Error('Dropped faces in the foyer');
    }
  } finally { rmSync(scratch,{recursive:true,force:true}); }
  b.flat='all';
  const {yards,...placement}=planSite(site,outline,sky);
  const entry=await finishSite(b,{...site,...placement},{d,finish:stageFinish({b,d})});
  // Keep the plaza out of the automatic parking generator. No land cover,
  // streets, registry entries or tree radii are changed outside this approach.
  const path=fileURLToPath(new URL('../regional-landmarks/bespoke/'+site.id+'.json',import.meta.url));
  writeFileSync(path,JSON.stringify({...entry,yards},null,1)+'\n');
  markHeritageGlb(site.id,fileURLToPath(new URL('../../public/'+entry.meta.glb,import.meta.url)));
}
