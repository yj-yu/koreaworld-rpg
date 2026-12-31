import {source} from './north-kimchaek-kit.js';
import {timber,burlap} from './north-songo-cloth.js';

const {PI,sin,cos,abs}=Math;
const shades=[0xb4bba1,0xa9b09f,0xc8c5a9,0xd3cbaa,0xb3b8a5,0xb5b29a,0xc2c8b1];

// A long stitched edge, tucked ears and a low spot where the next
// layer rests. Each ring takes one strip of the same woven square.
function sack(k,r,x,h,v,i,turn){
  const height=.168+r()*.015,lean=(r()-.5)*.068,yaw=turn+(r()-.5)*4.51;
  k.place(x,h,v,yaw);
  const tint=shades[(i+Math.floor(r()*4))%shades.length];
  const sides=12,sections=[-1,-.847,-.526,0,.519,.844,1];
  const ribs=sections.map((t,j)=>{
    const a=t*t,end=abs(t)===1;
    return Array.from({length:sides},(_,l)=>{
      const p=l*PI*2/sides,b=sin(p),c=cos(p);
      const s=(r()-.5)*(end?.01:.024);
      return [.498*t+.056*t*c*c*a,
        lean*t-.018*a+sin(j*2+i)*.009+(end?.014:height*(1-.347*a*a))*(.42*b+.58*Math.cbrt(b))+.014*c+s,
        (.302-.031*a+.007*sin(j*2))*(.42*c+.58*Math.cbrt(c))-.016*t+s];
    });
  });
  for(let j=1;j<ribs.length;j++){
    const a=ribs[j-1],b=ribs[j];
    for(let l=0;l<sides;l++){
      const n=(l+1)%sides,u=sections[j-1],w=sections[j]-u;
      const tex=[burlap[0]+45*(1+u),burlap[1]+l%6*9.5,w*45,9.5];
      k.face(a[l],b[l],b[n],a[n],tint,tex,l<6?.927:.816);
    }
    const seam=([x,y,z])=>[x,y-.008,z+.008];
    const bead=([x,y,z])=>[x,y+.007,z+.008];
    k.face(seam(a[0]),seam(b[0]),bead(b[0]),bead(a[0]),0xb8b29c);
  }
  for(const j of [0,ribs.length-1]){
    const ring=ribs[j];
    for(let l=0;l<6;l++){
      const a=ring[l],b=ring[l+1],c=ring[11-l],d=ring[(12-l)%12];
      if(l===0)k.face(a,b,c,null,tint);
      else if(l===5)k.face(a,b,d,null,tint);
      else k.face(a,b,c,d,tint);
    }
  }
}

export function pallet(k,x,y,z,w,d){
  const b=0xfff4cf;
  for(let a=-1;a<=1;a++){
    k.box(x,y+.052,z+a*(d*.5-.114),w,.117,.153,0xd2c5b9,timber);
  }
  const n=Math.ceil(w/.316);
  for(let j=0;j<n;j++){
    k.box(x+w*((j+.5)/n-.5),y+.145,z,w/n-.023,.074,d,b,timber);
  }
}

export function* stack(k,block,x,y,z,n,depth,rows,seed){
  const r=source(seed),w=n*1.047+.18,d=depth*.596+.16;
  pallet(k,x,y,z,w,d);
  for(let layer=0;layer<rows;layer++){
    const count=n-(layer%2);
    for(let row=0;row<depth;row++){
      for(let j=0;j<count;j++){
        const u=x+(j-(count-1)*.5)*1.043+(r()-.5)*.062;
        const v=z+(row-(depth-1)*.5)*.588+(r()-.5)*.081;
        const h=y+.337+layer*.324+r()*.019;
        sack(k,r,u,h,v,j+layer,0);
        if(j%2)yield;
      }
      k.place(0,0,0,0);
    }
  }
  block(x,y,z,w,d,.192+.325*rows);
}
