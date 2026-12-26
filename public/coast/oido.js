// Oido, 37.34563 N 126.68747 E (OSM node 4634064186). Gyeonggi Tourism 0056ad28: 21.389 m,
// observation level 14.4 m. SeaTour Oido 6111: 8.3 m diameter. Other dimensions estimated
// from Siheung's shore and harbour photos (2022, 2023) and the two old building outlines.
// +u faces inland, +v along the seawall towards the pier. The parallel road gives the bearing.
import { shapes } from '../places/shapes.js';

const yaw = -Math.atan2(75.6, 257.8), { sin, cos, PI } = Math, tau = 2 * PI;
const c = cos(yaw), s = sin(yaw), cuts = [-9, -4.8, 4.8, 10, 15, 20, 25];
const shore = (x, z, u, v) => [x + c * u + s * v, z - s * u + c * v];
const rows = (x, z) => cuts.map(v => [-12, -6, 0, 7, 14].map(u => shore(x, z, u, v)));
export function samples({ xz }) { return rows(...xz(37.34563, 126.68747)).flat(); }

export function build({ THREE, x, z, height }) {
  const S = shapes(THREE), solids = [];
  // Reuse the unit block for the fins, railings and window frames.
  const block = new THREE.BoxGeometry(), M = new THREE.Matrix4(), scale = new THREE.Vector3();
  S.box = (u,h,v,w,t,d,k,a=0) => S.geo(block,k,M.makeRotationY(a).scale(scale.set(w,t,d)).setPosition(u,h+t/2,v));
  // 바닷가 난간의 기둥과 팔꿈치만 마개 없는 한 단면을 돌려 쓴다.
  const section = new THREE.CylinderGeometry(1,1,1,4,1,true);
  const p=new THREE.Vector3(), d=new THREE.Vector3(), up=new THREE.Vector3(0,1,0), q=new THREE.Quaternion();
  S.rod=(a,b,r,k)=>{
    d.set(...b).sub(p.set(...a));
    p.addScaledVector(d,.5);
    scale.set(r,d.length(),r);
    S.geo(section,k,M.compose(p,q.setFromUnitVectors(up,d.normalize()),scale));
  };
  // A single flat apron would bury the southern benches on the detailed terrain.
  const survey = rows(x, z).map(row => row.map(p => height(...p)));
  const edge = survey.map(row => Math.max(...row));
  const levels = edge.slice(1).map((h, i) => Math.max(h, edge[i]) + .061);
  const floor = levels[1], y = levels.map(h => h - floor);
  function solid(points, top, bottom, walkableRoof = false) {
    const pts = points.map(p => shore(x, z, ...p)), X = pts.map(p => p[0]), Z = pts.map(p => p[1]);
    solids.push({ pts, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z),
      top: top + floor, bottom: bottom + floor, walkableRoof });
  }
  function rect(a, b, l, r, ...part) { solid([[a,l],[b,l],[b,r],[a,r]], ...part); }
  function frame(a = 0, radius = 0) { S.move(radius * sin(a + yaw), 0, radius * cos(a + yaw), a + yaw); }
  frame();
  apron(S, y, floor, rect, survey[0]);
  seats(S, y[3], solid, rect);
  tower(THREE, S, frame, solid);
  section.dispose();
  block.dispose();
  const mesh = S.mesh(undefined, 'oido');
  mesh.geometry.deleteAttribute('uv');
  mesh.position.set(x, floor, z);
  mesh.castShadow = false;
  return { mesh, solids };
}

// 상판이나 다른 부재에 묻힌 면만 생략한다. 판재의 윗면과 계단 높이는 그대로 둔다.
const bottom=(_y,_z,ny)=>ny<-.99;
const top=(_y,_z,ny)=>ny>.99;
const caps=(_y,_z,ny)=>Math.abs(ny)>.99;
const back=(_y,_z,_ny,nz)=>nz<-.99;

