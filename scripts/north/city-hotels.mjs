// Two hotels on opposite banks, using the existing capital materials.
// Surveyed outlines and roof offsets follow OSM w304516563, w231052077,
// w231052078, w1278789481 through w1278789524, w116105935, w231082225,
// w295231507, w1278822113 through w1278822131 and w1278822162 through
// w1278822167. Elevations between these anchors are estimates.
// Koryo references include Commons 47776704, 3200823, 21453904,
// 141042111, 21131395, 47897538 and the April 2017 SBS renovation report.
// Yanggakdo references include AKS E0070386 and Commons 21212216,
// 47774934, 47776390, 21204510, 57298673, 21453647, 124839848, 25799963.
// No photographic assets. Marquetry, planting and lighting are interpretations.
import { hotelAtrium } from './island-atrium.mjs';
import { ShapeUtils, Vector2 } from 'three';
import { PI, TAU, TEX, sin, cos, abs, min, max, round, hypot, mix, tint } from './model-kit.mjs';

const signs=[-1,1], pearl=0xe7e2d5, cream=0xf2ebdc, ash=0xaaa79e, grey=0x858584;
const silver=0xe3e5e4, blue=0xbfc7cc, steel=0x69737a, soot=0x283137, black=0x1f2324;
const copper=0x926848, brass=0xc3975f, gold=0xefd094, rose=0xc5917d, umber=0x835744;
const pink=0xcf9884, brick=0xac7664, wine=0x633d32, glass=0x737e80;
const up=([x,z],y)=>[x,y,z],span=([x,z],[u,v])=>hypot(x-u,z-v);
const texel=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const patch=(x,y,w,h)=>[texel(x,y+h),texel(x+w,y+h),texel(x+w,y),texel(x,y)];
const warm=patch(103.7,184.7,41,60), cool=patch(151.3,185,25,58);
const flame=[[.405,.25],[.456,.25],[.456,.75],[.405,.75]];

function front(m,x,z,w,y,t,c,tex=0,uv) {
  const l=x-w/2,r=x+w/2;
  m.face([l,y,z],[r,y,z],[r,t,z],[l,t,z],c,tex,uv);
}
function wall(m,x,z,w,y,t,c,tex=0,cols=1,rows=1) {
  const l=x-w/2,r=x+w/2;
  m.wall([l,y,z],[r,y,z],[l,t,z],[r,t,z],c,tex,cols,rows);
}
function level(m,x,z,w,d,y,c,tex=0,size=1) {
  const a=x-w/2,b=x+w/2,l=z+d/2,r=z-d/2;
  m.wall([a,y,l],[b,y,l],[a,y,r],[b,y,r],c,tex,w/size,d/size);
}
function landing(m,x,z,w,d,y,c,step=.82) {
  m.box(x,z,w,d,-.64,y-.038,ash);
  level(m,x,z,w,d,y,c,TEX.paving,step);
  m.tread(x,z,w,d,y);
}
function floorLamp(m,x,z,w,d,y) {
  const a=x-w/2,b=x+w/2,l=z+d/2,r=z-d/2;
  m.face([a,y,r],[b,y,r],[b,y,l],[a,y,l],cream,TEX.flame,flame);
}
function edge(m,[x,z],[u,v],fn) {
  m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>fn(hypot(x-u,z-v)));
}
function contour(m,pts,fn) {
  for(let i=0;i<pts.length;i++)edge(m,pts[i],pts[(i+1)%pts.length],w=>fn(w,i));
}
function cap(m,pts,y,c) {
  const p=pts.map(([x,z])=>new Vector2(x,z));
  for(const [i,j,k] of ShapeUtils.triangulateShape(p,[]))
    m.tri(up(pts[i],y),up(pts[k],y),up(pts[j],y),c);
}
function solid(m,pts,y,c) {
  cap(m,pts,y,c);
  if(!m.near)return;
  const p=pts.map(([x,z])=>new Vector2(x,z));
  for(const ids of ShapeUtils.triangulateShape(p,[]))m.block(ids.map(i=>pts[i]),y);
}
function strip(m,x,z,w,y,t,c,stroke=.075) {
  // Recess, metal face and two reflected edges, with hidden back omitted.
  front(m,x,z,w,y,t,c);
  for(const s of signs){
    const a=x+s*w/2;
    m.face([a,y,z],[a,y,z-stroke],[a,t,z-stroke],[a,t,z],tint(c,s>0?.61:.81));
  }
}
function overhead(m,x,z,w,d,y,t) {
  // The walking camera intersects the vertical sides of each elevated strip.
  const n=Math.ceil(d/.82),k=Math.ceil(w/.82),low=y-.426;
  for(let i=0;i<n;i++)m.rect(x,z+d*((i+.5)/n-.5),w,d/n,t,low);
  for(let j=0;j<k;j++)m.rect(x+w*((j+.5)/k-.5),z,w/k,d,t,low);
}
function sphere(m,x,z,w,d,y,h,color,n=7) {
  const leaf=(i,r,v)=>[x+w*r*cos(i*TAU/n),y+v*h,z+d*r*sin(i*TAU/n)];
  for(let i=0;i<n;i++){
    const a=leaf(i,.82,-.42),b=leaf(i+1,.82,-.42);
    const c=leaf(i+1,1,.14),e=leaf(i,1,.14);
    m.tri([x,y-.8*h,z],a,b,tint(color,.7));
    m.face(b,a,e,c,tint(color,1-.04*(i%3)));
    m.tri(c,e,[x+.04*w,y+h,z],tint(color,1.11));
  }
}
function planting(m,x,z,h,seed) {
  const bark=0x604a36,lift=2.96;
  // Tall roadside trees keep the 7 m view below the crown. The trunks
  // and limbs remain when winter hides the final foliage range.
  m.disc(x,z,.043*h,-1.07,lift+.74*h,bark,5);
  if(m.near){
    m.rect(x,z,h*.102,h*.102,lift+h*.76);
    for(let i=0;i<4;i++){
      const a=seed+i*2.39;
      m.beam([x,lift+h*(.309+i*.061),z],[x+h*.311*sin(a),lift+h*.7,z+h*.312*cos(a)],.023*h,bark);
    }
  }
  const green=[0x42683d,0x5f7134,0x47724b,0x567343][seed%4];
  m.foliage(()=>{
    sphere(m,x,z,h*.328,h*.328,lift+h*.72,h*.414,green,m.near?8:5);
    if(m.near)for(let i=0;i<5;i++){
      const a=seed+i*2.39;
      sphere(m,x+.218*h*sin(a),z+.218*h*cos(a),.199*h,.202*h,lift+h*(.64+.038*i),.249*h,tint(green,.83+i*.044),6);
    }
  });
}
function planter(m,x,z,y,s=1) {
  m.rect(x,z,1.456*s,1.456*s,y+2.843*s);
  m.ring(x,z,.394*s,.394*s,y,.57*s,.57*s,y+.58*s,0x6f4a35,10);
  m.disc(x,z,.596*s,y+.52*s,y+.647*s,0x453225,10);
  m.disc(x,z,.066*s,y+.57*s,y+1.95*s,0x5d402f,6);
  for(let i=0;i<3;i++)sphere(m,x,z,s*(.71-i*.09),s*(.71-i*.09),y+(1.39+i*.43)*s,.565*s,[0x30472e,0x3b5738,0x435b2c][i],9);
}
function entry(m,w,z,y,t,goldTrim) {
  const metal=goldTrim?brass:blue,rim=goldTrim?copper:steel;
  const n=2*round(w/2.72),bay=w/n;
  wall(m,0,z,w,y,t,0x62645e,TEX.glass,n,2);
  m.rect(0,z+.131,w,.324,t+.851);
  for(let k=0;k<=n;k++){
    const x=bay*(k-n*.5);
    strip(m,x,z+.101,k%2?.083:.124,y,t,metal,.113);
    if(k%2&&k>1&&k<n-1)for(const s of signs){
      const a=x+.143*s;
      m.box(a,z+.23,.047,.055,y+.869,y+1.73,metal);
      for(const h of [.92,1.66])m.box(a,z+.162,.063,.165,y+h,y+h+.05,rim);
    }
  }
  for(const h of [.06,.85,2.57])m.box(0,z+.074,w,.158,y+h,y+h+(h>.9?.149:.067),metal);
  for(const s of signs){
    m.box(s*(w*.5-.104),z+.124,.23,.27,y,t,rim);
    front(m,s*(w*.5-.114),z+.273,.108,y+.66,t-.295,gold,TEX.flame,flame);
  }
  front(m,0,z+.118,w*.95,y+2.788,y+2.864,gold,TEX.flame,flame);
  m.box(0,z+.4,w*.71,.82,y-.01,y+.028,0x494741);
}

// A flared dining room over a narrower mechanical shaft. The two Koryo
// drums have prominent fins. The larger river belvedere has a silver lip.
function restaurant(m,x,z,island) {
  const n=m.near?(island?64:48):(island?24:16);
  const r=island?14.91:9.07,b=island?158:133,t=island?165:139;
  const skin=island?silver:0xd9b2a1,band=island?steel:0x694e46;
  const neck=island?11.21:5.26,core=island?9.02:5.77,top=island?170:143;
  m.frame(x,z,0,()=>{
    m.ring(0,0,neck,neck*.985,b-3.32,neck,neck*.985,b+.19,band,n/2,null);
    const lo=b+(island?1.4:1.62),hi=t-(island?2.4:1.46);
    m.ring(0,0,r*.965,r*.952,b,r,r*.985,lo,skin,n,null);
    m.ring(0,0,r*.985,r*.97,lo,r*.985,r*.97,hi,island?0x818e98:0x645c5b,n,null,0,TEX.glass);
    m.ring(0,0,r,r*.985,hi,r*.99,r*.975,t,skin,n,null);
    const pt=(k,s,y)=>[r*s*cos(k*TAU/n),y,r*s*.985*sin(k*TAU/n)];
    for(let i=0;i<n;i++){
      m.tri([0,b,0],pt(i,.965,b),pt(i+1,.965,b),island?0xe9cf94:band,island?TEX.clock:0,warm);
      m.tri([0,t,0],pt(i+1,.99,t),pt(i,.99,t),grey);
      for(const h of [lo,hi])m.face(pt(i,.984,h),pt(i+1,.984,h),pt(i+1,1,h),pt(i,1,h),band);
      if(!m.near)continue;
      for(const [height,c] of [[lo,skin],[hi,skin],[t-.09,blue]]){
        const v=pt(i,1.012,height),u=pt(i+1,1.012,height);
        m.face(pt(i,1.012,height-.16),pt(i+1,1.012,height-.16),u,v,c);
      }
      // Slender, regularly spaced window posts and the bevel below.
      const a=pt(i,.994,lo),u=pt(i+1,.994,lo);
      m.face(a,mix(a,u,.074),mix(pt(i,.994,hi),pt(i+1,.994,hi),.074),pt(i,.994,hi),island?black:ash);
      const pos=island?t-1.27:t-.37;
      m.face(pt(i,1.002,pos),pt(i+1,1.002,pos),pt(i+1,1.002,pos+.15),pt(i,1.002,pos+.15),soot);
      m.face(pt(i,.973,b+.023),pt(i+1,.973,b+.023),pt(i+1,.99,b+.58),pt(i,.99,b+.58),skin,TEX.clock,island?warm:cool);
    }
    m.ring(0,0,core,core*.98,t-.15,core,core*.98,top,island?blue:brick,n/2,grey);
    if(island){
      if(m.near){
        m.ring(0,0,core+.08,core*.98+.08,t+1.55,core+.08,core*.98+.08,t+2.57,steel,n/2,null);
        for(let i=0;i<n/2;i++)m.frame(0,0,i*TAU*2/n,()=>strip(m,0,core+.17,.11,t+1.5,t+2.62,silver,.3));
        m.disc(0,0,core+.19,top-.56,top-.29,pearl,n/2);
      }
      return;
    }
    if(m.near)for(let j=0;j<5;j++)
      m.ring(0,0,core+.06,core+.05,t+1.3+j*.44,core+.06,core+.05,t+1.57+j*.44,wine,24,null);
    for(let i=0;i<8;i++)m.frame(0,0,(i+.5)*TAU/8,()=>{
      m.box(0,5.57,.5,.66,t-.07,148,brick);
      if(!m.near)return;
      m.box(0,5.931,.27,.16,t+.06,147.5,rose);
      m.box(0,5.61,.59,.72,147.67,147.95,0xe0c3b1);
      m.beam([0,143,3.8],[0,146.2,5.39],.092,wine);
    });
  });
}

