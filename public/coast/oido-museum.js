// Siheung Oido Museum. The address point (national museums dataset, 37.33518527,126.6912532)
// is in the parking approach. Estimated roof centre and dimensions from the coast, Haenglim's
// exterior photos and the service road. +u follows the drive, +v faces the parking entrance.
import { shapes } from '../places/shapes.js';
import { lettering as hangul } from './steel.js';

const yaw = Math.atan2(13.3,45.4), bend = Math.atan2(19.8,69);
const { sin,cos,max,min,PI } = Math;
const xy = (x,z,u,v,a=yaw) => [x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)];
const pier = (u,v) => xy(19.8,5.1,u,v,bend);
const apronCorner = [-16.35,13.52], coastMid = [-22.82,-2.2];
const points = (x,z) => [[-9,11],[-1,11],[-8,8],[-2,8],[-24,-13],[-16,7],[13,-13],[25,5],
  ...[6,31,43,53,59,66,73].flatMap(u => [-3,3].map(v => pier(u,v))),apronCorner,coastMid].map(p => xy(x,z,...p));
export function samples({xz}) { return points(...xz(37.33553,126.69096)); }

export function build({THREE,x,z,height}) {
  const S=shapes(THREE), solids=[];
  const elevations=points(x,z).map(p=>height(...p)), floor=max(...elevations.slice(0,4))+.055;
  // 마지막 두 보도 표본은 본관 기단이나 육교 반대편의 표고에 섞지 않는다.
  const foot=min(...elevations.slice(0,22))-floor-.2;
  function prism(poly, bottom, top, walkableRoof=false) {
    const pts=poly.map(p=>xy(x,z,...p)), X=pts.map(p=>p[0]), Z=pts.map(p=>p[1]);
    const body={pts,x0:min(...X),x1:max(...X),z0:min(...Z),z1:max(...Z),bottom:floor+bottom,top:floor+top,walkableRoof};
    solids.push(body);
    return body;
  }
  S.move(0,0,0,yaw);
  museum(S,prism,foot,elevations.slice(4,8).map(y=>y-floor));
  approach(S,prism,floor,foot,[elevations[4],elevations[5],elevations[22],elevations[23]].map(y=>y-floor));
  S.move(...to3(xy(0,0,19.8,5.1),0),yaw+bend);
  const clearance=max(...elevations.slice(10,18))-floor;
  bridge(THREE,S,prism,max(11.65,clearance+8.26),elevations.slice(18,22).map(v=>v-floor));
  const mesh=S.mesh(undefined,'oido-museum');
  mesh.position.set(x,floor,z);
  mesh.geometry.deleteAttribute('uv');
  mesh.castShadow=false;
  return {mesh,solids};
}

