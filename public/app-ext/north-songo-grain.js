import {source} from './north-kimchaek-kit.js';
import {flag,rice,timber} from './north-songo-cloth.js';

export function mast(k,x,h,z,block){
  k.box(x,h+.091,z,1.186,.213,1.191,0xa09486);
  k.box(x,h+.361,z,.876,.419,.876,0xc8bea5);
  k.barrel(x,z,[[h+.558,.172,0xd8d5bd],[h+.982,.146,0x345d53],
    [h+1.147,.097,0xdddcce],[h+8.771,.052,0xe2c480],[h+8.887,.091,0x9b7e48],
    [h+9.019,.026]],9);
  const corner=(j,b)=>{
    const t=j/17;
    return [x+.053+2.139*t,h+7.506+1.103*b-.44*t+.132*Math.sin(5*t)*t,
      z+.392*t+.202*Math.sin(9*t+b*.312)*Math.sqrt(t)];
  };
  for(let j=0;j<17;j++){
    const [u,v,w,t]=flag;
    k.face(corner(j,0),corner(j+1,0),corner(j+1,1),corner(j,1),
      0xffffff,[u+w*j/17,v,w/17,t],.924);
  }
  block(x,h,z,1.193,1.19,8.822);
}

// A shallow grain measure on a timber stand. The collision box
// includes the outer boards, not the air over the grain.
export function* measure(k,x,y,z,block){
  const r=source(431436),wood=0xe3d5b2;
  for(const d of [-1,1]){
    for(const s of [-1,1]){
      k.box(x+d*.573,y+.351,z+s*.222,.069,.736,.073,wood,timber);
      k.box(x+d*.575,y+.141,z+s*.222,.08,.064,.08,0x3f443c);
    }
    k.box(x+d*.576,y+.282,z,.06,.061,.553,0xa08a6c,timber);
    k.box(x+d*.674,y+.744,z,.038,.216,.669,wood,timber);
    k.box(x,y+.742,z+d*.323,1.363,.217,.04,wood,timber);
    k.box(x,y+.845,z+d*.323,1.432,.039,.073,0x756342);
    for(let j=-2;j<=2;j++)k.box(x+j*.296,y+.744,z+d*.347,.014,.017,.021,0x624a31);
  }
  k.box(x,y+.658,z,1.266,.105,.582,0xbba88b,timber);
  k.box(x,y+.268,z,1.213,.104,.062,wood,timber);
  k.box(x,y+.742,z,1.32,.107,.622,0xffe9ae,rice);
  for(let i=0;i<173;i++){
    const u=x+(r()-.5)*1.287,v=z+(r()-.5)*.572;
    const a=r()*Math.PI,c=Math.cos(a),s=Math.sin(a);
    const p=(b,h,j)=>[u+b*c+j*s,y+h,v+j*c-b*s];
    const f=p(0,.811,0),l=p(-.019,.792,0),b=p(0,.791,-.009);
    const d=p(.018,.795,0),n=p(0,.791,.011);
    const tint=i%4?0xe8b759:0xfce1a4;
    k.face(l,n,f,null,tint);k.face(n,d,f,null,tint);
    k.face(d,b,f,null,tint);k.face(b,l,f,null,tint);
    if(i%48===0)yield;
  }
  block(x,y,z,1.428,.693,.867);
}
