import { clearances, routeGrid, routeHeights } from './rail-clearance-data.js';
import { alignTracks } from './rail-clearance.js';
import { hubPlan } from './rail-hubs.js';
import { RAIL_DATA } from '../journey/rail-data.js';

// The journey planner supplies the eight express stop sequences. Keep
// platform pins separate from its city centroids (notably Gongju, Wonju).
// Station coordinates and Mugunghwa 1153 stop order, 2026-11-01 revision:
// https://k-raildex.com/trains/korail/1153/ and linked station records.
// Reverse service mirrors this stopping pattern for play.
const pins=[
  ['서울','Seoul',37.55456,126.97078],
  ['광명','Gwangmyeong',37.41600,126.88452],
  ['천안아산','Cheonan-Asan',36.79461,127.10453],
  ['오송','Osong',36.62152,127.32879],
  ['대전','Daejeon',36.33212,127.43420],
  ['김천구미','Gimcheon-Gumi',36.11348,128.18099],
  ['동대구','Dongdaegu',35.87763,128.62715],
  ['경주','Gyeongju',35.79877,129.13877],
  ['울산','Ulsan',35.55174,129.13788],
  ['부산','Busan',35.11528,129.03972],
  ['용산','Yongsan',37.52989,126.96478],
  ['공주','Gongju',36.33250,127.09680],
  ['익산','Iksan',35.94072,126.94655],
  ['정읍','Jeongeup',35.57537,126.84275],
  ['광주송정','GwangjuSongjeong',35.13753,126.79149],
  ['나주','Naju',35.01399,126.71721],
  ['목포','Mokpo',34.79116,126.38641],
  ['전주','Jeonju',35.84955,127.16144],
  ['남원','Namwon',35.41079,127.36053],
  ['순천','Suncheon',34.94580,127.50324],
  ['여수엑스포','Yeosu EXPO',34.75315,127.74888],
  ['밀양','Miryang',35.47461,128.77123],
  ['진영','Jinyeong',35.29875,128.77355],
  ['창원중앙','ChangwonJungang',35.24226,128.70148],
  ['창원','Changwon',35.25846,128.60721],
  ['마산','Masan',35.23592,128.57703],
  ['진주','Jinju',35.15038,128.11786],
  ['수서','Suseo',37.48694,127.10194],
  ['동탄','Dongtan',37.20034,127.09569],
  ['평택지제','PyeongtaekJije',37.01882,127.07027],
  ['청량리','Cheongnyangni',37.58054,127.04652],
  ['양평','Yangpyeong',37.49267,127.49186],
  ['만종','Manjong',37.35379,127.89295],
  ['진부','Jinbu',37.64289,128.57388],
  ['강릉','Gangneung',37.76340,128.89886],
  ['원주','Wonju',37.31641,127.92282],
  ['제천','Jecheon',37.12803,128.20434],
  ['영주','Yeongju',36.81002,128.62585],
  ['안동','Andong',36.57437,128.67475],
  ['영등포','Yeongdeungpo',37.51576,126.90741],
  ['수원','Suwon',37.26616,126.99982],
  ['오산','Osan',37.14547,127.06671],
  ['평택','Pyeongtaek',36.99056,127.08550],
  ['성환','Seonghwan',36.91578,127.12701],
  ['천안','Cheonan',36.81024,127.14642],
  ['전의','Jeonui',36.67803,127.20338],
  ['조치원','Jochiwon',36.60132,127.29607],
  ['부강','Bugang',36.53218,127.36604],
  ['신탄진','Sintanjin',36.45051,127.42844],
  ['옥천','Okcheon',36.29787,127.56528],
  ['영동','Yeongdong',36.17218,127.78622],
  ['추풍령','Chupungnyeong',36.21280,127.99627],
  ['김천','Gimcheon',36.12372,128.11432],
  ['구미','Gumi',36.12828,128.33107],
  ['왜관','Waegwan',35.99182,128.40039],
  ['대구','Daegu',35.87638,128.59692],
  ['경산','Gyeongsan',35.81920,128.72760],
  ['남성현','Namseonghyeon',35.70611,128.71856],
  ['청도','Cheongdo',35.63967,128.74621],
  ['삼랑진','Samnangjin',35.39949,128.84339],
  ['물금','Mulgeum',35.30726,128.98432],
  ['구포','Gupo',35.20644,128.99631],
  ['사상','Sasang',35.16230,128.98594],
];
const conventional=[0,39,40,41,42,43,44,45,46,47,48,4,49,50,51,52,53,54,55,6,56,57,58,21,59,60,61,62,9];
const codes=['K1','K2','K3','K4','S1','S2','K5','K6','M1'];
const colours=['#155194','#01757e','#2162a6','#184782','#663466','#884483','#075684','#154071','#b1382c'];
const patterns=[...RAIL_DATA.lines,['mugunghwa','무궁화호 경부선',conventional]];
export const railLines=Object.fromEntries(patterns.map(([key,name,indices],i)=>{
  const id=codes[i],brand=key.split('-')[0];
  // Game speed caps. Short legs still need room to brake before the platform.
  const maxKmh={ktx:1225,srt:1225,mugunghwa:600}[brand];
  return [id,{id,name,brand,maxKmh,color:colours[i],indices}];
}));

