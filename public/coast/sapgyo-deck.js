// 당진 삽교바다공원. 당진시의 200m 전망데크, 충남관광 항공 사진, 2023년 6월 당진시 사진.
// https://www.dangjin.go.kr/prog/tursmCn/tour/sub04_03_01/view.do?cntno=93
// https://tour.chungnam.go.kr/prog/trsrcn/kor/sub02_01_02/view.do?trsrcnNo=46
// https://www.welfarehello.com/community/hometownNews/c9540620-ee39-4648-b60c-67078d3b8a89
// 두 직선과 원형 끝은 © OpenStreetMap contributors, OpenFreeMap z14/13963/6383과
// Esri 51127 항공에 맞췄다. 상판 높이와 폭, 조형물 단면, 기둥 간격과 색은 사진 추정이다.
import { at, model } from './steel.js';

const {sin,cos,PI,min,max,hypot,round,sqrt}=Math;
const timber=0x804831, edge=0x64392b, dark=0x422e29, steel=0x383539, shade=0x28272a;
const concrete=0xc0a791, ash=0x827772, cream=0xdcd9c8;
const width=2.16, radius=10.28, mid=59.28536, far=77.72556;
const bank=(x,z)=>({x,z,u:.2675108472,v:-.9635548488});
const end=([x,z])=>({x,z,u:.6312902403,v:-.7755466669});
const pt=([x,z],y)=>[x,y,z];
const mix=(a,b,t)=>a+(b-a)*t;
const p=(f,s,w,y)=>pt(at(f,s,w),y);
const rectangle=(f,s,t,l,r)=>[at(f,s,l),at(f,t,l),at(f,t,r),at(f,s,r)];
const frame=([x,z],[a,b])=>{
  const length=hypot(a-x,b-z);
  return {x,z,u:(a-x)/length,v:(b-z)/length,length};
};

export function samples({x,z}) {
  const f=bank(x,z);
  return [-.38,1,2.3].flatMap(s=>[-width,0,width].map(w=>at(f,s,w)));
}

export function build({THREE,x,z,height}) {
  const m=model(THREE,x,z), f=bank(x,z);
  const offset=-.82448, across=end(at(f,mid+4.4,offset));
  const dot=f.u*across.u+f.v*across.v, skew=(f.u*across.v-f.v*across.u)/dot;
  const land=max(...samples(f).map(q=>height(...q)))+.083;
  const y=max(3.32,land+.18), first=mid-4.4, cut=sqrt(radius*radius-width*width);
  // 수면(0m) 기준이다. 접속점 지형이 바뀌어도 바다 쪽 기둥과 두 조형물은 함께 서 있다.
  const floor=(points,a,b=a)=>{
    const pad=m.solid(points,min(a,b)-.55,max(a,b));
    pad.walkableRoof=true;
    if(a!==b){
      pad.rise=[-.38,a,first,b];
      pad.thickness=.55;
    }
  };
  const q={...m,y,floor};
  bridge(q,f,-.38,first,land,0,4);
  const plaza=rectangle(f,first,mid+4.4,-4.2,4.2);
  floor(plaza,y);
  m.face(...plaza.map(a=>pt(a,y-.55)),ash);
  planks(q,f,first,mid+4.4,4.2,()=>y,0);
  for(const k of [-1,1]){
    const rim=(s,d=k*4.2)=>at(f,s,d);
    const slot=offset+k*width/dot;
    for(const [a,b] of [[rim(first),rim(mid+4.4)],[rim(first,k*width),rim(first)],[rim(mid+4.4),rim(mid+4.4,slot)]]){
      fascia(q,a,b,y,y);
      fence(q,a,b,y,y);
    }
    for(const s of [mid-3,mid+3]) pile(q,rim(s,k*3),y);
  }
  tunnel(q,f);
  bridge(q,across,0,far-cut,y,skew,5);
  lookout(q,across);
  return {...m.finish(),axis:[f.u,f.v]};
}