const to3 = ([u,v],h) => [u,h,v];
const rect = (l,r,a,b) => [[l,a],[r,a],[r,b],[l,b]];
const shell=0xe9e2d7, edge=0xf6eee4, shade=0xbaad98, metal=0xacb6b8, glass=0x254258;
// 계단실의 낮은 금속 글자와 반대편 상단 글자. 각 면에서 왼쪽부터 읽는 획의 중심선이다.
function lettering(S) {
  const letters={
    S:[[[7,8],[5,9],[2,9],[0,7],[1,5],[6,4],[7,2],[5,0],[2,0],[0,1]]],
    I:[[[3.5,9],[3.5,0]]],
    H:[[[0,9],[0,0]],[[7,9],[7,0]],[[0,4.5],[7,4.5]]],
    E:[[[7,9],[0,9],[0,0],[7,0]],[[0,4.5],[6,4.5]]],
    U:[[[0,9],[0,2],[2,0],[5,0],[7,2],[7,9]]],
    N:[[[0,0],[0,9]],[[0,8.6],[7,.4]],[[7,0],[7,9]]],
    G:[[[7,7],[5,9],[2,9],[0,7],[0,2],[2,0],[5,0],[7,2],[7,4],[4,4]]],
    O:[[[2,9],[0,7],[0,2],[2,0],[5,0],[7,2],[7,7],[5,9],[2,9]]],
    D:[[[0,9],[0,0],[4,0],[7,3],[7,6],[4,9],[0,9]]],
    M:[[[0,0],[0,9]],[[0,8.6],[3.5,4],[7,8.6]],[[7,0],[7,9]]],
  };
  const words=['SIHEUNG','OIDO','MUSEUM'];
  for (let i=0;i<words.length;i++) {
    // 원통의 20각형 중 연속한 세 면에 단어를 하나씩 붙인다.
    const a=(i-2.5)*PI/10, word=words[i], narrow=word.indexOf('I');
    function write(step,point,color) {
      for (let j=0;j<word.length;j++) for (const path of letters[word[j]]) {
        const origin=(j-(word.length-1)/2)*11-3.5+(narrow<0?0:3*Math.sign(narrow-j));
        const last=path.length-1, closed=path[0][0]===path[last][0] && path[0][1]===path[last][1];
        let prev;
        for (let k=0;k<path.length;k++) {
          const [x,y]=path[k];
          const [l,b]=path[k-1] ?? path[closed?last-1:0];
          const [r,t]=path[k+1] ?? path[closed?1:last];
          const len=Math.hypot(x-l,y-b)||1, next=Math.hypot(r-x,t-y)||1;
          const dx=(x-l)/len,dy=(y-b)/len,nx=(r-x)/next,ny=(t-y)/next;
          // 꺾인 획은 한 이음선을 공유해 모서리에 빈틈을 남기지 않는다.
          const f=.82/max(.42,1+dx*nx+dy*ny);
          const p=d=>point((origin+x+d*(dy+ny))*step,(y-d*(dx+nx))*step);
          const pair=[p(f),p(-f)];
          if (prev) S.quad(prev[0],pair[0],pair[1],prev[1],color);
          prev=pair;
        }
      }
    }
    write(.0112,(u,v)=>{
      const y=1.58+v,r=(2.41+.75*y/8.7)*cos(PI/20)+.018;
      return [1.96+r*sin(a)+u*cos(a),y,10.03+r*cos(a)-u*sin(a)];
    },0x4c3931);
    write(.053,(u,v)=>[-4.7-i*3.29-u,14.45+v,-17.546],0x3c3938);
  }
}

// 현관 유리문 위에 붙인 작은 금속 글자. 현관이 기울어지는 만큼 획도 앞으로 내민다.
function entranceName(S,center,door,base,front) {
  const oval=(u,v,w,h,n=8)=>Array.from({length:n+1},(_,i)=>{
    const a=(i+(n===8 ? .5 : 0))*2*PI/n;
    return [u+w*cos(a),v+h*sin(a)];
  }).flat();
  hangul('시흥오이도박물관',{
    시:[[3.25,.74,2.88,4.08,.02,7.96],[2.88,4.08,6.19,7.85],[9.1,0,9.1,10]],
    흥:[[3.1,0,6.9,0],[.95,1.5,9.05,1.5],oval(5,3.05,3.47,1.21),[0,5.72,10,5.72],oval(5,8.54,3.62,1.44)],
    오:[oval(5,3.01,3.55,2.94,10),[5,5.77,5,9.4],[0,9.4,10,9.4]],
    이:[oval(2.88,4.76,2.88,3.88,10),[9.05,.06,9.05,9.96]],
    도:[[8.99,.54,1,.54,1,5.72,9.08,5.72],[5,5.72,5,9.4],[0,9.4,10,9.4]],
    박:[[0,.2,0,5.3,4.72,5.3,4.72,.2],[0,2.69,4.72,2.69],[7.8,0,7.8,5.7],[7.8,2.65,10,2.65],[.92,7.2,7.8,7.2,7.8,10]],
    물:[[1,0,9,0,9,2.8,1,2.8,1,0],[0,4.4,10,4.4],[5,4.4,5,6.44],[1,6.45,8.7,6.45,8.7,8.15,1,8.15,1,9.9,8.9,9.9]],
    관:[[0,.4,5.3,.4,5.3,4.32],[2.32,2.88,2.32,5.74],[0,5.74,5.89,5.74],[7.95,0,7.95,7.54],[7.95,3.22,10,3.22],[1.4,7.25,1.4,9.8,8.4,9.8]]
  },(x,y)=>{
    const h=base+.34-.022*y;
    return [center+.0192*x,h,door+(front-door)*(h-base)/(8.7-base)+.025];
  },S.quad,0x49352e);
}

