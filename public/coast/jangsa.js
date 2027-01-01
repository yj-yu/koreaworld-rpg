// 영덕 장사상륙작전 전승기념관. 영덕군의 전시관 제원은 90 × 30 × 26m다.
// https://stay.yd.go.kr/jangsa/pages/sub.htm?nav_code=jan1585536367
// https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=faac4c66-758e-46ed-9b87-b61e007e53d4
// https://www.yeongnam.com/web/view.php?key=20200606000843132
// https://mobile.newsis.com/view/NISX20220309_0001787308
// © OpenStreetMap contributors. 공개 지도 14/14080/6417과 Esri 51127 항공을 대조했다.
// 선수의 굴곡, 바닷물 위 높이와 부속물은 사진 추정. 좌표는 해안의 붉은 보행교 시작점이다.
import { at, model, lettering } from './steel.js';

const { PI, sin, cos, min, max, abs, hypot, round } = Math;
const grey=0xa6afb4, edge=0x636f78, dark=0x384551, light=0xc9d0d2, zinc=0x89979f;
const black=0x1d2529, glass=0x354c59, ivory=0xe8e9dc, cream=0xdfd7c1;
const start=-99.95, level=6.25, threshold=-38.42, deck=14.4;
const mix=(a,b,t)=>a+(b-a)*t;
const plan=[
  [start,-10.91,2.08],[-92,-7.69,2.08],[-84,-4.55,2.08],[-78,-2.97,2.08],
  [-72,-1.75,2.08],[-62,-.91,2.08],[-55,-.52,2.08],[-51,-.31,3.46],[-45,0,3.46],
  [threshold,0,3.46]
];
const frame=(x,z)=>{
  const f={x,z,u:.80886853,v:-.58798954};
  const [X,Z]=at(f,99.51,10.74);
  return {...f,x:X,z:Z};
};
const rect=(s,t,l,r)=>[[s,l],[t,l],[t,r],[s,r]];

export function samples({x,z}) {
  const f=frame(x,z);
  return [0,.8,1.6].flatMap(d=>[-2.08,0,2.08].map(w=>at(f,start+d,plan[0][1]+w+.4*d)));
}

export function build({THREE,x,z,height}) {
  const m=model(THREE,x,z), f=frame(x,z);
  const p=(s,w,y)=>[f.x+s*f.u-w*f.v,y,f.z+s*f.v+w*f.u];
  function solid(points,a,b,walk=false){
    const part=m.solid(points.map(([s,w])=>at(f,s,w)),a,b);
    if(walk) part.walkableRoof=true;
    return part;
  }
  const box=(s,t,l,r,y,h,c,open=false)=>m.block(f,s,t,l,r,y,h,c,false,l,r,open);
  function plate(points,a,h,b=h,low=min(h,b)-.28) {
    const part=solid(points,low,max(h,b),true);
    if(h!==b){
      part.rise=[a+99.51,h,points[1][0]+99.51,b];
      part.thickness=.28;
    }
    return part;
  }
  const q={p,face:m.face,box,solid,plate};
  timber(q,max(...samples({x,z}).map(a=>height(...a)))+.093);
  hull(q);
  doors(q);
  house(q);
  foundation(q);
  return {...m.finish(),axis:[f.u,f.v],datum:0};
}

