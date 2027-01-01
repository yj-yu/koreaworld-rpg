// Siheung OASIS. The former Haewoori 12 is now an exhibition space.
// Deck outline and bearing estimated from the aerial view. The white hull,
// glazed gallery and stepped apron follow photographs after the 2022 refit.
// Local +u towards the stern, +v out to sea. All heights relative to the quay.
import { shapes } from '../places/shapes.js';

const yaw = -Math.atan2(65, 193), c = Math.cos(yaw), s = Math.sin(yaw);
const shore = (x,z,u,v) => [x+c*u+s*v, z-s*u+c*v];
const edges = [-22,-17,-11,-5,0,5,11,17,22];
const white = '#f5f3ea', enamel = '#e6eaeb', shadow = '#9eacb4', rail = '#c1cacf';
const ink = '#233545', glass = '#426480', steel = '#64727e', plank = '#94634b';
const deck = 3.93, sill = 1.29, landing = -10.84, bowPost = -23.25;

const caps=(_y,_z,ny)=>Math.abs(ny)>.99;
const bottom=(_y,_z,ny)=>ny<-.99;
const top=(_y,_z,ny)=>ny>.99;
const front=(_y,_z,ny,nz)=>Math.abs(ny)>.99 || nz>.99;
const sides=(_y,_z,_ny,nz)=>Math.abs(nz)>.99;
const behind=(_y,_z,_ny,nz)=>nz>.99;

function apron(x,z) {
  return edges.map(u => [-22,-18,-15.5].map(v => shore(x,z,u,v)));
}
export function samples({x,z}) { return apron(x,z).flat(); }

export function build({ THREE, x, z, height }) {
  // A metre of crossfall on the detailed tile. Vary the height of the
  // entry and of each riser, never the ship or the gallery door.
  const ground = apron(x,z).map(row => Math.max(...row.map(p => height(...p))));
  const base = Math.max(...ground) + .085;
  const S = shapes(THREE).move(0,0,0,yaw), solids = [];
  const block = new THREE.BoxGeometry(), m = new THREE.Matrix4(), scale = new THREE.Vector3();
  S.box = (u,h,v,w,t,d,k,a=0) => S.geo(block,k,m.makeRotationY(a).scale(scale.set(w,t,d)).setPosition(u,h+t/2,v));
  // 양 끝이 다른 부재와 맞닿는 가는 금속봉은 속이 열린 단면을 함께 쓴다.
  const section = new THREE.CylinderGeometry(1,1,1,4,1,true);
  const p=new THREE.Vector3(), d=new THREE.Vector3(), up=new THREE.Vector3(0,1,0), q=new THREE.Quaternion();
  S.rod=(a,b,r,k)=>{
    d.set(...b).sub(p.set(...a));
    p.addScaledVector(d,.5);
    scale.set(r,d.length(),r);
    S.geo(section,k,m.compose(p,q.setFromUnitVectors(up,d.normalize()),scale));
  };
  function solid(path, low, top, walkableRoof = false) {
    const pts = path.map(([u,v]) => shore(x,z,u,v)), X = pts.map(p=>p[0]), Z = pts.map(p=>p[1]);
    solids.push({pts, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z),
      bottom: base + low, top: base + top, walkableRoof});
  }
  function rect(a,b,v,w,...limits) { solid([[a,v],[b,v],[b,w],[a,w]],...limits); }
  // A narrow upright strip, useful for rails and the doorway edge.
  function fence(a,b,l,r,y,posts=1,{ joined=false, sharedPost=false }={}) {
    const d = Math.hypot(b-a,r-l), angle = -Math.atan2(r-l,b-a);
    // 다음 구간 기둥에 맞물릴 때만 양끝을 덜어 낸다. 통로 옆 단부는 막아 둔다.
    if (joined) {
      const end=Math.abs(Math.sin(angle));
      S.unseen=(_y,_z,ny,nz)=>ny===0 && Math.abs(Math.abs(nz)-end)<1e-6;
    }
    for (const h of [.39,.68,1.01]) S.box((a+b)/2, y+h, (l+r)/2, d+.016, .033, .036, h>1 ? white : steel, angle);
    S.unseen=bottom;
    for (let i=sharedPost?1:0; i<posts; i++) S.box(a+(b-a)*i/posts,y,l+(r-l)*i/posts,.055,1.04,.055,rail);
    S.unseen=null;
    const du = (l-r)*.043/d, dv = (b-a)*.043/d;
    solid([[a-du,l-dv],[b-du,r-dv],[b+du,r+dv],[a+du,l+dv]],y,y+1.03);
  }

  promenade(S, ground.map(h=>h+.085-base), -base-.3, rect, fence);
  hull(S, solid, fence, -base-.4);
  gallery(S, rect, fence);
  wheelhouse(THREE, S, rect);
  rig(S, rect);
  section.dispose();
  block.dispose();
  const mesh = S.mesh(undefined, 'oasis');
  mesh.geometry.deleteAttribute('uv');
  mesh.position.set(x,base,z);
  mesh.castShadow = false;
  return {mesh, solids};
}

