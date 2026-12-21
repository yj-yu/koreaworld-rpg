// Seoul Open Data Plaza, crosswalk facilities, A055_P and A058_L.
// NGII B2/A2 and OSM road chunks determine the fit in the game.
// Run with --write to publish, or without arguments to check the bake.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {wgs84ToLocal} from './lib/ngii-hdmap.js';
import {decodeChunk} from '../src/chunk-decode.js';
import {paintKey} from '../public/traffic-ext/paint-key.js';
import {stripeSignature,stationSignature,streetSignature} from '../public/structs/road-paint.js';
import {hdNear,hdChunk} from '../public/traffic-ext/hd-roads.js';
import {crossingKey} from '../public/traffic-ext/crossing-paint.js';
import {busGuide} from '../public/traffic-ext/guide-curves.js';
import {samseongGuides} from './lib/samseong-guides.mjs';
import {registeredWalks,platformWalks,accessOffset} from './lib/platform-walks.mjs';
import {medianWalks} from './lib/median-walks.mjs';
import {throughStreets,sideCrossing} from './lib/through-streets.mjs';
import {joinApproach,busProjection} from './lib/gangnam-strokes.mjs';
import {stopBoxes,keepClear} from './lib/bus-junctions.mjs';
import {diagonalArms} from './lib/diagonal-arms.mjs';

const {abs,hypot,min,max,round}=Math;
const local=([lon,lat])=>{
  const [x,,z]=wgs84ToLocal(lat,lon);
  return [x,z];
};
const url=name=>new URL('../'+name,import.meta.url);
function source(name) {
  const f=url('data/ngii/'+name+'.geojson.gz');
  return JSON.parse(gunzipSync(fs.readFileSync(f))).features;
}
const junctions=new Map(),facilities=new Map();
const registry=new Map(source('seoul-crosswalks-20260824').map(({properties:p,geometry:g})=>{
  const id=+p.횡단보도관리번호.split('-')[1],site=p.교차로관리번호;
  const row=[...local(g.coordinates),p.횡단보도종류];
  if(site) {
    junctions.set(id,site);
    if(!facilities.has(site))facilities.set(site,[]);
    facilities.get(site).push(row);
  }
  return [id,row];
}));
const bus=source('seoul-a058-bus-lanes-20260213');
const turns=source('seoul-a055-turn-arrows').filter(({properties:p})=>
  p.EVE_CDE==='001' && p.STAT_CDE==='001' && [10,11,15].includes(+p.A055_KND_C))
  .map(f=>local(f.geometry.coordinates));
const tunnels=source('tunnels-n3a-a0110020').filter(f=>f.properties.SCLS==='A0110020')
  .map(f=>f.geometry.coordinates[0].map(local));
function inside(ring,x,z) {
  let hit=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [a,b]=ring[i],[u,v]=ring[j];
    if((b>z)!==(v>z) && x<a+(u-a)*(z-b)/(v-b))hit=!hit;
  }
  return hit;
}
globalThis.fetch=async file=>new Response(fs.readFileSync(file));
const tiles={},guides=[];
const unit=(dx,dz)=>[dx/hypot(dx,dz),dz/hypot(dx,dz)];
const cm=x=>round(x*100)/100;
const axis=x=>round(x*1e6)/1e6;
async function tile(tx,tz) {
  const bytes=fs.readFileSync(url('public/chunks/c_'+tx+'_'+tz+'.bin'));
  const ch=decodeChunk(Uint8Array.from(bytes).buffer);
  const hd=await hdNear(tx*500+250,tz*500+250,250);
  const entry=tiles[tx+','+tz]={sig:stationSignature(ch,hd)};
  assert.ok(hd.links.length && hd.stops.length && entry.sig);
  // A point gives location and number of bands, not a width or azimuth.
  // Use the named road sections for width. Across two separate islands
  // the line joining the two observations fixes their common bearing.
  function section(i,j,access=false) {
    const {pts:p,w,c,flags}=ch.roads[i],k=j*2;
    assert.ok(c>0 && c<=(access?5:4) && !(flags&1) && k>=0 && k+3<p.length);
    return [p[k],p[k+1],...unit(p[k+2]-p[k],p[k+3]-p[k+1]),w/2];
  }
  function crossing(id,rows,partner,advance=0,access=false) {
    const [x,z,kind]=Array.isArray(id)?[...id,'일단']:registry.get(id);
    assert.ok(/^(일단|이단)/.test(kind) && !tunnels.some(t=>inside(t,x,z)),id);
    const paths=rows.map(([i,j])=>section(i,j,access));
    let [,,u,v]=paths[0];
    if(partner) {
      const [X,Z]=registry.get(partner);
      [u,v]=unit(z-Z,X-x);
    } else if(paths.length===2) {
      const [,,U,V]=paths[1];
      assert.ok(u*U+v*V<-.90);
      [u,v]=unit(u-U,v-V);
    }
    // Follow a surveyed stop bar when it spans most of this approach.
    // The sign must face the same way as the selected road section.
    let nearest=14;
    if(!partner)for(const [a,b,A,B] of hd.stops) {
      const d=hypot((a+A)/2-x,(b+B)/2-z),[U,V]=unit(B-b,a-A);
      const dot=U*u+V*v;
      if(d<nearest && abs(dot)>.94 && hypot(B-b,A-a)>paths[0][4]) {
        nearest=d;
        [u,v]=dot>0?[U,V]:[-U,-V];
      }
    }
    let lo=Infinity,hi=-Infinity;
    for(const [a,b,U,V,w] of paths) {
      const dot=u*U+v*V;
      assert.ok(abs(dot)>.89,'bearing '+id);
      const t=((a-x)*V-(b-z)*U)/dot,r=w/abs(dot);
      assert.ok(abs(t)<w+(paths.length>1?12:5),'offset '+id);
      lo=min(lo,t-r);
      hi=max(hi,t+r);
    }
    const mid=(lo+hi)/2,w=(hi-lo)/2;
    // Limit the estimate to available space in front of the actual
    // stop line. Never relocate the bar to make a crossing fit.
    const double=kind.startsWith('이단');
    const half=double?3.2:1.8;
    let X=x+mid*v,Z=z-mid*u;
    if(access) {
      const {c,w:width,flags}=ch.roads[rows[0][0]];
      assert.ok(!double && !flags && c>=4 && width<=8 && abs(mid)<4);
      assert.ok(!hd.crossings.some(([a,b])=>hypot(a-x,b-z)<6),'mapped B3 '+id);
      advance=accessOffset(ch,X,Z,u,v,w,half,c===5);
      assert.ok(Number.isFinite(advance),'no clear side street '+id);
    }
    let start=advance-half,end=advance+half;
    for(const [a,b,A,B] of hd.stops) {
      const [U,V]=unit(A-a,B-b);
      if(abs(U*u+V*v)>.4)continue;
      const proj=(x,z)=>[(x-X)*v-(z-Z)*u,(x-X)*u+(z-Z)*v];
      const [q,s]=proj(a,b),[t,l]=proj(A,B);
      if(min(q,t)>w || max(q,t)<-w)continue;
      if(s>0 && l>0 && min(s,l)<end+.6) {
        const move=min(2.4,end+.6-min(s,l));
        end=min(s,l)-.6;
        start-=move;
      }
      if(s<0 && l<0 && max(s,l)>start-.6) {
        const move=min(2.4,.6-start+max(s,l));
        start=max(s,l)+.6;
        end+=move;
      }
    }
    const offset=(end+start)/2,h=double?(end-start-.4)/4:(end-start)/2;
    assert.ok(h>1 && w<28 && (access?w>1.65 && abs(offset-advance)<.01:w>2 && abs(offset)<3.4),'bar clearance '+id);
    const walk=[cm(X+u*offset),cm(Z+v*offset),axis(u),axis(v),cm(w),cm(h),+double];
    (entry.walks??=[]).push(walk);
    if(access)(entry.sides??=[]).push([walk[0],walk[1],cm(ch.roads[rows[0][0]].w)]);
    return walk;
  }
  // A junction may only suppress through lanes between accepted bands.
  // Match existing B3 rectangles as well as the supplemental city walks.
  function surveyed(id,tolerance=5) {
    const [x,z]=Array.isArray(id)?id:registry.get(id),d=([a,b])=>hypot(a-x,b-z);
    const row=hd.crossings.slice().sort((a,b)=>d(a)-d(b))[0];
    assert.ok(row && d(row)<tolerance,'missing B3 '+id);
    return row.map(cm);
  }
  function perimeter(...edges) {
    (entry.perimeters??=[]).push(edges.map(e=>e.slice(0,2).map(cm)));
  }
  return {entry,crossing,hd,surveyed,perimeter,ch};
}

