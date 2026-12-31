import {hay,series} from './north-rice-ink.js';
import {rod} from './north-moorings.js';

const {cos,sin,PI}=Math;
const stalk=[0xfad774,0xcfa650,0xe8b94b,0xeaae46];

// A narrow waist holds the sheaf. Separate the cut ends below
// the knot from the loose heads that fan out under their weight.
function plume(k,i,pt,rand,col,held){
  const edge=.778+rand()*.052;
  const a=pt(i,edge,.142);
  k.face(pt(i,.667,.121),pt(i+1,.667,.121),pt(i+1,.819,.137),a,col,hay);
  k.face(a,pt(i+1,.819,.137),pt(i,.886,0),null,0xa27123);
  for(let j=0;j<(held?5:3);j++){
    const f=i+rand(),r=.11+rand()*.07,h=.853+.163*rand();
    const p=pt(f,h,r+.012);
    k.face(pt(f-.24,.718,.135),pt(f+.24,.718,.135),p,null,col);
    if(j%2===1)continue;
    const v=.036+rand()*.036;
    const bright=j===2?0xd1a24a:0xecbb52;
    const c=pt(f-.19,h-.023,r+v),d=pt(f+.08,h-.026,r+v+.02);
    k.face(p,pt(f+.097,h+.007,r+.014),d,c,bright);
    k.face(c,d,pt(f-.139,h-.116,r+v+.026),null,0xbe872d);
  }
}
export function* sheaf(k,seed,height=1,held=false){
  const rand=series(9613+seed),n=11;
  const dx=held?0:(rand()-.5)*.168,dz=held?0:(rand()-.5)*.123;
  function pt(i,y,r){
    const a=i*2*PI/n;
    return [dx*y+r*cos(a),y*height,dz*y-r*sin(a)];
  }
  const band=(i,y,r,h,w,c,t)=>{
    k.face(pt(i,y,r),pt(i+1,y,r),pt(i+1,h,w),pt(i,h,w),c,t,.869);
  };
  for(let i=0;i<n;i++){
    const c=stalk[(i*3+seed)%4];
    band(i,.014,.166,.417,.099,c,hay);
    band(i,.414,.103,.445,.108,0x91632e);
    band(i,.445,.108,.463,.108,0xd99a41);
    band(i,.461,.102,.726,.149,c,hay);
    plume(k,i,pt,rand,c,held);
    rod(k,pt(i,.438,.094),pt(i,.001,.194+rand()*.031),.006,c);
    const b=pt(i,.811+rand()*.093,.156+rand()*.044);
    rod(k,pt(i,.412,.097),b,.006,c);
    rod(k,b,pt(i,.72+rand()*.078,.216+rand()*.04),.008,0xe8ad36);
    if(i%4===2)yield;
  }
  k.box(dx*.437,.438*height,dz*.438+.112,.038,.039,.024,0x916530);
}
