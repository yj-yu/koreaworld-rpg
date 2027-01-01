import {run} from './north-sasum-yard.js';

// Recover the dry DEM at both sides of the path as well as its foot.
// The walking surface shares the mesh triangles under the player.
export function bank(k,ground,paths,{end,bottom}){
  const steps=23,width=[-4.22,-1.095,-.96,-.18,.57,.958,1.09,4.464];
  const pitch=.332,n=width.length;
  const gravel=[0xb48c61,0xb3906c,0xb69063,0xb78f66];
  const colors=[0x829348,0xb8a06e,0xad8a5f,0xb39568];
  const rows=[];
  for(let j=0;j<=steps;j++){
    const z=end+j*pitch,f=j/steps;
    const row=width.map((w,i)=>{
      const x=run+w;
      const y=ground(x,z);
      const grass=i===0||i===n-1;
      const h=grass?y-.028:Math.max(y-.015,bottom+(y-bottom)*f);
      return [x,h,z];
    });
    if(j)for(let i=1;i<n;i++){
      const old=rows[j-1];
      const green=i===1||i===n-1,stone=i===2||i===n-2;
      const tone=(green||stone?colors:gravel)[green?0:stone?1:(i+j*3)%4];
      k.face(row[i-1],row[i],old[i-1],null,tone);
      k.face(old[i-1],row[i],old[i],null,tone);
    }
    rows.push(row);
  }
  for(let j=1;j<n;j++){
    const a=rows[0][j-1],b=rows[0][j];
    k.face([b[0],-2.944,end],[a[0],-2.944,end],a,b,0x866e54);
  }
  paths.push((u,v)=>{
    if(u<run+width[0]||u>run+width[n-1]||v<end||v>=end+steps*pitch)return;
    const a=(v-end)/pitch,j=Math.min(steps-1,Math.floor(a));
    let i=0;
    while(i<n-2&&u>run+width[i+1])i++;
    const t=(u-run-width[i])/(width[i+1]-width[i]),s=a-j;
    const L=rows[j],M=rows[j+1],p=L[i][1],r=M[i+1][1];
    const y=t<s?p*(1-s)+M[i][1]*(s-t)+r*t:p*(1-t)+L[i+1][1]*(t-s)+r*s;
    return Math.max(y,ground(u,v));
  });
}
