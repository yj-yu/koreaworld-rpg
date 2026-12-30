// Gwangju National Science Museum, 235 Cheomdangwagi-ro.
// The tower and parking at the far end of the grounds stay independent.
// OpenStreetMap contributors (ODbL), main building 398110506 and
// Space 360 gallery 565081133, and reflecting pools 473540624 and
// 473541081. See audit/regional-landmarks/gwangju-science.md.
import {addBox,addStrut,addPolyFrustum,BUCKET} from './lib/heritage-park-kit.mjs';
import {farBox,flat,letters,outward,parapet,prism,rect,toWorld,wallFrame} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';
import {registerFiles} from './watermark-assets.mjs';

const x=-11305,z=259246,ry=.956,skirt=-6,deck=8.52,top=35.13;
const world=P=>P.map(p=>toWorld(...p,ry).map(v=>+v.toFixed(4)));
// Protect the built foreground as well as the two shells. In a large
// empty plot the street prop pass otherwise fills the water and entrance
// with parking bays. Trace the basins, east path, tapered promenade and
// outer rail, stepping back before the neighbouring buildings.
const plan=world([[-13.5,-86.9],[-5.3,-87.23],[22.35,-87.42],
  [27.76,-83.51],[32.7,-58.47],[35.06,-38.19],[36.21,-16.85],[66.55,2.63],[16.5,84.79],[16.5,89.08],
  [61.57,89.08],[61.57,97.66],[15.62,97.66],[15.62,108.86],[6.4,124.25],[-6.71,124.25],
  [-13.98,109.86],[-17.37,109.86],[-21.05,120.84],[-30.54,127.19],[-42.32,130.44],
  [-52.67,128.71],[-61.5,122.32],[-66.77,113.96],[-68.42,104.57],[-66.47,94.47],
  [-60.94,86.08],[-52.4,80.37],[-42.32,78.24],[-37.33,78.14],
  [-82.01,51.18],[-87.4,31.06],[-34.66,-59.18],[-23.34,-54.17],[-19.74,-72.52]]);
const facade=civicGlass({seed:398110506,base:[32,69,83],occupancy:.21,rough:.17,metal:.24});
const {b,wrap,glass,lit}=facade;
// The blue lettering stays dark. A softly lit back plate and the
// recessed light in the canopy locate the entrance from the forecourt.
function strip(points,day,night,u){
  const offset=(14*512+u)*4;
  for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
    const index=offset+(i+j*512)*4;
    facade.day.data.set(day,index);
    facade.night.data.set(night,index);
  }
  if(!b.pushQuad(BUCKET.WATER,...points,0xffffff))throw Error('Degenerate light');
  for(let i=0;i<4;i++)facade.uv.push((u+.5)/512,14.5/512);
}
const coll=[],plat=[];
const viewColl=[];
function sight(part){viewColl.push(coll.length);coll.push(part)}
const pearl=0xe3e4e0,ice=0xb9ced7,tin=0xc9d1d1,slate=0x677984,edge=0x42545e,ink=0x22363e;
const dark=0x294552,blue=0x087bac,azure=0x2396c9,deep=0x163558,light=0xf3f1da;
const sand=0xd1c6b0,paving=0xc0bdb4,grit=0x8a8e8c,steel=0x80939d,water=0x395d66;
const beam=(p,q,t,c)=>addStrut(b,p,q,t,c),box=(...a)=>addBox(b,...a);
const face=(P,c)=>b.pushQuad(0,...P,c),tri=(P,c)=>b.pushTri(0,...P,c);
const front=(l,r,y,h,v)=>[[l,y,v],[r,y,v],[r,h,v],[l,h,v]];
const cap=(P,y,h,c)=>prism(b,P,y,h,c,{bottom:true});
const mix=(p,q,t)=>p.map((a,i)=>a+(q[i]-a)*t);
const point=([a,c],y)=>[a,y,c];
const round=(u,v,r,t,y)=>[u+Math.cos(t)*r,y,v+Math.sin(t)*r];
const ring=(u,v,r,n)=>Array.from({length:n},(_,j)=>{
  const [a,,c]=round(u,v,r,j*Math.PI*2/n,0);
  return [a,c];
});
const cyl=(cx,cz,y0,y1,r0,r1,hex,sides=12,capTop=true)=>
  addPolyFrustum(b,{cx,cz,y0,y1,r0,r1,hex,sides,capTop});
const plaque={pushQuad:(_,a,c,d,e)=>lit([a,c,d,e],'white')};

// The west side recedes under the exhibition floor. The wall beside
// the main door returns along the passage behind the blue columns.
const ground=[[-8.1,-80.75],[18.89,-81.12],[24.94,-59.13],[29.68,-30.1],[28.76,-3.14],
  [25.47,18.67],[20.65,40.63],[12.73,60.31],[11.41,65.59],[-1.024,65.59],
  [-1.024,48.19],[-11.46,48.19],[-19.66,31.11],[-24.26,9.65],[-24.31,-17.24],
  [-21.4,-40.11],[-15.73,-62.51]];