// Window strips sit at different depths on the four edges of each shaft.
// Below the lintels the centre is glazed, not an additional row of rooms.
function koryoBadge(m,z) {
  const mid=94.04;
  front(m,0,z,5.42,mid-3.72,mid+3.72,0xd8cbaa,TEX.clock,cool);
  const n=m.near?36:12;
  const point=(i,r,d)=>[r*cos(i*TAU/n),mid+r*sin(i*TAU/n),z+d];
  for(let i=0;i<n;i++){
    m.tri([0,mid,z+.106],point(i,1.89,.106),point(i+1,1.89,.106),0x354e81);
    if(!m.near)continue;
    m.face(point(i,1.92,.087),point(i+1,1.92,.087),point(i+1,2.086,.087),point(i,2.086,.087),brass);
    m.tri(point(i-.45,2.135,.069),point(i+.45,2.135,.069),point(i,2.435,.069),0x646141);
  }
  if(!m.near)return;
  for(const s of signs){
    for(const dy of [2.55,3.37])front(m,0,z+.067,5.37,mid+s*dy-.066,mid+s*dy+.066,0x524e3c);
    for(let j=-6;j<=6;j++)front(m,.392*j,z+.073,.215,mid+s*2.967-.251,mid+s*2.967+.251,0x746544);
  }
}
function roseFin(m,x,z,w,y,t,d) {
  if(m.near){
    m.box(x,z-d*.53,w,d,y,t,tint(rose,.84));
    front(m,x,z+.045,w,y,t,0xe6b4a1,TEX.clock,warm);
  } else front(m,x,z+.045,w,y,t,pink,TEX.clock,warm);
}
function hotelWindows(m,cx,z,w,y,t,levels,pane,lit) {
  // Opaque aprons, recessed panes and a deep lintel that catches the
  // upward floodlights. The lighter model retains its eight-row texture.
  if(!m.near){
    wall(m,cx,z,w,y,t,pink,TEX.dorm,1,levels);
    return;
  }
  const l=cx-pane/2,r=cx+pane/2,d=.216,height=(t-y)/levels,c=lit?warm:cool;
  const margin=(w-pane)/2;
  for(const s of signs)
    front(m,cx+s*(pane+margin)/2,z,margin,y,t,0xe1b2a0,TEX.clock,c);
  for(let i=0;i<levels;i++){
    const b=y+i*height,q=b+.935,v=q+height*.487;
    const dark=(i+round(abs(cx)*13))%8;
    const u=dark*32,v0=(7-(i%8))*32;
    front(m,cx,z-d,pane,q,v,0xcfcbc5,TEX.dorm,patch(u+6,v0+6,20,17));
    // Share the solid spandrel between successive window openings.
    const bottom=i?max(y,q-height*.513):y;
    front(m,cx,z,pane,bottom,q,0xdcb09c,TEX.clock,c);
    if(i===levels-1)front(m,cx,z,pane,v,t,0xdcb09c,TEX.clock,c);
    m.face([l,q,z],[r,q,z],[r,q,z-d],[l,q,z-d],wine);
    m.face([l,v,z],[r,v,z],[r,v,z-d],[l,v,z-d],cream,TEX.clock,c);
    for(const a of [l,r])m.face([a,q,z],[a,v,z],[a,v,z-d],[a,q,z-d],umber);
  }
}
function koryoFront(m,y,west) {
  const z=17.87;
  wall(m,0,z-.45,5.47,y,111.13,0x696363,TEX.glass,4,34);
  for(const s of signs){
    const q=s*2.738;
    m.face([q,y,z-.45],[q,y,z],[q,111.13,z],[q,111.13,z-.45],umber);
    if(m.near){
      for(const x of [s*.709,s*1.416,s*2.077])front(m,x,z-.394,.064,y,111,0x373331);
      for(let j=0;j<34;j++){
        const h=y+j*(111.13-y)/34;
        front(m,s*1.354,z-.367,2.708,h,h+.123,0x2e2823);
      }
    }
    hotelWindows(m,4.78*s,z,4.08,y,124.3,38,1.82,!west);
    roseFin(m,s*6.675,z+.329,.326,y,128.97,.54);
    roseFin(m,s*3.02,z+.279,.47,y,129.86,.51);
    // The wing with its narrower line of windows sits more than two metres back.
    wall(m,8.425*s,15.693,3.19,y,124.3,0xbf886f,TEX.dorm,1,38);
    front(m,s*8.425,15.693,3.19,124.3,127.96,pink);
    roseFin(m,s*9.835,15.97,.42,y,128.84,.487);
    const a=s*6.83;
    m.face([a,y,15.664],[a,y,z],[a,128,z],[a,128,15.664],0x7f5644);
  }
  wall(m,0,z,5.47,111.13,124.3,pink,TEX.dorm,2,4);
  front(m,0,z,13.66,124.3,128,pink,TEX.clock,west?cool:warm);
  koryoBadge(m,z-.252);
  if(m.near){
    front(m,0,z+.056,12.96,124.53,124.75,brick);
    for(let i=-9;i<=9;i++)front(m,i*.695,z+.063,.352,124.88,125.524,wine);
    for(const i of [-1,0,1])front(m,i*1.784,z-.338,.107,y,111.04,0x463d36);
  }
}
function koryoSide(m,y,inside) {
  const r=10.02,h=128,k=5.815;
  for(const s of signs){
    front(m,s*10.75,r,9.87,y,h,0xd5a48f,TEX.clock,inside?cool:warm);
    roseFin(m,s*5.97,r+.383,.43,y,128.37,.631);
    const u=s*k,d=inside?.79:-.672;
    m.face([u,y,r],[u,y,r+d],[u,h,r+d],[u,h,r],umber);
    if(m.near){
      wall(m,s*8.067,r+.059,1.976,y,124,0xc79886,TEX.dorm,1,38);
      front(m,s*10.446,r+.054,.241,y,127.78,0xc58c76);
      for(const v of [14.52,122.26])front(m,s*10.71,r+.05,9.67,v,v+.251,0xaf7964);
    }
  }
  const q=inside?r+.79:r-.672;
  for(const s of signs)wall(m,s*4.093,q,3.45,y,129.83,pink,TEX.dorm,1,39);
  wall(m,0,q-.32,4.87,y,129.83,0x727274,TEX.glass,3,39);
  for(const s of signs){
    roseFin(m,s*2.37,q+.344,.51,y,130,.726);
    if(m.near)m.frame(2.289*s,q,-s*PI/2,()=>front(m,0,.04,.842,y,129.88,brick));
  }
  for(let j=0;j<39;j++){
    const a=y+(129.84-y)*j/39;
    if(!m.near)front(m,0,q,4.46,a,a+1.32,rose);
    else {
      front(m,0,q+.09,4.4,a,a+1.35,0xe4b5a0,TEX.clock,inside?cool:warm);
      m.face([-2.17,a,q-.352],[2.17,a,q-.352],[2.17,a,q+.1],[-2.17,a,q+.1],wine);
      front(m,0,q+.13,4.38,a+1.283,a+1.386,pink);
    }
  }
}
function koryoShaft(m,x,z,side) {
  // Local +Z faces the street. The short ends step inwards on the outer
  // sides of the pair but project into the gap at the connecting bridge.
  m.frame(x,z,-PI/2,()=>{
    const y=9.47;
    koryoFront(m,y,false);
    m.frame(0,0,PI,()=>koryoFront(m,y,true));
    for(const s of signs)m.frame(0,0,s*PI/2,()=>koryoSide(m,y,s===-side));
    m.box(0,0,13.66,35.74,127.78,128,rose);
    m.box(0,0,20.04,31.32,127.7,127.953,rose);
    m.box(0,0,20.69,20.78,127.76,130,pink);
    if(!m.near)return;
    for(const s of signs){
      m.box(0,15.45*s,13,.22,127.95,128.45,brick);
      for(let j=-2;j<=2;j++)m.box(4*j,s*6,.38,1,129.68,130.52,ash);
    }
  });
  restaurant(m,x,z,false);
}

function koryoWalkway(m) {
  m.frame(-9.371,-4.344,0,()=>{
    m.box(0,0,11.63,15.34,100,113,0x8e604f);
    m.face([-5.76,99.937,7.49],[5.76,99.937,7.49],[5.76,99.937,-7.49],[-5.76,99.937,-7.49],0xecc4a1,TEX.clock,warm);
    for(const s of signs)m.frame(0,0,s*PI/2,()=>{
      wall(m,0,5.927,15.22,102.327,110.58,0x706866,TEX.glass,10,4);
      for(const h of [100.52,111.15])
        front(m,0,5.91,15.26,h,h+1.345,0xc39079,TEX.clock,cool);
      if(!m.near)return;
      for(let j=-5;j<=5;j++)
        strip(m,j*1.491,6.084,.131,102.2,110.71,wine,.17);
      for(const h of [102.37,106.447,110.49])m.box(0,5.983,15.14,.32,h,h+.21,0x44382e);
      m.box(0,5.85,15.11,.48,112.54,112.9,brick);
      for(let i=-5;i<=5;i++)m.box(i*1.337,2.857,.082,5.59,99.877,100.04,copper);
    });
    // Small faceted atrium skylight below the bridge.
    const n=m.near?16:8;
    const pt=(k,r,h)=>[r*cos(k*TAU/n),h,r*sin(k*TAU/n)];
    m.disc(0,0,6.36,9.64,10.84,grey,n);
    for(let i=0;i<n;i++){
      const a=pt(i,6.06,10.839),b=pt(i+1,6.06,10.839),d=pt(i,3.62,12.52),c=pt(i+1,3.62,12.52),h=[0,13.12,0];
      m.face(b,a,d,c,0x73818a);
      m.tri(c,d,h,0x93a3aa);
      if(m.near){
        m.beam(a,d,.14,soot);
        m.beam(d,c,.16,soot);
        m.beam(d,h,.111,soot);
        m.beam(i%2?b:a,i%2?d:c,.081,steel);
      }
    }
  });
}

