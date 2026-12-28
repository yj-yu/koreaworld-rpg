import { terminals } from './rail-plans.js';
import { shift, passage, measure } from './metro-rail.js';

// Station keys refer to intercity.js pins. X/Z are metres to the facade,
// bearing faces into the building. Use a particular urban ID, never a
// name match (e.g. the two Yangpyeongs). See docs/metro-platforms/intercity.md.
// [front X, front Z, degrees, urban ID, hall rise, architectural family]
const fronts=[
  // East face of seoul-station.glb, local Z 100 to 140. The detector
  // precedes the collision plane by half a metre. The hall is over the tracks.
  [46.73,-26.79,-90,'seoul-stn',11.86,'seoul'],
  [-17,-71,67,'osm-2847440772',0,'vault'], // 광명
  [1,84,3,'osm-1278980438',5.1,'arch'], // 천안아산 / 아산
  [-86,186,180,null,5.1,'arch'], // 오송
  [-25,36,-157,'daejeon171',5.1,'bridge'], // 대전
  [-.157,-30.28,-20.46], // 김천구미
  [120,-240,0,'daegu97',7.8,'arc'], // 동대구
  [-2,90,144,null,0,'vault'], // 경주
  [23,67,87,null,0,'truss'], // 울산
  [130,1,71,'busan47',5.1,'truss'], // 부산
  [0,116,-138,'yongsan',7.8,'mall'], // 용산
  [10,28,-108], // 공주
  [12,39,-108,null,5.1,'bridge'], // 익산
  [-33,-2,-123], // 정읍
  [-35,30,180,'gwangju156',5.1,'arch'], // 광주송정
  [5,-43,-49], // 나주
  [0,15,75], // 목포
  [9,-58,120,null,0,'timber'], // 전주
  [87,-48,-110], // 남원
  [-47,-12,150], // 순천
  [6,22,168], // 여수엑스포
  [-9,22,148], // 밀양
  [36,33,151], // 진영
  [-40,-12,124], // 창원중앙
  [-35,120,-127], // 창원
  [20,-10,-130], // 마산
  [-33,-21,20], // 진주
  [39,-26,-35,'ov-191',-5.1,'srt'], // 수서
  [31,-24,-58,'osm-5535381367',-10.2,'srt'], // 동탄
  [-31,27,-174,'osm-3406450397',5.1,'bridge'], // 평택지제
  [55,-21,58,'cheongnyangni',5.1,'mall'], // 청량리
  [-46,5,120,'osm-5889532068',5.1], // 양평
  [28,59,134], // 만종
  [40,9,53], // 진부
  [45,-78,159,null,0,'vault'], // 강릉
  [-81.215,63.173,180], // 원주
  [89.405,-.454,-23], // 제천, 2.6 m inside the three glass doorways
  [-83,-107,113], // 영주
  [32,-25,-87], // 안동
  [-30,-46,33,'ov-030',5.1,'mall'], // 영등포
  [59,17,-90,'osm-4860959660',5.1,'mall'], // 수원
  [-28,-27,90,'osm-355172716',5.1], // 오산
  [20,-93,-52,'osm-354373659',5.1], // 평택
  [6,-38,-88,'osm-368636186',5.1], // 성환
  [-60,-41,80,'osm-368636171',5.1], // 천안
  [37,-23,158], [26,1,-68], [23,30,165], [-1,-14,-78], // 전의 조치원 부강 신탄진
  [36,-24,-76], [9,3,-24], [15,-61,-47], [27,37,138], // 옥천 영동 추풍령 김천
  [9,46,153,null,5.1,'mall'], [51,48,-91], [31,15,-149,'daegu96',5.1,'mall'], // 구미 왜관 대구
  [-14,-22,109], [-15,56,-145], [62,-11,-59], [-25,-2,-3], // 경산 남성현 청도 삼랑진
  [86,21,161], // 물금
  // Gupo faces a raised sidewalk. Its walking plane ends 4 m before the footprint.
  [-6.79,-38.45,51,'busan45'], [-16,-13,2,'busan73'] // 구포 사상
];

// Correct the largest discrepancies between a passenger pin and the
// actual platform group under the station hall (station-halls.json).
const axes={1:[23,-44],2:[4,103],3:[-85,182],6:[151,-187],8:[41,31],
  9:[224,-24],12:[-65,36],14:[-83,17],24:[-66,115],34:[59,-111],
  // Jecheon. Centre the boarding area along the two through tracks in rw_6_3.
  // The third value is an optional local track bearing in radians.
  35:[-61,44],36:[60.508,68.813,-.422089],37:[-82,-124]};
export function hubPlan(i,x,z,name) {
  const [dx,dz,angle,metroId,rise=0,style='local']=fronts[i];
  const [ax,az,trackYaw]=axes[i] || [0,0];
  const plan=terminals[name];
  return {front:{x:x+dx,z:z+dz,yaw:angle*Math.PI/180},metroId,rise,style,plan,trackYaw,
    x:x+ax,z:z+az,half:plan?plan.width/2:40,depth:plan?.depth ?? 30};
}

