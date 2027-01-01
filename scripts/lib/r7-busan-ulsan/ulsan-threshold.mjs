// Recess, reflecting pools and public entrance of Ulsan Museum.
// The placement and orientation are those of the shipped hero. Looking
// into the doorway, u increases to the left and v towards the visitor.
import { readFileSync, writeFileSync } from 'node:fs';
import { registerFiles } from '../../watermark-assets.mjs';

export const id = 'ulsan-museum';
const L=Math.hypot(53,27.9), c=53/L, s=27.9/L;
const round=n=>+n.toFixed(4);
const x0=6.16931726813, z0=-20.330715;
export const entrance = {
  c, s, x0,
  grade:.035, lip:-.04,
  // Each triple gives the two ends along the stone face and the
  // reflecting surface relative to the threshold datum.
  pools:[[1.9,10.32,1.45],[10.32,18.63,1.04],[18.63,27.06,.6]],
  pots:[[29.57,1.83],[39.6,1.83],[29.65,4],[39.5,4.48]],
  // Keep this route inside the first row of procedurally parked cars.
  forecourt: [[27.06,0],[27.06,5.05],[30.6,6.45],[42.42,6.45],[42.42,0]],
  lobby: [[27.5,-5],[27.5,0],[41.5,0],[41.5,-5]],
  glass: -4.71,
};

const point=(u,v)=>[round(-25+c*u+s*v),round(-40+s*u-c*v)];
const rect=(a,b,l,r)=>[[a,l],[b,l],[b,r],[a,r]].map(t=>point(...t));
const {grade,lip}=entrance;
const slope=[grade*x0+lip,0,0,-grade];

// x=205660 and z=226220 are within the open entrance. Only the eight
// samples touching the threshold and its approach approximate its crossfall.
// The next row clips the detailed ground below the basins and trims
// the east corner to preserve the grade of neighbouring parking. Never
// build an embankment on the overview terrain or level the hill beyond.
function grades() {
  const n=105, anchor=68+n*24;
  const apron=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,0],[0,1],[1,-1],[1,0]];
  const cut=[[1,-1,-5],[-3,-2,14],[-3,-1,19],[-2,-2,8],[-2,-1,9],[-3,-3,18],[-4,-2,29],[-4,-1,32]];
  return [
    [205,226,anchor,apron.map(([i,j])=>[i+n*j,-3*i]),0,[],[],null],
    [205,226,anchor-n,cut.map(([i,j,h])=>[i+n*(j+1),h]),1,[],[],null,[],1],
  ];
}

export function installMuseum(site) {
  if (site.id!==id || site.ry!==0 || site.r!==96) throw Error('Check Ulsan Museum placement before grading');
  const {glass,forecourt,lobby,pools,pots}=entrance;
  // One outline follows the inner returns up to the closed glass.
  // Raised volumes leave the threshold and projecting window open below.
  const coll=[
    {pts:[[-25,-40], point(27.5,0),point(27.5,glass),point(41.5,glass),point(41.5,0),
      [28,-12.1],[25,34],[21.5,66],[20,81],[-49,66],[-39,25]],h:12.75},
    {pts:rect(27.5,41.5,glass,0),low:4.72,h:12.75},
    {pts:[[13,-22.5],[28.4,-21.5],[21.4,63.5],[6.6,62.5]],low:6.88,h:16.4},
    {pts:[[27.8,-10],[44,-8],[33.5,8.5],[26.8,9]],h:5.6},
    {pts:[[26.8,9],[38.5,9],[31,24],[48,42],[47,45],[25.4,34]],h:3.4},
    {pts:[[-39,25],[-25,-40],[-26.08,-40.23],[-40.08,24.77]],h:13.3},
  ];
  // The raised pool edges and low flower bowls flank the walking lane.
  const plat=[lobby,forecourt].map(P=>({pts:P.map(t=>point(...t)),slope}));
  for(const [a,b,h] of pools) {
    const pts=rect(a,b,.01,8.12);
    // The top of the wall washer is .435 m above the water. Using
    // only the coping lets a half-height step through at the high end.
    coll.push({pts,h:round(h+.435)});
    plat.push({pts,h});
  }
  for(const [u,v] of pots) {
    const [x]=point(u,v);
    coll.push({pts:rect(u-.56,u+.56,v-.56,v+.56),h:round(slope[0]-grade*x+.84)});
  }
  return {...site,coll,viewColl:coll.map((_,i)=>i),plat,walkSlope:true,groundOffset:[x0,z0,-.1]};
}

// Keep the original signs of zero in the shared tables. Plain JSON.stringify
// changes the transforms of unrelated sites when this one is regenerated.
const packed = table => JSON.stringify(table, (_,v) => Object.is(v,-0) ? JSON.rawJSON('-0') : v);
export function museumTables(metadata,terrain) {
  const lm=JSON.parse(metadata), at=JSON.parse(terrain);
  const i=lm.meta.findIndex(e=>e.id===id);
  if(i<0) throw Error('Missing Ulsan Museum');
  lm.meta[i]=installMuseum(lm.meta[i]);
  for (const row of grades()) {
    const prev=at.cfg.pads.find(p=>p[0]===row[0]&&p[1]===row[1]&&p[2]===row[2]);
    if(!prev) at.cfg.pads.push(row);
    else if(JSON.stringify(prev)!==JSON.stringify(row)) throw Error('Check overlapping Ulsan Museum terrain');
  }
  return [packed(lm),packed(at)];
}

export function registerMuseum() {
  const meta='public/data/landmarks-meta.json', atlas='public/data/korea-atlas.json';
  const source=[meta,atlas].map(f=>readFileSync(f,'utf8'));
  const next=museumTables(...source);
  if (source[0]!==next[0]) writeFileSync(meta,next[0]);
  if (source[1]!==next[1]) writeFileSync(atlas,next[1]);
  registerFiles(['public/models/heroes/'+id+'.glb']);
}
