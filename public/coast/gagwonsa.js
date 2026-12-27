// 천안 태조산 각원사 남북통일기원 청동대불. 좌대 포함 15m, 귀 1.75m.
// 서쪽 참배로 축과 대좌 중심은 항공사진, 옷깃과 수인은 앞뒤 사진에서 추정했다.
// 정면에서 보는 오른쪽이 +u, 참배로 쪽이 +v다.
const angle = .334, fx = -Math.cos(angle), fz = Math.sin(angle);
const { PI, sin, cos, hypot, max, min } = Math, tau = 2 * PI;
const world = (x,z,u,v) => [x+u*fz+v*fx, z-u*fx+v*fz];
const rim = 5.64;
const stone=0xccc9c5, ash=0xb5b4b1, shade=0x94958f;
const robe=0x647362, edge=0x73816b, skin=0x6b7866, dark=0x374336, lip=0x596651;
const ring = (n, point) => Array.from({length:n}, (_,i) => point(i*tau/n, i));
export function samples({ x,z }) {
  return [[x,z], ...ring(16, a => world(x,z,rim*sin(a),rim*cos(a)))];
}

export function build({ THREE,x,z,height }) {
  const ground = samples({x,z}).map(p=>height(...p));
  const base = max(ground[0], max(...ground)-.38);
  const P=[], N=[], C=[], I=[], solids=[], palette=new Map();

  function vertex([u,y,v], color, light=1) {
    const j=P.length/3;
    P.push(u*fz+v*fx,y,-u*fx+v*fz);
    let k=palette.get(color);
    if (!k) palette.set(color,k=new THREE.Color(color));
    // 청동의 볼록한 곳에 남은 산화층의 작은 색 차이.
    const t=color===robe||color===skin ? .045*sin(7*u-5*v+23*y)*cos(15*u+19*v):0;
    C.push(Math.round(k.r*(light+t)*255),Math.round(k.g*light*255),Math.round(k.b*(light-t)*255));
    return j;
  }
  function strip(rows, color, close=true) {
    let prev;
    for (const row of rows) {
      const ids=row.map(([u,y,v,light])=>vertex([u,y,v],color,light));
      if (prev) for (let i=0;i<ids.length-(close?0:1);i++) {
        const k=(i+1)%ids.length;
        I.push(prev[i],prev[k],ids[k],prev[i],ids[k],ids[i]);
      }
      prev=ids;
    }
    return prev;
  }
  // 단면 위아래를 같은 정점으로 이어 법선이 무릎과 어깨 굴곡을 따른다.
  function loft(n, rows, color) {
    strip(rows.map(([y,w,d,z=0,x=0,l=1])=>ring(n,a=>[x+w*sin(a),y,z+d*cos(a),l])),color);
  }
  function frame(path,i,normal) {
    const a=path[max(0,i-1)], b=path[min(path.length-1,i+1)];
    const t=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
    const r=new THREE.Vector3().crossVectors(t,normal).normalize();
    normal.crossVectors(r,t);
    const p=path[i];
    return (v,h,l=1)=>[p[0]+v*r.x+h*normal.x,p[1]+v*r.y+h*normal.y,p[2]+v*r.z+h*normal.z,l];
  }
  function tube(path,w,color,n=6,ratio=1,cap=false) {
    const front=new THREE.Vector3(0,0,1);
    const end=strip(path.map((p,i)=>{
      const R=p[3]??w, at=frame(path,i,front);
      return ring(n,a=>at(R*sin(a),ratio*R*cos(a),p[4]));
    }),color);
    if(cap) for(let i=1;i<n-1;i++) I.push(end[0],end[i],end[i+1]);
  }
  // 옷주름의 얕은 윗면과 아래로 접히는 모서리를 한 띠로 만든다.
  function fold(path,w,h,color=robe) {
    strip(path.map((p,i)=>{
      const at=frame(path,i,new THREE.Vector3(sin(p[3]||0),0,cos(p[3]||0)));
      const k=p[4]??(i===0||i===path.length-1 ? .15:1);
      return [at(-w*k,-.048,.81),at(0,h*k,1.06),at(w*k*.24,h*k*.94,1.1),at(w*k*.47,-.06,.56)];
    }),color,false);
  }
  function solid(rx,rz,y0,y1,x0=0,z0=0) {
    const pts=ring(32,a=>world(x,z,x0-rx*sin(a),z0+rz*cos(a)));
    const X=pts.map(p=>p[0]), Z=pts.map(p=>p[1]);
    solids.push({x0:min(...X),x1:max(...X),z0:min(...Z),z1:max(...Z),bottom:base+y0,top:base+y1,pts});
  }
  const S={strip,loft,tube,fold,vertex,I,solid,rigid:(j,u,h,v)=>N.push(j,u,h,v)};
  pedestal(S,min(...ground)-base-.25);
  figure(S);
  head(S);
  hands(S);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));
  g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(C),3,true));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(I),1));
  g.computeVertexNormals();
  const n=g.attributes.normal.array;
  for (let i=0;i<N.length;i+=4) {
    const j=N[i]*3,u=N[i+1],y=N[i+2],v=N[i+3];
    n[j]=u*fz+v*fx; n[j+1]=y; n[j+2]=-u*fx+v*fz;
  }
  g.setAttribute('normal',new THREE.BufferAttribute(Int8Array.from(n,v=>Math.round(v*127)),3,true));
  g.computeBoundingSphere();
  const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78}));
  mesh.position.set(x,base,z);
  return {mesh,solids};
}

