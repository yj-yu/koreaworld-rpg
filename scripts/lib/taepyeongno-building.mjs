// 73 Sejong-daero, before redevelopment. The rounded glass bay faces
// east across the public forecourt. The square windows of the flat
// stone walls turn into narrow vertical panes on the cylinder.
// See contributions/assets/taepyeongno-building.json for references.
import {officeKit} from './teheran-office.mjs';
import {roofTerraces} from './roof-terraces.mjs';
import {roofStairs} from './roof-stairs.mjs';
import {splitPalette} from './split-palette.mjs';

const {cos,sin,PI}=Math;
const stone=0xbcb9af,pale=0xd9d9cf,shadow=0x777b7a,steel=0x677d89;
const silver=0xb6c4c7,ink=0x253843,teal=0x245463,black=0x1b2c36;
const fix=v=>+v.toFixed(3);
const cx=4.8,cz=6.48,radius=8.1,segments=16;
const lobby=8.8,offices=13.24,pitch=3.9,deck=offices+23*pitch;
const east=cz+radius/2,body=[-12.15,21.75,-16.02,east];

// One row per actual floor above the double-height street glazing.
// The angular spread on the blue glass brings the reflected horizon
// up at the edges while the stone windows keep their straight skyline.
function glass(cell){
  const tone=(rgb,t)=>rgb.map(v=>Math.max(0,Math.min(255,Math.round(v*t))));
  function noise(i,j){
    let a=Math.imul(i+31,695353127)^Math.imul(j+47,371348291);
    a=Math.imul(a^(a>>>13),495317273);
    return ((a^(a>>>15))>>>0)/4294967296;
  }
  function windows(arc){
    const size=arc?10:16;
    return (u,v,i,j)=>{
      const row=Math.floor(j/16),slot=Math.floor(i/size),x=i%size,y=j%16;
      const pane=noise(slot,row),bank=noise(Math.floor((slot+row%2)/(arc?5:3)),row+31);
      const sky=arc?[66,156,183]:[109,156,168];
      const line=arc?.73-.38*(2*u-1)**2:u<.21?.51:u<.4?.64:u<.66?.37:u<.84?.54:.67;
      const edge=line+.037*(noise(slot,1)-.5);
      const glow=Math.exp(-(((u-(arc?.36:.62))/(arc?.135:.28))**2));
      let day=tone(sky,(.62+.41*glow+.093*pane)*(1-.37*v));
      if(v>edge)day=tone(day,.47+.22*noise(slot,8)+.12*(y%5===1));
      const occupied=bank>(arc?.53:.49)&&pane>.085;
      const warm=bank>.78;
      let night=occupied?tone(warm?[236,190,133]:[167,205,216],.74+.19*pane):[5,11,17];
      if(y<1+Math.floor(8*pane**5)){
        day=tone(day,.8);
        night=tone(night,.42);
      }else if(occupied&&y===4&&x>1&&x<size-2)night=tone(night,1.31);
      if(y>9&&x+pane*5>size*.44)night=tone(night,.37);
      if(arc){
        if(y<2||y>13)return [tone([30,79,98],.91+.23*glow),[4,16,23]];
        if(x===0||x===size-1)return [tone(day,.68),[4,9,16]];
        if(y===3)return [tone(day,1.17),tone(night,.65)];
      }else{
        if(x<2||x>13||y<2||y>13)return [[36,52,60],[5,9,11]];
        if(x===7||y===5)return [[45,65,72],[7,11,13]];
      }
      return [day,night];
    };
  }
  cell('flat',0,0,260,388,windows(false));
  cell('bow',260,0,164,388,windows(true));
  cell('slot',0,388,424,24,(u,v,i,j)=>{
    const lamp=i%35<30&&j>6&&j<13;
    if(lamp)return [[167,193,201],[159,223,238]];
    return [[56,79,89],[5,18,24]];
  });
}

