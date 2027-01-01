import {rod} from './north-moorings.js';
const {sin,cos,PI}=Math;
const trees=[[-30.204,9.131,4.079],[18.276,6.73,4.321],
  [20.832,-15.41,4.651],[-55.188,-15.54,3.983],[41.69,2.096,5.122]];

function crown(k,x,y,z,w,t,n){
  const upper=[x,y+w*.863,z],lower=[x,y-.811*w,z];
  const p=(i,j)=>{
    const a=PI*2*i/n+t+.267*j,r=w*(.872+.122*cos(a*4+t)-.121*j);
    return [x+r*cos(a),y+w*(.476*j+.114*sin(3*a)-.201),z+r*sin(a)];
  };
  for(let i=0;i<n;i++){
    const a=p(i,0),b=p(i+1,0),c=p(i+1,1),d=p(i,1);
    k.face(a,b,c,d,i%2?0x618536:0x568037);
    k.face(d,c,upper,null,i%3?0x8ea548:0x7d9d3a);
    k.face(b,a,lower,null,0x47652e);
  }
}

// Keep the forked tree in winter. Its three crowns change with
// the garden foliage already packed in the same draw range.
export function* copse(k,g,block){
  for(const [x,z,h]of trees){
    const y=g(x,z),fork=[x+.122,y+h*.386,z+.09];
    if(block){
      rod(k,[x,y-.218,z],fork,.205,0x705438);
      block(x,y-.15,z,.278,.319,h*.677);
    }
    for(let i=0;i<3;i++){
      const a=2.197*i+x,r=i===2?.526:1.127;
      const u=x+r*cos(a),v=z+r*sin(a),w=y+h*(.683+.092*i);
      if(block){
        const b=[u,w-.271,v];
        rod(k,fork,b,.105,0x72573b);
        rod(k,b,[u+.477*cos(a+1),w+.417,v+.576*sin(a+1)],.061,0x553f29);
      }else crown(k,u,w,v,h*(.26+.032*cos(z+i)),a,6);
    }
    yield;
  }
}
