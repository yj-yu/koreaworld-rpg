// Fine corrugations sit just above the worker roof at walking distance.
// Keep the same hipped ends and the breaks between the three ridges.
import {tin,gate,glass,sash,hut,brick,door} from './north-sepho-paint.js';
import {both} from './north-sepho-roofs.js';
import {eaves,peak,span,aisle} from './north-sepho-plans.js';
import {rod} from './north-moorings.js';

const white=0xfff5dc,iron=0x53605c;
function skin(k,x,z,w,d,y,top,hip,tint,across=false){
  const a=w*.5,b=d*.5,c=a-hip,h=y+.048,r=top+.05;
  const at=(u,h,v)=>across?[x-v,h,z+u]:[x+u,h,z+v];
  const n=Math.ceil(w/4.2);
  for(const s of both){
    const edge=t=>at(a*t,h,b*s),high=t=>at(c*t,r,0);
    const corner=t=>at(a*s,h,b*t);
    for(let i=0;i<n;i++){
      const p=i*2/n-1,q=(i+1)*2/n-1;
      k.face(edge(p),edge(q),high(q),high(p),tint,tin);
    }
    k.face(corner(1),corner(-1),high(s),null,tint,tin);
    for(const j of both)rod(k,corner(j),high(s),.087,0x316265);
    rod(k,edge(-1),edge(1),.121,0x407170);
  }
}

function trim(k,x,y,z,w,d,art,a=1,b=0){
  const u=w*.5+.034;
  const p=(s,h)=>[x+s*u*a,y+h,z+s*u*b];
  k.face(p(-1,-.043),p(1,-.043),p(1,d+.046),p(-1,d+.046),white,art);
}

function doors(k,x,z,width,side,d){
  const p=(u,h)=>[x+u,h,z-.027*d];
  k.face(p(-width/2,.03),p(width/2,.03),p(width/2,side),p(-width/2,side),0xdc7059,gate);
  for(const s of both){
    const a=x+width*.394*s;
    for(const h of [.467,side-.492])k.box(a,h,z-.06*d,width*.199,.091,.086,iron);
    k.box(x+s*.132,1.22,z-.049*d,.047,.313,.113,iron);
  }
}

export function* louvre(k,q){
  const w=q.width,b=q.depth/2,deep=w/2-span;
  const tint=q.i?0x63a6a6:0x518c93;
  const depth=2*(b-aisle);
  skin(k,0,aisle,w+1.096,depth+1.292,eaves+.022,peak,2.721,tint);
  for(const s of both){
    const x=s*(span+deep/2);
    skin(k,x,-b*.5+.026,b+1.192,deep+.922,eaves+.016,peak-.132,1.113,tint,true);
    doors(k,x-1.435*s,-b-.209,2.727,2.67,1);
    trim(k,x+1.929*s,1.454,-b-.086,2.421,1.067,glass);
    for(let j=-2;j<=2;j++)trim(k,(w/2+.092)*s,1.667,j*3.331,2.132,1.047,glass,0,1);
    for(const j of both)trim(k,x+1.715*j,1.612,b+.093,2.428,1.046,glass);
    for(const d of both){
      if(q.i===1){
        for(const j of [-3.159,0,3.159]){
          const u=s*(span+1.93)*.5+j;
          trim(k,u,1.514,aisle+d*(depth/2+.078),2.192,1.216,glass);
          k.front(u,2.119,aisle+d*(depth/2-.288),2.251,1.276,0xb9d3d6);
          trim(k,u,1.514,aisle+d*(depth/2-.323),2.192,1.216,glass);
        }
      }else{
        for(let j=1;j<=3;j++)trim(k,s*j*3.185,1.439,aisle+d*(depth/2+.194),2.174,1.107,glass);
        if(s===1)doors(k,0,aisle+d*(depth/2+.265),3.25,2.78,-d);
      }
      const v=d>0?b+.106:-b-.052;
      k.front(x,.146,v,deep+.053,.507,0xaa9788,brick);
    }
    yield;
  }
}

export function porch(k,q){
  const w=q.width,v=q.depth/2;
  skin(k,0,0,w+1.153,q.depth+1.328,3.317,5.745,3.68,q.i===2?0x56969e:0x5b95a8);
  for(const s of both){
    for(const b of both){
      trim(k,s*(w/2+.112),1.033,b*1.978,1.846,1.454,hut,0,1);
      for(const u of [3.347,6.185])trim(k,s*u,1.108,b*(v+.189),1.998,1.413,sash);
    }
    k.front(0,1.472,(v+.249)*s,1.813,2.311,white,door);
    k.front(0,.165,(v+.088)*s,w+.125,.551,0xd1c4ab,brick);
    k.box(0,.234,v*s+.021*s,2.144,.283,.786,0xaca190);
    k.box(s*.089,1.183,(v+.296)*s,.048,.205,.07,0xe7b954);
    k.box(s*1.346,2.46,-v-1.161,.356,.39,.337,0xf7e3c1);
  }
  k.box(0,2.863,-v-.783,3.714,.117,1.97,0x407277);
}
