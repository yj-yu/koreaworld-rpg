// The former wire mill in Mangmi. The open square lies between two sheds.
// All distances here are relative to the existing map origin. The roof grid
// is rotated into the GLB, so no extra rotation goes on the landmark itself.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { exportLeveled } from '../leveled-kit.mjs';
import { markHeritageGlb } from '../heritage-watermark.mjs';
import { bakeEntryLight, glass } from '../entry-light.mjs';

const id='busan-mangmi-culture-factory';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const yaw=Math.atan(.075), c=Math.cos(yaw), s=Math.sin(yaw), angle=+yaw.toFixed(5);
const point=(u,v)=>[c*u+s*v,c*v-s*u].map(n=>+n.toFixed(5));
const rect=(a,b,f,t)=>[[a,f],[b,f],[b,t],[a,t]];
const level=.49, edge=-47, grade=.147, side=.152;
const front=-40.85, step=.385, rise=.17, last=front-14*step;
const runs=[[-46.9,-41.06],[-37.85,-32.34],[-29.06,-23.47]];
const columns=[-.63,9.63];
const aisles=[[-.21,1.14],[7.86,9.21]];
// A continuous ramp under the bridge with triangular flares on both sides.
// The exposed edges disappear under both the coarse and the fine terrain.
const shoulder=level+grade*(-50-edge);
const ramps=[
  [rect(-4,13,-64,edge),level-grade*edge,0,grade],
  [[[-4,-64],[-4,-50],[-28,-50]],shoulder+4*side+50*grade,side,grade],
  [[[13,-64],[37,-50],[13,-50]],shoulder+13*side+50*grade,-side,grade],
  // Return the last exposed edge into the gap beside the long hall.
  [rect(30.5,37,-50,-46),shoulder+13*side-50*grade,-side,-grade],
];
// Columns must land on the actual bridge polyline. Its control points
// were rotated separately from the adjacent shed grid.
function supports(path) {
  return [-47,-32,-21,-10,4.5,17,28].map(u=>{
    const i=path.findIndex(p=>p[0]>u),[x,z]=path[i-1],[a,b]=path[i];
    return [u,+(z+(u-x)/(a-x)*(b-z)).toFixed(4)];
  });
}

function footprint(piers) {
  const solid=(a,b,f,t,h,low)=>low===undefined?[a,b,f,t,h,angle]:[a,b,f,t,h,angle,low];
  const coll=[
    solid(-43.5,-26.5,-20,34,8),solid(-39,-26.5,-50,-20,7.5),
    solid(-26.5,-18.5,-50,31,6.8),solid(-18.5,-3.805,-50,28,8),
    solid(-4,13,-21.175,28,8),solid(12.805,30.5,-50,28,8),
    solid(-1,32,28,40,7.5),solid(31.5,49.25,-46,11,14.5),solid(34,43,11,42,7),
    solid(-39.6,-26.6,-101,-70,7.5),solid(-26.6,-8.6,-101,-70,8),
    solid(39,46,-58,-51,11.4),
    {pts:[[-6,-82],[5,-83],[11,-79],[25,-80],[24,-76],[12,-72],[6,-76],[-5,-76]],h:4.4},
    {pts:[[-8,-68],[0,-69],[9,-68],[4,-63],[-7,-64]],h:3.6},
    // The lift shaft and the enclosed frame at the far end of the walk.
    solid(-7.96,-3.66,-61.18,-50.82,13.4),solid(33.82,39.18,-59.18,-50.42,13.4),
    ...piers.map(([u,v])=>solid(u-.216,u+.216,+(v-1).toFixed(2),+(v+1).toFixed(2),9.48)),
    solid(1.14,7.86,last,front,level+14*rise),
    solid(-.33,9.33,edge-.075,edge+.084,4.01),
    solid(-.33,-.21,edge,front,4.01),solid(9.21,9.33,edge,front,4.01),
    ...columns.flatMap(u=>runs.map(([a,b])=>solid(u-.45,u+.45,a,b,4.45))),
    solid(-4,-.36,-49.7,-21.34,5.56,3.94),solid(9.36,13,-49.7,-21.34,5.56,3.94),
    solid(-4,13,-23.26,-21,8.9,4.04),
    solid(-4,13,-50.3,-47.43,6.88,4.72),
  ];
  const plane=(pts,h,du=0,dv=0)=>({
    pts:pts.map(p=>point(...p)),slope:[+h.toFixed(6),dv*c-du*s,0,du*c+dv*s],
  });
  const plat=[
    plane(rect(-4,13,edge-.001,-20.9),level),
    ...ramps.map(q=>plane(...q)),
    plane(rect(-3.89,12.89,-23.085,-20.98),level+.147),
    plane(rect(-.21,9.21,edge,last+.001),level+14*rise),
  ];
  for (const [u,v] of aisles) {
    const k=rise/step;
    plat.push({pts:rect(u,v,last,front).map(p=>point(...p)),
      slope:[level+rise,-c*k,-c*front,-s*k,-s*front,rise]});
  }
  return {coll,plat,walkSlope:true,viewColl:coll.map((_,i)=>i),emissiveNight:1.2,yOff:0};
}

