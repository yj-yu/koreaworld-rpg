import { stationPath } from './metro-path.js';
import { lobbyApproach } from './rail-hubs.js';
import { bends, passage, measure, shift, platformFlight } from './metro-rail.js';
import { structure } from './metro-surface.js';
import { hallFits } from './metro-hall-fits.js';
import { fitBelts } from './metro-escalator.js';

export const vestibule=2;
const {sin,cos,abs,hypot,PI}=Math;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

// Separate fare halls by *entrance*, not just the height of the rails.
// Each row is the line serving the listed exits and the line serving
// the remainder. Sources and estimated splits: docs/metro-platforms.
const halls={
  konkuk:['2','7',[1,2,5,6]],
  nowon:['4','7',[1,2,9,10]],
  dangsan:['2','9',[1,2,3,4,5,6]],
  'ov-069':['2','7',[1,2,3,4,5,6,7,8]],
  'ov-111':['4','9',[1,2,3,4]],
  'ov-028':['1','2',[4,5,6,7]],
  'ov-010':['1','7',[1,3,7,8]],
  gasan:['1','7',[1,10,11]],
  noryangjin:['1','9',[1,2]],
  'ov-033':['1','5',[1]],
  // Estimated splits for shared street pins. Keep AREX below the terminal.
  'ov-031':['1','신림',[1,2,3,4,5]],
  'osm-4860959660':['1','수인분당',[1,2,3]],
  'osm-5919544816':['자기부상','공항',[1]],
  'ov-243':['1','6',[1,6]],
  'osm-355172843':['1','인천2',[1,2,3,4]],
  'osm-355172827':['1','서해',[1,2,3,4]],
  'osm-5909960761':['용인','수인분당',[8,9]],
  'osm-5807729379':['수인분당','인천1',[5,6]],
  'osm-5921531579':['4','서해',[1,2]],
  dmc:['경의중앙','6',[6]],
  'ov-055':['경의중앙','4',[4]],
  'ov-253':['경의중앙','7',[7,8]],
  'osm-355173646':['경의중앙','8',[1,2]],
  'osm-5884250514':['경춘','8',[2]],
  wangsimni:['경의중앙','2',[6,12,13]],
  cheongnyangni:['경의중앙','1',[1,2,3]],
  'seoul-stn':['경의중앙','1',[15]]
};
// These concourses span the tracks. The last flight goes DOWN even
// though the first one goes up. Check both ID and the surface flag to
// avoid applying a mainline layout to an underground namesake.
const overTrack=new Set([
  'osm-368636150','osm-368637544','osm-355172801','osm-7777463060','osm-355172790', // 연천 전곡 동두천 의정부 회룡
  'ov-235','changdong','ov-237','ov-240','ov-244', // 도봉산 창동 녹천 월계 신이문
  'ov-242','hoegi','yongsan','noryangjin','ov-033', // 외대앞 회기 용산 노량진 신길
  'ov-030','ov-028','ov-005','ov-007','ov-008', // 영등포 신도림 구로 개봉 오류동
  'ov-010','osm-6271625486','osm-355172828','osm-355172816','osm-355172817', // 온수 역곡 부천 중동 송내
  'osm-3233869354','osm-355172837','osm-3218977267','osm-355172843','osm-355172830', // 부개 백운 간석 주안 도화
  'osm-355172832','osm-355172834','gasan','ov-003','ov-074', // 제물포 도원 가산디지털단지 독산 금천구청
  'osm-5444366645','osm-355172696','osm-5444507509','osm-353186903','osm-355173126', // 석수 관악 안양 명학 금정
  'osm-355172701','osm-1684912049','osm-4860929585','osm-355172707','osm-4860929592', // 군포 당정 의왕 성균관대 화서
  'osm-4860959660','osm-4954074024','osm-5904958058','osm-355172718','osm-355172716', // 수원 병점 서동탄 오산대 오산
  'osm-3427906855','osm-355172721','osm-5896286361','osm-3406450397','osm-354373659', // 진위 송탄 서정리 평택지제 평택
  'osm-368636186','osm-4744538639','osm-3427906838','osm-368636171','osm-1973709782', // 성환 직산 두정 천안 봉명
  'osm-1565727595','osm-5803833316','osm-4699450803','osm-4643555327','osm-5442183525', // 문산 금릉 운정 야당 탄현
  'osm-368636257','osm-2240495169','osm-2090733293','osm-2090733292','osm-5937907125', // 일산 풍산 백마 곡산 대곡
  'osm-5448527919','osm-5442185227','osm-5448526340','ov-082','dmc', // 능곡 행신 강매 수색 디지털미디어시티
  'sinchon-rail','seoul-stn','ov-106','ov-143','wangsimni', // 경의선신촌 서울역 서빙고 응봉 왕십리
  'cheongnyangni','ov-255','ov-257','osm-5446010327','osm-5446020616', // 청량리 망우 양원 도농 덕소
  'osm-5890164170','osm-5889529461','osm-5889532068','osm-1169237755','osm-368636728', // 양수 아신 양평 원덕 용문
  'osm-368637884','osm-6586939086','osm-5911861706','osm-5338792760','osm-5727672637', // 지평 한대앞 안산 신길온천 오이도
]);
export function hallLine(station,line) {
  const pair=halls[station.id];
  if(!pair) return station.lines?.[0];
  return structure(station,line) ? pair[0] : pair[1];
}
export function entryLine(station,ref,pin) {
  const pair=halls[station.id];
  if(station.id==='ov-031' && pin && !pin[3]) return '신림';
  // Cheongnyangni repeats numbers 1 to 3 at two different entrances.
  // The mainline set is east of the station pin. Compare raw longitude
  // so a local map shift or a sidewalk adjustment cannot swap halls.
  if(station.id==='cheongnyangni' && pin && pin[1]<station.lon) return '1';
  if(pair) return pair[2].includes(Number(ref))?pair[0]:pair[1];
  return station.lines?.[0];
}
function approach(station,line) {
  const kind=structure(station,line);
  if(!kind) return -1;
  if(kind===2) return station.id==='ov-198' ? 0 : 1;
  return overTrack.has(station.id) ? 1 : 0;
}
export const levelGate=exit=>exit.s.id==='ov-028' && +exit.number===7;
export function entrySlope(exit) {
  const {s,number}=exit;
  // Korail's south gate at Sindorim connects at platform level.
  if(s.intercity) return Math.sign(s.hub.rise);
  if(levelGate(exit)) return 0;
  const mode=approach(s,entryLine(s,number,exit.pin));
  return !mode && s.site?.rise ? 1 : mode;
}

