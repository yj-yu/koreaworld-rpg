// Seoul Eastern District Court and Seoul Eastern District Prosecution Office.
// Outlines are mapped. The tall slabs are placed by their roofs and shadows on
// open satellite imagery (10 m pixels). Photographs show the court entrance, a
// low wing with the foot of the tower behind it, and the south and east sides of
// the prosecution office. Everything else, storey heights included, is an estimate.
// The emblem of the court is left out.
import { hash, pack } from './namsan-hotels.mjs';
import { kit, mix, pair, width } from './severance-towers.mjs';
import { each, parts } from './district-offices.mjs';

const {floor,round,min}=Math;
const lit=(n,at)=>hash(n,at)>.62;
const bright=v=>mix([166,164,150],[104,102,90],v);

// Light stone laid in long courses with deep horizontal joints, and wide windows.
function wingCells(k,tone) {
  const {cell}=k;
  for(let n=0;n<2;n++)cell('wing'+n,128,n*56,124,52,(u,v,i,j)=>{
    const a=i%41, bay=floor(i/41), win=a>5&&a<36&&j>13&&j<42, bar=win&&(a===15||a===26||j===34);
    if(!win)return pair(tone.map(c=>c*(j%9===0?.8:a===5||a===36?.86:.96+.05*hash(bay+n*3,floor(j/9)))),[4,4,4]);
    let day=mix([104,146,150],[62,96,104],v); if(hash(bay+n*3,7)>.6)day=mix(day,[176,206,200],.35);
    return pair(bar?[110,116,120]:day,bar?[6,6,6]:lit(bay+n*5,3)?bright(v):[8,13,15]);
  });
  // Glass at the foot of the wings, in panes of 2 m.
  cell('foot',128,156,124,56,(u,v,i,j)=>{const bar=i%20===0||j===16;return pair(bar?[96,102,104]:mix([94,116,120],[48,62,66],v),bar?[6,7,7]:lit(floor(i/20)+2,floor(j/17))?bright(v):[9,13,15]);});
  cell('course',128,112,124,40,(u,v,i,j)=>pair(tone.map(c=>c*(j%9===0?.8:i%31===0?.92:.97+.04*hash(floor(i/31),floor(j/9)))),[4,4,4]));
}
// Low wing: glass at the foot, two rows of windows, a parapet with a shelf.
function wing(k,q,L,tops) {
  const {strip,tiled,roof,uv}=k, y0=L.ground, h=(L.low-1.8-y0-4.8)/2;
  each(strip,q,s=>{
    const l=s.length;
    tiled(s,0,l,L.foot,y0+.3,0,'course',12,4); tiled(s,0,l,y0+.3,y0+4.8,-.35,'foot',12,4.5);
    s.cap(0,l,y0+4.8,0,-.35,uv('soffit'));
    for(let j=0;j<2;j++)tiled(s,0,l,y0+4.8+j*h,y0+4.8+(j+1)*h,0,a=>'wing'+(floor(a/12+j)%2),12,h);
    tiled(s,0,l,L.low-1.8,L.low,.3,'course',12,4); s.cap(0,l,L.low-1.8,.3,0,uv('soffit')); s.cap(0,l,L.low,-.3,.3,uv('trim'));
  });
  roof(q,L.low-.6,tops); each(strip,[...q].reverse(),s=>s.surface(0,s.length,L.low-.6,L.low,.3,uv('grey')));
}
const cornice=(k,q,top,tops)=>{const {strip,roof,uv}=k;roof(q,top-.8,tops);each(strip,[...q].reverse(),s=>s.surface(0,s.length,top-.8,top,.4,uv('grey')));each(strip,q,s=>s.cap(0,s.length,top,-.4,0,uv('trim')));};