prism(b,ground,skirt,.13,slate);
wrap(ground,.13,deck-.29,2,{pitch:1.64,floor:19});
cap(ground,deck-.29,deck,steel);
sight({pts:ground,h:deck});
for(const [k,p] of ground.entries()){
  if(k===8||k===9)continue;
  const f=wallFrame(p,ground[(k+1)%ground.length]),{L,at}=f;
  const n=Math.ceil(L/2.57);
  for(let j=0;j<n;j++)beam(at(j*L/n,-.33,.082),at(j*L/n,deck,.082),.115,edge);
  for(const y of [.28,4.15,7.63]){
    face([at(L,y,.14),at(0,y,.14),at(0,y+.46,.14),at(L,y+.46,.14)],y<7?slate:tin);
  }
}

// Stations measured along the length of the hall. Each gives the
// longitudinal position, two outer edges and the centre ridge height.
// The raised nose is longer than the walls and curls over the plaza.
const sections=[[-85.12,-10.51,21.51,19.41],[-78.64,-13.6,25.23,20.51],
  [-65.56,-17.78,29.31,21.67],[-53.73,-21.18,31.56,22.58],[-40.12,-24.87,33.31,23.13],
  [-26.24,-27.06,33.56,23.55],[-12.35,-28.25,33.08,23.87],[.84,-28.12,32.07,23.95],
  [14.43,-27.67,30.61,23.84],[27.28,-26.58,28.03,23.56],[39.45,-23.83,24.53,23.24],
  [50.28,-20.61,21.05,22.83],[59.08,-17.84,17.68,22.27],[65.99,-15.55,14.72,21.71]];
const profile=[[0,1],[.232,.994],[.454,.98],[.653,.928],[.804,.862],[.903,.775],
  [.968,.65],[.996,.51],[1,.32],[1,0]];
const curve=[...profile.slice(1).reverse().map(([s,t])=>[-s,t]),...profile];
const last=sections.length-1;
function skin(i,j,inside=0){
  const [v,l,r,y]=sections[i],[s,t]=curve[j];
  const nose=Math.max(0,(v-43)/22.99)**2;
  const stern=Math.max(0,(-68-v)/17.12)**2;
  return [(r+l)*.5+s*((r-l)*.5-inside),deck+(y-deck)*t-inside*t,
    v+(1-s*s)*2.78*stern+13.86*nose*Math.pow(1-s*s,.72)];
}
const metals=[0xb6c4ca,0xb0bdc4,0xc1cdd0,0xc9d1d4,0xd6dcdb,0xe4e6e2,0xe3e6e5,0xe7e9e6,0xedede8];
// Stagger the seams of the silver cladding. The separate bands at the
// lower edge stop at the same point as the metal skin on each side.
const strata=curve.length-1;
for(let i=0;i<last;i++){
  for(let j=0;j<strata;j++){
    const A=skin(i,j),B=skin(i+1,j),C=skin(i+1,j+1),D=skin(i,j+1);
    const band=Math.min(j,strata-1-j);
    const patch=(t,d,r=0)=>{
      const a=mix(A,B,t),c=mix(D,C,t),p=mix(a,c,d);
      p[0]+=Math.sign(j+1-curve.length/2)*r*(1-band/9);
      p[1]+=r*band/9;
      return p;
    };
    const n=band<5?4:2;
    for(let k=0;k<n;k++){
      const a=k/n,c=(k+1)/n;
      face([patch(a,0),patch(c,0),patch(c,1),patch(a,1)],metals[band]-((i+3*j+k)%4)*0x030303);
      if(band<4)face([patch(a,0,.029),patch(a+.0037,0,.029),
        patch(a+.0037,1,.029),patch(a,1,.029)],steel);
    }
    if(i===last-1||i===0){
      const k=i===0?0:last;
      const p=skin(k,j),q=skin(k,j+1),u=skin(k,j,.44),w=skin(k,j+1,.44);
      face([p,q,w,u],tin);
      if(k===last){
        // The underside runs back from the lip to the head of the doors.
        const z=j=>[skin(k,j,.44)[0],skin(k,j,.44)[1],63.55];
        face([u,w,z(j+1),z(j)],j%3?0xbbc1bf:0xadb6b5);
        if(j&&j<strata-1)face([z(j),z(j+1),[z(j+1)[0],deck,63.55],[z(j)[0],deck,63.55]],pearl);
      }else if(j&&j<strata-1){
        face([q,p,[p[0],deck,p[2]],[q[0],deck,q[2]]],tin);
      }
    }
  }
  const L=skin(i,0),R=skin(i,strata),l=skin(i+1,0),r=skin(i+1,strata);
  face([L,R,r,l],i%4?steel:slate);
  for(const [p,q] of [[L,l],[R,r]]){
    beam(p,q,.18,edge);
    beam([p[0],deck+.24,p[2]],[q[0],deck+.24,q[2]],.165,tin);
  }
  const rim=(j,k)=>{
    const [u,,v]=skin(j,k);
    return [u,v];
  };
  for(const [a,c] of [[0,4],[4,14],[14,strata]]){
    const h=Math.max(...[i,i+1].flatMap(j=>curve.slice(a,c+1).map((_,k)=>skin(j,a+k)[1])));
    coll.push({pts:[rim(i,a),rim(i,c),rim(i+1,c),rim(i+1,a)],low:deck,h});
  }
}

