// Ground and catalogue of the towers around Pangyo Station, the Techno Valley and Jeongja-dong.
// World metres: x east and z south of the origin in public/chunks/manifest.json. Heights in metres above sea level.
import fs from 'node:fs';

const local=f=>new URL(f,import.meta.url);
const read=f=>JSON.parse(fs.readFileSync(f));
// north.json: the ground north of z 18690 with the levels of the built district, see fit-north.py. It comes first, the grids overlap.
export const AREAS=[read(local('north.json')),...read(local('ground.json'))].map(g=>({...g,H:(g.fit??g.dm).map(v=>v/10)}));
const O=read('public/chunks/manifest.json').origin;
export const toLatLon=(x,z)=>[+(O.lat-z/O.kz).toFixed(7),+(O.lon+x/O.kx).toFixed(7)];

// Earthworks. The elevation data is older than the district: the old hill still stood under the station square and
// lifted one end of the department store by 40 m. Each entry is a level street or lot: the points [x, z, height] of
// its middle line and the half width that stays level. Beyond it the ground may rise by `cut` and fall by `fill`
// metres a metre until it meets the old ground, at most `reach` metres away.
export const GRADES=read(local('grades.json'));
function near({path,half},x,z) {
  let best=1e9,at=0;
  path.slice(1).forEach(([c,d,k],i)=>{
    const [a,b,h]=path[i], t=Math.min(1,Math.max(0,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2))), r=Math.hypot(x-a-(c-a)*t,z-b-(d-b)*t);
    if(r<best){best=r;at=h+(k-h)*t;}
  });
  return [Math.max(0,best-half),at];
}
for(const G of AREAS)for(const g of GRADES)for(let j=0;j<G.nz;j++)for(let i=0;i<G.nx;i++) {
  const [d,y]=near(g,G.x0+i*G.cell,G.z0+j*G.cell),k=j*G.nx+i;
  if(d<g.reach)G.H[k]=Math.min(y+d*g.cut,Math.max(y-d*g.fill,G.H[k]));
}
/** Ground of the game at a world point, earthworks included. */
export function ground(x,z) {
  for(const G of AREAS) {
    const u=(x-G.x0)/G.cell,v=(z-G.z0)/G.cell,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,h=(a,b)=>G.H[b*G.nx+a];
    if(i>=0&&j>=0&&i<G.nx-1&&j<G.nz-1)return (h(i,j)*(1-f)+h(i+1,j)*f)*(1-g)+(h(i,j+1)*(1-f)+h(i+1,j+1)*f)*g;
  }
  throw Error(`no ground at ${x}, ${z}`);
}
/** The earthworks as the game reads them: korea-atlas.json cfg.pads, one row for a terrain tile. See terracePads() in korea-stream.js. */
export function gradePads() {
  const rows=[];
  for(const G of AREAS)for(let tz=Math.floor(G.z0/1000);tz*1000<G.z0+G.nz*G.cell;tz++)for(let tx=Math.floor(G.x0/1000);tx*1000<G.x0+G.nx*G.cell;tx++) {
    const cells=[];
    for(let j=0;j<105;j++)for(let i=0;i<105;i++) {
      const a=tx*100-2+i-G.x0/G.cell,b=tz*100-2+j-G.z0/G.cell,k=b*G.nx+a;
      if(a>=0&&b>=0&&a<G.nx&&b<G.nz&&Math.abs(G.H[k]-G.dm[k]/10)>=.05)cells.push([j*105+i,G.H[k]]);
    }
    if(!cells.length)continue;
    const [[anchor]]=cells,level=+cells[0][1].toFixed(1);                 // one level for the row, so two tiles agree on their shared edge
    rows.push([tx,tz,anchor,cells.map(([q,y])=>[q-anchor,Math.round((y-level)*10)||0]),0,[],[],level]);
  }
  return rows;
}