// 연화대좌의 복련과 앙련. 아래쪽 두꺼운 석재는 비탈에서만 드러난다.
function pedestal({loft,strip,solid},bottom) {
  const band=(y,r,h,d,c,a=1,b=1)=>loft(32,[[y,r,r,0,0,a],[h,d,d,0,0,b]],c);
  let r=rim;
  for(let i=0;i<3;i++) {
    const top=.15+i*.16;
    band(i?top-.16:bottom,r,top,r,ash,.82,1);
    band(top,r,top,r-.18,stone,1,.9);
    r-=.18;
  }
  band(.47,r,.58,r,stone);
  band(.58,r,.96,4.55,ash);
  band(.96,4.55,1.1,4.55,stone,.9,1);
  band(1.1,4.55,2.17,4.55,stone,1,.64);
  band(2.17,4.55,2.35,4.62,ash,.75,.93);
  band(2.35,4.62,2.83,5.2,ash,.68,.9);
  band(2.83,5.2,3.01,5.2,stone,.94,1);
  band(3.01,5.2,3.01,.2,stone,1,.72);
  for(let j=0;j<36;j++){
    const a=j*tau/36;
    // 두 송이의 꽃잎이 중앙에서 만나고 바깥 모서리가 작게 들린다.
    for (const k of [1,-1]){
      const petal=(y,r,w,d,t)=>[-1,-.53,0,.53,1].map(q=>{
        const p=a+q*w,R=r+(1-q*q)*d;
        return [R*sin(p),y+(1-q*q)*t,R*cos(p),1-.26*q*q];
      });
      strip(k===1?[petal(.55,5.05,.078,.051,.01),petal(.79,4.83,.09,.197,-.073),petal(1.02,4.49,.045,.076,.055)]:
        [petal(2.3,4.5,.04,.109,-.043),petal(2.51,4.78,.085,.15,.012),petal(2.82,5.16,.087,.059,.02)],stone,false);
    }
    if(j%2===0)strip([1.1,2.2].map(y=>[-.009,.009].map(b=>[4.57*sin(a+b),y,4.57*cos(a+b)])),shade,false);
  }
  solid(rim,rim,bottom,.47);
  // 보행 검사 높이에서 낮은 첫 단을 지나는 쪽도 다음 단과 꽃잎에서 멈춘다.
  solid(rim-.18,rim-.18,.47,.96);
  solid(5.2,5.2,.96,3.01);
}