// Stagger successive courses by half a panel. Each triangular mirror
// sits just above its frame. The last course closes with one shared pole.
function dome(u,v,centre,radius,start,n,rows,palette,trim){
  const surface=(i,j)=>{
    const angle=(i+(j%2)*.5)*2*Math.PI/n;
    const phi=start+(Math.PI*.5-start)*j/rows;
    return j===rows?[u,centre+radius,v]:round(u,v,radius*Math.cos(phi),angle,centre+radius*Math.sin(phi));
  };
  function panel(p,q,r,i,j){
    const mid=p.map((a,k)=>(a+q[k]+r[k])/3),P=[p,q,r];
    tri(P,trim);
    const offset=(a,k)=>(a-[u,centre,v][k])*.034/radius;
    const wall=P.map(point=>point.map((a,k)=>a*.948+mid[k]*.052+offset(a,k)));
    const row=Math.min(palette.length-1,Math.floor((j+.35)*palette.length/rows));
    const glint=(i*7+j*5)%5;
    // The skyline reflected in the equator breaks at the seams.
    // Keep the light and dark strips on each individual mirror plane.
    if(start<0&&j===3){
      const q=i*.5*Math.PI*2/n,wave=.09*Math.sin(4*q)+.06*Math.cos(7*q);
      const edge=(left,t)=>{
        const p=left?mix(wall[0],wall[1],t):i%2?mix(wall[0],wall[2],t):mix(wall[2],wall[1],t);
        return p.map((a,k)=>a+offset(a,k)*.41);
      };
      const stripe=(a,c,color)=>{
        const path=[edge(true,a),edge(false,a),edge(false,c),edge(true,c)];
        face(i%2?path:path.reverse(),color);
      };
      tri(wall,(i%2?0x79878a:0x87959a)-glint*0x020303);
      stripe(.371+wave,.52+wave,i%3?0x3c565c:0x415a62);
      stripe(.53+wave,.738+wave,i%2?0xbfc2b7:0xb7b9af);
      return;
    }
    tri(wall,palette[row]-glint*0x040404);
  }
  for(let j=0;j<rows;j++){
    for(let i=0;i<n;i++){
      const a=surface(i,j),c=surface(i+1,j),d=surface(i+(j%2),j+1);
      panel(a,d,c,2*i,j);
      if(j<rows-1)panel(c,d,surface(i+1+(j%2),j+1),2*i+1,j);
    }
  }
}
const skyX=1.92,skyZ=2.81,skyR=11.26,skyY=top-skyR-.034;
cyl(skyX,skyZ,22.69,skyY+.31,11.63,11.63,steel,32);
dome(skyX,skyZ,skyY,skyR,0,28,7,[0x548397,0x4d7688,0x5b8998,0x628da0,0x628b9b,0x5f8698,0x588098],0xafbbc0);
coll.push({pts:ring(skyX,skyZ,11.63,28),low:22.69,h:top});

// A low sphere with a darker horizon band stands apart from the hall.
// Its lower few courses sit in a concrete drum above the reflecting pool.
const sx=-42.32,sz=104.57,sr=11.77,sy=10.57,bridge=5.61;
const start=-.796;
const mirror=[0x455963,0x3e4d53,0x4a5a61,0x647579,0x324958,0x3f5971,0x577595,0x879eae,0xb5bec8,0xd2d5d0];
const plinth=sy+sr*Math.sin(start);
cyl(sx,sz,skirt,plinth+.11,8.84,8.73,slate,32);
cyl(sx,sz,plinth-.47,plinth-.13,8.89,8.89,pearl,32);
dome(sx,sz,sy,sr,start,28,11,mirror,tin);
for(const [low,h,r] of [[skirt,plinth,8.84],[plinth,bridge,10.69],[bridge,15.46,11.77],
  [15.46,19.22,10.72],[19.22,21.5,7.99],[21.5,sy+sr,4.68]]){
  coll.push({pts:ring(sx,sz,r,24),...(low>0?{low}:{}),h});
}

// The section at the entrance is open up to the steelwork. Keep the
// truss behind the edge of the shell and the lower half free of glass.
const arch=(i,d,h)=>[i,15.84+(1-(i/14.27)**2)*1.84+h,66.44+d];
for(const d of [0,1.69]){
  for(let i=0;i<12;i++){
    const u=(i-6)*2.28,w=u+2.28;
    for(const h of [0,1.84])beam(arch(u,d,h),arch(w,d,h),.162,tin);
    beam(arch(u,d,0),arch(u,d,1.84),.124,pearl);
    beam(arch(u,d,i%2?1.84:0),arch(w,d,i%2?0:1.84),.176,pearl);
    if(!d)beam(arch(u,d,0),arch(u,d+1.69,0),.119,light);
  }
}
for(let i=0;i<12;i++){
  const u=(i-6)*2.41,w=u+2.41;
  const v=p=>66.14+13.67*(1-(p/14.66)**2)**.72;
  coll.push({pts:[[u,65.99],[w,65.99],[w,v(w)],[u,v(u)]],
    low:Math.min(arch(u,0,0)[1],arch(w,0,0)[1]),h:21.71});
}
for(const [u,v,r] of [[-15.59,64.19,.721],[-17.19,56.28,.783],[-4.71,57.73,.69],
  [-4.71,62.84,.62],[-4.71,69.35,.586],[13.38,66.84,.724],[15.52,60.23,.72]]){
  const h=deck;
  cyl(u,v,skirt,h,r,r,blue,14,false);
  cyl(u,v,h-.294,h+.02,r+.083,r+.083,steel,14);
  for(let j=0;j<5;j++){
    const y=.82+j*1.48;
    cyl(u,v,y,y+.039,r+.014,r+.014,azure,14,false);
  }
  sight({pts:ring(u,v,r,12),h});
}