// 난간은 한 구간마다 막는다. 수영할 수 있는 상판 아래까지 벽을 내리지 않는다.
function rail({face,p,solid},a,b,y,h,wood=false,guard=true) {
  const dx=b[0]-a[0],dz=b[1]-a[1],L=hypot(dx,dz),u=dx/L,v=dz/L;
  const at=(t,w=0)=>[a[0]+u*t-v*w,a[1]+v*t+u*w];
  const q=(t,w,H)=>p(...at(t,w),mix(y,h,t/L)+H);
  if(guard)solid([at(0,-.068),at(L,-.068),at(L,.068),at(0,.068)],min(h,y)-.04,max(h,y)+1.13);
  const band=(w,l,W,r,c)=>face(q(0,w,l),q(0,W,r),q(L,W,r),q(L,w,l),c);
  const n=max(1,round(L/(wood?1.88:2.54))),step=L/n;
  if(wood){
    band(0,.105,0,.181,0x6e392a);
    for(const w of [-.06,.06])band(w,.953,w,1.04,0x864736);
    band(-.06,1.04,.06,1.04,0xb7704c);
  }else{
    for(const z of [.21,.46,.71,1.07])band(0,z,0,z+(z>1?.067:.039),z>1?light:zinc);
    band(-.04,1.126,.04,1.126,grey);
  }
  for(let j=0;j<n;j++){
    const t=step*j, r=wood?.073:.032, c=wood?0x814232:edge;
    if(wood){
      const count=round(step/.236);
      for(let k=1;k<=count;k++){
        const s=t+k*step/(count+1);
        face(q(s-.041,0,.17),q(s+.041,0,.17),q(s+.041,0,.965),q(s-.041,0,.965),k%3?0x91543e:0x72392b);
      }
      for(const d of [-r,r]){
        face(q(t-r,d,0),q(t+r,d,0),q(t+r,d,1.13),q(t-r,d,1.13),c);
        face(q(t+d,-r,0),q(t+d,r,0),q(t+d,r,1.13),q(t+d,-r,1.13),c);
      }
      // 목재 기둥 아래 철제 받침
      for(const d of [-.082,.082]){
        face(q(t-.09,d,0),q(t+.09,d,0),q(t+.09,d,.069),q(t-.09,d,.069),black);
        face(q(t+d,-.09,0),q(t+d,.09,0),q(t+d,.09,.069),q(t+d,-.09,.069),black);
      }
      face(q(t-r,-r,1.13),q(t+r,-r,1.13),q(t+r,r,1.13),q(t-r,r,1.13),0xb0714f);
    }else{
      face(q(t-r,0,0),q(t+r,0,0),q(t+r,0,1.125),q(t-r,0,1.125),zinc);
      face(q(t,-r,0),q(t,r,0),q(t,r,1.125),q(t,-r,1.125),zinc);
    }
  }
}

function timber(m,land) {
  const {face,p,plate,box}=m;
  const z=s=>mix(land,level,min(1,(s-start)/(-51-start)));
  const plank=[0x8d5441,0x935844,0x965949,0x88513d,0x985b43];
  for(let i=1;i<plan.length;i++){
    const [s,w,r]=plan[i-1],[t,W,R]=plan[i],a=z(s),b=z(t);
    const sides=[[s,w-r],[t,W-R],[t,W+R],[s,w+r]];
    plate(sides,s,a,b);
    const cross=(k,u,h=0)=>p(mix(s,t,k),mix(w,W,k)+u*mix(r,R,k),mix(a,b,k)+h);
    face(cross(0,-1,-.018),cross(1,-1,-.018),cross(1,1,-.018),cross(0,1,-.018),0x53322a);
    face(cross(0,-1,-.28),cross(1,-1,-.28),cross(1,1,-.28),cross(0,1,-.28),dark);
    if(i===1)face(cross(0,-1),cross(0,1),cross(0,1,-.28),cross(0,-1,-.28),0x733928);
    for(const d of [-1,1]){
      face(cross(0,d),cross(1,d),cross(1,d,-.28),cross(0,d,-.28),0x6d3928);
      if(i<plan.length-1)rail(m,[s,w+d*r],[t,W+d*R],a,b,true);
    }
    const n=round((t-s)/.225);
    for(let j=0;j<n;j++){
      const l=(j+.014)/n,h=(j+.986)/n;
      face(cross(l,-1),cross(h,-1),cross(h,1),cross(l,1),plank[(j+i)%5]);
    }
    // 노란 유도띠가 현관 앞에서 오른쪽 출입문으로 꺾인다.
    const line=(u,d)=>p(mix(s,t,u),mix(w,W,u)+d+(s>=-55?1.55:0),mix(a,b,u)+.009);
    face(line(0,-.147),line(1,-.147),line(1,.147),line(0,.147),0xf1ce62);
    if(s===-55)face(line(0,-1.69),line(.064,-1.69),line(.064,-.147),line(0,-.147),0xf1ce62);
    // 수면 위에 드러나는 가로보와 선수 쪽 사재
    if(s>=-78)for(const d of [-1,1]){
      const support=(k,h)=>p(mix(s,t,k),mix(w,W,k)+d*(mix(r,R,k)-.26),h);
      const member=(low,high)=>face(support(0,low),support(1,high),support(1,high+.16),support(0,low+.16),edge);
      member(a-.49,b-.49);
      if(s>=-62){
        member(1.32,1.32);
        member(3.41,3.41);
      }
      if(s>=-51)member(a-.59,2.47);
      if(s===-51)member(a-3.55,b-.49);
      if(s===-62||s===-45){
        const u=w+d*(r-.26);
        box(s-.09,s+.09,u-.09,u+.09,-.23,a-.22,edge,true);
      }
      if(t===threshold){
        const u=W+d*(R-.26);
        for(const y of [1.32,2.47])face(p(t,u,y),p(-35,u,y),p(-35,u,y+.16),p(t,u,y+.16),edge);
      }
    }
    if(t>threshold-.1)continue;
    const l=max(1,round((t-s)/3));
    for(let j=0;j<l;j++){
      const k=(j+.5)/l,S=mix(s,t,k),c=mix(w,W,k),d=mix(r,R,k)-.26,h=z(S)-.22;
      box(S-.095,S+.095,c-d-.13,c+d+.13,h-.19,h,edge,true);
      for(const w of [c-d,c+d])box(S-.09,S+.09,w-.09,w+.09,-.28,h-.18,dark,true);
      if(h>4)box(S-.07,S+.07,c-d,c+d,h-2.54,h-2.4,edge,true);
    }
  }
}