function apron(S, y, floor, rect, north) {
  const steel = 0x48555a, trim = 0x87522d;
  for (let i = 0; i < y.length; i++) {
    const a = cuts[i], b = cuts[i+1], h = y[i], m = (a+b)/2;
    const depth = Math.max(.37, h - Math.min(y[i-1] ?? h, y[i+1] ?? h) + .065);
    S.box(1, h-depth, m, 26, depth-.008, b-a, 0x76513d);
    rect(-12,14,a,b,h,h-depth,true);
    // Narrow parallel wood boards across the span. One face per plank, on top of a dark fascia.
    const n = Math.round((b-a)/.237);
    for (let j = 0; j < n; j++) {
      const p = a + (b-a)*j/n, q = a + (b-a)*(j+1)/n - .008;
      S.quad([-12,h,p],[-12,h,q],[14,h,q],[14,h,p],[0xb58562,0xb4835e,0xa97655,0xb68866,0xb07e5a][j%5]);
    }
    // 판의 높이가 같을 때만 이음부의 수평재를 잇는다. 기둥과 판정은 기존 간격을 쓴다.
    if (i===0 || h!==y[i-1]) {
      let end=i+1;
      while (end<y.length && y[end]===h) end++;
      const length=cuts[end]-a, center=a+length/2;
      for (const u of [-11.87,13.9]) S.box(u,h-.04,center,.18,.051,length,trim);
      for (const level of [.24,.48,.72,.92]) S.box(level>.8 ? -11.73 : -11.81,h+level,center,.023,.024,length,steel);
      S.box(-11.64,h+1.066,center,.148,.095,length,trim);
    }
    S.box(-11.78,h-depth-.15,m,.42,.18,b-a,steel);
    for (let k = 0; k < (b-a > 6 ? 2 : 1); k++) {
      const v = a + (k+.5)*(b-a)/(b-a > 6 ? 2 : 1);
      for (const u of [-11.3,-6]) {
        const foot = Math.min(-floor-.4, h-1);
        S.unseen=caps;
        S.tube(u,foot,v,.31,.31,h-depth-foot,0x988e7e,8);
        S.unseen=top;
        S.box(u,h-depth-.29,v,.95,.3,.88,steel);
        S.unseen=null;
        rect(u-.31,u+.31,v-.31,v+.31,h-depth,foot);
      }
    }
    const nRail = Math.ceil((b-a)/1.95);
    for (let j=0; j<=nRail; j++) {
      const v = a + .04 + (b-a-.08)*j/nRail;
      S.rod([-11.81,h,v],[-11.81,h+.75,v],.048,steel);
      S.rod([-11.81,h+.727,v],[-11.64,h+1.11,v],.048,steel);
    }
    rect(-11.88,-11.59,a,b,h+1.16,h-.09);
  }
  // 성긴 지형에서 북쪽 물가가 낮아지면 끝 난간과 하부 마감판을 연장한다.
  // u=-6에서 한 걸음으로 닿는 지형은 종전 통로를 열고, 큰 단차에도 육지 쪽 12m를 비운다.
  const cliff = floor+y[0]-north[1] > .4;
  const end = cliff ? 2 : -7.5, length = end+11.7, center = (end-11.7)/2;
  const low = cliff ? Math.min(north[0],north[1],north[2])-floor-.05 : y[0];
  if (cliff) S.box(center,low,-8.84,length,y[0]-.32-low,.13,0x76513d);
  S.box(center,y[0]+1.06,-8.84,length,.095,.15,trim);
  for(const t of [.24,.48,.72,.92]) S.box(center,y[0]+t,-8.84,length,.025,.025,steel);
  for(const u of [-7.56,-9.6,-11.65]) S.box(u,y[0],-8.84,.072,1.08,.072,steel);
  if (cliff) {
    S.unseen=caps;
    for(let i=1;i<=5;i++) S.box(-7.56+1.9*i,y[0],-8.84,.072,1.08,.072,steel);
    S.unseen=null;
  }
  rect(-11.7,end,-8.92,-8.76,y[0]+1.16,low);
  // Paired globes and a sail-shaped finial on the seaward lamp post.
  const u=-11.03,v=18.2,h=y[4];
  S.unseen=bottom;
  S.tube(u,h,v,.097,.049,4.67,steel,6);
  S.tube(u,h,v,.147,.139,.65,steel,6);
  S.unseen=null;
  rect(u-.135,u+.135,v-.135,v+.135,h+4.67,h);
  for (const d of [-1,1]) {
    S.bar([u,h+2.95,v],[u,h+3.31,v+d*.42],.034,steel,4);
    S.bar([u,h+3.31,v+d*.42],[u,h+3.04,v+d*.67],.034,steel,4);
    S.ball(u,h+2.85,v+d*.67,.197,0xffdb8b,6);
    const l=d*.31;
    S.quad([u,h+3.52,v-l],[u,h+3.52,v+l],[u+.1,h+3.95,v+l],[u+.1,h+3.95,v-l],0xe3deca);
    S.quad([u+.1,h+3.95,v-l],[u+.1,h+3.95,v+l],[u,h+4.38,v+l],[u,h+4.38,v-l],0xf2eedc);
  }
}

