// Turn the same roadster that runs in traffic over its handlebars.
// The fork stays in the frame. Only the front wheel turns in the stand.
import {roadster,rim,axle} from './north-utility-bike.js';

const c=1/Math.hypot(1,.141),s=c*.141;
export const hubX=axle*c+rim*s, hubY=1.0625+axle*s-rim*c;

// Insert the bicycle ahead of the tool kit in the same compressed mesh.
// Both use linear vertex colours. Each handle rests on the stone, the
// saddle on a 10 cm wood block. Keep the iron frame and the wheel on
// separate bones so that the shadow follows the same spokes.
export function invert(T,tools){
  const cycle=roadster(T,0,'plain');
  const {position:p,normal:n,color,aPart}=cycle.attributes;
  const count=p.count;
  function finish(){
    const items=tools.finish(),g=new T.BufferGeometry();
    const base=items.attributes;
    for(const [k,src] of Object.entries(base)){
      const a=new src.array.constructor((count+src.count)*src.itemSize);
      a.set(src.array,count*src.itemSize);
      g.setAttribute(k,new T.BufferAttribute(a,src.itemSize,src.normalized));
    }
    const {position,normal,color:tint}=g.attributes;
    for(let i=0;i<count;i++){
      const y=p.getY(i),z=p.getZ(i);
      position.setXYZ(i,c*z+s*y,1.0625+s*z-c*y,p.getX(i));
      const h=n.getY(i),v=n.getZ(i);
      normal.setXYZ(i,c*v+s*h,s*v-c*h,n.getX(i));
      tint.setXYZ(i,color.getX(i),color.getY(i),color.getZ(i));
    }
    const idx=new Uint16Array(cycle.index.count+items.index.count);
    // At the ends of the hubs the last ring contracts to a point.
    // Skip the collapsed half of each quad in this static copy.
    const same=(a,b)=>position.getX(a)===position.getX(b)&&
      position.getY(a)===position.getY(b)&&position.getZ(a)===position.getZ(b);
    let used=0;
    const faces=cycle.index.array;
    for(let i=0;i<faces.length;i+=3){
      const a=faces[i],b=faces[i+1],c=faces[i+2];
      if(same(a,b)||same(b,c)||same(a,c))continue;
      idx[used++]=a;idx[used++]=b;idx[used++]=c;
    }
    for(let i=0;i<items.index.count;i++)idx[used++]=items.index.getX(i)+count;
    g.setIndex(new T.BufferAttribute(idx.slice(0,used),1));
    g.computeBoundingBox();g.computeBoundingSphere();
    items.dispose();
    return g;
  }
  function spokes(index,bone){
    for(let i=0;i<count;i++)if(aPart.getX(i)%8===2)index.setX(i,bone);
  }
  return {spokes,finish,get count(){return count+tools.count;},dispose(){cycle.dispose();}};
}