// The projecting stone band and jamb leave the frame in shadow. Keep
// one continuous pane field per wall. Fine joints appear up close.
function grid(k,w,index,n){
  const {length:L,extrusion:rib,surface:panel,p}=w;
  const offset=[1,6,0,13,3][index],dx=L/n;
  panel(0,L,lobby,deck,0,k.uv('flat',offset/16,(offset+n)/16));
  rib(0,L,lobby-.07,lobby+.38,-.05,.46,shadow,pale);
  panel(0,L,lobby+.06,lobby+.37,.476,stone);
  for(let j=0;j<24;j++){
    const y=offices+j*pitch;
    const Y=j===23?deck-.04:y+.377;
    rib(.014,L-.014,y-.446,Y,-.008,.261,shadow,stone);
    panel(.014,L-.014,y-.339,Y,.277,stone);
    k.detail(()=>{
      panel(.014,L-.014,y-.286,y-.237,.295,pale);
      // A bevel catches the light on the sill below each window.
      if(j!==23){
        const t=(a,b)=>p(a,y+(b?.412:.33),b?.196:.328);
        k.face([t(.014,0),t(.014,1),t(L-.014,1),t(L-.014,0)],pale);
      }
    });
  }
  for(let i=0;i<=n;i++){
    const t=i*dx,half=!i||i===n?.406:.226;
    const a=Math.max(0,t-half),b=Math.min(L,t+half);
    rib(a,b,lobby+.39,deck,-.024,.337,shadow,pale);
    panel(a,b,lobby+.395,deck-.03,.355,stone);
    panel(a,a+.046,lobby+.43,deck-.09,.369,pale);
    k.detail(()=>{
      for(let j=0;j<24;j+=2){
        const y=offices+j*pitch;
        panel(a+.018,b-.018,y-.037,y+.024,.377,shadow);
      }
    });
    if(i===n)break;
    const u=t+dx*.47;
    panel(u-.041,u+.041,lobby+.38,deck-.42,.057,ink);
    panel(t+.4,t+dx-.4,lobby+.62,lobby+.711,.079,k.uv('light'));
  }
  rib(0,L,deck-.49,deck-.035,.255,.472,shadow,pale);
  panel(.02,L-.02,deck-.391,deck-.121,.489,stone);
  k.edge(w,.113,L-.113,deck,.87);
}

// Sample the same angle for the glass, transoms and roof edge so that
// the specular break at each vertical mullion follows the cylinder.
function bow(k,w,i){
  const {length:L,surface:panel,extrusion:rib}=w;
  panel(0,L,lobby,deck,0,k.uv('bow',i/segments,(i+1)/segments));
  rib(-.042,.042,lobby-.03,deck,-.036,.123,ink,steel);
  panel(-.028,.028,lobby+.11,deck-.114,.14,steel);
  for(let j=0;j<24;j++){
    const y=offices+j*pitch;
    panel(.04,L-.04,y-.119,y-.044,.054,teal);
    if(j%2)k.detail(()=>panel(.041,L-.041,y-.04,y-.007,.068,steel));
  }
  for(const y of [lobby+.14,deck-.34]){
    rib(-.054,L+.054,y-.114,y+.102,-.033,.218,steel,silver);
    panel(-.015,L+.015,y-.042,y+.036,.235,k.uv('light'));
  }
  k.edge(w,.009,L-.009,deck,.67);
}

function tower(k){
  const [l,r,a,b]=body;
  const arc=Array.from({length:segments+1},(_,i)=>{
    const t=(1-2*i/segments)*PI/3;
    return [cx+radius*sin(t),cz+radius*cos(t)];
  });
  const plan=[[l,a],[r,a],[r,b],...arc,[l,b]];
  const walls=k.tier(plan,lobby-.04,deck,0x909791);
  grid(k,walls[0],0,10);
  grid(k,walls[1],1,8);
  grid(k,walls[2],2,3);
  for(let i=0;i<segments;i++)bow(k,walls[3+i],i);
  grid(k,walls[3+segments],3,3);
  grid(k,walls[4+segments],4,8);
  k.proxy([-13.01,22.35,-17.36,13.26],.02,lobby,0x526b74);
  k.proxy(body,lobby,deck,0x999f9c);
  k.proxy([cx-6.58,cx+6.58,east-.24,12.99],lobby,deck,0x33586a);
  k.proxy([cx-3.91,cx+3.91,12.98,14.46],lobby,deck,0x326f80);
}

