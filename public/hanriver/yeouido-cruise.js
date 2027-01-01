import { aside } from '../lib/aside.js';
import { block, tube, shapes, surfaceData, paint, pack, packedMesh } from './yeouido-primitives.js';
import { figure } from './yeouido-figure.js';
import {createShow} from './cruise-show.js';
import {createRide,rows,seats} from './cruise-ride.js';
// Yeouido, OpenStreetMap contributors (ODbL) ways 394095873, 394095887,
// 851459961. Terminal numbers follow https://ileadon.com/About/TerminalInfo.aspx
// Dimensions, local sightseeing circuit and departure intervals are estimates.
// Local X runs downstream-to-upstream along the dock, Z points to shore.
const white=0xf6f5ed,navy=0x152d43,teal=0x11647a,brass=0xd39b47,wood=0x98613e;
const metal=0x9daeb5,black=0x16232c,red=0xbf3531,orange=0xf16728;
const water=3.55,TAU=2*Math.PI;
const {cos,sin}=Math;
const docks=[
  {x:-3438,z:4606,a:-.80,width:50,depth:29,reach:33,landing:8.12},
  {x:-3492,z:4509,a:-.82,width:38,depth:34,reach:60,landing:7.57}
];
function mapPoint({x,z,a},u,v){return [x+cos(a)*u+sin(a)*v,z-sin(a)*u+cos(a)*v];}

// A closed tangent-continuous route in metres relative to terminal 2.
// Keep clear of the ferry terminal, the bridge and the midstream bus lane.
const arcs=[
  [[0,-23],[71,-23],[119,-76],[152,-123]],
  [[152,-123],[185,-170],[163,-219],[79,-219]],
  [[79,-219],[-5,-219],[-211,-229],[-318,-199]],
  [[-318,-199],[-425,-169],[-410,-82],[-310,-58]],
  [[-310,-58],[-210,-34],[-71,-23],[0,-23]]
];
const path=[];
let length=0;
for(const [a,b,c,d] of arcs)for(let i=path.length?1:0;i<=100;i++){
  const t=i/100,r=1-t;
  const at=j=>r*r*r*a[j]+3*r*r*t*b[j]+3*r*t*t*c[j]+t*t*t*d[j];
  const [x,z]=mapPoint(docks[1],at(0),at(1)),prev=path.at(-1);
  if(prev)length+=Math.hypot(x-prev.x,z-prev.z);
  path.push({x,z,s:length});
}
function along(s){
  s=(s%length+length)%length;
  let lo=0,hi=path.length-1;
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(path[mid].s<=s)lo=mid;else hi=mid;
  }
  const a=path[lo],b=path[hi],u=(s-a.s)/(b.s-a.s);
  return [a.x+(b.x-a.x)*u,a.z+(b.z-a.z)*u];
}
const speed=4.6,ramp=19,travel=length/speed+ramp;
export const circuitSeconds=travel+24;
export function cruisePose(time){
  const t=time%circuitSeconds;
  let s=length,v=0;
  if(t<travel){
    const q=Math.min(t,travel-t);
    v=speed*Math.min(1,q/ramp);
    const d=q<ramp?q*v*.5:speed*(q-ramp*.5);
    s=t<travel*.5?d:length-d;
  }
  const [x,z]=along(s),[a,b]=along(s-2),[c,d]=along(s+2);
  return {x,z,yaw:Math.atan2(b-d,c-a),v,s};
}

