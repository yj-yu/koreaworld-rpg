import {rod} from './north-moorings.js';
import {bicycle} from './north-parked-bike.js';
import {racket,shuttle} from './north-jongju-racket.js';

const ink=0x263335,metal=0x54706b,wear=0x8f4d36;
const sides=[-1,1];
function bench(k,x,y,z){
  for(const d of sides){
    const p=x+d*.951;
    for(const s of sides){
      const v=z+s*.208;
      k.box(p,y,v,.139,.056,.123,ink);
      rod(k,[p,y,v],[p,y+.412,z+s*.168],.023,metal);
      rod(k,[p,y+.316,z+s*.182],[p,y+.635,z+s*.208],.017,metal);
    }
    k.box(p,y+.399,z,.059,.036,.484,ink);
    k.box(p,y+.638,z,.062,.041,.48,metal);
    rod(k,[p,y+.391,z-.19],[p,y+.905,z-.292],.025,metal);
  }
  for(let i=0;i<4;i++){
    const v=z-.178+i*.118;
    k.box(x,y+.438,v,2.284,.051,.105,i===1?0x9c6044:wear);
    for(const s of sides)
      k.box(x+s*.953,y+.466,v,.014,.006,.014,0xbfb59c);
  }
  for(let j=0;j<3;j++){
    const u=y+.654+j*.097,v=z-.21-j*.021;
    k.box(x,u,v,2.29,.083,.043,j===2?0xa16044:wear);
    for(const d of sides)k.box(x+d*.952,u,v+.024,.016,.016,.011,0xafae97);
  }
  k.box(x,y+.379,z,1.944,.033,.046,metal);
}

// Round off the cloth ends and carry both straps under the bag.
function duffel(k,x,y,z,c,trim){
  let last;
  for(const [h,w,d]of [[0,.212,.086],[.04,.25,.117],[.17,.249,.125],
    [.207,.214,.079],[.217,.191,.022]]){
    const p=[[-.834,1],[.834,1],[1,.592],[1,-.533],
      [.818,-1],[-.815,-1],[-1,-.597],[-1,.591]]
      .map(([u,v])=>[x+u*w,y+h,z+v*d]);
    if(last)for(let j=0;j<p.length;j++){
      const i=(j+1)%p.length;
      k.face(last[j],last[i],p[i],p[j],j===2||j===6?trim:c,null,.83);
    }
    last=p;
  }
  k.box(x,y+.215,z,.39,.009,.047,ink);
  k.box(x,y+.117,z+.117,.155,.106,.033,c);
  for(const s of sides){
    const u=x+s*.105;
    for(const d of sides){
      rod(k,[u,y+.036,z+d*.118],[u,y+.176,z+d*.125],.01,trim);
      rod(k,[u,y+.176,z+d*.125],[u,y+.274,z+d*.043],.01,trim);
      rod(k,[u,y+.274,z+d*.043],[x,y+.288,z+d*.039],.014,ink);
    }
  }
}

function bottle(k,x,y,z,cap){
  const milk=0xdcded4,glass=0x84bfc2;
  k.barrel(x,z,[[y,.033,glass],[y+.039,.036,milk],[y+.051,.035,cap],
    [y+.066,.035,milk],[y+.106,.035,glass],[y+.139,.034,glass],
    [y+.159,.017,cap],[y+.176,.018]],10);
}

export function* seats(k,floor,block){
  const x=18.663,z=43.31,h=floor(x,z),a=h+.466;
  bench(k,x,h,z);block(x,h,z,2.264,.56,.854);
  duffel(k,x+.452,a,z,0x20446a,0xcac7aa);
  duffel(k,x-.527,a,z,0x833937,0xe2d2a8);
  bottle(k,x+.045,a,z+.037,0x42807d);
  bottle(k,x-.076,a,z-.028,0xaf4338);
  k.place(x+.466,a+.104,z+.013,23);
  racket(k,1);yield;
  k.place(x+.179,a+.076,z+.115,0);shuttle(k);
  k.place(0,0,0,0);yield;

  const v=42.278;
  for(const [u,paint]of [[26.814,0x376a66],[29.034,0x493532]]){
    const b=floor(u,v);
    for(const d of sides){
      const l=u+d*.636;
      rod(k,[l,floor(l,v-.263)-.036,v-.263],[l,b+.656,v-.263],.025,metal);
    }
    k.box(u,b+.657,v-.263,1.328,.048,.048,metal);
    bicycle(k,floor,u,v,paint);
    block(u,b-.088,v,1.881,.714,1.397);yield;
  }
}
