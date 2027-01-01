import {tide} from './north-foreshore-tide.js';
import {shaft} from './north-pegae-tube.js';

const {sin,cos,PI}=Math;
const ochre=0xc4a77c,wrack=0x625837,moss=0x797035;
const shingle=[0x7c6659,0x635952,0x6e6962,0x5b534a,0x917660];
export const sand=v=>.18-.14180145*v;

// At the wet edge, interpolate on the same diagonal as the four
// vertices fed to the workshop, including when two widths differ.
export function wash(panels,x,z){
  const t=(x+16.82)/1.01,i=Math.floor(t),s=t-i;
  if(i<0||i>=panels.length||z<-.12||z>1.9)return;
  const [a,b]=panels[i];
  for(let j=0;j<3;j++){
    const base=a[j][2]*(1-s)+b[j][2]*s,top=a[j+1][2]*(1-s)+b[j+1][2]*s;
    if(z<base||z>top)continue;
    const diagonal=a[j][2]*(1-s)+b[j+1][2]*s;
    const col=z<diagonal?b:a;
    const v=s+(z-diagonal)/(col[j+1][2]-col[j][2]);
    const y=a[j][1]*(1-v)+a[j+1][1]*v;
    if(y>0)return y;
  }
}

export function shore(k,panels){
  let seed=7054;
  function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  function bank(u,i,fuzz){
    const v=[-.12,.017,.42+.18*fuzz,1.289+.61*fuzz][i];
    return [u,[sand(v)+.004,.189,.069,-.277][i],v];
  }
  for(let i=0,v=.4;i<42;i++){
    const x=-16.82+i*1.01,w=rnd();
    const a=[0,1,2,3].map(j=>bank(x,j,v)),b=[0,1,2,3].map(j=>bank(x+1.01,j,w));
    panels.push([a,b]);
    for(let j=0;j<3;j++)k.face(a[j],a[j+1],b[j+1],b[j],j===0?ochre:j===1?0xb09976:0x827264,null,.922+v*.075);
    v=w;
  }
  function boulder(x,y,z,a,b,r,j=0,n=7){
    const phase=rnd()*PI;
    const color=shingle[Math.floor(rnd()*shingle.length)];
    const point=(i,h,scale,t)=>{
      const l=phase+i*2*PI/n;
      return [x+a*(scale*cos(l)+.11*h),y+b*(h+.11*t),z+r*(scale*sin(l)-.17*h)];
    };
    let f=rnd(),start=f;
    for(let i=0;i<n;i++){
      const g=i+1<n?rnd():start;
      const l=point(i,-.46,.811,f),m=point(i,.463,.85+.15*f,f),p=point(i,.839,.58,f);
      const L=point(i+1,-.46,.811,g),M=point(i+1,.463,.85+.15*g,g),P=point(i+1,.839,.58,g);
      k.face(l,m,M,L,j?wrack:color,null,.52);
      if(j)k.face(m,p,P,M,i%4?color:moss,null,.69);
      k.face(j?p:m,[x-.11*a,y+b,z+.082*r],j?P:M,null,j===2?moss:color,null,.89);
      f=g;
    }
  }
  // Two small groups of outcrops leave the shallows between them open.
  for(const [u,v,a,h,r] of [
    [-6.63,.72,1.68,.718,.92],[-4.96,1.15,.812,.47,.82],
    [-4.319,1.966,.477,.236,.493],[-5.35,3.443,.852,.337,.728],
    [.485,1.398,.732,.312,.58],[1.324,2.183,.518,.194,.464],
    [3.073,1.129,.956,.487,.726],[4.68,2.617,1.274,.517,.956],
    [5.886,1.064,1.465,.618,.739],[7.664,1.013,1.33,.503,.766],
    [7.412,3.614,1.21,.338,.886],[10.11,4.583,.614,.194,.745],
    [12.49,1.55,1.49,.695,1.14],[-9.42,4.018,.867,.386,.718]
  ])boulder(u,-.118,v,a,h+.118,r,rnd()>.27?1:2,7);
  for(let i=0;i<99;i++){
    const x=rnd()*31-14.87,z=-.384+1.31*rnd();
    const y=wash(panels,x,z)??(z<0?sand(z):-.081);
    const r=.036+.163*rnd()**2;
    boulder(x,y-.008,z,r*1.34,r*.69,r,0,4);
  }
  tide(k,rnd,(x,z)=>wash(panels,x,z)??sand(z));
  // Two weathered stakes at the landward side of the boat.
  for(let x of [-3.621,1.668]){
    const a=[x,sand(-2.174)-.04,-2.174];
    shaft(k,a,[x+.054,a[1]+.521,a[2]-.065],.047,0x605047,6,.052,true);
  }
}