function promenade(S, y, bed, rect, fence) {
  for (let i=1; i<edges.length; i++) {
    const a=edges[i-1], b=edges[i], u=(a+b)/2, h=Math.max(y[i-1],y[i]);
    S.box(u,h-.43,-18.75,b-a,.43,6.5,i%2 ? '#856957' : '#806759');
    rect(a,b,-22,-15.5,h-.43,h,true);
    // 연속해서 높이가 같은 구간은 판재 사이 줄눈과 계단을 한 번만 만든다.
    const first=i===1 || h!==Math.max(y[i-2],y[i-1]);
    let end=i;
    if (first) while (end+1<edges.length && h===Math.max(y[end],y[end+1])) end++;
    const right=edges[end];
    if (first) for (let j=1; j<20; j++) {
      const v=-22+.325*j;
      S.quad([a,h+.004,v],[a,h+.004,v+.016],[right,h+.004,v+.016],[right,h+.004,v], '#5a4235');
    }
    // The central steps double as seats. Leave both approaches clear.
    const n=9, dy=(sill-h)/n, dz=(landing+15.5)/n;
    for (let j=1; j<=n; j++) {
      const v=-15.5+(j-1)*dz, t=h+j*dy;
      // 구간별 기울기가 달라도 맨 윗단은 수평으로 이어진다.
      if (j===n ? i===1 : first) {
        const width=(j===n ? edges.at(-1) : right)-a, center=a+width/2;
        S.box(center,t-.32,v+dz/2,width,.32,dz,j%2 ? plank : '#9c6950');
        S.unseen=behind;
        S.box(center,t-.077,v-.009,width,.06,.022,white);
        S.unseen=null;
      }
      rect(a,b,v,v+dz,t-.32,t,true);
    }
    rect(a,b,landing,-4.06,sill-.48,sill,true);
    // 지형에 따라 각 열의 단높이가 달라진다. 받침 중심과 상단을 넷째 디딤판에 맞춘다.
    S.unseen=top;
    S.box(u,bed,-15.5+3.5*dz,.43,h+4*dy-.32+.02-bed,.44,steel);
    S.box(u,bed,-6,.43,sill-.36-bed,.44,steel);
    S.unseen=null;
  }
  // 같은 높이, 같은 색으로 이어지는 상부 통로는 하나로 잇고 판정은 구간별로 둔다.
  S.box(0,sill-.48,(landing-4.06)/2,edges.at(-1)-edges[0],.48,-4.06-landing,plank);
  // Fine seams in the long planks, two benches facing the water and
  // a dark freestanding information board at the shore entrance.
  for (let j=1; j<20; j++) {
    const v=landing+.32*j;
    S.quad([-22,sill+.004,v],[-22,sill+.004,v+.017],[22,sill+.004,v+.017],[22,sill+.004,v], '#694935');
  }
  for (const k of [-1,1]) {
    const a=k*19.1;
    for (const u of [a-1.08,a+1.08]) S.box(u,sill,-5.77,.13,.421,.54,ink);
    for (const v of [-5.58,-5.75,-5.92]) S.box(a,sill+.42,v,2.86,.086,.15,'#794330');
    rect(a-1.43,a+1.43,-6,-5.5,sill,sill+.51);
  }
  const badge=Math.max(y[1],y[2]), u=-11.84;
  S.box(u,badge,-18.31,1.09,2.58,.184,ink);
  rect(u-.545,u+.545,-18.403,-18.217,badge,badge+2.58);
  for (const [i,w] of [.48,.62,.55,.32,.31].entries())
    S.face(u,badge+1.31-i*.125,-18.4205,w,.035,Math.PI,null,i===0?white:shadow);
  for (const k of [-1,1]) {
    S.box(u+k*.147,badge+1.89,-18.415,.13,.17,.042,'#9ecaca',k*.37);
    S.box(u+k*.073,badge+1.80,-18.426,.135,.12,.045,white);
  }
  for (const u of [-22,-17,17,22]) {
    const h = u<0 ? Math.max(y[0],y[1]) : Math.max(y[7],y[8]);
    S.bar([u,h+1,-15.56],[u,sill+1,landing],.038,white);
    S.unseen=bottom;
    for (const t of [0,.5,1]) S.box(u,h+(sill-h)*t,-15.5+(landing+15.5)*t,.06,1,.06,white);
    S.unseen=null;
  }
  for (const u of [-22,22]) fence(u,u,landing,-4.09,sill,4);
  fence(-22,-10.45,-4.09,-4.09,sill,6);
  fence(11.2,14.46,-4.09,-4.09,sill,2);
  fence(17.45,22,-4.09,-4.09,sill,3);
}

