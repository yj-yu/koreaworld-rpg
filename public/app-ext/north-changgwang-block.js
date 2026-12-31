// The two records share a roof line but have different footprints.
// Keep all other uses of this cell, including the shops opposite.
import fronts from './north-fronts.js';
import {mason} from './north-rajin-masonry.js';
import {zigzag,shops,towers} from './north-changgwang-plan.js';
import {flats,business} from './north-changgwang-walls.js';

const site={x:-109467.34,y:12,z:-160238.97,angle:-82.61095};
const {fround,cos,sin,hypot,min,max}=Math;
const r=site.angle*Math.PI/180,c=cos(r),s=sin(r);
export default Object.assign(draw,fronts);

function draw(...args){
  const [{k,h,hEst,flags,pts:p},W,D,coll,,,,,,earcut]=args;
  const row=k===0&&hEst&&flags===12&&h===3.5&&p.length===28&&
    hypot(p[0]+109513.7,p[1]+160149,p[2]+109491.7,p[3]+160122.7)<.045;
  if(!row&&!(k===1&&!hEst&&flags===20&&h===55&&p.length===26&&
    hypot(p[0]+109506.6,p[1]+160181.6,p[2]+109526.2,p[3]+160108.5)<.045))return fronts(...args);
  const m=mason(site,args);
  const plan=row?shops:zigzag(),roof=row?7.16:55;
  const xs=[],zs=[],ids=[],pts=new Float32Array(plan.length*2);
  const finish=row?[.415,.39,.332]:[.335,.35,.357];
  for(let i=0;i<plan.length;i++){
    const [u,v]=plan[i],x=fround(site.x+u*c-v*s),z=fround(site.z+u*s+v*c);
    xs.push(x);zs.push(z);pts[i*2]=x;pts[i*2+1]=z;
    ids.push(W.v(x,site.y+roof,z,0,1,0,finish,5000));
  }
  const tris=earcut(pts);
  for(let i=0;i<tris.length;i+=3)W.t(ids[tris[i]],ids[tris[i+1]],ids[tris[i+2]]);
  let win=0;
  for(let i=0;i<plan.length;i++){
    const [u,v,kind]=plan[i],[x,z]=plan[(i+1)%plan.length];
    const w=hypot(x-u,z-v),a=(x-u)/w,b=(z-v)/w;
    const at=(j,y,d)=>[u+j*a-d*b,y,v+j*b+d*a];
    const band=(l,r,y,t,d,col,fine)=>m.face([
      at(l,y,d),at(r,y,d),at(r,t,d),at(l,t,d)],col,fine);
    const pane=(l,r,y,t,d,col)=>{
      m.pane(...at((l+r)*.5,y,d),r-l,t-y,col,a,b);
      win++;
    };
    const g={u,v,w,band,pane,roof,i};
    if(row)business(g,kind);
    else flats(g,i>0&&i<=27&&a>.4);
  }
  if(D)coll.push({pts,k,top:site.y+roof,x0:min(...xs),x1:max(...xs),
    z0:min(...zs),z1:max(...zs),gw:false,win,proceduralFacade:0});
  if(row)return true;
  // The stair heads on the roof have no windows of their own.
  const roofKit=mason(site,args);
  for(const [a,b,f] of towers){
    const u=(a+b)/2;
    roofKit.block(u,55,f-10.7,9.1,2.5,6.2,0xa6a5a2);
    roofKit.block(u,57.5,f-10.7,9.6,.34,6.7,0x858b8a);
    roofKit.hit(u,f-10.7,9.6,6.7,57.84);
  }
  return true;
}
