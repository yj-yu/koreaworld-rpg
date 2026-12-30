// 노들섬 동편. 준공도와 사진 https://mmkplus.com/nodeul-island-completed/
// https://nodeul.org/floor-guide/  https://mediahub.seoul.go.kr/archives/2019522
// 숲 안은 보호구역이다. 기존 보행육교의 두 갈래, 외곽 산책로와 차도를 그대로 둔다.
import { at, hidden, model } from './steel.js';

// 한강대교의 가로축과 노들육교 중심. 단위는 m, 높이는 월드 Y.
// 3층 숲 루프탑은 청크 c_-4_10의 외곽과 지붕에 맞춘다.
const C = .88602, S = .46365;
const frame = (x,z) => ({ x:x-184*C+26*S, z:z-184*S-26*C, u:C, v:S });
const roof = 18.3785;
const wall = [[44,-9.1],[43.26,23.57],[35.25,23.36],[35.84,-10.25],[39.2,-10.08],[39.26,-9.32]];
// 항공사진의 곡선 옹벽을 실제 게임 산책로 안쪽에 맞춘다.
const bank = [[198,-54],[209,-53],[222,-52],[234,-51],[245,-50],[256,-48.5],
  [265,-46.1],[274,-42.3],[281,-37.7],[287,-32],[291,-25.5],[293,-20]];
const grove = [[73,-32,12],[79,-24,15],[71,-16,9],[84,-12,14],[78,3,13],
  [73,15,12],[82,20,16],[71,28,10],[84,34,13],[78,44,14],[72,53,11],[69,62,10]];
const foot = [[37.5,-13.1],[37.5,-11.8]];
export function samples({x,z}) {
  const f=frame(x,z);
  return [...foot,...bank,...grove].map(([a,b]) => at(f,a,b));
}

const steel=0x41494b, dark=0x2c3438, edge=0xa7abad, concrete=0xd5d2c9, trim=0xe4e2dc;
const { ceil, min, max, hypot }=Math;

