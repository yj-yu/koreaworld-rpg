import {tiles} from './north-kangbuk-ink.js';
import {bays,crown,plate,pitch,run,lip,apex} from './north-kangbuk-roof.js';

const cream=0xf5eedc,clay=0xad4a3d;
function* plane(k,point,w,d,front){
  const cols=Math.max(1,Math.round(w/3.55)),n=Math.max(1,Math.round(d/1.395));
  for(let i=0;i<cols;i++){
    const u=w*i/cols,v=w*(i+1)/cols;
    for(let j=0;j<n;j++){
      const a=d*j/n,b=d*(j+1)/n;
      k.face(point(u,a),point(v,a),point(v,b),point(u,b),front?0xfff1e5:0xfffaf9,tiles,.965);
    }
  }
  yield;
}

function cornice(k,A,B){
  const drop=([x,y,z])=>[x,y-.149,z];
  k.face(drop(A),drop(B),B,A,cream,null,.78);
}
function stack(k,x){
  k.box(x,4.486,2.67,.385,2.812,.394,cream);
  k.box(x,5.874,2.67,.476,.081,.475,0xc8beae);
  k.box(x,5.921,2.67,.34,.034,.332,0x55483c);
  for(const dx of [-.152,.152])for(const dz of [-.15,.15]){
    k.box(x+dx,6.067,2.67+dz,.063,.29,.066,0xd9d0bf);
  }
  k.box(x,6.218,2.67,.51,.065,.519,0xaaa59c);
  k.box(x,6.26,2.67,.43,.05,.442,cream);
}
export function* sheets(k){
  const w=16.75+2*lip,r=run+lip,y=plate-lip*pitch+.026;
  for(const side of [-1,1]){
    const along=(u,v)=>[u-lip,y+v*pitch,run+side*(r-v)];
    yield* plane(k,along,w,r,side===1);
    cornice(k,along(0,0),along(w,0));
    for(const x of [0,w])cornice(k,along(x,0),along(x,r));
    // Two short white returns turn up just beyond the rake.
    for(const x of [-lip,16.75+lip]){
      const d=x<0?-.034:.034;
      k.box(x,crown+.061,run,.128,.158,.28,cream);
      for(const q of [-1,1]){
        const a=along(x+lip,0),b=along(x+lip,r);
        const top=([u,h,v])=>[u+d*q,h+.046,v];
        const foot=([u,h,v])=>[u+d*q,h-.143,v];
        k.face(foot(a),foot(b),top(b),top(a),cream);
      }
    }
  }
  k.box(8.375,crown+.048,run,w,.128,.189,clay);
  yield;
  for(const [a,b]of bays){
    const x=(a+b)*.5,d=(b-a)*.5,R=d+lip,L=9.36-run*2+(d+lip);
    for(const side of [-1,1]){
      const point=(u,v)=>[x+side*(R-v),y+v*pitch,9.36+lip-u];
      // The portion behind the valley stays under the main roof.
      yield* plane(k,point,L,R,true);
      cornice(k,point(0,0),point(L-R,0));
      cornice(k,point(0,0),point(0,R));
      k.box(x+side*(R-.038),y-.026,9.36+lip,.093,.236,.2,cream);
    }
    k.box(x,apex(d)+.043,9.36+lip-L*.5,.137,.118,L,clay);
    k.box(x,apex(d)+.071,9.36+lip,.145,.195,.19,cream);
  }
  for(const x of [.632,16.118])stack(k,x);
}