// Small stroke alphabet keeps the nameboards sharp without external textures.
const glyph={
  A:'064086 2464',F:'060080 0363',C:'80000686',D:'06006082846606',E:'80000686 0363',
  I:'0080 4046 0686',L:'000686',N:'06008680',R:'06006082836303 4386',
  S:'800003838606',U:'00068680',Q:'0080860600 5487',T:'0080 4046',
  M:'0600448086',1:'214046 1686',2:'008083030686','-':'2363'
};
function detail(g,{block,tube,shapes}){
  const box=(...v)=>block(g,...v);
  const rod=(a,b,r,c=metal,n=7)=>tube(g,a,b,r,r,c,[0,0],n);
  const {oval}=shapes(g);
  function letters(str,x,y,z,h,color=white,side=1){
    const sx=h*.099,sy=h/6;
    for(let i=0;i<str.length;i++){
      const ox=(i-str.length/2)*1.22*h+.21*h;
      for(const seq of (glyph[str[i]]||'').split(' ')){
        const p=j=>[x+side*(ox+seq[j]*sx),y+h/2-seq[j+1]*sy,z];
        for(let j=2;j<seq.length;j+=2)rod(p(j-2),p(j),.069*h,color,6);
      }
    }
  }
  function railing(a,b,h=1.02,c=white){
    const n=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/1.62);
    const p=(i,y)=>a.map((v,k)=>v+(b[k]-v)*i/n+(k===1?y:0));
    for(let i=0;i<=n;i++)rod(p(i,0),p(i,h),.037,c);
    for(const y of [.34,.63,1])rod(p(0,y*h),p(n,y*h),y===1?.054:.021,y===1?wood:c);
  }
  function buoy(x,y,z,r=.39){
    const p=i=>[x+r*cos(i*TAU/24),y+r*sin(i*TAU/24),z];
    for(let i=0;i<24;i++)rod(p(i),p(i+1),r*.213,i%6<2?white:orange);
  }
  function cabin(x,y,z,w,h,d,trim,open=false){
    // Rounded curtain wall with individual panes, sill strips and window mullions.
    const rx=w/2,rz=d/2,R=Math.min(2,rz*.49),pts=[];
    for(let i=0;i<4;i++){
      const xx=x+(i===0||i===3?1:-1)*(rx-R),zz=z+(i<2?1:-1)*(rz-R);
      for(let j=0;j<=7;j++){
        const a=(i+j/7)*TAU/4;
        pts.push([xx+R*cos(a),zz+R*sin(a)]);
      }
    }
    const at=(i,h)=>[pts[i][0],y+h,pts[i][1]];
    for(const [i,[u,v]] of pts.entries()){
      const j=(i+1)%pts.length,[U,V]=pts[j];
      const n=Math.ceil(Math.hypot(U-u,V-v)/2.18);
      const p=(k,H)=>[u+(U-u)*k/n,y+H,v+(V-v)*k/n];
      for(const [a,b,c] of [[0,.54,white],[.54,.66,trim],[h-.56,h-.4,navy],[h-.4,h,white]])
        g.face([at(i,a),at(j,a),at(j,b),at(i,b)],c);
      for(let k=0;k<n;k++){
        if(!open)g.face([p(k,.66),p(k+1,.66),p(k+1,h-.56),p(k,h-.56)],k%3===1?0x274258:0x31536a);
        rod(p(k,.6),p(k,h-.47),.054,white);
        rod(p(k,h-.93),p(k+1,h-.93),.027,metal);
      }
    }
    if(!open)g.face(pts.map((_,i)=>at(i,h)),white);
  }
  function anchor(x,y,z,r){
    rod([x,y+r*.51,z],[x,y-r*.7,z],r*.063,brass);
    rod([x-r*.35,y+r*.235,z],[x+r*.35,y+r*.235,z],r*.057,brass);
    for(let i=0;i<20;i++){
      const p=k=>[x+r*.174*cos(k*TAU/20),y+r*(.678+.174*sin(k*TAU/20)),z];
      const q=k=>[x+r*.66*sin(k*.136-1.36),y-r*(.18+.57*cos(k*.136-1.36)),z];
      rod(p(i),p(i+1),r*.05,brass);rod(q(i),q(i+1),r*.06,brass);
    }
  }
  return {box,rod,oval,letters,railing,buoy,cabin,anchor};
}