/** Enter the finished models in the game's catalogue. models: records written by build.mjs. */
export function install(models) {
  const load=f=>read(`public/data/${f}.json`);
  const world=load('world-static'),catalog=load('landmarks-meta'),trees=load('landmark-tree-clear'),atlas=load('korea-atlas'),english={};
  const put=(list,value,same=a=>a.id===value.id)=>{const i=list.findIndex(same);list[i<0?list.length:i]=value;};
  for(const m of models) {
    const [lat,lon]=toLatLon(...m.origin), hero=world.heroLandmarks.some(h=>h.id===m.id);
    // A model that carries the name of one of its buildings takes place and height from that entry, a shared model brings its own.
    const own=m.buildings.some(b=>b.id===m.id);
    put(catalog.meta,{id:m.id,...(own||hero?{}:{name:m.name,gu:'경기 성남시',inline:true,lat,lon,h:m.h,kr:1}),r:m.r,far:true,near:m.near??1600,pre:330,ev:700,approxDims:true,approxFacade:true,
      walkableRoof:true,emissiveNight:1.05,glb:`models/heroes/${m.id}.glb`,ry:0,coll:m.coll,yOff:0,...(m.trees?{trees:'zelk',treePts:m.trees}:{})});
    catalog.farShapes[m.id]=m.far; catalog.skyline.walls[m.id]=m.finish; world.landmarkDemY[m.id]=m.y; english[m.name]=m.title;
    for(const b of m.buildings) {
      const c=own&&b.id===m.id?m.origin:[0,1].map(i=>b.lot.reduce((s,p)=>s+p[i],0)/b.lot.length), r=Math.ceil(Math.max(...b.lot.map(p=>Math.hypot(p[0]-c[0],p[1]-c[1])))), at=toLatLon(...c);
      put(world.heroLandmarks,{id:b.id,name:b.name,gu:'경기 성남시',lat:at[0],lon:at[1],h:b.h,exclusionRadius:r,exclusionPoly:b.lot.map(p=>toLatLon(...p)),kr:1,est:1,excludeYards:true});
      const label='판교 분당 랜드마크 '+b.name;
      put(trees.circles,[...at,r,label],t=>t[3]===label||t[3]===b.name); english[b.name]=b.title;
    }
  }
  // Where the old hill is still woodland on the satellite map: no stumps and boulders on the pavement.
  for(const m of models)(m.clear??[]).forEach(([x,z,r],n)=>{const label=`${m.name} 앞 보행로 ${n+1}`;put(trees.circles,[...toLatLon(x,z),r,label],t=>t[3]===label);});
  for(const [f,data] of [['world-static',world],['landmark-tree-clear',trees]])fs.writeFileSync(`public/data/${f}.json`,JSON.stringify(data,null,2)+'\n');
  fs.writeFileSync('public/data/landmarks-meta.json',JSON.stringify(catalog,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v).replaceAll('"__NEG_ZERO__"','-0'));
  // Rows of these terrain tiles belong to this folder alone and are replaced as a whole.
  const mine=(x,z)=>AREAS.some(G=>x>=Math.floor(G.x0/1000)&&x*1000<G.x0+G.nx*G.cell&&z>=Math.floor(G.z0/1000)&&z*1000<G.z0+G.nz*G.cell);
  atlas.cfg.pads=[...atlas.cfg.pads.filter(p=>!mine(p[0],p[1])),...gradePads()]; fs.writeFileSync('public/data/korea-atlas.json',JSON.stringify(atlas));
  fs.writeFileSync('public/props/pangyo-walks-data.js',`// Written by scripts/pangyo-towers/build.mjs. World outlines [x, z, x, z, ...] that public/props/block-yards.js leaves empty.
// Walks and forecourts without cars around Pangyo Station and the Techno Valley, after OpenStreetMap (OpenStreetMap contributors, ODbL).
export const PANGYO_WALKS = [
${models.flatMap(m=>m.walks??[]).map(([x,z,X,Z])=>`  [${[x,z,X,z,X,Z,x,Z].join(', ')}],\n`).join('')}];
`);
  const file='public/i18n/en.json',have=read(file),add=Object.entries(english).filter(([k])=>!have[k]);
  if(add.length)fs.writeFileSync(file,fs.readFileSync(file,'utf8').trimEnd().slice(0,-1).trimEnd()+add.map(e=>`,\n  ${JSON.stringify(e[0])}: ${JSON.stringify(e[1])}`).join('')+'\n}\n');
}
