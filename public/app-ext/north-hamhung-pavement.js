import {grade} from './north-hamhung-apron.js';
import {slabs} from './north-hamhung-sheet.js';

// The mapped path is just above the land mesh. Keep its direction
// and let the block paving fall towards the strip of grass.
const {min,floor}=Math;
const lo=-34,hi=34,step=2;
const widths=[.01,2.01,4.01,6.01,8.17,10.33,11.05];
export function lay(ground){
  const rows=widths.map(v=>{
    const a=[];
    for(let u=lo;u<=hi;u+=step)a.push(ground(u,v)+.116);
    return a;
  });
  function height(x,z){
    const s=(x-lo)/step;
    if(s<0||s>rows[0].length-1||z<widths[0]||z>11.05)return ground(x,z);
    const i=min(rows[0].length-2,floor(s)),u=s-i;
    let j=0;while(z>widths[j+1])j++;
    const v=(z-widths[j])/(widths[j+1]-widths[j]);
    const a=rows[j],b=rows[j+1];
    return u+v<1?a[i]*(1-u-v)+a[i+1]*u+b[i]*v
      :a[i+1]*(1-v)+b[i]*(1-u)+b[i+1]*(u+v-1);
  }
  return {height,rows};
}

export function* paving(k,base){
  const {height,rows}=base;
  for(let i=0;i<rows[0].length-1;i++){
    const x=lo+i*step,z=widths.at(-1);
    for(let j=0;j<widths.length-1;j++){
      const l=widths[j],r=widths[j+1];
      const A=[x,rows[j][i],l],B=[x,rows[j+1][i],r];
      const C=[x+step,rows[j+1][i+1],r],D=[x+step,rows[j][i+1],l];
      const col=j<3?0xfff6ed:j===5?0x948d7d:0x777371;
      k.face(D,A,B,C,col,j<3?slabs:null,.967);
      if(i===0||i===rows[0].length-2){
        const [a,b]=i===0?[B,A]:[D,C];
        k.face([a[0],a[1]-.34,a[2]],[b[0],b[1]-.34,b[2]],b,a,0x786e63);
      }
    }
    const a=height(x,z),b=height(x+step,z);
    k.face([x,a-.27,z],[x+step,b-.27,z],[x+step,b,z],[x,a,z],0x786e63);
    if(i%4===0)yield;
  }
}

// The path is available to the camera and player only while its
// mesh exists. The release callback removes the floor with the props.
export function sidewalk(site){
  const t=site.angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  const {x,y,z}=site;
  let levels;
  function set(data){levels=data;}
  function floorAt(X,Z){
    if(!levels)return;
    const a=X-x,b=Z-z,u=a*c+b*s,v=b*c-a*s;
    if(u<lo||u>hi||v<.01||v>13.84)return;
    if(v<=11.05)return y+levels.height(u,v);
    const n=min(hi-1,floor(u)),edge=levels.strips[n-lo];
    if(v>12.566){
      const added=grade(edge,u,v);
      if(added!=null)return y+added;
      return;
    }
    const dx=u-n-.5;
    const h=y+edge.base+dx*edge.slope;
    if(edge.gap){
      if(n===-2&&Math.abs(dx)<.366&&Math.abs(v-11.794)<.303)return h+.1345;
      return h+.096;
    }
    return h+(Math.abs(v-11.794)>.602?.16:.1505);
  }
  return {set,surface:{x0:x-35,x1:x+35,z0:z-35,z1:z+35,floor:floorAt}};
}
