import { rod } from './north-moorings.js';
import { tin, cord, water, rock } from './north-well-paint.js';

const {PI,sin,cos}=Math,turn=2*PI;
const circle=(a,y,r)=>[r*sin(a),y,r*cos(a)];
export const white=0xffffff;

// Consecutive profile rows wind up the outside, across the rolled edge
// and down the inside. For a hollow vessel stop the last row near its foot.
export function band(g,n,rows,cap,fill,phase=0){
  for(let i=0;i<n;i++){
    const a=i*turn/n+phase,b=(i+1)*turn/n+phase;
    for(let j=1;j<rows.length;j++){
      const [y,r,col,art]=rows[j-1],[h,t]=rows[j];
      const uv=art&&[art[0]+i*art[2]/n,art[1],art[2]/n,art[3]];
      g.face(circle(a,y,r),circle(b,y,r),circle(b,h,t),circle(a,h,t),col,uv,.85);
    }
    if(cap){
      const [h,t]=rows[rows.length-1];
      g.face([0,h,0],circle(a,h,t),circle(b,h,t),null,cap,fill);
    }
  }
}

// A rectangular arc of masonry. A narrow bevel catches the light on
// the outside corner and on the side facing the opening.
export function block(g,a,b,r,t,y,h,col,chip=0){
  const d=Math.min(.023,(h-y)*.25);
  const section=(u,i)=>{
    const z=i===0?0:chip;
    return [circle(u,y,r),circle(u,h-d+z,r+.006),
      circle(u,h+z,r-d),circle(u,h+z,t+d),circle(u,h-d+z,t-.003),circle(u,y,t)];
  };
  const p=section(a,0),q=section(b,1);
  for(let i=0;i<5;i++){
    const art=i===0||i===4?rock:[48,9,98,53];
    g.face(p[i],q[i],q[i+1],p[i+1],col,art,i===4 ? .62 : .83);
  }
  for(const [end,back] of [[p,1],[q,-1]]){
    const pt=i=>end[back>0?i:5-i];
    g.face(pt(0),pt(1),pt(4),pt(5),col,rock,.7);
    g.face(pt(1),pt(2),pt(3),pt(4),col,rock,.78);
  }
}

export function pail(g,colour=white,full=false,scale=1){
  const s=scale,orange=colour!==white;
  const banding=orange?0x973811:0x39413d;
  const rows=[
    [-.009,.119,banding],[.013,.124,colour],[.035,.121,colour],
    [.22,.148,colour],[.237,.152,colour],[.244,.151,banding],
    [.249,.149,colour],[.307,.158,colour],[.309,.169,colour],
    [.326,.17,colour],[.333,.153,banding],[.022,.112]
  ];
  band(g,14,rows.map(([h,r,c])=>[h*s,r*s,c,c===white?tin:null]),0x373833);
  if(full)band(g,14,[[.25*s,.139*s]],0xcee9f0,water);
  const hinge=orange?0xf69334:0x969692;
  for(const d of [-1,1]){
    g.box(.158*d*s,.292*s,0,.034*s,.058*s,.042*s,hinge);
    g.box(.176*d*s,.29*s,0,.013*s,.019*s,.021*s,banding);
  }
  for(let j=0;j<10;j++){
    const p=i=>{
      const a=i*PI/10;
      return [.177*s*cos(a),(.291+.182*sin(a))*s,.027*s*sin(a)];
    };
    rod(g,p(j),p(j+1),.005*s,orange?0xd25c14:0x59534a);
  }
  rod(g,[-.055*s,.467*s,.026*s],[.055*s,.467*s,.026*s],.013*s,banding);
}

// Loose rings terminate in a length crossing the rim. The rope does
// not end in midair and the slack hangs inside the opening.
export function coil(g,len=3){
  for(let j=0;j<len;j++){
    const r=.13+.016*j;
    band(g,18,[[0,r,0x5d4526],[.015,r+.008,white,cord],
      [.031,r,0xb3894b],[.023,r-.008,0x7c5736],[.002,r-.008]]);
  }
  for(let j=0;j<8;j++){
    const f=i=>[-.156+.034*i,.036-.002*i,.012*sin(i*1.65)];
    rod(g,f(j),f(j+1),.011,0xc59655);
  }
}
