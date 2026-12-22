// The shared gym is a single double-height space across levels 30 and
// 31. Keep an uninterrupted walking aisle between the two end lobbies.
import { soffit } from './yeouido-facades.mjs';

const ivory=0xe7e4dc,silver=0xacc1c9,blue=0x2d506e,steel=0x60727d;
const oak=0xc69869,dark=0x25323c,mat=0x40444b;
const tidy=n=>+n.toFixed(3);

// White diagonal bracing viewed from both inside and outside. Leave the
// glass single-sided so the view out does not acquire a second tint.
function panes(kit,side,y,ceiling){
  const {p,surface,cap,extrusion:rib,length:l}=side;
  kit.pane([p(0,y+.18),p(0,ceiling-.19),p(l,ceiling-.19),p(l,y+.18)],0x457fa7);
  surface(0,l,y-.84,y+.26,.03,blue);
  surface(l,0,y,y+.26,-.12,steel);
  surface(0,l,ceiling-.24,ceiling+.86,.03,steel);
  surface(l,0,ceiling-.24,ceiling,-.12,ivory);
  cap(0,l,y+.26,-.125,.04,ivory);
  cap(0,l,ceiling-.24,.04,-.125,ivory);
  rib(0,l,y-.84,y-.44,-.12,.2,dark,silver);
  rib(0,l,ceiling+.41,ceiling+.86,-.12,.19,blue,silver);
  surface(0,l,y-.34,y-.25,.063,kit.uv('liner'));
  const brace=(a,b,d)=>{
    const lo=y+.155,hi=ceiling-.154;
    const q=(u,h)=>[p(u-.144,h,d),p(u+.144,h,d),p(u+.144,h,d-.155),p(u-.144,h,d-.155)];
    const lower=q(a,lo),upper=q(b,hi);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      kit.face([lower[i],upper[i],upper[j],lower[j]],ivory);
    }
  };
  for(let i=0;i<=12;i++){
    const t=i*l/12;
    rib(t-.043,t+.043,y+.22,ceiling-.21,-.07,.06,silver);
    surface(t+.043,t-.043,y+.22,ceiling-.21,-.075,steel);
    if(i%3===0&&i<12){
      brace(t,t+l/4,-.079);
      brace(t+l/4,t,-.24);
    }
  }
  for(const h of [y+1.11,y+3.07,ceiling-.24]){
    rib(0,l,h-.074,h+.074,-.431,-.049,ivory,silver);
    surface(l,0,h-.074,h+.074,-.435,ivory);
  }
  cap(0,l,ceiling-.068,-.52,-.82,kit.uv('light'));
}

function foyer(kit,A,B,y,ceiling,name){
  const wall=kit.strip(A,B);
  const {length:l,surface,extrusion:rib,cap}=wall;
  const t=l/2,d=.57;
  surface(0,l,y,ceiling,d,oak);
  for(let j=1;j<6;j++)surface(l*j/6-.014,l*j/6+.014,y,ceiling,d+.02,0x836951);
  rib(0,l,y,y+.16,d,d+.047,dark);
  rib(t-1.26,t+1.26,y,y+2.98,d,d+.08,dark,silver);
  for(const dir of [-1,1]){
    const mid=t+dir*.58;
    surface(mid-.561,mid+.561,y+.04,y+2.82,d+.1,silver);
    surface(mid-.421,mid+.421,y+.82,y+2.44,d+.12,kit.uv('reveal',.1,.49));
    const x=mid-.414*dir;
    rib(x-.035,x+.035,y+.86,y+1.54,d+.12,d+.22,steel);
  }
  kit.nameplate(wall,t,y+3.35,d+.17,.98,name);
  cap(.12,l-.12,ceiling-.086,d,d+.36,kit.uv('light'));
}

// Low console, rails and belt. Reserve their floor area in collision
// without blocking the view out at standing eye height.
function equipment(kit,coll,y){
  const {block,roof,rect,face}=kit;
  const bay=(a,b,c,d,h)=>coll.push({pts:rect(a,b,c,d),low:y,h:tidy(y+h),lift:false});
  for(const z of [-.22,1.31,2.84,4.37,5.9,7.43,8.96,10.49]){
    const a=z-.456,b=z+.456;
    block(-2.95,-1.06,a,b,y,y+.17,steel,dark);
    roof(rect(-2.56,-1.12,a+.099,b-.099),y+.192,mat);
    for(const k of [a+.057,b-.057]){
      block(-2.68,-2.593,k-.041,k+.041,y+.17,y+1.13,silver);
      block(-2.72,-1.86,k-.041,k+.041,y+.98,y+1.048,dark);
      block(-2.94,-1.06,k-.043,k+.043,y+.17,y+.22,silver);
    }
    block(-2.781,-2.48,z-.436,z+.436,y+1.1,y+1.3,dark,steel);
    face([[-2.46,y+1.13,z-.26],[-2.46,y+1.25,z-.26],
      [-2.46,y+1.25,z+.26],[-2.46,y+1.13,z+.26]],kit.uv('liner'));
    for(const v of [z-.32,z+.32])face([[-2.46,y+1.155,v-.025],[-2.46,y+1.21,v-.025],
      [-2.46,y+1.21,v+.025],[-2.46,y+1.155,v+.025]],v<z?0x42ca91:0xf15c48);
    bay(-2.95,-1.06,tidy(a),tidy(b),1.3);
  }
  for(const z of [.65,3.19,8.62,11.16]){
    for(const k of [z-.61,z+.61])block(.56,1.12,k-.072,k+.072,y,y+.386,steel);
    block(.52,1.16,z-.884,z+.884,y+.386,y+.54,ivory);
    bay(.52,1.16,tidy(z-.884),tidy(z+.884),.54);
  }
}

export function skyGym(kit,site,coll,far,walls){
  const y=site.landings[2][3],bottom=tidy(y-.84),ceiling=tidy(y+5.94),top=tidy(y+6.8);
  const a=-3.52,b=1.65,c=-3.6,d=14.4;
  const {rect,roof,strip,face}=kit;
  const plan=rect(a,b,c,d);
  soffit(kit,plan,bottom,blue);
  roof(plan,y,oak);
  soffit(kit,plan,ceiling,ivory);
  roof(plan,top,steel);
  coll.push({pts:plan,low:bottom,h:y,lift:2},{pts:plan,low:ceiling,h:top,lift:false});
  for(const pts of [rect(a,a+.41,c,d),rect(b-.41,b,c,d),rect(a,b,c,c+.7),rect(a,b,d-.7,d)])
    coll.push({pts,low:y,h:ceiling,lift:false});
  panes(kit,strip([b,c],[b,d]),y,ceiling);
  panes(kit,strip([a,d],[a,c]),y,ceiling);
  foyer(kit,[b,c],[a,c],y,ceiling,'A');
  foyer(kit,[a,d],[b,d],y,ceiling,'B');
  for(let i=1;i<20;i++){
    const u=a+(b-a)*i/20;
    roof(rect(u-.008,u+.008,c,d),y+.009,0x997558);
  }
  for(let j=1;j<9;j++)for(const x of [-2.19,.34]){
    const z=c+(d-c)*j/9;
    face([[x-.106,ceiling-.02,z-.106],[x+.106,ceiling-.02,z-.106],
      [x+.106,ceiling-.02,z+.106],[x-.106,ceiling-.02,z+.106]],kit.uv('light'));
  }
  roof(rect(-3.11,-.89,c+1.46,d-1.46),y+.021,dark);
  equipment(kit,coll,y);
  far.push([a,b,c,d,bottom,top,blue]);
  walls.push(0);
}