// A sub-6 m branch is below the worker's width threshold. Reconstruct
// the walk at the first clear cross-section on that branch. Keep the
// worker's main-road estimates until the replacement has actual support.
function mouth({entry,ch,crossing},id,j,left,right,point) {
  const {w,c,flags,pts:p}=ch.roads[id],a=ch.roads[left],b=ch.roads[right];
  const [x,z]=a.pts.slice(0,2);
  assert.ok(c===4 && !flags && w<6 && a.c===b.c && a.w>=9 && b.w>=9);
  assert.ok(hypot(b.pts.at(-2)-x,b.pts.at(-1)-z)<.01);
  assert.ok(hypot(p[0]-x,p[1]-z)<.01 || hypot(p.at(-2)-x,p.at(-1)-z)<.01);
  const [u,v]=unit(a.pts[2]-b.pts.at(-4),a.pts[3]-b.pts.at(-3));
  const k=2*j,loc=[.25*p[k]+.75*p[k+2],.25*p[k+1]+.75*p[k+3]];
  const [X,Z,U,V]=crossing(loc,[[id,j]],null,0,true);
  assert.ok(abs(U*u+V*v)<.5 && hypot(X-x,Z-z)>max(a.w,b.w)/2+2);
  (entry.sidePads??=[]).push([X,Z,cm(x),cm(z),axis(u),axis(v),...point||[]]);
}

// Samseong Station. The 2020 B3 crossings and A4 islands match the
// municipal facilities. The 2023 shifted construction layout overlaps
// them. Fit one perimeter to the two separated game carriageways.
{
  const west=await tile(14,12),east=await tile(15,12);
  const u=.920815,v=-.39;
  const site=(a,b)=>[7515+u*a-v*b,6394+v*a+u*b];
  const offset=(x,z)=>[(x-7515)*u+(z-6394)*v,(z-6394)*u-(x-7515)*v];
  const hd=await hdChunk({tx:15,tz:12});
  guides.push(...samseongGuides(hd.survey.paths,offset,site));
  for(const {entry,hd} of [west,east]) {
    const strip=([x,z])=>hypot(x-7515,z-6394)<53;
    const ids=(rows,fn)=>rows.flatMap((a,i)=>fn(a)?[i]:[]);
    const crossings=ids(hd.crossings,strip);
    const stops=ids(hd.stops,([x,z,X,Z])=>strip([(x+X)/2,(z+Z)/2]));
    // The eastern exit has two copies of the same bar 1.3 m apart.
    // Keep the one nearest the oncoming traffic before the crossing.
    const duplicate=hd.stops.findIndex(([x,z])=>hypot(x-7572.7,z-6368.6)<.08);
    if(duplicate>=0 && hd.stops.some(([x,z])=>hypot(x-7572.3,z-6367.3)<.08))stops.push(duplicate);
    entry.works={crossings,stops,bars:[]};
  }
  // Use the register to identify a crossing and B3 to verify that two
  // bands belong here. Reproject the kerbs onto each road cross section.
  function pair(tile,id,vertical,s,rows,stop) {
    const [x,z,kind]=registry.get(id);
    assert.ok(kind.startsWith('이단') && !tunnels.some(t=>inside(t,x,z)),id);
    const [a,b]=offset(x,z);
    assert.ok(abs((vertical?b:a)-s)<17);
    assert.equal(tile.hd.crossings.filter(([p,q])=>hypot(x-p,z-q)<5).length,2,id);
    const [dx,dz]=vertical?[-v,u]:[u,v];
    const [X,Z]=vertical?site(0,s):site(s,0);
    const spans=rows.map(([index,j])=>{
      const {pts:p,w,flags}=tile.ch.roads[index],i=2*j;
      const [U,V]=unit(p[i+2]-p[i],p[i+3]-p[i+1]),dot=U*dx+V*dz;
      const along=((X-p[i])*dx+(Z-p[i+1])*dz)/dot;
      assert.ok(!(flags&1) && abs(dot)>.66 && along>=-3 &&
        along<=hypot(p[i+2]-p[i],p[i+3]-p[i+1])+3,index);
      const mid=((p[i]-X)*V-(p[i+1]-Z)*U)/dot,r=w/2/abs(dot);
      return [mid-r,mid+r];
    });
    const lo=min(...spans.map(s=>s[0])),hi=max(...spans.map(s=>s[1])),m=(lo+hi)/2;
    const point=(q,d)=>[X+q*dz+dx*d,Z-q*dx+dz*d].map(cm);
    const band=[...point(m,0),dx,dz,cm((hi-lo)/2),1.5,1];
    (tile.entry.walks??=[]).push(band);
    if(stop) {
      let [l,h]=spans[stop[0]];
      // The east and west approach surfaces overlap. Stop at their
      // shared centre line, short of the first lane in the other direction.
      if(!vertical) {
        const centre=(spans[0][0]+spans[1][1])/2;
        if(stop[0]===0)l=centre;
        else h=centre;
      }
      tile.entry.works.bars.push([...point(l+.4,stop[1]),...point(h-.4,stop[1])]);
    }
  }
  pair(west,38088,true,-26.9,[[45,1]],[0,-8]);
  pair(east,38087,true,-35.8,[[11,0]]);
  pair(west,32581,false,-39,[[3,0],[1,1],[2,1]],[1,-7]);
  pair(east,38709,false,35,[[30,1],[10,0]],[0,7]);
  pair(east,38707,true,43,[[5,1],[4,2]]);
  pair(east,38706,true,43,[[1,1],[73,1]],[0,8]);
  // Both chunks own part of this junction. Keep the same four limits,
  // with the nearer north pair defining the island tip.
  const edges=[...west.entry.walks,east.entry.walks[1],east.entry.walks[3]];
  for(const {entry} of [west,east])entry.works.bounds=edges.map(p=>p.slice(0,5));
  east.entry.aprons=[[...site(0,-7),...site(0,33),23].map(cm)];
  east.entry.junction=[...site(0,10).map(cm),38];
  east.entry.duplicates=[[7583,6386.8,7586.4,6365.6,7583.8,6368]];
}
// Jamsil Station. Two pairs next to the central islands, two crossings
// spanning both directions, and the four curved bypasses.
{
  const {entry,crossing,hd,perimeter}=await tile(21,11);
  crossing(28567,[[74,0]],28568);
  crossing(28568,[[86,2]],28567);
  crossing(31391,[[68,0]],44711);
  crossing(44711,[[53,1]],31391);
  crossing(31389,[[76,0],[77,1]]);
  crossing(31393,[[85,1],[52,0]]);
  crossing(28570,[[73,3]]);
  crossing(31390,[[70,3]]);
  crossing(31392,[[55,3]]);
  crossing(28569,[[47,5]]);
  entry.junction=[10776,5907,66];
  // The two divided axes leave a hole under the turning movements.
  // Continue the inner edges only inside the crossing perimeter. The
  // north and south pedestrian islands remain open between the walks.
  const [nw,ne,sw,se,w,e]=entry.walks;
  perimeter(nw,ne,sw,se,w,e);
  function gap(a,b) {
    return [(a[0]+b[0])/2,(a[1]+b[1])/2,hypot(a[0]-b[0],a[1]-b[1])-a[4]-b[4]];
  }
  const north=gap(nw,ne),south=gap(sw,se);
  function apron([x,z],[X,Z],width,pad) {
    const [dx,dz]=unit(X-x,Z-z);
    assert.ok(width>6 && width<15 && hd.links.some(([a,b,c,d])=>
      hypot(a-(x+X)/2,b-(z+Z)/2)<12 || hypot(c-(x+X)/2,d-(z+Z)/2)<12));
    return [x-dx*pad,z-dz*pad,X+dx*pad,Z+dz*pad,width].map(cm);
  }
  entry.aprons=[apron(north,south,max(north[2],south[2])+2,-3.6),
    apron(w,e,max(w[4]*2-14.3-14.5,e[4]*2-13.7-13.9)+2,5)];
}
// Suseo Station. The other three arms already have national polygons.
{
  const {crossing,perimeter,surveyed}=await tile(21,17);
  perimeter(crossing(53385,[[37,0]]),crossing(34777,[[38,1]]),surveyed(19085),surveyed(34778));
  crossing(19470,[[50,3]]);
}
// Yongsan Station, the two carriageways of Hangang-daero.
{
  const {crossing}=await tile(-3,8);
  crossing(33644,[[50,1],[51,3]]);
}
// Dapsimni Station. Two municipal points describe the crossing, but
// only one carriageway has B3. Recover the spacing and shared centre
// from its two surveyed bands. Require a clear, aligned stop on the
// other carriageway before following those bands across the median.
{
  const {crossing,surveyed,perimeter,hd}=await tile(13,0);
  const east=crossing(14403,[[160,2]],14401);
  const [x,z,u,v,w]=east,[X,Z]=registry.get(14401);
  assert.ok(!hd.crossings.some(([a,b])=>hypot(a-x,b-z)<6));
  const pair=hd.crossings.filter(([a,b,U,V])=>hypot(a-X,b-Z)<5 && abs(U*u+V*v)>.99);
  assert.equal(pair.length,2);
  const [[a,b],[A,B]]=pair;
  const t=((a+A)/2-x)*u+((b+B)/2-z)*v;
  const depth=(abs((a-A)*u+(b-B)*v)-.4)*.5;
  assert.ok(abs(t)<2 && abs(depth-2)<.18);
  east[0]=cm(x+t*u);
  east[1]=cm(z+t*v);
  east[5]=cm(depth);
  const along=(x,z)=>(x-east[0])*u+(z-east[1])*v;
  const side=(x,z)=>(z-east[1])*u-(x-east[0])*v;
  assert.ok(hd.stops.some(([a,b,A,B])=>
    abs(along(a,b)-along(A,B))<.65 && abs(side(a,b)+side(A,B))<2.5 &&
    abs(side(a,b)-side(A,B))>1.8*w && min(along(a,b),along(A,B))> -14 &&
    max(along(a,b),along(A,B))< -2*depth-1));
  const inner=[east[0]+(depth+.2)*u,east[1]+(depth+.2)*v];
  perimeter(surveyed(14398),surveyed(14399),surveyed(14400),inner,
    surveyed(14401),crossing(31273,[[1,0]]));
}
// Wangsimni Station. The diagonal facility has no surveyed direction.
// Do not guess which corners it connects from the point alone.
{
  const {crossing}=await tile(10,1);
  crossing(29271,[[180,0],[182,1]]);
  // Move both bands together to the first continuous section past
  // the tapered tip of the island. A split in the mesh fails the fit.
  crossing(29274,[[175,1],[173,0]],null,3);
  crossing(29275,[[169,1],[210,6]]);
  crossing(11484,[[55,1],[56,0]]);
  crossing(25262,[[57,2]]);
}
// Seoul Station. The bus platforms themselves have no driveable mesh.
{
  const {crossing}=await tile(-1,2);
  crossing(26844,[[100,4]]);
}
// Cheongnyangni Station, west of the station square.
{
  const {crossing}=await tile(11,-4);
  crossing(14805,[[156,1]]);
}
// Saemunan-ro. Use the measured dividers only together with the
// pavement and B2 source they were checked against.
const asymmetric=JSON.parse(fs.readFileSync(url('data/roads/saemunan-lines.json')));
const [officeEast,palaceWest,refuge,squareSouth,squareNorth,plaza,turnBay,
  gangnamWest,gangnamEast,eastOfSquare,roundabout]=
  JSON.parse(fs.readFileSync(url('data/roads/through-lines.json')));