function terminal(g,k,tools){
  const {box,rod,oval,letters,railing,buoy,cabin,anchor}=detail(g,tools);
  const {width:w,depth:d,reach,landing}=docks[k],edge=d/2,half=w/2;
  box(0,.36,0,w,1.36,d,navy);
  box(0,1.08,0,w+.12,.19,d+.13,metal);
  for(let i=0;i<80;i++)box(w*((i+.5)/80-.5),1.21,0,w/80-.012,.1,d,i%3?0x9b7658:0xaa8461);
  for(const side of [-1,1]){
    for(let i=-4;i<=4;i++){
      const x=i*w/9;
      box(x,.66,side*(edge+.13),.66,1.22,.29,black);
      rod([x,1.28,side*(edge-.54)],[x,1.64,side*(edge-.54)],.114,navy);
      rod([x-.23,1.6,side*(edge-.54)],[x+.23,1.6,side*(edge-.54)],.081,navy);
    }
    railing([side*(half-.26),1.27,-edge+.18],[side*(half-.26),1.27,edge-.18]);
    railing([side*(half-.26),1.27,edge-.22],[side*5.1,1.27,edge-.22]);
    railing([side*(half-.26),1.27,-edge+.22],[side*3.3,1.27,-edge+.22]);
  }
  const width=w-4.4;
  cabin(0,1.25,-2.1,width,3.67,d-10,teal);
  cabin(0,4.92,-2.5,width-1.6,3.85,d-11,brass);
  const front=edge-8;
  // Rooftop safety rail and an open pergola on the lounge end.
  for(const side of [-1,1]){
    for(let j=0;j<4;j++){
      const u=(width/2-4.2)*side;
      rod([u,8.79,-5+j*2],[u,10.69,-5+j*2],.062,white);
      rod([u-2.3,10.69,-5+j*2],[u+2.3,10.69,-5+j*2],.084,white);
    }
    for(let j=-4;j<=4;j++)box((width/2-4.2)*side+j*.518,10.79,-2,.32,.109,6.62,wood);
    const z=side===1?front:-edge+3;
    box(0,8.97,z,22.8,1.76,.32,navy);
    letters('E LAND CRUISE',0,8.98,z+side*.21,1.08,white,side);
    anchor(-9.7*side,9,z+side*.27,.92);
    box(0,9.89,z,22.9,.098,.37,brass);
    railing([-half+4,8.8,z-side*.8],[half-4,8.8,z-side*.8]);
    for(const s of [-1,1]){
      box(s*10.7,4.92,z+side*.98,8.34,1.09,.17,teal);
      letters(k?'QUEENS':'CAFE',s*10.7,4.92,z+side*1.11,.69,white,side);
    }
  }
  for(const s of [-1,1]){
    for(let j=0;j<3;j++)box(s*(2.65+3.25*j),9.34,-2,2.41,1.14,2.11,0xc0ced1);
    box(s*2.58,2.67,front+1.26,.24,2.86,.32,white);
    box(s*1.18,2.75,front+1.166,2.29,2.93,.165,0x1b3542);
    box(s*.24,2.59,front+1.281,.057,.72,.08,brass);
    buoy(s*4.46,2.65,front+1.26);
    for(let i=0;i<3;i++){
      const x=s*(7.35+i*4.07);
      box(x,2.04,edge-3.48,2.1,.1,1.06,0x407d99);
      rod([x,1.21,edge-3.48],[x,4.08,edge-3.48],.056,metal);
      tubeCone(x,edge-3.48);
      for(const q of [-1,1]){
        box(x,1.69,edge-3.48+q*.83,2.18,.12,.36,teal);
        for(const r of [-1,1])box(x+.71*r,1.48,edge-3.48+q*.83,.078,.49,.19,metal);
      }
    }
    for(let j=0;j<3;j++){
      const x=s*(4.98+j*5.4);
      rod([x,1.25,edge-.58],[x,4.78,edge-.58],.059,navy);
      const bulb=i=>[x-s*i*.54,4.72-.62*sin(Math.PI*i/10),edge-.58];
      if(j)for(let i=0;i<10;i++){
        rod(bulb(i),bulb(i+1),.014,black);
        oval(bulb(i),.064,.096,.064,0xffce70);
      }
    }
  }
  function tubeCone(x,z){
    tools.tube(g,[x,2.41,z],[x,4.21,z],.263,.03,k?white:0x2d83a3,[0,0],12);
  }
  box(0,4.31,front+1.85,7.4,.24,2.15,metal);
  // Split pedestrian gangways from the mapped pontoon to the sloping shore.
  const y=v=>1.27+(landing-water-1.27)*(v-edge)/(reach-edge);
  for(const s of [-1,1]){
    const x=s*(k?2.23:1.32),b=k?1.94:1.19;
    const p=(u,h,v)=>[x+u,y(v)+h,v];
    box(0,-.148,(reach+edge)/2,b*2,.29,reach-edge,0x8f795f,p);
    for(const side of [-1,1])railing(p(side*b,0,edge),p(side*b,0,reach),1.17,metal);
    for(let i=edge;i<reach;i+=.71)box(0,.015,i,2*b,.033,.039,0x635443,p);
    for(let i=edge+1;i<reach;i+=4.1)oval(p(s*(b+.31),-y(i)+.08,i),.32,.34,.54,0xf0ab24);
  }
  // Quay, timber apron and safety posts above the sloping bank.
  const top=landing-water+.19;
  for(let i=-15;i<=15;i++){
    const u=1.36*i;
    if(Math.abs(u)<5.2)continue;
    box(u,top/2-.41,reach+.38,1.359,top+.77,9.34,0x959795);
    box(u,top,reach+.38,1.356,.14,9.39,0xc2b8a4);
    box(u,top-.27,reach-4.325,1.348,.172,.13,i%2?brass:navy);
  }
  for(const s of [-1,1]){
    railing([s*5,top,reach-4.05],[s*20.84,top,reach-4.05],1.1,navy);
    for(let j=0;j<3;j++){
      const u=s*(6.8+6.2*j);
      rod([u,top,reach-3.8],[u,top+3.3,reach-3.8],.071,navy);
      oval([u,top+3.33,reach-3.8],.228,.238,.228,0xffe3a3,[0,0],10);
      box(u,top+.49,reach-2.47,2.96,.143,.53,wood);
      for(const q of [-1,1])box(u+q,top+.26,reach-2.47,.103,.48,.424,navy);
    }
  }
  const v=reach-1.4,b=y(v),x=5.17;
  rod([x,b-3,v],[x,b+4.3,v],.106,navy);
  box(x,b+3.52,v,2.65,2.69,.18,teal);
  letters(String(k+1),x,b+3.52,v+.142,1.77);
  box(x,b+1.74,v,4.82,.752,.18,navy);
  letters('TERMINAL',x,b+1.74,v+.137,.462);
}

