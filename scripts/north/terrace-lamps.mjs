// The east bank. The four cross-shaped footprints are lamp clusters,
// not buildings. Coordinates are in the tower frame used by east-gardens.
// See docs/NORTH_PHOTOS.md#terrace-lamps for the two viewing directions.
import { PI, TAU, sin, cos, tint, TEX } from './model-kit.mjs';

const granite=0xb5b1aa,bevel=0xd5d0c7,lead=0x686767,nickel=0xbababa,bright=0xe3dfd4;
const frost=0xe3f3ef,cream=0xfff6e1;
const sides=[-1,1];
const pattern=(x,y,w,h)=>{
  const a=x/256,b=1-(y+h)/256,c=a+w/256,d=b+h/256;
  return [[a,b],[c,b],[c,d],[a,d]];
};
// One cell of the stone groups' atlas. Light comes only through the glass.
const shade=pattern(7,5,88,216),fitting=pattern(7,6,88,241),emblem=pattern(111,69,140,81);
const frieze=pattern(111,7,140,53),panel=pattern(111,162,140,88);

// Keep this transition on every visible side. From the path one looks
// up at a lip below the lamps. From the tower the top is visible too.
function globe(m,x,z,y,r,h,c,n=6,socket=false){
  const v=(i,b)=>[x+r*cos(i*TAU/n),y+b*h,z+r*sin(i*TAU/n)];
  for(let i=0;i<n;i++){
    const j=i+1,low=socket?0:.21,high=socket?1:.79;
    const a=v(i,low),b=v(j,low),u=v(i,high),w=v(j,high);
    m.face(b,a,u,w,c,TEX.clock,socket?fitting:shade);
    if(socket){
      // Flat lids over each fitting. No extra vertex at the centre.
      if(i && j<n){
        m.tri(w,u,v(0,1),bright,TEX.clock,shade);
        m.tri(a,b,v(0,0),lead);
      }
    }else{
      m.tri(w,u,[x,y+h,z],bright,TEX.clock,shade);
      m.tri(a,b,[x,y,z],tint(c,.78),TEX.clock,shade);
    }
  }
}

// Framed dark plates, a band of stamped rings and hanging medallions.
// The narrow ribs project beyond the panels and the top of the crown.
function mast(m,y){
  const core=0x343b43;
  m.ring(0,0,.879,.879,y+2.92,.816,.816,y+7.96,core,8,nickel,PI/8);
  m.disc(0,0,.566,y+7.95,y+8.25,lead,8);
  m.ring(0,0,.41,.41,y+8.23,.36,.36,y+9.22,core,8,nickel,PI/8);
  m.disc(0,0,.408,y+9.07,y+9.23,bright,8);
  m.disc(0,0,.071,y+9.21,y+9.7,nickel,6);
  for(let i=0;i<8;i++)m.frame(0,0,i*PI/4,()=>{
    const put=(w,r,b,t,c,uv)=>{
      m.face([-w,y+b,r],[w,y+b,r],[w,y+t,r],[-w,y+t,r],c,TEX.clock,uv);
    };
    put(.318,.821,4.22,7.77,0xe0dddc,panel);
    m.box(.324,.789,.083,.098,y+3.75,y+8.192,i%2?nickel:bright);
    put(.326,.857,7.65,7.96,bright,frieze);
    put(.192,.839,7.233,7.656,bright,emblem);
    m.beam([.153,y+8.063,.362],[.153,y+9.386,.362],.048,nickel);
    m.tri([-.131,y+8.24,.389],[.131,y+8.24,.389],[0,y+8.452,.389],bright);
  });
}

function foot(m,y){
  // A level upper face, a deeper reveal along the downhill side.
  m.box(0,0,3.56,3.56,y-.39,y+.328,granite,0,1,1,bevel);
  m.box(0,0,2.684,2.684,y+.325,y+.525,lead);
  m.ring(0,0,2.024,2.024,y+.518,1.792,1.792,y+1.816,granite,4,bevel,PI/4);
  m.box(0,0,1.79,1.79,y+1.8,y+2.016,granite);
  m.disc(0,0,.765,y+1.982,y+2.67,nickel,8);
  m.disc(0,0,.976,y+2.623,y+3.039,lead,8);
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    // Narrow mortar joints lie on the tapered stone face.
    const pt=(u,h)=>[u*(1.436-.163*h),y+.518+1.298*h,1.436-.163*h];
    m.face(pt(-1,.48),pt(1,.48),pt(1,.496),pt(-1,.496),0x837f79);
    for(const u of [-.61,0,.61]){
      m.face(pt(u-.008,0),pt(u+.008,0),pt(u+.008,1),pt(u-.008,1),0x8d8986);
    }
    for(const x of [-.497,0,.497])m.box(x,.722,.086,.126,y+1.973,y+2.665,bevel);
    m.face([-.654,y+2.672,.888],[.654,y+2.672,.888],[.654,y+2.926,.888],[-.654,y+2.926,.888],
      nickel,TEX.clock,frieze);
  });
}