// 결가부좌한 두 무릎에서 어깨와 목까지 이어지는 옷의 단면.
function figure({strip,fold,tube,solid}) {
  const body=[
    [2.995,4.77,4.06,0,.67],[3.16,4.87,4.1,0,.89],[3.8,5.02,4.15,0,1],
    [4.34,5.04,4.08,.02,1],[4.73,4.9,3.96,0,1],[4.97,4.43,3.65,-.11,.94],
    [5.15,3.59,3.13,-.36,.82],[5.37,3.16,2.91,-.53,.88],[5.97,3.14,2.75,-.56,.98],
    [6.6,3.09,2.63,-.49,1],[7.7,3.18,2.53,-.32,1],[8.77,3.31,2.36,-.24,1],
    [9.54,3.19,2.17,-.26,1],[9.98,2.93,1.91,-.3,1],[10.3,2.4,1.61,-.32,1],
    [10.62,1.63,1.2,-.33,.92],[10.79,1.16,1.02,-.34,.73],
    [10.95,1.03,.97,-.33,.55],[11.41,.903,.901,-.24,.67],
  ];
  const surface=(a,y,lift=0)=>{
    const i=max(1,body.findIndex(row=>row[0]>=y)), A=body[i-1],B=body[i],t=(y-A[0])/(B[0]-A[0]);
    const lerp=j=>A[j]+t*(B[j]-A[j]), s=sin(a), c=cos(a);
    const chest=max(0,min(1,(y-5.15)/.5,(10.65-y)/.65));
    const crease=Math.exp(-((Math.abs(s)-.68)**2)/.007)*max(0,c)*chest;
    return [(lerp(1)+lift)*s,y,lerp(3)+(lerp(2)+lift)*c-.27*crease,a,lerp(4)*(1-.25*crease)];
  };
  strip(body.map(([y])=>ring(28,a=>{
    const [u,h,v,,light]=surface(a,y);
    return [u,h,v,light];
  })),robe);
  const drape=(angles,w,h,col)=>fold(angles.map(([a,y])=>surface(a,y,.026).slice(0,4)),w,h,col);
  const arc=(n,fn,w=.2,h=.074,col=robe)=>drape(Array.from({length:n+1},(_,i)=>fn(i/n)),w,h,col);
  // 비스듬히 걸친 가사 아래로 겹쳐 내려오는 주름.
  arc(20,t=>[-.255+1.1*t,5.51+4.96*t*t],.43,.135);
  arc(16,t=>[-.29-.43*t,5.18+5.36*t],.26,.092,edge);
  for(let i=0;i<3;i++) arc(10,t=>[-.305+.9*t,6.95+.49*i+2.22*t*t+.13*t],.185,.066);
  arc(11,t=>[.02+.83*t,5.23+3.22*t*t],.28,.093);
  arc(10,t=>[.26+.42*t,5.14+1.38*t*t],.17,.08);
  for(const k of [-1,1]){
    // 소매 바깥에서 등 쪽으로 감기는 두 줄과 무릎 쪽 긴 주름.
    arc(12,t=>[k*(.91+1.4*t),6.26+.9*t+3.17*t*t],.23,.094);
    arc(11,t=>[k*(1.06+1.18*t),6.49+1.19*t+1.61*t*t],.24,.1);
    arc(10,t=>[k*(.68+1.36*t),5.59-.17*t+1.07*t*t],.23,.083);
    arc(20,t=>[k*(.12+2.12*t),4.72-1.02*sin(PI*t)+.69*t*t],.21,.085);
  }
  // 등으로 넘어간 옷자락의 늘어진 끝.
  for (const d of [-1,1]) arc(13,t=>[2.35+.23*t+d*.09+sin(t*8)*.03,5.19+t*5.39],.165,.15);
  strip(Array.from({length:19},(_,i)=>{
    const t=i/18,a=2.43+.06*t;
    return [0,.38,.85,1].map(u=>{
      const w=(.47-.23*t)*u, wave=sin(20*t+u*.83);
      const y=5.05+t*5.54+u*(.32+.185*wave)*(1-.6*t);
      const [x,h,z]=surface(a+w,y,u===0 ? .037:u<1 ? .17+u*(.152+.213*wave):-.055);
      return [x,h,z,u===1 ? .39:u===.85 ? 1.14:1];
    });
  }),robe,false);
  // 접힌 종아리와 그 위로 드러나는 발등.
  const rows=[[-3.94,4.26,1.61,.41],[-3.34,4.26,2.16,.73],[-2.62,4.31,2.83,.84]];
  for(let i=0;i<5;i++){
    const x=-1.92+.405*i,y=4.54+i*.105,z=3.18+.135*i;
    rows.push([x-.22,y,z,.871-.041*i,1],[x-.11,y+.03,z+.014,.886-.04*i,1.04],[x,y,z,.8-.042*i,.69]);
  }
  rows.push([-.19,5.05,3.55,.543,.7]);
  strip(rows.map(([u,y,v,r,l=1])=>ring(12,a=>{
    const h=y+r*cos(a), d=sin(a),roll=max(0,4.87-h);
    return [u-roll*roll*.77,h-.45*roll,d*r*.88+v-roll*.13,l];
  })),robe);
  tube([[-.59,4.87,3.48,.52],[.06,5.09,3.51,.52],[.64,5.27,3.33,.43],[1.21,5.36,3.01,.33],[1.77,5.17,2.72,.24],[2.06,5.1,2.53,.08]],.4,skin,10,1.27);
  fold([[.47,5.04,3.18],[.69,4.57,4.09],[1.1,4.09,4.1],[1.84,3.67,3.92],[2.53,3.23,3.47],[2.83,3.02,3.24]],.18,.1);
  solid(5,4.1,3,5.19);
  solid(3.33,2.79,5.19,10.45,0,-.48);
}