function museum(S,prism,foot,[NW,SW,NE,SE]) {
  // Rounded shell, inclined glazing and a continuous inset across the seaward face.
  const P=[[-13,11.1],[-15.5,10.7],[-17.8,9.48],[-19.3,7.4],[-26.1,-11.7],[-26.3,-13.75],
    [-25.7,-15.5],[-24.25,-16.85],[-22,-17.5],[6,-17.5],[8.8,-17.15],[11.3,-16.1],
    [19.2,-11.05],[20.9,-9.55],[22.1,-7.5],[26,3.25],[26.28,5.7],[25.65,7.96],
    [24.18,9.71],[22,10.78],[20.95,11.01],[19.8,11.1]];
  const low=P.map(([x,z])=>[.89*x,.88*z]);
  const cut=P.map(([x,z],i)=> i>0 && i<8 ? [.93*x,.94*z] : [x,z]);
  function walls(a,h,b,k,color,start=0,end=a.length-1) {
    for(let i=start;i<end;i++) S.quad(to3(a[i+1],h),to3(a[i],h),to3(b[i],k),to3(b[i+1],k),color);
  }
  walls(low,foot,low,0,shade);
  walls(low,0,P,8.7,shell);
  // 바다 쪽 긴 창이 끝난 뒤에는 같은 색의 수직 벽 한 장이 이어진다.
  walls(P,8.7,P,16.5,shell,8);
  walls(P,8.7,P,9.99,shell,0,8);
  walls(P,9.99,cut,10.035,shade,0,8);
  walls(cut,10.035,cut,12.52,shade,0,8);
  walls(cut,12.52,P,12.56,0x786754,0,8);
  walls(P,12.56,P,16.5,shell,0,8);
  // The front is split around the tall, recessed doorway.
  const front=11.1, f=.88*front, L=-9.55, R=-1.22, door=7.48;
  for(const [a,b,A,B] of [[low[0][0],L,P[0][0],L],[R,low.at(-1)[0],R,P.at(-1)[0]]]){
    S.quad([a,foot,f],[b,foot,f],[b,0,f],[a,0,f],shade);
    S.quad([a,0,f],[b,0,f],[B,8.7,front],[A,8.7,front],shell);
  }
  S.quad([P[0][0],8.7,front],[P.at(-1)[0],8.7,front],[P.at(-1)[0],16.5,front],[P[0][0],16.5,front],shell);
  S.quad([L,foot,f],[L,foot,door],[L,8.7,door],[L,8.7,front],shade);
  S.quad([R,foot,door],[R,foot,f],[R,8.7,front],[R,8.7,door],shade);
  S.quad([L,8.7,front],[L,2.91,door],[R,2.91,door],[R,8.7,front],0xcac0af);
  entranceName(S,(L+R)/2,door,2.91,front);
  S.face((L+R)/2,0,door,R-L,3.01,0,null,shade);
  S.unseen=(_y,_z,ny,nz)=>ny<-.99 || nz<-.99;
  S.box((L+R)/2,.03,door+.04,6,2.65,.16,0x465357);
  S.unseen=null;
  // 짙은 유리 양개문과 금속 하부 프레임, 긴 손잡이, 오른쪽의 단말기.
  for(let j=0;j<4;j++) S.face(L+1.97+j*1.46,.13,door+.135,1.36,2.44,0,null,j%2?0x273c41:0x364e56);
  for (const side of [-1,1]) {
    const p=(x,y)=>[-5.385+side*x,y,door+.11];
    const panel=(a,b,c,d,tint)=>side>0?S.quad(a,b,c,d,tint):S.quad(b,a,d,c,tint);
    panel(p(3,.04),p(4,.04),p(3.15,2.67),p(3,2.67),0x26383e);
    panel(p(4,.04),p(4.06,.04),p(3.21,2.67),p(3.15,2.67),metal);
  }
  S.face(-5.385,.03,door+.15,5.92,.12,0,null,metal);
  for (const u of [-5.54,-5.23]) {
    S.unseen=(_y,_z,_ny,nz)=>nz<-.99;
    S.box(u,.24,door+.17,.047,2.02,.08,0x868e90);
    S.unseen=null;
    S.face(u-.01,.24,door+.217,.018,2.02,0,null,edge);
  }
  S.face(-3.86,1.13,door+.16,.19,.19,0,null,metal);
  S.face(-3.86,1.15,door+.17,.16,.15,0,null,0x1b2328);
  S.face(-5.385,2.35,door+.15,5.92,.1,0,null,metal);
  S.face(-5.385,2.45,door+.15,5.92,.24,0,null,0x192831);
  for(const u of [-6.86,-5.385,-3.91]) S.face(u,.15,door+.15,.053,2.2,0,null,metal);
  // 현관 옆의 작은 창은 앞으로 기울어진 하부 외벽면과 평행하다.
  const jamb=(u,h)=>[u,h,f+(front-f)*h/8.7+.05];
  S.quad(jamb(-11.08,.86),jamb(-10.3,.86),jamb(-10.3,2.36),jamb(-11.08,2.36),glass);
  S.face(-10.69,1.28,f+(front-f)*1.28/8.7+.066,.78,.042,0,null,metal);
  prism(rect(L,R,door,8.87),2.91,8.7);
  prism(rect(L,R,8.87,front),5.13,8.7);
  // Clip the closed body to the back of the doorway, then add both projecting jambs.
  // A walker's face would cross the flared shell if stopped at its foot. Fit the
  // contact outline to head height on each side of the sloping terrain.
  const level = y => min(1,max(0,(y+1.83)/8.7));
  const onFoot=P.map(([u,v])=>[
    u*(.89+.11*level(u<0?max(NW,SW):max(NE,SE))),
    v*(.88+.12*level(v<0?max(NW,NE):max(0,SE))),
  ]);
  const edgeZ=onFoot[0][1];
  function across([x,v],[u,w]) { return [x+(u-x)*(door-v)/(w-v),door]; }
  // On a steep hillside the eastern corner can cross the door plane.
  // Split the edge it actually meets and include a corner on the cut only once.
  const left=across(onFoot[2],onFoot[3]), dz=onFoot[17][1]-door;
  const end=dz<-.00001?18:17, start=dz>.00001?17:18;
  const right=start===end ? across(onFoot[end-1],onFoot[end]) : [onFoot[17][0],door];
  prism([...onFoot.slice(0,3),left,[L,door],[L,edgeZ]],foot,8.7);
  prism([[R,door],right,...onFoot.slice(start),[R,edgeZ]],foot,8.7);
  prism([left,...onFoot.slice(3,end),right],foot,8.7);
  prism(P,8.7,16.5,true);
  // Two adjacent roof triangles per quad, reversing the footprint winding to face up.
  for(let j=1;j<P.length-2;j+=2) S.quad(to3(P[0],16.5),to3(P[j+2],16.5),to3(P[j+1],16.5),to3(P[j],16.5),0xc7bda9);

  function windowStrip(A,B,h,C,D,k,count) {
    // 유리 사이로 같은 금속 바탕이 보인다. 창틀은 층마다 한 장으로 잇는다.
    function panel(a,b,d,color) {
      const point=([x,z],[u,v],q,y)=>[x+(u-x)*q-d,y,z+(v-z)*q+.02];
      S.quad(point(A,B,b,h),point(A,B,a,h),point(C,D,a,k),point(C,D,b,k),color);
    }
    for(let i=0;i<count;i++) panel(i/count,(i+.94)/count,.055,i%3 ? glass : 0x34546d);
    panel(0,1,.037,metal);
  }
  const mix=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);
  windowStrip(mix(low[3],low[4],.31),low[4],.13,
    mix(mix(low[3],low[4],.31),mix(P[3],P[4],.31),.79),mix(low[4],P[4],.79),6.88,12);
  windowStrip(cut[3],cut[4],10.085,cut[3],cut[4],12.44,19);
  // Small projecting frames punctuate both the curved corner and the inclined wall.
  function aperture(x,y,z,w,a=0) {
    // 돌출창 뒤쪽은 본관 벽 안에 묻힌다.
    const inner=-cos(a);
    S.unseen=(_y,_z,ny,nz)=>ny===0 && Math.abs(nz-inner)<1e-6;
    S.box(x,y,z,w+.26,w+.26,.55,edge,a);
    S.unseen=null;
    S.face(x+.289*sin(a),y+.065,z+.289*cos(a),w+.13,w+.13,a,null,0x9e9383);
    S.face(x+.304*sin(a),y+.13,z+.304*cos(a),w,w,a,null,glass);
  }
  for(const [i,t,y,w] of [[3,.09,1.14,.52],[3,.15,4.17,.92],[3,.25,5.56,.53],
    [3,.36,8.61,.34],[2,.48,7.86,.44],[2,.11,1.28,.45]]){
    const p=mix(low[i],P[i],y/8.7),q=mix(low[i+1],P[i+1],y/8.7);
    const [x,z]=mix(p,q,t), a=Math.atan2(q[1]-p[1],p[0]-q[0]);
    aperture(x+.12*sin(a),y,z+.12*cos(a),w,a);
  }
  for(const [x,y,z,w] of [[-12.2,4.65,10.55,.82],[-11.15,11.85,11.1,.95],[-5.3,11.85,11.1,.95],
    [-7.42,14.3,11.1,.47],[6.6,11.85,11.1,.76],[14.9,11.85,11.1,.76],[17.4,5.2,10.62,.63]]){
    aperture(x,y,z,w);
  }
  for (const [x,y] of [[-18,10],[-15,8.5],[-11,5.9],[-8,5.5],[-4,6.3],[1,6.55],[3.2,6.55]])
    aperture(x,y,-15.56-2.1*min(1,y/8.7),.67,PI);
  // 수평 줄눈은 돌출창 뒤와 꺾인 서쪽 모서리를 따라간다.
  const joint=0xd4cabe;
  const lower=[1.04,2.2,3.36,4.52,5.68,6.84,8], upper=[9.47,10.63,11.79,12.95,14.11,15.27,16.34];
  const top=[17.5,18.66,19.82,20.98];
  const line=P.slice(0,9).map(([u,v])=>[u*1.0015,v*1.0019]);
  for (const h of upper) {
    S.face(3.4,h,front+.02,32.8,.046,0,null,joint);
    S.face(-8,h,-17.52,28,.046,PI,null,joint);
    if (h>12.56 || h<9.99) {
      walls(line,h,line,h+.046,joint);
    }
  }
  for (const h of lower) {
    const z=f+(front-f)*h/8.7+.019;
    const width=.89+.11*h/8.7;
    const l=P[0][0]*width, r=P.at(-1)[0]*width;
    S.face((l+L)/2,h,z,L-l,.042,0,null,joint);
    S.face((R+r)/2,h,z,r-R,.042,0,null,joint);
    S.face(-8*width,h,-17.5*(.88+.12*h/8.7)-.025,28*width,.042,PI,null,joint);
  }
  lettering(S);
  // The rounded stair tower projects above the parapet at the right jamb.
  // 겹치는 원통 내부 마개와 벽 뒤에 숨는 하부 반원은 생략한다.
  S.unseen=(_,z,ny)=>Math.abs(ny)>.99 || z<f;
  S.tube(1.96,foot,10.03,2.41,2.41,-foot,shell,20);
  S.tube(1.96,0,10.03,2.41,3.16,8.7,shell,20);
  S.unseen=(_,z,ny)=>ny<-.99 || z<10.031;
  S.tube(1.96,8.7,10.03,3.16,3.16,13.1,shell,20);
  S.unseen=null;
  const joints=[...lower,...upper,...top];
  for (let i=-5;i<5;i++) {
    const a=i*PI/10,b=a+PI/10;
    const p=(t,h)=>{
      const r=2.428+.75*min(1,h/8.7);
      return [1.96+r*sin(t),h,10.03+r*cos(t)];
    };
    for (const h of joints) {
      if ((i===-5 || i===4) && h>8.7 && h<16.5) continue;
      S.quad(p(a,h),p(b,h),p(b,h+.041),p(a,h+.041),joint);
    }
  }
  S.unseen=(_y,_z,ny,nz)=>ny<-.99 || nz>.99;
  S.box(1.96,16.49,4.7,6.32,5.31,10.68,shell);
  S.unseen=null;
  for (const h of top) {
    S.face(1.96,h,-.66,6.32,.041,PI,null,joint);
    for (const k of [-1,1]) S.face(1.96+k*3.178,h,4.7,10.68,.041,k*PI/2,null,joint);
  }
  const round=r=>Array.from({length:20},(_,j)=>[1.96+r*cos(j*PI/10),10.03+r*sin(j*PI/10)]);
  prism(round(2.55),foot,5);
  prism(round(3.16),5,21.8,true);
  prism(rect(-1.2,5.12,-.64,10.04),16.5,21.8,true);
}