export function stationAccess(station,dock,exits,room,surfaceAt) {
  // The datum sits 5.1 m above the common floor. Choose that floor
  // once for all entrances, including stations spanning the tracks.
  const slope=entrySlope(exits[0]);
  let datum=room?.origin.y;
  if(datum==null) {
    const lips=exits.map(e=>e.y ?? surfaceAt(e.x,e.z));
    if(station.intercity) datum=lips[0]+5.1+station.hub.rise;
    else if(slope<0) datum=Math.min(...lips)-(station.id==='konkuk'?5.1:0);
    else if(slope===0) datum=5.1+(station.id==='ov-028'?dock.y:Math.min(...lips));
    else if(dock.elevated) datum=Math.max(...lips)+9.6;
    else datum=Math.max(dock.y+5.2,Math.max(...lips)+4.5)+5.1;
  }
  if(!room && slope>0 && station.site?.rise) datum=Math.max(datum,Math.max(...exits.map(e=>e.y ?? surfaceAt(e.x,e.z)))+5.1+station.site.rise);
  const direct=levelGate(exits[0]);
  const depth=station.intercity ? station.hub.depth : Math.max(13,Math.min(23,exits.length*1.55));
  const span=direct ? 9 : 1.3+(room?.depth ?? depth);
  // Fold the stairs back on a flat landing. The hall then sits at the
  // tracks, rather than the length of two flights away from the exits.
  const climb=(dock.y-(datum-5.1))/2;
  const extraLanding=station.lines.length>5?6.8:station.lines.length>3?3.4:0;
  return stationPath(12,0,{datum,span,bottom:5.1-climb,approach:slope,extraLanding,levelGate:direct});
}