// 선수 가운데 두 칸을 열어 보행교와 유리 현관이 이어진다.
// 각 수평 절단선은 수면 쪽으로 좁아지고 위쪽 선수는 완만하게 올라간다.
const rim=[[-45,0],[-44.32,3.67],[-42.96,6.87],[-40,10.23],[-36.23,12.61],[-32.2,14.12],
  [-27.4,14.88],[-25.6,15],[-18,15],[31,15],[35,14.84],[39,13.87],[42.1,11.94],
  [44.15,8.8],[45,4.5],[45,0]];
const ribs=[
  [-.62,.42,.76],[.67,.52,.826],[1.13,.615,.868],[3.05,.684,.898],
  [level,.755,.937],[8.43,.824,.956],[10.1,.878,.971],[12.54,.935,.986],[deck,1,1]
];
const paint=[0x513532,0x854234,0x91a8a7,0x4a5c6d,0x516172,0x576778,0x61707f,0x6e7e89];
const crest=s=>deck+.122*max(0,-18-s);

function hull(m){
  const {p,face,solid}=m;
  const shell=(i,j,d)=>{
    const [s,r]=rim[i],[h,k,w]=ribs[j],middle=min(31,max(-25.6,s));
    return [mix(middle,s,k),r*d*w,j===8?crest(s):h];
  };
  const point=(...a)=>p(...shell(...a));
  const roof=[];
  for(const d of [-1,1]){
    const half=rim.map(([s,w])=>[s,d*w]);
    roof.push(...(d<0?half:half.slice(1,-1).reverse()));
    for(let i=0;i<rim.length-1;i++){
      for(let j=0;j<ribs.length-1;j++){
        if(i===0&&(j===4||j===5))continue;
        face(point(i,j,d),point(i+1,j,d),point(i+1,j+1,d),point(i,j+1,d),paint[j]);
      }
      const [s,w]=half[i],[t,v]=half[i+1];
      rail(m,[s,w],[t,v],crest(s),crest(t));
      const l=p(s,w,crest(s)),r=p(t,v,crest(t));
      const a=p(s,0,crest(s)),b=p(t,0,crest(t));
      if(!i)face(l,r,b,b,0xb9c0c2);
      else if(i===rim.length-2)continue;
      else face(l,r,b,a,0xb9c0c2);
    }
    // 선수 옆의 어두운 접힘과 연 회색 돌출 문짝
    for(let j=4;j<=5;j++){
      const a=point(1,j,d),b=point(1,j+1,d);
      face(a,b,p(threshold,3.46*d,ribs[j+1][0]),p(threshold,3.46*d,ribs[j][0]),dark);
    }
    const a=p(-40.2,3.53*d,level),b=p(-42.45,3.59*d,10.1);
    const c=p(-47.16,3.77*d,9.37),e=p(-44.88,3.69*d,level);
    face(a,b,c,e,zinc);
    for(let i=0;i<4;i++){
      const line=(r,t)=>p(-40.2-2.25*t-4.68*r,d*(3.56+.19*r+.06*t),level+(3.82-.7*r)*t);
      const h=.09+i*.246;
      face(line(0,h),line(1,h),line(1,h+.034),line(0,h+.034),edge);
    }
    const w=d*3.46;
    solid([[-45,w],[threshold,w],[threshold,d*8.43],[-42.3,d*6.46]],level-.35,10.1);
    face(point(0,6,d),point(1,6,d),p(threshold,w,10.1),p(threshold,0,10.1),edge);
  }
  const fore=roof.filter(([s])=>s<=-18),aft=roof.filter(([s])=>s>=-18);
  const arch=solid(fore,10.1,crest(-45),true);
  arch.rise=[99.51-45,crest(-45),99.51-18,deck];
  solid(aft,-.62,deck,true);
  solid([[threshold,-10.26],[-32.1,-13.7],[-18,-14.4],[-18,14.4],[-32.1,13.7],[threshold,10.26]],-.62,10.1);
  solid(rect(-39.75,threshold,-3.48,3.48),-.62,level-.1);
  hullNames(m,shell);
}

