// Metres in the existing building frame, north apron at negative v.
// Rotate the GLB and every physical boundary just once. The registered ry is 0.
import { readFileSync, writeFileSync } from 'node:fs';

export const id='ferry-tongyeong-coastal';
export const plan={
  ry:.267, name:'통영항여객선터미널', floor:.64, peak:23.4,
  approaches:[
    [-21,-16.7,-24.8,.32], [21,-16.7,-24.8,.535],
    [-21, 14.9, 23,.008], [21, 14.9, 23,.30],
  ],
  rows:[-4.8,-2.75,2.85,4.9], banks:[-12.9,-5.05,5.05,12.9],
  posts:[-15,-5,5,15], lines:[-7.65,7.65],
};
const c=Math.cos(plan.ry),s=Math.sin(plan.ry);
const r=x=>Number(x.toFixed(5));
export const local=(u,v)=>[r(c*u+s*v),r(-s*u+c*v)];
const corners=(x0,x1,z0,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(p=>local(...p));

export function hallGeometry() {
  const coll=[],plat=[],viewColl=[];
  function volume(pts,h,low){
    viewColl.push(coll.length);
    coll.push(low==null?{pts,h}:{pts,h,low});
  }
  const box=(a,b,l,v,h,low)=>volume(corners(a,b,l,v),h,low);
  function floor(a,b,l,v,base,dv=0){
    plat.push({pts:corners(a,b,l,v),
      slope:[base,safe(dv*c),0,safe(dv*s)]});
  }
  function safe(x){return +x.toFixed(8);}
  // The former solid central hull becomes two open crossings and one shared hall.
  // Leave the diamond service buildings shut, including the stairs up to the roofs.
  for (const x of [-40,40]) {
    volume([[x-14.2,0],[x,-14.2],[x+14.2,0],[x,14.2]].map(p=>local(...p)),10.1);
  }
  // Include the projecting jambs and keep an 8 cm camera margin at the glazing.
  box(-31.15,-24.55,-16.94,15.14,12.75);
  box(24.55,31.15,-16.94,15.14,12.75);
  box(-31.2,31.2,-14.6,12.8,14.2,6.30);
  floor(-24.8,24.8,-16.7,14.9,plan.floor);
  for (const side of [-1,1]) {
    const edge=side<0?-16.7:14.9, glass=edge-side*2.58;
    const strip=(a,b,v0,v1,top,low)=>box(a,b,Math.min(v0,v1),Math.max(v0,v1),top,low);
    strip(-31.4,31.4,glass-side*.28,edge+side*.35,10.57,3.55);
    strip(-17.4,17.4,glass-side*.25,edge+side*1.63,4.42);
    for(const x of [-21,21]) {
      strip(x-3.85,x-1.61,glass-side*.25,glass+side*.22,4.12);
      strip(x+1.61,x+3.85,glass-side*.25,glass+side*.22,4.12);
      for (const i of [-1,1])
        strip(x+i*3.29-.21,x+i*3.29+.21,glass,edge+side*.2,4.01);
    }
  }
  // Short balustrades separate the traversable slopes from the side drop.
  for (const [u,v,to,h] of plan.approaches) {
    const dv=(h-plan.floor)/(to-v),top=safe(plan.floor-v*dv);
    const a=Math.min(v,to),b=Math.max(v,to);
    floor(u-3.2,u+3.2,a,b,top,dv);
    for(const x of [u-3.08,u+3.08])box(x-.09,x+.09,a,b,1.65);
  }
  for (const x of plan.posts) for (const v of plan.lines)
    box(x-.32,x+.32,v-.32,v+.32,6.75);
  for (const x of plan.banks) for (const v of plan.rows)
    box(x-2.17,x+2.17,v-.41,v+.41,1.69);
  box(-14.25,14.25,-14.25,-10.24,4.41);
  return {coll,viewColl,plat,walkSlope:true};
}

// Grid steps east and south of (127260,302530), in the existing 10 m game
// mesh. Rise in decimetres relative to that node. No sea, land cover or
// off-site road is edited. Both the detailed and fallback grids are tested.
const samples=[
  [-2,-3,3], [1,-3,4], [-4,-2,2], [-3,-2,2], [1,-2,3], [2,-2,3], [0,-1,0],
  [1,-1,2], [2,-1,2], [3,-1,4], [4,-1,6], [1,0,2], [2,0,2], [3,0,4], [4,0,6],
  [1,1,3], [2,1,2], [3,1,2], [4,1,6], [-2,2,-1], [-1,2,-1], [2,2,2],
  [-2,3,-1],
];
export const pad=[127,302,55*105+28,samples.map(([i,j,h])=>[105*j+i,h]),0];

function one(file,field,values){
  const text=readFileSync(file,'utf8');
  const rows=JSON.parse(text)[field].filter(h=>h.id===id);
  if (rows.length!==1) throw Error('Expected one Tongyeong terminal in '+file);
  const row=rows[0], from=JSON.stringify(row), to=JSON.stringify({...row,...values});
  if (!text.includes(from)) throw Error('Review site formatting in '+file);
  if (from!==to) writeFileSync(file,text.replace(from,to));
}

export function registerSite(height){
  if (Math.abs(height-plan.peak)>.03) throw Error('Check the two rooftop towers');
  const file='public/data/korea-atlas.json', raw=readFileSync(file,'utf8');
  const pads=JSON.parse(raw).cfg.pads, [tx,tz,q,cells]=pad;
  const used=new Set(cells.map(([off])=>off+q));
  let present=false;
  for (const row of pads) if(row[0]===tx && row[1]===tz){
    if (row[2]===q && JSON.stringify(row)===JSON.stringify(pad)) present=true;
    else if(row[2]===q || [3,5,6,8].some(k=>row[k]?.some(([i])=>used.has(i+row[2]))))
      throw Error('A different grade intersects Tongyeong Terminal');
  }
  if (!present) {
    const key='"pads":[',i=raw.indexOf(key),at=i+key.length;
    if(i<0 || raw.indexOf(key,at)>=0) throw Error('Review the regional pad table');
    writeFileSync(file,raw.slice(0,at)+JSON.stringify(pad)+(pads.length?',':'')+raw.slice(at));
  }
  one('public/data/world-static.json','heroLandmarks',{h:plan.peak});
  one('public/data/landmarks-meta.json','meta',hallGeometry());
}