// A rectangular public floor with numbered openings on all four walls. Keep street pins in world space and project the landings
// along the railway, independently of which entrance is used first.
export function concourse(exits,surfaceAt,path,dock,fit) {
  // A few halls are shorter or stand a little farther along the platform,
  // where the street stairs would otherwise come down inside them.
  const {s:station,number,pin}=exits[0];
  fit ??= !path.levelGate && hallFits[station.id+'/'+entryLine(station,number,pin)];
  const up=path.approach>=0;
  const lips=exits.map(exit=>{
    const p=shift(exit,0,-2.6*exit.scale);
    p.y=exit.y ?? surfaceAt(p.x,p.z);
    return p;
  });
  const {top}=platformFlight(path,path.datum,dock);
  // A return flight only fits when there is a full storey between
  // the hall and the platform. Shallow approaches continue straight.
  const straight=abs(top.y-dock.y)<2;
  // Offset the level entrance at Sindorim along the platform so its
  // roof clears the road bridge without adding steps at gate 7.
  const origin=straight ? shift(top,path.levelGate?-5:0,-path.platform-(path.levelGate?0:4))
    : shift({...top,yaw:dock.yaw+PI},4.9,-path.platform);
  // A change in stair layout moves the landing. Never copy its shift to
  // the other layout. Some halls have a second fit for this case.
  if(fit && !!fit[3]!==straight) fit=fit[4];
  if(fit) Object.assign(origin,shift(origin,fit[1],fit[2]));
  origin.y=path.datum;
  const depth=path.gate-path.hall-1.3;
  const mouths=exits.map((exit,i)=>{
    const lip=lips[i],foot=shift(lip,0,path.hall);
    const dx=foot.x-origin.x,dz=foot.z-origin.z;
    const along=dx*cos(origin.yaw)-dz*sin(origin.yaw);
    const across=dx*sin(origin.yaw)+dz*cos(origin.yaw)-path.hall;
    return {exit,lip,foot,along,across,up,slope:entrySlope(exit)};
  });
  // The hall sits wherever the platform stairs land, so an exit can be on
  // any side of it. A rear door also needs a bay clear of the office.
  const rear=!path.levelGate && mouths.some(m=>m.across>depth);
  const half=path.levelGate ? 6 : fit?.[0] || Math.max(rear?rearDoor+rearOffice+.2:12,
    Math.min(up && dock.id==='konkuk'?54:82,Math.max(...mouths.map(m=>abs(m.along)))*.74),
    2.4*mouths.length+2);
  const walks=placeDoors({origin,half,mouths,depth},path);
  return {origin,half,mouths,depth,up,walks,straight};
}

// Numbers of the four walls: ends -1 and 1, front 0, rear 2. The gates and
// the paid passage stand in the middle of the rear wall.
export const rearDoor=6.6;
const rearOffice=6.9, doorPitch=4.4, neck=4.55;
const loop=3.4;
const doorTurn=(from,to)=>abs(Math.atan2(sin(to-from),cos(to-from)));

// Whether a passage at p would cut through the hall or the paid landing.
function insideHall({origin,half,depth},{hall,landing}) {
  const back=hall+depth;
  return p=>{
    if(abs(p.y-origin.y+5.1)>3.4) return false;
    const dx=p.x-origin.x,dz=p.z-origin.z;
    const x=abs(dx*cos(origin.yaw)-dz*sin(origin.yaw)),z=dx*sin(origin.yaw)+dz*cos(origin.yaw);
    return z>hall-1 && z<back+1 && x<half+1 || x<neck+1.7 && z>=back && z<landing+3;
  };
}