// 판자 끝단이 광장의 빗면과 맞닿는다. 마지막 판까지 네 모서리를 공유한다.
function planks({face},f,a,b,w,level,skew) {
  const paints=[0x815344,0x79493b,0x805046,0x784944,0x865349,0x815142];
  const n=round((b-a)/.21);
  function row(t,d=0) {
    return [-w,w].map(v=>{
      const s=mix(a+v*skew,b,t);
      return p(f,s,v,level(s)+d);
    });
  }
  const [l,r]=row(0,-.022),[L,R]=row(1,-.022);
  face(l,r,R,L,dark);
  for(let i=0;i<n;i++){
    const [a,b]=row((i+.018)/n),[c,d]=row((i+.982)/n);
    face(a,b,d,c,paints[(i*7+round(3*sin(i*11)))%6]);
  }
}

function fascia({face},a,b,y,t) {
  const side=(h,H,c)=>face(pt(a,y+h),pt(a,y+H),pt(b,t+H),pt(b,t+h),c);
  side(-.55,-.16,concrete);
  side(-.16,0,edge);
}

function bridge(m,f,a,b,y,skew,spans) {
  const start=d=>a+skew*d, level=s=>mix(y,m.y,(s-a)/(b-a));
  const A=at(f,start(-width),-width),B=at(f,b,-width),C=at(f,b,width),D=at(f,start(width),width);
  // 모서리를 비스듬히 공유하는 두 상판 사이에 부동소수점 틈이 생기지 않게 1mm만 물린다.
  const lead=d=>at(f,start(d)-.001,d);
  m.floor(skew?[lead(-width),B,C,lead(width)]:[A,B,C,D],y,m.y);
  m.face(pt(A,y-.55),pt(B,m.y-.55),pt(C,m.y-.55),pt(D,y-.55),ash);
  if(!skew) fascia(m,A,D,y,y);
  planks(m,f,a,b,width,level,skew);
  for(const d of [-width,width]){
    const h=start(d);
    fascia(m,at(f,h,d),at(f,b,d),y,m.y);
    for(let i=0;i<spans;i++){
      const s=mix(h,b,i/spans), t=mix(h,b,(i+1)/spans);
      fence(m,at(f,s,d),at(f,t,d),level(s),level(t));
    }
  }
  for(let i=1;i<=spans;i++){
    const s=mix(a,b,(i-.4)/spans), top=level(s);
    for(const d of [-1.57,0,1.57]) pile(m,at(f,s,d),top,skew?0x898782:0x484549);
  }
  const n=skew?9:7;
  for(let i=0;i<n;i++){
    const s=mix(a,b,(i+.45)/n);
    lamp(m,at(f,s,width-.12),at(f,s,0),level(s));
  }
}

function pile(m,q,y,color=0x575756) {
  const point=(i,r=.31)=>[q[0]+r*cos(PI*i*.4),q[1]+r*sin(PI*i*.4)];
  for(let i=0;i<5;i++){
    const a=point(i),b=point(i+1);
    m.face(pt(a,-.65),pt(b,-.65),pt(b,y-.54),pt(a,y-.54),color);
  }
}

