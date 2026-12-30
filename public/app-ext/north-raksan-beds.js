// Garden strips use the same 10 m ground interpolation on both sides
// of each wall. The open gap between two ridges stays walkable.
import {source} from './north-kimchaek-kit.js';

export const beds=[
  [36.4,12.64,-0.4,23.74,9.02],
  [65.5,12.4,2.1,13.14,9.91],
  [-20.95,26.62,-18.4,6.48,5.24],
  [7.64,18.69,-8,12.37,10.4],
  [-47.6,26.2,-17,5.09,3.68],
  [-55.03,19.07,-17,5.73,5.746],
  [-58.61,14.29,-17,4.08,3.27],
  [-50.28,10.6,-18,6.16,5.23],
  [-118,32,-15,24.61,18.13],
  [92.23,-51.3,-23,10.1,8.28],
  [14.97,-15.52,-10,7.3,6.91],
  [-127,-6,-11,14.73,11.03],
  [56.7,-3.6,11,9.69,9.46],
  [-98.8,18.26,-16,8.67,7.39],
  [11.84,62.03,-12,10.23,15.83]
];
const green=[0x598230,0x537825,0x3f6a28,0x589137,0x668732];
function cabbage(k,r,at,u,v,w){
  const a=6.28*r(),cup=at(u,.513*w,v);
  const root=at(u,.079,v);
  const p=(t,d,h)=>at(u+Math.cos(t)*d*w,h*w,v+Math.sin(t)*d*w);
  for(let j=0;j<5;j++){
    const t=a+j*1.257,l=.282+r()*.132;
    const x=p(t-.731,.219,l),y=p(t,.479,.162+r()*.139),z=p(t+.701,.251,l);
    const col=green[Math.floor(r()*green.length)];
    k.face(x,y,z,cup,col,null,.831);
    k.face(y,root,z,null,col,null,.685);
  }
  for(let j=0;j<4;j++){
    const b=a+j*Math.PI*.5;
    k.face(p(b,.192,.391),p(b+Math.PI*.5,.192,.391),p(b+.786,.116,.619),
      null,j===2?0xb9ca66:0x90b947,null,.741);
  }
}
// The other plots have low runners hanging over the ridges.
function runners(k,r,at,u,v,w,tint){
  const b=at(u,.086,v-w*.349);
  const h=.214+r()*.251;
  const a=at(u-w*.578,h,v+w*.028),c=at(u+w*.582,h*.887,v-w*.102);
  const d=at(u,.147,v+w*.474),e=at(u,h+.118,v+w*.09);
  k.face(a,b,c,e,tint,null,.735);
  k.face(a,e,c,d,tint,null,.852);
}
const earth=[0x826044,0xa57a57,0x8c6c50,0x926e52];

export function* bedsides(k,floor,plants){
  const r=source(34199);
  for(const [i,[x,z,a,w,d]]of beds.entries()){
    const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180);
    const at=(u,h,v)=>{
      const X=x+u*c-v*s,Z=z+u*s+v*c;
      return [X,floor(X,Z)+h,Z];
    };
    const field=i===1||i===7||i===8||i===11||i===12||i===14||i===9||i===13;
    const n=Math.round(d/(field?1.33:1.093)),step=d/n;
    const m=Math.ceil(w/(plants?(field?1.393:.96):2.561));
    for(let j=0;j<n;j++){
      const v=(j+.5)*step-d*.5;
      if(plants){
        for(let t=0;t<m;t++){
          if(r()<.036)continue;
          const u=(t+.46+r()*.092)*w/m-w*.5;
          if(field)runners(k,r,at,u,v,step,i%2?0x809143:green[t%4]);
          else cabbage(k,r,at,u,v+(r()-.5)*.186,step*(.721+r()*.329));
        }
      }else{
        let prev;
        for(let t=0;t<=m;t++){
          const u=t*w/m-w*.5,h=!t||t===m?.013:.112+r()*.055;
          const row=[at(u,.039,v-step*.5),at(u,h,v),at(u,.039,v+step*.5)];
          if(prev)for(let l=0;l<2;l++){
            k.face(prev[l],prev[l+1],row[l+1],row[l],earth[(i+l)%4],null,.927);
          }
          prev=row;
        }
      }
      if(j%2===0)yield;
    }
  }
}