// At the district boundary the entire nine-metre lamp is a few pixels
// high. Keep the cruciform outline and put the light in the same UVs.
function silhouette(m,y){
  m.box(0,0,3.56,3.56,y-.39,y+.328,granite);
  m.box(0,0,2.69,2.69,y+.327,y+1.83,granite);
  m.box(0,0,1.59,1.59,y+1.82,y+7.93,0x333d43);
  m.box(0,0,.847,.847,y+7.92,y+9.29,nickel);
  m.box(0,0,.153,.153,y+9.23,y+9.7,bright);
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    const front=(l,r,v,b,t)=>m.face([l,y+b,v],[r,y+b,v],[r,y+t,v],[l,y+t,v],frost,TEX.clock,shade);
    front(-1.05,1.05,2.53,3.38,4.04);
    front(-.624,.624,1.62,4.04,4.73);
    front(-.217,.217,1.62,4.73,5.37);
    for(const s of sides){
      const x=1.05*s;
      m.face([x,y+3.38,2.53],[x,y+3.38,1.05],[x,y+4.04,1.05],[x,y+4.04,2.53],frost,TEX.clock,shade);
    }
    m.face([-1.05,y+4.04,2.53],[1.05,y+4.04,2.53],[.79,y+4.04,.79],[-.79,y+4.04,.79],frost,TEX.clock,shade);
    m.face([-.79,y+3.37,.79],[.79,y+3.37,.79],[1.05,y+3.37,2.53],[-1.05,y+3.37,2.53],lead);
  });
}

function cluster(m,y){
  if(!m.near)return silhouette(m,y);
  m.rect(0,0,3.56,3.56,y+2.91);
  m.rect(0,0,1.72,1.72,y+9.67,y+2.9);
  for(const [w,d] of [[2.1,5.05],[5.05,2.1]])m.rect(0,0,w,d,y+4.06,y+2.93);
  foot(m,y);
  mast(m,y);
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    m.box(0,1.467,.54,1.481,y+2.997,y+3.274,nickel);
    m.beam([0,y+2.729,.467],[0,y+3.142,2.21],.164,lead);
    m.box(0,2.292,1.79,.164,y+3.158,y+3.304,lead);
    const arm=(u,v,h,c)=>{
      const x=u*.413;
      if(h<4.7)m.beam([x,y+2.927,v],[x,y+h+.043,v],.101,lead,3);
      globe(m,x,v,y+h,.212,.691,c,6,true);
    };
    for(let j=-2;j<=2;j++)arm(j,2.297,3.384,i%2?frost:cream);
    for(const a of sides){
      m.box(a*.826,1.803,.138,1.032,y+3.164,y+3.299,nickel);
      for(const v of [1.467,1.881])arm(a*2,v,3.384,i%2?cream:frost);
    }
    m.box(0,1.398,1.061,.228,y+3.061,y+3.19,lead);
    for(const a of [-1,0,1])arm(a,1.403,4.06,cream);
    arm(0,1.403,4.75,frost);
  });
}

// Four bouquets stand on the projecting landings. Their long stems
// branch twice, with each upper ring set between the lower globes.
function quayLight(m,y){
  m.rect(0,0,.508,.508,y+6.3);
  m.rect(0,0,2.87,2.87,y+8.37,y+6.26);
  m.box(0,0,.508,.508,y-.21,y+.57,nickel);
  m.ring(0,0,.171,.171,y+.5,.089,.089,y+7.94,lead,m.near?7:4);
  if(!m.near){
    globe(m,0,0,y+6.32,1.34,1.793,cream,6);
    return;
  }
  m.disc(0,0,.209,y+5.97,y+6.249,granite,8);
  for(let j=0;j<2;j++){
    const n=j?6:11,r=j?.713:1.26,h=y+(j?7.443:6.764);
    for(let i=0;i<n;i++){
      const a=TAU*(i+j*.5)/n,x=r*cos(a),z=r*sin(a);
      m.beam([0,h-.717,0],[x,h-.107,z],.063,nickel,3);
      m.beam([x,h-.16,z],[x,h+.058,z],.082,lead,3);
      globe(m,x,z,h,.207,.476,cream,5);
    }
  }
  globe(m,0,0,y+7.907,.236,.527,frost);
}

// OSM nodes along the six strips between the fountains and the walks.
// The four small white lamps at each parterre stand just clear of the hedge.
const rows=[
  [-147.31,28.03],[-170.95,27.58],[-114.01,28.4],[-135.15,27.99],[-101.73,28.55],[-77.57,28.93],
  [168.91,30.35],[144.73,29.94],[133.4,29.69],[112.24,29.75],[99.62,29.97],[76.08,30.03],
  [-96.52,-7.2],[-84.68,4.94],[-96.4,4.77],[-84.72,-7.11],
  [-129.4,-7.31],[-117.56,4.83],[-129.28,4.66],[-117.59,-7.22],
  [-162.7,-7.55],[-150.87,4.59],[-162.59,4.42],[-150.91,-7.47],
  [83.84,-5.6],[95.67,6.54],[83.96,6.37],[95.64,-5.51],
  [116.53,-5.32],[128.36,6.82],[116.64,6.65],[128.33,-5.24],
  [161.38,-5.18],[161.41,6.87],[149.69,6.7],[149.57,-5.27],
];
function lowLight(m,x,z){
  const h=1.83;
  m.rect(x,z,.116,.116,h+.197);
  if(!m.near)return;
  m.beam([x,.23,z],[x,h,z],.062,0xb0ab9b);
  m.beam([x,h-.132,z],[x,h+.017,z],.132,lead,3);
  globe(m,x,z,h,.173,.359,frost,6);
}

export function terraceLamps(m,level){
  // w1220624642 to w1220624645. Height relative to the upper court.
  for(const [x,z,y] of [[-81.449,89.939,-1.53],[77.996,94.531,-2.07],
    [80.031,-80.472,.22],[-83.776,-82.048,.43]]){
    m.frame(x,z,-.022,()=>cluster(m,y));
  }
  // n11310710124 through n11310710127.
  for(const [x,z] of [[93.759,151.575],[44.779,150.544],[-49.922,147.744],[-98.922,145.632]]){
    m.frame(x,z,0,()=>quayLight(m,level));
  }
  for(const [x,z] of rows)lowLight(m,x,z);
}
