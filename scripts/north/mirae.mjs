// Mirae Unha Tower. Six lobes use the successive vertices of OSM
// w991829615 in the local building frame. The concave joins, broad
// shoulders and slender nose of each lobe stay aligned through all tiers.
import { PI, TAU, sin, cos, TEX, mix, tint } from './model-kit.mjs';
const porcelain=0xf1f4fd, chalk=0xe0e9f3, cool=0xa7bcda, water=0x487abc, azure=0x2360b1;
const pearl=0xffe198, gold=0xf3c265, bronze=0xad8152, steel=0x344960, basalt=0x596471;
const wall=[
  [-19.25,31.47],[-12.79,31.28],[-6.59,28.94],[-.62,22.16],[3.79,29.03],[10.31,31.47],
  [17.38,31.35],[20.63,25.74],[21.8,19.04],[19.03,11.19],[27.26,10.18],[32.76,6.04],
  [36.24,-.12],[33.09,-5.58],[27.84,-10.07],[19.61,-10.95],[23.68,-19.03],[22.89,-25.48],
  [19.24,-31.48],[12.91,-31.37],[6.26,-29.3],[.53,-22.11],[-4.13,-29.38],[-10.19,-31.55],
  [-17.39,-31.34],[-20.96,-25.57],[-22.14,-19.39],[-19.12,-11.15],[-27.59,-10.53],[-32.64,-6.12],
  [-37.02,.13],[-33.76,5.5],[-28.95,9.72],[-19.69,10.99],[-24.01,18.67],[-22.79,25.4],
];
const amber=[[.393,.3],[.44,.3],[.44,.73],[.393,.73]];
// Three colours on the otherwise blank row between the signboards and
// the tower lights. Tiny UV ranges keep the LEDs distinct at a distance.
const patch=u=>[[u,.131],[u+.009,.131],[u+.009,.134],[u,.134]];
const led=patch(.18), indigo=patch(.53), orbit=patch(.86);
function outline(near) {
  if(!near) {
    const outline=[];
    for(let i=0;i<36;i+=6) {
      const p=id=>wall[(i+36+id)%36];
      outline.push(p(0),mix(p(1),p(2),.58),p(3),mix(p(4),p(5),.42));
    }
    return outline;
  }
  const pts=[];
  for(let i=0;i<36;i++){
    const a=wall[(i+35)%36],b=wall[i],c=wall[(i+1)%36];
    if(i%6===3)pts.push(b);
    else {
      const u=i%6===0?.146:.285;
      pts.push(mix(b,a,u),mix(b,c,u));
    }
  }
  return pts;
}
const point=(p,k,y)=>[p[0]*k,y,p[1]*k];
function strip(m,pts,k,h,u,v,c,tex=0,uv) {
  for(let i=0;i<pts.length;i++) {
    const a=pts[i],b=pts[(i+1)%pts.length];
    m.face(point(a,k,h),point(b,k,h),point(b,u,v),point(a,u,v),c,tex,uv);
  }
}
function light(m,pts,k,y,t,blue) {
  strip(m,pts,k,y,k,t,blue?azure:porcelain,TEX.billboard,blue?indigo:led);
}
function crown(m,pts){
  // A shallow stepped crown carries the gold spheres and their tilted orbits.
  const n=m.near?36:18;
  strip(m,pts,.724,197.74,.377,197.74,cool,TEX.stone);
  const circle=Array.from({length:n},(_,i)=>[cos(TAU*i/n),sin(TAU*i/n)]);
  m.disc(0,0,15.38,197.54,198.13,cool,n);
  for(let i=0;i<4;i++){
    const y=198.13+i*2.96,r=14.98-i*2.62;
    strip(m,circle,r,y,r-2.1,y+2.32,steel,TEX.glass);
    strip(m,circle,r-2.1,y+2.32,r-2.1,y+2.96,porcelain,TEX.billboard,led);
    m.disc(0,0,r-2.1,y+2.96,y+3.02,cool,n);
  }
  m.disc(0,0,3.34,209.99,211.08,bronze,n);
  m.disc(0,0,1.868,211.08,227.4,gold,n);
  for(const a of [0,PI/2,PI,1.5*PI])m.frame(0,0,a,()=>{
    m.box(0,1.84,.42,.36,211,226.2,pearl);
    m.face([-.1,211.1,2.03],[.1,211.1,2.03],[.1,226.1,2.03],[-.1,226.1,2.03],gold,TEX.flame,amber);
  });
  function globe(x,y,z,r,bright) {
    const steps=m.near?9:4, slices=m.near?16:7;
    const cosLat=(i)=>cos(PI*i/steps),lat=i=>sin(PI*i/steps);
    const v=(i,j)=>[x+r*lat(i)*cos(TAU*j/slices),y+r*cosLat(i),z+r*lat(i)*sin(TAU*j/slices)];
    const color=bright?pearl:gold;
    for(let i=0;i<steps;i++)for(let j=0;j<slices;j++){
      const a=v(i,j),b=v(i+1,j),c=v(i+1,j+1),d=v(i,j+1),col=tint(color,.87+.12*cosLat(i));
      if(!i)m.tri(a,b,c,col,TEX.billboard,orbit);
      else if(i===steps-1)m.tri(a,b,d,col,TEX.billboard,orbit);
      else m.face(a,b,c,d,col,TEX.billboard,orbit);
    }
  }
  for(let j=0;j<3;j++)m.frame(0,0,PI*.26+j*2.01,()=>{
    const radius=4.6+j*.58;
    const pos=a=>[radius*cos(a),214.34+j*4.08+(j===1?2.46:-2.28)*sin(a),radius*.92*sin(a)];
    const parts=m.near?32:12;
    for(let i=0;i<parts;i++) {
      const a=pos(TAU*i/parts),b=pos(TAU*(i+1)/parts);
      const side=[0,.182,0];
      m.face(a,b,b.map((v,i)=>v+side[i]),a.map((v,i)=>v+side[i]),gold,TEX.billboard,orbit);
      m.face(a,b,[b[0]*1.04,b[1],b[2]*1.04],[a[0]*1.04,a[1],a[2]*1.04],gold,TEX.billboard,orbit);
    }
    globe(...pos(1.04+j*1.75),.803+j*.081,true);
  });
  globe(0,226.46,0,3.54,true);
}
// The ledges project beyond the blue ribbons of glazing. Lower floors
// narrow above the plinth. Two large setbacks start the upper fans.
function tiers(m,pts) {
  const n=pts.length;
  // The mapped parts end at the plinth, two setbacks and the roof.
  // Interpolate the residential levels separately inside each section.
  const floors=[2,29,41,53], ledges=[10,110,155,197.74];
  const progress=(i,b)=>(i-floors[b])/(floors[b+1]-floors[b]);
  const level=(i,b)=>ledges[b]+progress(i,b)*(ledges[b+1]-ledges[b]);
  function scale(i,band) {
    const y=progress(i,band);
    if(!band)return .822-.116*sin(PI*Math.pow(y,.702))+.008*y;
    if(band===1)return .704+.107*y*y;
    return .613+.111*y*y;
  }
  const floor=(i,band)=>{
    const k=scale(i,band),u=scale(i+1,band);
    const a=level(i,band),b=level(i+1,band);
    const inset=m.near ? .036 : .003;
    const tintBlue=[7,8,9,10,17,18,19,20,24,25,26,27,34,35,36,37,43,44,45,46].includes(i);
    const ink=tintBlue?0x4978b0:i<19?0x6084aa:0x7196b6;
    for(let j=0;j<n;j++){
      const p=pts[j],q=pts[(j+1)%n];
      const cols=Math.max(1,Math.round(Math.hypot(q[0]-p[0],q[1]-p[1])*.44));
      const x=point(p,k-inset,a),z=point(q,k-inset,a);
      const v=point(p,u-inset,b-.99),w=point(q,u-inset,b-.99);
      const tex=TEX.glass;
      // Most rooms are dark in street views. Shuffle the atlas columns
      // by panel so the few lit panes do not align in horizontal rows.
      const pick=Math.imul(i*131+j,0x9e3779b9)>>>9;
      const row=pick%13<12 ? 1+(pick%5) : (pick>>5)%8;
      const lo=row*.125,hi=lo+.125,off=((pick>>8)%(9-cols))*.125;
      const uv=m.near ? [[off,lo],[off+cols/8,lo],[off+cols/8,hi],[off,hi]] : [[0,0],[.375,0],[.375,.125],[0,.125]];
      m.face(x,z,w,v,m.near?tint(ink,1+.067*sin(j*7.3+i*.43)):ink,tex,uv);
    }
    if(m.near) {
      strip(m,pts,u-inset,b-.99,u-.007,b-.99,0xa3b8d5);
      strip(m,pts,u-.007,b-.99,u,b-.794,tintBlue?0x5886bb:chalk);
      light(m,pts,u,b-.794,b,tintBlue);
      strip(m,pts,u,b,u-inset,b,0xc5d3de);
    } else {
      light(m,pts,u-inset,b-.99,b,tintBlue);
    }
  };
  for(let band=0;band<3;band++){
    const start=floors[band],end=floors[band+1];
    for(let i=start;i<end;i++)floor(i,band);
    if(band!==2) {
      const top=level(end,band),k=scale(end,band),u=scale(end,band+1);
      strip(m,pts,m.near ? k-.036 : k-.003,top,u-(m.near ? .036 : .003),top,0x8ea5c5);
      if(m.near)strip(m,pts,k,top,k,top+.226,chalk);
    }
  }
}
function frontage(m,pts) {
  const trim=1, n=pts.length, street=.93;
  strip(m,pts,street,-7,street,.21,basalt,TEX.stone);
  // Two bands of glass under a blue fascia and a green roof. The lower
  // band oversails the entrance. The white rims stay visible from the road.
  for(const [y,top,r] of [[3.79,5.02,.979],[8.18,10,trim]]){
    strip(m,pts,street,y,r,y,steel);
    strip(m,pts,r,y,r,y+.16,porcelain);
    strip(m,pts,r,y+.16,r,top-.21,water);
    light(m,pts,r,top-.21,top,false);
    strip(m,pts,r,top,top===10?.759:street,top,top===10?0x72a889:cool);
  }
  if(m.near){
    strip(m,pts,trim,10,trim,10.35,chalk);
    strip(m,pts,trim,10.35,.986,10.35,porcelain);
    strip(m,pts,.986,10.35,.986,10,cool);
    strip(m,pts,.864,10.035,.851,10.035,0xd2dec9);
  }
  for(let i=0;i<n;i++){
    const a=pts[i],b=pts[(i+1)%n];
    const y=(a[1]+b[1])*street*.5,x=(a[0]+b[0])*street*.5;
    m.frame(x,y,Math.atan2(b[1]-a[1],b[0]-a[0]),()=>{
      const d=Math.hypot(b[1]-a[1],b[0]-a[0])*street,w=d/2;
      // For clockwise outlines in the XZ plane, the exterior lies on +Z.
      for(const [y,t] of [[.15,3.79],[5.02,8.18]])m.face([-w,y,0],[w,y,0],[w,t,0],[-w,t,0],
        0x769ec7,TEX.glass,[[0,.125],[.25,.125],[.25,.25],[0,.25]]);
      if(!m.near)return;
      m.box(0,.03,d,.241,.09,.34,steel);
      m.box(-w,0,.24,.47,.08,8.45,porcelain);
      for(const h of [1.01,3.25,5.11,7.81])
        m.box(0,.076,d,.066,h,h+.081,cool);
      const panes=Math.max(1,Math.round(d/1.33));
      for(let j=1;j<panes;j++)m.box(d*j/panes-w,.054,.072,.12,.31,8.55,chalk);
    });
  }
  m.block(wall.map(([u,v])=>[u*street,v*street]),10);
  m.block(wall,10.35,8.18);
  for(const [ratio,top,base] of [[.83,110,10],[.811,155,110],[.724,197.74,155]])
    m.block(wall.map(([u,v])=>[u*ratio,v*ratio]),top,base);
  for(let i=0;i<6;i++){
    const [x,z]=wall[3+i*6];
    const angle=Math.atan2(z,x);
    m.frame(0,0,angle-PI/2,()=>entry(m,i));
  }
}