export function build({THREE,x,z,height}) {
  const m=model(THREE,x,z), f=frame(x,z);
  const { face,block,solid }=m;
  const ground=([a,b])=>height(...at(f,a,b));
  const point=(u,v,y)=>{const [a,b]=at(f,u,v);return [a,y,b];};
  const box=(a,b,l,r,y,h,color,hit=false)=>block(f,a,b,l,r,y,h,color,hit,l,r,false,hidden.bottom);
  const prism=(a,b,l,r,y,h)=>solid([[a,l],[b,l],[b,r],[a,r]].map(p=>at(f,...p)),y,h);
  function line([a,b],[c,d]) {
    const [x,z]=at(f,a,b), [u,v]=at(f,c,d), w=hypot(u-x,v-z);
    const axis={x,z,u:(u-x)/w,v:(v-z)/w};
    const p=(s,y,k=0)=>{const [x,z]=at(axis,s,k);return [x,y,z];};
    const bar=(a,b,l,r,y,h,color,hit=false)=>block(axis,a,b,l,r,y,h,color,hit,l,r,false,hidden.bottom);
    const panel=(a,b,y,h,k,color)=>face(p(a,y,k),p(a,h,k),p(b,h,k),p(b,y,k),color);
    return { axis,p,bar,panel,w };
  }

  // 기존 유리홀의 두 긴 면에 채널 유리와 커튼월, 얇은 수평 채광 띠.
  for (let i=0;i<wall.length;i++) {
    const {panel,bar,w,p}=line(wall[i],wall[(i+1)%wall.length]);
    const long=i===0 || i===2;
    panel(-.04,w+.04,9.9,roof,-.045,long ? 0x687373 : concrete);
    bar(-.06,w+.06,-.14,.02,roof-.24,roof+.02,trim);
    if (!long) continue;
    const glass=[0x94a6a5,0x91a2a1,0x9caaa5,0x8e9d9b,0x99a8a4];
    const n=66, d=(w-.46)/n;
    for (let j=0;j<n;j++) {
      const s=.23+j*d;
      panel(s,s+d-.026,11.68,17.77,-.067,glass[j%glass.length]);
      if (j%3===0) bar(s-.035,s+.035,-.132,-.054,11.62,17.84,edge);
    }
    bar(0,w,-.15,0,11.55,11.73,dark);
    bar(0,w,-.15,0,17.7,17.87,steel);
    panel(.15,w-.15,17.88,18.135,-.065,0xffdf9b);
    if (i===0) {
      // 동편의 숲을 향한 면. 보행로가 닿는 구간과 7번 출입구의 유리문.
      for (const [a,b] of [[5.3,9.7],[25.2,30.7]]) {
        bar(a,b,-.18,-.02,10,14.89,dark);
        for (let j=0;j<4;j++) {
          const s=a+(b-a)*j/4;
          panel(s+.065,s+(b-a)/4-.065,11.36,14.72,-.193,j===1||j===2?0x394b53:0x50606b);
          panel(s+.065,s+(b-a)/4-.065,12.72,12.765,-.214,0x9aa2a3);
        }
        for (const dir of [-1,1]) {
          const s=(a+b)/2+dir*.14;
          bar(s-.018,s+.018,-.24,-.19,12.18,12.99,edge);
        }
        bar(a,b,-.205,-.18,13.84,13.92,steel);
        bar(a-.4,b+.4,-1.52,.08,14.96,15.14,trim);
        face(p(a-.4,14.96,-1.52),p(b+.4,14.96,-1.52),p(b+.4,14.96,0),p(a-.4,14.96,0),concrete);
        bar(a-.28,b+.28,-1.35,-1.28,14.915,14.96,0xffebc4);
      }
    }
  }
  // 목재 지붕과 가는 난간. 원래 보행교가 지나가는 위치보다 충분히 낮다.
  const deck=[[43.94,-9.01],[43.19,23.48],[35.33,23.26],[35.85,-9.39]];
  const cut=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const boards=[0xafa18d,0xa39481,0xb7a993,0xafa18d,0xab9d8c];
  const board=(s,t)=>point(...cut(cut(deck[0],deck[1],s),cut(deck[3],deck[2],s),t),roof+.015);
  for (let i=0;i<117;i++) {
    const u=i/117, v=(i+1)/117, t=.38+.07*(i%4);
    face(board(u,0),board(u,t),board(v,t),board(v,0),boards[i%5]);
    face(board(u,t),board(u,1),board(v,1),board(v,t),boards[(i+3)%5]);
  }
  for (let i=0;i<4;i++) {
    const {w,bar,axis}=line(deck[i],deck[(i+1)%4]);
    bar(0,w,0,.13,roof,roof+.12,steel);
    bar(0,w,.008,.112,roof+1.11,roof+1.18,dark);
    for (const y of [.42,.77]) bar(0,w,.05,.079,roof+y,roof+y+.029,steel);
    const n=ceil(w/1.45);
    for (let j=0;j<n;j++) {
      const p=j*w/n;
      bar(p-.027,p+.027,.025,.095,roof+.12,roof+1.11,steel);
    }
    solid([at(axis,0,0),at(axis,w,0),at(axis,w,.13),at(axis,0,.13)],roof-.05,roof+1.18);
  }
  // 승강기 상부와 남측 끝 벽. 연결계단 마지막 디딤판 뒤 7m를 비워 둔다.
  box(37.07,41.51,21.83,23.62,10,21.31,0x6d6967,true);
  box(36.99,41.59,21.75,23.7,21.31,21.44,0x888482);
  for (let j=0;j<10;j++) {
    const u=37.25+j*.45;
    box(u,u+.019,21.799,21.83,roof,21.31,0x4f5052);
  }
  box(38.24,40.28,21.7,21.85,roof,20.86,dark);
  for (const u of [38.34,39.28])box(u,u+.91,21.68,21.7,roof+.025,20.77,0x949898);
  box(40.51,40.66,21.74,21.8,19.29,19.62,steel);

  underpass(line,face);
  northStair({box,prism,point,face},min(...foot.map(ground))+.012);
  riverWall(bank.map(p=>[...p,ground(p)]),line,solid,face);
  for (const [i,p] of grove.entries())tree(m,point,p,ground(p),i);
  return m.finish();
}