// The rounded metal crown encloses services and the lift landing.
// Clip one chord flat at the back so all 2.44 m of stair width meet
// the upper deck at the same line, including the two side guards.
function crown(k,h){
  const r=7.36,n=24;
  const ring=Array.from({length:n-1},(_,i)=>{
    const a=PI*(1-2*(i+1)/n);
    return [cx+r*sin(a),cz+r*cos(a)];
  });
  const start=fix(ring[0][1]);
  ring[0][1]=ring.at(-1)[1]=start;
  const walls=k.tier(ring,deck-.051,h,0xbab9b1);
  for(let i=0;i<walls.length;i++){
    const w=walls[i],L=w.length;
    w.surface(0,L,deck-.035,h,0,steel);
    if(i===walls.length-1)continue;
    w.surface(.042,L-.042,deck+.56,h-.624,.026,k.uv('vent'));
    w.extrusion(-.038,.038,deck+.19,h-.114,-.038,.16,shadow,silver);
    for(const y of [deck+.31,deck+2.33,h-.45]){
      w.extrusion(-.032,L+.032,y-.097,y+.152,-.017,.204,silver,pale);
      w.surface(-.01,L+.01,y-.12,y-.052,.221,ink);
    }
    w.surface(.053,L-.053,h-.786,h-.692,.167,k.uv('slot'));
    w.cap(.013,L-.013,h+.014,-.35,-.21,pale);
    k.detail(()=>{
      for(let j=1;j<4;j++){
        const s=L*j/4;
        w.surface(s-.023,s+.023,deck+.47,h-.76,.058,steel);
      }
    });
  }
  k.proxy([cx-5.7,cx+5.7,cz-5.7,cz+5.7],deck,h,0x75848b);
  k.proxy([cx-3.25,cx+3.25,cz-7,cz+7],deck,h,0x94a7a9);
  k.proxy([cx-7,cx+7,cz-3.36,cz+3.36],deck,h,0x7c888c);
  roofStairs(k,[cx,start],[0,-1],deck,h);
  for(let i=0;i<6;i++){
    const z=cz-.92-1.05*i;
    for(const s of [-1,1]){
      const x=cx+s*1.07;
      k.roof(k.rect(x-.052,x+.052,z-.77,z),h+.016,0x536069);
    }
  }
  // Maintenance route around the cooling equipment and the stair foot.
  for(const side of [-1,1]){
    const x=cx+side*10.49;
    for(const z of [-8.74,-2.76]){
      k.plant(x,z,5.31,3.02,deck,1.62);
      k.volume(k.rect(x-2.655,x+2.655,z-1.51,z+1.51),deck,deck+1.62);
    }
    for(let j=0;j<3;j++){
      const t=x+1.34*(j-1);
      k.box([t-.1,t+.1,-7.27,-4.24],deck,deck+.29,steel,silver);
    }
    for(let j=0;j<18;j++){
      const z=-14.47+j*1.305;
      for(const offset of [4.99,14.91]){
        const t=cx+side*offset;
        if(offset<10&&z>=-2.9)continue;
        k.roof(k.rect(t-.59,t+.59,z,z+1.252),deck+.014,0xbcbdb4);
      }
    }
  }
  for(const z of [-13.64,.48]){
    for(let i=0;i<22;i++){
      const x=-9.34+i*1.29;
      if(z>0&&Math.abs(x+.64-cx)<5.55)continue;
      k.roof(k.rect(x,x+1.239,z,z+1.17),deck+.017,0xc8c9bf);
    }
  }
  return [cx,cz];
}

// Build from the same revised survey on the initial install and every
// rebuild, even while the on-disk lot still has the old northwest corner.
function streetGlass(k,site,grade){
  const {newPts:p,x,z,ry}=site,c=cos(ry),s=sin(ry);
  const pts=Array.from({length:p.length/2},(_,i)=>{
    const u=p[i*2]-x,v=p[i*2+1]-z;
    return [fix(c*u-s*v),fix(s*u+c*v)];
  });
  const walls=k.sides(pts);
  const rim=walls.map(({dx,dz},i)=>{
    const a=walls[(i+walls.length-1)%walls.length];
    const d=.048/(1+dx*a.dx+dz*a.dz);
    return [pts[i][0]+d*(dz+a.dz),pts[i][1]-d*(dx+a.dx)];
  });
  for(const w of k.sides(rim)){
    const n=Math.max(1,Math.round(w.length/3.06));
    const sill=t=>w.p(t,grade(w.p(t,0))-.44);
    for(let j=0;j<n;j++){
      const a=w.length*j/n,b=w.length*(j+1)/n,u=j%6;
      k.face([sill(a),w.p(a,lobby),w.p(b,lobby),sill(b)],k.uv('lobby',u/6,(u+1)/6));
      w.surface(a+.013,a+.066,grade(w.p(a,0))-.32,lobby-.277,.017,steel);
    }
    w.extrusion(0,w.length,lobby-.27,lobby,-.06,.057,ink,silver);
  }
  k.roof(rim,lobby,shadow);
  return {pts,low:4,h:lobby};
}

