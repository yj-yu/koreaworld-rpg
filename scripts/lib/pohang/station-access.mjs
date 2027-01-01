// Station frame in metres, X east and Z south. The existing generator has
// already rotated the building. Work left to right facing the forecourt.
import {readFileSync, writeFileSync} from 'node:fs';

export const id='station-ktx-pohang';
export const hall={
  floor:-5.02, curb:8.4, left:1.95, right:51.02,
  doors:[14.4,27,39.6],
  posts:[4.2,10.6,18.2,23.2,30.8,35.8,43.4,46.55],
  high:[10.6,18.2],highRows:[7.57,13.56],path:[9.98,18.82,15.03],
};

// Q runs from the original hall to the first island platform. In this DEM
// the rail bed climbs east. Preserve the ground, including under the wires.
export const bridge={start:-3.48,length:55.1, posts:[26.45,53.25], offset:3.4};
export const deck=u=>9.50+.149*Math.min(u,48);
const a=218/Math.hypot(218,98), b=98/Math.hypot(218,98);
export const Q=(u,v)=>[16-45*160/780+a*u-b*v,-6+110*160/780+b*u+a*v];

// Only the ground under the arrivals walk. The first pad follows the
// neighbouring sample under the station on both surfaces. The second
// eases the approach back to the lower, more steeply sloping DEM side.
// A cell is 10 m. Neither the tracks nor the station roads are levelled.
export function forecourtPads(){
  const cell=(x,z)=>(z-164980)/10*105+(x-207980)/10;
  const q=cell(208580,165840);
  const at=(u,v,dm)=>[cell(208560+u*10,165840+v*10)-q,dm];
  const apron=[];
  for(const [v,left,right] of [
    [-3,1,3],[-2,0,2],[-1,0,2],[0,0,1],[1,-1,1],[2,-1,1],[3,-1,0],
  ])for(let u=left;u<=right;u++)apron.push(at(u,v,-12));
  const verge=[
    at(1,-4,-30),at(0,-3,-32),at(-1,-2,-34),
    at(-1,-1,-32),at(-1,0,-29),at(-2,1,-30),at(-2,2,-29),
  ];
  return [[208,165,q,apron],[208,165,q,verge,1]];
}

const round=v=>+v.toFixed(3);
export function access(inner,front){
  const {floor,doors,posts,high,highRows,left,right,curb,path}=hall;
  const coll=[{pts:inner.map(p=>p.map(v=>+v.toFixed(2))),h:14}];
  const F=(x,v)=>{
    const [a,,b]=front.p(front.len-x,0,v);
    return [a,b];
  };
  function wall(point,a,b,c,d,h,low){
    const [x,z]=point(0,0),[px,pz]=point(1,0);
    const yaw=Math.atan2(z-pz,px-x);
    const u=x*Math.cos(yaw)-z*Math.sin(yaw),v=x*Math.sin(yaw)+z*Math.cos(yaw);
    coll.push([a+u,b+u,c+v,d+v,h].map(round).concat(+yaw.toFixed(7),low===undefined?[]:[round(low)]));
  }
  for(const x of doors)wall(F,x-3.13,x+3.13,0,1.575,floor+3.82);
  for(const [xs,v,h] of [[posts,4.85,4.43],...highRows.map(v=>[high,v,7.39])])
    for(const x of xs)wall(F,x-.185,x+.185,v-.185,v+.185,floor+h);
  wall(F,50.26,53.34,.03,2.87,13.62);
  const wing=(u,v)=>F(53.03+.98258*u+.18571*v,1.3-.18571*u+.98258*v);
  wall(wing,0,23.3,-1.63,0,floor+15.31,floor+7.85);
  wall(F,2.8,47.9,.04,5.94,floor+4.53,floor+4.08);
  wall(F,9.6,19.2,3.55,17.66,floor+7.44,floor+6.89);
  for(const u of bridge.posts)for(const v of [-bridge.offset,bridge.offset])
    wall(Q,u-.46,u+.46,v-.46,v+.46,deck(u));
  // The enclosed span is graded. Keep the underside open over the railway.
  for(const [a,b] of [[bridge.start,12],[12,24],[24,36],[36,48],[48,bridge.length]])
    wall(Q,a,b,-5.4,5.4,deck((a+b)/2)+3.20,deck(a));
  const pts=[[left,0],[right,0],[right,curb],[path[1],curb],
    [path[1],path[2]],[path[0],path[2]],[path[0],curb],[left,curb]].map(p=>F(...p).map(round));
  return {
    r:72, yOff:0, groundOffset:[-10.4942428,-14.395245,-3.9],
    coll,viewColl:coll.map((_,i)=>i),walkSlope:true,plat:[{pts,slope:[floor,0,0]}],
  };
}

export function registerStation(meta){
  const path=name=>new URL('../../../public/data/'+name+'.json',import.meta.url);
  const catalog=path('landmarks-meta'),atlas=path('korea-atlas');
  const text=readFileSync(catalog,'utf8'),ground=readFileSync(atlas,'utf8');
  const rows=JSON.parse(text).meta.filter(m=>m.id===id);
  if(rows.length!==1 || rows[0].ry!==0 || rows[0].glb!=='models/heroes/'+id+'.glb')
    throw Error('Unexpected Pohang Station placement');
  const pads=JSON.parse(ground).cfg.pads, add=forecourtPads();
  const nearby=pads.filter(([x,z])=>x===208&&z===165);
  if(nearby.length&&JSON.stringify(nearby)!==JSON.stringify(add))
    throw Error('Check adjacent terrace first');
  const token=JSON.stringify(rows[0]);
  if(text.split(token).length!==2)throw Error('Unexpected landmark row');
  const updated=text.replace(token,JSON.stringify({...rows[0],...meta}));
  if(updated!==text)writeFileSync(catalog,updated);
  if(!nearby.length){
    const key='"pads":[';
    if(ground.split(key).length!==2)throw Error('Unexpected terrace list');
    writeFileSync(atlas,ground.replace(key,key+JSON.stringify(add).slice(1,-1)+(pads.length?',':'')));
  }
}