// The upper floor projects across the drive, leaving an open bay over
// the central row of pillars. Tile the soffit and frame each light.
const canopy=[[-15.84,63.92],[-4.12,62.97],[-4.12,70.26],[-12.58,70.26],[-14.41,66.58]];
// Drop the pale soffit under the silver hull, so the eye sees only
// the lower finish where the two floors meet over the entrance.
const soffit=deck-.12;
cap(canopy,soffit,15.26,pearl);
sight({pts:canopy,low:soffit,h:15.26});
for(const [y,h,c] of [[8.73,9.65,tin],[9.65,9.701,edge],[9.701,10.96,pearl],[10.96,11.04,steel],
  [11.04,12.17,ice],[12.17,12.23,edge],[13.14,14.39,ice],[14.39,14.48,slate]]){
  face(front(-12.58,-4.12,y,h,70.279),c);
  face([[-4.096,y,70.26],[-4.096,y,63],[-4.096,h,63],[-4.096,h,70.26]],c);
  face([[-14.431,y,66.592],[-12.601,y,70.272],[-12.601,h,70.272],[-14.431,h,66.592]],c);
}
for(let i=0;i<5;i++){
  const y=14.626+i*.108;
  face(front(-7.42,-5.65,y,y+.062,70.287),slate);
}
for(let j=0;j<7;j++){
  const u=-12.21+j*1.149;
  face(front(u,u+.023,8.592,15.22,70.295),steel);
  for(const v of [65.52,66.83,68.14,69.45]){
    const lamp=(r,y)=>rect(u-r,u+r,v-r,v+r).map(p=>point(p,y));
    face(lamp(.238,soffit-.061),edge);
    lit(lamp(.173,soffit-.088),'warm');
  }
  if(!(j%2)){
    box(u-.172,u+.172,14.88,15.28,70.23,70.51,steel);
    lit(front(u-.129,u+.129,14.941,15.18,70.539),'warm');
  }
}
for(let j=1;j<12;j++){
  const u=(j-6)*2.28;
  beam(arch(u,0,.06),arch(u,1.69,1.71),.082,steel);
  if(j%2){
    const y=arch(u,0,0)[1];
    lit(front(u-.39,u+.39,y-.076,y+.076,68.32),'warm');
  }
}
// Tall narrow atrium set behind the second row of columns. Close the
// recess above the through passage. The glass begins at the soffit.
const lobby=rect(-4.12,-1.024,55.71,63.84);
// The underside of the hull already spans both infill panels.
prism(b,lobby,deck,17.41,edge);
glass(front(-4.08,-1.065,deck+.052,17.37,63.885),3,5,41,22);
coll.push({pts:lobby,low:deck,h:17.41});
for(let i=0;i<4;i++){
  const u=-4.081+i*1.006;
  box(u-.038,u+.038,deck,17.41,63.86,63.99,tin);
}
for(let i=0;i<6;i++){
  const y=deck+i*1.766;
  box(-4.096,-1.043,y,y+.085,63.85,63.96,steel);
}
for(let i=0;i<8;i++){
  const u=-12.84+i*1.435;
  for(const v of [52.69,54.31,55.93,57.55,59.17,60.79,62.41]){
    lit(rect(u-.156,u+.156,v-.156,v+.156).map(p=>point(p,deck-.036)),'warm');
  }
}
const high=rect(-1.024,11.41,62.45,65.59);
prism(b,high,deck,16.86,tin);
coll.push({pts:high,low:deck,h:16.86});
for(let k=0;k<11;k++){
  const y=.177+k*1.498;
  for(let j=0;j<4;j++){
    const a=-1.02+3.105*j;
    face(front(a+.012,a+3.088,y,y+1.472,65.638),k%4===1?0xb9bfbf:0xcecfca);
  }
}
for(let i=0;i<2;i++){
  const u=-.913+6.152*i;
  glass(front(u,u+5.984,11.63,13.98,65.685),4,1,14+i*4,26);
  for(let j=0;j<5;j++){
    const y=14.79+.237*j;
    face(front(u+1.34,u+4.52,y,y+.131,65.687),edge);
  }
}
for(const y of [11.46,14.04])box(-1.02,11.23,y,y+.147,65.59,65.9,slate);
box(-.31,10.63,8.34,10.73,65.61,65.84,pearl);
strip(front(-.259,10.58,8.395,10.675,65.858),[225,227,222],[131,151,160],11);
letters(b,'국립광주과학관',{x:5.16,y:8.76,z:65.91,h:1.25,depth:.095,hex:deep,weight:.144});
for(let j=0;j<3;j++){
  const u=2.41+j*2.08;
  lit(front(u-.999,u+.999,.36,3.61,65.68),'lobby');
  glass(front(u-.965,u+.965,.36,2.92,65.72),2,1,4+j*2,12);
  for(const t of [u-1.012,u,u+1.012])box(t-.037,t+.037,.36,3.51,65.71,65.838,edge);
  for(const d of [-.139,.139])box(u+d-.017,u+d+.017,1.15,2.29,65.82,65.911,tin);
  box(u-1.02,u+1.02,2.88,2.975,65.74,65.946,steel);
  coll.push({pts:rect(u-1.03,u+1.03,65.59,65.837),h:3.53});
}
for(let j=0;j<3;j++){
  const u=2.41+j*2.08;
  const lamp=rect(u-.689,u+.689,66.02,66.263).map(p=>point(p,3.473));
  lit(lamp,'warm');
}
for(const y of [4.11,5.96]){
  for(let j=0;j<6;j++){
    const a=-.876+2.025*j;
    face(front(a,a+1.961,y,y+.17,65.672),slate);
  }
}
glass(front(1.28,7.708,4.31,5.93,65.686),6,1,33,7);
box(.87,8.22,3.52,3.76,65.51,66.51,steel);
lit(front(1.12,7.98,3.56,3.649,66.527),'warm');
coll.push({pts:rect(.87,8.22,65.59,66.51),low:3.52,h:3.76});

