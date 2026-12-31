import {high} from './north-jangja-berth.js';
import {row,shrubs} from './north-jangja-benches.js';

const {sin,cos,PI}=Math;
function blossom(k,x,y,z,a){
  const angle=i=>i*PI*.4+a;
  const p=(i,w,h)=>[x+w*cos(angle(i)),y+h,z-w*sin(angle(i))];
  const cream=0xffe6ca,rose=0xed7870;
  for(let i=0;i<5;i++){
    k.face(p(i,0,0),p(i,.074,.041),p(i+.41,.096,.062),
      p(i+1,.069,.043),a%3<1?cream:rose);
    k.face(p(i,.042,.053),p(i+1,.041,.054),p(0,0,.074),null,0xffbc51);
  }
}

export function* flowerbeds(k){
  for(const x of shrubs){
    for(let j=0;j<13;j++){
      const a=j*2.39,d=.321*Math.sqrt(j/12),z=row;
      const u=x+cos(a)*d,v=z+sin(a)*d,y=high+.907-d*d*1.245+.044*cos(j);
      const point=(i,r,h)=>[u+r*cos(i*PI*.4+a),y+h,v-r*sin(i*PI*.4+a)];
      for(let i=0;i<5;i++){
        const b=point(i,.178,0),c=point(i+1,.178,0);
        k.face(point(0,0,-.169),c,b,null,0x41613d);
        k.face(b,c,point(0,0,.113),null,i%3?0x55743b:0x779445);
        k.face(b,point(i+.574,.246,.054),point(i+.28,.124,.05),
          point(i-.253,.164,0),0x628247);
      }
      blossom(k,u,y+.093,v,a);
    }
    yield;
  }
}
