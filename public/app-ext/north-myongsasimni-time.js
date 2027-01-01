import {tower,blue,sky,steel,night,sides} from './north-myongsasimni-enamel.js';
import {lamp,lit,led,off} from './north-myongsasimni-finish.js';

const dial=22.935,front=11.91;
const {cos,sin,PI}=Math;
export function* clock(k){
  k.place(0,0,0,0);
  for(let j=0;j<17;j++){
    k.box(tower,1.522*j+.523,front-.03,5.652,.036,.063,0x2b4a84);
    if(j%8===0)yield;
  }
  for(const d of sides){
    k.box(tower+2.733*d,13.212,front,.086,26.63,.084,0x4f8ecc);
    k.box(tower+2.835*d,13.116,8.537,.074,26.476,.235,night);
  }
  for(let j=0;j<4;j++){
    k.box(tower,26.691+.51*j,8.569,6.125,.176,7.141,j===3?blue:sky);
    k.box(tower,26.859+.51*j,front-.036,5.788,.153,.141,steel);
  }
  k.front(tower,dial,front+.062,4.977,5.114,blue);
  for(let i=0;i<60;i++){
    const a=i*PI/30,w=i%5?.026:.109;
    const p=(x,r)=>[tower+x*cos(a)+r*sin(a),dial+r*cos(a)-x*sin(a),front+.082];
    const b=i%5?1.948:1.652,t=2.161;
    k.face(p(-w,b),p(w,b),p(w,t),p(-w,t),0xfaffff,i%5?lit:lamp);
    if(i%24===23)yield;
  }
  k.front(tower,dial,front+.243,.277,.277,0xfffffa,lamp);
}

// Keep the hands and the LED strokes at the tail of the same
// draw. Each new minute touches eight positions and the small UV
// strip for the four figures in the concourse.
const digits=[63,6,91,79,102,109,125,7,127,111];
export function hands(k){
  const start=k.count;
  for(const [w,r,z] of [[.115,1.172,.137],[.071,1.633,.193]]){
    k.front(tower,dial+(r-.326)*.5,front+z,w*2,r+.326,0xfffffc,lamp);
  }
  for(let j=0;j<4;j++){
    const x=(j-1.5)*.741+(j<2?-.123:.123);
    for(const [a,b,w,h]of [[0,.522,.436,.071],[.246,.262,.071,.418],
      [.246,-.262,.071,.418],[0,-.522,.436,.071],[-.246,-.262,.071,.418],
      [-.246,.262,.071,.418],[0,0,.436,.071]]){
      k.front(x+a,7.003+b,-9.281,w,h,0xffffff,off);
    }
  }
  return start;
}
export function bind(mesh,slot){
  const g=mesh.geometry,p=g.attributes.position;
  const uv=g.attributes.uv;
  const first=g.index.array[slot],{x,y}=mesh.scale;
  let last;
  return h=>{
    const minute=Math.floor(h*60+.000001);
    if(!Number.isFinite(minute)||minute===last)return;
    last=minute;
    for(let j=0;j<2;j++){
      const a=minute*PI/(j?30:360);
      for(let i=0;i<4;i++){
        const w=(i===0||i===3?-1:1)*(j?.071:.115);
        const r=i<2?-.326:j?1.633:1.172;
        p.setXY(first+j*4+i,(tower+w*cos(a)+r*sin(a))/x,(dial+r*cos(a)-w*sin(a))/y);
      }
    }
    const d=[Math.floor(minute/600),Math.floor(minute/60)%10,Math.floor(minute%60/10),minute%10];
    for(let j=0;j<4;j++)for(let b=0;b<7;b++){
      const patch=digits[d[j]]&(1<<b)?led:off,i=first+8+4*(j*7+b);
      for(let q=i;q<i+4;q++)uv.setXY(q,patch[0]/512,1-patch[1]/256);
    }
    uv.clearUpdateRanges();uv.addUpdateRange((first+8)*2,224);uv.needsUpdate=true;
    p.clearUpdateRanges();p.addUpdateRange(first*3,24);p.needsUpdate=true;
  };
}
