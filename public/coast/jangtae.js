// 장태산자연휴양림 숲속어드벤처. 대전시 개방 자료의 팔각 전망대 175㎡,
// 높이 27m, 램프 160m와 폭 1.8m의 스카이웨이. 수관 안쪽 굴곡은 추정.
// 동쪽의 남북 방향 출렁다리는 다른 시설이다.
import { model, lettering } from './steel.js';

const { PI, cos, sin, hypot, min, max, ceil, round } = Math;
const corner = PI / 4, yaw = 4 * PI / 180;
const outer = Math.sqrt(175 / (4 * sin(corner))), inner = outer - 2.18;
const sky = 14.2, roof = 27;
const steel = 0xcd874d, post = 0xe09c5d, shade = 0x8c5031, silver = 0xcdd0ce;
const polar = (i, r) => [r * cos(yaw - corner * i), r * sin(yaw - corner * i)];
const mix = ([x,z], [u,v], t) => [x + (u-x)*t, z + (v-z)*t];
const lift = ([x,z], h) => [x,h,z];
const dist = (a,b) => hypot(b[0]-a[0], b[1]-a[1]);
const around = r => Array.from({length:8}, (_,i) => polar(i,r));
const outside = around(outer), inside = around(inner);
const gate = t => mix(outside[0],outside[1],t);
const path = [
  gate(.26),[21,-4.9],[27,-2],[34,4.6],[45,3.9],[54,-4.6],[63,-3.3],
  [71,.2],[77,-2.6],[83,-5.5],[90,-2],[98,0],[107,-4.1],[115,.8],
  [123,1.3],[131,-6.6],[139,-7.1],[147,-2.8],[154,-7.5],[161,-10.1],
  [167,-11.4],[174,-15],[181,-19.2],
];
const end = path.length - 1, turn = path[12][0];
const thresholdPoint = [path[end][0],path[end][1]+.9];
const groundPoints = [[0,0], thresholdPoint, ...outside, ...inside, ...path.slice(1,-1), [182.4,-20.1]];
export function samples({x,z}) {
  return groundPoints.map(([a,b]) => [x+a,z+b]);
}