// Window dining and a bow performance area inspired by E Cruise coverage
// (mk.co.kr/news/culture/11275867). Layout and finishes fit this game hull.
function salon(g,tools){
  const {box,rod,oval}=detail(g,tools);
  const plum=0x6f2033,gold=0xd9a454,walnut=0x74432f;
  // Flush timber stage and pleated acoustic curtain.
  box(9.74,1.776,0,3.32,.212,5.6,walnut);
  for(let j=-13;j<=13;j++)box(9.72,1.897,j*.201,3.26,.03,.196,j%3?0xad774e:0xb98254);
  box(8.063,1.843,0,.04,.06,5.63,gold);
  for(let j=-18;j<=18;j++){
    const z=j*.149;
    rod([10.91+.046*cos(j*2),1.89,z],[10.89,4.58,z],.116,j%3?plum:0x912d3e,10);
  }
  box(10.7,3.55,0,.107,1.286,3.55,navy);
  for(const s of [-1,1])box(10.629,3.55+s*.596,0,.06,.039,3.48,gold);
  // Lit waveform inset and brass trim.
  for(let j=-19;j<=19;j++){
    const h=.08+.77*Math.abs(sin(j*.49)*cos(j*.181));
    box(10.619,3.56,j*.08,.033,h,.037,j%3?gold:white);
  }
  for(const s of [-1,1]){
    const z=2.28*s;
    box(8.86,2.514,z,.693,1.19,.724,black);
    for(const h of [2.29,2.84]){
      rod([8.49,h,z],[8.52,h,z],.208,metal,18);
      oval([8.48,h,z],.046,.184,.184,navy,[0,0],18);
    }
    rod([8.33,1.91,z*.71],[8.33,4.49,z*.71],.035,brass);
  }
  rod([8.32,4.46,-2.72],[8.32,4.46,2.72],.061,black);
  for(let j=-4;j<=4;j++){
    const z=j*.54;
    rod([8.32,4.45,z],[8.49,4.21,z],.107,black);
    oval([8.49,4.204,z],.104,.061,.103,j%2?0xffdea3:0x75c4f5);
  }
  // Keyboard with X stand, stool, boom mic and music stand.
  box(9.21,2.78,-.65,.476,.119,1.53,black);
  for(const s of [-1,1])rod([9.2,1.92,-.65+s*.63],[9.2,2.73,-.65-s*.63],.039,black);
  for(let j=0;j<35;j++){
    const z=-1.35+j*.041;
    box(9.29,2.854,z,.236,.028,.039,white);
    if(![2,6].includes(j%7))box(9.23,2.882,z+.02,.113,.033,.021,black);
  }
  box(9.86,2.43,-.65,.415,.107,.65,black);
  rod([9.86,1.91,-.65],[9.86,2.43,-.65],.056,black);
  rod([8.62,1.92,.33],[8.62,3.34,.33],.02,black);
  rod([8.62,3.29,.33],[8.91,3.42,.34],.025,metal);
  oval([8.94,3.43,.34],.083,.05,.05,black);
  box(9.28,3.09,1.02,.06,.41,.56,navy);
  rod([9.28,1.91,1.02],[9.28,3,1.02],.032,black);
  // Snack kiosk facing the aisle, open shelves, bottles and register.
  box(3.2,2.83,3.21,2.61,2.31,.2,walnut);
  for(let j=0;j<3;j++){
    const y=2.74+j*.394;
    box(3.2,y,3.01,2.6,.054,.42,brass);
    for(let i=0;i<14;i++){
      const x=2.09+i*.167,c=[0xb73d32,0x488c76,0xe4a23d,0x4f88b1][(j+Math.floor(i/4))%4];
      rod([x,y+.03,2.91],[x,y+.242,2.91],.06,c);
      rod([x,y+.106,2.91],[x,y+.172,2.91],.062,white);
      rod([x,y+.242,2.91],[x,y+.285,2.91],.031,metal);
    }
  }
  box(3.2,2.14,1.76,2.59,.94,.74,walnut);
  for(let i=0;i<21;i++)box(2+i*.12,2.14,1.37,.071,.904,.052,wood);
  box(3.2,2.65,1.76,2.73,.09,.91,white);
  box(3.98,2.87,1.65,.5,.37,.114,navy);
  box(3.98,2.89,1.581,.432,.253,.021,0x81aeb8);
  box(3.2,4.051,2.11,2.83,.382,1.95,teal);
  box(3.2,3.861,1.129,2.83,.032,.064,gold);
  detail(g,tools).letters('CAFE',3.2,4.063,1.111,.251,white,-1);
  for(let i=0;i<6;i++)box(2.21+i*.176,2.83,1.59,.159,.274,.163,i%2?gold:orange);
  // Cove lighting, ceiling strips and pendant lamps above window tables.
  for(const s of [-1,1]){
    box(-1.23,4.42,s*3.24,22,.066,.073,0xffde99);
    for(const u of rows){
      if(s===1&&u===3.2)continue;
      const z=s*2.11;
      rod([u,4.57,z],[u,3.94,z],.016,brass);
      tools.tube(g,[u,3.88,z],[u,4.04,z],.215,.072,gold,[0,0],16);
      oval([u,3.857,z],.126,.123,.126,0xffeaba,[0,0],12);
      for(const sign of [-1,1]){
        const x=u+sign*.262;
        for(const d of [-.214,.208])box(x,2.509,z+d,.266,.015,.022,metal);
        oval([x,2.536,z],.123,.028,.135,sign<0?0xd19349:0x76a350);
        box(u+sign*.887,2.61,z,.193,.098,1.334,0xa8865c);
      }
      rod([u,2.502,z-.234],[u,2.684,z-.234],.05,teal);
      for(let j=-1;j<=1;j++){
        const tip=[u+j*.084,2.82+cos(j*2)*.064,z-.234];
        rod([u,2.666,z-.234],tip,.008,0x538045);
        oval(tip,.044,.033,.044,j?white:orange);
      }
    }
  }
}