// 충돌 검사에서 ridge의 높은 변을 난간의
// 진행 방향과 직각으로 두면 한쪽 경사가 손잡이의 두 끝 높이를 잇는다.
function railSlope(guard,[x,z],[u,v],y,h) {
  const dx=u-x, dz=v-z;
  if (h>y) { x=u; z=v; }
  guard.ridge=[x,z,x-dz,z+dx,Math.abs(h-y),hypot(dx,dz),0];
}

// 동측 주차장과 다목적홀 숲의 1층, 2층 계단. 옥상에는 원래 육교로 올라간다.
// 북쪽 출입구 위치는 평면도, 단높이와 문 높이는 청크의 2층 보에 맞춘 추정이다.
function northStair({box,prism,point,face},base) {
  const first=37.5, last=40.7, end=42.22, front=-13.28, middle=-11.83, back=-10.38;
  const top=14.69, half=(base+top)/2, rise=(top-base)/20;
  const slab=(a,b,l,r,h,c)=>{
    box(a,b,l,r,9.86,h,c);
    prism(a,b,l,r,9.86,h).walkableRoof=true;
  };
  slab(last,end,front,back,half,concrete);
  slab(35.95,first,middle,-10.085,top,concrete);
  box(35.94,42.25,back,-10.08,9.85,top,concrete,true);
  box(39.2,42.25,-10.08,-9.21,9.85,top,concrete,true);
  for (const returning of [false,true]) {
    const l=returning?middle:front, r=returning?back:middle;
    const heights=returning?[top,half]:[base,half];
    for (let i=0;i<10;i++) {
      const x=first+.32*i, h=returning?top-i*rise:base+(i+1)*rise;
      slab(x,x+.32,l,r,h,0xcac9c3);
      const a=returning?x+.287:x;
      face(point(a,l,h+.002),point(a,r,h+.002),point(a+.033,r,h+.002),point(a+.033,l,h+.002),0x7b7a72);
    }
    const t=l+.029;
    const p=(i,v,d=0)=>point(first+3.2*i,t+d,heights[0]*(1-i)+heights[1]*i+v);
    for (const h of [.61,1.02]) {
      face(p(0,h),p(0,h+.05),p(1,h+.05),p(1,h),steel);
      face(p(0,h+.05),p(0,h+.05,.05),p(1,h+.05,.05),p(1,h+.05),dark);
      face(p(0,h,.05),p(1,h,.05),p(1,h+.05,.05),p(0,h+.05,.05),steel);
    }
    for (let j=0;j<=5;j++) {
      const a=first+j*.64, h=heights[0]*(1-j/5)+heights[1]*j/5;
      box(a-.022,a+.022,t,t+.05,h-.11,h+1.02,steel);
    }
    const guard=prism(first,last,l,l+.1,9.86,max(...heights)+1.07);
    railSlope(guard,guard.pts[0],guard.pts[1],...heights);
  }
  function guard(a,b,l,r,h) {
    box(a,b,l,r,h+.96,h+1.055,steel);
    box(a,b,l,r,h+.51,h+.562,steel);
    for (const k of [0,1]) {
      const s=k?b-.046:a,t=k?r-.046:l;
      box(s,s+.046,t,t+.046,h-.012,h+.99,steel);
    }
    prism(a,b,l,r,9.86,h+1.055);
  }
  guard(last,end,front,front+.08,half);
  guard(end-.08,end,front,back,half);
  guard(35.95,first,middle,middle+.08,top);
  guard(35.95,36.03,middle,back,top);
  box(36.04,37.42,-10.38,-10.02,top,17.09,dark);
  box(36.12,37.34,-10.409,-10.38,top+.03,17,0x586566);
  box(36.22,36.26,-10.47,-10.38,15.52,16.12,edge);
  box(35.89,37.66,-11.17,-10.1,17.1,17.26,trim);
  face(point(35.89,-11.17,17.1),point(37.66,-11.17,17.1),
    point(37.66,-10.1,17.1),point(35.89,-10.1,17.1),concrete);
}

