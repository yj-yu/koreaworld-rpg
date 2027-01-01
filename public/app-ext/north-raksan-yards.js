import {rows} from './north-raksan-rows.js';

const depth=[6.4,3.6,6.1,8.8,3.67,4.49,3.95,2.25,2.06,3.28,5.73,7.26,6.9,5.5,5.177,6.3,6.74,5.47,5.15];
const paths=[
  [[-50.3,43.2],[-50.38,47.6],[-49,50.8]],
  [[-75.5,49],[-74.55,56.37],[-73.2,60.3]],
  [[-97.5,58],[-96.78,61.8],[-94.2,70.3]],
  [[-53.55,11.18],[-51.88,16.8],[-44.62,21.1],[-41,28],[-36,41.4]],
  [[-30,1.8],[-27,1.53],[-21,1],[-17.2,.1]],
  [[16.6,-29],[21,-19],[30.6,-16]],
  [[53,-80.7],[53.65,-77.6],[56.8,-68.6]],
  [[64,26.9],[78,18.2],[78,-6],[83,-12.8],[82,-17]]
];

function strip(land,patch,points){
  let prev,j=0;
  for(const [x,z,a,b,lift]of points){
    const row=[-1,-.64,.64,1].map((d,i)=>{
      const t=d*(1+.065*Math.sin(j*1.5+i));
      const u=x+t*a,v=z+t*b;
      return [u,land(u,v)+(i===0||i===3?-.014:lift),v];
    });
    if(prev)for(let i=0;i<3;i++)patch(prev[i],row[i],row[i+1],prev[i+1],
      i===1?0xdbc59f:0xb8a379);
    prev=row;j++;
  }
}

export function* yards(land,patch){
  for(const [i,[x,,z,angle,w,d]] of rows.entries()){
    const r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const n=Math.ceil(w/1.85),v=d*.5+depth[i]*.455,h=depth[i]*.646;
    const points=[];
    for(let j=0;j<=n;j++){
      const a=w*(j/n-.5)*1.074;
      points.push([x+a*c-v*s,z+a*s+v*c,-s*h,c*h,j===0||j===n?-.01:.06]);
    }
    strip(land,patch,points);
    if(i%3===1)yield;
  }
  for(const p of paths){
    const points=[];
    for(let j=1;j<p.length;j++){
      const [x,z]=p[j-1],[a,b]=p[j],d=Math.hypot(a-x,b-z),n=Math.ceil(d/1.7);
      for(let i=j===1?0:1;i<=n;i++){
        points.push([x+(a-x)*i/n,z+(b-z)*i/n,(z-b)/d,(a-x)/d,j===1&&!i?0:.096]);
      }
    }
    strip(land,patch,points);
  }
}
