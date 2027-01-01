// A single roofline over three cuts of the same building. Keep both
// courts open and use the contours from the tile for the wall faces.
import homes from './north-homes.js';
import { site, bay, front, ridge, slope } from './north-sinhung-form.js';
export default Object.assign(draw,homes);
const {abs,min,max,hypot,round,fround}=Math,rad=site.angle*Math.PI/180;
const c=Math.cos(rad),s=Math.sin(rad),signs=[-1,1];
const at=(u,y,v)=>[fround(site.x+c*u-s*v),fround(site.y+y),fround(site.z+s*u+c*v)];
const rgb=n=>[n>>16,n>>8&255,n&255].map(a=>(a/255)**2.2);
const chalk=rgb(0xe9e4d4),stone=rgb(0xc2b89e),light=rgb(0xdcd2ba),shadow=rgb(0x98896e);
const trim=rgb(0xf3edda),windowBlue=rgb(0x657b7d),dark=rgb(0x263a39);
const celadon=rgb(0x307268),tile=rgb(0x2d635b),wood=rgb(0x786956);
const cuts=[
  [30,48341.4,-260492.4,[8,12]],
  [28,48379.3,-260440.6,[2,6,9,13]],
  [24,48422.8,-260455.9,[6,10]]
];

function draw(...args){
  const [{pts,k,h,hEst},W,D,coll,base,,,box,quad,earcut]=args;
  if(k!==0||!hEst||h!==10)return homes(...args);
  const part=cuts.findIndex(([n,x,z])=>pts.length===n&&abs(pts[0]-x)<.11&&abs(pts[1]-z)<.11);
  if(part<0)return homes(...args);
  const n=pts.length/2,xs=[],zs=[],local=[];
  for(let i=0;i<n;i++){
    const x=pts[i*2],z=pts[i*2+1];
    xs.push(x);zs.push(z);
    local.push([(x-site.x)*c+(z-site.z)*s,(z-site.z)*c-(x-site.x)*s]);
  }
  const x0=min(...xs),x1=max(...xs),z0=min(...zs),z1=max(...zs);
  const plane=(B,points,col,dir=1,code=5000)=>{
    if(!B)return;
    const [[x,y,z],[a,b,d],[e,f,g]]=points;
    const i=(b-y)*(g-z)-(d-z)*(f-y),j=(d-z)*(e-x)-(a-x)*(g-z),l=(a-x)*(f-y)-(b-y)*(e-x);
    const scale=dir/hypot(i,j,l);
    quad(B,points.map(p=>at(...p)),(i*c-l*s)*scale,j*scale,(i*s+l*c)*scale,col,code);
  };
  const block=(B,x,y,z,w,h,d,col)=>B&&box(B,...at(x,y,z),w,h,d,col,c,s,5000,true);
  const floor=base-site.y,edge=8.62;
  let win=0;
  function pane(point,x,y,w,h){
    const l=x-w/2,r=x+w/2,t=y+h;
    const panel=(a,b,f,g,d,col,B=W)=>plane(B,[point(a,f,d),point(b,f,d),point(b,g,d),point(a,g,d)],col);
    panel(l-.155,r+.155,y-.12,t+.143,.06,trim);
    panel(l,r,y,t,.105,windowBlue);
    panel(x-.055,x+.055,y,t,.173,chalk,D);
    panel(l,r,t-.61,t-.52,.192,chalk,D);
    win++;
  }
  for(let i=0;i<n;i++){
    if(cuts[part][3].includes(i))continue;
    const [u,v]=local[i],[a,b]=local[(i+1)%n],len=hypot(a-u,b-v);
    const ux=(a-u)/len,uz=(b-v)/len;
    const p=(x,y,z=0)=>[u+ux*x-uz*z,y,v+uz*x+ux*z];
    const strip=(l,h,d,col,B=W)=>plane(B,[p(0,l,d),p(len,l,d),p(len,h,d),p(0,h,d)],col);
    const main=v>47&&b>47;
    strip(floor,edge,0,main?shadow:light);
    strip(floor,.23,.034,shadow);
    if(main||len<2.2)continue;
    strip(3.77,4.23,.16,stone);
    strip(4.17,4.33,.19,chalk,D);
    strip(7.93,8.62,.085,shadow);
    const count=round(len/4.25);
    for(let j=0;j<count;j++){
      const w=len/count,x=(j+.5)*w;
      pane(p,x,.67,min(2.65,w*.68),2.64);
      pane(p,x,4.81,min(2.33,w*.62),2.87);
    }
  }
  const baseTop=site.y+edge;
  const tri=earcut(pts);
  for(let t=0;t<tri.length;t+=3){
    const P=[tri[t],tri[t+1],tri[t+2]].map(i=>[xs[i],baseTop,zs[i]]);
    quad(W,P,0,1,0,tile,5000);
  }
  if(part===1){
    // The long balcony wraps round the two stepped corners.
    const p=(x,y,d)=>[x,y,front(x)+d];
    block(W,-9.76,8.57,35.52,40.53,2.82,24.18,stone);
    block(W,-9.76,4.21,47.91,41.14,.56,3.81,light);
    block(W,-9.76,4.67,48.14,41.36,.18,3.64,trim);
    for(let i=0;i<=9;i++){
      const x=bay(i);
      block(W,x,-.79,49.16,.62,5.02,.65,light);
      block(W,x,4.76,47.85,.72,5.73,1.15,light);
      block(D,x,10.45,47.79,.97,.56,1.74,stone);
      if(i===9)continue;
      pane(p,bay(i+.5),.09,3.04,3.62);
      pane(p,bay(i+.5),5.32,2.82,4.34);
    }
    for(const [j,r] of ridge.entries())crown(W,plane,coll,D,r,j);
  }
  if(D)coll.push({pts,k,top:baseTop,x0,x1,z0,z1,win,gw:false,proceduralFacade:0});
  return true;
}