// 계단참 아래의 맨 끝은 사람 키보다 낮다. 지지벽과 얕은 식재함이
// 이 구간으로 들어가는 것만 막고 루프탑 양쪽 길과 계단 자체는 비운다.
function underpass(line,face) {
  const {bar,p,w}=line([39.38,9],[39.19,14.59]);
  bar(.05,.27,-1.79,1.79,roof,20.64,steel,true);
  for (let i=-6;i<=6;i++)bar(.028,.05,i*.27-.02,i*.27+.02,roof,20.64,dark);
  for (const side of [-1,1]) {
    const center=side*2.045;
    bar(0,w,center-.22,center+.22,roof,roof+.65,0x816652,true);
    bar(0,w,center-.24,center+.24,roof+.65,roof+.68,0xa58564);
    bar(.045,w-.045,center-.165,center+.165,roof+.68,roof+.69,0x555137);
    for (let i=0;i<27;i++) {
      const s=.14+i*.2, z=center+.09*Math.sin(5*i);
      const a=p(s-.06,roof+.69,z), b=p(s+.05,roof+.69,z);
      const tip=p(s+.067*Math.sin(i),roof+.94+.08*Math.cos(i*4),z+side*.093);
      face(a,b,tip,tip,i%2?0x868046:0xa59450);
      const tip2=p(s-.07,roof+1.04+.12*Math.sin(i),z-side*.08);
      face(a,p(s,roof+.69,z+side*.08),tip2,tip2,i%3?0x848044:0x6e763d);
    }
  }
}

// 동쪽 굽이의 판석 옹벽과 수평 금속 난간. 한 꼭짓점의 두 단면이
// 높이와 이등분선을 공유해 곡선의 안팎과 벽 위 손잡이가 모두 이어진다.
function riverWall(rows,line,solid,face) {
  const colors=[0x969189,0xaca49a,0xa29c94,0x8b8782,0x99938a,0xb4aca1];
  const spans=rows.slice(1).map((end,i)=>line(rows[i],end));
  const joints=rows.map((row,i)=>{
    const a=spans[max(0,i-1)].axis, b=spans[min(i,spans.length-1)].axis;
    const d=1+a.u*b.u+a.v*b.v;
    return [-(a.v+b.v)/d,(a.u+b.u)/d];
  });
  for (const [i,{w,p,bar,axis}] of spans.entries()) {
    const first=i===0, last=i===spans.length-1;
    const y=rows[i][2]+(first ? .35 : 1.44), h=rows[i+1][2]+(last ? .35 : 1.44);
    function q(s,k,d) {
      const l=s/w, a=joints[i], b=joints[i+1], [x,t,z]=p(s,y+(h-y)*l+k);
      return [x+d*(a[0]+(b[0]-a[0])*l),t,z+d*(a[1]+(b[1]-a[1])*l)];
    }
    const strip=(s,t,k,u,d,c)=>face(q(s,k,d),q(s,u,d),q(t,u,d),q(t,k,d),c);
    const lid=(v,l,r,c)=>face(q(0,v,l),q(0,v,r),q(w,v,r),q(w,v,l),c);
    strip(0,w,-2.15,0,0,0x5b5850);
    strip(0,w,-2.15,0,.51,0x867e72);
    for (let j=0;j<4;j++) {
      const n=ceil(w/(1.03+.09*((i+j)%4))), stagger=j%2*.44;
      for (let k=0;k<n+stagger;k++) {
        const s=max(0,(k-stagger)*w/n)+.011, t=min(w,(k+1-stagger)*w/n)-.011;
        const low=-.415*(j+1)+.018, high=-.415*j, d=-.025-(i+j+k)%3*.007;
        strip(s,t,low,high,d,colors[(i*3+k*7+j*5)%6]);
        if(j>0)face(q(s,high,d),q(s,high+.006,0),q(t,high+.006,0),q(t,high,d),0xbdb4a8);
      }
    }
    if(first||last) {
      const s=first?0:w;
      face(q(s,-2.15,0),q(s,-2.15,.51),q(s,.11,.51),q(s,.11,0),0x999488);
    }
    strip(0,w,0,.11,-.04,0xc0bcb5);
    strip(0,w,0,.11,.55,0xaaa69c);
    lid(.11,-.04,.55,0xccc5b8);
    for (const v of [.33,.57,.81,1.1]) {
      const t=v===1.1 ? .074 : .036;
      strip(0,w,v,v+t,.166,0xb3b4b2);
      lid(v+t,.166,.166+t,trim);
      strip(0,w,v,v+t,.166+t,0x858c89);
    }
    const count=ceil(w/1.85);
    for (let j=0;j<count+Number(last);j++) {
      const s=j*w/count,base=y+(h-y)*s/w+.11;
      bar(s-.04,s+.04,.16,.24,base,base+1.03,0x929593);
    }
    const base=(s,d)=>{const [x,,z]=q(s,0,d);return [x,z];};
    const guard=solid([base(0,-.04),base(w,-.04),base(w,.55),base(0,.55)],
      min(rows[i][2],rows[i+1][2])-.4,max(y,h)+1.174);
    railSlope(guard,at(axis,0,0),at(axis,w,0),y,h);
  }
}