function passengers(g,tools){
  let style=0;
  for(const seat of seats.filter(q=>q.occupied)){
    const {x,z,yaw,area}=seat;
    const transform=([u,h,v])=>[x+u*cos(yaw)+v*sin(yaw),h+(area==='deck'?4.845:1.67),z-u*sin(yaw)+v*cos(yaw)];
    tools.figure({rings:(r,c,t)=>g.rings(r.map(row=>row.map(transform)),c,t)},style++%6,'chair');
  }
}

// Walkers use a ship-local path. Swing each leg from the hip and counter-swing
// the arms, leaving the head and torso rigid. No geometry rebuilt per frame.
function strolling(T,scene,tools,ship,deck){
  const mesh=tools.batch(T,scene,deck?'deck-walker':'cabin-walker',g=>tools.figure(g,deck?2:1,false));
  const pos=mesh.geometry.attributes.position,base=pos.array.slice();
  const local=new T.Matrix4();
  mesh.matrixAutoUpdate=false;
  mesh.frustumCulled=false;
  function update(t,visible,player){
    mesh.visible=visible;
    if(!visible)return;
    const period=deck?27:24;
    const phase=TAU*(t/period+(deck?.31:.68));
    const x=(deck?-4.5:1.55)+(deck?6.31:5.91)*cos(phase),speed=-sin(phase);
    const direction=Math.atan2(speed,.068*cos(phase));
    const step=sin(t*6.17)*Math.min(1,Math.abs(speed)*1.42);
    const z=deck?3.182:-.56;
    // Fade out of the first-person near plane when paths cross.
    const y=(deck?4.845:1.67)+.022*step*step;
    local.makeRotationY(direction).setPosition(x,y,z);
    mesh.matrix.multiplyMatrices(ship.matrixWorld,local);
    mesh.matrixWorldNeedsUpdate=true;
    const e=mesh.matrix.elements;
    if(Math.hypot(e[12]-player.x,e[13]-player.y,e[14]-player.z)<.61){mesh.visible=false;return;}
    for(let i=0;i<base.length;i+=3){
      const u=base[i],h=base[i+1],d=base[i+2],arm=Math.abs(u)>.186&&h>.81;
      if(!arm&&h>.837)continue;
      const a=step*Math.sign(u)*(arm?.248:-.321),pivot=arm?1.36:.86;
      pos.array[i+1]=pivot+(h-pivot)*cos(a)-d*sin(a);
      pos.array[i+2]=(h-pivot)*sin(a)+d*cos(a);
    }
    pos.needsUpdate=true;
  }
  return {mesh,update};
}