// 앞쪽으로 내민 오른손의 손등과 왼쪽 무릎으로 내려오는 왼손.
function hands({strip,loft,tube,fold,solid}) {
  loft(12,[[4.86,.78,.91,1.05,-2.48],[5.35,.83,1.37,1.27,-2.58],
    [6.63,.71,1.51,1.24,-2.76],[7.73,.79,1.4,1.46,-2.67],[8.07,.68,1.0,1.5,-2.56],[8.41,.5,.63,1.28,-2.48],[8.61,.37,.41,1.06,-2.44]],robe);
  // 손목을 감싸고 아래로 열린 소매.
  for(const k of [-1,1]) fold([[-2.6+k*.57,8.42,1.51],[-2.71+k*.675,8.05,2.2],[-2.69+k*.65,7.87,2.44],[-2.73+k*.52,7.51,2.61],[-2.68+k*.41,7.22,2.705],[-2.71+k*.24,6.67,2.76],[-2.68+k*.12,6.05,2.83],[-2.6+k*.22,5.55,2.83],[-2.47+k*.49,5.16,2.7]],.28,.105,edge);
  loft(12,[[6.92,.46,.35,2.32,-2.69,.51],[7.41,.65,.58,2.5,-2.67,.8],
    [8.18,.55,.51,2.95,-2.63],[8.56,.52,.46,3.1,-2.62],[8.98,.62,.405,3.16,-2.63],
    [9.47,.65,.34,3.19,-2.65],[9.77,.59,.29,3.2,-2.68],[9.91,.53,.22,3.19,-2.71],[10,.21,.056,3.16,-2.74]],skin);
  function finger(rows,r){
    const p=rows.map(([x,y,z,k=1])=>[x,y,z,r*k]), [x,y,z]=p.at(-1),[a,b,c]=p.at(-2);
    const d=r/hypot(x-a,y-b,z-c);
    p.push([x+d*(x-a)*.62,y+d*(y-b)*.62,z+d*(z-c)*.62,r*.71],[x+d*(x-a),y+d*(y-b),z+d*(z-c),.012]);
    tube(p,r,skin,7,1,true);
  }
  finger([[-3.085,9.52,3.15,1.15],[-3.13,10.12,3.17],[-3.17,10.63,3.08,.9],[-3.17,10.87,2.99,.83]],.132);
  finger([[-2.82,9.53,3.15,1.1],[-2.85,10.19,3.17],[-2.86,10.87,3.11,.93],[-2.87,11.19,3.04,.88]],.146);
  finger([[-2.54,9.59,3.15,1.1],[-2.55,10.22,3.18],[-2.53,10.99,3.09,.93],[-2.55,11.34,2.99,.84]],.15);
  finger([[-2.27,9.56,3.14,1.1],[-2.19,10.12,3.2],[-2.14,10.76,3.12,.93],[-2.17,11.13,3.07,.85]],.154);
  finger([[-2.36,8.87,3.09,1.82],[-2.05,9.31,3.29,1.41],[-2.01,9.67,3.51,1.05],[-2.19,10,3.55],[-2.38,10.15,3.37,.88]],.184);
  // 엄지 아래와 손바닥 윗부분의 굴곡.
  tube([[-3.17,9.58,3.36,.009],[-2.98,9.55,3.47],[-2.78,9.5,3.52],[-2.55,9.5,3.52],[-2.31,9.56,3.45,.009]],.016,lip,4);
  tube([[-2.39,9.445,3.47,.008],[-2.55,9.29,3.541],[-2.615,9.1,3.56],[-2.556,8.88,3.56],[-2.39,8.72,3.52,.008]],.016,lip,4);
  // 왼팔 소매는 팔꿈치가 무릎 위에 놓이면서 세 겹으로 접힌다.
  loft(12,[[5.03,.63,.62,1.22,2.42],[6.41,.94,1.19,1.14,2.62],
    [7.02,.876,1.28,.96,2.62],[8.13,.699,1.08,.71,2.61],
    [9.17,.63,.96,.46,2.59],[9.74,.48,.61,.24,2.51],[10,.22,.38,.13,2.37]],robe);
  const cuff=[[.42,2.59,6.85,.82,1.24],[1.12,2.68,6.47,.915,1],[1.48,2.65,6.28,.9,.91]];
  for (let i=0;i<3;i++) {
    const v=1.84+i*.375,x=2.62-.11*i,y=6.19-i*.227,r=.866-i*.06;
    cuff.push([v,x,y,r,r-.042,.96],[v+.165,x,y,r+.07,r+.07,1.07],
      [v+.283,x,y-.026,r-.013,r-.021,.87],[v+.33,x,y-.055,r-.115,r-.11,.56]);
  }
  cuff.push([2.98,2.35,5.67,.37,.32,.54]);
  strip(cuff.map(([v,x,y,w,h,l])=>ring(14,a=>[x+w*cos(a),y+h*sin(a),v,l])),robe);
  loft(12,[[5.22,.325,.12,3.64,2.11],[5.32,.521,.28,3.59,2.15],
    [5.48,.566,.459,3.39,2.19],[5.74,.52,.65,3.13,2.24],[5.94,.46,.57,2.98,2.25],
    [6.08,.28,.36,2.75,2.32],[6.14,.14,.22,2.58,2.33]],skin);
  for (let i=0;i<4;i++) {
    const x=1.76+i*.272,h=i===3 ? .19:i===0?-.145:0, v=3.91-.1*i;
    finger([[x,5.48,v-.43,1.22],[x-.01,5.24,v-.06,1.08],
      [x-.035,4.87+h*.7,v+.095],[x-.064,4.56+h,v,.88]],.141);
  }
  finger([[2.04,5.77,3.13,1.31],[1.74,5.59,3.37],[1.56,5.35,3.54,.91],[1.47,5.11,3.68,.89]],.18);
  solid(.77,.66,6.5,11.42,-2.64,3.04);
  solid(.89,1.32,5,6.46,2.22,2.85);
}