const gangnam=[gangnamWest,gangnamEast];
function approach(ch,hd,i,lines) {
  const {c,w,flags,pts}=ch.roads[i];
  return undivided(ch,hd,i,[paintKey(c,w,flags,pts),...lines]);
}
// A change in pavement width need not interrupt a measured stripe.
// Keep all road keys together. A different B2, crossing, or missing
// ribbon must leave the ordinary worker paint on every participating arm.
function continuous(ch,hd,ids,paths,{minX,minZ,maxZ,dashZ,maxWidth=18,cut}={}) {
  const keys=ids.map(i=>{
    const {c,w,flags,pts}=ch.roads[i];
    assert.ok(c>0 && c<=2 && (flags===2 || (cut?flags===6:!flags)) && w>8 && w<maxWidth);
    return paintKey(c,w,flags,pts);
  });
  const sig=stripeSignature(ch,hd,paths);
  assert.ok(sig && new Set(keys).size===keys.length);
  return {sig,keys,minX,minZ,maxZ,dashZ,cut,paths};
}
function undivided(ch,hd,i,lines) {
  const {c,w,flags,pts}=ch.roads[i];
  assert.ok((c>=2 && c<=4) && !flags && w>7 && w<16);
  assert.equal(lines[0],paintKey(c,w,flags,pts));
  const sig=stripeSignature(ch,hd,lines.slice(1));
  assert.ok(sig);
  return [sig,...lines];
}
// Gyeongbokgung Station. The B3 pair spans both one-way ribbons
// and the turning pocket. Cover only the surveyed opening and the
// gap between the lanes. Keep the crossing on its home tile.
{
  const {entry,ch,hd,surveyed}=await tile(-1,-3);
  const [outer,inner]=[[-494.5,-1047.2],[-490.3,-1047.2]].map(p=>surveyed(p,.2));
  assert.ok(outer[4]===14 && inner[4]===14.1 && outer[2]*inner[2]<-.98);
  const [a,b]=[23,24].map(i=>hd.crossings[i]);
  const {pts:p,w}=ch.roads[16];
  assert.ok(abs(w-5.2)<.01 && p.length===14);
  // On the slip lane the shorter B3 dimension goes across the road.
  // Both centres must follow the same A2 segment. Use their projected
  // separation for depth and the fitted lane width for the span.
  const x=p[8],z=p[9],[u,v]=unit(p[10]-x,p[11]-z);
  const along=([X,Z])=>(X-x)*u+(Z-z)*v;
  const left=along(a),right=along(b);
  for(const [X,Z,U,V,r,h] of [a,b]) {
    assert.ok(abs((X-x)*v-(Z-z)*u)<.55 && abs(U*u+V*v)<.14);
    assert.ok(r>=2 && r<=2.3 && h>=1.2 && h<=1.5);
  }
  assert.ok(left>0 && right<hypot(p[10]-x,p[11]-z) && abs(right-left-a[4]-b[4])<.2);
  const centre=(left+right)/2;
  entry.rotated=[23,24];
  // The ramp is an estimate between the two B3 pairs. Restrict it to
  // their shared refuge and leave the A4 nose at ordinary kerb height.
  const tips=[outer[0],inner[0],a[0],b[0]];
  assert.ok(tips.every(x=>x>refuge[0][0] && x<refuge.at(-1)[0]));
  entry.islands=[[min(...tips)-2,max(...tips)+2,refuge]];
  entry.walks=[[cm(x+centre*u),cm(z+centre*v),axis(u),axis(v),cm(w/2-.08),cm((right-left)/2-.2),1]];
  // Only the west and south arms here carry B3 crossings. On the
  // north the four offset 530 bars form one staggered stop line.
  function limit(i,X,Z) {
    const [x,z,a,b]=hd.stops[i],[u,v]=unit(z-b,a-x);
    assert.ok(hypot(x-X,z-Z)<.1);
    return [cm((x+a)/2),cm((z+b)/2),axis(u),axis(v),cm(hypot(a-x,b-z)/2)];
  }
  const north=limit(23,-477.8,-1068.2);
  for(const i of [22,24,25])assert.ok(hypot(hd.stops[i][0]-north[0],hd.stops[i][1]-north[1])<6);
  entry.openings=[[outer.slice(0,2),inner.slice(0,2),limit(29,-454.1,-1042.4),
    [...north.slice(0,4),8],limit(1,-466.4,-1009.4)]];
  entry.aprons=[[-499.5,-1047.5,-448,-1041.2,27.8],[-480,-1064,-473,-1049,16.8],
    [-456,-1040,-426,-1037.4,6.6],[-512,-1050.7,-497,-1048.7,12]];
}
{
  const {entry,ch,hd,crossing}=await tile(-2,-3);
  assert.ok(abs(ch.roads[166].w-13.2)<.01 && abs(ch.roads[170].w-14.8)<.01);
  entry.aprons=[[-762,-1049.3,-745,-1056,6.8],[-746,-1056,-724,-1060.5,7.2],
    [-725,-1060.7,-664,-1060.15,11],[-665,-1060.15,-644,-1060.1,5],
    // Start past the B2 stop. Duplicating the surface under its full
    // span would make a single bar look like two roads at one level.
    [-500.9,-1051,-495,-1050.3,21]];
  // Both B3 bands west of the fork belong to the next section. Only
  // replace the paint between that pair and the Gyeongbokgung stops.
  entry.through=continuous(ch,hd,[36,38,166,170,189,190,191,196],palaceWest,{minX:-762});
  // SXWK excludes the narrow branch and snapped its one crossing
  // onto four uninterrupted westbound lanes. Its position on the
  // branch is an estimate, just beyond the two B2 515 kerb ends.
  const {pts:p,w}=ch.roads[164],x=p.at(-2),z=p.at(-1);
  const near=([a,b])=>hypot(a-x,b-z)<25;
  assert.ok(w<6 && hypot(x+673.8,z+1068.9)<.1);
  assert.ok(![...registry.values()].some(near) && !hd.stops.some(near) && !hd.crossings.some(near));
  const sx=fs.readFileSync(url('public/data/seoul-crossings.bin'));
  const points=[];
  assert.equal(sx.toString('ascii',0,4),'SXWK');
  assert.equal(sx.length,10+sx.readUInt32LE(6)*14);
  for(let i=10;i<sx.length;i+=14) {
    const q=[sx.readInt32LE(i)/10,sx.readInt32LE(i+4)/10];
    if(near(q))points.push([...q,sx[i+12]/10]);
  }
  assert.deepEqual(points,[[-670.2,-1068.8,6.2]]);
  mouth({entry,ch,crossing},164,1,38,170,points[0]);
}