function hull(S, solid, fence, bed) {
  // Curved stem, hard chine, shallow afterdeck and square transom.
  const frames=[[-24.1,.07],[-22.3,1.05],[-19.2,2.38],[-15.2,3.5],[-10.45,4.06],
    [0,4.06],[11.2,4.06],[14.46,4.06],[17.45,4.06],[20.8,3.99],[24,3.72]];
  function keel([u,w],sign) {
    const bow = Math.max(0,(-u-15.2)/8.9), a = w*sign;
    return [[u,deck,a],[u+.14*bow,deck-.24,a*.994],[u+3.24*bow,-.59,a*.825],
      [u+4*bow,-1.34,a*.64],[u+4.26*bow,-2.35,a*.41]];
  }
  const opening=(u,k)=>k<0 && (u===-10.45 || u===0 || u===14.46);
  for (let i=1;i<frames.length;i++) {
    const [a,l]=frames[i-1], [b,r]=frames[i];
    S.quad([a,deck,-l],[a,deck,l],[b,deck,r],[b,deck,-r], '#87979e');
    solid([[a,-l],[b,-r],[b,r],[a,l]],-2.35,deck,true);
    S.quad(keel(frames[i-1],-1)[4],keel(frames[i],-1)[4],keel(frames[i],1)[4],keel(frames[i-1],1)[4],ink);
    for (const k of [-1,1]) {
      const A=keel(frames[i-1],k), B=keel(frames[i],k);
      for (let j=1;j<A.length;j++) {
        const face = [A[j],A[j-1],B[j-1],B[j]];
        if (k>0) face.reverse();
        S.quad(...face,[null,white,enamel,'#b6c0c3','#48545e'][j]);
      }
      if (opening(a,k)) continue;
      const joined=i+1<frames.length && !opening(b,k);
      fence(a,b,k*l,k*r,deck,Math.ceil((b-a)/2.25),{joined});
      // 선수 깃대에서 두 번째 구간의 가운데 난간 기둥으로 잇는다.
      if (a===-22.3) S.bar([bowPost,deck+1.98,0],[(a+b)/2,deck+1.02,k*(l+r)/2],.02,rail,4);
    }
  }
  for (const frame of [frames[0], frames.at(-1)]) {
    const A=keel(frame,-1), B=keel(frame,1);
    for (let j=1;j<A.length;j++) {
      const face=[A[j],B[j],B[j-1],A[j-1]];
      if (frame[0]>0) face.reverse();
      S.quad(...face,j<3 ? enamel : steel);
    }
  }
  fence(24,24,-3.72,3.72,deck,4);
  // The vessel is an exhibit on supports, clear of the water at low tide.
  if (bed < -2.36) for (const u of [-15,-7,1,9,17,22]) {
    S.unseen=top;
    S.box(u,bed,0,.69,-2.30-bed,2.41,steel);
    S.unseen=null;
    S.box(u,-2.48,0,1.3,.29,3.2,shadow);
  }
}