function fence({face,solid},a,b,y,t,last=false) {
  const f=frame(a,b),n=max(1,round(f.length/1.98)),step=f.length/n;
  const q=(s,w,h)=>p(f,s,w,mix(y,t,s/f.length)+h);
  solid(rectangle(f,0,f.length,-.105,.105),min(y,t)-.08,max(y,t)+1.17);
  function band(w,h,v,k,c) {
    face(q(0,w,h),q(0,v,k),q(f.length,v,k),q(f.length,w,h),c);
  }
  band(0,.094,0,.194,edge);
  band(-.078,1.05,.078,1.05,0xae7952);
  for (const d of [-.078,.078]) band(d,.935,d,1.05,timber);
  for(let i=0;i<n;i++){
    const amount=max(2,round(step/.298));
    for(let j=1;j<=amount;j++){
      const s=(i+j/(amount+1))*step;
      face(q(s-.048,0,.187),q(s+.048,0,.187),q(s+.048,0,.95),q(s-.048,0,.95),j%3?timber:edge);
    }
  }
  for(let i=0;i<n+(last?1:0);i++){
    const s=i*step;
    for(const d of [-.079,.079]){
      face(q(s-.079,d,0),q(s+.079,d,0),q(s+.079,d,1.17),q(s-.079,d,1.17),edge);
      face(q(s+d,-.079,0),q(s+d,.079,0),q(s+d,.079,1.17),q(s+d,-.079,1.17),edge);
    }
    face(q(s-.083,-.083,1.17),q(s-.083,.083,1.17),q(s+.083,.083,1.17),q(s+.083,-.083,1.17),0xb3805a);
  }
}

function lamp({block,face},a,b,y) {
  const f=frame(a,b);
  const box=(s,t,r,h,H,c,open=true)=>block(f,s,t,-r,r,y+h,y+H,c,false,-r,r,open);
  box(-.093,.093,.093,0,2.47,timber);
  box(-.103,.103,.103,1.06,1.39,steel);
  box(-.098,.75,.069,2.44,2.55,shade,false);
  const q=(r,h,i)=>p(f,.592+r*cos(i*PI/3),r*sin(i*PI/3),y+h);
  const bulb=q(0,2.141,0);
  for(let i=0;i<6;i++){
    const l=q(.205,2.158,i),r=q(.205,2.158,i+1);
    face(l,r,q(.103,2.337,i+1),q(.103,2.337,i),shade);
    face(l,r,bulb,bulb,0xa29a8b);
  }
  const cap=i=>q(.103,2.337,i);
  face(cap(0),cap(1),cap(2),cap(3),steel);
  face(cap(3),cap(4),cap(5),cap(0),steel);
  face(p(f,.572,0,y+2.31),p(f,.61,0,y+2.31),p(f,.61,0,y+2.5),p(f,.572,0,y+2.5),shade);
}

