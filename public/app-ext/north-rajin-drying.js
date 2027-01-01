import {squid,maize} from './north-rajin-catch.js';

// Local ridge centres relative to shoreYards, followed by bearing,
// horizontal run and ridge height. The stepped footprints are surveyed.
// Use the broad faces on the sunny side, away from the kitchen vents.
export const roofs=[
  [-33.11719,-28.54688,19.23067,4.04253,6.81961],
  [-4.66406,-21.25,19.23686,4.04255,7.46289],
  [25.61719,-8.70313,19.23686,4.08681,8.27426],
  [51.21875,-.75,19.23686,4.04512,9.53895]
];

function slope(k,i){
  const [x,z,a,run,top]=roofs[i];
  k.place(x,top,z,a);
  // Follow the two slopes on each side of the break at t=.504,
  // including the gentle sweep toward the hip caps.
  return (u,v,h)=>{
    const t=v/run,p=t<.504?0:.504,q=t<.504?.504:1+.652/run;
    const y=-1.78*(1.146*t-.146*((p+q)*t-p*q));
    const r=u/(3.06+3.58*t);
    return [u,h+y+.132*r*r*((p+q)*t-p*q),v];
  };
}

// A corner of a faded cover, folded back along the eastern edge.
// Each pleat has a continuous edge. Use triangles for the twists.
function* cover(k,p){
  const colours=[0x6c3f34,0x965245,0xb57567,0xa75c50,0x945044,0x955447,0xb37361,0x995847,0x743e36];
  const ridges=[.021,.041,.107,.069,.046,.05,.122,.093,.052,.019];
  const at=(r,s)=>{
    const v=.814+.227*r+.024*Math.cos(s*1.018+r*.67);
    const u=2.394+s*.072+.064*Math.sin(v*3.63)+.101*v;
    const h=ridges[s]*(.884+.183*Math.sin(r*1.21+s*.733))+.013;
    return p(u,v,h);
  };
  for(let j=0;j<12;j++){
    for(let s=0;s<9;s++){
      const a=at(j+1,s),b=at(j+1,s+1),c=at(j,s+1),d=at(j,s);
      k.face(a,b,c,null,colours[s],null,.862);
      k.face(a,c,d,null,colours[s],null,.862);
    }
    if(j%4===3)yield;
  }
}

export function* summer(k){
  const tones=[0xfffdf9,0xf5ece2,0xfff9ee,0xf4d2bb,0xfff6f3];
  for(const [i,start,n] of [[0,-2.787,16],[3,-2.609,8]]){
    const p=slope(k,i);
    for(let j=0;j<7;j++){
      for(let b=0;b<n;b++){
        const m=b+19*j+3*i;
        if(m%17===8||m%29===11)continue;
        const x=start+b*.31+.033*Math.sin(3.7*m)+.083*Math.sin(5.1*j);
        const v=.466+j*.495+.053*Math.sin(1.723*m)+.041*Math.cos(.926*b);
        const w=.267+.027*Math.sin(m*5.2),h=.415+.049*Math.cos(9*m);
        const point=(s,t,d)=>p(x+(s-.5)*w+.068*(t-.32)*Math.sin(m*2.17),v+t*h,d);
        const col=tones[(b*b+3*j+m)%5];
        k.face(point(0,1,.031),point(1,1,.031),point(1,0,.031),point(0,0,.031),
          0x766457,squid);
        for(const u of [0,.5])for(const a of [0,.657]){
          const end=a?1:.657;
          const c=(s,t)=>point(s,t,s===.5?.081:t===0?.058:.047);
          const [l,r,W,H]=squid;
          k.face(c(u,end),c(u+.5,end),c(u+.5,a),c(u,a),col,
            [l+u*W,r+a*H,W*.5,(end-a)*H],u?.89:.791);
        }
      }
      yield;
    }
    if(i===0)yield* cover(k,p);
  }
}

// Loose cobs at the foot of the patch break up the straight edges.
function ear(k,p,u,v,tint,skew){
  const end=(x,t,h)=>p(u+x+t*skew,v+t,h);
  const a=end(-.032,0,.021),b=end(0,0,.076),c=end(.032,0,.021);
  const d=end(-.023,.192,.019),e=end(0,.227,.062),f=end(.023,.192,.019);
  k.face(d,e,b,a,tint,[320,31,3,18],.8);
  k.face(e,f,c,b,tint,[321,31,3,18],.9);
  k.face(d,f,e,null,0xb97b39);
  k.face(c,a,b,null,0xb27b2c);
}

export function* harvest(k){
  const shades=[0xffefbb,0xfceccc,0xf6cea1,0xe9c19e,0xfff6db];
  for(const i of [0,1,2,3]){
    const p=slope(k,i);
    for(let j=0;j<5;j++){
      const cols=13+2*j-(i===3?6:0),v=.356+j*.647;
      for(let b=0;b<cols;b++){
        const u=(b-cols*.5)*.393+(j-2)*.068;
        const dy=.086+.011*Math.sin(7.82*b);
        const w=.397,d=.649+(j===4?.137*Math.cos((b+i)*.639)+.044*Math.sin(4.88*b):0);
        const l=p(u,v+d,dy),r=p(u+w,v+d,dy);
        k.face(l,r,p(u+w,v,dy),p(u,v,dy),shades[(i+j+b*9)%5],maize);
        if(j===4){
          k.face(p(u,v+d,.023),p(u+w,v+d,.023),r,l,0xb87d3f,[320,34,26,7],.62);
          const scatter=Math.sin((b+3*i)*8.284+1.712*i);
          if(scatter<.14)ear(k,p,u+.117,v+d+.083+.054*scatter,shades[b%5],.247*scatter);
          if(scatter<-.61||scatter>.74){
            ear(k,p,u+.292,v+d+.126+.092*scatter,shades[(b+1)%5],-.32*Math.cos(3.8*b));
          }
        }
        if(b===0||b===cols-1){
          const x=b?u+w:u;
          k.face(p(x,v,.019),p(x,v+d,.019),p(x,v+d,dy),p(x,v,dy),0xcf913a);
        }
      }
      yield;
    }
  }
}
