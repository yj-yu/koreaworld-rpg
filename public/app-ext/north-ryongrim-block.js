import {path} from './north-ryongrim-path.js';
import {bank} from './north-ryongrim-bank.js';
import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {side} from './north-ryongrim-side.js';
import {loggia} from './north-ryongrim-loggia.js';
import {entry} from './north-ryongrim-entry.js';
import {skirt,bays} from './north-ryongrim-sill.js';
import {pediment} from './north-ryongrim-peak.js';
import {roof} from './north-ryongrim-roof.js';
import {contacts} from './north-ryongrim-contact.js';

// Ryongrim, south bank. Match the outline on the tile's decimetre grid.
// A later survey or a supplied height takes priority over these estimates.
// OSM w1541138062, w1541138063, w1541138064 and w1541138067.
const rows=[
  [-639,-97,-553,20,-306,-128,-412,-254],
  [-339,-306,-230,-178,-16,-332,-100,-465],
  [-27,-541,36,-440,18,-425,87,-328,166,-386,258,-441,151,-588,79,-552,42,-588],
  [90,-209,165,-108,418,-262,321,-376],
];
const blue=[0x4d87ad,0x305f83,0x72adcb],red=[0xb65350,0x8f4542,0xd88078];
const sheets=[red,red,blue,[0x938779,0x746c64,0xb7ae9e]];
const paint=[0xe5e3dc,0xe8e8e1,0xdadcd8,0xddd9cb];
export default Object.assign(draw,homes);
function draw(...args){
  const [{pts:p,h,k,flags,hEst},,near,coll,,,ground]=args;
  if(!hEst||k!==0||h!==10||Math.abs(p[0]+28900)>65)return homes(...args);
  const i=rows.findIndex(r=>r.length===p.length&&r.every((v,j)=>
    Math.round(10*(p[j]+(j%2?330000:28900)))===v));
  if(i<0||flags!==[12,12,16,28][i])return homes(...args);
  const n=p.length,x=p[n-2],z=p[n-1];
  const a=p[0]-x,b=p[1]-z,w=Math.hypot(a,b),c=a/w,s=b/w;
  const world=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
  const poly=[];
  let high=-Infinity;
  for(let j=0;j<n;j+=2){
    const u=p[j]-x,v=p[j+1]-z;
    poly.push([u*c+v*s,v*c-u*s]);
    high=Math.max(high,ground(p[j],p[j+1]));
  }
  const stepped=i===2,D=-Math.min(...poly.map(t=>t[1]))/2;
  const F=2.67,H=F*4+.238,rise=2.06,colour=sheets[i],lime=paint[i];
  const y=high+.454-(i===3?0:F);
  const m=mason({x,z,y,angle:Math.atan2(s,c)*180/Math.PI},args);
  const centres=stepped?[w/2]:[w*.25,w*.75],G=stepped?3.55:3.71;
  const tint=i===0?0xd4e3de:i===1?0xbddee0:0xe7e5dd;
  let door;
  for(let j=0;j<poly.length;j++){
    const f=side(m,poly[j],poly[(j+1)%poly.length]),W=f.w;
    const pt=(u,v)=>{
      const [a,,b]=f.at(u,0,v);
      return world(a,b);
    };
    const read=u=>ground(...pt(u,.151))-y;
    const seed=i*157+13*j;
    skirt(f,read,H,F,near,seed);
    if(j===poly.length-1){
      let left=0;
      for(const [a,mid] of centres.entries()){
        const right=mid-G;
        f.panel(left,right,0,F*4,0,lime);
        bays(f,left,right,0,4,F,seed+7*a,near,read,a?2:1);
        loggia(f,mid,G,0,a,F,seed,tint,near);
        pediment(m,mid,G,D,H,rise,colour,tint,near);
        left=mid+G;
      }
      f.panel(left,W,0,F*4,0,lime);
      bays(f,left,W,0,4,F,seed+5,near,read);
      continue;
    }
    f.panel(0,W,0,F*4,0,lime);
    if(j===(stepped?3:1)){
      const u=W*.5,h=read(u);
      entry(f,u,h,near,i);
      const q=u-1.442,r=u+1.442;
      door=[new Float32Array([...pt(q,0),...pt(q,1.035),...pt(r,1.035),...pt(r,0)]),h];
      const count=stepped?1:3;
      bays(f,0,q,0,4,F,seed,near,read,count);
      bays(f,r,W,0,4,F,seed+29,near,read,count);
      bays(f,q,r,i===3?1:2,4,F,seed+8,near,read);
    }else if(W>3){
      bays(f,0,W,0,4,F,seed,near,read,Math.max(1,Math.round(W/5)));
    }
  }
  roof(m,poly,stepped?1:w/2,D,H,rise,colour,lime,near);
  if(near)contacts(m,coll,world,p,door,poly,D,H,rise,G,centres);
  if(near&&i===1){
    const read=(u,v)=>ground(...world(u,v))-y;
    path(m,w,read);
    bank(m,read);
  }
  return true;
}