function gallery(S, rect, fence) {
  // The glass gallery under the upper promenade faces the sea wall.
  const a=-10.45,b=11.2,t=(a+b)/2,len=b-a;
  S.box(t,sill,-5.94,len,deck-sill-.21,3.76,shadow);
  S.box(t,deck-.26,-5.98,len,.26,3.84,white);
  S.box(t,deck-.22,-7.96,len,.11,.14,steel);
  rect(a,b,-7.82,-4.06,sill,deck);
  rect(a,b,-7.92,-4.06,deck-.26,deck,true);
  for (let i=0;i<20;i++) {
    const w=len/20,x=a+(i+.5)*w;
    // 유리 양끝이 창살에 들어가고 뒤는 불투명 벽이다.
    S.face(x,sill+.14,-7.8725,w-.055,2.24,Math.PI,null,[glass,'#395971','#4d7386','#52788c'][i%4]);
    S.face(x,sill+1.85,-7.895,w-.069,.53,Math.PI,null,'#759699');
    S.unseen=front;
    S.box(x-w/2,sill,-7.894,.059,2.53,.12,steel);
    S.unseen=null;
    if (i===9 || i===10) {
      const pull=t+(i===9?-.16:.16);
      S.box(pull,sill+.69,-7.97,.035,.74,.059,white);
      S.unseen=sides;
      for (const h of [.72,1.36]) S.box(pull,sill+h,-7.88,.032,.04,.15,steel);
      S.unseen=null;
    }
  }
  for (const u of [a,b]) {
    S.box(u,sill,-7.9,.22,deck-sill,.21,white);
    S.bar([u,sill,-6.9],[u,deck,-7.98],.102,white);
    fence(u,u,-7.92,-4.06,deck,2);
  }
  // 정면 난간 왼쪽 끝은 측면 난간의 첫 기둥과 겹친다.
  fence(a,b,-7.92,-7.92,deck,11,{joined:true, sharedPost:true});
  // Pass up the stern stairs onto the real weather deck.
  const n=16, dz=.402, h=(deck-sill)/n;
  for (let j=0;j<n;j++) {
    const v=-4.06+(j-n)*dz, y=sill+(j+1)*h;
    S.unseen=top;
    S.box(15.955,y-.24,v+dz/2,2.99,.208,dz,enamel);
    S.unseen=bottom;
    S.box(15.955,y-.032,v+dz/2,2.99,.032,dz,steel);
    S.unseen=null;
    rect(14.46,17.45,v,v+dz,y-.24,y,true);
  }
  for (const u of [14.46,17.45]) {
    const start=-4.06-n*dz;
    S.bar([u,sill+1,start],[u,deck+1,-4.06],.042,white);
    S.bar([u,sill+.03,start],[u,deck-.11,-4.06],.12,rail);
    S.unseen=bottom;
    for (let j=0;j<=4;j++) S.box(u,sill+j*n*h/4,start+j*n*dz/4,.061,1,.061,white);
    S.unseen=null;
  }
}