function celadon(m,x,z) {
  // Larger vessels on plinths either side of the 2017 entrance.
  const jade=0x769487, dark=0x325854;
  m.box(x,z,1.025,1.025,.117,.717,0x373b3b);
  m.box(x,z,1.129,1.129,.678,.778,steel);
  m.rect(x,z,1.119,1.119,2.47);
  const profile=[[.28,.77],[.324,.894],[.257,1.079],[.48,1.597],[.434,1.957],[.213,2.214],[.189,2.427],[.264,2.496]];
  for(let j=1;j<profile.length;j++){
    const [a,y]=profile[j-1],[b,t]=profile[j];
    m.ring(x,z,a,a,y,b,b,t,j===1||j===7?dark:jade,16,null);
  }
  m.disc(x,z,.222,2.411,2.457,dark,16);
  for(const [h,r] of [[1.013,.31],[1.484,.465],[1.937,.46],[2.315,.222]])
    m.ring(x,z,r,r,h,r,r,h+.058,cream,16,null);
  for(let j=0;j<6;j++)m.frame(x,z,j*TAU/6,()=>{
    const pt=(i,r,s)=>[r*cos(i*TAU/8),1.723+s*sin(i*TAU/8),.493];
    for(let i=0;i<8;i++){
      m.tri([0,1.723,.493],pt(i,.184,.195),pt(i+1,.184,.195),dark);
      m.tri([0,1.723,.518],pt(i-.784,.081,.088).map((v,k)=>k===2?.519:v),
        pt(i,.146,.15).map((v,k)=>k===2?.519:v),cream);
    }
  });
}
function vault(m,x,w) {
  // Three contiguous barrel vaults. Lights follow both spring lines.
  const n=m.near?16:8,y=4.76,r=w/2-.18,top=7.521;
  const a=-.297,b=10.431;
  const pt=(i,r,z)=>[x+r*cos(PI*i/n),y+r*.883*sin(PI*i/n),z];
  for(let j=0;j<n;j++){
    const l=pt(j,r,a),h=pt(j+1,r,a),u=pt(j,r,b),v=pt(j+1,r,b);
    const shoulder=j<2||j>=n-2;
    const uv=shoulder?patch(103.7,184.8,41,10.5):patch(103.7,199.2,41,26);
    m.face(l,u,v,h,shoulder?0xffce83:0xe2af6e,TEX.clock,uv);
    m.face(u,v,[v[0],top,b],[u[0],top,b],pearl);
    m.face(l,h,[h[0],top,a],[l[0],top,a],brass);
    if(!m.near)continue;
    for(const [t,s,d,c] of [[.01,.063,.032,copper],[.07,.183,.086,cream],[.191,.253,.063,brass]])
      m.face(pt(j,r+t,b+d),pt(j+1,r+t,b+d),pt(j+1,r+s,b+d),pt(j,r+s,b+d),c);
    for(let i=0;i<7;i++){
      const z=a+.326+1.64*i;
      m.face(pt(j,r-.054,z),pt(j+1,r-.054,z),pt(j+1,r-.054,z+.091),pt(j,r-.054,z+.091),tint(cream,i%2?.811:.934));
    }
  }
  for(const s of signs){
    const v=x+s*(w/2-.092);
    m.box(v,(a+b)/2,.181,b-a,y-.18,y+.125,cream);
    if(!m.near)continue;
    floorLamp(m,v-s*.175,(a+b)/2,.101,b-a-.221,y-.014);
    m.box(v,(a+b)/2,.156,b-a+.11,y-.281,y-.172,copper);
  }
  if(m.near)overhead(m,x,(a+b)/2,w,b-a,y-.31,top);
}
// The 2017 account describes a pale marble floor with dragon inlay.
// The spirals, antlers, cloud scrolls and azalea blossoms are drawn here.
function inlay(m) {
  const h=.159,slate=0x526762;
  const stroke=(path,w,c,height)=>{
    for(let i=1;i<path.length;i++)edge(m,path[i-1],path[i],d=>level(m,0,0,d+.03,w,height,c));
  };
  for(const x of [-4.31,0,4.31])m.frame(x,5.181,0,()=>{
    const pt=(r,a,h)=>[r*cos(a),h,r*sin(a)];
    for(let i=0;i<40;i++){
      const a=TAU*i/40,b=TAU*(i+1)/40;
      m.tri([0,h,0],pt(1.664,b,h),pt(1.664,a,h),0xe6d6bc);
      m.face(pt(1.678,a,h),pt(1.678,b,h),pt(1.742,b,h),pt(1.742,a,h),0x79624b);
      if(i%2===0)m.tri(pt(1.508,a,h+.024),pt(1.635,(a+b)/2,h+.024),pt(1.508,b,h+.024),brass);
    }
    for(const s of signs)m.frame(0,0,s===1?PI:0,()=>{
      const spine=[[-.21,-.146],[-.341,-.306],[-.349,-.529],[-.23,-.76],[.089,-.786],[.45,-.599],[.695,-.69],[.823,-.95]];
      const curl=[[-.025,-.15],[-.051,-.272],[.059,-.431],[.252,-.47],[.613,-.268],[.907,-.413],[1.028,-.741],[.891,-1.004],[.556,-1.159],[.151,-1.237],[-.393,-1.071],[-.693,-.77],[-.916,-.434],[-1.105,-.397],[-1.212,-.535]];
      stroke(curl,.092,slate,h+.024);
      stroke(spine,.073,brass,h+.024);
      stroke([[.363,-1.168],[.227,-1.379],[.496,-1.283]],.057,copper,h+.024);
      for(let i=0;i<4;i++){
        const p=.137*i;
        stroke([[-.451-p,-.86+p],[-.506-p,-1.046+p]],.056,copper,h+.027);
      }
      m.tri([-.997,h+.05,-.594],[-1.314,h+.05,-.314],[-.693,h+.05,-.371],slate);
      stroke([[-.93,-.452],[-.996,-.686],[-.906,-.808]],.046,slate,h+.026);
      stroke([[-.987,-.637],[-1.173,-.773]],.05,slate,h+.027);
      level(m,-1.061,-.453,.078,.075,h+.075,gold);
    });
  });
}
function blossoms(m) {
  for(const s of signs){
    const x=s*5.876;
    m.disc(x,4.587,.391,.112,.637,0x674031,10);
    m.disc(x,4.587,.432,.561,.684,copper,10);
    sphere(m,x,4.587,.493,.489,.843,.394,0x435b35,8);
    m.rect(x,4.587,.856,.855,1.529);
    for(let i=0;i<8;i++){
      const a=i*2.33,b=x+.279*sin(a),v=4.587+.28*cos(a),y=1.08+i*.076;
      m.beam([x,.824,4.587],[b,y,v],.039,0x596734);
      m.frame(b,v,a,()=>{
        for(let j=0;j<5;j++){
          const angle=(j-.746)*TAU/5;
          const q=(u,r)=>[r*sin(u),y+r*cos(u),r*.41];
          m.tri([0,y,0],q(angle-.594,.121),q(angle+.594,.121),i%2?0xd86981:0xead2cf);
        }
      });
    }
  }
}
function koryoCourt(m) {
  // Surveyed landing at 11 m. The paving stops before the road footway.
  level(m,33.99,-22.55,14.123,74.122,.041,0xd1c7b6,TEX.paving,1.27);
  level(m,33.99,24.191,14.123,19.348,.041,0xd1c7b6,TEX.paving,1.27);
  level(m,35.639,41.48,10.788,15.271,.049,0xcbbdad,TEX.paving,1.27);
  level(m,43.155,-1.197,4.121,97.21,.06,0xbeb4a4,TEX.paving,.883);
  for(const x of [40.936,44.847])level(m,x,-1.152,.177,97.15,.082,ash);
  for(const z of [-47.44,-38.54,-29.64,-20.74,4.7,13.6,22.5,31.4])
    level(m,33.997,z,14.04,.146,.084,0x917661);
}

// An original marquetry scene behind the arches. Stagger the layers to
// retain their gilded edges at the 2 cm position resolution.
function sunset(m,z) {
  const widths=[6.231,6.118,5.986,5.813];
  for(const [i,w] of widths.entries()){
    const h=3.841+i*.064,t=6.473-i*.064;
    front(m,0,z+.034+i*.036,w,h,t,[copper,gold,wine,0xffcb9f][i],i===3?TEX.clock:0,warm);
  }
  const ridge=(a,base,colour,d)=>{
    for(let j=1;j<a.length;j++){
      const x=-2.885+(j-1)*5.77/(a.length-1),u=x+5.77/(a.length-1);
      m.face([x,base,z+d],[u,base,z+d],[u,a[j],z+d],[x,a[j-1],z+d],colour);
    }
  };
  const sun=i=>[.218+.469*cos(i*TAU/24),5.433+.469*sin(i*TAU/24),z+.185];
  for(let i=0;i<24;i++)m.tri([.218,5.433,z+.185],sun(i),sun(i+1),0xffde9d,TEX.flame,flame);
  ridge([5.17,5.433,5.521,5.689,5.358,5.212,5.219,5.061,5.178,5.42,5.681,5.546,5.468],4.08,0xb77148,.236);
  ridge([5.551,5.218,5.417,5.101,4.993,5.119,4.712,4.634,4.768,5.051,5.34,5.099,5.282],4.079,0x804446,.299);
  ridge([4.827,4.91,4.726,4.611,4.365,4.267,4.368,4.515,4.644,4.643],4.08,0xeab676,.34);
  ridge([4.995,4.71,4.651,4.621,4.303,4.144,4.23,4.389,4.578,4.681,4.984],4.08,0x414f4d,.394);
  for(let k=0;k<12;k++){
    const x=(k%2?1:-1)*(1.812+.084*k),y=k%2?4.157:4.485,h=.62+((k*7)%6)*.102;
    for(let j=0;j<3;j++){
      const d=.425+(k%2)*.026+j*.026,r=.179-.038*j,b=y+j*.17;
      m.tri([x-r,b,z+d],[x+r,b,z+d],[x+.028,b+h*.682,z+d],k%3?0x36382d:0x505433);
    }
  }
  for(const s of signs){
    for(let j=0;j<4;j++){
      const x=s*(1.129+.227*j),h=5.843+.032*j;
      front(m,x,z+.224,.546+.137*(j%2),h,h+.046,0xffdbb5);
    }
  }
}

