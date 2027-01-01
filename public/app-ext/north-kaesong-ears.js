// Only the top layer needs individual profiles and parallax.
import {source} from './north-kimchaek-kit.js';
import {workshop} from './north-display-kit.js';
import {plain} from './north-kaesong-kernels.js';
import {patch} from './north-kaesong-mat.js';

const {sin,cos,PI}=Math;
export function cob(k){
  const point=(x,r,i)=>[x,r*cos(i*PI/3),-r*sin(i*PI/3)];
  for(let i=0;i<6;i++){
    const a=point(-.102,.024,i),b=point(-.102,.024,i+1);
    const c=point(.045,.026,i),d=point(.045,.026,i+1);
    const e=point(.098,.017,i),f=point(.098,.017,i+1);
    k.face(a,c,d,b,0xfffdf0,[332,6,104,12]);
    k.face(c,e,f,d,0xfff7d3,[436,6,40,12]);
    k.face([-.113,0,0],a,b,null,0xecd39e);
    k.face([.113,0,0],f,e,null,0xe59e35);
  }
}

const cols=26,rows=41;
export function ears(T,material){
  const k=workshop(T,128,plain);
  cob(k);
  const mesh=new T.InstancedMesh(k.finish(),material,cols*rows);
  mesh.name='KP Kaesong loose ears';
  return mesh;
}

export function* scatter(T,mesh,height){
  const next=source(1631);
  const at=new T.Matrix4(),scale=new T.Vector3(),colour=new T.Color();
  let i=0;
  for(let j=0;j<rows;j++){
    for(let h=0;h<cols;h++){
      let x=patch.u+.018+patch.w*(h+.37+.246*next())/cols;
      let z=patch.v+.026+patch.d*(j+.399+.173*next())/rows;
      const n=next(),s=.787+.29*next();
      at.makeRotationY(PI*next()).scale(scale.set(s,s+.06,s+.06));
      // Let some kernels spill beyond the low lip of the sheet.
      const edge=h===0||h===cols-1||j===0||j===rows-1;
      if(edge){
        x+=.186*(next()-.5);
        z+=.221*(next()-.5);
      }
      at.setPosition(x,height(x,z)+.018*s,z);
      mesh.setMatrixAt(i,at);
      mesh.setColorAt(i++,colour.setRGB(.821+.177*n,.657+.342*next(),.514+.462*n));
    }
    if(j%7===6)yield;
  }
  mesh.computeBoundingSphere();
}