// Each paved section uses its own grade. The player samples offsets
// along world X and Z, so rotate the derivatives as well as the corners.
function apron(P,bias,du,dv,finish=paving){
  const [dx,dz]=toWorld(du,dv,ry);
  plat.push({pts:world(P),slope:[bias,dz,0,dx]});
  const height=(u,v)=>bias+du*u+dv*v;
  // A height callback gives prism only its side walls. Fill each grade
  // at the walking plane, below the raised tile and guide strips.
  prism(b,P,skirt,height,grit,{top:false});
  face(P.map(([u,v])=>[u,height(u,v),v]).reverse(),finish);
  return (u,v,h=.014)=>[u,height(u,v)+h,v];
}
const gateY=.363,turn=.119;
const way=[[65.55,-12.86,14.26,gateY],[81.32,-12.86,14.26,.239],[96.3,-12.86,14.26,turn],
  [108.4,-12.86,14.26,turn],[116.2,-8.75,9.19,-.449],[122.84,-5.83,5.49,-1.34]];
for(let i=1;i<way.length;i++){
  const [v,l,r,y]=way[i-1],[w,L,R,h]=way[i],s=(h-y)/(w-v);
  const at=apron([[l,v],[r,v],[R,w],[L,w]],y-v*s,0,s);
  function pave(t,f,d=.023){
    const u=l+(L-l)*f+(r-l+f*((R-r)-(L-l)))*t;
    return at(u,v+(w-v)*f,d);
  }
  const m=Math.ceil((w-v)/1.91);
  for(let j=0;j<m;j++){
    const A=(j+.009)/m,B=(j+.99)/m,n=i<4?12:8;
    for(let k=0;k<n;k++){
      const a=.04+(k+.009)*.92/n,c=.04+(k+.991)*.92/n;
      face([pave(a,A),pave(a,B),pave(c,B),pave(c,A)],(j+k)%3?0xb4b3ab:0xaea9a3);
    }
  }
  for(const k of [.014,.969]){
    face([pave(k,0),pave(k,1),pave(k+.017,1),pave(k+.017,0)],slate);
  }
  for(const u of [2.231,2.368,2.505]){
    face(rect(u,u+.091,v,w).reverse().map(q=>at(...q,.043)),0xd6ad53);
  }
}
const fall=-.12/(96.3-81.32),base=turn-96.3*fall;
const eastWalk=apron(rect(14.26,29.71,90.51,96.3),base,0,fall,0xac7162);
const exit=apron(rect(29.71,60.19,90.51,96.3),base+29.71*.032,-.032,fall,0xac7162);
for(const [a,c,f] of [[14.26,29.71,eastWalk],[29.71,60.19,exit]]){
  for(const v of [90.63,93.36,96.1]){
    face(rect(a,c,v,v+.088).reverse().map(q=>f(...q,.028)),pearl);
  }
}
const spur=apron(rect(-22.54,-12.86,sz,108.4),turn,0,0);
for(let k=0;k<7;k++){
  const a=-22.512+k*1.377;
  face(rect(a,a+1.345,sz+.04,108.36).reverse().map(q=>spur(...q)),k%2?grit:sand);
}