// 항공사진에서 수관이 이어지나 청크 수목은 드문 숲 서쪽 띠만 채운다.
function tree(m,point,[x,z,H],y,i) {
  const { sin,cos,PI }=Math;
  const tones=[0x455e35,0x4d643b,0x58713d,0x657b4a,0x758646,0x7b8b50];
  const pt=(a,r,h,u=0,v=0)=>point(x+u+r*cos(a),z+v+r*sin(a),y+h);
  const hull=[];
  for (let j=0;j<6;j++) {
    const a=i+j*PI/3,b=a+PI/3,l=pt(a,.235,-.38);
    m.face(l,pt(a,.14,.61*H),pt(b,.14,.61*H),pt(b,.235,-.38),0x615342);
    hull.push([l[0],l[2]]);
  }
  m.solid(hull,y-.36,y+.61*H);
  for (let k=0;k<4;k++) {
    const a=i*1.3+2.1*k,r=1.21+.078*H;
    const offset=k===3 ? .34 : r*.82;
    const u=cos(a)*offset,v=sin(a)*offset,h=H*(.56+.094*k);
    const branch=H*(.28+.047*k);
    for (let j=0;j<4;j++) {
      const b=j*PI/2,c=b+PI/2;
      m.face(pt(b,.115,branch),pt(b,.077,h,u,v),pt(c,.077,h,u,v),pt(c,.115,branch),0x625844);
    }
    const rim=(j,t)=>{
      const b=j*PI/3+i+k;
      return pt(b,r*(1+.18*sin(i+k+b*2)-.22*t),h+.39*cos(b*3)+(.12*t-.052)*H,u,v);
    };
    const lo=pt(a,-.36,h-.19*H,u,v),hi=pt(a,.34,h+.173*H,u,v);
    for (let j=0;j<6;j++) {
      const b=rim(j,0),c=rim(j+1,0),d=rim(j,1),e=rim(j+1,1);
      m.face(lo,b,c,c,tones[(i+k)%2]);
      m.face(b,d,e,c,tones[1+(i+k)%3]);
      m.face(d,hi,e,e,tones[3+(i+k)%3]);
    }
  }
}
