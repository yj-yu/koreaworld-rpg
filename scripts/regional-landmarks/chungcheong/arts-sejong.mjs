// node scripts/regional-landmarks/chungcheong/sejong.mjs arts-sejong-center
// node scripts/regional-landmarks/register-bespoke.mjs
// The stage, auxiliary hall and service court retain the original outlines.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLeveled, exportLeveled } from '../../lib/leveled-kit.mjs';
import { WALL, rect, outward, prism, parapet, wallFrame, pane, rib, letters } from '../../lib/modern-kit.mjs';
import { id, plan, approaches } from './sejong-approach.mjs';
import { colours, surfaces } from './sejong-glass.mjs';

function stage({b,d}) {
  const {fly, room, yard} = plan;
  const conc = '#c9c5bb', hs = 30.5, head = 20.4;
  prism(b, fly, -6, hs, '#bfbab0', {roofHex:'#cfcabd'});
  parapet(b, fly, hs, .6, '#d5dad6', {t:.5});
  // Glass lantern above the limestone fly tower.
  const Q = outward(fly), dy = (hs+.3-head)/5;
  Q.forEach((p,i) => {
    const f = wallFrame(p,Q[(i+1)%4]), n = Math.round(f.L/2.4);
    for (let k=0; k<5; k++) {
      const y = head + k*dy;
      pane(b, f, 0, f.L, y, y+dy, .18, ['#c0cdc8','#c9d4cf','#bccac6'][k%3], WALL);
      pane(b, f, 0, f.L, y-.06, y+.06, .24, '#8b9793', WALL);
    }
    for (let k=1; k<2*n; k++) {
      const u = k*f.L/(2*n);
      pane(d, f, u-.035, u+.035, head, hs+.3, .23, '#96a29e', WALL);
    }
    for (const y of [12.7,14.6,16.5,18.4,20.3])
      pane(d, f, .05, f.L-.05, y, y+.033, .042, '#ada99d', WALL);
    for (let k=1; k<n; k++) {
      const u = k*f.L/n;
      pane(d, f, u-.016, u+.016, 12.55, head, .038, '#ada99d', WALL);
    }
  });
  const face = wallFrame(fly[0],fly[3]), L=face.L;
  const dir = [(fly[3][0]-fly[0][0])/L, (fly[3][1]-fly[0][1])/L];
  // Facing the west plaza. Keep the existing hand-lettered name only.
  const marker = wallFrame(fly[3],fly[0]);
  pane(b, marker, .1, L*.29, head+.1, hs+.2, .30, '#e07a3c', WALL);
  pane(b, marker, .4, L*.39, head-1.7, head-.15, .10, '#7b929c', WALL);
  for (let k=0; k<=12; k++) {
    const u=.4+(L*.39-.4)*k/12;
    pane(d,marker,u-.032,u+.032,head-1.7,head-.15,.15,'#354147',WALL);
  }
  const [x,,z] = marker.at(L*.147, 0, .31);
  letters(b, '세종예술의전당', {x,z,y:head+1.3,h:1.35,dir,hex:'#2f3563',depth:.1});

  // Seven sets of exhaust louvres with narrow transverse rails.
  const at = (u,v) => [0,1].map(i =>
    (1-v)*((1-u)*fly[0][i]+u*fly[1][i])+v*((1-u)*fly[3][i]+u*fly[2][i]));
  for (let k=0; k<7; k++) {
    const a=.1+k*.127, z=a+.085;
    prism(b, [at(.12,a), at(.88,a), at(.88,z), at(.12,z)], hs-.2,hs+.7,
      '#4d5254',{roofHex:'#6d7070'});
    for(let i=0; i<6; i++) {
      const u=.14+i*.124, pts=[at(u,a),at(u+.06,a),at(u+.06,z),at(u,z)];
      d.pushQuad(WALL, ...pts.map(([x,z])=>[x,hs+.78,z]), '#a5a69f', [0,1,0]);
    }
  }
  // Dark shelter and ventilated auxiliary room rising from the same slab.
  prism(b, room, -3,11.4, '#b5b0a5',{roofHex:conc});
  prism(b, [[-29.5,-29.5],[-12.6,-22.6],[-18.6,5],[-35.6,.4]],11.4,12.4,
    '#4a4d4f',{bottom:true,roofHex:conc});
  for (const f of [wallFrame(room[3],room[0]),wallFrame(room[0],room[1])]) {
    const n=Math.round(f.L/1.32);
    pane(b,f,.06,f.L-.06,5.25,11.3,.06,'#41484d',WALL);
    for (let k=1; k<n; k++)
      rib(d,f,k*f.L/n-.065,k*f.L/n+.065,5.25,11.3,.06,.31,'#a3a49f',{under:false});
    for(let y=5.41; y<11.3; y+=.28)
      pane(d,f,.06,f.L-.06,y,y+.135,.16,'#737a79',WALL);
  }
  prism(b,yard,-6,3,'#bdbbb3',{roofHex:'#d3cfc3'});
  parapet(b,yard,3,.5,conc);
  for(let i=0; i<12; i++) prism(d,rect(-48+i*2,-46.9+i*2,21.4,24.6),3,3.5,'#85888a');
}

export async function buildSejongArts() {
  const site = new URL('../bespoke/'+id+'.json',import.meta.url);
  const entry = approaches(JSON.parse(readFileSync(site)));
  const model = createLeveled({seed:25,flat:'all'});
  stage(model);
  const tmp = mkdtempSync(join(tmpdir(),'sjac-'));
  try {
    const input=join(tmp,'plan.json'), output=join(tmp,'front.json');
    writeFileSync(input,JSON.stringify({...plan,colours}));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1',
      '--python-exit-code','1','-P',join(import.meta.dirname,'../../blender/sejong_arts.py'),
      '--',input,output],{stdio:['ignore','inherit','inherit']});
    for (const [near,colour,a,p,q] of JSON.parse(readFileSync(output)))
      if (!(near?model.d:model.b).pushTri(WALL,a,p,q,colour)) throw Error('Degenerate glass or stone');
  } finally {
    rmSync(tmp,{recursive:true,force:true});
  }
  model.everyDevice = true;
  const report = await exportLeveled(model,id,{root:join(import.meta.dirname,'../../../public'),finish:surfaces});
  if (report.full>12259 || report.drawCalls!==1 || report.bytes>646340 || report.max[1]!==entry.hero.h)
    throw Error('Check Sejong cost and scale '+JSON.stringify(report));
  writeFileSync(site,JSON.stringify(entry,null,1)+'\n');
  console.log(JSON.stringify(report));
}
