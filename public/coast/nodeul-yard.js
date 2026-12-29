// 노들스탠드, 잔디마당과 노들스퀘어. 2019년 준공 사진과 층별 안내도 기준.
// https://nodeul.org/about/  https://nodeul.org/floor-guide/
// https://vmspace.com/project/project_view.html?base_seq=OTA4
// https://english.seoul.go.kr/wp-content/uploads/2019/12/nodeulseom-island-1.jpg
// 마당과 개구는 항공사진, 좌석 폭과 단 높이, 외장과 식재 색상은 사진에 맞춘 추정값.
import { at, hidden, lettering } from './steel.js';

export function addYard({ face, block, solid, vertex, triangle, count }, frame, base, paving = {}) {
  const { x, z } = frame;
  // NODEUL_SPEC과 같은 원점. 서가 서편 출구와 중앙 2층 보행교 높이를 각각 사용한다.
  const ground = .24, upper = 6.06;
  const point = (a,b,h) => [x+a*frame.u-b*frame.v, h, z+a*frame.v+b*frame.u];
  const stone = 0xd3cfc4, tile = 0xbcb9b1, shade = 0x858685, iron = 0x434849;
  const box = (l,r,a,b,y,h,c,omit=0) => block(frame,l,r,a,b,y,h,c,false,a,b,false,omit);
  function span(l,r,a,b,y,h,floor=false) {
    const part = solid([at(frame,l,a),at(frame,r,a),at(frame,r,b),at(frame,l,b)],base+y,base+h);
    if (floor) part.walkableRoof = true;
    return part;
  }
  function panel(l,a,r,b,y,h,c) {
    face(point(l,a,y),point(r,b,y),point(r,b,h),point(l,a,h),c);
  }
  function flat(l,r,a,b,h,c) {
    face(point(l,a,h),point(l,b,h),point(r,b,h),point(r,a,h),c);
  }
  function pave(l,r,a,b,h,c=tile,omit=0) {
    box(l,r,a,b,h-.32,h,c,hidden.bottom|omit);
    span(l,r,a,b,h-.32,h,true);
  }

  // 잔디 가장자리의 굴곡은 기존 서편 순환로 안쪽에 맞춘다.
  // 도로와 맞닿는 바깥쪽은 기존 지면을 그대로 쓴다.
  const edge = [[-5,-82],[0,-94],[5,-104],[10,-109],[15,-111],[20,-111.5],
    [25,-111.5],[30,-111],[35,-110],[40,-108],[45,-104],[50,-96],[55,-86],[58,-77]];
  for (let i=1;i<edge.length;i++) {
    const [a,l]=edge[i-1], [b,r]=edge[i];
    face(point(l,a,.045),point(r,b,.045),point(-73,b,.045),point(-73,a,.045),
      i%3===0 ? 0x9ba658 : i%3===1 ? 0x9ba45a : 0x9ea75b);
  }
  const grass = [[-73,-5],[-73,58],...edge.slice().reverse().map(([v,u])=>[u,v])];
  solid(grass.map(p=>at(frame,...p)),base-.04,base+.045).walkableRoof=true;
  // 진입 마당의 돌 띠와 서가 데크. 원래 서가 계단 끝선에 맞춰 폭을 바꾼다.
  pave(-73.47,-73,7.8,56.2,.115,stone);
  pave(-73,-67.5,7.8,56.2,ground,0x9f9e99);
  pave(-67.5,-45.4,12.5,24,ground,0xa6a39a);
  pave(-45.4,-38.48,16.5,24,ground);
  pave(-38.48,-37.5,21.8,24,.16);
  pave(-37.5,-36.5,23,24,.16);
  const benches = [[-27.2,-26.7,29.6,37.4],[-26.7,-20,29.1,29.6],[-20,-19.5,29.6,33]];
  // 2층 슬래브와 계단 아래에는 하늘빛이 덜 닿는다. 움직이지 않는 구조물만
  // 반영해 바닥 색에 구워 둔다. 움직이는 나무와 사람은 기존 그림자를 쓴다.
  {
    const across = [-35.5,-34.25,-31.2,-27.68,-27.2,-26.7,-20,-19.5,-19.03,-17.1,-14.3,-12,-10.8];
    const along = [25.3,28.62,29.1,29.6,33,37.4,37.88,41,43.3,44.5];
    const h = .16, tint = 0x61625f;
    box(across[0],across.at(-1),along[0],along.at(-1),h-.32,h,tint,hidden.bottom|hidden.top);
    span(across[0],across.at(-1),along[0],along.at(-1),h-.32,h,true);
    const first = count();
    function floorVertex(u,v) {
      const edge = Math.min(u+31.2,41-v,-14.3-u);
      const wall = Math.min(u+35.5,-10.8-u,44.5-v);
      const k = Math.min(1,Math.max(0,(edge+3.4)/6.1));
      const seat = benches.some(([l,r,a,b])=>u>=l && u<=r && v>=a && v<=b);
      const light = (seat ? .34 : 1)*(.18+.82*k*k*(3-2*k))*(.5+.5*Math.min(1,wall/1.2));
      return vertex(point(u,v,h),tint,light);
    }
    // 좌판의 양끝 주변만 촘촘히 나눈다. 두 줄의 다음 꼭짓점 중
    // 앞에 있는 쪽을 먼저 써서 긴 변 한가운데에 이음새를 남기지 않는다.
    const outer = [25.3,37.88,41,43.3,44.5];
    let prev, left;
    for (const u of across) {
      const row=u>=-27.68 && u<=-19.03 ? along : outer;
      const right=row.map(v=>floorVertex(u,v));
      if (prev) {
        let i=0, j=0;
        while (i+1<prev.length || j+1<row.length) {
          if (j+1===row.length || prev[i+1]<row[j+1]) {
            triangle(left[i],left[i+1],right[j]);
            i++;
          } else {
            triangle(left[i],right[j+1],right[j]);
            j++;
          }
        }
      }
      prev=row; left=right;
    }
    paving.lower = [first, count()];
  }
  for (let i=0;i<14;i++) {
    const k=8.5+i*3.5;
    flat(-73,-67.5,k,k+.045,.255,shade);
  }
  flat(-72.9,-72.75,7.84,56.16,.255,stone);
  flat(-67.7,-67.57,7.84,56.16,.255,stone);

  for (let i=0;i<11;i++) {
    const k=-67+i*2.2;
    flat(k,k+.032,12.55,23.95,.253,shade);
  }
  for (const k of [13.8,15.95,18.11,20.27,22.43]) flat(-67.5,-45.4,k,k+.032,.253,shade);
  // 2층 난간. 바닥과 기둥 사이를 비워 아래층 출입구도 실제로 통과된다.
  function rail(l,a,r,b,y=upper,h=y,pickets=false) {
    const dx=r-l, dz=b-a, length=Math.hypot(dx,dz);
    const u=-dz*.049/length, v=dx*.049/length;
    const n=Math.ceil(length/1.94);
    for (const off of [.18,1.03]) {
      face(point(l,a,y+off),point(r,b,h+off),point(r,b,h+off+.065),point(l,a,y+off+.065),iron);
    }
    face(point(l+u,a+v,y+1.095),point(r+u,b+v,h+1.095),
      point(r-u,b-v,h+1.095),point(l-u,a-v,y+1.095),0x887667);
    for (let i=0;i<n;i++) {
      const f=i/n, p=l+f*dx, q=a+f*dz, k=y+f*(h-y);
      panel(p-v,q+u,p+v,q-u,k-.13,k+1.06,iron);
      if (!i) panel(p-u,q-v,p+u,q+v,k-.13,k+1.06,iron);
      if (pickets) {
        const x=p+.5*dx/n, z=q+.5*dz/n;
        panel(x-.38*v,z+.38*u,x+.38*v,z-.38*u,k+.22,k+1.04,0x696965);
      }
    }
    const guard=span(Math.min(l,r)-.05,Math.max(l,r)+.05,Math.min(a,b)-.05,Math.max(a,b)+.05,
      Math.min(y,h)-.14,Math.max(y,h)+1.095);
    // 높은 쪽 끝에서 직각으로 마루선을 두면 손잡이의 두 끝과 충돌 높이가 맞는다.
    if (h>y) {
      const [px,pz]=at(frame,r,b), [qx,qz]=at(frame,l,a);
      guard.ridge=[px,pz,px-pz+qz,pz+px-qx,h-y,length,0];
    }
  }

  // 마당에서 올라가는 양쪽 계단은 네 좌석 열마다 넓은 참을 둔다.
  // 선큰 동쪽 벽의 계단은 남향으로 돌려 상부 개구 끝에 맞춘다.
  function steps(start, end, left, right, from, court=false) {
    const run=court ? .34 : .35, rise=(upper-from)/36;
    const rest=(end-start-36*run)/2;
    const edge = i => start+run*i+Math.floor(Math.min(i,35)/12)*rest;
    const p = (s,t,k) => court ? point(t,s,k) : point(s,t,k);
    const segment=(s,t,a,b,y,h) => court ? span(a,b,s,t,y,h,true) : span(s,t,a,b,y,h,true);
    for (let i=0;i<36;i++) {
      const s=edge(i), t=edge(i+1), y=from+i*rise, h=y+rise;
      const floor=court && i>=12 ? h-.39 : -.1;
      face(p(s,left,h),p(s,right,h),p(t,right,h),p(t,left,h),i%2 ? 0xccc8bf : stone);
      face(p(s,left,y),p(s,right,y),p(s,right,h),p(s,left,h),0xaca9a3);
      for (const side of [left,right]) {
        const corner=p(s+run,side,h);
        face(p(s,side,y),p(s,side,h),corner,corner,0xc7c4ba);
      }
      // 양끝 안전색 띠는 계단참의 첫 단과 마지막 단에만 둔다.
      if (i%12===0 || i%12===11) {
        face(p(s+.036,left,h+.012),p(s+.036,right,h+.012),p(s+.11,right,h+.012),
          p(s+.11,left,h+.012),0xd5ae5f);
      }
      segment(s,t,left,right,floor,h);
    }
    // 경사 측판 위만 단 높이에 맞게 잘라 폐쇄된 내부를 줄인다.
    for (let i=0;i<36;i+=12) {
      const s=edge(i), t=s+12*run, next=edge(i+12);
      const a=from+i*rise, b=from+(i+12)*rise, open=court && i>=12;
      const low=open ? a-.24 : -.1, high=open ? b-.24 : -.1;
      for (const side of [left,right]) {
        face(p(s,side,low),p(t,side,high),p(t,side,b),p(s,side,a),stone);
        if (i<24) face(p(t,side,high),p(next,side,high),p(next,side,b),p(t,side,b),stone);
      }
      if (open) {
        face(p(s,left,low),p(t,left,high),p(t,right,high),p(s,right,low),shade);
        if (i<24) face(p(t,left,high),p(next,left,high),p(next,right,high),p(t,right,high),shade);
        if (i===12) face(p(s,left,-.1),p(s,right,-.1),p(s,right,low),p(s,left,low),stone);
      }
    }
    for (const side of [left,right]) {
      const bar = (s,t,y,h) => court ? rail(side,s,side,t,y,h) : rail(s,side,t,side,y,h);
      for (let i=0;i<36;i+=12) {
        const h=from+(i+12)*rise, next=edge(i)+12*run;
        bar(edge(i),next,from+i*rise,h);
        if (i<24) bar(next,edge(i+12),h,h);
      }
    }
    return { edge, rise };
  }
  const { edge: row, rise }=steps(-67.5,-51.2,24,56.2,ground);
  steps(-67.5,-51.2,7.8,12.5,ground);
  for (const v of [43.6,46.2]) for (let i=0;i<36;i+=12) {
    const a=row(i), h=ground+i*rise;
    rail(a,v,a+4.2,v,h,h+12*rise);
    panel(a+4.16,v,a+4.24,v,h+12*rise,h+12*rise+1.08,iron);
  }
  steps(25.5,41,-14.3,-11.4,.16,true);

  // 두 폭의 목제 좌석. 세 디딤판마다 한 열씩, 세로 이음과 앞판 아래의 그늘.
  for (const [a,b,n] of [[26.45,43.25,4],[46.55,53.8,2]]) {
    for (let i=0;i<12;i++) {
      const s=row(i*3), t=s+.7, h=ground+(3*i+3)*rise;
      const front=h-3*rise;
      box(s,t,a,b,front,h,0xb18561,hidden.top|hidden.bottom|hidden.end);
      panel(s-.008,a,s-.008,b,front,front+.095,0x695342);
      for (let j=0;j<n;j++) {
        const l=a+(b-a)*j/n, r=a+(b-a)*(j+1)/n;
        const wood=(i+j)%3===0 ? 0xd1a575 : (i+j)%3===1 ? 0xc49164 : 0xc89b70;
        flat(s,t,l,r,h,wood);
        if (j && n===4) panel(s-.009,l-.015,s-.009,l+.015,front+.095,h,0x674c37);
      }
      span(s,t,a,b,front,h,true);
    }
  }

  // 상부 포장과 하부 천장을 따로 잇고, 개방된 중앙 선큰과 서편 중정을 비운다.
  const beam = upper-.78;
  // The worker sends the vertex ranges for the two stone surfaces and the
  // decking. The renderer needs neither a UV stream nor another mesh.
  paving.levels = [frame.u, frame.v, upper];
  const top = paving.top = [count()];
  function terrace(l,r,a,b,c,deck=false) {
    // 건물 옆 목재 띠와 광장의 회색 포장을 한 높이에서 맞댄다.
    if (deck) {
      top[2] = count();
      for (let i=0;i<8;i++) {
        flat(l,r,a+i*.29,a+(i+1)*.29,upper,i%2 ? 0x7f684f : 0x766047);
      }
      top[3] = count();
    }
    flat(l,r,deck ? a+2.32 : a,b,upper,c);
    flat(l,r,a,b,beam,0xa9a79e);
    span(l,r,a,b,beam,upper,true);
  }
  const pavers = 0x535654;
  terrace(-51.2,-42,7.8,12.5,pavers);
  terrace(-42,-38,7.8,24,0x5b5b55);
  terrace(-38,34,13.28,22,pavers,true);
  terrace(-38,-31.2,22,24,pavers);
  terrace(-51.2,-41.4,24,35.2,0x50524f);
  terrace(-51.2,-41.4,35.2,56.2,0x565753);
  terrace(-41.4,-31.2,24,35.2,0x565854);
  terrace(-41.4,-31.2,35.2,56.2,0x4e514e);
  terrace(-31.2,-11.4,41,56.2,pavers);
  terrace(-11.4,34,22,56.2,0x535552);
  top[1] = count();
  function rim(l,a,r,b,court=false) {
    panel(l,a,r,b,beam,upper,stone);
    rail(l,a,r,b,upper,upper,court);
    if (court) {
      panel(l,a,r,b,upper,upper+.14,0xa0998c);
      panel(l,a,r,b,upper+.56,upper+.596,iron);
    }
  }
  rim(-51.2,7.8,-38,7.8);
  rim(-51.2,12.5,-42,12.5);
  rim(-42,12.5,-42,24);
  rim(-51.2,24,-42,24);
  rim(-38,7.8,-38,13.28);
  rim(-38,13.28,34,13.28);
  rim(34,13.28,34,56.2);
  rim(-51.2,56.2,34,56.2);
  rim(-31.2,22,-11.4,22,true);
  // 각 변은 시작점에 기둥을 세운다. 모서리에 하나씩, 계단 끝에도 하나가 남는다.
  rim(-31.2,41,-31.2,22,true);
  rim(-14.3,41,-31.2,41,true);
  rim(-11.4,22,-11.4,41,true);
  // 4번 입구의 작은 금속 글자. 잔디마당에서 동쪽을 보며 읽는다.
  const letters = {
    G:[[9,2,8,1,3,1,1,3,1,7,3,9,8,9,9,8,9,5,6,5]],
    A:[[1,9,4.5,1,5.5,1,9,9],[3,6,7,6]],
    T:[[1,1,9,1],[5,1,5,9]], E:[[9,1,1,1,1,9,9,9],[1,5,7,5]],
    4:[[8,9,8,1,7,1,1,7,10,7]]
  };
  lettering('GATE4', letters, (u,v)=>point(-42.03,15.45+u*.038,upper-.42-v*.046),face,iron);

  // 선큰의 열린 북쪽 주랑과 나머지 세 변의 외벽. 1층 통행로를 가로막지 않는다.
  function wall(l,r,a,b) {
    box(l,r,a,b,-.52,beam,stone,hidden.top|hidden.bottom);
    span(l,r,a,b,-.52,beam);
  }
  wall(-51.2,-50.9,7.8,12.5);
  wall(-51.2,-35.5,24,56.2);
  wall(-35.5,-10.8,44.5,56.2);
  wall(-10.8,12,25.4,56.2);
  for (const [u,v] of [[-48,12.17],[-41.3,12.17],[-34.7,18.9],[-28.3,18.9],
    [-21.8,18.9],[-15.3,18.9],[14.5,21.46],[23,21.46],[32.1,21.46],
    [23,32.4],[32.1,32.4],[23,43.4],[32.1,43.4],[23,54.4],[32.1,54.4]]) {
    wall(u-.22,u+.22,v-.22,v+.22);
  }
  for (const [u,z,w,n] of [[-56.9,23.95,3.6,3],[-49,23.95,5.2,4],[-42.5,23.95,5.6,4],
    [-33.1,44.45,7.6,5],[-22,44.45,8.4,6],[-6,25.35,12,8]]) {
    panel(u,z,u+w,z,.22,3.47,iron);
    for (let i=0;i<n;i++) {
      const a=u+w*i/n, b=u+w*(i+1)/n;
      panel(a+.045,z-.012,b-.045,z-.012,.32,2.7,i%2 ? 0x455455 : 0x506063);
      panel(a+.045,z-.012,b-.045,z-.012,2.79,3.39,0x657473);
    }
    box(u-.05,u+w+.05,z-.63,z+.05,3.5,3.65,iron);
  }
  for (const v of [12.53,23.97]) {
    for (let i=0;i<9;i++) {
      const u=-66.25+1.75*i;
      panel(u,v,u+.022,v,.25,ground+Math.min(5.2,.25+i*.64),0x959690);
    }
  }
  panel(-55.8,12.55,-52.8,12.55,.25,2.9,0x91918b);
  panel(-54.31,12.563,-54.29,12.563,.25,2.9,iron);
  for (let i=0;i<9;i++) {
    const k=25+i*2;
    panel(-35.46,k,-35.46,k+1.92,.31,3.35,i%3 ? 0x4a5d5d : 0x3e4e50);
  }

  // 선큰의 꺾인 화단과 나무 걸터앉는 턱, 윗광장의 잔디와 억새띠.
  function seat(l,r,a,b,h) {
    box(l,r,a,b,h,h+.36,0x715142,hidden.bottom|hidden.top);
    // 맞은편 좌판의 모서리까지 잇는다.
    const lengthwise = r-l > b-a;
    const start = a + (lengthwise ? -.03 : .03);
    box(l-.03,r+.03,start,b+.03,h+.36,h+.446,0x925d42,hidden.bottom|hidden.top);
    // 네 장의 판재와 틈을 같은 면에 잇는다. 먼 곳에서도 두 면이 겹치지 않는다.
    const plank = (s,t,tone) => lengthwise ? flat(l-.03,r+.03,a+s,a+t,h+.446,tone)
      : flat(l+s,l+t,start,b+.03,h+.446,tone);
    for (let i=0;i<4;i++) {
      const s = -.03+.14*i;
      if (i) plank(s-.012,s,0x51382c);
      plank(s,s+(i===3 ? .14 : .128),i%2 ? 0x986448 : 0xa8704d);
    }
    span(l-.03,r+.03,start,b+.03,h,h+.446,true);
  }
  paving.lower[2] = count();
  // 목재와 맞닿거나 옆 화단에 덮이는 흙벽은 생략한다.
  pave(-26.7,-20,29.6,37.4,.29,0x302a1b,hidden.left|hidden.start|hidden.end);
  pave(-20,-17.45,33,37.4,.29,0x352f20,hidden.start);
  // 돌과 식물의 밑동은 지면 아래에서 시작해 틈을 남기지 않는다.
  for (const [u,v,w] of [[-26,30.5,.51],[-22.5,34,.66],[-19.5,36.1,.49],[-21.2,31.3,.57]]) {
    const foot = [], rim = [];
    for (let i=0;i<4;i++) {
      const a = u+i*Math.PI/2, dx = Math.cos(a), dz = Math.sin(a);
      const x = dx*w, z = dz*w*.71;
      const nx = dx*frame.u-dz*frame.v, nz = dx*frame.v+dz*frame.u;
      foot.push(vertex(point(u+x,v+z,.26),0x635c52,.58,nx,.92,nz));
      rim.push(vertex(point(u+x*.68+.05,v+z*.59,.43+.055*Math.sin(v+i)),
        0x847e74,.91+.13*Math.cos(a),nx,1.7,nz));
    }
    for (let i=0;i<4;i++) {
      const j = (i+1)%4;
      triangle(foot[i],rim[i],rim[j]);
      triangle(foot[i],rim[j],foot[j]);
    }
    triangle(rim[0],rim[3],rim[2]);
    triangle(rim[0],rim[2],rim[1]);
  }
  // 어긋나게 겹친 잎 층이 한 표면을 이룬다. 위쪽은 하늘빛을,
  // 밑동은 흙과 이웃한 잎의 그늘을 받도록 법선과 밝기를 나눈다.
  paving.shrub = count();
  const shrubs=[[-25.65,31.8,.84],[-25.77,33.3,.89],[-24.4,33.8,1.16],
    [-22.45,30.63,.94],[-21.48,32.9,1.17],[-19.15,34.49,.96],[-23.1,35.86,1.05]];
  for (const [u,v,w] of shrubs) {
    const tint = u+v>10 ? 0x24391a : 0x323f1a;
    function layer(a, r, h, light, up) {
      return Array.from({ length:5 }, (_,i) => {
        const angle=u+a+i*2*Math.PI/5, x=Math.cos(angle), z=Math.sin(angle);
        const q=r*w*(1+.109*Math.sin(v+2*i));
        const y=h ? .28+w*(h+.08*Math.sin(v+3*i+a)) : .25;
        return vertex(point(u+q*x,v+q*z*.86,y),tint,light*(1+.17*Math.cos(3*u+i)),
          x*frame.u-z*frame.v,up,x*frame.v+z*frame.u);
      });
    }
    const foot=layer(0,.91,0,.36,.37), rim=layer(-.56,.88,.26,.74,.72);
    const crown=layer(-1.18,.50,.49,1,2.5);
    for (const [a,b] of [[foot,rim],[rim,crown]]) for (let i=0;i<5;i++) {
      const j=(i+1)%5;
      triangle(a[i],b[i],b[j]);
      triangle(a[i],b[j],a[j]);
    }
    for (let i=1;i<4;i++) triangle(crown[0],crown[i+1],crown[i]);
  }
  // 돌 옆의 가느다란 포기풀.
  for (const [u,v] of [[-24.9,30.56],[-22,35.32],[-24.5,36.4],[-18.3,35.9]]) {
    const root = vertex(point(u,v,.277),0x323b19);
    for (let j=0;j<6;j++) {
      const a = 1.81*u+j*Math.PI/3, dx = Math.cos(a), dz = Math.sin(a);
      const r = .25+.11*Math.sin(14*j+v);
      const h = .47+.09*Math.cos(u+2*j);
      const x = u+r*.39*dx, z = v+r*.39*dz;
      const side = i => vertex(point(x+i*dz,z-i*dx,h),0x485824);
      const l=side(.021), b=side(-.021);
      const tip = vertex(point(u+r*dx,v+r*dz,h+.05+.056*dx),0x737a33);
      triangle(root,b,l);
      triangle(l,b,tip);
    }
  }
  paving.lower[3] = count();
  for (const [l,r,a,b] of benches) seat(l,r,a,b,.16);
  flat(-8.6,13,22.5,37.5,upper+.024,0x607140);
  flat(-27,11,45.4,51,upper+.024,0x5b6b3d);
  // 화단의 세 느티나무를 가로수와 함께 그린다. 이곳의 높이는 화단의 흙에서 잰 추정값.
  const trees = [[-24.15,31.8,7.35],[-20.8,35.55,6.7],[-25.45,36.2,5.9]];
  const mats = new Float32Array(16 * trees.length);
  trees.forEach(([u,v,h],i) => {
    const [px,pz] = at(frame,u,v);
    const c = h*Math.cos(2.4*i), s = h*Math.sin(2.4*i);
    mats.set([c,0,-s,0, 0,h,0,0, s,0,c,0, px,base+.28,pz,1],16*i);
    span(u-.096,u+.096,v-.096,v+.096,.26,.28+h*.66);
  });

  // 광장 가장자리의 낮은 화단. 퍼지는 마른 풀은 표시용 색면으로만 둔다.
  for (const [u,v] of [[-42,45.4],[-7,45.4],[8,36]]) {
    const h=upper+.19;
    box(u,u+8,v,v+1.4,upper,h,0x8c6544,hidden.bottom);
    span(u,u+8,v,v+1.4,upper,h,true);
    for (let j=0;j<16;j++) {
      const a=u+.34+.48*j, b=v+.67+.31*Math.sin(j*2.56);
      const k=h+.6+.22*Math.cos(17*j);
      face(point(a-.36,b-.18,h),point(a+.36,b+.18,h),point(a+.56,b+.28,k),
        point(a-.50,b-.25,k-.14),j%3 ? 0xc49f5e : 0xb48f50);
    }
  }
  const [cx,cz] = at(frame,-23,34);
  return { kind:'zelk', mats, bounds:[cx,base+3.8,cz,8], reach:25 };
}
