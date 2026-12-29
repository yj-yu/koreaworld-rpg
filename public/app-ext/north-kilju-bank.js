// An intermittent thread of water below the balustrade. The west
// bend follows OSM w205783845. The smaller pools and cart track are
// fitted to the local terrain, with their widths estimated by eye.
import {rod} from './north-moorings.js';
import {silt,water} from './north-kilju-cement.js';
const {abs,PI,cos,sin,max,min}=Math;
const bark=0x675946;
function stream(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>8)/16777216;
}
const bends=[[-43,31],[-34,20],[-27,11],[-23,7.15],[-21,6.3],[-17,4.3],[-10,3.58],[-7,3.46],[0,2],[5,-0.2],[11,-2.8],[30,-3.34],[42,-3.12]];
function bend(z) {
  const i=bends.findIndex(a=>a[0]>=z);
  if(i<=0)return i===0?bends[0][1]:bends.at(-1)[1];
  const [a,b]=bends[i-1],[p,q]=bends[i];
  return b+(q-b)*(z-a)/(p-a);
}
function cobble(k,x,y,z,w,h,d,paint,rnd){
  const t=2*rnd(),m=[x-w*.05,y+h,z];
  function at(i){
    const a=1.256637*i+t;
    return [x+w*cos(a),y-.019,z+d*sin(a)];
  }
  for(let j=0;j<5;j++)k.face(at(j),at(j+1),m,null,paint,silt,.63);
}
export function* bank(k,land){
  const rnd=stream(595),sides=[-1,1];
  const colours=[0xc4b699,0xd5cbb0,0x898374,0xaba48f,0xa8a4a0];
  const y=-5.451;
  function strip(z,w){
    const centre=bend(z)+.19*sin(.79*z);
    const half=1.042+.432*cos(.47*z)+.123*sin(.971*z);
    return [centre+w*half,y,z];
  }
  for(let i=0;i<90;i++){
    const v=i-45;
    const flow=i%7===0?0xcccecc:0xc2c4c2;
    const a=strip(v,-1),b=strip(v,1),d=strip(v+1,-1),e=strip(v+1,1);
    const c=strip(v,-.494),f=strip(v+1,-.494);
    const g=strip(v,.461),h=strip(v+1,.461);
    k.face(a,c,f,d,0xe2d9c2,water,.957);
    k.face(c,g,h,f,flow,water,.981);
    k.face(g,b,e,h,0xd9d2c0,water,.961);
    for(const side of sides){
      const p=strip(v,side),q=strip(v+1,side);
      const x=p[0]+side*(.381+.192*rnd()),r=q[0]+side*.364;
      k.face(p,q,[r,y-.027,v+1],[x,y-.027,v],0x8b8060,silt,.74);
    }
    if(i%2){
      const p=strip(v+.294,-.684+rnd());
      k.face([p[0],y+.005,p[2]],[p[0]+.417,y+.005,p[2]+.046],
        [p[0]+.091,y+.005,p[2]+.072],null,0xffffff,water);
    }
    if(i%20===18)yield;
  }
  // A hard-packed foot track passes under the southern bay.
  for(let i=0;i<74;i++){
    const v=i*.75-27;
    function step(u,d){
      const z=v+u*.75,r=1+.119*sin(z*.94)+.084*cos(z*3.623+d);
      const x=-2.71-.142*z-.0032*z*z-.441*sin(z*.23)+d*r;
      return [x,land(x,z)+.034,z];
    }
    k.face(step(0,-.53),step(0,.53),step(1,.53),step(1,-.53),0xceb182,silt);
    for(const side of sides){
      const a=step(0,.53*side),b=step(1,.53*side),c=step(1,.8*side),d=step(0,.8*side);
      c[1]-=.046;d[1]-=.046;
      k.face(a,b,c,d,0xb8a377,silt,.912);
    }
    if(i%23===0)yield;
  }
  for(let i=0;i<229;i++){
    const z=79*rnd()-37,side=i%2?-1:1;
    const x=bend(z)+side*(.491+3.54*rnd()*rnd());
    if(abs(z)<8&&abs(abs(x)-6.86)<1||abs(z+12.82)<1.75&&abs(x-7)<1.081)continue;
    const w=.046+.252*rnd()**2;
    cobble(k,x,land(x,z),z,w,w*(.347+.56*rnd()),w*(.61+.59*rnd()),colours[i%5],rnd);
    if(i%35===0)yield;
  }
  // Dried leaves and spiked seed heads on the outside of the bend.
  for(let i=0;i<166;i++){
    const z=83*rnd()-44,side=i%2?-1:1;
    const x=bend(z)+side*(1.53+4.35*rnd());
    if(abs(z)<8||abs(x+2.6+.142*z)<1.34||abs(z+12.82)<1.75&&abs(x-7)<1.081)continue;
    const t=land(x,z)-.041,h=.212+.468*rnd();
    for(let j=0;j<7;j++){
      const a=j*2.41+sin(i),u=x+.09*cos(a),v=z+.09*sin(a);
      const dz=.18+.23*rnd(),w=.036+.016*rnd(),g=h*(.51+.54*rnd());
      k.face([u-w*cos(a),t,v-w*sin(a)],[u+w*cos(a),t,v+w*sin(a)],
        [u-dz*sin(a),t+g,v+dz*cos(a)],null,j<3?0xb09243:0xd9c387,null,.56);
    }
    if(i%17===0)yield;
  }
}