export function build({THREE,x,z,height}) {
  const {face,solid,finish} = model(THREE,0,0);
  const ground = samples({x,z}).map(p => height(...p)), base = ground[0];
  const prism = (p,h,k) => solid(p.map(([a,b]) => [a+x,b+z]), h+base,k+base);
  function wall(a,b,h,k,w=.065) {
    const d=dist(a,b), u=(b[1]-a[1])*w/d, v=(a[0]-b[0])*w/d;
    const shift = (p,t) => [p[0]+t*u,p[1]+t*v];
    prism([shift(a,1),shift(b,1),shift(b,-1),shift(a,-1)],h,k);
  }
  function pier(p,h,k,r,color,n=4,cap=false,collide=false) {
    const loop = Array.from({length:n}, (_,i) => {
      const t = (2*i+1)*PI/n;
      return [p[0]+r*cos(t),p[1]+r*sin(t)];
    });
    for (let i=0;i<n;i++) {
      const a=loop[i],b=loop[(i+1)%n];
      face(lift(a,h),lift(a,k),lift(b,k),lift(b,h),color);
      if (cap && i>0 && i<n-1) {
        const first=lift(loop[0],k);
        face(lift(b,k),lift(a,k),first,first,color);
      }
    }
    if (collide) prism(loop,h,k);
  }
  // Rectangular stock along an inclined or level member. The ends sit
  // inside the uprights. Thin tension wires are two-sided flat strips.
  function beam(a,b,h,k,r,color) {
    const d=dist(a,b), u=(b[1]-a[1])*r/d, v=(a[0]-b[0])*r/d;
    const t=r*hypot(1,(k-h)/d);
    const section = ([x,z],y) => [[x+u,y-t,z+v],[x+u,y+t,z+v],[x-u,y+t,z-v],[x-u,y-t,z-v]];
    const A=section(a,h), B=section(b,k);
    for (let i=0;i<4;i++) {
      const j=(i+1)%4;
      face(A[i],A[j],B[j],B[i],color);
    }
  }
  function rail(a,b,h,k) {
    const span = ceil(dist(a,b)/1.95);
    for (let i=1;i<span;i++) {
      const t=i/span, y=h+(k-h)*t;
      pier(mix(a,b,t),y,y+1.15,.055,post);
    }
    for (let j=1;j<=5;j++) {
      const t=.18*j;
      face(lift(a,h+t),lift(a,h+t+.029),lift(b,k+t+.029),lift(b,k+t),silver);
    }
    beam(a,b,h+1.117,k+1.117,.034,silver);
    const n=max(1,ceil(Math.abs(k-h)/.56));
    for (let i=0;i<n;i++) {
      const l=i/n, r=(i+1)/n, p=h+(k-h)*l, q=h+(k-h)*r;
      wall(mix(a,b,l),mix(a,b,r),min(p,q)-.04,max(p,q)+1.15);
    }
  }
  // The same four corners define the deck, steel edge and walk surface.
  function deck(a,b,c,d,H,K) {
    const h=H(a),j=H(b),k=K(c),l=K(d);
    const count=max(1,round((dist(a,c)+dist(b,d))/.95));
    let A=lift(a,h), B=lift(b,j);
    for (let i=1;i<=count;i++) {
      const t=i/count, C=lift(mix(a,c,t),h+(k-h)*t), D=lift(mix(b,d,t),j+(l-j)*t);
      face(A,B,D,C,i%2 ? 0x816555 : 0x755a4b);
      A=C; B=D;
    }
    face(lift(a,h-.22),lift(c,k-.22),lift(d,l-.22),lift(b,j-.22),0x614234);
    for (const [u,v,y,t] of [[a,c,h,k],[d,b,l,j]]) {
      face(lift(u,y),lift(v,t),lift(v,t-.09),lift(u,y-.09),shade);
      face(lift(u,y-.09),lift(v,t-.09),lift(v,t-.22),lift(u,y-.22),steel);
    }
  }

  // Two of the internal columns are transferred above the service path.
  // Keep its centre line clear at walking height on the coarser terrain too.
  for (let i=0;i<8;i++) {
    for (const [ring,r,offset] of [[outside,.197,2],[inside,.144,10]]) {
      const a=ring[i], groundY=ground[offset+i]-base;
      const raised=ring===inside && (i===2 || i===3);
      if (!raised) pier(a,groundY-.58,groundY+.38,r+.14,0x96928a,8,true,true);
      pier(a,raised?5.4:groundY+.37,roof+1.37,r,post,8,true,true);
      if (raised) beam(outside[i],a,3.4,5.4,.109,steel);
    }
    const a=outside[i], b=outside[(i+1)%8], c=inside[i];
    for (const h of [5.4,9.7,sky-.39]) {
      beam(a,b,h,h,.095,steel);
      beam(a,c,h,h,.105,steel);
    }
    for (const [h,k] of [[5.4,9.7],[9.7,sky-.39]]) {
      beam(a,b,h,k,.082,steel);
      beam(c,a,h,k,.068,steel);
    }
    for (let j=0;j<4;j++) {
      const h=sky+j*(roof-sky)/4;
      beam(polar(i,inner-.103),polar(i+1,inner-.103),h-.27,h+2.91,.052,shade);
    }
  }

  // Thirty-one rising sides, about 160 m at mid-width, plus level
  // landings. A single ramp axis cannot follow eight turns. Subdivide the
  // collision plate only, to keep foot height within 7 cm of the boards.
  const level = i => sky+(roof-sky)*max(0,min(31,i-1))/31;
  for (let i=0;i<=32;i++) {
    const p=i%8, q=(i+1)%8, a=inside[p], b=outside[p], c=inside[q], d=outside[q];
    const h=level(i), k=level(i+1);
    deck(a,b,c,d,()=>h,()=>k);
    const n=h===k?1:3;
    for (let j=0;j<n;j++) {
      const l=j/n,r=(j+1)/n, y=h+(k-h)*(l+r)/2;
      prism([mix(a,c,l),mix(a,c,r),mix(b,d,r),mix(b,d,l)],y-.22,y).walkableRoof=true;
    }
    if (i<30) rail(a,c,h,k);
    // At the upper landing the inside edge runs into the summit apron.
    // One rail on top of that apron suffices for both levels.
    else if (i<32) wall(a,c,h-.04,roof);
    if (i) rail(b,d,h,k);
    else {
      rail(b,gate(.11),h,h);
      rail(gate(.41),d,h,h);
      rail(a,b,h,h);
    }
    if (i===32) rail(c,d,k,k);
  }

  // Octagonal belvedere, steel mast and scalloped tensioned canopy.
  prism(inside.slice().reverse(),roof-.25,roof).walkableRoof=true;
  // Parallel timber boards clipped to all eight sides, including the
  // two triangular ends. The ramp meets the flat top at the east corner.
  const board = (w,v) => [cos(yaw)*w-sin(yaw)*v,roof,sin(yaw)*w+cos(yaw)*v];
  let index=0;
  for (let i=0;i<4;i++) {
    const a=inner*sin((i-2)*corner), b=inner*sin((i-1)*corner);
    const l=i===0?0:inner*cos((i-2)*corner), r=i===3?0:inner*cos((i-1)*corner);
    const n=round((b-a)/.28);
    let L=board(-l,a), R=l?board(l,a):L;
    for (let j=1;j<=n;j++) {
      const w=l+(r-l)*j/n, v=a+(b-a)*j/n;
      const A=board(-w,v), B=i===3&&j===n?A:board(w,v);
      const color=index++%2 ? 0x806457 : 0x896e61;
      if (L===R) face(L,A,B,B,color);
      else if (A===B) face(A,R,L,L,color);
      else face(L,A,B,R,color);
      L=A; R=B;
    }
  }
  for (let i=0;i<8;i++) {
    const a=inside[i], b=inside[(i+1)%8];
    if (i) rail(a,b,roof,roof);
    const below=[0,roof-.25,0];
    face(lift(b,roof-.25),lift(a,roof-.25),below,below,shade);
    const low = i<6 ? roof-.25 : level(i+24);
    if (i===7) {
      const c=lift(a,low);
      face(lift(a,roof),lift(b,roof),c,c,steel);
    } else face(lift(a,roof),lift(b,roof),lift(b,i===6?level(31):low),lift(a,low),steel);
  }
  const hub=[.72,.15];
  pier(hub,roof,roof+.46,1.02,0x503832,4,true,true);
  pier(hub,roof+.45,roof+3.13,.112,0x45443f,8,false,true);
  pier(hub,roof+3.03,roof+4.73,.032,silver);
  pier(hub,roof+3.01,roof+3.16,.33,0x757c80,8,true);
  function cloth(i,t) {
    const a=PI*i/16, scallop=sin(4*a)**2;
    const r=.24+t*(3.11-.29*scallop);
    return [hub[0]+r*cos(a),roof+3.1-.59*t-.24*sin(PI*t)+.13*t*scallop,hub[1]+r*sin(a)];
  }
  for (let i=0;i<32;i++) {
    for (const u of [0,.5]) face(cloth(i,u),cloth(i+1,u),cloth(i+1,u+.5),cloth(i,u+.5),i%4<2?0xeeeae3:0xf6f3ed);
  }

  // The western half follows the treetops. The eastern approach descends
  // to a surveyed threshold, without a floating end on the fallback DEM.
  const grade=(ground[1]-base+.1-sky)/(path[end][0]-turn);
  const levelAt = p => sky+grade*max(0,p[0]-turn);
  const angle = (a,b) => Math.atan2(b[1]-a[1],b[0]-a[0]);
  function edges(p,i) {
    if (!i) return [gate(.41),gate(.11)];
    if (i===end || p[0]===turn) return [[p[0],p[1]-.9],[p[0],p[1]+.9]];
    const a=angle(path[i-1],p),b=angle(p,path[i+1]), m=(a+b)/2, r=.9/cos((a-b)/2);
    return [-r,r].map(t => [p[0]-sin(m)*t,p[1]+cos(m)*t]);
  }
  const stations=path.map(edges);
  for (let i=0;i<=end;i++) {
    const p=path[i], h=levelAt(p), [a,b]=stations[i];
    for (const v of [a,b]) pier(v,levelAt(v)-.12,levelAt(v)+1.16,.076,steel,4,true);
    if (i && i<end) {
      const bottom=ground[17+i]-base, cap=min(h-.22,bottom+.32);
      pier(p,min(cap-.2,bottom-.58),cap,.36,0x9b9992,8,true,true);
      if (cap<h-.22) pier(p,cap-.01,h-.18,.19,post,8,false,true);
      beam(a,b,levelAt(a)-.31,levelAt(b)-.31,.11,steel);
      if (h-bottom>3.5) for (const j of [i-1,i+1]) {
        const tip=mix(p,path[j],.27);
        beam(p,tip,h-2.68,levelAt(tip)-.28,.071,steel);
      }
    }
    if (!i) continue;
    const [c,d]=stations[i-1];
    deck(c,d,a,b,levelAt,levelAt);
    const pts=[c,a,b,d], lo=min(...pts.map(levelAt)), hi=max(...pts.map(levelAt));
    const plate=prism(pts,lo-.22,hi);
    plate.walkableRoof=true;
    if (hi>lo) {
      const u=pts.map(p=>p[0]);
      plate.rise=[min(...u),hi+base,max(...u),lo+base];
      plate.thickness=.22;
    }
    rail(c,a,levelAt(c),levelAt(a));
    rail(d,b,levelAt(d),levelAt(b));
  }
  // Steel gate at the lower end, laid out across the incline. Its
  // bilingual photo sign is reduced to hand-drawn Korean strokes.
  const [a,b]=stations[end-1], centre=path[end-1], h=levelAt(centre);
  const radius=dist(a,b)/2, u=(a[0]-b[0])/radius/2, v=(a[1]-b[1])/radius/2;
  const point=(s,t,d=0)=>[centre[0]+s*u-d*v,h+t,centre[1]+s*v+d*u];
  for (const p of [a,b]) pier(p,levelAt(p)+1.1,h+2.26,.047,silver,6,false,true);
  const arch=(j,r,d) => point(cos(j*PI/12)*r,2.25+sin(j*PI/12)*r,d);
  for (let j=0;j<12;j++) {
    for (const r of [radius-.035,radius+.035]) {
      face(arch(j,r,-.04),arch(j+1,r,-.04),arch(j+1,r,.04),arch(j,r,.04),silver);
    }
    for (const d of [-.04,.04]) {
      face(arch(j,radius-.035,d),arch(j+1,radius-.035,d),
        arch(j+1,radius+.035,d),arch(j,radius+.035,d),silver);
    }
  }
  beam(a,b,h+2.33,h+2.33,.027,silver);
  for (const p of [a,b]) beam(centre,p,h+3.12,h+2.33,.018,silver);
  const panel=(i,d) => {
    const t=PI*i/6;
    return point(.82*cos(t),2.562+.205*sin(t),d);
  };
  for (let i=0;i<12;i++) {
    face(panel(i,-.035),panel(i+1,-.035),panel(i+1,.035),panel(i,.035),shade);
    for (const d of [-.035,.035]) {
      const c=point(0,2.562,d);
      face(panel(i,d),panel(i+1,d),c,c,0xcf9f63);
    }
  }
  wall(a,b,h+2.3,h+2.77,.035);
  lettering('스카이웨이',{
    스:[[.6,6,5,.3,9.4,6],[0,9.5,10,9.5]], 카:[[0,1,5,1,5,9],[0,5,5,5],[8,0,8,10],[8,4,10,4]],
    이:[[3,1,5,2,6,5,5,8,3,9,1,8,0,5,1,2,3,1],[9,0,9,10]],
    웨:[[2.3,0,.4,1,.4,3,2.3,4,4.2,3,4.2,1,2.3,0],[0,5.7,5.1,5.7],[2.5,5.7,2.5,10],[4,8,6.7,8],[6.7,0,6.7,10],[10,0,10,10]],
  },(s,t)=>point(s*.02,2.56-t*.018,.04),face,0x413029);

  // The last metre crosses a bank. Let the uphill ends of the short
  // sleepers run into it and stop the downhill edge above the path.
  const threshold=levelAt(path[end]), toe=ground.at(-1)-base;
  const [start,stop]=stations[end];
  face(lift(start,threshold),lift(stop,threshold),lift(stop,toe-.4),lift(start,toe-.4),shade);
  const count=min(4,max(0,ceil((threshold-toe)/.18)-1));
  for (let i=0;i<count;i++) {
    const a=181+i*.44, b=a+.44, y=threshold-(i+1)*(threshold-toe)/(count+1);
    const p=[a,-20.1],q=[b,-20.1],r=[b,-18.3],s=[a,-18.3];
    prism([p,q,r,s],toe-.4,y).walkableRoof=true;
    face(lift(p,y),lift(s,y),lift(r,y),lift(q,y),0x816555);
    face(lift(q,y),lift(r,y),lift(r,toe-.4),lift(q,toe-.4),shade);
    face(lift(p,y),lift(q,y),lift(q,toe-.4),lift(p,toe-.4),shade);
  }
  const result=finish();
  result.axis=[1,0];
  result.mesh.position.set(x,base,z);
  return result;
}