// The stepped belvedere that replaced the low annex in 2023. Wide sunset seats flank
// a central flight, with a level break between the lower and upper groups.
function seats(S, ground, solid, rect) {
  const mid = 13.84, white = 0xe0e2da, shadow = 0x6f442b, nose = 0xc28550;
  const ends = [-4.65,-3.56,-2.47,-1.38,-.29,1.34,2.43,3.52,4.61,5.7,6.79];
  const widths = [3.75,4.95,5.68,6.13,6.52,6.86,6.93,6.88,6.63,6.21,5.53];
  const step = .153, base = ground-.84;
  function shelf(a,b,l,r,t,u,h,dark) {
    const A=[a,h,l],B=[a,h,r],C=[b,h,u],D=[b,h,t];
    const al=[a,base,l],ar=[a,base,r],bl=[b,base,t],br=[b,base,u];
    S.quad(A,B,C,D,dark ? 0x985c37 : 0xb77b4b);
    S.quad(al,ar,B,A,0x92542e);
    S.quad(bl,al,A,D,0x814c2f);
    S.quad(ar,br,C,B,0x845234);
    S.box(a-.004,h-.055,(l+r)/2,.032,.057,r-l,nose);
    S.quad([a-.005,h-.14,l],[a-.005,h-.14,r],[a-.005,h-.098,r],[a-.005,h-.098,l],shadow);
    solid([[a,l],[b,t],[b,u],[a,r]],h,base,true);
  }
  let h = ground;
  for (let i=0; i+1<ends.length; i++) {
    const a=ends[i], b=ends[i+1], w=widths[i], q=widths[i+1];
    if (i === 4) {
      shelf(a,b,mid-w,mid+w,mid-q,mid+q,h,true);
      continue;
    }
    for (let j=0;j<3;j++) {
      const u=a+(b-a)*j/3, v=a+(b-a)*(j+1)/3;
      h+=step;
      // 계단의 양 끝은 긴 벤치와 맞닿고 다음 단이 등판을 가린다.
      const tint=j%2 ? 0x985d3b : 0xa06845;
      S.quad([u,h,mid-.95],[u,h,mid+.95],[v,h,mid+.95],[v,h,mid-.95],tint);
      S.quad([u,base,mid-.95],[u,base,mid+.95],[u,h,mid+.95],[u,h,mid-.95],tint);
      S.box(u-.003,h-.035,mid,.032,.037,1.9,nose);
      rect(u,v,mid-.95,mid+.95,h,base,true);
    }
    shelf(a,b,mid-w,mid-.95,mid-q,mid-.95,h,i%2);
    shelf(a,b,mid+.95,mid+w,mid+.95,mid+q,h,i%2);
  }
  // Rounded top terrace and its closely spaced white fins.
  const lip=ends.at(-1), span=widths.at(-1), rim=[], lower = h-.65;
  for(let j=0;j<=20;j++) {
    const a=(j/20-.5)*PI;
    rim.push([lip+4.12*cos(a),mid+span*sin(a)]);
  }
  solid(rim,h,base,true);
  for(let j=0;j<20;j++){
    const [u,v]=rim[j],[U,V]=rim[j+1];
    if (!(j%2)) S.quad([lip,h,mid],[rim[j+2][0],h,rim[j+2][1]],[U,h,V],[u,h,v],0x97613e);
    S.quad([U,base,V],[u,base,v],[u,h+1.05,v],[U,h+1.05,V],0x9ca4a1);
    S.quad([u,h,v],[U,h,V],[U,h+1.05,V],[u,h+1.05,v],white);
    S.unseen=bottom;
    for(const d of [0,.333,.667]) {
      const X=u+(U-u)*d,Z=v+(V-v)*d;
      S.box(X,base,Z,.105,h+1.23-base,.106,white,-(j-9.5)*PI/20);
    }
    S.unseen=null;
    if (!(j%2)) {
      const [x,z]=rim[j+2], A=[u,v], B=[x,z];
      solid([A,B,...[B,A].map(([x,z])=>[lip+(x-lip)*.955,mid+(z-mid)*.955])],h+1.18,lower);
    }
  }
  for (const sign of [-1,1]) {
    for (let i=3;i<10;i++) {
      const a=ends[i],b=ends[i+1],l=mid+sign*widths[i],r=mid+sign*widths[i+1];
      const top=ground+Math.max(4,i)*step*3+1;
      if(i===4) {
        const edge=mid+sign*5.75;
        S.box(a-.015,top-1.56,edge,.06,.56,1.61,white);
        S.bar([a,top,l],[a,top,edge-sign*.8],.041,0x909d9f,4);
        S.box(a,top-1,edge-sign*.8,.048,1,.048,0x909d9f);
        rect(a-.041,a+.041,Math.min(l,edge-sign*.8),Math.max(l,edge-sign*.8),top,top-1.05);
      }
      S.bar([a,top,l],[b,top,r],.047,white,4);
      S.unseen=bottom;
      for(let j=0;j<4;j++) S.box(a+(b-a)*j/4,base,l+(r-l)*j/4,.066,top-base,.066,white);
      S.unseen=null;
      const pts=[[a,l],[b,r],[b,r-.115*sign],[a,l-.115*sign]];
      solid(sign>0 ? pts.reverse() : pts,top,base);
    }
  }
}