function koryoLobby(m) {
  const y=.12,z=-4.378,h=7.52;
  landing(m,0,4.98,17.924,18.856,y,0xf1e8d8,.914);
  inlay(m);
  blossoms(m);
  entry(m,12.846,z,y,3.784,true);
  wall(m,0,z,13.28,3.784,h,0xd1b58d,TEX.panel,12,4);
  sunset(m,z);
  for(const s of signs){
    m.frame(s*6.605,-2.209,s*PI/2,()=>wall(m,0,0,4.381,y,h,0xdeceb0,TEX.stone,5,8));
    m.box(s*7.665,-.11,2.75,.39,y,h,pearl,TEX.panel,1.5,1.3);
    m.rect(s*7.665,-.11,2.75,.401,h);
    for(const v of [1.018,5.947,9.773]){
      const x=s*6.774;
      m.box(x,v,.77,.812,y,5.079,pearl,TEX.stone,.94,.853);
      m.box(x,v,.889,.943,y-.03,.546,0x545255);
      m.box(x,v,.826,.856,.53,.614,brass);
      m.box(x,v,.948,.964,4.478,4.824,copper);
      for(const i of signs)strip(m,x+i*.299,v+.425,.052,.609,4.492,brass);
      m.rect(x,v,.94,.985,5.17);
    }
    // The side fascia bridges lamp pockets outside of the arched soffit.
    const x=s*7.68;
    m.box(x,5.071,2.587,10.703,4.68,7.555,0xe9d8b9);
    m.box(x,5.12,2.696,10.697,7.514,7.611,cream);
    overhead(m,x,5.092,2.558,10.674,4.661,7.561);
    for(let j=0;j<7;j++){
      const v=.684+1.431*j;
      floorLamp(m,x,v,.224,.222,4.646);
      floorLamp(m,s*5.781,-4+j*.554,.211,.185,5.56);
    }
    m.box(s*6.024,-2.385,1.187,4.263,5.614,h,0xe0c99e);
    celadon(m,s*7.664,9.763);
    planter(m,s*5.518,8.022,y,.923);
    planter(m,s*5.166,2.045,y,1.085);
    planter(m,s*5.337,-2.375,y,.874);
  }
  m.box(0,-2.344,13.495,4.187,h-.178,h+.142,pearl);
  m.box(0,5.078,14.333,10.696,h-.026,h+.525,0xe4cda9);
  for(const s of signs)vault(m,s*4.302,4.251);
  vault(m,0,4.352);
  for(const s of signs)m.box(s*2.176,5.044,.369,10.681,4.749,7.544,cream);
  m.box(0,5.223,17.977,10.561,h+.12,h+.535,cream);
  m.box(0,5.131,18.11,10.723,h+.514,h+.733,brick);
  // Open sides and three separate, unobstructed approaches to the glazing.
  overhead(m,0,-2.34,13.57,4.03,h-.239,h+.151);
  for(const s of signs)overhead(m,s*6.04,-2.379,1.16,4.2,5.54,h);
  for(const x of [-7.4,-6.109,-2.242,2.242,6.109,7.4])
    level(m,x,5.17,.153,18.427,y+.024,0x896747);
  for(const v of [-3.123,.385,9.084,10.609,13.746])level(m,0,v,17.862,.131,y+.047,0xa58667);
}

// Changgwang Street side, the six saw-tooth bays and the curved end
// window all belong to the same podium. Keep the small changes of course.
function koryoShop(m,w,side,service) {
  const h=10.328,a=service?-4.27:-.65;
  const n=max(1,round(w/(side?4.019:4.744))),bay=w/n;
  if(service)wall(m,0,0,w,a,.505,grey,TEX.stone,w/2,(.505-a)/.8);
  else front(m,0,0,w,a,.505,0x625c56);
  wall(m,0,0,w,.505,4.686,service?0x92857c:0x897c6f,TEX.glass,n*3,2);
  front(m,0,0,w,4.686,5.949,rose);
  wall(m,0,0,w,5.949,8.866,0x76695f,TEX.glass,n*3,1);
  front(m,0,0,w,8.866,h,rose);
  if(!m.near)return;
  m.rect(0,.129,w,.387,4.949);
  for(let j=0;j<n;j++){
    const x=bay*(j+.5)-w/2;
    const offset=side?.207:.166;
    for(const s of signs){
      const u=x+s*(bay/2-offset/2);
      m.box(u,.12,offset,.374,a,4.854,pearl);
      m.box(u,.13,offset*.951,.412,a,.441,grey);
      strip(m,x+s*.18*bay,.093,.057,.512,4.69,service?steel:brass);
      strip(m,x+s*(bay/2-.142),.103,.086,5.96,8.854,copper);
    }
    if(side){
      m.box(x,.214,bay*.88,.078,.501,.597,ash);
      m.box(x,.172,bay*.876,.122,3.161,3.292,copper);
      m.box(x,.103,bay*.85,.214,9.087,9.147,wine);
      for(let i=0;i<7;i++)for(const s of signs)
        front(m,x+s*.338*bay,.122,.146*bay,.688+.547*i,.929+.547*i,ash);
    }
    if(!service)
      front(m,x,.09,bay*.838,4.421,4.544,gold,TEX.flame,flame);
  }
  for(const [b,t,d,c] of [[4.59,4.72,.48,brick],[4.725,4.93,.41,ash],[5.886,5.99,.245,umber],[8.844,8.995,.235,copper],[10.179,10.363,.227,pearl]])
    m.box(0,d*.414,w,d,b,t,c);
}
function koryoPlinth(m) {
  const saw=[[3.08,58.8],[4.37,56.9],[7.29,58.8],[8.67,56.77],[11.81,58.79],[13.1,56.93],[15.77,58.66],[17.06,56.77],[19.98,58.65],[21.36,56.63],[24.5,58.67],[25.7,56.92]];
  const low=[[-34.73,36.94],[-8.48,36.91],[-8.5,50.6],[-.41,50.58],[-.42,56.52],...saw,[25.72,50.49],[31.47,50.45],
    [31.48,47.25],[31.5,38.97],[31.51,33.61],[26.78,33.64],[26.78,-1.72],[22.316,-1.72],[22.316,-15],[26.78,-15],
    [26.78,-57.78],[-34.73,-57.51]];
  const h=10.328;
  solid(m,low,h,0xb0a49e);
  contour(m,low,(w,i)=>{
    if(i>=23&&i<26||i===19)return;
    if(i===28){wall(m,0,0,w,-4.4,h,0xb49281,TEX.dorm,w/4.84,3);return;}
    koryoShop(m,w,i>=2&&i<19,i<=1||i>=27);
  });
  m.frame(26.78,-8.36,-PI/2,()=>{
    m.box(0,-2.176,13.304,4.533,7.531,h+.037,rose);
    m.rect(0,-2.176,13.288,4.521,h,7.521);
    if(m.near)koryoLobby(m);
    else{
      wall(m,0,-4.413,13.244,0,7.532,0x807058,TEX.glass,6,2);
      for(const s of signs)m.box(s*6.728,9.688,.833,.863,-.046,5.24,pearl);
      m.box(0,5.225,17.991,10.538,4.763,8.157,cream);
      for(let j=-1;j<=1;j++)front(m,4.23*j,10.56,4.046,4.799,6.41,brass,TEX.clock,warm);
    }
  });
  // The upper storey steps back behind the rose parapet.
  const upper=[[-34.686,36.86],[-8.605,36.79],[-8.576,50.506],[-.328,50.47],[-.309,56.476],...saw,
    [25.6,50.349],[31.368,50.33],[31.368,47.168],[31.371,39.023],[31.398,33.735],[16.59,33.73],
    [16.6,29.74],[12.71,29.74],[12.73,24.04],[-25.25,24.05],[-25.26,21.1],[-34.676,21.16]];
  cap(m,upper,14.36,ash);
  contour(m,upper,(w,i)=>{
    wall(m,0,0,w,h-.056,13.236,0x847368,TEX.glass,w/1.754,1);
    front(m,0,0,w,13.236,14.36,rose);
    if(m.near){
      strip(m,w/2-.27,.181,.507,10.31,14.716,brick,.343);
      if(i%2||i>=17)m.box(0,.167,w,.453,14.27,14.451,0xd19a8a);
      if(i>=4&&i<16){
        // Raised tooth dividers behind the angled upper openings.
        m.box(-w/2+.174,-.597,.336,1.362,13.166,14.946,rose);
        front(m,0,.055,w,11.706,11.805,0xc2ab95);
      }
    }
  });
  // A semiround window above a recessed base, on the southeast corner.
  const n=m.near?14:6;
  m.frame(31.484,43.101,-PI/2,()=>{
    const p=(i,r)=>[r*sin((i/n-.5)*PI),r*cos((i/n-.5)*PI)];
    for(let i=0;i<n;i++){
      const a=p(i,4.142),b=p(i+1,4.142);
      m.tri([0,14.426,.03],up(b,14.426),up(a,14.426),pearl);
      if(m.near)m.block([[0,.045],a,b],14.426);
      edge(m,a,b,w=>{
        front(m,0,0,w,-.783,.631,soot);
        wall(m,0,0,w,.631,4.154,0x635e58,TEX.glass);
        front(m,0,0,w,4.154,5.585,pink);
        wall(m,0,0,w,5.585,12.541,0x69696d,TEX.glass,1,2);
        front(m,0,0,w,12.541,14.426,rose);
        if(!m.near)return;
        if(i%2===0)strip(m,w*.5,.121,.106,5.52,12.62,copper,.155);
        for(const y of [4.17,4.56,5.49,12.505,14.347])m.box(0,.118,w+.102,.266,y,y+.108,brass);
      });
    }
    for(const s of signs){
      m.box(s*4.408,.08,1.096,.884,-.603,14.467,rose);
      m.rect(s*4.408,.08,1.096,.884,14.467);
    }
  });
  if(!m.near)return;
  for(const [x,z,n] of [[-30.213,-41.9,4],[-14,-48,5],[13,13,2]]){
    for(let i=0;i<n;i++){
      const u=x+i*4.072;
      m.box(u,z,3.676,3.783,h-.074,h+1.271,steel);
      m.box(u,z,3.762,3.946,h+1.182,h+1.457,blue);
      m.disc(u,z,1.339,h+1.42,h+1.624,grey,12);
      m.disc(u,z,1.168,h+1.59,h+1.675,soot,12);
    }
  }
  for(const [x,z,w,d] of [[11.3,-24.4,17.821,4.84],[15.1,-43.81,15.6,9.25],[-2.16,39.8,8.41,8.016]]){
    const base=z>26?14.33:h;
    m.box(x,z,w,d,base-.051,base+2.351,0xb59c8a,TEX.panel,3,1);
    m.box(x,z,w+.393,d+.34,base+2.323,base+2.46,ash);
    for(let i=1;i<5;i++)front(m,x,z+d/2+.059,w*.84,base+i*.347,base+i*.347+.171,steel);
  }
}
function streetLight(m,x,z,h) {
  m.disc(x,z,.126,-.711,h,steel,7);
  m.disc(x,z,.287,-.549,.553,soot,7);
  m.rect(x,z,.458,.458,h);
  m.beam([x,h-.756,z],[x-.831,h,z],.129,steel);
  m.box(x-.891,z,1.602,.617,h-.088,h+.139,ash);
  floorLamp(m,x-1.113,z,.942,.456,h-.132);
}