// The double-height glass stands behind a row of round stone columns.
// Keep the shop signs on their surveyed walls. The deep returns stop
// short of the blade signs on the west and south.
function arcade(k,w,grade){
  for(const t of [1.29,7.02,14.31,21.38,28.64]){
    const [x,,z]=w.p(t,0,2.39);
    const y=grade([x,0,z]),plan=k.circle(x,z,.407,10);
    k.volume(plan,y-.29,lobby);
    for(const side of k.sides(plan)){
      const a=side.length;
      side.surface(0,a,y-.351,lobby,0,stone);
      side.surface(0,a,y-.314,y+.316,.013,shadow);
      side.surface(0,a,lobby-.26,lobby,.014,steel);
      k.detail(()=>{
        for(const h of [y+.37,y+4.11])side.surface(0,a,h,h+.036,.012,shadow);
      });
    }
  }
  // The projecting lintel spans both doors. The plate between them
  // stays against the original glass face at pedestrian height.
  const h=lobby-.03;
  w.extrusion(.34,29.24,h-.35,h,.074,2.993,stone,pale,shadow);
  w.surface(.37,29.21,h-.341,h-.252,3.01,steel);
  w.cap(.56,29.03,h-.366,1.99,1.81,k.uv('slot'));
  const plan=[[.34,.074],[29.24,.074],[29.24,2.993],[.34,2.993]].map(([t,d])=>{
    const [x,,z]=w.p(t,0,d);
    return [x,z];
  });
  k.volume(plan,h-.35,h);
}

function door(k,w,m,world,grade,coll,main){
  const pt=(t,d,y=0)=>w.p(m+t,y,d);
  const face=(l,r,y,Y,d,c)=>w.surface(m+l,m+r,y,Y,d,c);
  const rib=(l,r,y,Y,d,D,c,t=c,u=c)=>w.extrusion(m+l,m+r,y,Y,d,D,c,t,u);
  const volume=(l,r,d,D,y,h)=>{
    const pts=[[l,d],[r,d],[r,D],[l,D]].map(([s,t])=>{
      const [x,,z]=pt(s,t);
      return [fix(x),fix(z)];
    });
    coll.unshift({pts,low:fix(y),h:fix(h),lift:main?0:false});
  };
  const porch=[...world(pt(0,1.2)).map(fix),3.2];
  const walk=grade(pt(0,1.2)),sill=grade(pt(0,.32)),head=sill+2.802;
  const high=walk+4.27,low=high-.29;
  volume(-2.74,2.74,-.09,.26,sill-.52,lobby);
  face(-2.74,2.74,sill-.55,lobby-.45,.173,k.uv('lobby'));
  for(const x of [-2.63,-1.131,0,1.131,2.63]){
    const r=Math.abs(x)>2?.075:.037;
    rib(x-r,x+r,sill-.38,low,.079,.32,steel,silver);
    face(x-r+.01,x+r-.01,sill+.29,head,.338,silver);
  }
  rib(-2.71,2.71,head,head+.135,.11,.344,ink,steel);
  face(-1.148,1.148,head+.046,head+.094,.363,k.uv('light'));
  for(const i of [-1,0]){
    const a=i*1.131,b=a+1.131;
    const t=i?-.211:.211,y=grade(pt(t,.31));
    face(a,b,y-.34,head,.26,k.uv('lobby',(i+6)/12,(i+7)/12,.995,.508));
    face(a,b,y+1.242,y+1.302,.276,silver);
    rib(a+.036,b-.036,y+.117,y+.208,.242,.302,ink,silver);
    rib(t-.03,t+.03,y+.73,y+1.88,.32,.41,silver,pale);
    for(const h of [y+.81,y+1.759])
      rib(t-.027,t+.027,h,h+.061,.254,.339,steel);
  }
  const at=(t,d,h)=>pt(t,d,grade(pt(t,d))+h);
  for(let i=0;i<8;i++){
    const a=-1.25+i*.3125,b=a+.3125;
    k.face([at(a,.242,.063),at(b,.242,.063),at(b,.62,.063),at(a,.62,.063)],pale);
    k.face([at(a,.62,-.26),at(a,.62,.063),at(b,.62,.063),at(b,.62,-.26)],shadow);
  }
  // The stone step meets four courses of granite on the forecourt.
  // Sample the slope at each joint and keep the grating flush enough
  // for the same walking cylinder on both sides of the door.
  const tile=(i,j,h=.029)=>at((i-3)*.628,.607+j*.569,h);
  for(let i=0;i<6;i++){
    for(let j=0;j<4;j++){
      const grate=i>=1&&i<5&&j<2;
      k.face([tile(i,j),tile(i+1,j),tile(i+1,j+1),tile(i,j+1)],grate?ink:i%2?shadow:0x8b8e8d);
      if(i===0||i===5){
        const a=i?6:0,b=i?j+1:j,c=i?j:j+1;
        k.face([tile(a,b,-.17),tile(a,b),tile(a,c),tile(a,c,-.17)],steel);
      }
    }
    k.face([tile(i,4,-.17),tile(i,4),tile(i+1,4),tile(i+1,4,-.17)],steel);
  }
  k.detail(()=>{
    for(let j=0;j<10;j++){
      const d=.695+j*.104;
      for(const a of [-1.237,0]){
        const b=a+1.237;
        k.face([at(a,d,.051),at(b,d,.051),at(b,d+.034,.051),at(a,d+.034,.051)],steel);
      }
    }
  });
  // Suspended glass canopy with a short metal nose and two pairs of
  // diagonals. Clearance is measured at the door target, not the base.
  volume(-2.953,2.953,.091,3.915,low,high);
  rib(-2.94,2.94,low+.058,high-.04,.085,3.852,teal,0x618f99,0x4a707d);
  rib(-2.953,2.953,low,high,3.793,3.915,steel,silver);
  face(-2.91,2.91,low+.064,low+.127,3.933,k.uv('light'));
  for(const t of [-2.64,-1.32,0,1.32,2.64]){
    rib(t-.053,t+.053,low+.013,high,.129,3.787,silver);
    if(t===0)continue;
    const a=pt(t-.032,.164,lobby-1.09),b=pt(t+.032,.164,lobby-1.09);
    const c=pt(t+.032,3.572,high-.04),d=pt(t-.032,3.572,high-.04);
    const raise=([x,y,z])=>[x,y+.063,z];
    k.face([a,d,c,b],shadow);
    k.face([raise(a),raise(b),raise(c),raise(d)],silver);
    k.face([a,raise(a),raise(d),d],steel);
    k.face([b,c,raise(c),raise(b)],steel);
  }
  for(const t of [-1.98,-.66,.66,1.98]){
    w.cap(m+t-.38,m+t+.38,low+.036,3.45,3.22,k.uv('light'));
    w.cap(m+t-.38,m+t+.38,low+.036,1.38,1.16,k.uv('light'));
  }
  for(const t of [-2.64,-1.32,1.32,2.64]){
    rib(t-.112,t+.112,lobby-1.16,lobby-.938,.098,.267,steel,silver);
    rib(t-.093,t+.093,high-.055,high+.121,3.414,3.675,ink,steel);
  }
  if(main)k.nameplate(w,m-1.85,sill+1.52,.324,.46,'73');
  return porch;
}