// A three-quarter turn climbs from the plaza to the door of Space 360.
// A sector cannot be a single sloping plane. Its inner edge is shorter
// than its outer edge. Split it on the same diagonal as the visible deck.
const inner=20.34,outer=24.56,steps=36;
const atRamp=(j,r,d=0)=>round(sx,sz,r,-j*1.5*Math.PI/steps,turn+(bridge-turn)*j/steps+d);
function triangle(P,hex){
  const [[u,y,v],[U,Y,V],[a,h,c]]=P;
  const det=(U-u)*(c-v)-(a-u)*(V-v);
  const du=((Y-y)*(c-v)-(h-y)*(V-v))/det;
  const dv=((U-u)*(h-y)-(a-u)*(Y-y))/det;
  const [dx,dz]=toWorld(du,dv,ry);
  const pts=world(P.map(([x,,z])=>[x,z]));
  plat.push({pts,slope:[y-du*u-dv*v,dz,0,dx]});
  tri(P,hex);
}
const rail=(p,q)=>{
  for(const d of [.46,1.02]){
    const f=([u,y,v])=>[u,y+d,v];
    beam(f(p),f(q),.062,d<1?steel:pearl);
  }
  const [u,y,v]=p;
  box(u-.043,u+.043,y-.087,y+1.06,v-.043,v+.043,steel);
  const [x,h,z]=q;
  const scale=.067/Math.hypot(z-v,x-u),a=scale*(z-v),c=scale*(u-x);
  coll.push({pts:[[u+a,v+c],[x+a,z+c],[x-a,z-c],[u-a,v-c]],low:y-.22,h:h+1.05});
};
for(let i=0;i<steps;i++){
  const p=(r,d=0)=>atRamp(i,r,d),q=(r,d=0)=>atRamp(i+1,r,d);
  triangle([p(inner),p(outer),q(outer)],i%3?tin:ice);
  triangle([p(inner),q(outer),q(inner)],i%3?tin:ice);
  const P=[p(inner),p(outer),q(outer),q(inner)];
  coll.push({pts:P.map(([u,,v])=>[u,v]),low:P[0][1]-.43,h:P[2][1]});
  face([p(inner,-.43),q(inner,-.43),q(outer,-.43),p(outer,-.43)],slate);
  for(const [r,d] of [[inner,.106],[outer,-.106]]){
    face([p(r,-.43),q(r,-.43),q(r),p(r)],pearl);
    if(i%2===1){
      const edge=(t,a)=>mix(p(r+d*a,.021),q(r+d*a,.021),t);
      lit([edge(.39,2.04),edge(.61,2.04),edge(.61,3.64),edge(.39,3.64)],'warm');
    }
    rail(p(r+d),q(r+d));
    {
      // Both faces need the same offset from the chord, towards
      // the pool on the inside and away from it on the outside.
      const light=(t,y)=>mix(p(r-d*.24,y),q(r-d*.24,y),t);
      // Continue the narrow guide light up to the landing. Recess
      // a short gap at every joint so the curve stays legible at night.
      lit([light(.042,-.306),light(.958,-.306),light(.958,-.136),light(.042,-.136)],'sky');
    }
  }
  if(i%3===2){
    const [u,y,v]=p((inner+outer)/2);
    cyl(u,v,skirt,y-.61,.418,.418,steel,10,false);
    cyl(u,v,y-.64,y-.362,.418,.704,tin,10,false);
    coll.push({pts:ring(u,v,.418,10),h:y-.61});
    coll.push({pts:ring(u,v,.704,10),low:y-.64,h:y-.362});
  }
}
lit(front(sx+.02,sx+4.208,bridge-.306,bridge-.136,sz+outer+.02),'sky');
const bend=rect(sx,sx+4.22,sz+inner,sz+outer);
const crossing=rect(sx,sx+4.22,sz+11.71,sz+inner);
for(const P of [bend,crossing]){
  cap(P,bridge-.44,bridge,tin);
  coll.push({pts:P,low:bridge-.44,h:bridge});
  plat.push({pts:world(P),slope:[bridge,0,0]});
}
for(const u of [sx+.106,sx+4.114]){
  const v=sz+11.96,n=u<sx+1?4:6;
  for(let j=0;j<n;j++){
    const p=k=>[u,bridge,v+k*(u<sx+1?inner-11.96:outer-12.066)/n];
    rail(p(j),p(j+1));
  }
}
rail([sx,bridge,sz+outer-.106],[sx+4.114,bridge,sz+outer-.106]);
for(const d of [.106,4.114]){
  const v=sz+(d<1?inner:outer-.106);
  box(sx+d-.052,sx+d+.052,bridge-.138,bridge+1.093,v-.052,v+.052,steel);
}
for(let j=0;j<7;j++){
  const v=sz+12.28+j*1.821;
  for(const u of [sx+.26,sx+3.96]){
    face(rect(u-.096,u+.096,v-.372,v+.372).reverse().map(p=>point(p,bridge+.012)),edge);
    lit(rect(u-.077,u+.077,v-.319,v+.319).reverse().map(p=>point(p,bridge+.027)),'warm');
  }
}
const portal=rect(sx+.262,sx+3.958,sz+10.26,sz+11.96);
cap(portal,bridge,bridge+3.71,edge);
coll.push({pts:portal,low:bridge,h:bridge+3.71});
glass(front(sx+.71,sx+3.51,bridge+.11,bridge+3.46,sz+12.006),2,1,9,29);
for(const a of [.61,2.11,3.61]){
  box(sx+a-.036,sx+a+.036,bridge,bridge+3.49,sz+11.94,sz+12.059,tin);
}
lit(front(sx+.59,sx+3.63,bridge+3.49,bridge+3.61,sz+12.033),'warm');
// The spherical wall cuts back over the door. Box in the reveal so the
// approach reads as a doorway even from the far side of the ramp.
for(const u of [sx+.198,sx+4.022]){
  box(u-.147,u+.147,bridge,bridge+3.984,sz+10.33,sz+12.36,tin);
  lit(front(u-.054,u+.054,bridge+.36,bridge+3.54,sz+12.382),'white');
  sight({pts:rect(u-.147,u+.147,sz+11.96,sz+12.36),low:bridge,h:bridge+3.984});
}
for(const u of [sx+1.916,sx+2.304]){
  box(u-.024,u+.024,bridge+.81,bridge+1.97,sz+12.03,sz+12.131,tin);
}
const lintel=rect(sx+.043,sx+4.177,sz+10.91,sz+12.42);
cap(lintel,bridge+3.714,bridge+4.126,slate);
coll.push({pts:lintel,low:bridge+3.714,h:bridge+4.126});
lit(front(sx+.54,sx+3.68,bridge+3.812,bridge+3.941,sz+12.451),'sky');

