import fs from 'node:fs';

export function register({id,name,title,angle,x,z,dem,L,south,notes,stats,coll,plat,r=22,exclusionRadius=13,gu='경기 광주시',clear=[]}){
  const read=key=>JSON.parse(fs.readFileSync('public/'+key+'.json'));
  const world=read('data/world-static'),catalog=read('data/landmarks-meta'),trees=read('data/landmark-tree-clear');
  const o=read('chunks/manifest').origin,lat=+(o.lat-z/o.kz).toFixed(7),lon=+(o.lon+x/o.kx).toFixed(7);
  const upsert=(a,v)=>{const i=a.findIndex(t=>t.id===id);if(i<0)a.push(v);else a[i]=v;};
  const glb='models/heroes/'+id+'.glb',h=+stats.maxY.toFixed(2);
  upsert(world.heroLandmarks,{id,name,gu,lat,lon,h,exclusionRadius,kr:1,est:1});
  world.landmarkDemY[id]=dem;
  upsert(catalog.meta,{id,r,far:false,near:620,pre:240,ev:370,approxDims:true,approxFacade:true,emissiveNight:1.18,glb,ry:angle,coll,plat,walkSlope:true,yOff:0});
  const comment='지방 랜드마크 '+name;
  const circle=[lat,lon,south?18:L+2,comment],j=trees.circles.findIndex(c=>c[3]===comment);
  if(j<0)trees.circles.push(circle);else trees.circles[j]=circle;
  for(const distance of clear){
    const label=comment+' '+distance+' m';
    const row=[+(lat-distance*Math.cos(angle)/o.kz).toFixed(7),+(lon+distance*Math.sin(angle)/o.kx).toFixed(7),5,label];
    const index=trees.circles.findIndex(c=>c[3]===label);
    if(index<0)trees.circles.push(row);else trees.circles[index]=row;
  }
  if(!read('i18n/en')[name]){
    const file='public/i18n/en.json';
    fs.writeFileSync(file,fs.readFileSync(file,'utf8').trimEnd().slice(0,-1).trimEnd()+',\n  '+JSON.stringify(name)+': '+JSON.stringify(title)+'\n}\n');
  }
  for(const [key,data] of [['world-static',world],['landmark-tree-clear',trees]])fs.writeFileSync('public/data/'+key+'.json',JSON.stringify(data,null,2)+'\n');
  fs.writeFileSync('public/data/landmarks-meta.json',JSON.stringify(catalog,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v).replaceAll('"__NEG_ZERO__"','-0'));
  fs.writeFileSync('contributions/assets/'+id+'.json',JSON.stringify({id,kind:'landmark',name:title+' ('+name+')',files:[glb],
    license:'CC-BY-SA-4.0',attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,aiAssisted:true,origin:[lon,lat],
    notes},null,2)+'\n');
}