// Crossed, tapered tips keep the winter branches fine at eye level.
function fork(k,[x,y,z],p,w,col){
  k.face([x-w,y,z],[x+w,y,z],p,null,col);
  k.face([x,y,z-w],[x,y,z+w],p,null,col);
}
export function* trees(k,block,land){
  const crowns=[],rnd=stream(29537);
  const positions=[[-17,-19,9],[-23,-26,10.6],[21,-12,9.47],[30,-14,10.2],
    [-11,14,10.9],[12,18,8.36],[17,27,12.45],[20,36,9.87]];
  for(const [x,z,h] of positions){
    const y=land(x,z);
    const p=[x+.536*rnd(),y+(.262+.146*rnd())*h,z+.291*rnd()];
    k.barrel(x,z,[[y-.544,.232,bark],[y+.7,.163,0x77654d],[y+h*.33,.116]],7);
    block(x,z,.32,.32,y+1.99,y-.35);
    rod(k,[x,y+.51,z],p,.11,bark);
    for(let i=0;i<6;i++){
      const a=2.478*i+x,r=i===0?.38:1.091+1.314*rnd();
      const u=[p[0]+cos(a)*r,y+h*(i===0?.959:.68+rnd()*.23),p[2]+sin(a)*r];
      const at=t=>p.map((v,j)=>v+(u[j]-v)*t);
      const bend=at(.51);bend[0]+=.215*cos(a);
      rod(k,p,bend,.077,bark);rod(k,bend,u,.043,bark);
      for(let j=0;j<5;j++){
        const phi=a+j*2.1;
        const root=(j<2?p:bend).map((v,t)=>v+(j<2?bend[t]-v:u[t]-v)*(.174+j%3*.293));
        const m=[root[0]+.672*cos(phi),root[1]+.64+rnd()*.51,root[2]+.659*sin(phi)];
        rod(k,root,m,.023,bark);
        fork(k,m,[m[0]+.686*cos(phi+.31),m[1]+.697+.541*rnd(),m[2]+.716*sin(phi)],.024,bark);
        fork(k,m,[m[0]-.631*cos(phi-.82),m[1]+.326+.514*rnd(),m[2]-.643*sin(phi)],.021,bark);
      }
      crowns.push([u,1.73+rnd()*.548]);
    }
    yield;
  }
  return function* leaves(){
    for(const [[x,y,z],size] of crowns){
      const col=rnd()<.47?0x819449:0x728948;
      for(let i=0;i<9;i++){
        const a=i*2.4,b=.3+rnd()*.7;
        const u=x+b*cos(a),v=z+b*sin(a),h=y+(rnd()-.5)*2.4-.77,w=.558*size;
        for(let j=0;j<5;j++){
          const p=t=>[u+w*cos(t),h+.23*sin(2*t),v+w*sin(t)];
          const t=a+j*1.257;
          const A=p(t),B=p(t+1.257);
          k.face(A,B,[u,h+size*.746,v],null,col,null,.77);
          k.face([u,h-size*.73,v],A,B,null,col,null,.53);
        }
      }
      yield;
    }
  };
}