export function koryo(m) {
  koryoPlinth(m);
  koryoShaft(m,-9.448,13.359,1);
  koryoShaft(m,-9.292,-22.311,-1);
  koryoWalkway(m);
  for(const [i,z] of [-38.6,15.41,31.13,49.927].entries())planting(m,42.447,z,5.988+.411*(i%3),i+1);
  if(!m.near)return;
  koryoCourt(m);
  for(const z of [-42.311,-22.92,6.566,36.824,53.653])streetLight(m,43.108,z,6.456);
  for(const z of [-45.31,-25.046,7.231,21.284,40.711]){
    const u=z>32?37.76:29.266;
    m.box(u,z,1.313,3.388,-.41,.522,ash);
    m.rect(u,z,1.361,3.458,1.576);
    for(let i=-1;i<=1;i++)sphere(m,u,z+1.059*i,.607,.633,.866,.783,[0x4f643d,0x3f5c31,0x4b6136][i+1]);
  }
}

// Yanggakdo. The tower is a triangle. The long face and the porte cochere
// share the same diagonal, a little over 45 degrees from the podium axes.
const islandDoor=(m,fn)=>m.frame(7.28,51.31,PI/4,fn);
const silverWhite=0xf3f5f6, aluminium=0xd0d3d5;
const delta=[[-7.79,7.26],[4.74,19.96],[6.63,20.55],[32.83,47.07],[33.42,48.97],[47.2,62.9],
  [47.12,58.46],[49.12,13.47],[41.86,20.47],[39.5,18.08],[49.3,8.61]];
const lifts=[
  [[19.91,33.99],[19.76,34.12],[19.9,35.1],[20.6,35.82],[21.58,36.01],[21.75,35.85]],
  [[24.32,38.46],[24.1,38.65],[24.24,39.62],[24.93,40.35],[25.91,40.53],[26.15,40.31]]
];
function silverLift(m,ring) {
  cap(m,ring,155.163,steel);
  for(let i=1;i<ring.length;i++)edge(m,ring[i-1],ring[i],w=>{
    front(m,0,0,w,9.82,155.163,0x26303c);
    if(!m.near)return;
    strip(m,-w/2,.04,.06,9.869,155.17,steel,.064);
    for(let j=1;j<43;j++){
      const y=10.029+j*3.362;
      front(m,0,.03,w,y,y+.063,steel);
    }
  });
}
function glassRooms(m,left,right,y,t,columns,rows,facade,accent) {
  const w=right-left,bay=w/columns;
  if(!m.near){
    wall(m,(left+right)/2,0,w,y,t,facade,TEX.dorm,columns,rows);
    return;
  }
  const dy=(t-y)/rows;
  front(m,(left+right)/2,-.102,w,y,t,steel);
  for(let j=0;j<columns;j++){
    const x=left+(j+.5)*bay;
    const weight=(j+columns)%6;
    const skin=tint(facade,[.978,.965,.998,.99,.973,.991][weight]);
    // Twin casements. Every opaque bay has a vertical translucent line,
    // a projecting sill and a reflected daylight band across the glass.
    const light=patch(151,185+weight,25.81,35);
    if(accent){
      for(const s of signs)front(m,x+s*bay*.39625,.023,bay*.2075,y,t,skin,TEX.clock,light);
    }
    for(let i=0;i<rows;i++){
      const b=y+dy*i,u=b+.238*dy,v=b+.719*dy;
      const width=bay*.585;
      const frame=(j*17+i*7+23)%64;
      const pane=patch(6+(frame%8)*32,6+Math.floor(frame/8)*32,20,17);
      front(m,x,-.048,width,u,v,0xe9eff3,TEX.dorm,pane);
      const s=tint(skin,1+((i*7+j*31)%5-2)*.009);
      if(!accent&&i===0)for(const sign of signs)
        front(m,x+sign*bay*.39625,0,bay*.2075,y,t,s);
      const k=(i?.719*dy-dy:0)+b;
      front(m,x,0,width,k,u,s);
      if(i===rows-1)front(m,x,0,width,v,t,s);
      // An occasional open half, as in the exterior photographs.
      if((i*89+j*31+17)%137<2)front(m,x+.147*bay,-.023,.256*bay,u+.059,v-.064,soot);
      const a=x-width/2,r=x+width/2;
      m.face([a,v,-.062],[r,v,-.062],[r,v,.053],[a,v,.053],steel);
      m.face([a,u,-.064],[r,u,-.064],[r,u,.101],[a,u,.101],blue);
      front(m,x,.083,width+.104,u-.077,u,0x98a1a9);
      if(accent)front(m,x,.036,.051,u,v,silverWhite);
    }
    front(m,left+j*bay,.053,.052,y,t,0xb6bdc0);
  }
  for(let j=1;j<rows;j++){
    const h=y+j*dy;
    front(m,(left+right)/2,.057,w,h,h+.057,0xb1bcc0);
  }
}
function riverFront(m,w) {
  // The two long, smoke-coloured lift housings divide the facade
  // asymmetrically into five, one and three bays.
  const h=150.21,left=-w/2,a=.254,b=2.871,c=6.534,d=9.136;
  glassRooms(m,left,a,12.542,h,5,42,silverWhite,true);
  glassRooms(m,d,w/2,12.542,h,3,42,silverWhite,true);
  wall(m,(b+c)/2,0,c-b,12.542,155,0x8f9eac,TEX.glass,3,43);
  for(const [s,t] of [[a,b],[c,d]])front(m,(s+t)/2,-.046,t-s,10.31,155,black);
  for(const [s,t,n] of [[left,a,5],[d,w/2,3]]){
    wall(m,(s+t)/2,0,t-s,h,155,silverWhite,TEX.panel,2*n,2);
    for(let i=0;i<n;i++){
      const x=s+(t-s)*(i+.5)/n;
      front(m,x,.071,(t-s)*.59/n,h+.062,153.41,0x52575c);
      if(m.near)for(let j=0;j<9;j++)front(m,x,.114,(t-s)*.602/n,h+.093+j*.362,h+.183+j*.362,grey);
    }
  }
}
function islandEdge(m,w,i) {
  if(i===2)return riverFront(m,w);
  const y=4.57;
  if(i===0||i===4){
    // Blank side cheeks in brushed aluminium. Each storey has a fine
    // horizontal break, the shadowed returns continue all the way down.
    wall(m,0,0,w,y,155,silverWhite,TEX.panel,round(w/1.729),45);
    if(m.near){
      for(let s of signs)strip(m,s*(w/2-.123),.173,.244,9,155,pearl,.19);
      const x=(i===0?1:-1)*(w/2-.733);
      front(m,x,.068,.886,10.287,154.828,blue,TEX.clock,patch(151,198.9,25.63,48.8));
    }
  } else if(i===6||i===10){
    const n=i===6?12:15,bay=w/n;
    const h=149.715;
    wall(m,0,0,w,y,9.999,0x939da4,TEX.glass,n,2);
    for(let j=0;j<n;j++){
      const x=bay*(j+.5)-w/2;
      front(m,x,0,bay,9.999,15.783,silver);
      if(j%2===0)front(m,x,.05,bay*.59,10.107,15.553,0x313844);
    }
    glassRooms(m,-w/2,w/2,15.78,h,n,40,0xebeef0,false);
    wall(m,0,0,w,h,155,silver,TEX.panel,n*2,2);
    for(let j=1;j<n;j+=2){
      const x=bay*(j+.5)-w/2;
      front(m,x,.058,bay*.62,h+.125,153.663,0x40454a);
      if(m.near)for(let k=0;k<9;k++)front(m,x,.116,bay*.64,h+.278+k*.366,h+.389+k*.366,grey);
    }
  } else if(i===5||i===7||i===8){
    wall(m,0,0,w,y,155,0x757e85,TEX.glass,w/1.13,44);
    if(m.near){
      for(const s of signs)strip(m,s*(w/2-.094),.106,.117,6.13,155,steel,.176);
      for(let k=1;k<44;k++)front(m,0,.049,w,7.512+3.311*k,7.66+3.311*k,steel);
    }
  } else {
    wall(m,0,0,w,y,155,i===1||i===3?blue:silver,TEX.panel,max(1,w/1.64),44);
    if(m.near){
      if(i===9)wall(m,0,.081,w*.72,9.4,153.2,0xbec3c4,TEX.dorm,3,44);
      else front(m,0,.069,w*.708,10.218,154.665,blue,TEX.clock,cool);
    }
  }
}
function islandTower(m) {
  cap(m,delta,155,0xd8dee1);
  contour(m,delta,(w,i)=>islandEdge(m,w,i));
  for(const ring of lifts)silverLift(m,ring);
  restaurant(m,31.23,29.42,true);
  if(!m.near)return;
  contour(m,delta,(w,i)=>{
    m.box(0,.029,w,.248,154.81,155.203,silver);
    if(i!==1&&i!==3&&i!==7&&i!==9)
      for(let j=0;j<w/4.76;j++)m.box(-w*.5+j*4.76+.158,0,.158,.312,154.219,155.44,steel);
  });
  for(const [x,z,w,d] of [[11.63,14.41,7.14,4.217],[40.134,46.618,5.23,4.413],[32.044,11.66,4.381,3.386]]){
    m.box(x,z,w,d,154.91,156.44,grey,TEX.panel,2,1);
    m.box(x,z,w+.421,d+.3,156.414,156.65,blue);
    for(const s of signs)m.disc(x+s*w*.223,z,.896,156.625,156.933,steel,12);
  }
}