// 주차장 쪽 유리문과 바닷가 보도. 서비스 도로의 가까운 가장자리는 v=13.92다.
// 포장 경사는 판정기가 읽는 월드 z 방향으로 구워 문 앞 수평면에 잇는다.
function approach(S,prism,floor,foot,[north,south,west,mid]) {
  const c=cos(yaw), s=sin(yaw), z=([u,v])=>c*v-s*u;
  const [cornerU,road]=apronCorner;
  const start=7.55, turn=10.35, left=-9.93, right=-.83;
  const ground=.02, cut=z([-5.38,12.08]), h0=min(foot,west-.3,mid-.3);
  const drop=max(0,-west-.085), bank=min(.2,max(0,west-south));
  // 주차장 서쪽이 낮을 때만 바깥쪽을 낮춘다. 오르막 차도와 닿는 오른쪽 끝을 잘라 둔다.
  const grade=min(.068-.12*bank,drop/4.5);
  const taper=right-min(3.33,drop*7);
  const front=q=>ground-grade*max(0,z(q)-cut);
  const seam=u=>(cut+s*u)/c;
  // 사선으로 깎은 오른쪽 가장자리와 수평면이 끝나는 선의 교점.
  const t=(cut-z([right,turn]))/(z([taper,road])-z([right,turn]));
  const end=right+(taper-right)*t;
  const top=(q,y,tint,h=0)=>{
    const [a,b,c,d]=q.map(p=>to3(p,y(p)+h));
    S.quad(a,d,c,b,tint);
  };
  function sides(q,y,tint) {
    for(let i=1;i<q.length;i++) {
      const a=q[i-1],b=q[i];
      S.quad(to3(b,h0),to3(a,h0),to3(a,y(a)),to3(b,y(b)),tint);
    }
  }
  const A=[left,start],B=[right,start],C=[right,turn],D=[taper,road],E=[left,road];
  const F=[left,seam(left)],H=[end,seam(end)];
  top([A,B,C,[left,turn]],front,0x706d68);
  top([[left,turn],C,H,F],front,0xbabbb9);
  top([F,H,D,E],front,0xb4b6b5);
  sides([B,C,H,D,E,F,A],front,0x918f88);
  prism(taper===right?[A,B,D,E]:[A,B,C,D,E],h0,ground,true).rise=[cut,floor+ground,z(E),floor+front(E)];

  // 현관 매트, 유리문 앞 경고 블록과 선형 유도 블록.
  const stripe=(u,v,a,b,k,h)=>top(rect(u,v,a,b),front,k,h);
  stripe(-8.25,-2.48,8.61,9.53,0x353637,.004);
  stripe(left,right-.06,turn,turn+.045,0x989b9a,.003);
  stripe(left,taper,13.27,13.315,0x989b9a,.003);
  stripe(-8.35,-2.42,7.63,7.75,0x909594,.005);
  for (const u of [-8.35,-6.86,-5.385,-3.91,-2.42]) stripe(u-.012,u+.012,7.79,turn,0x5c5955,.002);
  stripe(-6.36,-4.4,7.92,8.22,0xd8ad44,.008);
  const grooves=[-5.55,-5.49,-5.46,-5.4,-5.37,-5.31,-5.28,-5.21];
  for(let i=1;i<grooves.length;i++) {
    const a=grooves[i-1], b=grooves[i], tint=i%2?0xd5a33f:0xecc05b;
    top([[a,8.22],[b,8.22],[b,seam(b)],[a,seam(a)]],front,tint,.008);
    top([[a,seam(a)],[b,seam(b)],[b,13.44],[a,13.44]],front,tint,.008);
  }
  // 서쪽으로 낮아지는 보도 구간은 실제 높이에 맞춰 좁은 돌판으로 나눈다.
  const join=7.5;
  function stone(q,a,b,tint,rim=[q[3],...q]) {
    const l=min(...q.map(z)),r=max(...q.map(z)),y=p=>a+(b-a)*(z(p)-l)/(r-l);
    top(q,y,tint);
    sides(rim,y,0x898b88);
    prism(q,h0,max(a,b),true).rise=[l,floor+a,r,floor+b];
    return y;
  }
  function bay(a,b,v,h,k,tint) {
    const y=stone(rect(a,b,v,road),h,k,tint);
    for (const d of [10.35,11.9,13.27]) top(rect(a,b,d,d+.045),y,0x989b9a,.003);
  }
  // 굽은 모서리는 지형 표본 사이의 낙차를 세 구간에 나누고 차도 쪽 경사를 반영한다.
  const h=ground-.55*drop, low=ground-.86*drop, corner=ground-drop;
  const rise=min(drop*.48,bank*1.2);
  bay(-13.15,left,9.53,max(-.16,h),h,0xb7b9b7);
  bay(cornerU,-13.15,join,low-rise*.16,low,0xb0b3b1);
  bay(-20,cornerU,join,corner-1.08*rise,corner-.18*rise,0xb7b9b7);

  // 하층 유리창과 평행한 보도는 중간 표본에서 두 빗면과 판정을 함께 나눈다.
  const q=[[-26.41,-10.54],[-22.86,-10.54],[cornerU,join],[-20,join]];
  const edge=z(coastMid);
  const cross=(a,b)=>a.map((u,i)=>u+(b[i]-u)*(edge-z(a))/(z(b)-z(a)));
  const i=cross(q[0],q[3]),j=cross(q[1],q[2]);
  const pad=max(.04,.075-Math.abs(north-south)), lip=min(.09,drop*.3);
  const a=min(ground,north+pad+lip*.7);
  const b=min(ground,mid+pad+lip);
  const d=min(ground,south+.16-lip*.9);
  // 유리벽 밑의 낮은 화단과 돌 테두리를 바닥과 같은 경사로 잇는다.
  function paving([l,r,R,L],y) {
    const along=(a,b,t)=>a.map((u,k)=>u+t*(b[k]-u));
    const side=t=>[along(l,r,t),along(L,R,t)];
    const [m,M]=side(.76),[n,N]=side(.82);
    top([m,n,N,M],y,0x837f77,.005);
    top([n,r,R,N],y,0x5e6646,.005);
    for (let k=1;k<6;k++) {
      const t=k/6;
      top([along(l,L,t),along(m,M,t),along(m,M,t+.004),along(l,L,t+.004)],y,0x989b9a,.003);
    }
  }
  const near=[q[0],q[1],j,i], far=[i,j,q[2],q[3]];
  // 화단의 안쪽 세로면은 전 구간 본관 기단에 묻힌다.
  paving(near,stone(near,a,b,0xb1b3b2,[i,q[0],q[1]]));
  paving(far,stone(far,b,d,0xb4b5b2,[q[2],q[3],i]));
}

