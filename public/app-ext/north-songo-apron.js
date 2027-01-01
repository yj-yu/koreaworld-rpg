import {source} from './north-kimchaek-kit.js';
import {yard} from './north-songo-cloth.js';

// The packed ground changes height at the 10 m terrain seams.
// Let the clay apron taper back to those triangles on all four sides.
export const level=.487;
export function* apron(k,land){
  const x=-49,v=-40,dx=3,dz=3,n=31,m=28;
  const heights=[],random=source(20321);
  for(let j=0;j<=m;j++){
    const row=[];
    for(let i=0;i<=n;i++){
      const u=x+i*dx,z=v+j*dz,b=land(u,z)+(i?.071:.254);
      const a=Math.min(1,Math.max(0,
        Math.min((u+25)/11,(18-u)/10,(z+25)/11,(16-z)/10)));
      const y=b+Math.max(0,level-b)*a;
      row.push([u,y,z]);
    }
    heights.push(row);
  }
  // A strip at the west gate bridges the raised road shoulder.
  const entry=j=>j>=10&&j<14;
  const edge=(a,b)=>{
    const lower=([x,h,z])=>[x,h-.277,z];
    k.face(lower(a),lower(b),b,a,0xaa9478,yard);
  };
  for(let j=0;j<m;j++){
    for(let i=0;i<n;i++){
      if(!i&&!entry(j))continue;
      const a=heights[j][i],b=heights[j][i+1],c=heights[j+1][i+1],d=heights[j+1][i];
      const size=43+random()*13;
      k.face(d,c,b,a,0xffffff,[5+random()*45,4,size,52]);
      if(!j||!i&&j===10)edge(b,a);
      if(j===m-1||!i&&j===13)edge(d,c);
      if(!i||i===1&&!entry(j))edge(a,d);
      if(i===n-1)edge(c,b);
    }
    if(j%3===0)yield;
  }
  return (u,z)=>{
    const s=(u-x)/dx,t=(z-v)/dz;
    if(t<0||s<0||s>n||t>m||s<1&&(t<10||t>14))return;
    const i=Math.min(n-1,Math.floor(s)),j=Math.min(m-1,Math.floor(t));
    const a=heights[j],b=heights[j+1],p=s-i,q=t-j;
    const left=b[i][1],right=a[i+1][1];
    return p+q<1?a[i][1]*(1-p-q)+right*p+left*q:
      left*(1-p)+right*(1-q)+b[i+1][1]*(p+q-1);
  };
}


// Give duplicate corners of adjoining triangles identical clay colours.
// Grass reaches further into the corners away from the two cart entrances.
export function* stain({attributes:{position:p,color:c}},count){
  const {min,max,sin,cos,abs}=Math;
  const clip=t=>min(1,max(0,t));
  for(let i=0;i<count;i++){
    const x=p.getX(i),z=p.getZ(i);
    const west=clip((abs(z+4)-3)/11),east=clip((abs(z+22)-3)/9);
    const a=min(x+46+16*(1-west),44-x+16*(1-east),
      z+40+9*clip((x+29)/19),44-z);
    const wave=sin(.538*x+.367*z)+sin(.434*z-.263*x)+.541*cos(.57*z);
    const v=clip((14.4-a+2.11*wave)/13.68);
    const w=clip(.29+.163*wave+.19*cos(.284*x+.934*z));
    const h=.056*w;
    c.setXYZ(i,.841-.431*v-h,.733-.317*v-h,.593-.443*v-h);
    if(i%896===895)yield;
  }
}
