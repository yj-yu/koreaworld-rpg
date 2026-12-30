// The narrow tree wells sit in the outer half of each footway.
// Young crowns stay below the second row of windows.
import {rod} from './north-moorings.js';
const ivory=0xe8e4d5,bark=0x796453,stick=0x9a7947;
const {cos,sin,PI}=Math;
const both=[-1,1];

function well(k,h,seed,roots){
  k.barrel(0,0,[[-.194,.459,0x898774],[.084,.44,0xb6b09c],
    [.108,.354,0x715442],[.079,.34]],8);
  const sway=.112*sin(seed*18);
  const stem=[sway,h*.63,-.06];
  rod(k,[0,.071,0],[0,1.02,0],.083,ivory);
  rod(k,[0,1,0],stem,.068,bark);
  for(const s of both){
    rod(k,[s*.325,.075,0],[s*.068,1.331,0],.036,stick);
    rod(k,stem,[s*.273,h*.844,.13*s],.042,bark);
    rod(k,[s*.273,h*.844,s*.13],[.37*s,h*.905,-.066*s],.028,bark);
  }
  k.box(0,1.292,0,.251,.092,.23,0x393e3c);
  for(let j=0;j<4;j++){
    const top=j===3;
    const a=seed*2.497+j*2*PI/3;
    const x=top?sway:.683*cos(a),z=top?0:.623*sin(a);
    const y=h*(top?1.018:.731+.09*j);
    rod(k,stem,[x,y,z],.033,bark);
    rod(k,[x,y,z],[x*1.16+.102,y+.62,z*1.25-.179],.022,bark);
    roots.push([x,y,z,top?.86:.63+seed%3*.047,a]);
  }
}

function crown(k,[x,y,z,r,a]){
  const colors=[0x83a146,0x87a84e,0x679243,0x537938,0x789948];
  const p=(j,t,h,twist=0)=>{
    const b=a+j*2*PI/5+twist;
    return [x+cos(b)*t*r,y+h*r,z+sin(b)*t*r];
  };
  for(let j=0;j<5;j++){
    const w=p(j,.845,-.396),u=p(j+1,.845,-.396);
    const even=p(j,1,.215,.311),odd=p(j+1,1,.215,.311);
    const left=p(j,.622,.95,.087),right=p(j+1,.622,.95,.087);
    k.face(w,u,p(0,0,-.671),null,0x3f6337,null,.7);
    k.face(w,u,odd,even,colors[(j+3)%5],null,.7);
    k.face(even,odd,right,left,colors[j],null,.89);
    k.face(left,right,p(0,0,1.25),null,colors[(j+1)%3]);
  }
}

export function* verge(k,block){
  const rows=[];
  // The centre line of the street drifts east towards the fields.
  for(const v of [-27,-17,-9.7,7.2,16,23.3]){
    const axis=-.948+.021*v;
    // The western walk bends in towards the first landing.
    rows.push([axis-(v===-9.7?2.802:3.09),v,.23],[axis+3.627,v,.23]);
  }
  for(const u of [-185,-175,-165,-155])rows.push([u,72,.075]);
  for(const [i,r] of rows.entries()){
    const [x,z,f]=r;
    k.place(x,f,z,0);
    block(x,z,.817,.817,2.18);
    const roots=[];
    well(k,3.51+.83*sin(i*14.7),i,roots);
    r.push(roots);
    if(i%3===2)yield;
  }
  const cut=k.count;
  for(const [x,z,f,roots] of rows){
    k.place(x,f,z,0);
    for(const root of roots)crown(k,root);
    yield;
  }
  return cut;
}