function tower(THREE, S, frame, solid) {
  const red = 0xdc1830, dark = 0x911526, trim = 0xaf172b, ice = 0xe6e8dc, iron = 0x45525b;
  const n = 32;
  function band(profile, color, count = n) {
    const g = new THREE.BufferGeometry(), P = [], I = [];
    for (const [r,h] of profile) {
      const first = P.length/3;
      for (let j=0;j<count;j++) {
        const a=tau*j/count, i=first+j, next=first+(j+1)%count;
        P.push(r*sin(a),h,r*cos(a));
        if (first) I.push(i-count,next-count,i, i,next-count,next);
      }
    }
    g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
    g.setIndex(I);
    g.computeVertexNormals();
    S.geo(g,color);
    g.dispose();
  }
  // 장식 띠의 단면 중 몸체에 들어간 부분만 덜어 낸다. 전망대 난간은 폐곡선을 유지한다.
  function ring(r,h,t,color,lower=true,upper=true) {
    const points=[[r,h-t],[r+t,h],[r,h+t]];
    if (lower) points.unshift([r-t,h]);
    if (upper) points.push([r-t,h]);
    band(points,color,r<2 ? 16 : 24);
  }
  const disc = (h,r,k,N=n) => S.tube(0,h,0,r,r,.03,k,N);
  function hull(r,top,low,walk) {
    solid(Array.from({length:n}, (_,j) => [r*cos(j*tau/n),r*sin(j*tau/n)]),top,low,walk);
  }
  // A slight taper, red reveals in the shade of each gallery, and a short lantern above the second.
  band([[4.15,-.035],[4.15,.16],[4.05,.2],[4.05,3.57],[4.12,3.61],[4.12,3.72],[3.02,3.72]],red);
  ring(4.135,.13,.066,dark);
  ring(4.11,3.68,.045,ice);
  band([[3.04,3.7],[2.63,13.1]],red);
  // 12.93m 높이의 탑신 반경 2.6374m 안쪽에서 처마 받침을 시작해 밑에서 보이는 틈을 닫는다.
  band([[2.637,12.93],[2.64,13.2],[2.8,13.38],[4.05,13.38]],trim);
  hull(4.1,3.72,-.1,true);
  hull(3,13.36,3.65);
  function gallery(y,r,inner,thickness,count) {
    const h = y-thickness;
    band([[r-.16,h-.045],[r,h],[r,y-.06],[r-.05,y],[inner,y]],red);
    ring(r-.03,h,.035,dark,true,false);
    for (const f of (count===20 ? [.35,.67,1.01] : [.68])) ring(r-.08,y+f,.038,iron);
    for (let j=0;j<count;j++) {
      const a=tau*j/count;
      frame(a,r-.08);
      S.unseen=bottom;
      S.box(0,y,0,.06,count===20 ? 1.04 : .71,.061,0x999c98);
      S.unseen=back;
      S.box(0,h+thickness*.48,.104,.119,.121,.11,0xd7ab63);
    }
    S.unseen=null;
    frame();
    hull(r,y,h,true);
  }
  gallery(14.4,4.05,2.34,1,20);
  band([[2.38,14.39],[2.38,16.79],[2.48,16.95],[2.87,16.99]],red);
  hull(2.38,17.15,14.4);
  for(let i=0;i<12;i++){
    if(i%6===0 || i%6===5) continue;
    frame((i+.5)*tau/12,2.34);
    S.unseen=back;
    S.box(0,14.43,0,1,1.41,.15,dark);
    S.unseen=null;
    S.face(0,14.54,.081,.88,1.21,0,null,i%2 ? 0x3e5361 : 0x263e51);
    S.unseen=back;
    S.box(0,15.24,.09,.93,.046,.025,iron);
    S.box(0,14.53,.09,.04,1.24,.027,iron);
    S.unseen=null;
  }
  frame();
  gallery(17.48,2.83,1.73,.51,12);
  band([[1.79,17.48],[1.79,18.56]],0x26394b,16);
  for(let j=0;j<16;j++) {
    frame(j*tau/16,1.79);
    S.unseen=bottom;
    S.box(0,17.47,0,.052,1.13,.045,trim);
    S.unseen=null;
    frame((j+.5)*tau/16,1.758);
    S.face(0,17.62,.004,.56,.71,0,null,[0x465667,0x7794a4,0x465665,0x2c3844][j%4]);
  }
  frame();
  ring(1.79,18.53,.048,dark,false,false);
  band([[1.81,18.54],[1.63,19.33],[1.47,19.58],[.7,20.08],[.36,20.08],[.36,20.55],[.24,20.68]],red,16);
  for(const [r,h] of [[1.61,19.4],[1.3,19.7],[.89,19.98]]) ring(r,h,.048,trim,false);
  disc(20.66,.245,trim,12);
  S.unseen=bottom;
  S.tube(0,20.68,0,.044,.021,.709,iron,6);
  S.unseen=null;
  hull(1.79,20.7,17.48);

  // Entrance facing the water and the curved strip of glazing towards the road.
  frame(-PI/2,4.015);
  S.box(0,.14,-.12,2.66,2.45,.375,dark);
  for(const i of [-1,1]) {
    S.box(.612*i,.09,.071,1.21,2.32,.048,iron);
    S.face(.612*i,.24,.099,1.087,1.99,0,null,0x557784);
    S.box(.612*i,1.55,.106,1.14,.095,.026,ice);
    S.box(.157*i,.83,.132,.048,.62,.069,ice);
    S.box(1.275*i,.12,.072,.071,2.33,.086,0x98979a);
  }
  S.box(0,.012,.17,2.75,.153,.47,0x989489);
  S.box(0,2.74,.19,3.34,.15,1.24,trim);
  S.box(0,2.8,.78,3.39,.095,.09,red);
  for(let j=-2;j<=2;j++) {
    frame(PI/2+j*.195,4.028);
    S.unseen=back;
    S.box(0,2.51,-.023,.79,.93,.105,trim);
    S.unseen=null;
    S.face(0,2.57,.035,.692,.8,0,null,j%2 ? 0x304657 : 0x496573);
  }
  function port(a,r,h,w,mullion) {
    frame(a,r);
    const g=new THREE.CircleGeometry(w,16);
    S.geo(g,trim,new THREE.Matrix4().makeTranslation(0,h,0));
    S.geo(g,0x223543,new THREE.Matrix4().makeScale(.84,.84,1).setPosition(0,h,.012));
    g.dispose();
    if (mullion) {
      S.unseen=back;
      S.box(0,h-.025,.03,w*1.77,.064,.064,iron);
      S.box(0,h-w*.88,.03,.064,w*1.76,.064,iron);
      S.unseen=null;
    }
  }
  for(const i of [-1,1]) port(-PI/2+.74*i,4.06,1.49,.61,true);
  for(const i of [-1,1]) for(const h of [6.59,10.86]) port(PI/2+.406*i,3.04-(h-3.7)*.0436+.02,h,.285,false);
  frame();
  paint(S);
}

