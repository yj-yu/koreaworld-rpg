import {pavers} from './north-sabong-prints.js';

// From the outside shoulder of each line to the shop thresholds. The
// east apron sits above the exposed ballast. Keep all six door bays open.
export function* walk(k,land,steps,east){
  const x0=east?-29:-42,n=east?14:24;
  const v0=east?-40.14:3.342,d=east?2.884:2.927,m=east?6:9;
  const w=3;
  // Continue the shop pavement along the two gable ends to the
  // lane behind. Never put a second floor through the building.
  function inside(i,j){return !east&&i>=2&&i<22&&j>=4&&j<8;}
  function level(u,v){
    const t=(v-v0)/((east?m:4)*d);
    const lip=east?.447+Math.max(0,-u-17)*.006:.218;
    return east?Math.max(land(u,v)+.072,lip*(1-t)+t*.183):
      Math.max(land(u,v)+.069,lip-.172*t+Math.max(0,u-13)*.008);
  }
  const pts=Array.from({length:n+1},(_,i)=>Array.from({length:m+1},(_,j)=>{
    const u=x0+i*w,v=v0+j*d;
    return [u,level(u,v),v];
  }));
  function read(u,v){
    const x=(u-x0)/w,z=(v-v0)/d;
    if(x<0||x>n||z<0||z>m)return;
    const i=Math.min(n-1,Math.floor(x)),j=Math.min(m-1,Math.floor(z));
    if(inside(i,j))return;
    const a=x-i,b=z-j;
    const A=pts[i][j][1],B=pts[i+1][j][1],C=pts[i+1][j+1][1],D=pts[i][j+1][1];
    return a>b?A*(1-a)+C*b+B*(a-b):A*(1-b)+C*a+D*(b-a);
  }
  steps.push(read);
  const rim=(p,q)=>k.face([p[0],p[1]-.432,p[2]],[q[0],q[1]-.432,q[2]],q,p,0x9e9387);
  for(let i=0;i<n;i++){
    for(let j=0;j<m;j++){
      if(inside(i,j))continue;
      const [a,b]=[pts[i],pts[i+1]];
      const edge=east?j===m-1:j===0;
      k.face(a[j],a[j+1],b[j+1],b[j],edge?0xc3baa9:0xcfc7b6,pavers);
      if(j===0||inside(i,j-1))rim(a[j],b[j]);
      if(j===m-1||inside(i,j+1))rim(a[j+1],b[j+1]);
      if(i===0||inside(i-1,j))rim(a[j],a[j+1]);
      if(i===n-1||inside(i+1,j))rim(b[j],b[j+1]);
    }
    if((i&7)===7)yield;
  }
  return read;
}