function doors({p,box,face}){
  const front=(s,l,r,a,b,c)=>face(p(s,l,a),p(s,r,a),p(s,r,b),p(s,l,b),c);
  front(threshold,-3.52,3.52,level,10.1,dark);
  for(let i=0;i<8;i++){
    const l=-3.32+i*.83,r=l+.78;
    front(threshold-.04,l,r,level+.12,level+2.27,i%3?glass:0x486471);
    front(threshold-.04,l,r,level+2.38,9.95,0x253743);
    front(threshold-.058,l,r,level+1.18,level+1.28,0xabb6b6);
    front(threshold-.064,l,r,level+.08,level+.22,edge);
    box(threshold-.115,threshold,l-.045,l,level,10.07,zinc,true);
  }
  box(-43.4,threshold,-3.68,3.68,9.916,10.135,edge);
  box(-43.54,-43.35,-3.7,3.7,10.06,10.17,zinc);
  box(threshold-.19,threshold,-.18,.18,level,10.1,black);
  for(const d of [-1,1]){
    const w=1.66*d;
    box(threshold-.14,threshold-.069,w-.026,w+.026,level+.81,level+1.41,ivory);
    box(threshold-.155,threshold-.074,w-.21,w+.21,level+2.56,level+2.73,0x658a7a);
  }
}


// 선체의 실제 양면 문구와 선수의 선명이다. 이곳에서만 쓰는 획을 정점으로 옮긴다.
function letteringStrokes(){
  const ring=[[3,0,7,0,10,3,10,7,7,10,3,10,0,7,0,3,3,0]];
  const chars={
    ㄱ:[[0,0,10,0,10,10]], ㄴ:[[0,0,0,10,10,10]], ㄷ:[[10,0,0,0,0,10,10,10]],
    ㄹ:[[0,0,10,0,10,5,0,5,0,10,10,10]], ㅁ:[[0,0,10,0,10,10,0,10,0,0]],
    ㅂ:[[0,0,0,10,10,10,10,0],[0,5,10,5]], ㅅ:[[6,0,4,5,0,10],[4,5,10,10]],
    ㅇ:ring, ㅈ:[[0,0,10,0],[6,0,4,5,0,10],[4,5,10,10]],
    ㅏ:[[1,0,1,10],[1,5,10,5]], ㅓ:[[9,0,9,10],[0,5,9,5]],
    ㅕ:[[9,0,9,10],[0,3,9,3],[0,7,9,7]], ㅣ:[[6,0,6,10]],
    ㅗ:[[0,10,10,10],[5,0,5,10]], ㅜ:[[0,0,10,0],[5,0,5,10]],
    ㅠ:[[0,0,10,0],[3,0,3,10],[7,0,7,10]], ㅡ:[[0,0,10,0]],
    0:ring, 1:[[1.5,2,5,0,5,10],[1,10,9,10]],
    2:[[.5,2,1.3,.8,3,0,5,0,7.5,0,9,1,9.6,2.3,9,4.25,5,6.85,.5,10,5,10,9.5,10]],4:[[8,10,8,0,0,7,10,7]],7:[[0,0,10,0,4,10]],
    A:[[0,10,5,0,10,10],[2,6.7,8,6.7]], M:[[0,10,0,0,5,6.2,10,0,10,10]],
    N:[[0,10,0,0,10,10,10,0]], U:[[0,0,0,8,2.5,10,7.5,10,10,8,10,0]],
    S:[[9.6,1.2,7,0,2,0,0,1.5,0,3.8,10,6.4,10,8.3,8,10,2,10,0,8.75]],
    '!':[[5,.4,5,7],[5,9.4,5,10]],'.':[[4.8,9.2,5,10]],' ':[]
  };
  const fit=(key,l,t,r,b)=>chars[key].map(line=>line.map((v,i)=>i%2?mix(t,b,v/10):mix(l,r,v/10)));
  chars.ㅎ=[[3,0,7,0],[0,2.2,10,2.2],...fit('ㅇ',.6,4.5,9.4,10)];
  const texts={
    장:'ㅈㅏㅇ',사:'ㅅㅏ',상:'ㅅㅏㅇ',륙:'ㄹㅠㄱ',작:'ㅈㅏㄱ',전:'ㅈㅓㄴ',승:'ㅅㅡㅇ',기:'ㄱㅣ',념:'ㄴㅕㅁ',
    명:'ㅁㅕㅇ',호:'ㅎㅗ',잊:'ㅇㅣㅈ',혀:'ㅎㅕ',진:'ㅈㅣㄴ',영:'ㅇㅕㅇ',웅:'ㅇㅜㅇ',들:'ㄷㅡㄹ',
    아:'ㅇㅏ',학:'ㅎㅏㄱ',도:'ㄷㅗ',병:'ㅂㅕㅇ',이:'ㅇㅣ',여:'ㅇㅕ',문:'ㅁㅜㄴ',산:'ㅅㅏㄴ'
  };
  for(const [key,[a,b,c]] of Object.entries(texts)){
    const ground=c?6:10, low=b==='ㅡ';
    chars[key]='ㅗㅜㅠㅡ'.includes(b)
      ? [...fit(a,1,0,9,low?3.75:ground*.53),...fit(b,0,low?5.3:ground*.78,10,ground)]
      : [...fit(a,0,.25,5.33,ground-.1),...fit(b,6.91,0,10,ground+.05)];
    if(c)chars[key].push(...fit(c,1.32,low?6.88:7.42,8.97,10.46));
  }
  chars.관=[...fit('ㄱ',.3,0,5,3.55),...fit('ㅗ',0,2.65,6,5.52),...fit('ㅏ',7.3,0,10,6.25),...fit('ㄴ',1.3,7.16,9.2,10.35)];
  return chars;
}