export async function easternCourt(site) {
  const k=kit(site,[['trim',[186,186,182]],['name',[232,234,236],[214,222,236]],['slate',[92,92,98]]],.75,256), {cell,uv,png,strip,roof,put,box,tiled,write,world,detail}=k;
  const {tops}=parts(k,[206,203,198]); wingCells(k,[190,188,183]);
  // Tower: narrow windows between upright white ribs, 1.5 m apart.
  for(let n=0;n<3;n++)cell('rib'+n,256,n*52,124,48,(u,v,i,j)=>{
    const a=i%15, bay=floor(i/15), rib=a<6, slab=j<9;
    if(rib)return pair(a===5?[158,160,160]:a===0?[186,188,186]:[196,196,192],[5,5,5]);
    if(slab)return pair([146,154,158],[5,6,6]);
    let day=mix([100,130,142],[56,78,90],v); if(hash(bay+n*9,4)>.7)day=mix(day,[184,198,196],.4);
    return pair(day,lit(floor(bay/2)+n*7,6)?bright(v):[8,12,16]);
  });
  // Curtain wall of the courtyard, 2 m by 2 m panes.
  cell('curtain',384,0,124,84,(u,v,i,j)=>{const bar=i%20===0||j%20===0;return pair(bar?[74,82,86]:mix([134,156,162],[98,122,130],.5*v+.5*hash(floor(i/20),floor(j/20))),bar?[7,8,9]:lit(floor(i/20)+3,floor(j/20))?[120,118,104]:[10,15,19]);});
  cell('blank',384,88,124,60,(u,v,i,j)=>pair([190,189,184].map(c=>c*(i%31===0||j%14===0?.88:.97+.04*hash(floor(i/31),floor(j/14)))),[4,4,4]));
  const L=site.levels3, rows=site.floors;
  for(const w of site.wings)wing(k,w.map(world),L,tops);
  // Two slabs that meet in the corner. glass is the wall towards the courtyard.
  for(const {pts,glass,top,sides} of site.slabs){
    const q=pts.map(world), h=(top-2.4-L.low)/rows;
    each(strip,q,(s,i)=>{
      const l=s.length;
      if(i===glass){for(let y=L.foot;y<top-2.4;y+=8)tiled(s,0,l,y,min(top-2.4,y+8),.1,'curtain',12,8);}
      else {
        tiled(s,0,l,L.foot,L.low,0,'blank',12,6);
        if(sides.includes(i)){
          const n=Math.max(1,round((l-4)/12)), w=(l-4)/n;
          for(const [a,b] of [[0,2],[l-2,l]])tiled(s,a,b,L.low,top-2.4,0,'blank',12,6);
          for(let j=0;j<rows;j++)tiled(s,2,l-2,L.low+j*h,L.low+(j+1)*h,-.3,a=>'rib'+floor(hash(round(a)+i*5,j)*3),w,h);
          s.end(2,L.low,top-2.4,0,-.3,uv('trim')); s.end(l-2,L.low,top-2.4,-.3,0,uv('trim')); s.cap(2,l-2,top-2.4,0,-.3,uv('soffit'));
          detail(()=>{for(let a=2;a<l-1.9;a+=3)box(s,a-.18,a+.18,L.low,top-2.4,-.3,.25,'light');});
        } else {
          // End wall with one strip of windows for the corridor.
          const a=l/2-1.8, b=l/2+1.8;
          tiled(s,0,a,L.low,top-2.4,0,'blank',12,6); tiled(s,b,l,L.low,top-2.4,0,'blank',12,6);
          for(let j=0;j<rows;j++)put(s,a,b,L.low+j*h,L.low+(j+1)*h,-.3,'rib'+j%3,0,.3);
          s.end(a,L.low,top-2.4,0,-.3,uv('trim')); s.end(b,L.low,top-2.4,-.3,0,uv('trim')); s.cap(a,b,L.low,-.3,0,uv('trim'));
        }
      }
      tiled(s,0,l,top-2.4,top,.12,'blank',12,6);
    });
    cornice(k,q,top,tops);
  }
  for(const p of site.plants){const q=p.map(world);each(strip,q,s=>tiled(s,0,s.length,L.top-1,L.top+3.4,0,'blank',12,6));roof(q,L.top+3.4,tops);}
  // Entrance: seven stone fins on the glass and a flat canopy that carries the name.
  {
    const s=strip(world(site.gate[0]),world(site.gate[1])), l=s.length, y=L.ground+7;
    for(let i=0;i<7;i++){const a=.6+i*(l-1.2)/6;box(s,a-.55,a+.55,y+1,y+8,0,1.7,'slate');}
    box(s,-1.2,l+1.2,y,y+1.1,0,6.4,'slate'); s.cap(-1.2,l+1.2,y,6.4,0,uv('soffit'));
    for(const a of [.6,l*.22,l*.78,l-.6])box(s,a-.6,a+.6,L.foot,y,4.6,5.8,'slate');
    const text='서울동부지방법원', K=.1; write((m,b)=>s.p(l/2+width(text,K)/2-m,b,6),text,K,y+1.35,uv('name',.42,.58,.58,.42));
  }
  const asset=await pack(k,png), under=L.foot-1;
  return {asset,coll:[...site.wings.map(pts=>({pts,low:under,h:L.low})),...site.slabs.map(({pts,top})=>({pts,low:under,h:top}))]};
}