// Dark water in the ring under the bridge. Low concentric stone courses
// catch the reflection at the base of the mirrored gallery.
const pool=ring(sx,sz,19.63,48);
prism(b,pool,skirt,.294,grit,{roofHex:water});
coll.push({pts:pool,h:.628});
for(let j=0;j<48;j++){
  const A=j*Math.PI/24,B=(j+1)*Math.PI/24;
  const band=(r,R,y,h,t=0)=>[round(sx,sz,r,A+t,y),round(sx,sz,r,B-t,y),
    round(sx,sz,R,B-t,h),round(sx,sz,R,A+t,h)];
  face(band(18.96,19.63,.628,.628,.0011),j%4?tin:pearl);
  for(const r of [18.96,19.63])face(band(r,r,.291,.628),r>19?grit:slate);
  for(let i=1;i<6;i++){
    const r=8.44+i*1.66+Math.sin(i+j)*.119;
    face(band(r,r+.12,.323,.323,.006),i%2?0x496f73:0x34585f);
  }
  if(j%3===1)lit(band(9.11,9.38,.34,.34,.021),'sky');
}

// The west sign is on the tapered end of the hull, past the portholes.
// Use the chord of the three forward sections to orient the lettering.
const westEnd=i=>[sections[i][1],sections[i][0]];
const nameWall=wallFrame(westEnd(last),westEnd(10));
const half=nameWall.L*.5;
const tab=(s,d)=>{
  const [u,,v]=nameWall.at(half+s,0,d);
  return [u,v];
};
const fascia=[tab(8.16,-.26),tab(8.16,.625),tab(-8.16,.625),tab(-8.16,-.26)];
cap(fascia,10.41,13.64,edge);
const [mx,mz]=tab(0,.653),unit=tab(-1,.653);
letters(plaque,'국립광주과학관',{x:mx,z:mz,y:11.05,h:1.89,dir:[unit[0]-mx,unit[1]-mz],weight:.138,depth:.025});
coll.push({pts:fascia,low:10.41,h:13.64});

// The port windows on the long face lie on two adjacent wall panels.
// Recessed blue discs and thin silver rims follow the local wall normal.
for(const k of [8,9]){
  const f=wallFrame(westEnd(k+1),westEnd(k));
  for(let j=0;j<3;j++){
    const u=f.L*(j+.5)/3;
    const p=(t,r,d)=>f.at(u+r*Math.cos(t),11.31+r*Math.sin(t),d);
    for(let i=0;i<14;i++){
      const a=i*Math.PI/7,c=(i+1)*Math.PI/7;
      face([p(a,.86,.13),p(c,.86,.13),p(c,.71,.14),p(a,.71,.14)],slate);
      tri([p(a,.71,.09),p(c,.71,.09),p(0,0,.09)],i<7?dark:0x456777);
    }
  }
}

// The two shallow basins beside the main hall do not survive in the
// regional water tiles. Keep the water level, coping and shadows local.
// Trim the south tips at the entrance walk. The west corner turns early
// where the fast terrain rises out of the water.
const westBasin=[[-22.41,-50.72],[-34.18,-57.35],[-85.77,31.27],[-80.71,50.06],
  [-14.06,91.49],[-14.06,75.65],[-17.48,68.36],[-29.15,38.36],[-30.52,-20.07]];
const eastBasin=[[35.07,-15.68],[65.07,3.01],[15.51,83.25],[15.51,72.59],
  [25.08,51.93],[35.04,15.05]];
function poolWall(P,y){
  const Q=outward(P);
  prism(b,Q,skirt,y,grit,{roofHex:0x41636c});
  parapet(b,Q,y,.223,slate,{t:.521,copeHex:tin});
  coll.push({pts:Q,h:y+.223});
  for(const [i,p] of Q.entries()){
    const {L,at}=wallFrame(p,Q[(i+1)%Q.length]),n=Math.ceil(L/3.07);
    for(let k=0;k<n;k++){
      const s=L*(k+.5)/n;
      face([at(s+.027,y+.239,-.499),at(s+.027,y+.239,-.02),
        at(s-.027,y+.239,-.02),at(s-.027,y+.239,-.499)],steel);
      if(k%3===1){
        lit([at(s+.21,y-.263,.036),at(s-.21,y-.263,.036),
          at(s-.21,y-.168,.036),at(s+.21,y-.168,.036)],'frost');
      }
    }
  }
}
poolWall(westBasin,.996);
poolWall(eastBasin,.969);
// Short broken traces of the eaves and sky. Offset each band into
// the pool. The two long sides have different wall orientations.
for(const [p,q,n,dir,y] of [[[-30.52,-20.07],[-29.15,38.36],9,-1,.996],
  [[35.04,15.05],[25.08,51.93],4,1,.969]]){
  const {L,at}=wallFrame(p,q);
  for(let i=0;i<n;i++){
    for(let j=0;j<14;j++){
      const a=1.04+j*(L-4)/14+.519*Math.cos(i+j),c=a+1.41+.656*Math.sin(i+j*5);
      const d=.94+i*1.391+.212*Math.sin(j*2+i);
      const r=(u,t)=>at(u,y+.021,t*dir);
      face([r(a,d),r(a+.336,d+.172),r(c,d+.216),r(c-.152,d+.061)],
        i%3===0?0x335660:(i+j)%3?0x55737b:0x63848b);
    }
  }
}