// Narrow ribbons follow the taper. Original geometric lettering, no image or font.
function paint(S) {
  const white = 0xffedd3;
  function stroke(a,path,width,tint=white,tilt=0) {
    const xyz=([x,h])=>{
      h += tilt*x;
      const r=3.057-(h-3.7)*.0436, t=a+x/r;
      return [r*sin(t),h,r*cos(t)];
    };
    // Join the sides at bends. Short chords keep paint outside the curved shaft.
    const line=[path[0]];
    for(let i=1;i<path.length;i++) {
      const [x,h]=path[i-1],[u,v]=path[i],n=Math.max(1,Math.ceil(Math.abs(u-x)/.33));
      for(let k=1;k<=n;k++) line.push([x+(u-x)*k/n,h+(v-h)*k/n]);
    }
    const closed=Math.hypot(...line[0].map((v,i)=>line.at(-1)[i]-v))<.001;
    let prev;
    for(let j=0;j<line.length;j++) {
      const [x,h]=line[j];
      const [a,b]=line[j-1] || line[closed ? line.length-2 : 0];
      const [u,v]=line[j+1] || line[closed ? 1 : j];
      const k=width/2/Math.hypot(v-b,u-a), X=(v-b)*k, Y=(a-u)*k;
      const next=[xyz([x+X,h+Y]),xyz([x-X,h-Y])];
      if(prev) S.quad(prev[0],next[0],next[1],prev[1],tint);
      prev=next;
    }
  }
  function arc(x,y,r) {
    return Array.from({length:13},(_,j)=>[x+r*cos(j*PI/6),y+r*sin(j*PI/6)]);
  }
  for(const a of [-PI/2,PI/2]) {
    for(const path of [
      arc(-1.1,8.64,.265),[[-1.1,8.27],[-1.1,7.96]],[[-1.56,7.96],[-.64,7.96]],
      arc(-.2,8.45,.281),[[.264,9.03],[.264,7.9]],
      [[1.42,8.96],[.74,8.96],[.74,8.43],[1.42,8.43]],[[1.08,8.44],[1.08,7.99]],[[.63,7.96],[1.53,7.96]]
    ]) stroke(a,path,.113,white,.13);
    stroke(a,[[.5,9.91],[.74,9.94],[.98,9.88],[1.21,10],[1.44,9.99]],.091,0xffdf8b);
  }
  for(let j=0;j<8;j++) {
    const a=j*tau/8;
    const wave=Array.from({length:15},(_,k)=>{
      const t=k/14*PI*1.65,r=.64-k*.035;
      return [r*sin(t),4.48-r*cos(t)];
    });
    stroke(a,[[-1.44,4.23],[-.85,4.05],[-.4,3.87],...wave],.219);
    stroke(a,[[.68,4.61],[.88,4.86]],.116);
  }
}
