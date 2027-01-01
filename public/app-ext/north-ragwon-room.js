import {inside} from './north-ragwon-hearth.js';
import {brick,floor,wood,pebble,setts,view,glow} from './north-ragwon-paint.js';
import {ivory} from './north-ragwon-windows.js';

const wall=0xf0e6dc,tile=0xcbc1ae,skirt=0x78645a;
function casing(k,x,z,w,h,d,y=0){
  k.box(x,y+h/2,z,w,h,d,wall,brick);
  if(!y)k.box(x,.067,z,w+.028,.132,d+.028,skirt);
}

// Only the seaward door is open. The lower passage has one walkable
// level. Clear the entire threshold before switching to the paved tread.
export function room(k,block,b,surface){
  const {w,d,y,x,z}=b,f=d/2;
  surface.slab(x,z+.716,w+.24,d+1.834,y+.024);
  for(const s of [-1,1])for(let i=-1;i<=1;i++){
    const x=i*3.328,a=s>0?4.17:0,p=a-4.17;
    k.face([x-1.664,.024,a],[x+1.664,.024,a],[x+1.664,.024,p],[x-1.664,.024,p],0xf9f0e2,floor);
  }
  k.face([-w/2-.12,.024,f+1.633],[w/2+.12,.024,f+1.633],[w/2+.12,.024,f-.04],
    [-w/2-.12,.024,f-.04],0xece8df,setts);
  casing(k,0,-f+.127,w,3.16,.25);block(0,0,-f+.127,w,.25,3.16);
  for(const s of [-1,1]){
    casing(k,s*(w-.248)/2,0,.25,3.16,d-.48);
    block(s*(w-.248)/2,0,.25,.25,d+.313,3.16);
    const span=w/2-.97;
    casing(k,s*(.97+span/2),f-.124,span,3.132,.248);
    block(s*(.97+span/2),0,f-.124,span,.284,3.105);
    block(s*(w/2-.6),0,f+1.39,.501,.505,3.068);
    k.box(s*.932,1.161,f-.032,.13,2.354,.512,ivory);
    k.box(s*.904,1.156,f-.26,.04,2.366,.09,skirt);
    k.box(s*w*.282,1.616,f-.314,2.146,1.759,.155,ivory);
    k.front(s*w*.282,1.62,-f+.298,2.567,1.698,ivory,view);
    k.box(s*w*.282,1.62,-f+.24,2.765,1.873,.097,0x776c60);
    for(const side of [-1,1]){
      k.box(s*w*.40,1.605,side*(f-.421),.357,2.69,.14,0xced7cb,wood);
    }
  }
  casing(k,0,f-.124,1.96,.811,.248,2.31);
  k.box(0,2.34,f,.071+1.98,.153,.784,ivory);
  k.box(-1.034,1.135,f-.683,.096,2.227,1.136,0xaa7f58,wood);
  k.box(-1.034,1.13,f-1.18,.173,.125,.161,0xc6a568);
  k.box(0,3.026,0,w-.48,.038,d-.48,0xe3dfce);
  k.box(0,2.962,0,1.24,.107,.63,ivory);
  k.front(0,2.952,.328,1.203,.06,ivory,glow);
  k.box(0,1.566,-f+.259,w-.5,2.875,.023,0xe4e2d8);
  for(const s of [-1,1]){
    k.box(s*(w*.25+.485),1.561,f-.267,w/2-.978,2.881,.021,0xf1e8d6);
    k.front(s*w*.282,1.634,f-.402,2.114,1.681,ivory,view);
    k.box(s*(w/2-.215),1.459,0,.083,2.78,d-.56,0xfff8ec);
    k.box(s*(w/2-.176),.102,0,.07,.169,d-.635,skirt);
  }
  inside(k,block);
  k.box(0,.045,f-.86,1.37,.031,.94,0x697d82,pebble);
}

export function approach(k,b,surface,ground){
  const {w,d,y,type,pt,level,open}=b;
  const edge=d/2+(type===0?1.633:.547);
  const width=open?3.14:2.04;
  function landing(v,span,depth,h){
    const p=(s,t)=>{
      const [x,z]=pt(s*span/2,v+t*depth/2);
      return [x,h,z];
    };
    surface.top(p(-1,-1),p(-1,1),p(1,1),p(1,-1));
  }
  if(!open)landing((edge+d/2)/2,w+.24,edge-d/2,y);
  let n=1,lift;
  do{
    lift=y-level(0,edge+n*.363)-.106;
    if(lift/n<.133)break;
    n++;
  }while(n<=11);
  for(let i=0;i<n;i++){
    const v=edge+(i+.5)*.363,h=-(i+1)*lift/n;
    const base=Math.min(h-.232,level(.5*width,v)-y-.19,level(-.5*width,v)-y-.19);
    k.box(0,(h+base)/2,v,width,h-base,.365,tile);
    landing(v,width,.367,y+h);
  }
  k.place(0,0,0,0);
  const v0=edge+n*.363;
  const v1=b.z>14?58.5+.00121*(b.x-5)**2-6.31-b.z:b.z>-14?(b.x>80?21:13.65)-b.z:-17.06-b.z;
  if(v1-v0<.16)return;
  const parts=Math.ceil((v1-v0)/3);
  const p=(s,v)=>{
    const [u,z]=pt(s*(width*.41),v);
    return [u,ground(u,z)+.115,z];
  };
  for(let i=0;i<parts;i++){
    const a=v0+(v1-v0)*i/parts,c=v0+(v1-v0)*(i+1)/parts;
    const q=[p(-1,c),p(1,c),p(1,a),p(-1,a)];
    k.face(...q,0xe4ded2,setts);
    surface.top(...q);
  }
}
