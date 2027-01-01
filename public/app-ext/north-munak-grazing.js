import {animal,fetlock,measures} from './north-gaepung-cattle.js';
import {reach} from './north-pedestrian.js';

const {sin,cos,PI,max,sqrt,atan2,pow}=Math;
// Keep the lowered muzzles inside the pasture between the two tracks.
export const herd=[[2.337,26.925,-19,1],[5.881,22.426,37,.894]];
export function* cattle(k,parts,T){
  const stock=[];
  for(const [i,pos]of herd.entries()){
    const body=new T.Object3D(),head=new T.Object3D();
    const part=(id,parent,at=[0,0,0])=>parts.push([i+'/'+id,at,k.count,parent??body]);
    const ring=yield* animal(k,part,head);
    stock.push({i,pos,body,head,ring});
    yield;
  }
  return stock;
}
export function grazing(T,{i,pos,body,head},joints,land){
  const [u,v,a,scale]=pos,r=a*PI/180,c=cos(r),s=sin(r),base=land(u,v);
  const floor=(x,z)=>(land(u+scale*(x*c-z*s),v+scale*(x*s+z*c))-base)/scale;
  const get=id=>joints[i+'/'+id];
  const back=get('back'),left=get('left'),right=get('right'),tail=get('switch');
  body.position.set(u,base,v);
  body.scale.setScalar(scale);body.rotation.y=-r;
  body.add(head);
  const reachTo=reach(T),legs=[];
  for(const [key,m] of Object.entries(measures))for(const d of [-1,1]){
    const f=key==='front',id=key+d,z=m.z*d;
    const shoe=get(id+'foot');
    const x=m.x+(i?1:-1)*d*(f?.191:.098)+(f?-.084:.023);
    const y=floor(x,z);
    shoe.position.set(x,y+.002,z);
    shoe.rotation.z=atan2(floor(x+.07,z)-floor(x-.07,z),.14);
    const foot=new T.Vector3(0,fetlock,0).applyQuaternion(shoe.quaternion).add(shoe.position);
    legs.push({...m,z,d,f,foot,up:get(id+'high'),down:get(id+'low')});
  }
  const slope=atan2(floor(.635,0)-floor(-.536,0),1.171);
  return t=>{
    const p=i*2.13+t*(i?.81:1);
    const lift=pow(max(0,sin(.548*p)),6);
    const weight=.019*cos(1.362*p);
    back.position.set(0,-.028+.009*sin(p),weight);
    back.rotation.set(.015*sin(p),.027*cos(p*.41),slope+.089-.036*lift);
    head.position.set(-1.039,.963+.052*lift,0).applyQuaternion(back.quaternion).add(back.position);
    head.rotation.set(.024*cos(p),.112*sin(p*.867),
      slope+1.121-.514*lift+.031*cos(p*4.018));
    left.rotation.x=.058*sin(p)+.477*pow(max(0,sin(1.142*p)),15);
    right.rotation.x=-.056*cos(p)-.514*pow(max(0,cos(1.373*p)),19);
    tail.position.set(.857,1.21,0).applyQuaternion(back.quaternion).add(back.position);
    tail.rotation.set(.142*cos(p)+.571*pow(max(0,sin(.96*p)),7),0,.088+.094*cos(p*1.277));
    for(const {x,z,upper,lower,d,f,up,down,foot} of legs){
      up.position.set(x+(f?-.066:0),0,z).applyQuaternion(back.quaternion).add(back.position);
      const dx=up.position.x-foot.x,dz=up.position.z-foot.z;
      const l=upper+lower-(f?.042:.026);
      up.position.y=foot.y+sqrt(max(.01,l*l-dx*dx-dz*dz));
      reachTo(up,down,foot,upper,lower,f?-1:1,0,d*.037);
    }
  };
}
