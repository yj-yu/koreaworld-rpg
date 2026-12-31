import {loggia} from './north-sasum-loggia.js';

// U-shaped house on the far side of the footpath. Three distinct
// contacts leave the grass court between the two wings accessible.
const wheat=0xe8cb95,cream=0xf5e4cc,clay=0xad7358,plinth=0x866658;
const tile=0x9c5036,wood=0x754538,glass=0x46575c;
export function row(m){
  const low=-2.537,step=3.039;
  function part(x,z,w,d){
    m.block(x,low,z,w+.069,.613-low,d+.088,plinth);
    m.block(x,.612,z,w,8.547,d,wheat);
    m.block(x,9.117,z,w+.53,.168,d+.53,cream);
  }
  part(4.932,0,8.792,34.796);
  for(let j=0;j<3;j++){
    const h=.836+j*step;
    for(const s of [-1,1]){
      for(const v of [1.675,4.734,7.784,11.388,14.78]){
        const tall=v>10;
        m.pane(9.365,h,s*v,tall?2.568:1.752,tall?2.07:1.608,glass,0,-1);
      }
      for(const u of [3.117,6.776])m.pane(u,h,17.45*s,2.103,1.663,glass,s);
      for(const v of [3.524,7.318])m.pane(.484,h,v*s,1.933,1.651,glass,0,1);
    }
    if(j)m.pane(.484,h,0,1.494,1.534,glass,0,1);
  }
  for(const s of [-1,1]){
    for(const d of [9.815,13.068,16.435])m.block(9.402,.407,d*s,.356,8.83,.382,cream);
    for(const h of [.664,3.698,6.74])m.block(9.407,h,13.111*s,.42,.202,6.952,cream);
  }
  m.block(.374,-.564,0,.328,2.666,2.008,wood);
  m.block(-.148,-.696,0,1.649,.384,2.559,plinth);
  m.block(-.091,2.12,0,1.821,.239,3.18,cream);
  for(const s of [-1,1])m.block(-.827,-.49,s*1.129,.21,2.665,.25,clay);
  const gable=(y,w)=>[[4.932-w,y],[4.839,10.566],[5.025,10.566],[4.932+w,y]];
  const roof=gable(9.24,4.871);
  for(const s of [-1,1]){
    const a=4.932+s*4.871;
    const p=[[a,9.24,-17.81],[a,9.24,17.81],[4.932,10.608,17.81],[4.932,10.608,-17.81]];
    m.face(s<0?p:p.reverse(),tile);
    m.block(a,9.126,0,.133,.147,35.631,wood);
    const end=roof.map(([x,h])=>[x,h,s*17.407]);
    m.face(s<0?end:end.reverse(),cream);
  }
  m.block(4.93,10.569,0,.226,.169,35.747,tile);
  m.hit(4.932,0,8.793,34.803,10.61);
  for(const s of [-1,1]){
    const z=13.583*s;
    part(-4.389,z,9.857,7.606);
    loggia(m,z,s);
    for(const a of [-1,1]){
      const v=z+4.245*a;
      m.block(-4.63,9.125,v,10.614,.152,.151,wood);
      const span=[[-9.945,9.243,v],[.814,9.243,v],[.814,10.339,z],[-9.945,10.339,z]];
      m.face(a>0?span:span.reverse(),tile);
      m.block(-8.992,.526,z+a*3.552,.694,8.678,.676,clay);
      for(let j=0;j<3;j++){
        for(const u of [-6.965,-3.921,-.992])m.pane(u,.947+j*step,z+a*3.854,1.974,1.467,glass,a);
        m.pane(-9.37,1.017+j*step,z+a*1.653,2.039,1.52,glass,0,1);
      }
    }
    m.face([[-9.334,9.238,z-4.162],[-9.334,9.238,z+4.162],
      [-9.334,10.321,z+.077],[-9.334,10.321,z-.077]],cream);
    m.block(-4.512,10.295,z,10.864,.144,.244,tile);
    m.block(-6.721,9.414,z-.652,.623,1.505,.65,clay);
    m.block(-6.721,10.887,z-.652,.728,.135,.718,cream);
    m.hit(-4.389,z,9.855,7.61,10.341);
  }
}