// East of Jung-gu Office. The aerial view shows a short crossing at
// the north alley. Both B2 501s continue across the worker estimate on
// the main road. Its real 530 stop bar is farther east, by the next
// junction. There is no surveyed width or point for the alley itself.
{
  const site=await tile(3,0),{ch,hd}=site;
  const [x,z]=ch.roads[133].pts;
  assert.ok(hypot(x-1845,z-234.1)<.1 && abs(ch.roads[133].w-3.4)<.01);
  const near=([a,b])=>hypot(a-x,b-z)<17;
  assert.ok(![...registry.values()].some(near) && !hd.crossings.some(near));
  const limits=hd.stops.filter(near);
  assert.ok(limits.length===1 && hypot(limits[0][0]-1849.2,limits[0][1]-234.3)<.1);
  const traces=hd.lanes.filter(([a,b,A,B,k,t])=>k===501 && t===111 &&
    min(a,A)<x-20 && max(a,A)>x+3 && max(abs(b-z),abs(B-z))<3);
  assert.equal(traces.length,2);
  mouth(site,133,1,135,134);
  site.entry.through=continuous(ch,hd,[134,135],officeEast);
}

// Gwanghwamun. The two surveyed U-turn arrows and a reversing
// lane 1 movement confirm the opening between the B2 yellow endpoints.
const {pavement,east,islands,north:forecourt,gate}=JSON.parse(fs.readFileSync(url('data/ngii/sejong-kerbs.json')));
// The reverse lanes on the right of the square use the same dash rows
// as the approach opposite. The survey records dash style, not phase.
const square={maxWidth:20,dashZ:-682};
{
  const {entry,ch,hd,crossing,surveyed,perimeter}=await tile(-1,-2);
  entry.undivided=undivided(ch,hd,5,asymmetric[1]);
  entry.branches=[1,4,22].map((r,i)=>undivided(ch,hd,r,asymmetric[i+2]));
  entry.kerbed=approach(ch,hd,53,eastOfSquare);
  // One full cross-section per entrance. The two raised bands have a
  // different source width, so the ordinary width-match test skips them.
  const entrances=JSON.parse(fs.readFileSync(url('data/roads/saemunan-entrances.json')));
  for(const [i,key,x,z,j,h,pair] of entrances) {
    const {c,w,flags,pts}=ch.roads[i];
    assert.equal(key,paintKey(c,w,flags,pts));
    const k=j*2,[u,v]=unit(pts[k+2]-pts[k],pts[k+3]-pts[k+1]);
    assert.ok(abs((x-pts[k])*v-(z-pts[k+1])*u)<.02);
    (entry.walks??=[]).push([x,z,axis(u),axis(v),cm(w/2),h,pair]);
    // For a split crossing, include both centres to match terrain cuts.
    if(c===5) {
      (entry.entrances??=[]).push(key);
      for(const offset of pair?[-h-.2,h+.2]:[0])
        (entry.sides??=[]).push([cm(x+u*offset),cm(z+v*offset),cm(w),1]);
    }
  }
  assert.ok(abs(ch.roads[41].w-19.4)<.01);
  entry.verge=[41,pavement.profile.filter(([z])=>z<=-523),
    {49:east[0].profile.filter(([z])=>z<=-517),52:east[1].profile}];
  const {corner}=forecourt.east;
  const [x0,z0,x1,z1]=ch.roads[61].pts;
  const [u,v]=unit(x1-x0,z1-z0);
  const [a,b]=ch.roads[58].pts.slice(-2);
  assert.ok(hypot(x0-a,z0-b)<.01 && cm(ch.roads[61].w)===12.6 && ch.roads[58].w===11);
  assert.ok(hypot(ch.roads[66].pts[0]-x0,ch.roads[66].pts[1]-z0)<.02 && ch.roads[66].w===6);
  // Only 61 turns. Terminate the overlapping 58 paving at the first
  // row of 61. The back of the paving and last 7 m of blend into the
  // side road are estimates. Both halves share one A4 corner point.
  // Older sidewalk workers interpret verge[3] as a two-arm corner.
  // Keep the three-arm paving private to the validated continuation.
  const turn={side:66,width:3,main:61,lead:58,west:forecourt.west.profile,east:forecourt.east.profile,
    seam:[x0-10.3*v,z0+10.3*u,z0+6.3*u].map(cm),back:[-58.2,-857.1],apex:[-63.1,-860],
    edge:[...corner.slice(-3),[-46,-861.5]],mainPath:corner.slice(0,10),sidePath:corner.slice(9,-2).reverse()};
  entry.through=continuous(ch,hd,[41,49,52],squareNorth,{...square,minZ:-675});
  // Bound both ends at the crossings. The long western road continues
  // beyond this section on both sides, including a marked U-turn north.
  entry.forecourt=continuous(ch,hd,[41,52,58,61],plaza,{...square,minZ:-853,maxZ:-675});
  entry.forecourt.corner=turn;
  const lower=crossing(30532,[[66,4]]);
  const upper=crossing(1986,[[67,1]]);
  crossing(30621,[[48,1]]);
  perimeter(surveyed(36383),surveyed(31200),surveyed(45498));
  // The worker estimates an extra zebra on the north arm. Its setback
  // follows the widest transverse road. Only retire it when the real
  // south and side road crossings both landed.
  const [jx,jz,jX,jZ]=ch.roads[58].pts;
  const [dx,dz]=unit(jX-jx,jZ-jz),offset=ch.roads[53].w/2+2+1.8;
  entry.duplicates=[[cm(jx+dx*offset),cm(jz+dz*offset),...surveyed(36387).slice(0,2),...surveyed(2014).slice(0,2)]];
  // KT, at the east kerb of the square. B3 labels all three bands
  // 5321. The city lists two zebra bands. The southern strip is red
  // in the aerial view. Change its appearance only, never its use.
  assert.ok(registry.get(36387)[2].startsWith('이단'));
  const strip=surveyed([-68.8,-671.6],.1);
  const pair=[surveyed([-68.6,-674.1],.1),surveyed(36387)];
  assert.ok(strip[5]===1.2 && pair.every(b=>b[5]===1.4 && b[4]===10.7));
  entry.redBand=[strip,...pair].map(b=>b.slice(0,2));
  const p=turns.filter(([x,z])=>abs(x+77)<2 && z>-924 && z<-887);
  assert.equal(p.length,2);
  const ends=hd.lanes.filter(([,,,,k])=>k===501).flatMap(([a,b,c,d])=>[[a,b],[c,d]])
    .filter(([a,b])=>abs(a+79)<.55 && b>-928 && b<-901).sort((a,b)=>a[1]-b[1]);
  assert.equal(ends.length,2);
  const [[x,z],[X,Z]]=ends;
  assert.ok(hd.links.some(([a,b,c,d,k])=>k===1 && abs(a-x)<1 && b>z && b<Z && c<a-1 && d<b));
  entry.turn=[x,z,X,Z].map(cm);
  // Keep the original white, broken U-turn opening. Its position is
  // fixed by the B2 ends, A2 turn and the two arrows. Pitch is estimated.
  const [a0,b0]=turnBay[2].slice(-2),[,a1,b1]=turnBay[0];
  assert.ok(hypot(a0-x,b0-z)<.08 && hypot(a1-X,b1-Z)<.08);
  // The transverse 501 was traced at the zebra edge. Its centreline
  // needs room for half the paint (8 cm) and 3 cm of clearance. Draw
  // both ends and the longitudinal strokes from the same two points.
  const [cx,cz,ux,uz,,depth]=surveyed([-78.4,-933.2],.1);
  const cap=turnBay.at(-1),left=turnBay[2],right=turnBay[3];
  for(const [path,i,j] of [[left,1,3],[right,right.length-2,1]]) {
    assert.ok(cap[j]===path[i] && cap[j+1]===path[i+1]);
    const shift=depth+.11-(cap[j]-cx)*ux-(cap[j+1]-cz)*uz;
    assert.ok(shift>0 && shift<.1);
    path[i]=cap[j]=cm(cap[j]+shift*ux);
    path[i+1]=cap[j+1]=cm(cap[j+1]+shift*uz);
  }
  // 176 and 195 stop 3.77 m apart. Put the discontinuity inside the
  // unpainted 5 m of one period, keeping all the lanes in phase. The
  // next block has its own phase on the far side of the wide crossing.
  const dashZ=cm(turnBay[14].at(-1)+.04);
  assert.ok(turnBay[14][0]===212 && turnBay[15][0]===212 &&
    dashZ-5<turnBay[15][2] && turnBay[15][2]<dashZ-.04);
  entry.turnBay=continuous(ch,hd,[41,61,63],[...turnBay,[212,a0,b0,a1,b1]],
    {...square,dashZ,minZ:-934,maxZ:-853});
  // Both municipal crossings lead to the same A4 refuge. Fit their
  // extents to the two pairs of kerbs. Keep their original records for
  // workers with no refuge. The path across the island is a low ramp.
  const {profile:rim}=gate.island;
  function fitWalk(walk,outer,side) {
    const [x,z,u,v,,h]=walk;
    const inner=rim.map(p=>[p[0],p[side]]);
    // Intersect the walk axis with each measured edge.
    const hit=edge=>{
      for(let i=1;i<edge.length;i++) {
        const [a,b]=edge[i-1],[c,d]=edge[i];
        const t=((x-a)*u+(z-b)*v)/((c-a)*u+(d-b)*v);
        if(t>=0 && t<=1)return (a+(c-a)*t-x)*v-(b+(d-b)*t-z)*u;
      }
      assert.fail('missing crossing kerb');
    };
    const l=hit(outer),r=hit(inner),m=(l+r)/2;
    assert.ok(l<0 && r>0 && abs(m)<1.2 && r-l>4 && r-l<7);
    // The axis hits both kerbs, but they curve away on either side.
    // Overlap 12 cm underneath to keep the middle 2 m continuous.
    return [entry.walks.indexOf(walk),cm(x+m*v),cm(z-m*u),u,v,cm((r-l)/2+.12),h,0];
  }
  const bend=gate.east.corner;
  assert.ok(cm(ch.roads[63].w)===13.8 && cm(ch.roads[67].w)===13.2);
  // The two B2 515s bound the outside of the northbound lanes. At
  // their turns the game ribbons leave a hole in the junction. Bound
  // the supporting asphalt by those ends and the measured island tip.
  const [,tipX,tipZ]=turnBay[17],[,noseX,noseZ]=turnBay[18];
  assert.ok(hypot(tipX+60.13,tipZ+880.58)<.02 && hypot(noseX+59.23,noseZ+865.71)<.02);
  const aprons=[[tipX-1.6,tipZ-8,tipX-1.6,tipZ+.4,5],
    [noseX-2.4,noseZ-9,noseX-2.4,noseZ+1,5.4]];
  // Both halves of the turn share the A4 vertex, with the back of
  // the paving and the asphalt fan centre estimated from the ribbons.
  entry.turnBay.footway={main:63,side:67,east:gate.east.profile,edge:[...bend,[-43,-883]],
    mainPath:bend.slice(0,7),sidePath:bend.slice(6,-3).reverse(),
    back:[-58.4,-885],apex:[-63.3,-883],aprons:aprons.map(a=>a.map(cm)),
    island:[-58.8,-54.5,rim],walks:[fitWalk(lower,corner,2),fitWalk(upper,bend,1)]};
}
{
  const {entry,ch,hd,perimeter,surveyed,crossing}=await tile(-1,-1);
  // Salvation Army Hall. B3 records the actual crossing north of the
  // junction. The city point lies beside the southern ramp of that band.
  entry.undivided=undivided(ch,hd,0,asymmetric[0]);
  const [x0,z0]=registry.get(51280);
  const group=(await hdChunk({tx:-1,tz:-1})).survey.raised.filter(g=>g.length===1 &&
    hypot(g[0][0]-x0,g[0][1]-z0)<5);
  assert.equal(group.length,1);
  const [[a,b,,,w,h]]=group[0];
  const north=crossing([a,b],[[0,0]]);
  assert.ok(abs(north[4]-w)<1);
  north[5]=h;
  crossing(51281,[[4,3]]);
  entry.junction=[-475,-405,17.5];
  const [x,z]=ch.roads[27].pts;
  assert.ok(hypot(x+72.9,z+545.1)<.02);
  entry.verge=[27,pavement.profile.filter(([z])=>z>=-590),{66:east[0].profile}];
  const {corner,returnEdge}=east[0];
  assert.equal(ch.roads[59].w,14.4);
  assert.ok(hypot(ch.roads[59].pts.at(-2)+65.9,ch.roads[59].pts.at(-1)+440.1)<.02);
  const join=corner.findIndex(([x,z])=>z> -434.5);
  assert.ok(join>1 && join<corner.length-2);
  // The join of the outside paving and the approach to the B2 530
  // stop are estimates. Both sides meet at the same surveyed kerb.
  entry.verge.push({side:59,main:66,back:[-52,-438],edge:[...returnEdge,[-38,-427.25]],
    mainPath:corner.slice(0,join+1),sidePath:corner.slice(join).reverse()});
  entry.through=continuous(ch,hd,[27,66,65],squareSouth,square);
  entry.islands=islands.map(({profile},i)=>{
    const [l,r]=i===0?[-102,-93.5]:[-61.8,-54];
    const [a,b]=profile.find(([x])=>x===l).slice(1);
    const bands=hd.crossings.filter(([x,z,u])=>x>l && x<r && abs(u)>.99 && z>a-14 && z<b+14);
    for(const sign of [-1,1])assert.equal(bands.filter(([,z])=>sign*(z-(a+b)/2)>0).length,2);
    return [l,r,profile];
  });
  // On both arms an inner bus lane reaches the stop bar alongside the
  // refuge. The split road meshes leave a gap across the B3 bands here.
  // Bound the infill by the surveyed stop bar and island nose, and by
  // the inner asphalt edges. Do not extend it through a bus platform.
  function busLane(i,north,south) {
    const [l,r,profile]=entry.islands[i];
    const [a,b]=[profile[0][0],profile.at(-1)[0]];
    const edge=(id,side,x)=>{
      const {pts:p,w,flags}=ch.roads[id];
      assert.ok(flags===2 || flags===6);
      for(let k=2;k<p.length;k+=2) {
        const t=(x-p[k-2])/(p[k]-p[k-2]);
        if(t>=0 && t<=1)return p[k-1]+t*(p[k+1]-p[k-1])+side*w/2;
      }
      assert.fail('missing approach to refuge');
    };
    const section=x=>{
      const n=edge(north,1,x),s=edge(south,-1,x);
      assert.ok(s>n && s-n<5);
      return [(n+s)/2,s-n];
    };
    const [z,w]=section(a),[Z,W]=section(b);
    const x=(l+r)/2,[m,d]=section(x);
    assert.ok(abs(m-z-(Z-z)*(x-a)/(b-a))<.25);
    assert.ok(hd.stops.some(([u,v,U,V])=>abs(u-(i?b:a))<1 && abs(u-U)<.5 &&
      abs((v+V)/2-m)<2 && abs(v-V)>3));
    for(const dir of [-1,1])assert.ok(hd.links.some(([u,v,U,V,k])=>k===1 &&
      (U-u)*dir>0 && (u-x)*(U-x)<=0 && abs(v+(V-v)*(x-u)/(U-u)-m)<5));
    return [a,z,b,Z,max(w,W,d)+1].map(cm);
  }
  entry.aprons=[busLane(0,34,36),busLane(1,61,62)];
  perimeter(surveyed(23200),surveyed(46713),surveyed(46716),surveyed([-77.7,-394.7]));
}
// Yeouinaru. The road is 3+1, with a double yellow off the pavement
// axis. Keep both crossing pairs on the tile that owns the stop bars.
{
  const {bearing,west,east,south,bands}=
    JSON.parse(fs.readFileSync(url('data/roads/yeouinaru-lines.json')));
  const a=await tile(-9,8),b=await tile(-8,9);
  for(const p of bands)a.surveyed(p,.18);
  a.entry.through={...continuous(a.ch,a.hd,[59],west),bearing};
  b.entry.through={...continuous(b.ch,b.hd,[2],east),bearing};
  const {c,w,flags,pts}=a.ch.roads[56];
  a.entry.undivided=undivided(a.ch,a.hd,56,[paintKey(c,w,flags,pts),...south]);
}
// Split carriageways east of Gangnam. The common station for all
// divider dashes must survive a chunk boundary at an oblique angle.
{
  const {bands,core,westArm,southArm,continuation,bearing,islands,aprons}=
    JSON.parse(fs.readFileSync(url('data/roads/teheran-lines.json')));
  const [x,z,u,v]=bearing;
  for(const tz of [14,15]) {
    const {entry,ch,hd,surveyed}=await tile(9,tz);
    const focus=tz===14;
    const lines=focus?core:westArm;
    const road=continuous(ch,hd,focus?[69,70,75,83,13,16]:[45,61,57,59],lines);
    // Both chunks have the twelve bands. Only the tile which owns
    // the end curves needs to emit the kerbs or the seam support.
    for(const id of [35,36,292,293,297,298,299,300,301,302,303,304])surveyed(bands[id],.25);
    entry.through={...road,bearing};
    const point=(s,t)=>[x+s*u-t*v,z+s*v+t*u].map(cm);
    // Every correction is anchored to an existing B3 band, including
    // in the neighbouring tile. Do not let aspect ratio decide the
    // direction at the two driveways, which are under 4 m wide.
    function fit(id,s,t,w,h,main=false) {
      const at=bands[id];
      const [a,b]=surveyed(at,.25);
      const index=hd.crossings.findIndex(p=>hypot(p[0]-a,p[1]-b)<.02);
      assert.ok(index>=0 && hypot(...point(s,t).map((q,j)=>q-at[j]))<1.2 && w>=h);
      (entry.bands??=[]).push([index,...point(s,t),axis(main?u:-v),axis(main?v:u),w,h]);
    }
    fit(299,-2.45,-19.1,4.62,1.4);
    fit(300,-2.45,-22.32,4.3,1.4);
    fit(379,-111.25,-19.42,3.6,1.4);
    fit(380,-111.45,-22.64,3.2,1.4);
    fit(378,-81.4,21.94,1.67,1.49);
    fit(377,83.9,20.1,1.76,1.49);
    const {c,w,flags,pts}=ch.roads[focus?74:42];
    assert.equal(c,5);
    entry.entrances=[paintKey(c,w,flags,pts)];
    entry.sides=[[...point(...(focus?[83.9,20.1]:[-81.4,21.94])),cm(w)]];
    if(focus) {
      // The rounded extent of the second band covers the entire
      // 505 cap. Leave its measured 16 cm stripe clear of the bars.
      fit(282,193,-.24,15.5,1.76,true);
      fit(375,163.2,-19.8,4.68,1.4);
      fit(376,163.1,-23.05,3.8,1.4);
      fit(374,161.4,21.3,4.2,2.77);
      fit(371,273.16,-22.07,4.18,1.4);
      fit(373,270.9,24,3.62,1.4);
      entry.islands=islands;
      entry.aprons=aprons;
    } else {
      entry.undivided=approach(ch,hd,44,southArm);
      entry.branches=[approach(ch,hd,39,continuation)];
    }
  }
}
// Gangnam Station. Only the dashed median bus lines joining the two
// approaches within the verified junction. No red fill across the box.
{
  const {entry,surveyed,hd,ch}=await tile(8,15);
  const {areas}=JSON.parse(fs.readFileSync(url('data/ngii/gangnam-safety.json')));
  assert.equal(areas.length,4);
  entry.safety=areas.map(({corner,curve})=>{
    const [x,z]=corner;
    assert.ok(hd.stops.some(([a,b,A,B])=>min(hypot(a-x,b-z),hypot(A-x,B-z))<9));
    return [corner,...curve];
  });
  // On the two eastern corners the slip road and the through lanes do
  // not quite cover the space below the marking. Continue the paving
  // from the inner corner to just over half the length of each arm.
  // The extent is an estimate on the game mesh, not an extra lane.
  entry.aprons=entry.safety.filter(([[x]])=>x>4377).map(([c,a,...p])=>{
    const b=p.at(-1),l=hypot(b[0]-c[0],b[1]-c[1]);
    const x=c[0]+.28*(b[0]-c[0]),z=c[1]+.28*(b[1]-c[1]);
    return [x,z,x+.56*(a[0]-c[0]),z+.56*(a[1]-c[1]),.56*l].map(cm);
  });
  assert.equal(entry.aprons.length,2);
  // The registered zebra crosses the narrow side street. The worker
  // had inferred a second, much wider one on the through carriageway.
  const [x,z,u,v]=surveyed(37070,6);
  const {c,w,flags,pts:[a,b,A,B]}=ch.roads[100], [dx,dz]=unit(A-a,B-b);
  assert.ok(c===5 && flags===2 && abs((x-a)*dz-(z-b)*dx)<2 && abs(u*dx+v*dz)>.99);
  entry.sides=[[x,z,cm(w)]];
  entry.duplicates=[[4320.9,7633.5,x,z]];
  const ends=hd.lanes.filter(([,,,,k])=>k===501).flatMap(([a,b,c,d])=>[[a,b],[c,d]]);
  const [start,end]=[[4403,7599],[4431.5,7588.3]].map(([x,z])=>ends.find(([a,b])=>hypot(x-a,z-b)<.55));
  assert.ok(start && end);
  assert.ok(turns.some(([a,b])=>hypot(a-start[0],b-start[1])<3));
  assert.ok(hd.links.some(([a,b,c,d,k])=>k===1 && hypot(a-4408,b-7598)<2 && d>b+1));
  entry.turn=[...start,...end].map(cm);
  entry.bus=bus.filter(({properties:p,geometry:g})=>p.EVE_CDE==='001' && p.STAT_CDE==='001' &&
    p.A058_KND_C==='017' && p.A058_KND2_==='002' && g.coordinates.length===2 &&
    g.coordinates.every(q=>{const [x,z]=local(q);return hypot(x-4377,z-7605)<23;}))
    .map(f=>f.geometry.coordinates.flatMap(local).map(cm));
  assert.equal(entry.bus.length,2);
  // Resolve the two carriageways together, independently on each
  // side of the junction. The east-west U-turn openings stay intact.
  assert.equal(gangnam.length,2);
  const full=await hdChunk({tx:8,tz:15});
  const project=await busProjection(full);
  const approaches=[[0,19,113,103],[2,3,118,121,126]];
  entry.busArms=gangnam.map((rows,i)=>{
    const {paths,cut}=joinApproach(rows,full.survey.medians,project);
    return continuous(ch,full,approaches[i],paths,{maxWidth:23,cut});
  });
  entry.busSig=streetSignature(ch,full,true);
  assert.ok(entry.busSig);
  const paths=full.survey.paths.map(p=>busGuide(p,entry.bus,entry.busArms));
  assert.deepEqual(paths.filter(i=>i>=0).sort(),[0,1],'one verified B2 path per A058 bus guide');
}