function vessel(g,tools,moored){
  const {box,rod,oval,letters,railing,buoy,cabin,anchor}=detail(g,tools);
  const accent=moored?teal:navy;
  const outline=[[-17,-3.1],[-16.55,-4],[-15,-4.53],[9,-4.53],[12,-4.25],[14.6,-3.5],[17,-2.33],[19,-.65],[19.34,0]];
  const rim=[...outline,...outline.slice(0,-1).reverse().map(([x,z])=>[x,-z])];
  const loop=(y,r)=>rim.map(([x,z])=>[x*r,y,z*r]);
  for(const [a,b,c] of [
    [[-.72,.907],[.118,.964],red],[[.118,.964],[.87,.994],accent],
    [[.87,.994],[1.36,1],white],[[1.36,1],[1.48,1.006],black],
    [[1.48,1.006],[1.66,1],white]
  ])g.rings([loop(...a),loop(...b)],c,[0,0]);
  g.face(loop(1.66,1),0xa98362);
  rim.forEach(([x,z],i)=>{
    const [X,Z]=rim[(i+1)%rim.length];
    if(Math.abs(X-x)>18) {
      railing([x,1.67,z],[Math.sign(x)*2.4,1.67,z]);
      railing([Math.sign(X)*2.4,1.67,Z],[X,1.67,Z]);
    }else railing([x,1.67,z],[X,1.67,Z]);
  });
  cabin(-1.2,1.67,0,25.9,3.06,7.24,accent,!moored);
  if(moored)box(-1.2,4.74,0,26.86,.21,8.46,white);
  else{
    salon(g,tools);
    // Open stairwell, 5 m run from the main aisle to the aft observation deck.
    for(const [x,w] of [[-12.815,3.63],[3.115,18.23]])box(x,4.74,0,w,.21,8.46,white);
    for(const side of [-1,1]){
      box(-8.5,4.74,side*2.565,5,.21,3.33,white);
      railing([-6,1.67,side*.87],[-11,4.845,side*.87]);
      railing([-11,4.845,side*.9],[-6,4.845,side*.9]);
      box(-1.2,4.45,side*3.42,22,.254,.175,wood);
      for(const x of rows){
        if(x===3.2&&side===1)continue;
        const z=side*2.11;
        box(x,2.425,z,1.04,.086,1.04,0xc79056);
        rod([x,1.67,z],[x,2.43,z],.074,metal);
        for(const s of [-1,1]){
          box(x+.794*s,1.93,z,.413,.51,1.325,accent);
          box(x+.968*s,2.357,z,.136,.77,1.325,teal);
          box(x+.79*s,2.184,z,.435,.088,1.317,0x51899a);
        }
        box(x,4.583,z,1.33,.073,.393,0xffdc97);
        box(x,2.49,z,.96,.015,.68,0xf2d499);
        for(const s of [-1,1]){
          oval([x+.26*s,2.512,z],.17,.018,.17,white,[0,0],12);
          rod([x+.24*s,2.51,z+.24],[x+.24*s,2.68,z+.24],.057,white);
        }
      }
    }
    railing([-6,4.845,-.9],[-6,4.845,.9]);
    for(let j=0;j<18;j++){
      const x=-6-(j+.5)*5/18,y=1.67+3.175*(j+1)/18;
      box(x,y-.097,0,5/18,.194,1.8,wood);
      box(x+.114,y+.008,0,.046,.016,1.8,brass);
    }
    // Glazed return doors and a green exit sign on the shore-facing side.
    for(const side of [-1,1]){
      box(side*1.12,3.11,3.5,.1,2.84,.114,navy);
      box(side*.058,2.93,3.5,.067,2.47,.114,metal);
      box(side*.206,2.86,3.413,.045,.58,.052,brass);
      for(let j=0;j<8;j++){
        const x=-11.6+j*2.97;
        box(x,4.54,side*3.19,2.92,.059,.073,brass);
        box(x,2.29,side*3.44,2.96,.092,.218,wood);
      }
    }
    box(0,4.219,3.4,1.86,.489,.09,0x147a51);
    letters('RETURN',0,4.21,3.322,.227,white,-1);
    for(let i=0;i<13;i++)box(-5.63+i*1.34,4.602,0,.068,.049,6.76,wood);
    box(.65,1.665,0,13.12,.009,1.73,0x35536b);
    for(const z of [-.8,.8])box(.65,1.674,z,13.12,.009,.039,brass);
  }
  cabin(8.04,4.82,0,6.47,2.51,5.92,accent);
  box(7.92,7.39,0,7.3,.144,6.57,white);
  for(const s of [-1,1]){
    box(-1.21,4.64,s*4.24,26.88,.33,.093,accent);
    box(-3.4,4.68,s*4.32,11.81,.946,.103,white);
    letters('E LAND CRUISE',-3.4,4.68,s*4.395,.62,navy,s);
    anchor(-3.4-5.31*s,4.68,s*4.415,.55);
    railing([-14.53,4.86,4.13*s],[12.14,4.86,4.13*s]);
    railing([12.14,4.86,4.13*s],[12.14,4.86,0]);
    railing([-14.53,4.86,4.13*s],[-14.53,4.86,1.04*s]);
    for(const x of [-12.1,1.51,10.41])buoy(x,5.49,4.22*s,.352);
    for(let i=moored?0:3;i<6;i++){
      const x=-12+i*2.44;
      for(const z of [1.3,2.43]){
        box(x,5.28,z*s,1.59,.128,.47,wood);
        box(x-.23,5.51,z*s,.12,.551,.47,wood);
        box(x,5.05,z*s,.34,.37,.28,metal);
      }
    }
    for(const x of [-11,-6.2,-1.4])rod([x,4.86,s*3.71],[x,7.51,s*3.71],.069,metal);
    for(let i=0;i<12;i++){
      const shade=j=>[-11.54+j*.91,7.59-.21*sin(Math.PI*(j%6)/6),s*3.81];
      const a=shade(i),b=shade(i+1);
      g.face([a,b,[b[0],b[1]+.27,0],[a[0],a[1]+.27,0]],moored?0x4a95ab:0xf1e1c6);
    }
    for(let j=0;j<7;j++){
      const x=-13.84+3.53*j;
      rod([x,1.14,4.54*s],[x,2.01,4.54*s],.052,navy);
      oval([x,.99,4.55*s],.21,.476,.18,black,[0,0],10);
    }
    oval([10,7.56,s*3],.119,.128,.107,s===1?0x23ac83:0xff4637);
  }
  for(let i=0;i<13;i++)box(-16.66+i*.19,1.72+i*.245,0,.24,.16,1.67,metal);
  for(const s of [-1,1])railing([-16.66,1.72,.85*s],[-14.38,4.82,.85*s]);
  rod([7,7.42,0],[7,10.31,0],.085,white);
  rod([7,8.91,-1.69],[7,8.91,1.69],.066,white);
  box(7.05,10.28,0,.27,.166,2.2,white);
  oval([5.87,7.89,0],.498,.501,.498,white,[0,0],14);
  for(const s of [-1,1])rod([7,9.9,0],[7,7.47,s*2.71],.016,navy);
  rod([-16.71,1.62,0],[-16.71,5.22,0],.047,metal);
  // Ensign on the stern. Both sides follow the same sloped cloth plane.
  const flag=(x,y,d=0)=>[-17.61+x,4.62+y+x*.104,.09-.1*x+d];
  g.face([flag(-.9,-.6),flag(.9,-.6),flag(.9,.6),flag(-.9,.6)],white);
  for(const side of [-1,1]){
    const half=(x,r,start,col,layer)=>{
      const at=a=>flag(x*.832+r*cos(a),-x*.555+r*sin(a),side*layer);
      g.face(Array.from({length:21},(_,i)=>at(start+i*Math.PI/20-.588)),col);
    };
    half(0,.3,0,0xcf2942,.008);half(0,.3,Math.PI,0x124885,.008);
    half(-.15,.15,Math.PI,0xcf2942,.014);half(.15,.15,0,0x124885,.014);
    for(const a of [-1,1])for(const b of [-1,1])for(let i=-1;i<=1;i++){
      const p=t=>flag(a*(.437+i*.056)+t*b*.555,b*(.291+i*.037)-t*a*.832,side*.011);
      const split=a===1?(b===-1||i!==0):b===-1&&i===0;
      if(split){rod(p(-.15),p(-.019),.02,black);rod(p(.019),p(.15),.02,black);}
      else rod(p(-.15),p(.15),.02,black);
    }
  }
  for(const [i,x] of [-12.73,-8.25,-4.1,2.5,3.61,11.79].entries()){
    const z=i%2===0?-3.66:3.66;
    const transform=([u,y,v])=>[x+u,4.86+y,z+Math.sign(z)*v];
    tools.figure({rings:(rows,c,t)=>g.rings(rows.map(r=>r.map(transform)),c,t)},i,false);
  }
}