function hullNames({p,face,box},shell){
  const strokes=letteringStrokes();
  // 곡면에 띄운 획도 각 높이의 절단선을 따라간다.
  function row(i,y){
    let j=0;
    while(j<7&&ribs[j+1][0]<y)j++;
    const a=shell(i,j,1),b=shell(i,j+1,1),t=(y-a[2])/(b[2]-a[2]);
    return [mix(a[0],b[0],t),mix(a[1],b[1],t)];
  }
  function side(s,d,y) {
    let a=row(0,y);
    for(let j=1;j<=10;j++){
      const b=row(j,y);
      if(s<=b[0])return p(s,d*((s<-28?.079:.038)+mix(a[1],b[1],(s-a[0])/(b[0]-a[0]))),y);
      a=b;
    }
  }
  function paint(d,text,x,y,size,vertical=1,tilt=0) {
    lettering(text,strokes,(u,v)=>side(x+d*u*size,d,y+size*(u*tilt-v*vertical)),face,ivory);
  }
  // 활처럼 굽은 선수의 좌우 이름표는 평면에 얹으면 앞에서 글자가 눌린다.
  // 단면상의 호 길이를 따라가고 긴 획 중간도 꺾어서 선체 밖에 붙인다.
  function name(d,text,center,scale,tall){
    function panel([u,v]) {
      const y=center-v*tall;
      let a=row(0,y),r=7.77+d*u*scale;
      for(let j=1;j<8;j++){
        const b=row(j,y),dx=b[0]-a[0],dw=b[1]-a[1],len=hypot(dx,dw);
        if(r<=len)return p(a[0]+(dx*r-.079*dw)/len,d*(a[1]+(dw*r+.079*dx)/len),y);
        r-=len;
        a=b;
      }
    }
    const half=(a,b)=>[.5*(a[0]+b[0]),.5*(a[1]+b[1])];
    lettering(text,strokes,(u,v)=>[u,v],(a,b,c,e,ink)=>{
      const l=half(a,b),r=half(c,e);
      face(panel(a),panel(l),panel(r),panel(e),ink);
      face(panel(l),panel(b),panel(c),panel(r),ink);
    },ivory);
  }
  for(const d of [-1,1]){
    paint(d,'장사상륙작전 전승기념관',16.82,10.71,.157,1.23);
    name(d,'문산',13.39,.205,.213);
    name(d,'MUNSAN',11.565,.079,.079);
    // 갑판 끝의 고정 철판과 이음선
    for(const s of [-21.89,-12.63,-8.3,-3.89,1.39,13.52,22.42,28.85]){
      const top=crest(s),w=15*d;
      box(s-.169,s+.169,w-.07,w+.07,top-.26,top+.124,edge);
      const strip=(x,r,h,H,c)=>face(side(x-r,d,h),side(x+r,d,h),side(x+r,d,H),side(x-r,d,H),c);
      strip(s,.16,top-1.38,top-.08,0x475866);
      strip(s,.087,top-1.28,top-.31,0x394651);
      if(d>0)strip(s-.036,.041,3.98,top-1.29,0x665e57);
      for(const y of [top-.39,top-.96])strip(s,.073,y,y+.081,0xb4b5ab);
    }
  }
  paint(-1,'작전명 174호...',-5.55,11.38,.118,1.22,.055);
  paint(-1,'잊혀진 영웅들!',-10.87,8.42,.229,1.16,.07);
  paint(1,'아! 학도병들이여...',-10.5,9.54,.173,1.38,.071);
  function number([u,v]){
    const w=u*.1,h=14.026-v*.154,a=row(0,h),b=row(1,h);
    return p(mix(a[0],b[0],abs(w)/b[1])-.057,w,h);
  }
  lettering('120',strokes,(x,y)=>[x,y],(a,b,c,d,ink)=>{
    // 검은 함번은 선명보다 굵다. 각 획을 중심선 기준으로 넓힌다.
    const widen=([x,y],[u,v])=>number([x+.37*(x-u),y+.37*(y-v)]);
    face(widen(a,d),widen(b,c),widen(c,b),widen(d,a),ink);
  },0x10161b);
}

