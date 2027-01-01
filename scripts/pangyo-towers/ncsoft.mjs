// NCSOFT R&D Center (2013) in the Techno Valley: two towers joined by a block of five storeys that bridges the gap.
// Plans, heights and storeys of the parts: OpenStreetMap (ODbL). Blue green glass with short sun shades that change place
// from storey to storey, white end walls and the white curved base follow photographs that were looked at, never copied.
// Bay widths, shades, rooms, forecourt and lights are estimates.
import { bounds, global, hash, inside, local, pair, pack, rect, shrink, towerKit } from './kit.mjs';

const {floor,round,min}=Math;
export const site={id:'pangyo-gate-office',name:'엔씨소프트 판교 R&D센터',title:'NCSOFT Pangyo R&D Center',asset:'Gate shaped R&D center, Pangyo (판교 R&D센터)',origin:[11523,18540],h:58,seed:12};
const WEST=rect(-66.5,-14.2,-31,9),EAST=rect(15.5,67,-17.2,22.8),UPPER=rect(-44,67,-17.2,22.8);
const BASE=local(site.origin,[[11456.5,18509.1],[11508.7,18508.8],[11508.7,18512.9],[11539.1,18521.2],[11589.8,18522.7],[11590,18562.8],[11583.1,18562.8],[11581.8,18569],[11579.4,18574],[11574,18576.2],[11543,18576.1],[11537,18573.5],[11533.6,18567.4],[11531,18556],[11527.7,18549.2],[11458.1,18549.4],[11456.7,18544.5]]);
const F=4, B=8, U=32, NU=6, FU=4.13, TOP=U+NU*FU;

