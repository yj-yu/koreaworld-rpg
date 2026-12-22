// Eastern offices. The glass tower has a folded perimeter and projecting
// eaves. On the other side of the lane, curved bands of stone turn the
// corner of both long office wings.
import { grid } from './saemunan-glass.mjs';

const {round,max,PI,cos,sin}=Math;
const silver=0xa2b2b9,steel=0x73838d,soot=0x374752,metal=0x857664;
const sandstone=0xc5af97,shade=0x9b836e,pale=0xdecbb5;

function eaves(k,x,z){
  const y=k.site.roof;
  const [a,b]=x<0?[-22.74,-13.33]:[9.5,22.94];
  const [l,r]=z<0?[-11.11,-2.81]:[2.86,11.91];
  if(x>0&&z>0)return;
  k.shed([a+.32,b-.32,l+.31,r-.31],y,y+1.94);
  for(let i=0;i<4;i++){
    const u=x<0?a:b;
    const Z=z<0?l:r;
    const d=i*.23+.68;
    const U=u+x*d,V=Z+z*d;
    const h=y+1.94+.24*i;
    k.box([x<0?U:a,x<0?b:U,z<0?V:l,z<0?r:V],h,h+.24,metal,silver);
  }
}

export function sTower(k){
  const {base,roof:y,floors}=k.site;
  const plan=[[-22.76,-11.24],[-2.21,-11.24],[-2.21,-9.83],[2.34,-9.83],
    [2.34,-11.24],[23.06,-11.24],[23.06,-1.26],[21.64,-1.26],
    [21.64,1.43],[23.06,1.43],[23.06,11.98],[-22.76,11.98],
    [-22.76,1.61],[-21.41,1.61],[-21.41,-1.42],[-22.76,-1.42]];
  const rows=floors-2;
  k.proxy([-22.76,23.06,-11.24,11.98],base,y,0x56727a);
  for(const [i,w] of k.tier(plan,base,y,0x576967).entries()){
    const {length:l,extrusion:rib,surface}=w;
    if(l<1.6)surface(0,l,base,y,0,soot);
    else{
      const bays=max(1,round(l/1.72));
      grid(k,w,0,l,base,y,rows,bays,i,0);
      if(l>6)for(let j=1;j<rows;j++){
        const a=base+j*(y-base)/rows;
        surface(0,l,a-.085,a+.1,.031,steel);
        w.cap(0,l,a+.1,0,.131,silver);
      }
      for(let j=0;j<=bays;j++){
        const u=l*j/bays;
        const end=j===0||j===bays,d=end?.22:.06;
        rib(u-d,u+d,base,y,-.032,end?.41:.122,end?silver:steel,silver,soot);
      }
      if(i===2||i===7||i===13){
        for(const u of [.16,l-.16]){
          surface(u-.04,u+.04,base,y,.46,k.uv('liner'));
        }
      }
    }
    rib(0,l,y-.46,y,-.043,.19,steel,silver);
    k.edge(w,0,l,y,.63);
  }
  for(const x of [-1,1])for(const z of [-1,1])eaves(k,x,z);
}

function ribbon(){
  const p=[];
  function turn(x,z,q){
    for(let i=0;i<=6;i++){
      const a=(q+i/6)*PI/2;
      p.push([x+2.68*cos(a),z+2.68*sin(a)]);
    }
  }
  // The recess on the short side belongs to the roof as well.
  turn(-27.42,-13.67,2);
  turn(24.88,-13.67,3);
  p.push([27.56,-3.23],[25.44,-3.23],[25.44,4.26],[27.56,4.26]);
  turn(24.88,14.01,0);
  turn(-27.42,14.01,1);
  p.push([-30.1,3.22],[-27.72,3.22],[-27.72,-3.32],[-30.1,-3.32]);
  return p;
}

export function officia(k){
  const {base,roof:y,floors}=k.site;
  const rows=floors-2,dy=(y-base)/rows;
  k.proxy([-29.97,27.27,-16.25,16.52],base,y,sandstone);
  for(const [i,w] of k.tier(ribbon(),base,y,0x5b706f).entries()){
    const {length:l,surface,cap,extrusion:rib}=w;
    const curve=l<1;
    const recess=[14,15,16,32,33,34].includes(i);
    const n=max(1,round(l/2.02));
    if(recess){
      surface(0,l,base,y,0,shade);
      if(l>3)grid(k,w,.14,l-.14,base,y,rows,n,i,.042);
      rib(0,l,y-.7,y,-.06,.092,shade,sandstone);
    }else{
      grid(k,w,0,l,base,y,rows,n,i%4,0);
      if(!curve)for(let j=1;j<n;j++){
        const u=j*l/n;
        surface(u-.035,u+.035,base,y,.026,shade);
      }
      for(let j=0;j<rows;j++){
        const a=base+j*dy;
        // The stone ribbon is continuous around the curve. The top
        // edge projects just far enough to reveal the thin stone sill.
        surface(0,l,a,a+dy*.253,.064,sandstone);
        surface(0,l,a+dy*.253,a+dy*.302,.082,shade);
        cap(0,l,a+dy*.302,.008,.091,pale);
      }
      rib(0,l,y-.95,y,-.04,.124,sandstone,pale,shade);
    }
    k.edge(w,0,l,y,.81);
  }
}