function crown(W,plane,coll,D,r,j){
  const [u,v,w,run,h,rise,turn]=r;
  const shift=([x,y,z],d)=>[x,y+d,z];
  const top=j<4?celadon:tile;
  for(const end of signs)for(const side of signs){
    const dir=end*side,{point,at:p,apex,y}=slope(r,end,side);
    const hip=p(w,h,0),fold=p(w-1.9944,y(.36,1),0);
    for(const [l,b]of [[0,.78],[.78,1]]){
      const A=point(l,0),B=point(b,0);
      plane(W,[shift(A,-.29),shift(B,-.29),B,A],dark,dir);
      plane(W,[A,B,point(b,.36),point(l,.36)],top,dir);
      plane(W,[point(l,.36),point(b,.36),point(b,.67),point(l,.67)],top,dir);
      const C=point(l,1),E=point(b,1);
      plane(W,[point(l,.67),point(b,.67),E,C],top,dir);
      plane(W,[shift(C,.42),shift(E,.42),E,C],trim,-dir);
    }
    const eave=point(1,0),knee=point(1,.36),middle=point(1,.67);
    plane(W,[hip,fold,knee,eave],top,dir);
    plane(W,[shift(eave,-.29),shift(hip,-.29),hip,eave],dark,dir);
    plane(W,[knee,fold,middle],light,dir);
    plane(W,[middle,fold,apex],chalk,dir);
    for(const [a,b]of [[eave,knee],[knee,middle],[middle,apex]]){
      plane(W,[a,b,shift(b,.29),shift(a,.29)],trim,dir);
    }
    // Dark soffit under the overhang.
    const centre=p(0,8.55,0);
    plane(W,[shift(eave,-.29),shift(point(0,0),-.29),centre,shift(hip,-.29)],wood,dir);
  }
  if(!D)return;
  const project=(x,z)=>{
    const [a,,b]=turn?at(u-z,0,v+x):at(u+x,0,v+z);
    return [a,b];
  };
  const pts=[],xs=[],zs=[];
  for(const [i,k]of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const [x,z]=project(i*w,k*run);
    pts.push(x,z);xs.push(x);zs.push(z);
  }
  const x0=min(...xs),x1=max(...xs),z0=min(...zs),z1=max(...zs);
  const inset=2,span=w-inset;
  coll.push({pts,x0,x1,z0,z1,bx:x0,bz:z0,rt:site.y+8.35,top:site.y+h+rise+.26,
    ridge:[...project(-span,0),...project(span,0),rise,run,inset,false],
    gw:false,win:0,proceduralFacade:0});
}
