// Every fare hall in the country with its street exits, as the game lays it out.
import fs from 'node:fs';
import { capitalNetwork } from '../../public/metro/capital-network.js';
import { sampleTri } from '../../src/streamer.js';
import { decodeTerrainOverview, decodeTerrainTile } from '../../src/chunk-format.js';
import { createTimetable, regionalServices } from '../../public/metro/metro-service.js';
import { regionalStations } from '../../public/metro/metro-path.js';
import { METRO_DATA } from '../../public/journey/metro-data.js';
import { railGround } from '../../public/metro/metro-surface.js';
import { concourse, entryLine, hallLine, levelGate, stationAccess } from '../../public/metro/metro-concourse.js';

const read=file=>{ const b=fs.readFileSync(file); return decodeTerrainOverview(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)); };
const {stations,services}=capitalNetwork(JSON.parse(fs.readFileSync('public/data/subway-stations.json')));
const {origin}=JSON.parse(fs.readFileSync('public/chunks/manifest.json'));
const world=(lat,lon)=>({x:(lon-origin.lon)*origin.kx,z:(origin.lat-lat)*origin.kz});
stations.forEach((s,i)=>Object.assign(s,{_i:i},world(s.lat,s.lon)));
const korea=read('public/data/korea-overview.bin'), seoul=read('public/chunks/terrain_overview.bin');
const coarse=(x,z)=>{
  const near=x>=seoul.x0 && z>=seoul.z0 && x<=seoul.x0+(seoul.nx-1)*seoul.cell && z<=seoul.z0+(seoul.nz-1)*seoul.cell;
  const t=near ? seoul : korea;
  return sampleTri(t.heights,t.nx,t.nz,t.x0,t.z0,t.cell,x,z,near?t.cover:undefined);
};
const tiles=new Map();
// Street stairs start from the streamed 10 m terrain, trains from the overview.
export function ground(x,z) {
  const key=Math.floor(x/1000)+'_'+Math.floor(z/1000);
  if(!tiles.has(key)) {
    const file='public/chunks/height_'+key+'.bin';
    const b=fs.existsSync(file) && fs.readFileSync(file);
    tiles.set(key,b && decodeTerrainTile(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),true));
  }
  const t=tiles.get(key);
  return t ? sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover) : coarse(x,z);
}
const table=createTimetable(stations,services,railGround(coarse));
const regional=regionalStations(METRO_DATA,JSON.parse(fs.readFileSync('public/props-ext/regional-metro.json')));
const local=createTimetable(regional,regionalServices(METRO_DATA,regional),coarse);
const {PI}=Math;

// Far exits stand on the coarse overview until their own terrain tile has
// loaded, and terrain surveys move the tracks by a few centimetres. Each state
// lifts every other exit and the platform a little: [exits, platform].
export const lifts=[[0,0],[.3,0],[-.3,0],[0,.25],[0,-.25]];
function hall(s,line,exits,deck) {
  const states=lifts.map(([lift,rise])=>{
    const dock={...deck,y:deck.y+rise};
    const placed=exits.map((e,i)=>i%2?{...e,y:e.y+lift}:e);
    return {placed,dock,path:stationAccess(s,dock,placed,null,ground)};
  });
  return {s,line,exits,deck,path:states[0].path,states,
    plan:(fit,state=0)=>concourse(states[state].placed,ground,states[state].path,states[state].dock,fit)};
}

export function* fareHalls() {
  for(const s of stations) for(const line of new Set(s.lines.map(id=>hallLine(s,id)))) {
    const exits=(s.exits || []).filter(e=>e[4]!==0).map((pin,i)=>{
      const at=world(pin[0],pin[1]),site=s.site?.pins?.[s.exits.indexOf(pin)] || [0,0,0];
      const x=at.x+site[0],z=at.z+site[1];
      return {s,pin,number:pin[3] || i+1,x,y:ground(x,z),z,yaw:pin[2]*PI/180+site[2],scale:pin[4] || 1};
    }).filter(e=>entryLine(s,e.number,e.pin)===line && !levelGate(e));
    const [platform]=table.platforms(s,line);
    if(!exits.length || !platform) continue;
    yield hall(s,line,exits,table.deck(platform));
  }
  // Busan, Daegu, Gwangju and Daejeon share one hall per station.
  for(const s of regional) {
    const line=hallLine(s), exits=s.entries.map(([,x,z,a],i)=>({s,x,y:ground(x,z),z,yaw:a*PI/180,scale:1,number:i+1}));
    const [platform]=local.platforms(s,line);
    if(!platform) continue;
    yield hall(s,line,exits,local.deck(platform));
  }
}