function wheelhouse(THREE, S, rect) {
  const wall=5.72;
  S.box(-2.08,deck,0,12.62,wall-deck,5.06,white);
  S.box(-2.08,wall-.11,0,12.85,.16,5.28,rail);
  rect(-8.39,4.23,-2.53,2.53,deck,wall);
  for (const k of [-1,1]) {
    // Portholes and the dogged doors on either side of the deckhouse.
    const ring = new THREE.CircleGeometry(1,10);
    const matrix = new THREE.Matrix4(), scale = new THREE.Vector3();
    for (const u of [-7.35,-2.36,-1.16,1.82]) for (const [r,t,col] of [[.233,2.543,steel],[.17,2.555,ink]]) {
      S.geo(ring,col,matrix.makeRotationY(k<0? Math.PI:0).scale(scale.set(r,r,1)).setPosition(u,5.01,k*t));
    }
    ring.dispose();
    S.unseen=(_y,_z,_ny,nz)=>nz*k<-.99;
    S.box(3.36,deck+.06,k*2.553,.87,1.61,.06,shadow);
    S.box(3.36,deck+.13,k*2.59,.74,1.49,.062,enamel);
    S.box(3.36,deck+.99,k*2.627,.36,.4,.03,ink);
    S.unseen=(_y,_z,ny,nz)=>ny===0 && nz*k<=0;
    for (let j=0; j<7; j++) S.box(.4,5.09+.061*j,k*2.55,.73,.034,.045,steel);
    S.unseen=bottom;
    S.box(1.84,wall,k*1.67,2.52,1.14,1.54,white);
    S.unseen=null;
    S.bar([-.2,wall+.64,k*2.26],[-2.61,wall+.64,k*2.26],.37,enamel,8);
    // 양쪽 원통 받침은 갑판실 지붕에, 바깥 발판과 버팀대는 경사진 조타실 벽에 물린다.
    S.unseen=caps;
    for (const u of [-2.2,-.61]) S.box(u,wall+.04,k*2.26,.18,.37,.42,steel);
    S.unseen=null;
    S.box(-6.3,6.22,2.85*k,1.43,.12,1.03,steel);
    S.bar([-6.55,6.08,2.31*k],[-6.3,6.16,3.31*k],.09,rail);
  }
  for (const u of [-8.411,4.265]) {
    const side = Math.sign(u);
    S.box(u,deck+.13,0,.07,1.56,.86,shadow);
    S.box(u+side*.041,deck+.19,0,.046,1.46,.72,enamel);
    S.box(u+side*.073,deck+1.08,0,.035,.36,.46,ink);
    S.box(u+side*.09,deck+.79,-.22,.064,.045,.23,steel);
    for (const k of [-1,1]) {
      S.box(u,deck+.79,k*1.45,.1,.57,.76,rail);
      for (let j=0;j<6;j++) S.box(u+.062*side,deck+.86+j*.08,k*1.45,.046,.047,.69,steel);
    }
  }
  // The wraparound bridge windows lean out over a cut-away prow.
  const rim=[[-3.24,-2.62],[-5.16,-2.62],[-6.78,-2.62],[-8.21,-2.59],[-8.8,-2.04],[-9.07,-1.24],
    [-9.2,-.43],[-9.2,.43],[-9.07,1.24],[-8.8,2.04],[-8.21,2.59],[-6.78,2.62],[-5.16,2.62],[-3.24,2.62]];
  const at = (i,h,d=0) => {
    const [u,v]=rim[i];
    return [u+(u+6.1)*d,h,v*(1+d)];
  };
  for (let i=0; i<rim.length;i++) {
    const j=(i+1)%rim.length;
    const side=(y0,y1,d0,d1,col)=>S.quad(at(i,y0,d0),at(j,y0,d0),at(j,y1,d1),at(i,y1,d1),col);
    side(5.64,7.19,-.14,0,white);
    side(7.19,7.39,0,.008,enamel);
    side(7.39,8.05,.008,.023,i===13 ? white : i===0 || i===12 ? enamel : i%2 ? '#2c465a' : '#35566c');
    side(8.05,8.31,.023,.042,white);
    side(8.31,8.31,.042,.057,shadow);
    side(8.31,8.41,.057,.057,shadow);
    S.bar(at(i,7.31,.018),at(i,8.11,.036),.059,white,5);
    if (i<13 && i%2===0) S.rod(at(i,8.406),at(i,9.11),.024,steel);
    S.rod(at(i,9.1),at(j,9.1),.021,rail);
  }
  for(let i=0;i<6;i++) S.quad(at(i,8.41,.057),at(i+1,8.41,.057),at(12-i,8.41,.057),at(13-i,8.41,.057),enamel);
  S.box(-6.21,5.669,0,5.3,.126,4.68,rail);
  rect(-9.18,-3.3,-2.56,2.56,wall,8.41);
  S.unseen=bottom;
  S.tube(-6.38,8.41,0,.31,.26,.45,rail,8);
  S.unseen=null;
  S.ball(-6.38,8.96,0,.31,white,8);
}

