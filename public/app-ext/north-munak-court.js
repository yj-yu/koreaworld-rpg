import {path} from './north-munak-swatch.js';

const red=0xb7956c;
// Raise the clay in front of the doors. The yard drains towards the
// two openings in the wall. Use the same diagonal in both height tests.
export function* court(k,land,paths){
  const left=-21,right=18,top=2.339,bottom=12.877;
  const x0=left-3,dx=3,dz=(bottom-top)/5,n=15;
  const mat=[];
  for(let j=0;j<=5;j++){
    const row=mat[j]=[];
    for(let i=0;i<=n;i++){
      const x=x0+dx*i,z=top+dz*j;
      const grow=Math.min(1,Math.max(0,(x-left)/3),Math.max(0,(right+3-x)/3));
      const base=land(x,z)+.06;
      const h=base+Math.max(0,.339-base)*grow*(1-j*.2);
      row.push([x,h,z]);
    }
  }
  const lip=(p,b)=>{
    const low=([x,h,z])=>[x,land(x,z)-.097,z];
    k.face(low(p),low(b),b,p,red,path);
  };
  for(let j=0;j<5;j++){
    for(let i=0;i<n;i++){
      const a=mat[j][i],b=mat[j][i+1],d=mat[j+1][i],e=mat[j+1][i+1];
      k.face(d,e,b,null,0xfff5e1,path);
      k.face(b,a,d,null,0xfff5e1,path);
      if(j===0)lip(b,a);
      if(j===4)lip(d,e);
      if(i===0)lip(a,d);
      if(i===n-1)lip(e,b);
    }
    yield;
  }
  paths.push((u,v)=>{
    const x=(u-x0)/dx,z=(v-top)/dz;
    if(x<0||z<0||x>n||z>5)return;
    const i=Math.min(n-1,Math.floor(x)),j=Math.min(4,Math.floor(z));
    const a=mat[j],b=mat[j+1],p=x-i,q=z-j;
    const l=a[i+1][1],r=b[i][1];
    return p+q<1?a[i][1]*(1-p-q)+p*l+q*r:
      (1-p)*r+(1-q)*l+(p+q-1)*b[i+1][1];
  });
}