// 3층 노천 갑판, 계단과 계단참, 상부 조타실. 관람용 계단은 양쪽 사진에서 확인되는 구간이다.
function house(m) {
  const {p,box,face,solid}=m;
  const mid=18.08, high=22.14;
  const wall=(a,b,w,h,H,c,top=H)=>{
    box(a,b,-w,w,h,H,c,true);
    solid(rect(a,b,-w,w),h,top);
  };
  const slab=(a,b,w,h,c)=>{
    box(a,b,-w,w,h-.201,h,c);
    // 폭이 다른 계단참의 양끝에 2mm를 겹쳐 월드 좌표 변환 뒤 경계에서 발이 빠지지 않게 한다.
    solid(rect(a-.002,b+.002,-w,w),h-.201,h,true);
  };
  const rimRail=(a,b,h)=>rail(m,a,b,h,h,false,false);
  // 옅은 청색 갑판 도장과 앞쪽 승강기실
  for(const d of [-1,1]){
    box(-13,6.25,d*5.52-2.76,d*5.52+2.76,deck-.04,deck+.015,d===1?0x83b1bd:0x99c6cd);
  }
  wall(-25.65,-18.88,2.72,deck,18.29,light,18.46);
  box(-25.84,-18.65,-2.88,2.88,18.28,18.46,ivory);
  wall(9.74,39.58,7.62,deck,mid-.2,zinc);
  slab(8.9,23.15,11.85,mid,grey);
  slab(23.15,36.52,7.94,mid,light);
  wall(9.6,29.34,6.66,mid,high-.201,light);
  slab(7.98,22.84,11.39,high,grey);
  slab(22.84,29.61,7.28,high,grey);
  slab(29.61,31.85,10.21,high,light);
  wall(10.28,19.13,5.83,high,25.78,light,26);
  box(10.16,19.25,-5.95,5.95,25.78,26,0xd5d7d3);
  slab(36.52,39.88,7.94,mid,grey);
  // 조타실과 두 층의 가로창 및 선미 출입구
  function port(a,b,y,h,c) {
    face(p(...a,y),p(...b,y),p(...b,h),p(...a,h),c);
  }
  const horizontal=(s,w,y,b,h,c)=>port([s,w-b],[s,w+b],y,y+h,c);
  for(const d of [-1,1]){
    const side=(a,s,w,h,H,c)=>port([a,d*w],[s,d*w],h,H,c);
    for(const s of [11.69,14.3,16.97]) {
      const h=high+1.05;
      side(s-.62,s+.62,5.86,h-.09,h+1.07,edge);
      side(s-.52,s+.52,5.89,h,h+.97,glass);
      side(s-.52,s+.52,5.91,h+.71,h+.86,0x617482);
    }
    for(const s of [11,14.5,18.2,21.33,25.7]){
      side(s-.52,s+.52,6.704,mid+1.28,mid+1.98,edge);
      side(s-.41,s+.41,6.727,mid+1.34,mid+1.91,glass);
      side(s-.57,s+.57,7.682,deck+1.01,deck+1.87,glass);
    }
    for(const s of [13.7,21.4,32.65]){
      const w=d*7.71;
      box(s-.86,s+.86,w-.094,w+.094,deck,deck+2.39,edge,true);
      side(s-.68,s+.68,7.82,deck+.1,deck+2.25,dark);
      side(s-.58,s+.58,7.85,deck+1.1,deck+2.07,glass);
    }
    side(36.38,39.49,7.665,deck+.056,mid-.27,glass);
    side(36.38,39.49,7.689,deck+1.55,deck+1.78,dark);
    for(const x of [36.36,37.39,38.43,39.51]){
      const w=7.696*d;
      box(x-.059,x+.059,w-.089,w+.089,deck,mid-.18,dark,true);
    }
    for(const s of [10.33,15.95,21.23,27.73]){
      const w=d*6.837;
      box(s-.041,s+.041,w-.055,w+.055,mid,high-.18,zinc,true);
    }
    for(const s of [13.78,31.66]){
      side(s-1.03,s+.99,7.699,deck+2.72,deck+3.227,edge);
      for(let j=0;j<5;j++){
        const h=deck+2.76+.094*j;
        side(s-.97,s+.947,7.726,h,h+.039,zinc);
      }
    }
    side(-23.1,-21.25,2.755,crest(-21.3),18.21,zinc);
    side(-22.23,-22.14,2.78,crest(-21.3),18.21,dark);
    for(const s of [10.35,16.16,22.44]){
      const w=d*10.83;
      box(s-.12,s+.12,w-.12,w+.12,deck,mid-.18,grey,true);
      box(s-.106,s+.106,w-.106,w+.106,mid,high-.18,grey,true);
    }
    stairs(m,d,10.65,mid,deck,23.15,29.61);
    stairs(m,d,8.8,mid,high,23.15,29.61);
    for(const [l,r,w,h] of [[8.9,23.15,11.8,mid],[7.98,22.84,11.36,high],[22.84,29.6,7.21,high],[29.61,31.85,10.15,high]]){
      rimRail([l,d*w],[r,d*w],h);
    }
    rimRail([22.84,d*7.26],[22.84,d*11.37],high);
    rimRail([23.25,d*7.86],[39.86,d*7.86],mid);
  }
  for(const h of [mid,high]){
    const s=h===mid?8.94:8.01,w=h===mid?11.8:11.35;
    rimRail([s,-w],[s,w],h);
  }
  rimRail([31.8,-10.17],[31.8,10.17],high);
  rimRail([39.83,-7.91],[39.83,7.91],mid);
  horizontal(39.62,0,deck+.073,7.61,mid-deck-.332,glass);
  horizontal(39.65,0,deck+1.47,7.63,.14,edge);
  for(let j=-6;j<=6;j++){
    const w=j*1.252;
    box(39.615,39.75,w-.042,w+.042,deck,mid-.184,dark,true);
  }
  for(const w of [-5.63,-3,0,3,5.63]){
    horizontal(9.65,w,deck+.88,1.164,1.463,edge);
    horizontal(9.623,w,deck+1.03,1.04,1.174,glass);
    box(9.55,9.7,w-.036,w+.036,deck+.98,deck+2.31,grey,true);
    horizontal(29.39,w,mid+.96,.64,1.057,glass);
  }
  for(const w of [-3.93,-2.55,-1.17,.21,1.59,2.97]){
    horizontal(10.235,w,high+1.05,.646,1.051,edge);
    horizontal(10.22,w,high+1.13,.572,.896,glass);
    horizontal(10.19,w,high+1.8,.568,.11,0x6b8192);
    horizontal(19.17,w,high+1.12,.45,.91,glass);
  }
  // 사다리와 지붕의 고정 지지대
  for(const w of [-2.83,-2.22])box(19.22,19.34,w-.031,w+.031,high,26.38,edge,true);
  for(let i=0;i<12;i++){
    const t=high+.19+i*.346;
    box(19.26,19.32,-2.84,-2.21,t,t+.042,zinc,true);
  }
  // 앞을 향한 태극기와 마스트
  ensign(m);
  box(15.4,15.54,-.07,.07,26,32.35,zinc,true);
  box(15.38,15.59,-1.02,1.02,29.14,29.23,edge,true);
  box(-22.48,-22.38,-.06,.06,18.4,23.1,zinc,true);
  for(const d of [-1,1]){
    for(const s of [-24.55,17.88]) {
      const w=1.79*d,y=s<0?18.46:26;
      box(s-.097,s+.097,w-.11,w+.11,y,y+.42,zinc);
      box(s-.24,s+.24,w-.181,w+.181,y+.41,y+.63,dark);
    }
  }
}