function rig(S, rect) {
  // Open lattice mast. The arms are static, with the same material as the hull.
  for (const u of [0,.93]) for (const v of [-.48,.48]) {
    const x=u ? 1.46 : -.53;
    S.bar([x,5.74,v*1.71],[u,11.91,v],.058,white,5);
    S.rod([x,6.56,v*1.48],[.93-u,9.27,v*1.29],.036,steel);
    S.rod([.93-u,9.27,v*1.29],[u,11.83,v],.03,rail);
  }
  for(const [y,l] of [[7.61,3.06],[9.27,3.64],[11.84,2.79],[12.72,2.06]]) {
    S.box(.46,y,0,l,.091,1.42,enamel);
    S.box(.46,y+.091,-.67,l,.042,.062,steel);
    S.unseen=bottom;
    S.tube(.46+l*.46,y+.089,0,.126,.126,.341,steel,6);
    S.unseen=null;
  }
  S.tube(.46,10.27,0,.14,.048,4.18,white,8);
  S.tube(.46,14.44,0,.053,.036,.49,steel,6);
  S.box(.41,13.58,0,2.05,.18,.29,shadow);
  S.box(.41,13.73,0,1.86,.07,.22,white);
  S.bar([.28,9.32,0],[-1.16,12.81,0],.035,white,5);
  S.box(-.91,11.01,-.165,1.88,.109,.37,ink);
  for(const v of [-1.1,1.1]) {
    S.bar([5.18,deck,v],[5.18,9.85,v],.03,rail);
    S.unseen=caps;
    S.tube(-14.58,deck,v,.19,.18,.49,steel,8);
    S.unseen=null;
    S.tube(-14.58,deck+.49,v,.23,.23,.09,enamel,8);
  }
  // A davit over the stern and the small cable drums at either end.
  S.box(7.54,deck,0,1.62,3.64,2.23,enamel);
  S.bar([8.0,7.35,0],[11.85,6.14,0],.204,white,6);
  S.bar([8.1,6.56,0],[11.85,6.14,0],.113,shadow,6);
  S.bar([11.85,6.14,0],[11.85,4.9,0],.039,steel,4);
  S.box(7.58,6.55,-1.13,.37,.37,.06,'#bd4336',Math.PI/12);
  for (const u of [-17.7,18.78]) {
    S.unseen=bottom;
    S.box(u,deck,0,1.56,.32,1.6,steel);
    S.unseen=sides;
    S.bar([u,deck+.72,-.68],[u,deck+.72,.68],.46,shadow,9);
    S.unseen=null;
    for(const k of [-1,1]) S.bar([u,deck+.72,k*.66],[u,deck+.72,k*.75],.54,enamel,9);
    rect(u-.78,u+.78,-.8,.8,deck,deck+1.26);
  }
  rect(6.73,8.35,-1.12,1.12,deck,7.57);
  for (const k of [-1,1]) {
    for (const u of [-10.12,-12.24,20.23]) {
      S.unseen=caps;
      S.tube(u,deck,k*2.1,.19,.14,.35,ink,7);
      S.unseen=null;
      S.tube(u,deck+.35,k*2.1,.21,.21,.09,steel,7);
    }
  }
  for (const u of [bowPost,22.8]) S.tube(u,deck,0,.053,.035,2.7,white,6);
}