// The roof light narrows towards the ends of the hall. The two runs
// stop at the service court and the central dome.
function ridge(z){
  const i=sections.findIndex(s=>s[0]>=z),a=sections[i-1],c=sections[i];
  return a[3]+(c[3]-a[3])*(z-a[0])/(c[0]-a[0]);
}
for(const [v,w,d,r] of [[-64,-45.3,1.12,2.64],[-25.42,-9.71,3.02,3.82],[14.72,52.17,4.28,1.71]]){
  const n=Math.ceil((w-v)/1.66);
  const p=(i,t,h=.106)=>{
    const z=v+(w-v)*i/n;
    return [2.09+(d+(r-d)*i/n)*t,ridge(z)+h,z];
  };
  for(let i=0;i<n;i++){
    face([p(i,-1),p(i+1,-1),p(i+1,1),p(i,1)],i%3?0x69838d:0x7f929a);
    face([p(i,-1,.138),p(i+.054,-1,.138),p(i+.054,1,.138),p(i,1,.138)],slate);
    for(const t of [-1,0,1]){
      face([p(i,t-.023,.15),p(i+1,t-.023,.15),p(i+1,t+.023,.15),p(i,t+.023,.15)],t?steel:tin);
      if(t)face([p(i,t,-.19),p(i,t),p(i+1,t),p(i+1,t,-.19)],slate);
    }
  }
}
const plant=rect(-10.37,14.69,-45.03,-25.72);
cap(plant,22.1,24.16,slate);
parapet(b,plant,24.16,.48,pearl,{t:.235,copeHex:tin});
coll.push({pts:plant,low:22.1,h:24.64});
flat(b,rect(-2.64,6.71,-44.68,-26.07),24.177,grit);
for(const x of [-8.91,8.34]){
  for(let k=0;k<3;k++){
    const z=-43.88+k*5.94;
    const base=rect(x,x+5.25,z,z+5.12);
    prism(b,base,24.16,25.12,k%2?tin:steel);
    cyl(x+2.6,z+2.58,25.12,25.44,1.92,1.92,slate);
    cyl(x+2.6,z+2.58,25.44,25.48,1.62,1.62,ink);
    for(let i=-2;i<=2;i++){
      const t=Math.sqrt(1.62**2-(i*.58)**2);
      face(rect(x+2.6-t,x+2.6+t,z+2.53+i*.58,z+2.63+i*.58).reverse().map(p=>point(p,25.51)),tin);
    }
    coll.push({pts:base,low:24.16,h:25.51});
  }
}
const far=[
  farBox(1.2,-12.34,55.81,93.86,skirt,22.86-skirt,'#bcc6cc',ry),
  farBox(2.6,-71.14,39.7,26.3,skirt,21.05-skirt,'#b4c2c9',ry),
  farBox(.21,50,36.07,34,skirt,20.98-skirt,'#b6c1c5',ry),
  farBox(skyX,skyZ,19.5,19.5,22.86,top-22.86,'#477490',ry),
  farBox(sx,sz,19.61,19.61,skirt,sy+sr-skirt,'#aab6ba',ry),
];
// The camera needs room for the projecting frames and the two header
// lights when it lifts over the player's shoulder. The walking line stays put.
const viewWalls=[
  [1.28,7.708,65.59,66.02,.36,3.52],
  [1.28,7.708,65.59,65.72,3.76,8.34],
  [sx+.262,sx+3.958,sz+11.96,sz+12.21,bridge,bridge+3.71],
  [.87,8.22,65.59,66.54,3.4,3.76],
  [sx+.043,sx+4.177,sz+10.91,sz+12.451,bridge+3.65,bridge+4.126],
];
await writeOffice({id:'gwangju-science',name:'국립광주과학관',title:'Gwangju National Science Museum',
  gu:'광주 북구',x,z,top,deck,dem:25.9,ry,groundOffset:[...toWorld(2.41,65.82,ry),0],
  treeOffset:toWorld(-16,36,ry),treeRadius:102,plan,excludeYards:true,preserveYardRows:true,coll,plat,viewColl,viewWalls,far,walls:[0,0,0,0,0],radius:162,...facade,glassShadow:true,shareVertices:true,repeatedPixels:true,
  notes:'Original model and textures by scripts/gen-gwangju-science.mjs. Main hall and Space 360 footprint references from OpenStreetMap contributors (ODbL), ways 398110506 and 565081133. Reflecting ponds based on ways 473540624 and 473541081. Heights, facade, gallery ramp and landscaping estimated. See audit/regional-landmarks/gwangju-science.md.'});
registerFiles(['public/models/heroes/gwangju-science.glb']);
