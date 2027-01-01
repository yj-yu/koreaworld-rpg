import { facilities } from './seoul-facilities.js';
import { softShapes } from './soft-shapes.js';

// Fit a representative bank to the hall. Counts describe a whole station,
// not one entrance. Keep a wide passage at the left end of the bank.
export function readerTypes(station,line) {
  const counts=!station.regional && facilities[station.name]?.gate?.[line];
  const [arms=0,flaps=0,open=0,wide=0]=counts || [];
  const n=arms+flaps+open, types=[];
  for(let i=0;i<5;i++) {
    const sample=(i+.5)*n/5;
    types.push(sample<arms?'tripod':sample<arms+flaps || !n?'flap':'open');
  }
  if(wide) types[4]='wide';
  return types;
}
export const pitch=1.43;
export const laneAt=x=>Math.max(-2,Math.min(2,Math.round(x/pitch)));

export function createReaders({T,root,soft,lights,station,line,H,gate,floor,material}) {
  const types=readerTypes(station,line.id);
  const ink=0x15191c, alloy=0x8394a0, seal=0x39434a, pale=0xd9dddb;
  const lanes=[], leaves=[];
  // Housings with rounded noses: brushed steel body, dark glass top that
  // slopes to the reader, a display and a direction sign at both approaches.
  const half=.17, long=1.62, straight=long/2-half;
  function rounded(x,b,h,w,length,hex,o) {
    const s=length/2-w;
    soft.box(w*2,h,s*2,x,b+h/2,gate,hex,{...o,sharp:true});
    for(const e of [-1,1]) soft.turn([[w,b],[w,b+h-.012],[w-.012,b+h],[0,b+h]],x,0,gate+e*s,hex,{...o,n:12,arc:Math.PI,from:e>0?-Math.PI/2:Math.PI/2});
  }
  for(let i=0;i<=5;i++) {
    const x=(i-2.5)*pitch;
    soft.object(x,gate,7);
    soft.shade(half*2,long,x,H+.005,gate,floor,{k:34,spread:.42,dark:.67,fill:false});
    rounded(x,H,.09,half+.012,long+.024,ink,{});
    rounded(x,H+.09,.80,half,long,alloy,{k:3});
    rounded(x,H+.89,.045,half+.014,long+.028,seal,{});
    rounded(x,H+.935,.03,half+.002,long,ink,{far:false});
    for(const s of [-1,1]) {
      const nose=gate+s*straight;
      // Service hatches, their seam and lock, and a padded slot for the flap.
      for(const e of [-1,1]) {
        soft.box(.008,.56,.50,x+s*half,H+.45,gate+e*.36,seal,{sharp:true,far:false});
        soft.box(.012,.545,.485,x+s*half,H+.45,gate+e*.36,alloy,{k:3,r:.004,far:false});
        soft.box(.016,.03,.03,x+s*half,H+.62,gate+e*.54,ink,{r:.006,far:false});
      }
      soft.box(.02,.62,.075,x+s*half,H+.57,gate,ink,{r:.008});
      soft.box(.022,.035,1.15,x+s*half,H+.82,gate,ink,{r:.01});
      // Reader: a tilted head with the card pad, and the fare display behind it.
      soft.box(.29,.075,.36,x,H+.995,gate+s*.60,seal,{rx:s*.16,r:.03});
      soft.box(.262,.012,.325,x,H+1.032,gate+s*.606,ink,{rx:s*.16,r:.005,far:false});
      soft.box(.2,.008,.19,x,H+1.032,gate+s*.655,0x2f7fc4,{rx:s*.16,r:.003});
      soft.box(.13,.006,.075,x,H+1.036,gate+s*.657,0xe9f3f8,{rx:s*.16,far:false});
      soft.box(.25,.13,.06,x,H+1.02,gate+s*.36,ink,{rx:s*.42,r:.02});
      lights.push([.19,.066,.006,x,H+1.03,gate+s*.394,0x4fa9cf,s*.42]);
      // Sign on the nose. The glass follows the round end.
      soft.turn([[half+.006,.63],[half+.006,.84]],x,H,nose,ink,{n:8,arc:1.9,from:(s>0?0:Math.PI)-.95});
      const z=nose+s*(half+.012);
      if((s<0 && i===5) || (s>0 && i===0)) {
        for(const d of [-1,1]) lights.push([.024,.15,.008,x,H+.735,z,0xff4239,0,0,d*.785]);
      } else {
        lights.push([.024,.12,.008,x,H+.725,z,0x47ff89]);
        for(const d of [-1,1]) lights.push([.026,.078,.008,x+d*.024,H+.765,z,0x47ff89,0,0,d*.785]);
      }
      soft.box(.15,.03,.012,x,H+.40,nose+s*half,seal,{r:.005,far:false});
    }
  }
  // Rail between the last housing and the wall, bent from one round bar.
  for(const side of [-1,1]) {
    const a=side*3.79,b=side*4.02;
    soft.object(side*4,gate,8);
    soft.tube([[a,H+.02,gate],[a,H+.86,gate],[a+side*.03,H+.94,gate],[a+side*.09,H+.97,gate],[b,H+.97,gate]],.022,alloy,{k:3,n:8});
    soft.tube([[a,H+.25,gate],[b,H+.25,gate]],.016,alloy,{k:3,n:7});
    soft.box(.2,.6,.012,(a+b)/2,H+.6,gate,0xbfd3da,{r:.005});
  }
  for(const [i,type] of types.entries()) {
    const x=(i-2)*pitch;
    if(type==='tripod') {
      const axle=new T.Group();
      axle.name='metro-reader-tripod';
      axle.position.set(x-.48,H+.78,gate);
      axle.rotation.z=-Math.PI/4;
      root.add(axle);
      // Hub and three polished bars turn as one piece.
      const rotor=armOf(axle);
      soft.object(x,gate,8);
      soft.turn([[.10,-.12],[.12,.02],[.10,.07],[0,.075]],x-.53,H+.79,gate,seal,{n:12,rz:-Math.PI/4});
      lanes.push((v,d)=>{rotor.rotation.x=v*d*2*Math.PI/3;});
    } else if(type==='open') lanes.push(()=>{});
    else {
      const from=leaves.length;
      for(const s of [-1,1]) leaves.push([x+s*.53,H+.60,gate,s]);
      lanes.push(v=>{for(let j=from;j<from+2;j++) pose(j,1-.983*v);});
    }
  }
  function armOf(parent) {
    const arm=softShapes(T,{base:H,name:'metro-reader-arm'});
    for(let j=0;j<3;j++) {
      const a=j*Math.PI*2/3, at=d=>{const q=d*.7071; return [q,q*Math.cos(a),q*Math.sin(a)];};
      arm.tube([at(.06),at(.80),at(.815)],t=>t>.99?.012:.021,0xc9d0d2,{k:3,n:10});
      arm.tube([at(.70),at(.79)],.0225,0xf0b129,{n:10});
    }
    arm.turn([[.055,-.03],[.075,.01],[.055,.05],[0,.06]],0,0,0,seal,{n:12,rz:-Math.PI/2});
    return arm.build(material,parent);
  }
  // Every flap of the bank is one instance of a soft edged paddle.
  let paddles;
  const mat=new T.Matrix4(), turn=new T.Matrix4().makeRotationY(Math.PI), last=[];
  function pose(j,open) {
    if(last[j]===open) return;
    last[j]=open;
    const [x,y,z,s]=leaves[j];
    mat.makeScale(open,1,1);
    if(s<0) mat.premultiply(turn);
    mat.setPosition(x,y,z);
    paddles.setMatrixAt(j,mat);
    paddles.instanceMatrix.needsUpdate=true;
  }
  if(leaves.length) {
    const flap=softShapes(T,{base:H,name:'metro-gate-flap'}), hold=new T.Group();
    // Quarter round outer corners, from the slot at 0 to the middle of the lane.
    const outline=[[0,-.27],[-.37,-.27],[-.465,-.20],[-.50,-.09],[-.50,.09],[-.465,.20],[-.37,.27],[0,.27]];
    flap.tube(outline.map(([x,y])=>[x,y,0]),.021,pale,{n:4});
    for(let k=1;k<outline.length-2;k++) {
      const [x0,y0]=outline[k],[x1,y1]=outline[k+1], w=Math.min(-x0,-x1), h=Math.abs(y1-y0);
      flap.box(w,h+.002,.026,-w/2,(y0+y1)/2,0,0x2c7fb5,{sharp:true});
    }
    for(const s of [-1,1]) flap.turn([[.075,.003],[0,.003]],-.29,0,s*.014,0xf2f5f5,{n:12,rx:s*Math.PI/2});
    for(const s of [-1,1]) flap.box(.1,.024,.008,-.29,0,s*.017,0xd0392c,{sharp:true});
    const {geometry}=flap.build(material,hold);
    paddles=new T.InstancedMesh(geometry,material,leaves.length);
    paddles.name='metro-reader-flaps';
    root.add(paddles);
    for(let j=0;j<leaves.length;j++) pose(j,1);
  }
  return {types,dispose(){paddles?.dispose();},update(lane,amount,z,direction) {
    for(let i=0;i<5;i++) {
      const progress=types[i]==='tripod'?Math.max(0,Math.min(1,.5+direction*z/.94)):amount;
      lanes[i](i===lane+2 && amount>0?progress:0,direction);
    }
  }};
}