// Seoul records [facility, side street, segment]. Check the turn onto
// each street against the current road tile and retain its signature.
for(const [tx,tz,arms] of [
  [-11,15,[[25400,42,1],[5971,15,1]]], // Daebangcheon and KMA
  [-5,2,[[40841,100,1]]], // Ahyeon
  [-8,2,[[45226,194,0]]], // Sinchon
  [-7,2,[[45229,26,0],[22132,161,1]]],
  [15,24,[[44494,59,0],[44495,8,1]]],
  [21,-8,[[16706,46,0]]], // Mangu
  [22,-8,[[16316,94,0],[16312,64,0],[33652,227,0]]]
]) {
  const {crossing}=await tile(tx,tz);
  for(const [id,r,j] of arms)crossing(id,[[r,j]],null,0,true);
}
for(const [tz,i,...paths] of JSON.parse(fs.readFileSync(url('data/roads/donhwamun-lines.json')))) {
  assert.ok(!tiles['2,'+tz]);
  const {ch,hd,entry}=await tile(2,tz);
  entry.undivided=undivided(ch,hd,i,paths);
}
// Saetgang. One measured lane turns into lane 4. Its 22 m map ribbon
// overlaps the two through arms carrying the actual 501 pair.
{
  const {ch,hd,entry}=await tile(-9,10);
  const source=JSON.parse(fs.readFileSync(url('data/roads/saetgang-lines.json')));
  const keys=source.arms.map(([i,key])=>{
    const {c,w,flags,pts}=ch.roads[i];
    assert.ok((c===1 || c===2) && flags===2 && w>16);
    assert.equal(key,paintKey(c,w,flags,pts));
    return key;
  });
  const paths=Object.values(source.lines);
  assert.ok(paths.every(([type,...p])=>[111,211,212].includes(type) && p.length>=4 && !(p.length%2)));
  // Reject a changed B2 median or either end moving off the survey.
  for(const id of ['B223BG018733','B223BG018767']) {
    const [type,x,z,...p]=source.lines[id];
    assert.equal(type,111);
    assert.ok(hd.lanes.some(([a,b,A,B,k,t])=>k===501 && t===111 &&
      hypot(x-a,z-b)<.08 && hypot(p.at(-2)-A,p.at(-1)-B)<.08));
  }
  entry.connector=[stripeSignature(ch,hd,paths),keys,...paths];
}
// Samgakji Station. One stop marks the inner bus lane. A second
// covers the parallel lanes beyond the island. Two pairs of B3
// pedestrian bands separate those stops from the cross street.
{
  const tx=-1,tz=6,key=tx+','+tz;
  const hd=await hdChunk({tx,tz});
  const ch=decodeChunk(Uint8Array.from(fs.readFileSync(url('public/chunks/c_-1_6.bin'))).buffer);
  const p=hd.survey.medians.find(q=>hypot(q.at(-2)+372.92,q.at(-1)-3447.76)<.04);
  assert.ok(p?.sides && !p.refs.length);
  const [x,z]=p.slice(-2),[u,v]=unit(x-p.at(-4),z-p.at(-3));
  const along=(a,b)=>(a-x)*u+(b-z)*v,across=(a,b)=>(b-z)*u-(a-x)*v;
  const bars=hd.stops.filter(([a,b,c,d])=>max(abs(along(a,b)),abs(along(c,d)))<2 &&
    min(across(a,b),across(c,d))>=0 && max(across(a,b),across(c,d))<32);
  assert.equal(bars.length,2);
  const widths=bars.map(([a,b,c,d])=>abs(across(a,b)-across(c,d))).sort((a,b)=>a-b);
  assert.ok(widths[0]>3 && widths[0]<4 && widths[1]>18);
  const zebra=hd.crossings.filter(([a,b,U,V,w])=>
    along(a,b)>2 && along(a,b)<11 && abs(U*u+V*v)>.99 && w>=8);
  for(const side of [-1,1])assert.equal(zebra.filter(([a,b])=>side*across(a,b)>0).length,2);
  const {pts,c,w,flags}=ch.roads[42];
  assert.ok(c===2 && w>10 && !flags);
  const start=along(pts[0],pts[1]),end=along(pts.at(-2),pts.at(-1));
  assert.ok(min(start,end)>22 && max(start,end)<26 && across(pts[0],pts[1])<-7 &&
    across(pts.at(-2),pts.at(-1))>18);
  for(const [i,j] of [[26,0],[8,-2]]) {
    const road=ch.roads[i];
    assert.equal(road.c,1);
    assert.deepEqual(road.pts.slice(j,j?undefined:2),pts.slice(j,j?undefined:2));
  }
  const entry=tiles[key]??={sig:stationSignature(ch,hd)};
  entry.corridor=streetSignature(ch,hd,true);
  (entry.stopPairs??=[]).push([x,z,cm(min(start,end))]);
  // Support the outer end of B2198F020260 (530) and both B3
  // bands 3089/3090. A short outward taper at the split also clears
  // the outside of A2241C800422 without changing the main lane axis.
  const road=ch.roads[8];
  entry.curb=[8,3522913990,-385.3,0,-383.61,0.1,-381.92,0.45,-380.22,0,-362.4,0,-356.49,0.54,-354.8,1.29,-353.1,1.29,-351.69,1.16,-351.45,1.1,-350.27,0.86,-348.86,0.84,-347.44,0.62,-346.03,0.11,-344.61,0];
  assert.equal(paintKey(road.c,road.w,road.flags,road.pts),entry.curb[1]);
  // NGII B2 3581, 3583/85/87/89/91, 3593, 0253, 3592, 3100/01/02
  // and the north half of 1134. Five 503s turn into 506s before the bar.
  // Only replace the kerb stroke from the split to B2198F020260.
  const lines=[
    [211,-396.45,3496.52,-385.16,3481.49,-372.67,3464.71,-364.18,3453.29],
    [212,-393.87,3498.45,-383.71,3484.73],
    [212,-391.33,3500.36,-379.15,3484.03],
    [212,-388.83,3502.23,-378.97,3489.06],
    [212,-386.33,3504.1,-380.25,3496.07,-374.26,3487.95],
    [212,-383.87,3505.95,-374.01,3492.83],
    [211,-383.71,3484.73,-372.2,3469.12,-361.68,3454.86],
    [211,-379.15,3484.03,-373.54,3476.51,-362.15,3460.95,-358.97,3456.58],
    [211,-378.97,3489.06,-371.26,3478.65,-362.54,3466.81,-356.34,3458.28],
    [211,-374.26,3487.95,-362.7,3472.19,-353.71,3459.92],
    [211,-374.01,3492.83,-361.63,3476.01,-351.08,3461.57],
    [211,-367.99,3490.88,-355.98,3475.26,-348.78,3465.76,-347.45,3463.91],
    [211,-381.34,3507.85,-368.11,3490.8],
    [212,-381.11,3508.02,-367.88,3490.97]
  ];
  entry.dividers={sig:stripeSignature(ch,hd,lines),keys:[entry.curb[1]],edge:[-376,-355],paths:lines};
  // End the fitted sidewalk flush with the corner just north of
  // 3090. Use B223AF023577 for support beyond the crossing and
  // blend the kerb back to its existing tangent (estimated).
  entry.arc=[[-341.97764,3457.52646],[-341.384,3456.296],[-340.923,3455.373],[-340.37,3454.453],
    [-339.684,3453.581],[-338.84,3452.825],[-337.815,3452.354],[-336.718,3452.09]];
}
const platforms=await platformWalks(registry.values(),hdChunk);
assert.ok(Object.keys(platforms).length>=35,'missing A4 / B3 joins');
const streets={},paved=new Set();
for(const [key,city] of registeredWalks(registry.values())) {
  const [tx,tz]=key.split(',').map(Number);
  const file=url('public/chunks/c_'+tx+'_'+tz+'.bin');
  if(!fs.existsSync(file))continue;
  const hd=await hdChunk({tx,tz});
  if(!hd?.survey?.medians?.length)continue;
  const ch=decodeChunk(Uint8Array.from(fs.readFileSync(file)).buffer);
  // Before the carriageway is fitted to the 501 pair, its nominal
  // edge leaves space for two short inner sidewalks. One would land
  // on the centre paint and one would overlap the surveyed island.
  if(tx===-1 && (tz===6 || tz===7)) {
    const i=tz===6?10:56,{w,c,flags}=ch.roads[i];
    assert.ok(c===1 && (flags&2) && cm(w)===(tz===6?12.8:19.6));
    const island=hd.survey.platforms.find(({profile:[[x,z]]})=>hypot(x+420.78,z-3522.76)<.05);
    assert.ok(island && island.owned===(tz===6));
    const entry=tiles[key]??={sig:stationSignature(ch,hd)};
    entry.corridor=streetSignature(ch,hd,true);
    entry.innerWalk=[i,...island.profile[0].slice(0,2).map(cm)];
  }
  const pairs=medianWalks(city,hd,tx,tz).filter(([x,z])=>!tunnels.some(t=>inside(t,x,z)));
  if(pairs.length) {
    const entry=tiles[key]??={sig:stationSignature(ch,hd)};
    entry.corridor=streetSignature(ch,hd);
    for(const p of pairs) {
      const own=Math.floor(p[0]/500)===tx && Math.floor(p[1]/500)===tz;
      (entry[own?'walks':'edges']??=[]).push(p);
    }
  }
  for(const {axis,strip,bars,zone} of stopBoxes(ch.roads,hd)) {
    if(tunnels.some(t=>inside(t,axis[0],axis[1])))continue;
    const entry=tiles[key]??={sig:stationSignature(ch,hd)};
    entry.corridor=streetSignature(ch,hd,true);
    assert.ok(entry.corridor);
    // The same two surveyed bars can be seen from opposite tiles.
    // Both approaches need the axis. Only one owns the pavement.
    if(zone)entry.keepClear=[!paved.has(bars),...keepClear];
    if(!paved.has(bars)) {
      (entry.aprons??=[]).push(strip);
      paved.add(bars);
    }
    (entry.stopPairs??=[]).push(axis);
  }
  const arms=throughStreets(ch.roads,hd,city);
  for(const row of arms) {
    const band=sideCrossing(row,ch,hd,city);
    if(!band)continue;
    const [x,z]=band;
    if(Math.floor(x/500)!==tx || Math.floor(z/500)!==tz || tunnels.some(t=>inside(t,x,z)))continue;
    if(!tiles[key]?.walks?.some(([a,b])=>hypot(a-x,b-z)<6))row.push(band);
  }
  if(arms.length)streets[key]=[streetSignature(ch,hd),...arms];
}
// Samgakji. 530s B2198F020236 and 0929 terminate on 515s
// B223AF023093/3399 and B223AF023559/3561. The shoulder offsets
// fit these endpoints. The tapers between them are estimates.
{
  const ch=decodeChunk(Uint8Array.from(fs.readFileSync(url('public/chunks/c_-1_7.bin'))).buffer);
  const hd=await hdChunk({tx:-1,tz:7});
  const entry=tiles['-1,7']??={sig:stationSignature(ch,hd)};
  assert.ok(tiles['-2,7'].keepClear?.[0] && entry.keepClear?.[0]===false);
  entry.corridor=streetSignature(ch,hd,true);
  assert.ok(entry.corridor);
  // Interpolate metres added at each projected x on straight roads
  // (index, paint key, then x / offset pairs). Reject a changed path.
  tiles['-2,7'].curb=[35,1552768267,-507.45,0,-494.57,2.69,-487.21,2.97,-485.37,2.9,-483.54,2,-481.49,0];
  // The other shoulder turns west along B223AF023272. Interpolate
  // the last four metres to the side road. The north half-fillet
  // follows B223AF023559 with a 35 cm clearance on the kerb side.
  tiles['-2,7'].returnCurb=[21,154815338,-515,0,-511.6,.7,-509.2,1.85,-507.4,2.93,-505.6,4.06,
    -503.8,5.6,-502,8.5,-499.27,9.1,-495.64,8.4,-493.8,7.7];
  entry.curb=[60,3628313965,-492.1,0,-488.68,.4,-486.97,1.14,-485.26,.64,-483.55,.05,-470,0];
  entry.arc=[[-492.84,3589.24],[-492.84,3589.24],[-494.37,3589.5],[-495.57,3589.91],
    [-496.93,3590.13],[-498.76,3590.3],[-500.61,3590.28],[-502.06,3590.2]];
  // Project the measured lines up to the next A2 1/2 split
  // (A223AF023169/3170). Use the midpoints of the two 501 ends.
  // B2198F020911, 1337, B223AF023549, B2198F021336 and
  // B223AF023767/3768/3097. Resample bends to within 4 cm.
  const paths=[
    [111,-480.32,3597.27,-472.7,3586.77,-460.93,3570.78,-453.14,3560.19,-440.23,3542.43],
    [111,-479.83,3597.92,-469.9,3584.31,-458.12,3568.27,-445.96,3551.73,-439.57,3542.93],
    [311,-483.13,3595.26,-477.22,3587.26,-472.04,3580.12,-463.05,3567.93,-452.37,3553.23,-443.07,3540.3],
    [211,-437.0,3544.85,-447.03,3558.61,-456.74,3571.85,-468.84,3588.29,-477.16,3599.91,-475.78,3600.88,-474.48,3601.9,-470.02,3596.56,-464.95,3590.57,-460.0,3580.23,-457.36,3574.64,-444.28,3558.01,-435.09,3546.28]
  ];
  // Keep additional strokes separate. An older worker would draw
  // them over its own divider estimates without replacing them.
  const incoming=[
    // B223AF023266/3267 end on the north 530. Only continue as
    // broken lines along the adjoining B223AF023551/3550.
    [211,-473.76,3577.36,-485.54,3593.44],
    [211,-478.35,3578.55,-487.94,3591.62],
    [212,-445.46,3538.51,-455.38,3552.29,-468.99,3570.86,-473.76,3577.36],
    [212,-447.9,3536.69,-460.6,3554.31,-474.24,3572.91,-475.11,3574.17,-478.35,3578.55]
  ];
  for(const rows of [registry.values(),hd.crossings])for(const [x,z] of rows)
    assert.ok(!inside(keepClear,x,z),'recheck Samgakji crossings');
  const axis=[1,2,-2,-1].map(i=>round(500*(paths[0].at(i)+paths[1].at(i)))/1000);
  // The widened carriageway covers two interior footway nodes.
  // Fit them to the estimated centre of the 4 m walk, preserving
  // the junctions at both ends and the original 2.6 m path width.
  const walk=[39,242512054,-404.44,3541.39,-381.62,3514.56];
  entry.approach={walk,incoming,sig:stripeSignature(ch,hd,paths.concat(incoming)),other:[56,3288608920],axis,paths};
  // Continue 3097/98/99, 3354 and 3772 through 3580-3591. Split
  // B2198F021134 on the overlap: the south ribbon supports only
  // 43.5% of the entire pair. Retain the left solid and right dash.
  const lines=[
    [211,-435.09,3546.28,-428.07,3537.33,-420.5,3527.69,-407.22,3510.72,-402.27,3504.28,-396.45,3496.52],
    [212,-411.61,3521.26,-400.34,3506.91,-393.87,3498.45],
    [212,-431.39,3550.31,-422.6,3539.65,-413.15,3528.01,-403.76,3516.37,-394.84,3505.03,-391.33,3500.36],
    [212,-428.9,3552.18,-417.05,3537.78,-404.92,3522.82,-395.56,3511.12,-388.83,3502.23],
    [212,-426.38,3554.07,-414.12,3539.02,-403.69,3526.22,-392.54,3512.32,-386.33,3504.1],
    [212,-423.89,3555.93,-413.08,3542.67,-404.09,3531.69,-390.04,3514.16,-383.87,3505.95],
    [211,-391.12,3520.54,-381.34,3507.85],
    [212,-390.89,3520.71,-381.11,3508.02]
  ];
  entry.dividers={sig:stripeSignature(ch,hd,lines),keys:[entry.approach.other[1]],minX:-431,join:true,paths:lines};
  const west=decodeChunk(Uint8Array.from(fs.readFileSync(url('public/chunks/c_-2_7.bin'))).buffer);
  for(const [data,[i,key]] of [[west,tiles['-2,7'].curb],[west,tiles['-2,7'].returnCurb],
      [ch,walk],[ch,entry.curb],[ch,entry.approach.other]]) {
    const r=data.roads[i];
    assert.equal(paintKey(r.c,r.w,r.flags,r.pts),key,'Samgakji approach changed');
  }
}
assert.ok(Object.keys(streets).length>=90,'missing bus median coverage');
// The side-street zebra near the National Pension Service is visible
// in aerial views but absent from both registers. Estimate its centre
// at the first street node outside the carriageway, using OSM geometry.
{
  const {ch,crossing}=await tile(-3,1);
  const {pts:p}=ch.roads[103];
  assert.ok(hypot(p[0]-p[2],p[1]-p[3])<12 && hypot(p[2]+1322,p[3]-629)<2);
  assert.ok(![...registry.values()].some(([x,z])=>hypot(x-p[2],z-p[3])<8));
  crossing([p[2],p[3]],[[103,0]],null,0,true);
}
{
  const {ch,hd,entry,surveyed}=await tile(0,-2);
  entry.undivided=approach(ch,hd,4,roundabout);
  const {c,w,flags,pts}=ch.roads[3];
  const [x,z,u,v,half,depth]=surveyed([12.2,-681.3],.1);
  assert.ok(c===5 && !flags && cm(w)===6.5 && half===4.1 && depth===1 && v>.99);
  const [a,b,A,B]=pts;
  assert.ok(hypot(x-A,z-B)<.02 && abs(a-A)<.01 && B-b>8);
  entry.entrances=[paintKey(c,w,flags,pts)];
  entry.opening=[entry.entrances[0],x,z,cm(half+.05)];
  // Paint on the actual aisle. A second surface spanning its whole
  // width can cut through the bars on a cross slope. Fill just the
  // two flared ends, overlapping the aisle by a few centimetres.
  entry.sides=[[x,z,cm(w)]];
  const shoulder=half-w/2+.05;
  entry.aprons=[-1,1].map(side=>{
    const p=x+side*(w+shoulder)/2;
    return [p,z-3,p,z+depth+.2,shoulder+.06].map(cm);
  });
}
// The full B3 ring and the runtime rectangle can round to different
// decimetres. Check all four dimensions and both axes before binding.
const diagonals={};
for(const [id,...pair] of JSON.parse(fs.readFileSync(url('data/roads/diagonal-crossings.json')))) {
  const [x,z,type]=registry.get(id);
  assert.ok(type.startsWith('대각선'));
  const hd=await hdNear(x,z,120);
  const near=hd.crossings.filter(([a,b])=>hypot(x-a,z-b)<5);
  if(near.length!==2)continue;
  const rows=pair.map(([X,Z,U,V,W,H])=>near.find(([a,b,u,v,w,h])=>
    hypot(a-X/100,b-Z/100)<.2 && abs(u*U+v*V)>9998 &&
    abs(w-W/100)<.15 && abs(h-H/100)<.15));
  if(!rows.every(Boolean) || rows[0]===rows[1])continue;
  const tx=Math.floor(x/500),tz=Math.floor(z/500),tile=tx+','+tz;
  const keys=rows.map(crossingKey);
  (diagonals[tile]??=[]).push(keys);
  const city=facilities.get(junctions.get(id));
  if(!city)continue;
  const bytes=fs.readFileSync(url('public/chunks/c_'+tx+'_'+tz+'.bin'));
  const ch=decodeChunk(Uint8Array.from(bytes).buffer),full=await hdChunk({tx,tz});
  const arms=diagonalArms(x,z,city,ch.roads,full).filter(([a,b])=>
    !tunnels.some(t=>inside(t,a,b)) && !tiles[tile]?.walks?.some(([c,d])=>hypot(a-c,b-d)<6));
  if(!arms.length)continue;
  const entry=tiles[tile]??={sig:stationSignature(ch,full)};
  (entry.arms??=[]).push([keys[0],...arms]);
}
// Hangang Park entrance. The southeast pair crosses traffic obliquely.
// Bind both surveyed arms to their city record and the central X.
{
  const {entry,hd}=await tile(-14,2);
  const [x,z,type]=registry.get(1094);
  assert.ok(type.startsWith('이단') && junctions.get(1094)===junctions.get(30658));
  const side=hd.crossings.filter(([a,b])=>hypot(a-x,b-z)<4.3);
  assert.equal(side.length,2);
  const [[a,b,u,v],[c,d,m,n]]=side;
  assert.ok(abs(u*m+v*n)>.999 && abs((a-c)*u+(b-d)*v)>2.4);
  const pair=diagonals['-14,2'].find(row=>row.every(key=>
    hd.crossings.some(p=>crossingKey(p)===key && hypot(p[0]+6973,p[1]-1152)<3)));
  entry.skew=[[...pair,...side.map(crossingKey)]];
}
const file=url('public/structs/station-paint.js');
const packed='// Seoul Open Data Plaza, NGII, OSM contributors. Generated by scripts/build-station-paint.mjs.\n'+
  'export const STATIONS='+JSON.stringify(tiles,null,2).replace(/\[\s*[-.0-9]+(?:,\s*[-.0-9]+)*\s*\]/g,s=>s.replace(/\s+/g,''))+';\n'+
  'export const SAMSEONG=[\n  '+guides.map(p=>JSON.stringify(p)).join(',\n  ')+'\n];\n'+
  'export const PLATFORM_WALKS={\n  '+Object.entries(platforms).map(([k,a])=>
    JSON.stringify(k)+':'+JSON.stringify(a)).join(',\n  ')+'\n};\n'+
  'export const DIAGONALS={\n  '+Object.entries(diagonals).map(([k,a])=>
    JSON.stringify(k)+':'+JSON.stringify(a)).join(',\n  ')+'\n};\n'+
  'export const SIDE_STREETS={\n  '+Object.entries(streets).map(([k,a])=>
    JSON.stringify(k)+':'+JSON.stringify(a)).join(',\n  ')+'\n};\n';
if(process.argv.includes('--write'))fs.writeFileSync(file,packed);
else assert.equal(fs.readFileSync(file,'utf8'),packed,'station markings need a rebuild');
console.log('Checked station paint against '+Object.keys(tiles).length+' road tiles');