// Give each exit a door on the wall that faces it. Compare the walks to all
// four walls. Never run a passage through the hall to a door on its far side.
function placeDoors(room,path) {
  const {half,depth,mouths}=room, {hall}=path;
  const back=hall+depth;
  const limit=side=>half-(side>0?rearOffice:4);
  const inside=insideHall(room,path);
  function cost(m,door) {
    const {points,length}=measure(flightRoute(path,room,{...m,...door}));
    let turn=0,hit=0;
    for(let i=1;i<points.length;i++) {
      turn+=doorTurn(points[i-1].yaw,points[i].yaw);
      if(length-points[i].d>3.6 && inside(points[i])) hit++;
    }
    // Past a right angle and a half the walk starts to feel like a loop.
    const cost=length+9*turn+(hit?400+hit:0)+(turn>loop?80*(turn-loop):0);
    return {cost,length,turn,hit};
  }
  // Every opening the four walls have room for.
  const doors=[];
  const ends=Math.floor(depth/4.6);
  for(const side of [-1,1]) for(let i=0;i<ends;i++)
    doors.push({side,x:side*half,z:hall+2.5+(depth-5.6)*(ends===1?.5:i/(ends-1))});
  const row=(side,from,to,z)=>{
    const n=Math.floor((to-from+.001)/doorPitch);
    for(let i=0;i<=n;i++) doors.push({side,x:n?from+(to-from)*i/n:(from+to)/2,z});
  };
  row(0,-half+3,half-3,hall);
  if(!path.levelGate) {
    if(limit(-1)>=rearDoor) row(2,-limit(-1),-rearDoor,back);
    if(limit(1)>=rearDoor) row(2,rearDoor,limit(1),back);
  }
  // Trace the walk to the nine nearest openings of each wall. Farther ones on
  // that wall only add the extra distance along it.
  const costs=mouths.map(m=>{
    const out=[];
    for(const side of [-1,1,0,2]) {
      const near=doors.map((d,i)=>[i,d.side!==side?Infinity:abs(side%2?d.z-m.across-hall:d.x-m.along)])
        .filter(p=>p[1]<Infinity).sort((a,b)=>a[1]-b[1]);
      near.forEach(([i,gap],n)=>{
        const base=near[Math.min(n,8)];
        out[i]=n<9?cost(m,doors[i]).cost:out[base[0]]+1.5*(gap-base[1]);
      });
    }
    return out;
  });
  // Start with the exits that lose most by missing their best door, then
  // let two exits trade while that shortens the walk or uncrosses passages.
  const taken=new Map(), order=mouths.map((m,i)=>{
    const [a,b]=costs[i].slice().sort((a,b)=>a-b);
    return [i,(b ?? a)-a];
  }).sort((a,b)=>b[1]-a[1]);
  const pick=mouths.map(()=>-1);
  for(const [i] of order) {
    let best=-1;
    costs[i].forEach((c,j)=>{ if(!taken.has(j) && (best<0 || c<costs[i][best])) best=j; });
    pick[i]=best;
    taken.set(best,i);
  }
  for(let pass=0,moved=true;moved && pass<12;pass++) {
    moved=false;
    for(let i=0;i<pick.length;i++) for(let j=0;j<doors.length;j++) {
      const k=taken.get(j), old=pick[i];
      if(k===i) continue;
      const gain=costs[i][old]-costs[i][j]+(k==null?0:costs[k][j]-costs[k][old]);
      if(gain<.01) continue;
      taken.set(j,i); pick[i]=j;
      if(k==null) taken.delete(old);
      else { taken.set(old,k); pick[k]=old; }
      moved=true;
    }
  }
  mouths.forEach((m,i)=>Object.assign(m,doors[pick[i]]));
  return pick.map((j,i)=>cost(mouths[i],doors[j]));
}

