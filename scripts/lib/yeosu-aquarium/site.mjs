// Local metres in the existing aquarium mesh. +U points towards the Expo park,
// +V towards the road. The walking surfaces use world offsets, the hulls use
// unrotated local metres. A single height sample keeps both toes on the ground.
import fs from 'node:fs';

export const id='aqua-yeosu-expo';
// BY.siteEx caps the original 81 m forestry circle at 60 m. The sole
// addition covers the three trunks beside the upper approach, not the lot.
export const clearing=[34.745879,127.749162,10]; // local (70,-7) at this pivot
export const plan={
  ry:-.813, datum:1.77,
  plaza:{door:51.25, landing:54.8, toe:74.75, z0:-12.65, z1:1.02,
    y0:1.68, y1:.85, fall:.014, centre:-6.45},
  side:{door:20.44, landing:22.4, toe:24.6, x0:-6.52, x1:7.15, y0:1.535, y1:1.383},
  // Positions of the solar tree trunks, seat ends and planted strip.
  trees:[[63.24,-2.27],[67.65,-2.92],[72.01,-2.27]],
  seats:[[58.7,61.2],[65.2,67.75],[70.25,72.75]],
  bed:[57.7,74.36,-14.6,-12.34],
  channel:[55.4,74.36,.82,2.22],
};
const c=Math.cos(plan.ry),s=Math.sin(plan.ry);
const r=v=>+v.toFixed(5);
const world=(u,v)=>[r(c*u+s*v),r(c*v-s*u)];

export function entranceGeometry(shell){
  const {plaza:p,side:g}=plan;
  if(shell.ry!==plan.ry || shell.yOff!==-plan.datum || !shell.coll?.[9]?.pts)
    throw Error('Unexpected aquarium frame');
  // Preserve the mapped three blocks and their three links. The southern
  // roof was too low beside the orange throat visible from the Expo park.
  const coll=shell.coll.slice(0,10),plat=[],viewColl=[0,1,2,3,4,5,8,9];
  coll[4]={...coll[4],h:19.9};
  const block=(a,b,l,h,top,low)=>{
    viewColl.push(coll.length);
    coll.push(low==null?[a,b,l,h,top]:[a,b,l,h,top,null,low]);
  };
  function wing(pts,top){
    viewColl.push(coll.length);
    coll.push({pts,h:top});
  }
  function surface(a,b,l,h,y,du=0,dv=0){
    const pts=[[a,l],[b,l],[b,h],[a,h]].map(q=>world(...q));
    const slope=[r(y),dv*c-du*s,0,du*c+dv*s].map(v=>+v.toFixed(8));
    plat.push({pts,slope});
  }
  // Expo doors, two curved returns, the canopy and the stepped rill.
  block(49.7,51.5,-10.39,-2.51,18.7);
  wing([[49.6,-10],[50.58,-10.59],[58.7,-13.4],[58.7,-12.12],[56.7,-11.21],[54.1,-10.72],[51.45,-9.68]],13.3);
  wing([[49.6,-2.9],[51.45,-3.22],[54.1,-2.18],[56.7,-1.41],[58.7,.31],[58.7,1.61],[50,-2.43]],12.8);
  block(51.24,54.02,-10.2,-2.76,5.63,4.94);
  for(const [u,v] of plan.trees){
    block(r(u-.151),r(u+.151),r(v-.151),r(v+.151),6.1);
    // Separate lower arm bends from the high photovoltaic disks so a
    // standing head keeps a clear sightline between the solar trees.
    const h=r(1.68-.83*(u-p.landing)/(p.toe-p.landing)+p.fall*(v-p.centre));
    block(r(u-1.42),r(u+1.42),r(v-1.42),r(v+1.42),r(h+4.75),r(h+2.54));
    block(r(u-2.4),r(u+2.4),r(v-2.4),r(v+2.4),r(h+5.78),r(h+3.82));
  }
  block(...plan.bed,2.78);
  block(57.66,74.85,-15.4,-11.95,5.96,2.49);
  for(const [a,b] of plan.seats)block(a,b,-12.34,-11.78,2.05);
  block(...plan.channel,2.54);
  const du=(p.y1-p.y0)/(p.toe-p.landing),top=p.y0-p.fall*p.centre;
  surface(50,p.landing,p.z0,p.z1,top,0,p.fall);
  surface(p.landing,p.toe,p.z0,p.z1,top-du*p.landing,du,p.fall);

  // Road portal. The old three overlaid solid blocks kept people off the
  // forecourt. A short rise now finishes on the glazed screen itself.
  block(-7.9,8.1,18.6,20.68,8.1);
  wing([[-8.1,18.78],[-7.1,18.78],[-6.13,21.15],[-5.62,22.36],[-5.32,23.75],[-6.94,23.78]],7.6);
  wing([[6.24,18.81],[7.58,18.81],[8.6,23.03],[7.49,23.03]],9.17);
  block(-6.54,-4.95,22.03,23.83,7.8,4.17);
  block(-6.74,7.95,20.36,23.85,9.28,6.56);
  const dv=(g.y1-g.y0)/(g.toe-g.landing);
  surface(g.x0,g.x1,20.32,g.landing,g.y0);
  surface(g.x0,g.x1,g.landing,g.toe,g.y0-dv*g.landing,0,dv);
  // At the side landing the two game terrain grids differ by about 2.23 m.
  // The sample is an offset in the game, not a surveyed elevation.
  return {coll,viewColl,plat,walkSlope:true,groundOffset:[...world(0,g.landing),1.17]};
}