function stairs(m,d,c,a,b,s,t){
  const {p,face,plate}=m;
  const l=d*c-.79,r=d*c+.79,n=round(abs(a-b)/.181);
  plate(rect(s,t,l,r),s,a,b);
  for(let i=0;i<n;i++){
    const x=mix(s,t,i/n),X=mix(s,t,(i+1)/n);
    const y=mix(a,b,i/n),Y=mix(a,b,(i+1)/n),h=(y+Y)*.5;
    face(p(x,l,h),p(X,l,h),p(X,r,h),p(x,r,h),i%2?grey:light);
    const z=i===n-1?b:h+(b-a)/n;
    face(p(X,l,h),p(X,l,z),p(X,r,z),p(X,r,h),edge);
  }
  face(p(s,l,a-.28),p(t,l,b-.28),p(t,r,b-.28),p(s,r,a-.28),edge);
  for(const w of [l,r]){
    face(p(s,w,a),p(s,w,a-.31),p(t,w,b-.31),p(t,w,b),zinc);
    rail(m,[s,w],[t,w],a,b,false,false);
  }
}

// 국기의 세로가 1일 때의 네 괘와 태극. 상층 정면 한 곳에만 있다.
function ensign({face,p}){
  const q=(x,y,d=0)=>p(9.56-d,3.59*x,20.039+3.59*y);
  face(q(-.75,-.5),q(.75,-.5),q(.75,.5),q(-.75,.5),0xf5f6f2);
  const v=1/Math.sqrt(13),blue=0x154488,red=0xc92d41;
  for(const a of [-1,1]){
    const half=(i,r,d)=> {
      const x=a*r*(cos(i*PI/16)-(r===.25?0:1)),y=(r===.25?a:-a)*r*sin(i*PI/16);
      return q((3*x+2*y)*v,(3*y-2*x)*v,d);
    };
    for(const r of [.25,.125]){
      const top=r===.25,d=top?.016:.03;
      for(let i=0;i<16;i++){
        const l=half(i,r,d),h=half(i+1,r,d);
        const tip=q(top?0:-3*v*r*a,top?0:2*v*r*a,d);
        face(l,h,tip,tip,a>0?red:blue);
      }
    }
    for(const b of [-1,1]){
      const point=(x,y)=>q((a*3*x-b*2*y)*v,(b*2*x+a*3*y)*v,.011);
      for(let j=0;j<3;j++){
        const split=a<0?b<0&&j===1:b<0||j!==1;
        const x=.375+j/16;
        for(const [s,t] of split?[[-.125,-.01],[.01,.125]]:[[-.125,.125]]){
          face(point(x,s),point(x,t),point(x+1/24,t),point(x+1/24,s),0x171c24);
        }
      }
    }
  }
}