// Keep the centre bay first for arrivals and map navigation.
export const seoulBays=[0,-10,10,-20,20];
export function railDoors(exit) {
  const bays=exit.s.hub.plan?.doors ?? seoulBays;
  return bays.map((x,i)=>({...exit,...shift(exit,x,0),offset:x,number:i+1,secondary:i>0}));
}
export const lobbyLength=rise=>rise ? 8+Math.abs(rise)*2.35 : 5;

export function railRoom(exits,path,surfaceAt) {
  const exit=exits[0];
  const lip=shift(exit,0,-2.6);
  lip.y=exit.y ?? surfaceAt(exit.x,exit.z);
  const {half,rise}=exit.s.hub;
  const up=rise>=0, depth=path.gate-path.hall-1.3;
  const length=lobbyLength(rise);
  const origin=shift(lip,0,length-path.hall);
  origin.y=path.datum;
  const mouths=exits.map(e=>{
    const x=e.offset ?? 0;
    return {exit:e,lip:shift(lip,x,0),up,x,z:path.hall,side:0,slope:Math.sign(rise)};
  });
  return {origin,half,depth,up,mouths,terminal:true};
}

// A short vestibule, then straight stair flights with level landings.
// The front door and the unpaid floor stay fixed on a platform change.
export function lobbyApproach(lip,end) {
  const rise=end.y-lip.y, count=Math.ceil(Math.abs(rise)/.17);
  const points=[lip,shift(lip,0,1.7)];
  for(let i=1;i<=count;i++) {
    if(i>1 && i%16===1) points.push(shift(points.at(-1),0,1.5));
    const p=shift(points.at(-1),0,.3);
    p.y=lip.y+rise*i/count;
    p.step=true;
    points.push(p);
  }
  points.push(shift(end,0,-2),end);
  return measure(points);
}

export function connectHubs(rail,metro) {
  const byId=new Map(metro.map(s=>[s.id,s]));
  for(const s of rail) {
    const other=byId.get(s.hub.metroId);
    if(!other) continue;
    // Keep station records serializable for map and journey consumers.
    Object.defineProperty(other,'connection',{value:s,configurable:true});
    Object.defineProperty(s,'connection',{value:other,configurable:true});
  }
}

// Reserve a free opening on the public side. Do not count it as another
// street exit or let the exit cycling control choose it.
export function publicDoor(room,path,target) {
  const {half,origin,mouths,depth}=room;
  const options=[];
  for(const side of [-1,1,0]) {
    const limit=side?depth/2:half;
    for(let d=-limit+2.5;d<=limit-2.5;d+=.5) {
      const x=side?side*half:d, z=path.hall+(side?depth/2+d:0);
      // Keep the mainline opening on the tactile cross aisle, clear
      // of the ticket counters, seats and entrance stair.
      if(room.terminal && (!side || Math.abs(d)>.25)) continue;
      if(mouths.some(m=>Math.hypot(m.x-x,m.z-z)<4.4)) continue;
      const a=shift(origin,x,z);
      a.y-=5.1;
      a.yaw+=side?side*Math.PI/2:Math.PI;
      const dx=target.x-a.x,dz=target.z-a.z;
      const score=Math.hypot(dx,dz)+Math.abs(x)*.4+Math.abs(z-path.hall-depth/2)*.3-
        8*Math.cos(Math.atan2(dx,dz)-a.yaw);
      options.push({a,x,z,side,score,target});
    }
  }
  return options.sort((a,b)=>a.score-b.score)[0];
}

export function hubPassage(a,b) {
  const end={...b,yaw:b.yaw+Math.PI};
  const rise=b.y-a.y;
  const run=passage(shift(a,0,3),shift({...end,y:a.y},0,-3),3.1,true);
  const steps=Math.ceil(Math.abs(rise)/.17);
  const landings=Math.floor((steps-1)/16);
  const length=steps*.31+landings*1.5;
  const points=[{...a}];
  if(steps && run.length>=length+2) {
    // Retain the plan of the connecting corridor. Concentrate the level
    // change into real stair flights with a flat rest every 16 treads.
    let d=(run.length-length)/2;
    for(const p of run.points) if(p.d<d-.04) points.push(p);
    points.push(run.at(d));
    for(let i=1;i<=steps;i++) {
      if(i>1 && i%16===1) points.push({...run.at(d+=1.5),y:points.at(-1).y});
      points.push({...run.at(d+=.31),y:a.y+rise*i/steps,step:true});
    }
    for(const p of run.points) if(p.d>d+.04) points.push({...p,y:b.y});
  } else {
    for(const p of run.points) points.push({...p,y:a.y+rise*p.d/(run.length || 1)});
  }
  points.push(end);
  for(const p of points) p.half=1.66;
  return measure(points);
}
