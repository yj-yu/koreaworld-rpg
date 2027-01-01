// Shared measurements in the local axes of the original r7 model.
// The two flights and the four-degree turn are retained. Step widths,
// guard positions and an 8 cm allowance over the pavement are estimates.
import fs from 'node:fs';

export const id='ulsan-art-museum';
export const angle=Math.PI/45;
const c=Math.cos(angle),s=Math.sin(angle);
const r=v=>+v.toFixed(4);
export const world=(u,v)=>[r(c*u-s*v),r(s*u+c*v)];
export const plan={
  doors:[-8.8,-5.6,-3.3],court:-1.75,
  // [inner and outer edges across the path, uphill edge, tread, rise, count, landing height]
  flights:[[4,7,7.5,.55,.175,10,0],[1.3,7,43.4,.36,.17,6,-1.75]],
  boards:[[7.36,8.17],[8.32,10.7]],
  beds:[[-23,-10.8,-23.4,-21],[.6,8.4,-23.4,-21],[-23,-10.8,-18.2,-15.6],[.6,12,-18.2,-15.6]],
};

export function museumMeta(site) {
  if(site.id!==id || site.ry!==0 || site.yOff!==0 || site.collF)throw Error('Expected original Ulsan placement');
  const coll=[],plat=[],viewColl=[];
  const zone=(a,b,l,h)=>[world(a,l),world(b,l),world(b,h),world(a,h)];
  function block(a,b,l,r,h,low=null,sight=false){
    if(sight)viewColl.push(coll.length);
    coll.push({pts:zone(a,b,l,r),h,...(low==null?{}:{low})});
  }
  const floor=(a,b,l,h,y)=>plat.push({pts:zone(a,b,l,h),slope:[r(y),0,0]});

  // The three leaves sit behind a common reveal, set in the south wall.
  // The closed faces include the projection of safety bars and pull fittings.
  const front=[[-23,-63],[0,-63],[0,-27],[-2.12,-27],[-2.12,-27.26],
    [-9.98,-27.26],[-9.98,-27],[-23,-27]];
  viewColl.push(0);
  coll.push({pts:front.map(p=>world(...p)),h:10.9});
  block(-25.5,-7,26.5,41.5,5.5,null,true);
  block(-13,3.8,-104.5,-75.8,7);
  block(15,17.2,1,30,1.5,null,true);
  block(14,14.6,-76,1,.9,null,true);
  block(-25,1.6,-65,-25.2,4.6,3.42,true);
  block(-25,1.6,-65,-25.2,8.4,7.37,true);
  block(-10.02,-2.08,-27.41,-26.88,3.5,2.74,true);
  for (const u of [-9.95,-7.32,-4.46,-2.15])block(u-.062,u+.062,-27.26,-26.92,2.8,null,true);

  // Continuous support from the pavement all the way to the three doors.
  // The retaining faces under the deck also stop entry from the lower side.
  block(-25,14,-76,1,0,null,true);
  const [west,east,lip,tread,,n]=plan.flights[1], toe=r(lip+tread*n);
  block(-25,4,1,13,0,null,true);
  block(-25,west,13,44,0,null,true);
  block(4,7,1,7.5,0,null,true);
  floor(-25,14,-76,1,0);
  floor(-25,4,1,13,0);
  floor(-25,west,13,44,0);
  floor(4,7,1,7.5,0);
  floor(4,15,1,13,plan.court);
  floor(west,east,13,lip,plan.court);
  floor(east,15,13,44,plan.court);
  for(const [k,[a,b,z,t,h,count,y]] of plan.flights.entries()){
    for(let i=0;i<count;i++)floor(a,b,z+i*t,z+(i+1)*t,y-i*h-(k===1?h:0));
  }
  // Avoid entering from the side of a stair and climbing a whole flight at once.
  block(6.94,7.075,1,13,.99,null,true);
  block(3.94,4.08,7.5,13,1.08,null,true);
  block(west,4,12.94,13.06,1.08,null,true);
  block(west-.06,west+.08,13,44,1.08,null,true);
  block(west-.06,west+.08,lip-.02,toe+.21,-.67,null,true);
  block(6.94,7.08,lip-.02,toe+.21,-.67,null,true);
  block(7,14, .95,1.07,1.07,null,true);
  block(15,15.6,30,44,-.6,null,true);
  block(7.08,15.45,44,46.08,-.62,null,true);
  for(const [a,b] of plan.boards)block(a,b,34.4,34.65,.85,null,true);
  block(9.2,14.2,5,27,-.2,null,true);
  block(-17.3,-1.7,-6.3,19.3,.36);
  block(5.05,8.55,-64,-20.85,.74);
  block(2.6,3.9,-62,-34,.73);
  for (const [a,b,l,h] of plan.beds)block(a-.15,b+.15,l-.15,h+.15,.73);

  // Offset Z follows the original baked turn. The offset Y is relative to
  // the bottom tread, rather than a sea-level value tied to one DEM zoom.
  const groundOffset=[...world(5.45,toe),-2.85];
  return {...site,coll,viewColl,plat,walkSlope:true,groundOffset};
}

export function registerMuseum(){
  const path='public/data/landmarks-meta.json',raw=fs.readFileSync(path,'utf8');
  const rows=JSON.parse(raw).meta.filter(e=>e.id===id);
  if(rows.length!==1)throw Error('Expected one Ulsan Art Museum');
  const key=JSON.stringify(rows[0]),next=JSON.stringify(museumMeta(rows[0]));
  if(!raw.includes(key))throw Error('Preserve surrounding catalog literals');
  if(key!==next)fs.writeFileSync(path,raw.replace(key,next));
}
