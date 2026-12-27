import { clearances, routeGrid, routeHeights } from './rail-clearance-data.js';
import { alignTracks } from './rail-clearance.js';
import { hubPlan, stationPins } from './rail-hubs.js';
import { RAIL_DATA } from '../journey/rail-data.js';

// Express services share the journey planner's stop order. Mugunghwa 1153
// follows https://k-raildex.com/trains/korail/1153/ (2026-11-01 revision).
// Reverse service mirrors this stopping pattern for play.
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
  const stations=stationPins.map(([name,signEn,lat,lon],i)=>{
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