export function railNetwork(origin) {
  const stations=pins.map(([name,signEn,lat,lon],i)=>{
    const x=(lon-origin.lon)*origin.kx,z=(origin.lat-lat)*origin.kz;
    const lines=codes.filter(id=>railLines[id].indices.includes(i));
    const hub=hubPlan(i,x,z,name);
    return {id:'rail-'+i,_i:2000+i,intercity:true,name,labelName:name,signEn,lat,lon,hub,x:hub.x,z:hub.z,
      lines,primaryColor:railLines[lines[0]].color,gu:signEn,exits:[],
      underground:i===1 || i===27 || i===28,exitX:hub.front.x,exitZ:hub.front.z,exitYaw:hub.front.yaw};
  });
  const services=codes.map(line=>({line,stops:railLines[line].indices.map(i=>stations[i].id)}));
  return {stations,services,lines:railLines};
}

// Supply a stable terrain grid even if a passenger boards before
// the national streamer starts. The city DEM still has precedence.
let terrain;
export function intercityGround(ground) {
  return (x,z)=>{
    if(!terrain) {
      const heights=new Float32Array(routeGrid.nx*routeGrid.nz);
      for(const row of routeHeights)
        for(let i=1;i<row.length;i++) heights[row[0]+i-1]=row[i]/10;
      terrain={...routeGrid,heights};
    }
    return ground(x,z,terrain);
  };
}

// Sample the same centreline in either direction. Ease the last few
// hundred metres into each station's straight, parallel platform tracks.
export function railAlignment(a,b,line,corridors,plans=clearances) {
  const u=a.id.slice(5),v=b.id.slice(5);
  const data=corridors[u+'-'+v], key=data?u+'-'+v:v+'-'+u;
  const coords=corridors[key],plan=plans[line+'/'+key];
  const nodes=[{...a,d:0}];
  let length=0;
  function append(x,z,kind) {
    const p=nodes.at(-1);
    length+=Math.hypot(x-p.x,z-p.z);
    nodes.push({x,z,kind,d:length});
  }
  for(let i=0;i<coords.length;i+=3) {
    const j=data?i:coords.length-3-i;
    append(coords[j],coords[j+1],coords[j+2]);
  }
  append(b.x,b.z,b.kind);
  // The platforms face distant Gwangmyeong. Join the surveyed tracks
  // before the first city blocks south of Seoul and Yongsan.
  const cityLead=key==='0-1' || key==='10-1';
  const ramp=Math.min(plan?.[0] || 1500,length*.4);
  let j=1;
  return {line,spacing:40,limit:railLines[line].maxKmh/3.6,
    fit:plan && (points=>alignTracks(points,!data,plan)),
    sample(t) {
      const d=t*length;
      while(j<nodes.length-1 && nodes[j].d<d) j++;
      const p=nodes[j-1],q=nodes[j],f=(d-p.d)/(q.d-p.d);
      // A distance-parametrised lead avoids a reversal when a curved
      // approach reaches the platform from behind its station pin.
      const end=t<.5?a:b, along=t<.5?d:d-length;
      const x=end.x+along*Math.cos(end.yaw),z=end.z-along*Math.sin(end.yaw);
      const lead=cityLead && end.id!=='rail-1'?Math.min(600,ramp):ramp;
      const r=Math.min(1,Math.abs(along)/lead),w=r*r*(3-2*r);
      return {x:x+(p.x+f*(q.x-p.x)-x)*w,z:z+(p.z+f*(q.z-p.z)-z)*w,
        kind:f<.5?p.kind:q.kind,y:0,yaw:0};
    }};
}