export async function easternProsecution(site) {
  const k=kit(site,[['trim',[182,183,182]],['name',[62,74,92],[176,196,226]],['slate',[88,92,98]]],.75,256), {cell,uv,png,strip,roof,put,box,tiled,write,world}=k;
  const {tops}=parts(k,[208,207,203]); wingCells(k,[188,188,185]);
  // White panels with one small upright window in each bay of 3 m.
  for(let n=0;n<3;n++)cell('pane'+n,256,n*52,124,48,(u,v,i,j)=>{
    const a=i%30, bay=floor(i/30), win=a>8&&a<21&&j>12&&j<37;
    if(!win)return pair([188,189,187].map(c=>c*(a===0||j%24===0?.89:.97+.04*hash(bay+n,j>>4))),[4,4,4]);
    let day=mix([92,116,130],[50,68,80],v); if(hash(bay+n*3,4)>.6)day=mix(day,[186,196,196],.4);
    return pair(a===14?[126,132,136]:day,lit(bay+n*7,6)?bright(v):[8,12,16]);
  });
  cell('blank',384,0,124,60,(u,v,i,j)=>pair([186,187,186].map(c=>c*(i%31===0||j%14===0?.89:.97+.04*hash(floor(i/31),floor(j/14)))),[4,4,4]));
  // Dark recess in the end wall with one louvred window on each floor.
  cell('recess',384,64,60,60,(u,v,i,j)=>{const win=i>8&&i<26&&j>14&&j<44;return pair(win?(j%5===0?[70,80,88]:[98,116,126]):[92,97,104],win?[14,16,18]:[3,3,4]);});
  cell('topglass',384,128,124,40,(u,v,i,j)=>pair(i%15===0||j<2?[150,158,160]:mix([110,150,158],[66,104,114],v),i%15===0?[6,7,7]:lit(floor(i/15),9)?bright(v):[9,14,17]));
  const L=site.levels3, rows=site.floors, top=L.top;
  for(const w of site.wings)wing(k,w.map(world),L,tops);
  const q=site.slab.map(world), h=(top-5-L.low)/rows;
  each(strip,q,(s,i)=>{
    const l=s.length;
    tiled(s,0,l,L.foot,L.low,0,i%2?'blank':'wing0',12,i%2?6:5);
    if(i%2){
      // End wall: a wide front part, the recess, and a narrow rear part set back.
      const a=i===1?[l*.42,l*.58]:[l*.42,l*.58];
      tiled(s,0,a[0],L.low,top,0,'blank',12,6); tiled(s,a[1],l,L.low,top,0,'blank',12,6);
      for(let j=0;j<rows+1;j++)put(s,a[0],a[1],L.low+j*(top-1-L.low)/(rows+1),L.low+(j+1)*(top-1-L.low)/(rows+1),-1.8,'recess');
      s.end(a[0],L.low,top,0,-1.8,uv('trim')); s.end(a[1],L.low,top,-1.8,0,uv('trim')); s.cap(a[0],a[1],L.low,-1.8,0,uv('trim'));
      tiled(s,a[0],a[1],top-1,top,-1.8,'blank',12,6);
    } else {
      const n=round((l-3)/12), w=(l-3)/n;
      for(const [a,b] of [[0,1.5],[l-1.5,l]])tiled(s,a,b,L.low,top,0,'blank',12,6);
      for(let j=0;j<rows;j++)tiled(s,1.5,l-1.5,L.low+j*h,L.low+(j+1)*h,0,a=>'pane'+floor(hash(round(a)+i*5,j)*3),w,h);
      // The last floor is a band of glass under the roof edge.
      tiled(s,1.5,l-1.5,top-5,top-4.4,0,'blank',12,6); tiled(s,1.5,l-1.5,top-4.4,top-1.6,-.3,'topglass',12,2.8);
      s.cap(1.5,l-1.5,top-4.4,-.3,0,uv('trim')); s.cap(1.5,l-1.5,top-1.6,0,-.3,uv('soffit')); tiled(s,1.5,l-1.5,top-1.6,top,0,'blank',12,6);
      if(i===2){const text='서울동부지방공소청',K=.13;write((m,y)=>s.p(width(text,K)+4-m,y,.1),text,K,top-6.6,uv('name',.42,.58,.58,.42));}
    }
  });
  cornice(k,q,top,tops);
  {const p=site.plant.map(world);each(strip,p,s=>tiled(s,0,s.length,top-1,top+3.6,0,'blank',12,6));roof(p,top+3.6,tops);}
  // Entrance canopy in the south court.
  {const s=strip(world(site.gate[0]),world(site.gate[1])), l=s.length;box(s,0,l,L.ground+5,L.ground+6.2,0,6,'slate');s.cap(0,l,L.ground+5,6,0,uv('soffit'));for(const a of [.7,l-.7])box(s,a-.5,a+.5,L.foot,L.ground+5,4.4,5.4,'slate');}
  const asset=await pack(k,png), under=L.foot-1;
  return {asset,coll:[...site.wings.map(pts=>({pts,low:under,h:L.low})),{pts:site.slab,low:under,h:top}]};
}
