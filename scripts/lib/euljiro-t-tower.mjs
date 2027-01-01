// The original name pin is west of the lot's centroid. Everything from
// the south entrance to the eastern pad uses that same origin.
import assert from 'node:assert/strict';
import { officeKit } from './teheran-office.mjs';
import { skWindows } from './sk-t-glass.mjs';
import { skLobby } from './sk-t-lobby.mjs';
import { skWall,deck } from './sk-t-wall.mjs';

const steel=0x71818c,frame=0x97a4af,shadow=0x354659;
const fix=v=>+v.toFixed(3);
function top(kit){
  const {site:{h,landing:[x,z]},rect,volume,proxy,block,sides,plant,uv,helipad,nameplate}=kit;
  const outline=[-28.31,38.09,-8.62,17.97];
  // Keep the helipad set in from the east screen. The western end
  // houses the exhaust stacks. Cooling arrays occupy the middle.
  const collar=rect(...outline),rim=h-.51;
  for(const [i,w] of sides(collar).entries()){
    const {length:l,extrusion:rib,surface}=w;
    const length=i%2?17:44;
    surface(0,l,deck,rim,0,uv('reveal'));
    surface(l,0,deck,rim,-.41,uv('vent'));
    rib(-.01,l+.01,rim-.14,rim,-.42,.07,steel,frame);
    for(let j=0;j<=length;j++){
      const t=l*j/length;
      surface(t-.061,t+.061,deck,rim,.127,frame);
      if(j%4===0)w.end(t+.061,deck,rim,.127,0,steel);
    }
    for(const y of [deck+.54,deck+2.7,rim-.5])
      rib(0,l,y,y+.09,0,.082,steel);
    if(i===1 || i===3)nameplate(w,i===1?l-6.68:6.68,deck+1.38,.29,3.61,'T타워');
    const ends=[[0,-.41],[l,-.41],[l,.07],[0,.07]].map(([a,b])=>{
      const [x,,z]=w.p(a,0,b);return [x,z];
    });
    volume(ends,deck,rim);
  }
  proxy([...outline,deck,rim,0x485e71],0);
  const pad=helipad(x,z,14.48,14.12,deck,h,0xa4aaa9);
  volume(rect(...pad.slice(0,4)),deck,h,0);
  const core=[-26.61,-8.28,-7.1,7.43];
  block(...core,deck,h-1.15,steel,frame);
  volume(rect(...core),deck,h-1.15);
  for(const w of sides(rect(...core)))w.surface(.42,w.length-.42,deck+.4,h-1.5,.05,uv('vent'));
  for(const a of [-23.76,-20.8,-17.84,-14.88]){
    block(a-.91,a+.91,-4.8,-3.01,h-1.15,h-.51,steel,shadow);
    volume(rect(a-.91,a+.91,-4.8,-3.01),h-1.15,h-.51);
  }
  for(const v of [-3.51,2.61,8.73])for(const u of [-1.56,9.37]){
    plant(u,v,9.66,4.59,deck,3.96);
    volume(rect(u-4.83,u+4.83,v-2.295,v+2.295),deck,deck+4.024);
  }
  for(const a of [-7.11,3.88,14.94]){
    block(a-.19,a+.19,-6.23,12.77,deck,deck+.42,frame);
    volume(rect(a-.19,a+.19,-6.23,12.77),deck,deck+.42);
  }
  for(const [a,b] of [[-27.32,-7.67],[37.12,-7.67],[-27.32,16.98],[37.12,16.98]]){
    const box=[a-.19,a+.19,b-.19,b+.19];
    block(...box,deck,h-.33,steel);
    block(...box,h-.33,h,0xc83924);
    volume(rect(...box),deck,h);
  }
}

export async function skTower(site){
  const kit=officeKit(site,skWindows);
  const coll=[],far=[],walls=[];
  const proxy=(shape,wall)=>{far.push(shape);walls.push(wall);};
  const volume=(pts,low,h,lift=false)=>coll.push({pts:pts.map(p=>p.map(fix)),low:fix(low),h:fix(h),lift});
  const building={...kit,site,volume,proxy,coll};
  const porch=skLobby(building);
  skWall(building);
  top(building);
  assert.equal(Math.max(...coll.map(p=>p.h)),site.h);
  return {asset:await kit.finish(),coll,far,walls,porch};
}