// 복어 방주는 양쪽 모두 뚫린 통로다. 입 둘레, 안쪽 벽과 바깥 몸통이 같은 단면을 쓴다.
function tunnel({face,solid,y},f) {
  const q=(s,w,h)=>p(f,mid+s,w,y+h);
  // 높이, 앞뒤 길이의 절반, 좌우 폭의 절반, 입구 반폭
  const rings=[[0,1.77,1.44,.82],[.13,1.94,1.67,.82],[.47,2.08,1.9,.82],
    [1.3,2.13,1.96,.82],[1.61,2.14,1.97,.77],[1.9,2.13,1.97,.59],[2.07,2.1,1.95,.36],
    [2.16,2.08,1.93,0],[2.54,1.99,1.86,0],[2.87,1.8,1.66,0],[3.11,1.49,1.39,0],
    [3.22,1.06,1.01,0],[3.25,.46,.42,0]];
  const n=14, power=x=>Math.sign(x)*Math.abs(x)**.75;
  for(const k of [-1,1]){
    function skin(i,j,d=0) {
      const [h,r,w,g]=rings[i], a=Math.asin((g/w)**(1/.75));
      const angle=mix(a,PI-a,j/n);
      const wave=Math.cos(angle*4)*.148*max(0,1-Math.abs(h-1.61));
      return q(r*power(cos(angle)),k*(w*power(sin(angle))+d),h+wave);
    }
    for(let i=0;i<rings.length-1;i++){
      for(let j=0;j<n;j++) {
        face(skin(i,j),skin(i,j+1),skin(i+1,j+1),skin(i+1,j),i<4?0x50c9bb:0xeeb8c5);
      }
      if(i>=7)continue;
      face(skin(i,0),skin(i,n),skin(i+1,n),skin(i+1,0),0x4a3449);
      for(const j of [0,n]){
        const rim=(r,d)=>{
          const sideways=rings[r][3]/.82;
          const [s,H,z]=skin(r,j,d*sideways),offset=(j===0?1:-1)*.04;
          return [s+f.u*offset,H+d*sqrt(1-sideways*sideways),z+f.v*offset];
        };
        face(skin(i,j),rim(i,0),rim(i+1,0),skin(i+1,j),0x673e82);
        face(rim(i,0),rim(i,.074),rim(i+1,.074),rim(i+1,0),0x824d99);
      }
    }
    const apex=q(0,0,3.26);
    for(let j=0;j<n;j++)face(skin(12,j),skin(12,j+1),apex,apex,0xeeb8c5);
    // 양쪽 측벽으로 입구 앞과 안쪽의 통행 폭을 보존한다.
    const points=[[-2.06,.82],[-1.78,1.4],[-1.12,1.84],[0,1.96],[1.12,1.84],[1.78,1.4],[2.06,.82]];
    solid(points.map(([s,w])=>at(f,mid+s,k*w)),y,y+2.74);
    for(const dir of [-1,1]){
      const port=(i,r)=>{
        const [x,Y,z]=skin(3,n/2+dir*(4+r*.44*cos(i*PI/5)),.05);
        return [x,Y+.09+r*.152*sin(i*PI/5),z];
      };
      const centre=port(0,0);
      for(let i=0;i<10;i++){
        face(port(i,1),port(i+1,1),port(i+1,.72),port(i,.72),0x925695);
        face(port(i,.72),port(i+1,.72),centre,centre,0x242239);
      }
      const eye=(i,r,h)=>q(dir*h,k*.713+r*cos(i*PI/5),2.623+r*sin(i*PI/5));
      for(let i=0;i<10;i++){
        const back=j=>eye(j,.281,1.544),ridge=j=>eye(j,.26,1.947),front=j=>eye(j,.134,2.064),tip=eye(0,0,2.104);
        face(back(i),back(i+1),ridge(i+1),ridge(i),0xe1e7eb);
        face(ridge(i),ridge(i+1),front(i+1),front(i),0xe6edf2);
        face(front(i),front(i+1),tip,tip,0x20212b);
      }
    }
  }
  solid(rectangle(f,mid-1.91,mid+1.91,-1.42,1.42),y+2.095,y+3.24).walkableRoof=true;
}

function lookout(m,f) {
  const {floor,face,y}=m;
  const n=28,arc=PI-Math.asin(width/radius);
  const centre=at(f,far,0);
  const point=(j,r=radius)=>at(f,far+r*cos((j*2/n-1)*arc),r*sin((j*2/n-1)*arc));
  const outline=Array.from({length:n+1},(_,i)=>point(i));
  floor(outline,y);
  const core=pt(centre,y),base=pt(centre,y-.55);
  for(let i=0;i<=n;i++){
    const a=outline[i],b=outline[(i+1)%(n+1)];
    const l=point(i,radius-1.12),r=point((i+1)%(n+1),radius-1.12);
    face(pt(a,y-.55),pt(b,y-.55),base,base,ash);
    face(pt(a,y),pt(b,y),pt(r,y),pt(l,y),i%2?0x8a5943:timber);
    face(pt(l,y),pt(r,y),core,core,i%3?0xb8afa1:0xb2a998);
    if(i===n)continue;
    fascia(m,a,b,y,y);
    fence(m,a,b,y,y,i===n-1);
    if(i%3===2) lamp(m,point(i,radius-.1),centre,y);
    if(!(i%2)) pile(m,point(i,radius-1),y);
  }
  const ring=frame(point(15.6,radius-.274),centre);
  lifebelt(m,ring);
  waves(m,f);
}