export async function build(at,G) {
  const k=towerKit(at,[['silver',[172,182,184]],['steel',[128,134,138]],['shade',[186,194,196]],['solar',[30,38,58]],['concrete',[152,151,147]],['name',[196,202,204],[232,244,248]],['pearl',[182,185,186]]],
    {glass:0x79aab4,opacity:.44,mirror:.72,lit:.45,units:300,room:[96,122,126]});
  const {cell,uv,png,strip,put,curtain,lobby,line,flat,ribbon,soffit,corners,parapet,sides,detail,pave,drum,beam,write,world,solar,plant,planter}=k;
  cell('sill',0,190,248,18,(u,v,i,j)=>pair([96,136,146].map(c=>c*(i%31<1?.7:.94+.12*hash(floor(i/31),2))),[6,8,9]));
  cell('vent',0,212,248,40,(u,v,i,j)=>pair([138,144,147].map(c=>c*(j%4<1.4?.55:1)*(i%62<1?.7:1)),[4,4,5]));
  // White metal panels, 12 m by 4 m.
  cell('panel',252,190,248,62,(u,v,i,j)=>pair([184,187,188].map(c=>c*(i%31<1||j%31<1?.8:.97+.05*hash(floor(i/31),floor(j/31)))),[7,7,8]));
  const W=q=>q.map(world);
  // Short shades, one bay on, one bay off, moved by a bay on the next storey.
  const shades=(s,y,f,n,seed)=>{const w=3,c=round(s.length/w);for(let j=0;j<n;j++)for(let i=0;i<c;i++){if((i+j)%2||hash(i*3+seed,j)<.12)continue;const l=s.length*i/c,h=y+j*f+1.05+(f-1.05)*(.34+.3*hash(j,seed));
    s.surface(l,l+s.length/c,h,h+.22,.8,uv('shade'));s.cap(l,l+s.length/c,h,.8,0,uv('steel'));detail(()=>s.cap(l,l+s.length/c,h+.22,0,.8,uv('shade')));}};
  const blank=(s,y,Y)=>k.tiled(s,0,s.length,y,Y,.02,'panel',12,4);
  const west=W(WEST),east=W(EAST),upper=W(UPPER);
  sides(west).forEach((s,i)=>{curtain(s,B,F,8,{sill:'sill'});shades(s,B,F,8,i+1);s.surface(0,s.length,40,41,.05,uv('silver'));});
  corners(west,B,40); flat(shrink(west,.3),40.1); parapet(west,40,41,'silver');
  sides(east).forEach((s,i)=>{if(i===1)return blank(s,B,U);curtain(s,B,F,6,{sill:'sill'});if(i!==3)shades(s,B,F,6,i+9);});
  corners(east,B,U);
  sides(upper).forEach((s,i)=>{if(i===1)blank(s,U,TOP);else{curtain(s,U,FU,NU,{sill:'sill'});shades(s,U,FU,NU,i+20);}line(s,0,s.length,U-.5,U,.25,'pearl');line(s,0,s.length,TOP,at.h,.25,'pearl');});
  corners(upper,U,TOP); flat(shrink(upper,.3),TOP+.05); parapet(upper,TOP,at.h,'pearl',.5);
  ribbon(W(rect(-44,15.5,-17.2,22.8)),W(rect(-44.01,15.51,2.7,2.9)),U-.5,'panel',12);
  // The corner tower on the north west, two storeys above its neighbours.
  { const q=W(rect(-66.5,-58.6,-31,-3.7));sides(q).forEach(s=>blank(s,40,48));flat(q,48); }
  // Base: white walls that curve round the hall, glass below the brim.
  { const ring=W(BASE);sides(ring).forEach(s=>{const L=s.length;for(let a=0;a<L-.05;a+=12)put(s,a,min(L,a+12),5.4,B,0,'panel',0,(min(L,a+12)-a)/12,0,.65);});flat(ring,B,'paving');
    lobby(shrink(ring,1.5),5.4); ribbon(ring,shrink(ring,2.6),5.4,'panel'); sides(shrink(ring,.7)).forEach(s=>{if(s.length<10)return;const n=round(s.length/8);for(let i=0;i<=n;i++){const [x,,z]=s.p(s.length*i/n,0);drum(x,z,-.5,5.45,.34,.34,'pearl','',8);}});
    // Canopy over the south entrance, on slender struts.
    const s=strip(world([32,37.5]),world([4,37.5]));s.extrusion(0,28,4.6,5.1,-6,1.6,uv('pearl'),uv('pearl'),uv('panel'));for(const a of [1.5,9,19,26.5])beam(s.p(a,-.4,1),s.p(a,4.7,1),.22,'pearl',8); }
  // Two tall raking columns carry the bridge.
  for(const [x,z,X,Z] of [[-10,20,-22,20.5],[-10,20,4,20.5],[2,-14,-8,-15],[2,-14,10,-15]]){const a=world([x,z]),b=world([X,Z]);beam([a[0],B-.2,a[1]],[b[0],U-.4,b[1]],.9,'pearl',10);}
  plant(rect(-30,2,-9,12),TOP,TOP+2.8); plant(rect(26,44,-8,10),TOP,TOP+2.4); solar([-52,-22,-24,2],40,6); plant(rect(-20,-15.5,-28,-20),40,42.2);
  const cover=[shrink(BASE,3)]; pave([-70,71,-36,46],G,(x,z)=>cover.some(q=>inside(q,x,z)));
  for(const p of [[-64,-40,14,16],[-34,-14,14,16],[-8,-6.2,16,34],[-64,-34,38,40],[-28,4,42,44]])planter(p,G);
  const asset=await pack(k,()=>png({colours:256,dither:.6})),c=0x6f949c;
  return {asset,coll:[{pts:WEST,h:41},{pts:rect(-66.5,-58.6,-31,-3.7),h:48},{pts:rect(15.5,67,-17.2,28),h:B},{pts:EAST,h:at.h},{pts:UPPER,low:U-.5,h:at.h},{pts:rect(-14.2,15.5,-26,9),h:B},{pts:rect(14,57,22.8,36),h:B}],
    far:[[WEST,41,c,2],[EAST,at.h,c,2],[rect(-44,15.5,-17.2,22.8),at.h,c,2,U]],
    buildings:[{...site,lot:global(site.origin,shrink(bounds(BASE),-3))}],
    notes:'Original procedural model. Plans, heights and storeys of the parts follow OpenStreetMap (OpenStreetMap contributors, ODbL). The bridge of glass, shades that change place, white walls and curved base follow published photographs, looked at only. Bay widths, shades, columns, forecourt, rooms and lights are estimates.'};
}
