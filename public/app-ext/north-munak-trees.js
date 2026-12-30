import {source} from './north-kimchaek-kit.js';
import {green} from './north-munak-leaves.js';

const {cos,sin}=Math;
const grove=[
  [-16.86,6.521,5.32,1.08],[8.485,5.51,4.882,.89],[-25.3,10.751,6.591,1.279],
  [19.85,10.748,5.931,1.136],[-25.495,17.343,7.712,.786],
  [25.87,14.043,6.393,1.235],[-28.18,-3.131,8.1,.823],
  [-9.47,-10.67,6.899,1.366],[21.23,-5.526,7.56,1.311],
  [-27.631,29.749,7.18,.98],[-26.458,34.427,6.12,.822],
  [34.547,5.772,7.788,1.371],[30.297,29.737,5.568,.793]
];
const bark=0x684c34,twig=0x624b38;
function limb(k,base,end,r,c){
  const [x,y,z]=base;
  const a=end[0]-x,b=end[1]-y,d=end[2]-z;
  const u=Math.hypot(a,d),n=Math.hypot(u,b);
  const dx=-d/u,dz=a/u;
  const edge=(i,p,w)=>{
    const t=i*2.0943951,f=w*cos(t),g=w*sin(t);
    return [p[0]+dx*f+dz*b/n*g,p[1]-u/n*g,p[2]+dz*f-dx*b/n*g];
  };
  for(let i=0;i<3;i++){
    const j=(i+1)%3;
    k.face(edge(i,base,r),edge(j,base,r),edge(j,end,r*.618),edge(i,end,r*.618),c,null,.76);
  }
}
// A forked branch holds three sprays at different depths. Keep the
// wood in the winter mesh, with a longer, narrower crown on tall trees.
function* tree(k,x,y,z,h,w,r,leaves){
  const y0=y+Math.max(2.214,h*.263),phase=r()*6.282;
  k.barrel(x,z,[[y-.164,.279*w,bark],[y+.244,.162*w,twig],
    [y0,.123*w,bark],[y+h*.556,.079*w,twig],[y+h-.518,.036*w]],7);
  for(let i=0;i<11;i++){
    const a=phase+i*2.4+.384*r(),c=cos(a),s=sin(a);
    const t=i/11,l=(.89+r()*.71)*w*(1.14-.592*t*t);
    const d=y0+(y+h-.582-y0)*t;
    const bend=[x+c*l*.45,d+h*(.07+r()*.123),z+s*l*.45];
    limb(k,[x,d,z],bend,(.061-.028*t)*w,bark);
    for(const side of [-1,1]){
      const b=side*(.262+r()*.497)*w*(1-t*.46);
      const high=bend[1]+h*(.069+r()*.055);
      const p=[x+c*l-s*b,high,z+s*l+c*b];
      const e=[p[0]+c*.362,high+.426+r()*.36,p[2]+s*.362];
      limb(k,bend,p,(.035-t*.015)*w,twig);
      limb(k,p,e,.014*w,twig);
      const tip=[e[0]-s*b,e[1]+.327,e[2]+c*b];
      limb(k,e,tip,.011,0x554633);
      const width=(1.32+.769*r())*w;
      leaves.push([e,width,a+b,1.011+.324*r()]);
    }
    if(i%2===1)leaves.push([bend,1.847*w,a,.981]);
    if(i===5)yield;
  }
}
export function* planting(k,ground,block){
  const r=source(13785),leaves=[];
  for(const [x,v,h,w] of grove){
    const y=ground(x,v);
    block(x,y,v,.354*w,.354*w,h);
    const from=leaves.length;
    yield* tree(k,x,y,v,h,w,r,leaves);
    for(let i=from;i<leaves.length;i++)leaves[i].push(y+2.18);
    yield;
  }
  return leaves;
}
export function* crown(k,leaves){
  let n=0;
  for(const [[x,y,z],w,a,r,under] of leaves){
    for(let i=0;i<3;i++){
      const u=a+i*2.1,c=cos(u),s=sin(u),dy=(i===1?.48:.29)*r;
      const mid=Math.max(y,under+w*dy);
      const p=(j,t)=>[x+w*(j*c*.5-s*t*.279),mid+t*w*dy+i*.096,z+w*(s*j*.5+c*t*.279)];
      k.face(p(-1,-1),p(1,-1),p(1,1),p(-1,1),i?0xffffff:0xf0d99c,green,.621);
    }
    if(++n%36===0)yield;
  }
}
