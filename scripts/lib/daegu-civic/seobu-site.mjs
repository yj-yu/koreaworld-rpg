// 대구 서부정류장. Existing placement and height source are left intact.
// Model axes are baked into the vertex positions. Rectangles accept a local
// heading, walk surfaces use horizontal offsets in the world frame.
import { readFileSync, writeFileSync } from 'node:fs';

const json=JSON.stringify;
const round=x=>+x.toFixed(6);
function replace(path,source,old,next) {
  const previous=json(old);
  if (source.split(previous).length!==2) throw Error('Unexpected Seobu registration in '+path);
  if (previous!==json(next)) writeFileSync(path,source.replace(previous,()=>json(next)));
}

function grade() {
  // Ten metre neighbours around the central hall. Taper by 1 or 2 dm at
  // the outer parking rows and retain the datum at (139400,191920).
  // Values are relative to the active terrain source, including offline.
  const file='public/data/korea-atlas.json', source=readFileSync(file,'utf8');
  const {pads}=JSON.parse(source).cfg;
  const q=94*105+42, cells=[];
  for (const [x,z0] of [[-2,0],[-1,-1],[0,-2],[1,-2],[2,-2]]) {
    for (let z=z0;z<=1;z++) if (x||z) {
      const dm=x===2 ? Math.min(0,z) : x===-2&&z===1 ? -1 : 0;
      cells.push([105*z+x,dm]);
    }
  }
  const pad=[139,191,q,cells];
  const keys=new Set([q,...cells.map(([i])=>q+i)]);
  for (const entry of pads) {
    const [tx,tz,anchor,land,,wet=[],beach=[],,paint=[]]=entry;
    if (tx!==139||tz!==191) continue;
    if (json(pad)===json(entry)) return;
    if (keys.has(anchor)||[...land,...wet,...beach,...paint].some(([i])=>keys.has(anchor+i)))
      throw Error('Conflicting Seobu terrain pad');
  }
  replace(file,source,pads,[...pads,pad]);
}

export function registerSeobu(id,{axis:[a,b]},{solids,platforms}) {
  const file='public/data/landmarks-meta.json', source=readFileSync(file,'utf8');
  const site=JSON.parse(source).meta.find(m=>m.id===id);
  if (id!=='terminal-daegu-seobu'||site.ry!==0||site.yOff!==0||site.r!==45)
    throw Error('Check Seobu local frame before exporting');
  const yaw=round(-Math.atan2(b,a));
  const coll=solids.map(([l,r,p,q,h,low])=>
    [l,r,p,q,h,yaw,...(low==null?[]:[low])].map(round));
  const plat=platforms.map(({pts,h,start=0,grade=0,cross=0,u=0})=>({
    pts:pts.map(([u,v])=>[round(a*u-b*v),round(b*u+a*v)]),
    slope:[h,a*grade+b*cross,-a*start-b*u,a*cross-b*grade,b*start-a*u].map(round)
  }));
  grade();
  replace(file,source,site,{...site,coll,viewColl:coll.map((_,i)=>i),plat,walkSlope:true});
}
