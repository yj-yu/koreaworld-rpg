// An old step-through frame with a front carrier and a bundle tied
// to the rear rack. The kickstand, both wheels and basket clear the
// channel. All of it is part of the field's single static mesh.
import {rod,ring} from './north-moorings.js';
import {beam} from './north-hwado-paint.js';

const frame=0x364741,paint=0x636e5a,rim=0xa7a698,chain=0x474441;
const saddle=0x4a3628,tar=0x252925,rattan=0x976339,lighter=0xc59458;
const both=[-1,1];

function wheel(k,x){
  const tyre=(j,i)=>{
    const a=j*Math.PI/12,b=i*Math.PI/2,r=.323+.025*Math.cos(b);
    return [x+r*Math.cos(a),.348+r*Math.sin(a),.021*Math.sin(b)];
  };
  for(let i=0;i<24;i++)for(let j=0;j<4;j++)
    k.face(tyre(i,j),tyre(i+1,j),tyre(i+1,j+1),tyre(i,j+1),j===2?chain:tar);
  const p=(j,z,r=.299)=>[x+r*Math.cos(j*Math.PI/10),.348+r*Math.sin(j*Math.PI/10),z];
  for(let i=0;i<20;i++){
    const a=p(i,.009),b=p(i+1,.009);
    k.face(a,b,p(i+1,-.009),p(i,-.009),rim);
    const [u,y]=p(i,0);
    const z=(i%2?1:-1)*.022;
    const dx=(y-.348)*.015,dy=(x-u)*.015;
    k.face([x-dx,.348-dy,z],[x+dx,.348+dy,z],[u+dx,y+dy,0],[u-dx,y-dy,0],0x8b897d);
  }
  k.box(x,.348,0,.053,.052,.098,chain);
  for(let j=1;j<10;j++)
    k.face(p(j,.038,.369),p(j+1,.038,.369),p(j+1,-.038,.369),p(j,-.038,.369),paint);
}

function basket(k){
  k.box(.771,.779,0,.302,.035,.369,rattan,beam);
  for(const n of both){
    const a=n*.185;
    k.face([.618,.779,a],[.925,.779,a],[.965,1.005,n*.208],[.601,1.005,n*.208],rattan,beam);
    k.face([.771+.154*n,.779,-.185],[.771+.154*n,.779,.185],
      [.783+.183*n,1.005,.208],[.783+.183*n,1.005,-.208],rattan,beam);
    rod(k,[.596,1.012,.212*n],[.969,1.012,.212*n],.013,lighter);
    rod(k,[.783+n*.186,1.012,-.212],[.783+n*.186,1.012,.212],.013,lighter);
    for(let i=0;i<7;i++){
      const x=.625+i*.047;
      rod(k,[x,.785,n*.188],[x+.024,.996,n*.21],.006,lighter);
    }
    rod(k,[.534,.352,n*.052],[.881,.765,n*.148],.01,chain);
  }
  k.box(.759,.91,0,.247,.208,.302,0x3a3d35);
  k.box(.811,1.021,.033,.178,.101,.164,0x967e56,beam);
  k.box(.8,1.076,.033,.183,.025,.168,0xaf9984);
}

export function bicycle(k,block){
  k.place(7.281,.037,-12.773,-32);
  wheel(k,-.549);wheel(k,.534);
  const crank=[-.082,.316,0],seat=[-.244,.862,0];
  const crown=[.456,.726,0],bars=[.366,1.072,0];
  rod(k,crank,seat,.024,frame);
  rod(k,crank,crown,.021,frame);
  rod(k,[-.145,.491,0],[.219,.675,0],.015,paint);
  rod(k,[.219,.675,0],[.418,.866,0],.015,paint);
  rod(k,crown,bars,.024,frame);
  k.box(-.249,.891,0,.237,.053,.168,saddle);
  k.box(-.123,.879,0,.112,.046,.079,saddle);
  rod(k,bars,[.393,1.141,0],.014,rim);
  for(const n of both){
    const v=.057*n;
    rod(k,crown,[.536,.344,v],.017,frame);
    rod(k,[-.551,.344,v],seat,.014,frame);
    rod(k,[-.551,.344,v],crank,.012,chain);
    rod(k,[.393,1.141,0],[.37,1.139,n*.207],.013,rim);
    rod(k,[.37,1.139,n*.205],[.234,1.133,n*.278],.021,tar);
    rod(k,[-.554,.341,v],[-.764,.752,v],.012,chain);
    rod(k,[-.793,.75,v],[-.173,.75,v],.014,frame);
    rod(k,crank,[-.091+n*.137,.316-.081*n,n*.091],.014,chain);
    k.box(-.091+n*.137,.316-.081*n,n*.128,.092,.03,.091,tar);
  }
  ring(k,-.082,.316,.064,.093,.013);
  for(const n of both)rod(k,[-.549,.348+n*.041,.064],[-.082,.316+n*.094,.064],.008,chain);
  rod(k,[-.216,.339,.06],[-.319,.005,.185],.014,chain);
  k.box(-.576,.868,0,.418,.227,.339,0x717e72);
  k.box(-.576,.948,0,.431,.072,.365,0x5a6659);
  for(const n of both)k.box(-.576+.148*n,.871,0,.019,.248,.377,0xc8bca4);
  basket(k);
  block(7.281,-12.773,2.01,.574,1.152,-32);
  k.place(0,0,0,0);
}