// Letter forms for the small three-line brass sign on the arrival pier.
// Each digit describes one coordinate on a 4 by 7 grid.
const characters={
  Y:'0733 6733 3330',A:'003760 1252',N:'00076067',G:'66571706011050626333',
  K:'0007 0267 2460',D:'00074766614000',O:'105061665717060110',
  I:'3037 1050 1757',T:'3037 0767',E:'67070060 0353',R:'00074766645303 3360',
  L:'070060',H:'0007 6067 0363'
};
function brassLetters(m,x,z) {
  for(const [j,text] of ['YANGGAKDO','INTERNATIONAL','HOTEL'].entries()){
    const y=2.834-j*.304,k=.0191;
    for(let i=0;i<text.length;i++){
      const dx=x+(i-(text.length-1)*.5)*.171;
      for(const cut of characters[text[i]].split(' ')){
        for(let j=3;j<cut.length;j+=2){
          const a=dx+(+cut[j-3]-3)*k,b=y+cut[j-2]*.035;
          const s=dx+(+cut[j-1]-3)*k,t=y+cut[j]*.035;
          const len=hypot(s-a,t-b),u=.0164*(t-b)/len,v=.0164*(a-s)/len;
          for(const [p,q,d,c] of [[.012,-.009,-.026,0x876331],[0,0,0,0xdab16c]])
            m.face([a+p+u,b+q+v,z+d],[s+p+u,t+q+v,z+d],[s+p-u,t+q-v,z+d],[a+p-u,b+q-v,z+d],c);
        }
      }
    }
  }
}
function whitePorch(m) {
  const y=.123,w=17.53,b=.016,r=13.909,t=5.218,low=3.703;
  if(!m.near){
    level(m,0,6.161,w+.354,16.555,y,0xcfcec7);
    for(const s of signs){
      front(m,s*4.42,-1.812,5.14,y,low,glass);
      m.box(s*7.925,1.112,1.679,2.461,0,low,silver);
    }
    hotelAtrium(m,characters);
    for(const s of signs)m.box(s*7.538,12.758,2.398,2.369,0,low,silver);
    m.box(0,(r+b)/2,w,r-b,low,t,silver);
    return;
  }
  landing(m,0,6.161,w+.354,16.555,y,0xcfcec7,1.21);
  for(const s of signs){
    m.frame(s*4.42,0,0,()=>entry(m,5.14,-1.87,y,3.713,false));
  }
  hotelAtrium(m,characters);
  for(const s of signs){
    m.frame(s*7.01,-1.007,s*PI/2,()=>front(m,0,0,2.011,y,low,aluminium));
    for(const v of [1.112,12.688]){
      const width=v>8?2.394:1.679,x=s*(w/2-width/2);
      m.box(x,v,width,2.461,.052,low+.141,0xf2f6f6,TEX.panel,1.242,1.224);
      m.box(x,v,width+.088,2.518,.063,.375,steel);
      m.box(x,v,width+.059,2.532,.371,.453,0xbebeb6);
      m.rect(x,v,width+.089,2.534,low+.21);
    }
    // Dark rails reflect the light spilling from the vestibule.
    m.box(s*7.977,6.733,1.465,9.911,3.346,low+.071,steel,TEX.panel,.79,1);
    m.box(s*8.698,6.743,.187,10.209,3.274,low+.144,silver);
    floorLamp(m,s*7.417,6.804,.209,9.927,3.308);
    overhead(m,s*7.966,6.743,1.61,10.15,3.26,low+.08);
    for(const u of [6.07,7.611])level(m,s*u,6.202,.224,16.26,.15,grey);
  }
  front(m,7.568,13.953,2.322,2.131,3.219,0xd1d8df);
  brassLetters(m,7.568,14.023);
  overhead(m,0,6.027,w,15.818,low-.067,t);
  m.box(0,5.963,w,15.899,low,t,silverWhite,TEX.panel,1.725,1.627);
  m.box(0,5.93,w+.12,15.925,t-.072,t+.12,0xc1c9cb);
  m.box(0,6.083,w-.921,14.921,t+.079,t+.213,ash);
  level(m,0,6.211,13.96,15.187,low-.051,0xaeb7bb,TEX.panel,1.468);
  for(let i=-3;i<=3;i++){
    const x=i*1.85;
    m.box(x,6.23,.103,14.441,low-.12,low+.02,steel);
    if(i%2)for(let j=0;j<6;j++)floorLamp(m,x,1.92*j+1.308,.337,.419,low-.15);
  }
  front(m,0,13.972,w-.091,3.664,3.812,blue);
  front(m,0,13.91,w-.3,t-.18,t-.087,0xa4b2b7);
}
function podiumGlass(m,x,z,w,t) {
  const n=max(1,round(w/1.363));
  wall(m,x,z,w,.278,t,0xb6ad99,TEX.glass,n,2);
  front(m,x,z,w,-.416,.278,steel);
  if(!m.near)return;
  m.rect(x,z+.109,w,.307,t);
  const l=x-w/2;
  for(let j=0;j<=n;j++){
    const p=l+w*j/n;
    strip(m,p,z+.108,j%6?.077:.126,.222,t,pearl,.145);
    if(j%3===1)for(const f of [0,1]){
      const height=.609+f*3.456;
      front(m,p+.316,z+.033,.067,height,height+1.876,0x858a88);
    }
  }
  m.box(x,z+.066,w,.209,3.431,3.57,blue);
  m.box(x,z+.134,w,.321,t-.084,t+.094,pearl);
  m.box(x,z+.137,w,.313,.278,.355,ash);
}
function roofFlood(m,x,z,y) {
  m.frame(x,z,0,()=>{
    m.box(0,0,.231,.264,y,y+.41,steel);
    for(let i=0;i<10;i++){
      const pt=(k,d,r)=>[r*cos(k*TAU/10),y+.479+r*sin(k*TAU/10),d];
      m.face(pt(i,.26,.26),pt(i+1,.26,.26),pt(i+1,-.21,.291),pt(i,-.21,.291),grey);
      m.tri([0,y+.479,.26],pt(i,.26,.26),pt(i+1,.26,.26),black);
      m.tri([0,y+.479,-.213],pt(i,-.214,.28),pt(i+1,-.214,.28),cream,TEX.flame,flame);
    }
  });
}
function riverEave(m) {
  // Long run of green glass, then the folded white metal roof climbing to
  // a narrow black vent at the foot of the tower.
  const l=-45.1,r=42.547,t=6.674;
  for(const [a,b] of [[l,-7.02],[7.02,r]])podiumGlass(m,(a+b)/2,0,b-a,t);
  wall(m,0,-.032,14.111,3.663,t,0xb4ab93,TEX.glass,10,1);
  for(const [a,b] of [[-57.97,l],[r,46.829]])podiumGlass(m,(a+b)/2,0,b-a,4.97);
  const A=[l,t,-4.332],B=[r,t,-4.332],C=[27.426,12.663,-20.013],D=[-41.809,12.662,-20.432];
  level(m,(l+r)/2,-2.141,r-l,4.402,t,0xcfd6d7);
  for(const x of [l,r])m.face([x,4.909,-4.34],[x,4.909,0],[x,t,0],[x,t,-4.34],blue);
  m.wall(A,B,D,C,silverWhite,TEX.panel,56,1);
  for(const [a,b]of [[l,-30],[23.44,r]]){
    m.face([a,4.536,-4.332],[b,4.536,-4.332],[b,t,-4.332],[a,t,-4.332],0xc7c2c2);
  }
  m.wall([l,4.892,-4.332],[-41.809,4.892,-20.432],A,D,aluminium,TEX.panel,9,2);
  m.wall([r,4.892,-4.332],[27.426,4.892,-20.013],B,C,silver,TEX.panel,12,2);
  m.face([D[0],4.31,D[2]],[C[0],4.31,C[2]],C,D,ash);
  m.box(-7.192,-19.995,69.246,.881,12.515,12.921,steel);
  if(!m.near)return;
  for(const [a,b] of [[A,D],[B,C]]){
    m.beam(a,b,.27,steel);
    for(let j=1;j<6;j++){
      const [x,y,z]=mix(a,b,j/6);
      m.box(x,z,.129,.13,4.882,y+.078,blue);
    }
  }
  for(let i=0;i<=69;i++){
    const a=mix(A,B,i/69),b=mix(D,C,i/69);
    a[1]+=.079;b[1]+=.071;
    m.beam(a,b,.092,i%4?aluminium:grey);
    m.box(b[0],b[2]+.47,.129,.148,12.556,12.963,silverWhite);
  }
  m.box(-7.19,-19.726,69.444,1.221,12.932,13.105,pearl);
  m.box(-1.22,-4.239,r-l+.544,.418,t-.061,t+.226,pearl);
  for(const x of [-39,-21,-2,18,35])roofFlood(m,x,-3.79,t);
  for(let i=-3;i<=3;i++){
    const x=i*2.636;
    m.box(x,13.882,.424,.229,5.082,5.463,steel);
    front(m,x,14.018,.348,5.147,5.371,cream,TEX.flame,flame);
  }
}

