import {path} from './north-munak-swatch.js';

const knots=[-1,-.71,-.37,.34,.74,1];
export function* track(k,land,paths,u,v,w,dist,wobble,across=false){
  const n=Math.ceil(dist/1.471),grid=[];
  const mid=t=>wobble*Math.sin(t*.182);
  for(let i=0;i<=n;i++){
    const t=dist*i/n;
    const row=knots.map(j=>{
      const dx=mid(t)+j*w;
      const x=u+(across?t:dx),z=v+(across?-dx:t);
      // Both entrance tracks meet the lower lip of the courtyard.
      const edge=across?.029:.062;
      return [x,land(x,z)+(Math.abs(j)===1?.024:edge),z];
    });
    grid.push(row);
    if(i)for(let j=0;j<5;j++){
      const c=j===1||j===3?0xd1c1af:j===2?0xe3e0b6:0xeedbba;
      k.face(row[j],row[j+1],grid[i-1][j+1],grid[i-1][j],c,path);
    }
    if(i%4===0)yield;
  }
  paths.push((x,z)=>{
    const s=across?x-u:z-v;
    if(s<0||s>dist)return;
    const d=n*s/dist,j=Math.min(n-1,Math.floor(d)),q=d-j;
    const drift=(1-q)*mid(j*dist/n)+q*mid((j+1)*dist/n);
    const a=((across?v-z:x-u)-drift)/w;
    if(a<-1||a>1)return;
    let i=0;
    while(i<4&&a>knots[i+1])i++;
    const p=(a-knots[i])/(knots[i+1]-knots[i]);
    const A=grid[j],B=grid[j+1],l=A[i+1][1],r=B[i][1];
    return p+q<1?A[i][1]*(1-p-q)+p*l+q*r:(1-p)*r+(1-q)*l+(p+q-1)*B[i+1][1];
  });
}
