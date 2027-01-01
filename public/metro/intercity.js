import { clearances, routeGrid, routeHeights } from './rail-clearance-data.js';
import { alignTracks } from './rail-clearance.js';
import { hubPlan, intercityPins } from './rail-hubs.js';

// Physical IDs depend on baked tracks and clearances. Journey services
// include additional destinations with no rendered platform of their own.
// Only add a stop when its corridor geometry and hub have been baked.
const patterns=[
  ['K1','ktx','KTX 경부선','#155194',[0,1,2,3,4,5,6,7,8,9]],
  ['K2','ktx','KTX 호남선','#01757e',[10,1,2,3,11,12,13,14,15,16]],
  ['K3','ktx','KTX 전라선','#2162a6',[10,1,2,3,11,12,17,18,19,20]],
  ['K4','ktx','KTX 경전선','#184782',[0,1,2,3,4,5,6,21,22,23,24,25,26]],
  ['S1','srt','SRT 경부선','#663466',[27,28,29,2,3,4,5,6,7,8,9]],
  ['S2','srt','SRT 호남선','#884483',[27,28,29,2,3,11,12,13,14,15,16]],
  ['K5','ktx','KTX 강릉선','#075684',[0,30,31,32,33,34]],
  ['K6','ktx','KTX 중앙선','#154071',[30,31,35,36,37,38]],
  ['M1','mugunghwa','무궁화호 경부선','#b1382c',[0,39,40,41,42,43,44,45,46,47,48,4,49,50,51,52,53,54,55,6,56,57,58,21,59,60,61,62,9]],
];
export const railLines=Object.fromEntries(patterns.map(([id,brand,name,color,indices])=>{
  // Game speed caps. Short legs still need room to brake before the platform.
  const maxKmh={ktx:1225,srt:1225,mugunghwa:600}[brand];
  return [id,{id,name,brand,maxKmh,color,indices}];
}));
const codes=Object.keys(railLines);

export function railNetwork(origin) {
  const stations=intercityPins.map(([name,signEn,lat,lon],i)=>{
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