function sideGallery(m,w,portal=false,plain=false) {
  const n=max(1,round(w/4.711)),d=w/n;
  wall(m,0,0,w,-4.1,.54,grey,TEX.stone,w/2,5);
  if(plain||w<2.397)wall(m,0,0,w,.54,4.397,aluminium,TEX.panel,w/1.733,3);
  else wall(m,0,0,w,.54,4.397,portal?0x7d878b:0xa1a6a4,TEX.glass,2*n,2);
  front(m,0,0,w,4.397,4.976,blue);
  if(!m.near)return;
  m.rect(0,portal?.113:.027,w,portal?.37:.194,5.049);
  for(let j=0;j<n;j++){
    const v=d*(j+.5)-w/2;
    strip(m,v-d/2+.131,.104,.235,.231,4.63,silver,.134);
    if(plain||w<2.397)continue;
    for(const s of signs)front(m,v+s*d*.283,.044,.086,.541,4.411,ash);
    const span=d*.778;
    if(portal&&w>4.011){
      wall(m,v,.163,span,.067,3.679,0x687070,TEX.glass,2,2);
      m.box(v,.358,span+.354,.61,3.707,3.911,silver);
      m.box(v,.317,span+.408,.668,3.879,4.014,steel);
      m.box(v,.181,.132,.186,.055,3.72,grey);
      for(const s of signs){
        m.box(v+s*span/2,.187,.16,.238,.041,3.766,blue);
        m.box(v+s*.147,.244,.061,.175,1.085,1.875,ash);
      }
      floorLamp(m,v,.436,span*.873,.19,3.677);
    }
  }
  m.box(0,.079,w+.044,.31,4.794,5.049,silverWhite);
  if(!plain){
    m.box(0,.052,w,.222,4.28,4.434,steel);
    if(!portal)m.box(0,.028,w,.133,2.671,2.863,ash);
  }
}
function secondPorch(m) {
  // The smaller, offset canopy belongs to the low riverside wing.
  edge(m,[-74.93,24.88],[-67.39,18.15],w=>{
    m.box(0,5.437,w,11.202,4.186,5.003,aluminium);
    for(const s of signs){
      const x=s*(w/2-.611);
      m.box(x,10.338,1.221,1.378,-.172,4.28,silver);
      m.rect(x,10.338,1.221,1.378,4.29);
    }
    if(!m.near)return;
    overhead(m,0,5.434,w,11.207,4.011,5.055);
    landing(m,0,6.175,w+.344,12.193,.161,0xbebbb3,1.09);
    m.box(0,5.497,w+.133,11.294,4.927,5.116,pearl);
    m.box(0,5.489,w-.552,10.663,5.091,5.192,ash);
    for(let j=-2;j<=2;j++){
      const x=j*1.982;
      m.box(x,5.343,.235,10.991,4.136,4.315,grey);
      for(let i=0;i<4;i++)floorLamp(m,x,2+2.647*i,.254,.691,4.109);
    }
  });
}
function basinHall(m) {
  const x=-95.237,z=-1.571;
  const n=m.near?40:16;
  m.ring(x,z,11.098,11.044,-1.274,11.098,11.044,4.583,grey,n,null,0,TEX.panel,3);
  m.disc(x,z,11.259,4.511,5.096,blue,n);
  m.ring(x,z,11,11,5.082,11,11,8.52,0x8a9f9c,n,null,0,TEX.glass,2);
  m.disc(x,z,11.311,8.48,9.082,silver,n);
  m.frame(x,z,.817,()=>m.box(0,0,24.787,9.132,4.67,9.12,aluminium,TEX.panel,2.21,1.54));
  if(!m.near)return;
  m.ring(x,z,6.476,6.476,9.017,4.644,4.644,9.682,steel,24);
  m.disc(x,z,4.316,9.618,9.764,0x858e8d,24);
  for(let j=0;j<20;j++)m.frame(x,z,TAU*j/20,()=>{
    m.box(0,11,.172,.304,5.024,8.514,silver);
    m.box(0,11.081,.347,.37,5.061,5.743,grey);
  });
  for(let j=0;j<10;j++)m.frame(x,z,TAU*j/10,()=>m.beam([0,9.71,4.682],[0,9.131,6.384],.097,blue));
}
function westWing(m) {
  const line=[[-77.14,-23.67],[-77.43,.26],[-89.62,11.14],[-85.76,15.37],[-72.5,3.52],[-29.34,4.89],
    [-21.38,.99],[-15.13,1.19],[-14.84,-21.71]];
  cap(m,line,7.074,ash);
  contour(m,line,w=>{
    wall(m,0,0,w,4.679,6.67,0x929c9e,TEX.glass,max(1,round(w/1.86)),1);
    front(m,0,0,w,6.67,7.076,aluminium);
    if(m.near)m.box(0,.09,w,.306,6.935,7.227,silver);
  });
  const trim=[[-102.78,9.57],[-97.33,15.19],[-85.76,15.37],[-89.62,11.14],[-93.94,11.11],[-94.03,8.726],[-99.97,7.65]];
  cap(m,trim,6.991,aluminium);
  contour(m,trim,w=>wall(m,0,0,w,4.818,6.991,silver,TEX.panel,w/1.738,1));
  basinHall(m);
  if(!m.near)return;
  for(const [x,z,w,d] of [[-59,-8.4,29.127,12.511],[-29.118,-11.61,19.171,13.281],[-73.934,-17.277,4.494,7.682]]){
    m.frame(x,z,.032,()=>{
      m.box(0,0,w,d,6.89,7.536,0xb9b8ab);
      m.ring(0,0,w*.257,d*.344,7.379,w*.243,d*.329,8.246,0x797e7c,16,0xb5bdbd);
      for(let i=-1;i<=1;i++)m.box(0,d*.128*i,w*.41,.176,8.169,8.316,steel);
    });
  }
  for(let i=0;i<4;i++){
    const u=-59.379+5.282*i;
    m.box(u,6.692,4.548,2.879,4.93,6.128,ash);
    m.box(u,6.692,4.687,3.022,6.021,6.335,blue);
    for(const s of signs)m.disc(u+s*1.095,6.692,.821,6.283,6.445,steel,10);
  }
}
function steppingGarden(m,x,z,angle,n,width) {
  m.frame(x,z,angle,()=>{
    for(let j=0;j<n;j++){
      const u=j*1.473,t=7.671-j*.487;
      m.box(0,u,width,1.481,4.788,t,0xccc7be,TEX.stone,1.81,.79);
      if(!m.near)continue;
      m.box(0,u,width+.186,1.522,t-.112,t+.096,pearl);
      m.box(0,u,width-.274,1.212,t+.066,t+.156,0x554335);
      const count=max(1,round(width/1.334));
      for(let i=0;i<count;i++)sphere(m,1.301*(i+(1-count)/2),u,.768,.705,t+.558,.743,0x465c33,8);
    }
  });
}
// The staircase in the 2015 photograph is a sequence of planted stone
// beds, not the public path. Taper each step to fit the mapped projection.
function riverSteps(m) {
  const n=m.near?11:6;
  const p=i=>mix([69.79,-11],[69.98,-27.31],i/n),q=i=>mix([63.35,-11.52],[63.54,-27.52],i/n);
  for(let i=0;i<n;i++){
    const a=p(i),b=p(i+1),c=q(i+1),d=q(i),h=5.184-4.412*i/(n-1);
    const ring=[a,b,c,d];
    m.block(ring,h+.816);
    cap(m,ring,h,0x706352);
    for(let j=0;j<3;j++){
      const l=ring[j],r=ring[j+1],lo=j===1?max(-.569,i===n-1?-.569:h-4.493/(n-1)):-.569;
      const t=max(lo,h-.842);
      if(lo<t)m.wall(up(l,lo),up(r,lo),up(l,t),up(r,t),0x968e84,m.near?TEX.stone:0,span(l,r)/1.15,t/.388);
      m.wall(up(l,t),up(r,t),up(l,h),up(r,h),0xddd5c7,m.near?TEX.stone:0,span(l,r)/.958,2);
      if(!m.near)continue;
      edge(m,l,r,w=>m.box(0,.035,w+.071,.179,h-.092,h+.046,pearl));
    }
    if(m.near){
      const start=mix(a,b,.507),end=mix(d,c,.508);
      for(let j=0;j<5;j++){
        const [x,z]=mix(start,end,(j+.5)/5);
        sphere(m,x,z,.752,.767,h+.474,.627,j%2?0x3c5432:0x3d5931,7);
      }
    } else {
      const centre=mix(mix(a,b,.5),mix(d,c,.5),.5);
      m.box(...centre,6.082,2.298,h-.116,h+.777,0x425539);
    }
  }
  // The low band at the top of the hedges continues above the door.
  edge(m,[77.72,-2.45],[69.79,-11],w=>{
    m.box(0,-.473,w,.986,4.936,5.267,0xcac1b0);
    if(m.near)for(let i=-4;i<=4;i++)sphere(m,i*1.247,-.444,.756,.592,5.614,.632,i%2?0x495c31:0x466039);
  });
}
function riverDoor(m,w) {
  front(m,0,0,w,-.876,4.976,0x8f8c80);
  if(!m.near){
    front(m,0,.056,w*.73,0,3.617,soot);
    return;
  }
  wall(m,0,.052,w,-.153,4.923,0xaaa99c,TEX.panel,w/1.117,5);
  wall(m,.313,.117,w*.726,.172,3.679,0x505659,TEX.glass,5,2);
  m.box(0,.156,w,.521,3.657,4.156,0xbbb6a9,TEX.panel,w/1.061,1);
  m.box(0,.371,w+.123,.456,4.091,4.974,pearl,TEX.stone,w/1.17,2);
  m.rect(0,.179,w,.628,5.018);
  m.rect(0,.395,w,.452,5.136,3.54);
  for(const [x,width] of [[-4.822,1.968],[4.998,1.641],[.062,.866]]){
    m.box(x,.176,width,.633,-.311,3.796,0xb1afa5,TEX.panel,1.133,.903);
    m.box(x,.318,width+.119,.538,-.222,.391,0x696a60);
  }
  for(const s of signs){
    const x=s*2.332;
    wall(m,x,.173,3.353,.018,2.642,0x4c524c,TEX.glass,2,1);
    for(const i of [-1,0,1])strip(m,x+1.083*i,.238,.102,.033,2.72,grey,.116);
    m.box(x,.219,3.489,.194,2.654,2.836,0x716b64);
    floorLamp(m,x,.364,2.626,.168,3.584);
  }
  // Dark reveal and a framed bronze panel between the two leaves.
  m.box(.062,.494,.725,.11,.473,2.912,copper);
  front(m,.062,.589,.554,.642,2.69,0x806c58,TEX.clock,cool);
  front(m,.062,.576,.616,2.997,3.084,cream,TEX.flame,flame);
  level(m,0,3.642,w+.619,7.674,.055,0xb0aaa0,TEX.paving,1.22);
}
function galleryRoof(m) {
  // Broad pale seams on the low east section and offset raised lights
  // above the planted court. Positions of the equipment are estimated.
  const ring=[[50.368,10.09],[57.387,31.91],[68.445,34.32],[68.741,11.067],[63.77,8.117]];
  cap(m,ring,5.371,0xc3c2b6);
  contour(m,ring,w=>front(m,0,0,w,4.769,5.371,ash));
  if(!m.near)return;
  for(const [x,z,w,d] of [[76.238,20.926,12.384,22.857],[66.926,43.499,8.141,8.386],[54.186,45.614,6.123,17.969]]){
    m.frame(x,z,.022,()=>{
      m.box(0,0,w,d,4.74,5.534,aluminium);
      level(m,0,0,w,d,5.604,0xcfcdc5,TEX.panel,3.021);
      const n=max(1,round(d/5.727));
      for(let i=0;i<n;i++){
        const u=(i-(n-1)*.5)*d/n;
        m.box(0,u,w*.819,2.906,5.452,5.841,0x77888a);
        for(const s of signs){
          const a=-w*.371,b=w*.371;
          m.wall([a,5.83,u+s*1.308],[b,5.83,u+s*1.308],[a,6.366,u],[b,6.366,u],0x919c98,TEX.glass,w/1.43,1);
          m.tri([s*b,5.83,u-1.308],[s*b,5.83,u+1.308],[s*b,6.366,u],blue);
        }
      }
    });
  }
  // Tilted rooftop dish visible over the glazed room.
  m.frame(48.597,-11.028,2.964,()=>{
    const pt=(i,r,d)=>[r*cos(i*TAU/18),9.243+r*.822*sin(i*TAU/18)+.514*d,d-.636*r*sin(i*TAU/18)];
    m.disc(0,0,.166,6.346,9.32,grey,10);
    for(let i=0;i<18;i++){
      m.tri(pt(0,0,-.295),pt(i,1.34,.013),pt(i+1,1.34,.013),ash);
      if(i%3===0)m.beam(pt(i,1.28,.014),pt(0,0,.883),.039,steel);
    }
  });
}