function entry(m,i) {
  const front=27.85;
  const wide=i%2===0;
  const w=wide?8.73:7.89;
  m.box(0,front-2.41,w,4.82,-5,7.98,steel);
  m.rect(0,front-2.41,w,4.82,7.98);
  m.box(0,front+.51,w+.83,3.46,4.23,4.71,0x486ea2);
  m.rect(0,front+.33,w+.79,3.95,4.83,4.09);
  m.box(0,front+.24,w+.44,1.87,7.91,8.17,chalk);
  m.box(0,front+.33,w+.79,3.95,4.68,4.83,porcelain);
  for(const s of [-1,1]){
    m.box((w*.5-.182)*s,front+.04,.47,.47,-.8,7.99,chalk);
    m.rect((w*.5-.182)*s,front+.04,.47,.47,7.99);
  }
  if(!m.near)return;
  for(const h of [0,4.69]){
    const top=h?7.92:4.14;
    for(let j=0;j<6;j++){
      const bay=(w-.74)/6,x=(j-2.5)*bay;
      const door=!h && (j===2 || j===3);
      m.face([x-bay/2,h,front+.051],[x+bay/2,h,front+.051],
             [x+bay/2,top,front+.051],[x-bay/2,top,front+.051],
        door?0x315774:0x6186a4,TEX.glass,[[0,.125],[.125,.125],[.125,.25],[0,.25]]);
      m.box(x-bay*.5,front+.08,.107,.16,h,top,cool);
      m.box(x,front+.11,bay,.12,h+.47,h+.56,door?steel:cool);
      m.box(x,front+.11,bay,.12,h+2.58,h+2.676,chalk);
      if(door){
        const u=x-Math.sign(x)*(bay*.5-.239);
        m.box(u,front+.22,.081,.07,1.02,1.62,pearl);
        for(const y of [1.076,1.55])m.box(u,front+.156,.087,.142,y,y+.071,bronze);
      } else if(!h) m.box(x,front+.186,bay,.26,-.32,.42,basalt);
    }
  }
  for(let j=-3;j<=3;j++){
    m.box(j,front+1.04,.093,2.57,4.097,4.23,steel);
    m.face([j-.18,4.211,front+.29],[j+.18,4.211,front+.29],
      [j+.18,4.211,front+1.79],[j-.18,4.211,front+1.79],pearl,TEX.flame,amber);
  }
  m.face([-w*.5,4.455,front+2.25],[w*.5,4.455,front+2.25],
    [w*.5,4.57,front+2.25],[-w*.5,4.57,front+2.25],porcelain,TEX.billboard,led);
}

export function unha(m) {
  const pts=outline(m.near);
  frontage(m,pts);
  tiers(m,pts);
  crown(m,pts);
}