function lifebelt({block,face,y},f){
  block(f,-.115,-.034,-.103,.103,y+.06,y+1.33,edge);
  block(f,-.036,-.012,-.19,.19,y+1.076,y+1.34,cream);
  const ring=(i,r,d)=>p(f,d,r*cos(i*PI/8),y+.67+r*sin(i*PI/8));
  for(let i=0;i<16;i++){
    const c=i%4===0?cream:0xdb402f;
    face(ring(i,.34,0),ring(i+1,.34,0),ring(i+1,.265,.069),ring(i,.265,.069),c);
    face(ring(i,.177,0),ring(i+1,.177,0),ring(i+1,.265,.069),ring(i,.265,.069),c);
  }
}

function waves({face,solid,y},f) {
  const q=(s,w,h)=>p(f,far+s,w,y+h);

  function bowl(x,z,r,h) {
    const v=(i,d,t)=>q(x+r*d*cos(i*PI/5),z+r*d*sin(i*PI/5),h*t);
    const top=q(x,z,h);
    const shape=[];
    for(let i=0;i<10;i++){
      const a=v(i,1,1),b=v(i+1,1,1);
      face(v(i,.68,0),v(i,.965,.68),v(i+1,.965,.68),v(i+1,.68,0),0x9c968c);
      face(v(i,.965,.68),a,b,v(i+1,.965,.68),0xb4aea2);
      face(a,b,top,top,0xbfb9ac);
      shape.push([a[0],a[2]]);
    }
    solid(shape,y,y+h).walkableRoof=true;
  }
  for(let i=0;i<8;i++)bowl(3.68*cos(PI*i/4),3.68*sin(PI*i/4),.79,.437);
  bowl(0,0,1.38,.205);
  solid(rectangle(f,far-1,far+1,-.95,.95),y,y+4.4);
  // 바다 쪽으로 휘는 금속판. 서로 다른 곡률, 밝은 절단면과 작은 돌고래 장식을 둔다.
  for(const [j,H] of [5.1,4.58,3.6,3.06].entries()){
    const a=j*PI/2+.68;
    const point=(t,w,d=0)=>{
      const R=.72+.44*t+.25*sin(PI*t)+.23*t*sin(2*PI*t),turn=a+.78*t*t;
      const half=.23-.062*t;
      return q((R+d)*cos(turn)-w*half*sin(turn),(R+d)*sin(turn)+w*half*cos(turn),.19+t*H);
    };
    for(let i=0;i<9;i++){
      const a=i/9,b=(i+1)/9;
      for(const k of [-1,1]){
        face(point(a,-1,k*.048),point(a,1,k*.048),point(b,1,k*.048),point(b,-1,k*.048),k>0?0xbac2c4:0x7d888d);
        face(point(a,k,-.048),point(a,k,.048),point(b,k,.048),point(b,k,-.048),0x525f6a);
      }
      if(i===8)face(point(1,-1,-.048),point(1,1,-.048),point(1,1,.048),point(1,-1,.048),0xc3c8cc);
      if(i<2||i%2||j>0&&i===2)continue;
      const fish=(d,h,w=0)=>point(a+h/H,.08+w,d);
      const nose=fish(.39,.138),tail=fish(.124,.058);
      const back=[fish(.26,.196),fish(.256,.145,.31),fish(.25,.094),fish(.256,.145,-.31)];
      for(let j=0;j<4;j++){
        const u=back[j],v=back[(j+1)%4];
        face(u,v,nose,nose,0x978269);
        face(u,v,tail,tail,0x817269);
      }
      const fin=fish(.157,.199),notch=fish(.079,.047);
      face(back[0],tail,fin,fin,0x786451);
      for(const k of [-1,1]){
        const flipper=fish(.176,.077,k*.51);
        face(back[2+k],back[2],flipper,flipper,0x786451);
        face(fish(.027,.075,k*.54),notch,tail,tail,0x776653);
      }
    }
  }
}