// 영덕군 하부 지지시설 84 × 32m. 항공과 해안 사진에서 수면에 드러난 가장자리만 표현한다.
function foundation({face,p,box,solid}){
  const stone=[0x564a41,0x64584d,0x77695d,0x4d463e];
  function rock(id,s,w,r,H){
    const point=(j,t,h)=>{
      const a=j*PI*.4+sin(id*1.31),u=t*r*(.94+.176*sin(3*id+j));
      return p(s+u*cos(a),w+.801*u*sin(a),h*H);
    };
    const top=p(s+.26*r,w-.18*r,H);
    for(let j=0;j<5;j++){
      const k=(j+1)%5,a=point(j,.78,.724),b=point(k,.78,.724);
      face(point(j,1,-1),point(k,1,-1),b,a,stone[(j+id)%4]);
      face(a,b,top,top,stone[(j+id+1)%4]);
    }
  }
  box(-36,40,-13.04,13.04,-1.2,.36,dark);
  solid(rect(-36,40,-13.04,13.04),-1.2,.36);
  for(const d of [-1,1]){
    for(let i=0;i<16;i++)rock(i,i*4.37-31,d*(13.74+.707*sin(3*i+d)),1.6+.49*cos(13*i+d),.43+.14*sin(i*2));
    for(let i=0;i<5;i++)rock(17+i,d*38.75,4.5*i-9,2+.3*sin(i),.54);
  }
  for(let j=0;j<7;j++)rock(23+j,-46+2.23*sin(3*j),8+j*.94,2.49,1.18+.38*cos(j*1.46));
  solid(rect(-49,-43,7.34,14.51),-.51,1.25);
}