// Terminal fittings, ships and passengers account for most of the work
// on a first visit. Send only a part name and get its buffers back.
export function cruiseMesh(part){
  const g=surfaceData(paint,false),tools={block,tube,shapes,figure};
  switch(part){
    case 'terminal-1':terminal(g,0,tools);break;
    case 'terminal-2':terminal(g,1,tools);break;
    case 'moored':vessel(g,tools,true);break;
    case 'sailing':vessel(g,tools,false);break;
    case 'seated':passengers(g,tools);break;
    default:throw new Error('Unknown cruise mesh '+part);
  }
  return pack(g);
}

export function* createCruise(T,scene,tools,background){
  const {batch}=tools;
  function* model(part,roughness){
    const data=background ? yield aside(import.meta.url,'cruiseMesh',[part]) : cruiseMesh(part).value;
    const mesh=packedMesh(T,scene,'cruise-'+part,data,roughness);
    mesh.visible=false;
    return mesh;
  }
  const piers=[];
  for(const [i,dock] of docks.entries()){
    yield;
    const m=yield* model('terminal-'+(i+1));
    m.position.set(dock.x,water,dock.z);
    m.rotation.y=dock.a;
    piers.push(m);
  }
  yield;
  const moored=yield* model('moored',.38);
  const [mx,mz]=mapPoint(docks[0],0,-20.28);
  moored.position.set(mx,water,mz);moored.rotation.y=docks[0].a;
  yield;
  const ship=yield* model('sailing',.36);
  // Surface foam is rebuilt along the actual recent path, including on turns.
  const strips=6,steps=46;
  yield;
  const foam=batch(T,scene,'cruise-wake',g=>{
    for(let i=0;i<steps*strips;i++)g.face([[0,0,0],[0,0,1],[1,0,1],[1,0,0]],i%3?0xc7e7e6:0x88c5c9);
  });
  foam.frustumCulled=false;
  foam.material.transparent=true;
  foam.material.depthWrite=false;
  const pos=foam.geometry.attributes.position;
  function wake({s,v},time){
    const k=v/speed;
    foam.material.opacity=.72*k;
    let idx=0;
    const track=[];
    for(let i=0;i<=steps;i++){
      const f=i/steps,d=s-16.8-f*49*k;
      const [x,z]=along(d),[a,b]=along(d-1),len=Math.hypot(x-a,z-b);
      track.push([x,z,(b-z)/len,(x-a)/len]);
    }
    for(let j=0;j<strips;j++){
      const band=j>>1,sign=j%2?1:-1;
      function vertex(i,side){
        const [x,z,nx,nz]=track[i],f=i/steps;
        const wobble=sin(i*1.73+time*3+j)+sin(i*.57-time*2+j);
        const w=sign*(1.02+band*1.21+f*k*(3+band*5)+(.12+.22*f)*wobble+
          side*(1-f)*(.69+.19*wobble));
        pos.setXYZ(idx++,x+nx*w,water+.069+band*.009,z+nz*w);
      }
      for(let i=0;i<steps;i++){
        vertex(i,0);vertex(i,1);vertex(i+1,1);vertex(i+1,0);
      }
    }
    pos.needsUpdate=true;
  }
  yield;
  const people=yield* model('seated');
  people.matrixAutoUpdate=false;
  yield;
  const walkers=[false,true].map(deck=>strolling(T,scene,tools,ship,deck));
  let time=0,passengerTime=0,storage;
  try{storage=globalThis.localStorage;}catch{}
  yield;
  const show=createShow(T,scene,tools,ship);
  const ride=createRide(ship,travel,storage,show);
  return {
    ride,
    meshes:[...piers,moored,ship,foam,people,...show.meshes,...walkers.map(w=>w.mesh)],
    update(dt,P){
      time=ride.advance(dt,(time+dt)%circuitSeconds);
      const q=cruisePose(time);
      ship.position.set(q.x,water+.038*sin(time*1.42),q.z);
      ship.rotation.set(.005*sin(time*.92),q.yaw,.004*sin(time*1.28),'YXZ');
      moored.position.y=water+.036*sin(time*1.18);
      ship.visible=(P.x-q.x)**2+(P.z-q.z)**2<1170**2;
      for(const m of piers)m.visible=(P.x-m.position.x)**2+(P.z-m.position.z)**2<870**2;
      moored.visible=piers[0].visible;
      foam.visible=ship.visible&&q.v>.15&&(P.x-q.x)**2+(P.z-q.z)**2<720**2;
      if(foam.visible)wake(q,time);
      passengerTime+=dt;
      people.visible=ship.visible&&(P.x-q.x)**2+(P.z-q.z)**2<140**2;
      if(people.visible){
        ship.updateMatrixWorld();
        people.matrix.copy(ship.matrixWorld);
        people.matrixWorldNeedsUpdate=true;
      }
      show.update(time,people.visible,time>0&&time<travel,ride.aboard,ride.area==='deck');
      for(const w of walkers)w.update(passengerTime,people.visible,P);
    }
  };
}