function riverTerrace(m) {
  // The river photograph shows a faceted bronze-green gallery, planted
  // steps and a low entrance on the corner below the rear glass return.
  const wing=[[47.894,33.902],[68.308,34.212],[68.579,11.814],[62.005,11.379],
    [54.417,3.433],[54.727,-11.659],[46.599,-20.217],[26.747,-20.816],[22.417,-17.456],
    [-1.25,-17.409],[-7.429,-11.056],[1.133,7.338],[49.3,8.61]];
  cap(m,wing,6.697,grey);
  contour(m,wing,(w,i)=>{
    if(i>=11)return;
    wall(m,0,0,w,4.767,6.697,silver,TEX.panel,round(w/1.826),1);
  });
  m.frame(53.567,-5.773,.146,()=>{
    const n=m.near?18:8;
    const p=i=>[11.135*cos(i*TAU/n),7.695*sin(i*TAU/n)];
    for(let i=0;i<n;i++)edge(m,p(i+1),p(i),w=>{
      wall(m,0,0,w,4.311,8.711,0x95988b,TEX.glass,2,1);
      front(m,0,0,w,8.711,9.093,ash);
      if(m.near){
        strip(m,w/2-.058,.081,.128,4.869,8.796,silver);
        front(m,0,.062,w,8.452,8.527,gold,TEX.clock,cool);
      }
    });
    cap(m,Array.from({length:n},(_,i)=>p(i)),9.091,0xbec0bb);
  });
  steppingGarden(m,43.877,-12.114,PI,5,6.104);
  riverSteps(m);
  galleryRoof(m);
  steppingGarden(m,56.973,12.966,-1.028,5,7.513);
  if(!m.near)return;
  for(let i=0;i<7;i++){
    const x=4.33+5.04*i;
    m.box(x,-8.14,4.417,4.887,6.567,7.953,blue,TEX.panel,2.373,1.762);
    m.disc(x,-8.14,1.736,7.741,8.133,steel,12);
  }
  for(const [x,z,w,d] of [[7.323,-2.727,22.08,4.449],[24.86,.616,9.54,7.662],[43.833,-3.76,7.56,9.384]]){
    m.box(x,z,w,d,6.659,7.611,aluminium,TEX.panel,3.26,.89);
    m.box(x,z,w+.171,d+.19,7.542,7.838,blue);
    wall(m,x,z+d/2+.041,w*.79,6.798,7.419,0xa1a89e,TEX.glass,w/2.32,1);
  }
}

function islandPlinth(m) {
  // Omit both mapped roof projections from the solid footprint. They
  // are built independently with clear headroom below the beams.
  const door=(u,v)=>[7.28+(u-v)*Math.SQRT1_2,51.31+(u+v)*Math.SQRT1_2];
  const court=[[-33.71,10.28],[40.39,84.46]];
  const east=[[40.44,75.15],[50.28,66.02],[47.2,62.9],[47.12,58.46],[52.49,63.89],[59.19,56.98],[62.27,57.72],
    [88.61,32.1],[88.72,22.65],[96.4,22.89],[97.44,22.5],[97.84,21.34],[97.94,13.33],[97.56,12.65],
    [95.72,10.61],[94.97,10.28],[95.35,-21.03],[77.72,-2.45],[69.79,-11]];
  const north=[[63.35,-11.52],[54.73,-11.8],[46.71,-20.42],[26.58,-21.05],[21.09,-17.15],[-1.06,-17.85],[-9.48,-25.78],
    [-64.16,-27.51],[-68.67,-23.41],[-77.14,-23.67],[-77.22,-17.14],[-84.68,-17.37],[-90.78,-11.51]];
  const west=[[-92.55,-12.25],[-95.72,-12.64],[-98.84,-12.11],[-99.73,-13.05],[-106.48,-6.88],[-105.61,-5.94],[-106.37,-2.91],
    [-106.24,.25],[-105.68,1.88],[-109.53,5.32],[-94.86,21.32],[-83.08,21.57],[-80.26,19.06],[-74.93,24.88],
    [-67.39,18.15],[-72.72,12.33],[-69.18,9.16]];
  // Cut the lobby from the podium cap and its collision triangles.
  // The long white eave supplies the roof above the entrance hall.
  const cut=[court[0],door(-30,0),door(-30,-19.688),door(23.44,-19.688),door(23.44,0),court.at(-1)];
  solid(m,[...cut,...east,...north,...west],4.976,0xb9b9b6);
  const panels=(from,list,doors,opaque)=>{
    for(let j=0;j<list.length;j++){
      const a=j?list[j-1]:from;
      edge(m,a,list[j],w=>{
        if(list===east&&j===18)riverDoor(m,w);
        else sideGallery(m,w,doors.includes(j),opaque.includes(j));
      });
    }
  };
  panels(court.at(-1),east,[1,9,17,19],[2,3,10,12,13,14,15]);
  panels(east.at(-1),north,[1,4,9],[0,2,6,8,10]);
  panels(north.at(-1),[...west,court[0]],[11,14],[0,1,2,3,4,5,6,7,8,9,12,15]);
  secondPorch(m);
  westWing(m);
  riverTerrace(m);
  islandDoor(m,()=>{
    riverEave(m);
    whitePorch(m);
  });
}
function coachBays(m) {
  // Slopes sampled on the actual 10 m terrain mesh at the two ends of
  // each stripe. These markings do not raise the existing driving surface.
  const rows=[
    [-39.3,5.41,21.34,3.058,[[.04,.04],[.04,.04],[.04,.04],[.07,.11]]],
    [-30.21,5.41,21.46,3.05,[[.04,.04],[.04,.04],[.06,.1],[.14,.18]]],
    [-21.1,5.414,21.54,3.05,[[.04,.04],[.04,.08],[.13,.17],[.22,.26]]],
    [-12.17,5.413,21.68,3.023,[[.04,.06],[.11,.12],[.2,.19],[.28,.26],[.35,.32],[.41,.39],[.48,.46],[.54,.53],[.62,.63],[.71,.72],[.8,.82]]],
    [8.22,8.23,21.44,4.041,[[.13,.17],[.21,.23],[.29,.28],[.36,.33],[.44,.4],[.53,.49],[.62,.58],[.7,.67]]]
  ];
  for(const [u,w,v,d,heights] of rows)for(const [j,[a,b]] of heights.entries()){
    const x=u-.07*j,z=v+d*j;
    m.face([x,a+.019,z],[x+w,b+.019,z],[x+w,b+.019,z-.112],[x,a+.019,z-.112],pearl);
    if(j===0)continue;
    const [c,e]=heights[j-1];
    m.face([x,a,z],[x+w,b,z],[x+w+.07,e,z-d],[x+.07,c,z-d],j%2?0x817e78:0x827f7b);
    for(const s of [0,1]){
      const h=s?b:a,k=s?e:c,p=x+w*s;
      m.face([p,h+.022,z],[p+.104,h+.022,z],[p+.174,k+.022,z-d],[p+.07,k+.022,z-d],pearl);
    }
  }
}
// Paired road lamps, seen along the approach in Commons 56671820.
// The drive climbs very slightly as it leaves the turning area.
function avenue(m) {
  for(const s of signs){
    const levels=s<0?[.067,.13,.191,.25,.315,.378,.441,.534,.625,.722,.788]:[.117,.186,.239,.299,.361,.422,.489,.566,.644,.714,.761];
    const pos=i=>[21.542,25,28,31,34,37,40,43,46,49,51][i];
    const axis=i=>.383-(pos(i)-20)*.025;
    const v=(i,d,h)=>[axis(i)+d*s,levels[i]+h,pos(i)];
    for(let i=1;i<levels.length;i++){
      for(const [l,r,h,c] of [[2.247,5.543,0,0x96958e],[2.248,2.442,.031,pearl],[5.391,5.577,.031,ash]])
        m.face(v(i-1,l,h),v(i,l,h),v(i,r,h),v(i-1,r,h),c);
      if(i%4!==1)continue;
      const [x,y,z]=v(i,5.122,0),t=y+5.642;
      m.disc(x,z,.114,y-.103,t,ash,8);
      m.disc(x,z,.223,y-.13,y+.527,steel,8);
      m.rect(x,z,.463,.463,t+.335);
      m.beam([x,t-.271,z],[x-.472*s,t+.178,z],.179,grey);
      m.box(x-.982*s,z,1.313,.444,t+.061,t+.276,silver);
      floorLamp(m,x-1.076*s,z,.952,.397,t+.033);
      front(m,x-1.076*s,z+.228,1.083,t+.051,t+.162,gold,TEX.flame,flame);
    }
  }
  // The turning apron ends short of the existing service-road mesh.
  level(m,-14.58,15.513,66.122,2.932,.047,0xa9a39b,TEX.paving,1.714);
}

function riverGarden(m) {
  for(let i=0;i<12;i++){
    const x=-79.311+8.855*i,z=-34.29+.021*x;
    planting(m,x,z,5.415+.419*(i%4),i+2);
  }
  for(const [i,[x,z,h]] of [[-83.6,29.281,5.86],[-79.622,31.689,4.842],[-58.91,42.36,5.611],[30.298,-40.76,6.72],
    [38.762,-38.93,6.141],[45.638,-36.29,5.501],[52.754,-33.623,5.567],[83.121,-30.675,5.243]].entries())
    planting(m,x,z,h,i);
  if(!m.near)return;
  for(const [x,z] of [[-56.78,-32.484],[-28.561,-32.181],[2.784,-31.398],[49.77,-30.561],[73.493,-30.667]])streetLight(m,x,z,5.51);
  islandDoor(m,()=>{
    // Keep the bus apron, door axis and the mapped service lane open.
    level(m,-3.602,7.016,98.673,14.011,.044,0xadaea9,TEX.paving,1.945);
    for(const s of signs){
      const x=s<0?-31.18:27.068,w=s<0?43.622:35.373;
      level(m,x,1.713,w,3.389,.08,0xc6c6bd,TEX.paving,.942);
      level(m,x,3.446,w,.211,.104,silver);
      for(let i=-1;i<=1;i++){
        const p=s*12.09+2.123*i,v=6.823;
        m.disc(p,v,.151,-.077,8.68,0xb1b3b2,8);
        m.disc(p,v,.278,.06,.585,grey,8);
        m.disc(p,v,.184,8.579,8.736,pearl,8);
        m.rect(p,v,.552,.552,8.761);
      }
    }
    for(const x of [-44.337,-22.729,22.189,39.181])streetLight(m,x,8.36,6.551);
    for(const x of [-45.8,-28.317,28.611,40.144]){
      m.box(x,4.867,5.35,1.436,.023,.422,0xbebcae);
      m.rect(x,4.867,5.35,1.436,1.37);
      for(let j=-2;j<=2;j++)sphere(m,x+j*1.014,4.857,.583,.658,.811,.749,j%2?0x446242:0x4b643e);
    }
    coachBays(m);
    avenue(m);
  });
}
export function yanggakdo(m) {
  islandPlinth(m);
  islandTower(m);
  riverGarden(m);
}
