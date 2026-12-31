import {frame,source} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {gear} from './north-songo-tyres.js';
import {sheaf} from './north-songo-stooks.js';
import {straw,timber} from './north-songo-cloth.js';

const metal=0x454542,rust=0x925635,pale=0x4c8ebb,blue=0x2d688f,edge=0x264760;
const x=-11.311,z=-11.381,yaw=8;
const sides=[-1,1];

function flap(k,w){
  k.box(0,1.39,0,w,.451,.052,blue);
  k.box(0,1.647,0,w+.024,.063,.069,pale);
  k.box(0,1.148,0,w+.022,.061,.085,edge);
  for(const d of sides){
    const a=w*d*.466;
    k.box(a,1.413,.04,.064,.524,.037,edge);
    k.box(a,1.579,.074,.092,.066,.033,rust);
  }
  const count=Math.round(w/.902);
  for(let i=0;i<count;i++){
    const a=w*((i+.5)/count-.5);
    k.box(a,1.389,.031,w/count-.163,.314,.044,pale);
    k.box(a,1.39,.056,w/count-.199,.279,.011,0x38749a);
    k.box(a,1.146,.052,.272,.052,.063,metal);
    k.box(a,1.192,.046,.097,.117,.036,edge);
  }
}

export function* wagon(k,floor,block){
  const h=floor(x,z),q=frame(k,[x,h,z],yaw);
  yield* gear(q,-1.184,.523);
  yield* gear(q,1.143,.426);
  for(const d of sides){
    q.box(0,1.037,d*.496,3.545,.184,.149,metal);
    flap(frame(q,[0,0,d*.998],d===1?0:180),3.671);
    flap(frame(q,[d*1.817,0,0],-d*90),1.997);
    q.box(-1.809,1.004,d*.742,.148,.152,.302,metal);
    q.box(-1.887,1.004,d*.708,.018,.107,.143,0xa12c2a);
    q.box(-1.887,1.004,d*.821,.018,.107,.061,0xe59332);
    q.box(-1.676,.808,d*.791,.056,.435,.36,0x443e35);
    rod(q,[1.139,.634,d*.541],[3.134,.369,0],.044,metal);
    yield;
  }
  q.box(1.237,.805,0,.321,.291,.594,rust);
  q.box(2.826,.388,0,.103,.747,.126,metal);
  q.box(2.826,.022,0,.254,.042,.187,rust);
  q.box(3.178,.364,0,.293,.089,.133,rust);
  for(let j=0;j<8;j++)
    q.box(0,1.142,j*.241-.843,3.583,.087,.237,0xd3d2c5,timber);
  block(x,h,z,3.818,2.119,1.704,yaw);
  const [u,,v]=q.point([2.617,.46,0]);
  block(u,h,v,1.477,.529,.829,yaw);
}

export function* load(k,floor){
  const r=source(21103),q=frame(k,[x,floor(x,z),z],yaw);
  // The short cut ends face each other under the upper cross layer.
  q.box(0,1.459,0,3.562,.559,1.903,0xe2ba7a,straw);
  for(const d of sides){
    for(let i=0;i<10;i++){
      const u=(i-4.5)*.362,v=-d*.048;
      const t=frame(q,[u,1.958+.087*r(),v],(d>0?0:180)+(r()-.5)*8,-1.738+.091*r());
      sheaf(t,r,1.225+.077*r());
      yield;
    }
  }
  for(let j=-2;j<=2;j++){
    for(let i=-1;i<=1;i++){
      const turn=(i+j)%2?90:-90;
      const t=frame(q,[i*1.103+turn/153,2.174+.058*r(),.349*j],turn+5*r(),-1.56);
      sheaf(t,r,1.138);
    }
    yield;
  }
  for(const d of sides){
    const x=d*.995,cord=0x906336;
    for(const s of sides){
      rod(q,[x,1.152,s*1.074],[x,1.855,s*1.219],.013,cord);
      rod(q,[x,1.855,s*1.219],[x,2.385,s*.724],.013,cord);
    }
    rod(q,[x,2.385,-.724],[x,2.385,.724],.013,cord);
  }
}