export function courtyard(L,path) {
  const piers=supports(path);
  const dir=mkdtempSync(join(tmpdir(),'mangmi-'));
  try {
    const input=join(dir,'plan.json'), output=join(dir,'mesh.json');
    writeFileSync(input,JSON.stringify({yaw,piers,level,edge,grade,side,front,step,rise,last,ramps,runs,columns,aisles}));
    execFileSync(process.env.BLENDER||'blender',[
      '-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1','-P',
      join(root,'scripts/blender/gen_hero_busan_mangmi_culture_factory.py'),'--',input,output,
    ],{stdio:'inherit'});
    for(const [fine,hex,normal,v] of JSON.parse(readFileSync(output))){
      const k=fine?L.d:L.b;
      if(v.length===3) k.pushTri(0,...v,hex,normal);
      else k.pushQuad(0,...v,hex,normal);
    }
  } finally { rmSync(dir,{recursive:true,force:true}); }
  L.everyDevice=true;
  L.fineMargin=84;
  L.write=async (local,key)=>{
    if(key!==id) throw Error('Unexpected Mangmi asset '+key);
    const report=await exportLeveled(local,key,{root:join(root,'public'),finish:doc=>bakeEntryLight(doc,id+'_panel',lighting,-yaw*180/Math.PI)});
    report.bytes=markHeritageGlb(key,join(root,'public/models/heroes',key+'.glb'));
    register(footprint(piers));
    return report;
  };
}

// Merge the single-line record without changing siblings.
function register(changes) {
  const file=join(root,'public/data/landmarks-meta.json'), raw=readFileSync(file,'utf8');
  const rows=JSON.parse(raw).meta.filter(x=>x.id===id);
  if(rows.length!==1 || rows[0].ry || rows[0].glb!=='models/heroes/'+id+'.glb') throw Error('Unexpected Mangmi record');
  const before=JSON.stringify(rows[0]);
  if(!raw.includes(before)) throw Error('Expected compact landmark metadata');
  const after=JSON.stringify({...rows[0],...changes});
  if(after!==before) writeFileSync(file,raw.replace(before,after));
}

const bell=(x,r)=>Math.exp(-((x/r)**2));
function lighting(u,y,v,r,g,b) {
  if(r>.92 && g>.55 && g<.84 && b<.47)return [.53,.06];
  const pane=glass(r,g,b)&&b>.09;
  let w=0,k=0;
  if(v< -20.8 && v> -50.25 && u> -4.14 && u<13.14){
    const z=v+21.8, end=bell(z,4);
    const x=Math.abs(u-4.5);
    const arcade=bell(x-7.38,2.75), top=bell(y-4.47,1.25);
    // Pools of light are broken up by the posts. Blue paint below the
    // flaking yellow coat remains visible in the shadows.
    const wash=.42+.58*Math.sin(v*.82)**2;
    if (x>4.86 && x<5.39 && y<4.38 && r>.22)
      w+=wash*(.315*bell(y-3.96,1.52)+.061*bell(y-1.67,1.16));
    if (x>=4.52 && x<5.57 && y<1.95)
      w+=.11*wash*bell(y-.86,.91);
    if (x>4.44 && y>4.13 && y<5.56)
      w+=.072*wash*bell(y-4.87,.77);
    if (y>6.31 && x>8.36) w+=.175*bell(y-6.51,.24);
    if (v< -46.95 && y>5.14 && y<9.5) k+=.036;
    w+=.044*arcade*wash*(top+1.08*bell(y-.75,1.1))+.064*end*bell(y-.52,1.97);
    if(pane && x>7.91 && y<4.29){
      const panel=.5+.5*Math.sin(v*1.17+u*.6);
      w+=.007+.274*panel**2*bell(y-2.225,1.16);
      k+=.019+.065*(1-panel)*bell(y-2.56,1);
    }
    if(z> -1.13 && y>=5){k+=.158*bell(y-6.54,2.2); w+=.047;}
    if(z> -1.1 && y>1 && y<3.85 && pane) w+=.168;
    if(z>0 && y>=.63 && y<2 && x<4.38) w+=.115*bell(x-3.19,1.19);
    if(v< -40.1 && x<4.8 && y>.54 && y<4.1)
      w+=.044*bell(x-3.56,1.3)+.019;
    if(x<5.45 && y<1)w+=.028*bell(4.75-x,1.39);
  } else if(v< -49.8 && v> -64 && y<10.1) {
    w+=.026*bell(y-1.62,2.8)*bell(v+51,5.5);
    if(pane && y>1.1 && y<9.2)w+=.118;
    k+=.021*bell(y-7,2);
  } else if(pane && y>1 && y<10.65 && (u>44||u< -35||v>26||v< -65)) {
    w+=.045*(1+.64*Math.cos(.75*u+v*.94));
    k+=.013;
  }
  return [w,k];
}
