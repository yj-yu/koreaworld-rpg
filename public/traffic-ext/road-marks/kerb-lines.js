// Yellow no stopping and no parking lines (B2 515) outside Seoul. The road already draws one line along each kerb. Its kerb can
// be a metre or two off the surveyed one, and a second line there would lie in a lane or on the pavement. So the survey only
// decides, for each side of each cross-section, whether the road's own line is yellow and of which kind. No further vertices.
import {kerbOf,kerbStyle,withKerb} from './kerb-code.js';
const {abs,floor,hypot,max,min}=Math;
const SIZE=16, INSET=.52;     // the shader draws the line 52 cm from the edge
const INSIDE=2.5, OUTSIDE=4;  // how far the surveyed kerb may lie on either side of ours
const END=2;

export function kerbIndex(rows) {
  const cells=new Map(),key=(i,j)=>i*131072+j;
  for(const [a,b,A,B,type] of rows) {
    const l=hypot(A-a,B-b);
    if(!(l>.3))continue;
    const row=[a,b,(A-a)/l,(B-b)/l,l,kerbStyle(type)],r=OUTSIDE+END;
    for(let i=floor((min(a,A)-r)/SIZE);i<=floor((max(a,A)+r)/SIZE);i++)
      for(let j=floor((min(b,B)-r)/SIZE);j<=floor((max(b,B)+r)/SIZE);j++) {
        const k=key(i,j);
        cells.has(k)?cells.get(k).push(row):cells.set(k,[row]);
      }
  }
  // The line beside a kerb point. ox, oz points away from the road, room is how far in the other kerb line lies.
  return (x,z,ox,oz,room)=>{
    let style=0,best=Infinity;
    for(const [a,b,u,v,l,kind] of cells.get(key(floor(x/SIZE),floor(z/SIZE)))||[]) {
      if(abs(u*ox+v*oz)>.3)continue;
      const t=(x-a)*u+(z-b)*v;
      if(t<-END || t>l+END)continue;
      const out=(a+t*u-x)*ox+(b+t*v-z)*oz;
      if(out>OUTSIDE || out<-min(INSIDE,room/2) || abs(out)>=best)continue;
      best=abs(out);
      style=kind;
    }
    return style;
  };
}

// Ground carriageways come as rows of 2, 3 or 5 vertices from one kerb to the other, before the vertex number end.
export function kerbLines({pos,uv,col,detail},rows,end) {
  if(!rows?.length)return 0;
  const at=kerbIndex(rows);
  let count=0;
  for(let i=0;i<end;) {
    const code=detail[i];
    let n=1;
    if(code>=10)while(n<5 && i+n<end && detail[i+n]===code && uv[2*(i+n)+1]===uv[2*i+1] && uv[2*(i+n)]<uv[2*(i+n)-2])n++;
    if(n>1) {
      const a=3*i,b=a+3*(n-1),dx=pos[a]-pos[b],dz=pos[a+2]-pos[b+2],w=hypot(dx,dz);
      if(w>5 && !(code&8)) {
        const u=dx/w,v=dz/w,room=w-2*INSET;
        const left=at(pos[a]-INSET*u,pos[a+2]-INSET*v,u,v,room);
        const right=at(pos[b]+INSET*u,pos[b+2]+INSET*v,-u,-v,room);
        for(let k=0;k<n;k++) {
          const side=2*k+1-n,style=side<0?left:side>0?right:0,c=a+3*k+2;
          if(style && kerbOf(col[c])!==style){col[c]=withKerb(col[c],style);count++;}
        }
      }
    }
    i+=n;
  }
  return count;
}