function head({strip,loft,tube,fold,vertex,I,solid,rigid}) {
  // 이마에서 턱으로 갈수록 작아지는 윤곽과 두 뺨의 볼륨.
  const rows=[
    [11.02,.63,.69,-.16],[11.14,.79,.99,.01],[11.29,.98,1.19,.09],
    [11.52,1.08,1.26,.055],[11.86,1.15,1.295,.004],[12.29,1.2,1.29,-.025],
    [12.64,1.225,1.27,-.065],[12.86,1.235,1.3,-.062],[13.22,1.25,1.32,-.094],
    [13.54,1.25,1.28,-.13],[13.85,1.14,1.2,-.14],[14.2,.94,.94,-.15],
  ];
  function face(u,y) {
    const i=max(1,rows.findIndex(r=>r[0]>=y)),a=rows[i-1],b=rows[i],k=(y-a[0])/(b[0]-a[0]);
    const at=j=>a[j]+k*(b[j]-a[j]);
    const cheek=Math.exp(-((Math.abs(u)-.62)**2/.083+(y-12.29)**2/.082));
    return at(3)+at(2)*Math.sqrt(max(0,1-(u/at(1))**2))+.074*cheek;
  }
  strip(rows.map(([y,r,d,z])=>ring(32,a=>{
    const u=r*sin(a);
    return [u,y,cos(a)>0?face(u,y):z+d*cos(a),y<11.25 ? .67:1];
  })),skin);
  // 눈두덩에 살짝 올라간 눈꼬리와 긴 눈썹.
  for(const k of [-1,1]) {
    const line=(path,off)=>path.map(([u,y,w])=>[k*u,y,face(u,y)+off,w]);
    const eye=[[.132,12.54,.012],[.24,12.488,.028],[.41,12.45,.034],[.56,12.45,.035],[.763,12.51,.032],[.89,12.572,.024],[.966,12.649,.011]];
    const brow=[[.078,12.773,.019],[.18,12.87,.047],[.35,12.965,.061],[.495,13.001,.067],[.61,13.003,.069],[.77,12.974,.062],[.9,12.93,.045],[1.01,12.849,.025],[1.08,12.77,.006]];
    const ridge=(path,offset,w,h,color)=>{
      const edge=line(path,offset).map(p=>p.slice(0,3));
      fold(k>0 ? edge:edge.reverse(),w,h,color);
    };
    ridge(eye,.027,.176,.066,skin);
    tube(line(eye,.091),.04,dark,5,1.14);
    tube(line(brow,.027),.06,dark,6,.93);
    ridge(brow,-.012,.14,.048,skin);
    // 귀의 위쪽 연골, 귓바퀴와 길게 내려오는 귓불.
    loft(9,[[11.28,.005,.008,-.02,1.174*k],[11.33,.121,.127,-.02,1.199*k],
      [11.51,.108,.115,-.01,1.23*k],[12.17,.109,.146,.01,1.23*k],
      [12.67,.112,.241,-.036,1.245*k],[12.88,.117,.217,-.067,1.267*k],
      [13.02,.032,.106,-.057,1.27*k]],skin);
    tube([[1.218*k,11.35,.015,.021],[1.31*k,11.5,.02],[1.303*k,12.04,.013],
      [1.35*k,12.52,-.041],[1.40*k,12.84,-.18],[1.39*k,13,-.064],[1.35*k,13.03,.098],[1.32*k,12.88,.18,.04]],.064,skin,6);
    tube([[1.31*k,12.26,.03,.014],[1.355*k,12.57,-.075],[1.345*k,12.78,-.08],[1.32*k,12.84,.05,.04]],.057,dark,5);
  }
  // 낮은 콧방울에서 미간으로 오르는 콧대와 백호.
  strip([[11.92,.19,.036],[11.99,.316,.236],[12.075,.299,.39],[12.16,.196,.31],[12.49,.122,.238],[12.72,.113,.123],[12.86,.119,.008]].map(([y,w,d])=>
    [-1,-.64,-.34,0,.34,.64,1].map(t=>{
      const u=t*w, side=Math.abs(t), wing=side>.52&&y<12.14 ? .072:0;
      return [u,y,face(u,y)+d*(1-side**1.25)+wing-(side===1 ? .052:0),y<12 ? .57:1];
    })),skin,false);
  for(const k of [-1,1])tube([[.1*k,11.985,1.49,.009],[.173*k,11.992,1.483,.037],[.237*k,12.018,1.455,.01]],.02,dark,5);
  loft(8,[[12.932,.02,.02,1.23],[12.982,.088,.089,1.255],[13.052,.072,.081,1.25],[13.09,.02,.02,1.23]],edge);
  const mouth=(y,m,d,c,w)=>Array.from({length:11},(_,i)=>{
    const t=i/5-1,j=Math.abs(t),u=(w??.375)*t,h=y+j*j*m+.009*cos(t*PI*2);
    return [u,h,face(u,h)+d*(1-j*j),c];
  });
  strip([mouth(11.547,.186,-.035,.59),mouth(11.604,.151,.076,1),mouth(11.66,.119,.129,1.05),mouth(11.71,.09,.093,.48),mouth(11.764,.052,.134,1),mouth(11.84,-.006,-.02,.95,.297)],lip,false);
  tube(mouth(11.695,.105,.113,.018,.366),.018,dark,4);
  solid(1.25,1.27,10.38,14.08,0,-.14);

  // 나발은 뒷머리에서 낮게 시작한다. 한 알의 중심과 둘레에 따로 법선을 둔다.
  const cz=-.173, cy=13.365, R=1.307;
  strip(Array.from({length:8},(_,i)=>ring(28,a=>{
    const t=(i/7), phi=(1.49+.43*(1-cos(a)))*(1-t)+.001*t;
    const r=R*sin(min(phi,1.77));
    return [r*sin(a),cy+1.545*cos(phi),cz+r*cos(a)];
  })),dark);
  function curl(a,b,size){
    const s=sin(a),c=cos(a), S=sin(min(b,1.77)),H=cos(min(b,1.77));
    const u=R*s*S,v=cz+R*c*S,y=cy+1.545*cos(b);
    const lift=.073+.02*H**6;
    const id=vertex([u+lift*s*S,y+lift*H,v+lift*c*S],robe,.98);
    rigid(id,s*S,H,c*S);
    for(let i=0;i<5;i++){
      const p=i*tau/5,dx=c*cos(p)+s*H*sin(p),dy=-S*sin(p),dz=-s*cos(p)+c*H*sin(p);
      const k=vertex([u+dx*size-.032*s*S,y+dy*size-.032*H,v+dz*size-.032*c*S],robe,.62);
      rigid(k,.60*s*S+.8*dx,.60*H+.8*dy,.60*c*S+.8*dz);
      I.push(id,id+1+(i+1)%5,k);
    }
  }
  for(let j=0;j<14;j++){
    const b=.078+.166*j,n=max(4,Math.round(38*sin(b)));
    for(let i=0;i<n;i++) {
      const a=(i+(.5*(j%2)))*tau/n;
      if(b<1.497+.43*(1-cos(a)))curl(a,b,.143);
    }
  }
  solid(1.23,1.25,14.08,15,0,cz);
}