// Covered pedestrian link to the stair enclosure on the far side of the highway.
// The lower chords rise away from the two end frames, leaving all traffic lanes open.
function bridge(THREE,S,prism,deck,ground) {
  const put=(a,b,l,r,lo,hi,walk)=>prism(rect(a,b,l,r).map(p=>pier(...p)),lo,hi,walk);
  const frame=0xc3c7ca, rib=0x909b9d, east=min(...ground)-.22;
  const roof=deck+3.12;
  // 긴 부재 양 끝에서 본관이나 계단실에 완전히 묻히는 면만 뺀다.
  function beam(y,z,h,d,color,hide) {
    S.unseen=(_y,_z,ny,nz)=>(!ny && !nz) || hide?.(ny);
    S.box(33.7,y,z,67.4,h,d,color);
    S.unseen=null;
    if (y+h>16.5) S.face(0,y,z,d,h,-PI/2,null,color);
    if (y<east) S.face(67.4,y,z,d,h,PI/2,null,color);
  }
  beam(deck-.42,0,.42,4.7,metal);
  beam(roof-.56,0,.56,4.82,frame);
  put(0,67.4,-2.4,2.4,deck-.42,roof,true);
  // 아치 아래쪽 주부재는 원래 단면을 지키고 가는 연결재만 삼각 단면으로 줄인다.
  const section=new THREE.CylinderGeometry(1,1,1,3,1,true);
  const chord=new THREE.CylinderGeometry(1,1,1,4,1,true);
  const M=new THREE.Matrix4(), q=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0);
  const d=new THREE.Vector3(), scale=new THREE.Vector3(), p=new THREE.Vector3();
  function strut(a,b,r,color,shape=section){
    d.set(...b).sub(p.set(...a));
    p.addScaledVector(d,.5);
    scale.set(r,d.length(),r);
    S.geo(shape,color,M.compose(p,q.setFromUnitVectors(up,d.normalize()),scale));
  }
  beam(roof-.6,0,.05,4.58,0x94745c,ny=>ny>.99);
  for(const side of [-1,1]){
    const z=side*2.23;
    beam(deck,z,1.16,.19,0xb3babe,ny=>!!ny);
    for(const h of [.1,.36,.61,2.66,2.94])
      S.face(33.7,deck+h,side*(h<1?2.339:2.426),67.4,.044,side<0?PI:0,null,0x78858c);
    beam(deck+1.13,z,.078,.25,rib);
    S.face(33.7,deck+.86,side*2.348,67.4,.048,side<0?PI:0,null,rib);
    // 본관 상층 벽 안에 있는 첫 세 기둥은 지붕보다 높아질 때만 드러난다.
    for(let j=deck+2.6>16.5 ? 0 : 3;j<25;j++) {
      const x=.24+2.78*j;
      for(const face of [-1,1]) S.face(x,deck-.2,z+face*.123,.127,2.8,face<0?PI:0,null,edge);
    }
  }
  const span=[4,7,10,13,16,19,22,25,28,31,34,37,40,43,46,49,52,55,58,61,63,65,67.4];
  function under(a) {
    const left=max(0,1-(a-4)/35),right=max(0,1-(67.4-a)/19);
    return deck-1.61-(deck-1.19)*left**2.8-(deck-1.65-east)*right**4;
  }
  // 아치 중앙 15m는 하부보의 상하 편차를 절반씩 나눠 한 구간으로 잇는다.
  const level=(deck-1.61+min(under(37),under(52)))/2;
  for(let i=1;i<span.length;i++){
    const a=span[i-1], b=span[i], f=under(a), g=under(b);
    for(const side of [-1,1]){
      const z=side*2.07;
      if (a===37) strut([37,level,z],[52,level,z],.163,frame,chord);
      if (a<37 || a>=52) strut([a,a===52?level:f,z],[b,b===37?level:g,z],.163,frame,chord);
      // 7m의 수직재는 첫 교각에 완전히 가려진다. 사재와 판정은 원래 절점에 둔다.
      if (a!==7) strut([a,f,z],[a,deck-.38,z],.077,rib);
      strut([a,i%2?f:deck-.38,z],[b,i%2?deck-.38:g,z],.103,frame);
    }
    if(i%2) strut([a,f,-2.1],[a,f,2.1],.097,metal);
    put(a,b,-2.18,2.18,min(f,g)-.15,deck-.4);
  }
  section.dispose();
  chord.dispose();
  S.unseen=(_y,_z,ny)=>!!ny;
  S.box(6.8,-1,0,4.8,deck+.62,4.33,0xb9b6ac);
  S.unseen=null;
  put(4.4,9.2,-2.17,2.17,-1,deck);
  S.box(71.5,east,0,8.3,roof+.48-east,5.9,shell);
  put(67.35,75.65,-2.95,2.95,east,roof+.48,true);
  for(const side of [-1,1]){
    const angle=side<0?PI:0;
    for(let i=0;i<3;i++){
      const y=east+.77+(roof-east)*i/3;
      S.face(71.1,y,side*2.987,1.53,(roof-east)/3-.86,angle,null,glass);
      S.face(71.1,y+.57,side*3.015,1.56,.09,angle,null,edge);
    }
    S.face(74.32,east,side*2.986,1.72,2.45,angle,null,0x544d4a);
  }
}