export async function taepyeongnoBuilding(site){
  const kit=officeKit({...site,encodeAtlas:splitPalette,joinLetters:true},glass);
  const {x,z,ry,ground}=site,c=cos(ry),s=sin(ry);
  const world=([u,,v])=>[x+c*u+s*v,z+c*v-s*u];
  const origin=ground(x,z),grade=p=>ground(...world(p))-origin;
  const skin=streetGlass(kit,site,grade);
  const coll=[{...skin,lift:false}],far=[],walls=[];
  const k={...kit,...roofTerraces(kit,coll,far,walls)};
  const edges=k.sides(skin.pts);
  for(const [i,w] of edges.entries()){
    const n=Math.max(1,Math.round(w.length/2.79));
    for(let j=0;j<n;j++){
      const a=(j+.5)*w.length/n;
      const low=grade(w.p(a,0,.11))-.38;
      const depth=i===3&&j===0?.087:.138;
      w.extrusion(a-.054,a+.054,low,lobby-.328,.044,depth,steel,silver);
    }
    for(const y of [4.39,8.12]){
      // A flush return at the end of path 78 keeps the physical
      // aluminium trim clear as well as the collision footprint.
      if(i===3)w.surface(.019,3.14,y-.15,y+.048,.079,ink);
      const start=i===3?3.14:.019;
      w.surface(start,w.length-.019,y-.15,y+.048,.106,ink);
      w.surface(start,w.length-.019,y,y+.042,.154,silver);
    }
    if(i!==4)w.extrusion(.019,w.length-.019,lobby-.356,lobby-.04,.035,.314,stone,pale);
  }
  arcade(k,edges[4],grade);
  const porch=door(k,edges[4],10.78,world,grade,coll,true);
  door(k,edges[4],24.94,world,grade,coll,false);
  tower(k);
  const landing=crown(k,site.h);
  coll.find(b=>b.h===site.h).lift=0;
  return {asset:await k.finish(),coll,far,walls,porch,landing};
}