export function registerEntrance(){
  const src='scripts/patches/honam-overrides.json',dst='public/data/landmarks-meta.json';
  const rules=fs.readFileSync(src,'utf8'),catalog=fs.readFileSync(dst,'utf8');
  const record=JSON.parse(rules)[id],sites=JSON.parse(catalog).meta.filter(v=>v.id===id);
  if(!record || sites.length!==1)throw Error('Expected one Yeosu Expo aquarium');
  const details=entranceGeometry(record.meta);
  const why='Folded blocks, stepped roofs and solar rows follow the original satellite comparison. '+
    'The Expo doors, orange returns, striped stone and solar trees follow the visitor photographs. '+
    'Depths, heights and approach grades are estimates fitted to the game terrain. See the asset notes.';
  const rule=v=>JSON.stringify(v,null,1).replaceAll('\n','\n ')
    .replace(/\[[\d.\se+,null-]+\]/g,a=>a.replace(/\s+/g,'').replaceAll(',',', '));
  const key=JSON.stringify(sites[0]),out=JSON.stringify({...sites[0],...details});
  if(record.clearings && JSON.stringify(record.clearings)!==JSON.stringify([clearing]))
    throw Error('Review existing aquarium clearings');
  const before=rule(record),after=rule({...record,why,meta:{...record.meta,...details},clearings:[clearing]});
  if(!rules.includes(before)||!catalog.includes(key))throw Error('Preserve the surrounding JSON literals');
  const treeFile='public/data/landmark-tree-clear.json';
  const raw=fs.readFileSync(treeFile,'utf8'),{circles}=JSON.parse(raw);
  const own=circles.filter(c=>c[0]===record.hero.lat && c[1]===record.hero.lon && c[2]===81);
  if(own.length!==1)throw Error('Expected the original aquarium clearing');
  const tag=own[0][3]+' 2',newCircle=[...clearing,tag],prior=circles.find(c=>c[3]===tag);
  const line=c=>JSON.stringify(c,null,2).replaceAll('\n','\n    ');
  const old=line(prior||circles.at(-1)),next=(prior?'':old+',\n    ')+line(newCircle);
  if(!raw.includes(old))throw Error('Unexpected tree clearing format');
  if(old!==next)fs.writeFileSync(treeFile,raw.replace(old,next));
  if(before!==after)fs.writeFileSync(src,rules.replace(before,after));
  if(key!==out)fs.writeFileSync(dst,catalog.replace(key,out));
}
