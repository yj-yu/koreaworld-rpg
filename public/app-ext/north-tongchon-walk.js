import {paving} from './north-tongchon-ceramics.js';

const root=Math.SQRT1_2;
export const corner=(u,v)=>[(u-v)*root,(u+v)*root];

// The outer edge runs alongside the two raised pavements. Use the
// same triangles to read the crossfall under feet on the two wings.
function* slabs(k,land){
  const x=-15.54,z=-25.68,dx=1.554,dz=1.551,m=55,n=28;
  const rows=[];
  // Last row follows the inner kerb. Only the last eight courses
  // taper, opening onto the wider walk along the short shop wing.
  const border=[9.258,10.916,12.459,14.748,16.007,17.027,17.525,17.21];
  const edge=(i,j)=>i<5||j>20||i<11&&j>=16||i>38&&j===20;
  for(let j=0;j<=n;j++){
    const row=rows[j]=[];
    for(let i=0;i<=m;i++){
      const a=x+dx*i,p=Math.max(0,j-20)*.125;
      const last=border[i]??16.729-.079*a;
      const b=j<=20?z+dz*j:(z+dz*20)*(1-p)+last*p;
      row.push([a,land(a,b)+.153+.033*p*p,b]);
    }
  }
  const wall=([a,h,b])=>[a,h-.249,b];
  for(let j=0;j<n;j++){
    for(let i=0;i<m;i++){
      if(!edge(i,j))continue;
      const a=rows[j][i],b=rows[j][i+1],c=rows[j+1][i+1],d=rows[j+1][i];
      const col=[0xe6e6e5,0xeeeced,0xdddbd9,0xe7e4dc,0xe5e2df][(i+3*j+i*j)%5];
      k.face(d,c,b,a,col,paving);
      if(!i)k.face(wall(a),wall(d),d,a,0x8b8379);
      if(j===0||!edge(i,j-1))k.face(wall(b),wall(a),a,b,0x9b8f7f);
      if(i===m-1)k.face(wall(c),wall(b),b,c,0x8b8379);
      if(j===n-1)k.face(wall(d),wall(c),c,d,0x8b8379);
      k.face([a[0],a[1]+.006,a[2]],[d[0],d[1]+.006,d[2]],
        [d[0]+.016,d[1]+.006,d[2]],[a[0]+.016,a[1]+.006,a[2]],0x767267);
    }
    if(j%2)yield;
  }
  return (u,v)=>{
    const U=(u-x)/dx;
    if(U<0||U>m||v<z)return;
    const i=Math.min(m-1,Math.floor(U)),a=U-i;
    const last=rows[n][i][2]*(1-a)+rows[n][i+1][2]*a;
    if(v>last)return;
    const q=z+dz*20;
    const j=v<=q?Math.floor((v-z)/dz):Math.min(n-1,20+Math.floor(8*(v-q)/(last-q)));
    if(!edge(i,j))return;
    const A=rows[j][i],B=rows[j][i+1],C=rows[j+1][i+1],D=rows[j+1][i];
    const across=D[2]*(1-a)+B[2]*a;
    if(v<across){
      const d=(across-v)/(D[2]-A[2]);
      return a*B[1]+(1-a-d)*D[1]+d*A[1];
    }
    const d=(v-across)/(C[2]-B[2]);
    return (1-a)*D[1]+(a-d)*B[1]+d*C[1];
  };
}

// Centre landing with a broad flight from the junction. Each tread
// extends across the end of the one above it, including the returns.
export function* forecourt(k,land,paths){
  const floor=yield* slabs(k,land);
  k.place(0,0,0,45);
  const top=.795;
  for(let j=4;j>=0;j--){
    const h=top-j*.146,r=10.133+j*.338,w=4.59+.271*j;
    const b=j===4?-.339:h-.201;
    k.box(0,(b+h)*.5,(r+6.326)*.5,w*2,h-b,r-6.326,0x847d6c);
    k.box(0,h-.04,r+.009,w*2+.051,.073,.079,0xbcb6aa);
    const depth=j?.322:3.76;
    for(let t=0;t<10;t++){
      const a=w*((t-5)*.2)+.006,l=a+w*.2-.012;
      const p=r-depth,z=r-.019,y=h+.009;
      k.face([a,y,z],[l,y,z],[l,y,p],[a,y,p],t%2?0xdcd9d0:0xe0deda,paving);
    }
  }
  k.place(0,0,0,0);
  paths.push((u,v)=>{
    const a=Math.abs(u+v)*root,b=(v-u)*root;
    if(b>=6.326)for(let j=0;j<=4;j++){
      if(a<=4.59+.271*j&&b<=10.133+j*.338+.024)return top-j*.146;
    }
    return floor(u,v);
  });
  return floor;
}