// Straight flights, then a level landing to the nearest numbered doorway.
// Short tangent sections keep turns out of the treads and avoid loopbacks.
function flightRoute(path,room,mouth) {
  const {lip,x,z,side}=mouth;
  const end=shift(room.origin,x,z);
  end.y=room.origin.y-5.1;
  end.yaw-=side*PI/2; // A rear door (2) faces back into the hall.
  if(mouth.exit.s.intercity) return lobbyApproach(lip,end);
  const points=[{...lip}], rise=end.y-lip.y;
  // The first flight continues the geometry visible from the sidewalk.
  const first=mouth.slope>0?2.25:mouth.slope<0?-2.55:0;
  const remaining=mouth.slope?rise-first:0;
  const flights=mouth.slope?1+Math.ceil(abs(remaining)/2.65):0;
  const count=flights>1?Math.ceil(abs(remaining)/(flights-1)/.17):0;
  // Climb the first flight on the surveyed entrance bearing. Turn on
  // the landing, then use the straight run towards the hall for the
  // remaining flights. Never turn on a tread or double back into a wall.
  function flight(j) {
    const steps=j?count:Math.ceil(abs(first)/.17);
    for(let i=0;i<steps;i++) {
      const p=shift(points.at(-1),0,.30*(j || !mouth.up ? 1 : mouth.exit.scale));
      p.y=lip.y+(j ? first+remaining*(j-1+(i+1)/count)/(flights-1) : first*(i+1)/steps);
      p.step=true;
      points.push(p);
    }
  }
  if(flights) flight(0);
  else points.push(shift(lip,0,5.2*mouth.exit.scale));
  const b=shift(end,0,-vestibule);
  const run=(flights-1)*count*.30+Math.max(0,flights-2)*1.65;
  const radius=2.1;
  const a=points.at(-1);
  const join=bends(a,b,radius,true);
  // Where a road starts beside the entrance, finish climbing on the
  // pavement before the first turn across traffic.
  const exit=mouth.exit, straight=exit.s.site?.straight?.includes(exit.s.exits.indexOf(exit.pin));
  if(!straight && run && join.straight>run+1.65) {
    const arc=(c,r,yaw,len)=>{
      const n=Math.ceil(len/.45);
      for(let i=1;i<=n;i++) points.push(shift({...c,y:points.at(-1).y,yaw:yaw+len*i/n/r},-r,0));
    };
    arc(join.c,join.r,a.yaw,join.first);
    points.push(shift(points.at(-1),0,1.65));
    for(let j=1;j<flights;j++) {
      if(j>1) points.push(shift(points.at(-1),0,1.65));
      flight(j);
    }
    const flat=join.straight-run-1.65;
    for(let d=0;d<flat;d+=2)
      points.push(shift(points.at(-1),0,Math.min(2,flat-d)));
    arc(join.e,join.q,join.angle,join.last);
  } else {
    for(let j=1;j<flights;j++) {
      points.push(shift(points.at(-1),0,1.65));
      flight(j);
    }
    points.push(...passage(points.at(-1),b,radius,true).points.slice(1));
  }
  if(!mouth.slope) {
    // Ease residual differences between pavement samples and the common
    // floor across a ramp. Keep both the threshold and vestibule level.
    const total=measure(points).length;
    for(const p of points) p.y=lip.y+rise*clamp((p.d-2)/(total-2),0,1);
  }
  points.push(end);
  return points;
}

// The walk with its escalators. They cut the corner over the landings, so
// keep the flights as they are where that would bring them into the hall.
export function entranceRoute(path,room,mouth) {
  if(mouth.exit.s.intercity) return flightRoute(path,room,mouth);
  const inside=insideHall(room,path);
  return fitBelts(flightRoute(path,room,mouth),inside);
}

export function joinConcourse(path,room) {
  const {hall,frame,floor,width}=path;
  const result={...path,room,
    use(mouth) {
      result.mouth=mouth;
      result.route=entranceRoute(path,room,mouth);
      result.lip=hall-result.route.length;
    },
    frame(z) {
      if(z>=hall) return frame(z);
      const p=result.route.at(z-result.lip);
      return shift(p,0,Math.min(0,z-result.lip));
    },
    floor(z) {
      return z<hall ? result.frame(z).y-room.origin.y : floor(z);
    },
    width(z) {
      if(z>=hall && z<path.gate-1.3) return room.half-.37;
      return width(z);
    }
  };
  result.use(room.mouths[0]);
  return result;
}
