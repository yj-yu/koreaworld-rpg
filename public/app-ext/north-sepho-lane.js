// The lane and the shorter yard paths are inferred from the visible
// tracks. Tie the west end to w242631647 at its raised shoulder.
import {rut,field} from './north-sepho-paint.js';
import {both} from './north-sepho-roofs.js';
import {barns} from './north-sepho-plans.js';

const {abs,min,max,sin,ceil}=Math;
const centre=-39,join=v=>-152.78+.735*(v-centre);
export function apron(ground){
  return (x,z)=>{
    const u=x-join(z),v=abs(z-centre);
    if(u<-.51||u>5||v>3.24)return;
    const slope=min(1,max(0,(4.58-u)/4.48)),side=min(1,max(0,(3.24-v)/1.39));
    return ground(x,z)+.043+.204*side*slope;
  };
}

export function* tracks(k,g,entry){
  const bed=(x,z,h=.042)=>[x,g(x,z)+h,z];
  function strip(x,z,w,d,along=true,col=0xd3c1ae){
    const n=ceil(d/1.69);
    const p=(s,t)=>{
      const a=d*(t/n-.5);
      return along?bed(x+a,z+s*w/2):bed(x+s*w/2,z+a,.049);
    };
    for(let j=0;j<n;j++){
      k.face(p(-1,j),p(1,j),p(1,j+1),p(-1,j+1),col,rut);
    }
  }
  // Short, sloping panels follow the oblique edge of the public road.
  const left=[-.49,.11,1.196,2.34,3.576,4.57,4.94];
  const side=[-3.23,-2.51,-1.85,0,1.85,2.51,3.23];
  for(let j=1;j<side.length;j++){
    const mark=j===3||j===4;
    const at=(i,t)=>{
      const v=centre+side[t],u=join(v)+left[i];
      return [u,entry(u,v),v];
    };
    for(let i=1;i<left.length;i++){
      const [x,y,w,h]=rut;
      const a=mark?[x+(j-3)*w*.5,y,w*.5,h]:field;
      k.face(at(i-1,j-1),at(i-1,j),at(i,j),at(i,j-1),mark?0xd3c1ae:0x9d8a70,a);
    }
    if(mark){
      const a=at(6,j-1),b=at(6,j);
      k.face(a,b,bed(-146,b[2]),bed(-146,a[2]),0xd3c1ae,rut);
    }
  }
  strip(-15,centre,3.7,262);
  strip(0,-12.59,3.289,178);
  for(const q of barns){
    const x=q.u;
    strip(x+12.439,-25.676,2.56,23.03,false);
    strip(x-.492,-31.791,1.994,10.632,false,0xe2ccbb);
    for(const d of both){
      const u=x+6.917*d,z=q.v-4.631;
      for(let j=-3;j<=3;j++){
        const a=u+j*1.411;
        k.face(bed(a-.717,z-4.466),bed(a+.717,z-4.466),
          bed(a+.717,z+4.723),bed(a-.717,z+4.723),0xb4a886,field);
      }
    }
    yield;
  }
  strip(0,-5.298,3.761,11.57,false);
  strip(0,13.374,3.375,8.05,false);
  const p=(i,s)=>{
    const n=i*2,v=17.399+n;
    return bed(-.0067*n*n+(1.413+.13*sin(n))*s,v,.062);
  };
  for(let i=0;i<25;i++){
    const col=i<8?0xc8b299:0xbec594;
    k.face(p(i,-1),p(i,1),p(i+1,1),p(i+1,-1),col,rut);
  }
  yield;
}
