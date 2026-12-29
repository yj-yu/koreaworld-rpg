// Seoul Hall of Urbanism & Architecture, 119 Sejong-daero.
// https://korean.visitseoul.net/attractions/서울도시건축전시관/KOP034149
// Visit Seoul, viewed 2026-12-28. Photo 1 shows the slab, oblique lawn,
// glass lantern, west flight and glass parapet. Photo 4 shows the public
// entrance, the soffit lettering and the stair behind the eastern glass.
// The temporary exhibition and the rooms below grade are omitted.
// Footprint and east entrance path from Overture Maps 2026-11-18.0
// (OpenStreetMap contributors, ODbL), data/gwanghwamun/overture-seoul-plaza.json.
// Fit an independent stone skin to the live seven-corner lot. Do not erase its
// worker shell, alter the road, move markers or exclude nearby buildings.
// Heights, glazing, lighting, west landing ramp and tread count are estimated.
// node scripts/gen-seoul-maru.mjs --write | --check
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ShapeUtils, Vector2, Vector3 } from 'three';
import { VertexLayout } from '@gltf-transform/core';
import { KHRTextureTransform, EXTTextureWebP } from '@gltf-transform/extensions';
import { weldPrimitive } from '@gltf-transform/functions';
import sharp from 'sharp';
import { decodeChunk } from '../src/chunk-format.js';
import { heightAt } from './bake-props.mjs';
import { retailMesh } from './lib/myeong-retail.mjs';
import { fixed, installRetail } from './lib/retail-install.mjs';
import { maruAtlas, inscription } from './lib/seoul-maru-materials.mjs';

const id='seoul-maru', name='서울도시건축전시관';
const {max,min,round,ceil,hypot}=Math;
const rectangle=(l,n,r,s)=>[[l,n],[r,n],[r,s],[l,s]];
const loop=(p,fn)=>p.forEach((v,i)=>fn(v,p[(i+1)%p.length],i));
const deck=44.315, west=-126.15, east=-99.98, north=-66.81, south=-21.79;
// The ground rises under the west eave beside the neighbouring cafe.
// A thinner cantilever keeps the path at least two metres high.
const trim=-124.62, soffit=deck-.417, eave=deck-.18;
// The original low building still receives window relief, including a
// sill projecting 80 mm. Leave it inside the new skin on all seven sides.
const lining=.066;
const ramp={left:-134.04,right:-131.40,start:-65.98,end:-56.70,low:41.245,high:42.15};
const stair={start:ramp.right,end:west,n:ramp.end,s:-51.05,count:14};
const riser=(deck-ramp.high)/stair.count, run=(stair.end-stair.start)/stair.count;
const gate=16.33;
const building='f5d1c721-8141-4ceb-9c49-4cf4a595d1eb';
const footway='0ca88e50-278a-45f5-8269-aea12beb38b8';
const northWalk='000990c7-dc1d-4d05-8f5e-fc112cb63f05';
export function maruSite() {
  const {origin}=JSON.parse(readFileSync('public/chunks/manifest.json'));
  const raw=new Uint8Array(readFileSync('public/chunks/c_-1_-1.bin'));
  const block=decodeChunk(raw.buffer).buildings[172];
  assert.deepEqual([block.k,round(block.h*10),block.flags],[2,34,24]);
  assert.deepEqual(Array.from(block.pts,q=>round(q*10)),[
    -1187,-653,-1259,-653,-1249,-272,-1249,-220,-1025,-220,-1030,-667,-1183,-666]);
  const p=Array.from({length:block.pts.length/2},(_,i)=>[block.pts[i*2],block.pts[i*2+1]]);
  const {buildings,segments}=JSON.parse(readFileSync('data/gwanghwamun/overture-seoul-plaza.json'));
  const world=([lat,lon])=>[(lon-origin.lon)*origin.kx,(origin.lat-lat)*origin.kz];
  const lot=buildings.find(v=>v.id===building);
  assert.equal(lot.name,name);
  const pts=lot.g.c.map(world);
  assert.ok(p.every(([x,z])=>pts.some(([u,v])=>hypot(x-u,z-v)<.1)));
  const path=segments.find(s=>s.id===footway);
  assert.equal(path.class,'footway');
  const [a,b]=world(path.g.c.at(-1));
  assert.ok(hypot(a+102.16,b+22+gate)<.05);
  const second=segments.find(s=>s.id===northWalk);
  assert.equal(second.class,'footway');
  const [c,d]=world(second.g.c.at(-1));
  assert.ok(hypot(c+102.16,d+59.97)<.05);
  const x=-114.5,z=-42.58,dem=heightAt(x,z);
  const [mx,mz]=world([37.5668837502225,126.976702419575]);
  assert.ok(hypot(mx-x,mz-z)<.02,'Visit Seoul anchor');
  assert.ok(Math.abs(dem-40.7766)<.04,'review new local elevation');
  return {x,z,p,dem,origin,fitHeight(){}};
}

function draw(site) {
  const {x,z,dem}=site;
  // Submillimetre spacing keeps the small rail facets true after quantisation.
  const mesh=retailMesh(id,x,z,{
    unitsPerMetre:1250,meshopt:false,single:true,
    panelOpacity:.21,panelRoughness:.22,panelMetallic:.09,
    roughness:.75,metallic:.025,receiveShadow:true,
  });
  const {paint,png}=maruAtlas(), coll=[],plat=[],viewColl=[],viewWalls=[];
  const local=([a,b])=>[fixed(a-x),fixed(b-z)];
  const face=(vertices,c)=>{
    const pts=vertices.map(([a,h,b])=>[a,h-dem,b]);
    if(c==='clear')mesh.pane(pts,0x8babae);
    else mesh.face(pts,paint(c));
  };
  function flat(pts,y,c) {
    const ring=pts.map(p=>new Vector2(...p));
    const at=i=>[pts[i][0],y,pts[i][1]];
    for(const [a,b,d] of ShapeUtils.triangulateShape(ring,[]))face([at(a),at(d),at(b)],c);
  }
  // Positive u is to the viewer's right, positive d out towards the street.
  function frame([a,b],[l,r],offset=0) {
    const L=hypot(l-a,r-b), dx=(l-a)/L, dz=(r-b)/L;
    const p=(u,h,d=0)=>[a+dx*u-dz*(d+offset),h,b+dz*u+dx*(d+offset)];
    const sheet=(u,v,y,Y,d,c)=>{
      const uv=c==='clear'?null:paint(c);
      face([p(u,y,d),p(v,y,d),p(v,Y,d),p(u,Y,d)],uv?[uv[0],uv[3],uv[2],uv[1]]:c);
    };
    const cap=(u,v,y,d,D,c)=>face([p(u,y,D),p(v,y,D),p(v,y,d),p(u,y,d)],c);
    const end=(u,y,Y,d,D,c)=>face([p(u,y,d),p(u,y,D),p(u,Y,D),p(u,Y,d)],c);
    function box(u,v,y,Y,d,D,c,top=c,bottom=c,back=false) {
      assert.ok(u<v && y<Y && d<D,'review thickness '+[u,v,y,Y,d,D,c]);
      sheet(u,v,y,Y,D,c);
      end(u,y,Y,d,D,c);end(v,y,Y,D,d,c);
      cap(u,v,Y,d,D,top);cap(u,v,y,D,d,bottom);
      if(back) sheet(v,u,y,Y,d,c);
    }
    return {L,p,sheet,cap,end,box};
  }
  const block=(l,n,r,s,y,Y,c,top=c,bottom=c)=>frame([l,n],[r,n]).box(0,r-l,y,Y,0,s-n,c,top,bottom,true);
  const solid=(l,n,r,s,h,low,visible=true)=>{
    const body=[l-x,r-x,n-z,s-z,h-dem].map(fixed);
    if(low!=null)body.push(0,fixed(low-dem));
    if(visible)viewColl.push(coll.length);
    coll.push(body);
  };
  // Sight-only faces for a high beam or rail over a clear walking route.
  const view=(l,n,r,s,low,high)=>viewWalls.push([l-x,r-x,n-z,s-z,low-dem,high-dem].map(fixed));
  const platform=(pts,h,slope)=>plat.push({pts:pts.map(local),...slope?{slope:slope.map(fixed)}:{h:fixed(h-dem)}});
  // A narrow rail between two three-dimensional points.
  function rod(from,to,radius,c,sides=6) {
    const start=new Vector3(...from), end=new Vector3(...to);
    const axis=end.clone().sub(start).normalize(), cross=new Vector3(0,1,0);
    if(Math.abs(axis.y)>.99)cross.set(1,0,0);
    const u=axis.clone().cross(cross).normalize(),v=axis.clone().cross(u);
    const at=(p,k)=>{
      const a=2*Math.PI*k/sides;
      return p.clone().addScaledVector(u,radius*Math.cos(a)).addScaledVector(v,radius*Math.sin(a)).toArray();
    };
    for(let k=0;k<sides;k++)face([at(start,k),at(start,k+1),at(end,k+1),at(end,k)],c);
  }
  const top=(l,n,r,s,y,c)=>face([[l,y,n],[l,y,s],[r,y,s],[r,y,n]],c);
  return {frame,face,flat,block,top,rod,solid,platform,coll,plat,view,viewColl,viewWalls,png,finish:mesh.finish};
}

function hall(B,site) {
  const {frame,face,solid,rod}=B;
  const base=39.82;
  const arcade=frame(site.p[4],site.p[5]);
  const f=frame(site.p[4],site.p[5],lining), {p,sheet,box}=f;
  const glass=(a,b,y,h,n,mode=0,depth=.145)=>{
    const w=(b-a)/n;
    for(let i=0;i<n;i++) {
      const l=a+i*w;
      sheet(l,l+w,y,h,.054,'pane'+(mode===2?2:(i+mode)%2));
      box(l-.023,l+.023,y,h,.04,depth+.054,'post','chrome');
      sheet(l+.031,l+w-.031,y+.021,h-.024,depth,'clear');
      if(mode!==2) {
        const low=i%2?.37:.48;
        sheet(l+.03,l+w-.03,y+.04,y+low,.121,'frost');
        box(l+.03,l+w-.03,y+low,y+low+.035,.074,.157,'metal');
      }
    }
    box(b-.025,b+.025,y,h,.04,depth+.054,'post');
    box(a-.026,b+.026,h-.06,h,.035,depth+.055,'metal');
  };
  // Narrow joints and tinted aluminium behind the arcade.
  sheet(-.099,f.L+.099,base,soffit,.036,'dark');
  glass(.13,6.74,base,43.47,6,2);
  glass(6.86,10.11,base,43.47,3,0);
  glass(10.25,14.07,base,43.47,3,2,.316);
  glass(20.5,29.27,base,43.47,7,1,.315);
  glass(29.43,36.8,base,43.47,6,2);
  glass(39.15,44.55,base,43.47,4,2);
  // The stair visible behind the entrance glass. The public exterior
  // flight at the west is independent. Neither opens the underground rooms.
  for(let i=0;i<13;i++) {
    const u=10.43+.254*i, y=40.53+.177*i;
    box(u,u+.254,base,y,.19,.275,'grey','chalk');
    sheet(u,u+.254,y-.054,y,.28,'ivory');
    if(i%3===0)box(u+.052,u+.079,y,y+.815,.194,.244,'metal');
  }
  rod(p(10.4,41.328,.25),p(13.61,43.566,.25),.025,'chrome');
  // Street entrance at the end of the surveyed path, plus the north doors.
  function portal(a,b,bright) {
    const m=(a+b)/2, top=43.12;
    sheet(a,b,base,top,.062,bright?'pane1':'pane2');
    for(const u of [a,m,b])box(u-.032,u+.032,base,top,.04,.226,'post');
    for(const u of [m-.24,m+.24]) {
      rod(p(u,41.13,.283),p(u,42.10,.283),.021,'chrome');
      for(const v of [41.18,42.05])box(u-.014,u+.014,v,v+.03,.053,.30,'metal');
    }
    for(const [l,r] of [[a,m],[m,b]]) {
      sheet(l+.035,r-.035,40.55,top-.06,.186,'clear');
      sheet(l+.036,r-.036,41.36,41.391,.203,'milky');
    }
    box(a-.04,b+.04,top,top+.33,.06,.348,'metal','chrome','dark');
    box(a+.08,b-.08,top-.033,top,.19,.304,bright?'light':'led');
    // The standard 7 m walking view looks back into the lintel on exit.
    // Stop the camera at its near edge without narrowing either opening.
    const corners=[a-.04,b+.04].flatMap(u=>[p(u,0,.06),p(u,0,.348)]);
    const X=corners.map(v=>v[0]), Z=corners.map(v=>v[2]);
    B.view(min(...X),min(...Z),max(...X),max(...Z),top-.033,top+.33);
    for(const u of [a-.097,b+.097]) {
      box(u-.098,u+.098,base,soffit,.02,.524,'granite','chalk');
      const [x,,z]=p(u,0,.273);
      solid(x-.25,z-.10,x+.25,z+.10,soffit);
    }
  }
  portal(gate-1.339,gate+1.339,true); portal(37.076,38.838,false);
  for(const [a,b] of [[.02,.13],[6.74,6.86],[10.11,10.25],[14.07,14.76],[17.85,18.9],[20.07,20.5],[29.27,29.43],[36.8,36.91],[38.98,39.15],[44.55,44.68]])
    box(a,b,base,soffit,.01,.268,'granite','stone');
  sheet(18.91,20.065,base,soffit,.041,'pane2');
  // An architectural study behind glass at the entrance, using only shapes.
  box(17.981,18.682,41.266,42.26,.266,.318,'white');
  for(let j=0;j<4;j++) {
    const u=18.025+j*.157;
    box(u,u+.143,41.412,41.64+(j%3)*.182,.318,.34,['teal','stone','ochre','milky'][j]);
  }
  // Public foyer, display models and a row of warm linear fittings.
  for(let i=0;i<7;i++) {
    const a=20.56+i*1.252;
    box(a,a+1.12,40.587,40.991,.117,.26,'dark','wood');
    for(let j=0;j<4;j++) {
      const u=a+.07+j*.23, h=41.108+((i+j*3)%5)*.115;
      box(u,u+.197,40.991,h,.135,.245,j%3?'pearl':'bronze','white');
    }
    box(a,a+1.12,42.656,42.712,.144,.299,'line');
  }
  // Keep the columns on the original arcade line even though the glass
  // has a cavity behind it. Neither entrance centre line has a post.
  const posts=[.54,6.8,14.39,20.31,29.35,35.62,44.18];
  for(const u of posts) {
    const [a,,b]=arcade.p(u,0,2.145);
    arcade.box(u-.195,u+.195,base,soffit,1.967,2.323,'granite','white','stone',true);
    arcade.box(u-.207,u+.207,base,40.758,1.948,2.34,'grey','stone','stone',true);
    solid(a-.19,b-.21,a+.19,b+.21,soffit);
  }
  for(let j=0;j<18;j++) {
    const u=.54+j*2.53;
    arcade.box(u-.245,u+.245,soffit-.071,soffit,1.036,1.31,'metal','grey','light');
  }
  // Raised civic lettering on the street fascia. No temporary banners.
  const label=frame([east,south],[east,north]);
  inscription((strip)=>face(strip.map(([u,y])=>label.p(u,y,.023)),'ink'),gate+south+22,deck-.202);
}

function terrace(B,site) {
  const {frame,face,block,flat,top,solid,platform}=B;
  // Wall returns respect the notch at the north-west corner of lot 172.
  // Keep the existing recess beside the neighbouring cafe.
  loop(site.p,(a,b,i)=>{
    if(i===4)return;
    const {L,box,sheet}=frame(a,b,lining);
    const underside=Math.max(a[0],b[0])<trim?eave:soffit;
    sheet(-.098,L+.098,39.83,underside+.027,.026,'joint');
    for(let j=0,n=ceil(L/1.48);j<n;j++) {
      const u=j*L/n,v=u+L/n;
      sheet(u+.009,v-.009,39.83,underside+.032,.054,'granite');
      if(n>9 && j%3===0)box(u,u+.04,39.83,underside+.027,.024,.079,'metal');
    }
    if(L>20)for(let j=1;j<L-1;j+=3.4) {
      box(j-.4,j+.4,43.18,43.72,.045,.108,'mesh');
      for(let k=0;k<6;k++)box(j-.39,j+.39,43.195+k*.087,43.229+k*.087,.107,.147,'aluminium');
    }
  });
  // Keep the public roof continuous above two underside levels. The
  // old 417 mm section left only 1.86 m over the west path. Carry the
  // thinner lip to the edge of the supporting wall. Match the collision
  // bottoms so the camera can pass underneath as well.
  const rim=rectangle(west,north,east,south);
  solid(west,north,trim,south,deck,eave);
  solid(trim,north,east,south,deck,soffit);
  platform(rim,deck);
  loop([rim[0],[trim,north],rim[1],rim[2],[trim,south],rim[3]],(a,b)=>{
    const {sheet,box,L}=frame(b,a);
    const low=Math.max(a[0],b[0])<=trim?eave:soffit;
    sheet(0,L,low,low+.037,0,'joint');
    sheet(0,L,low+.037,deck-.054,0,a[0]===east&&b[0]===east?'fascia':'chalk');
    box(0,L,deck-.054,deck,-.029,.009,'white','stone');
  });
  frame([trim,north],[trim,south]).sheet(0,south-north,soffit,eave,0,'soffit');
  const stepX=(east-west)/5, stepZ=(south-north)/10;
  for(let j=0;j<10;j++) {
    const n=north+j*stepZ;
    for(let i=0;i<5;i++) {
      const l=west+i*stepX;
      top(l,n,l+stepX,n+stepZ,deck,'paving');
    }
    for(const [l,r,y] of [[west,trim,eave],[trim,east,soffit]])
      face([[l,y,n],[r,y,n],[r,y,n+stepZ],[l,y,n+stepZ]],'soffit');
  }
  // Broad diagonals retain a sight line from the entrance to the cathedral.
  const lawns=[
    [[-123.67,-54.23],[-113.87,-45.55],[-102.16,-39.9],[-102.16,-29.09],[-121.11,-37.79]],
    [[-111.8,-64.36],[-101.46,-64.36],[-101.46,-43.18],[-111.8,-48.52]],
  ];
  for(const patch of lawns) {
    flat(patch,deck+.019,'turf');
    loop(patch,(a,b)=>{
      const {L,box}=frame(b,a);
      box(0,L,deck+.001,deck+.022,-.036,.036,'bronze','grey','joint',true);
    });
  }
  // Frameless low-iron guard panels with a base channel. The west side
  // parts only where the stair and its two handrails meet the roof.
  function rail(l,n,r,s) {
    const {L,box,sheet}=frame([l,n],[r,s]), count=ceil(L/1.38);
    box(0,L,deck,deck+.128,-.09,.09,'grey','chrome','joint',true);
    box(0,L,deck+1.066,deck+1.105,-.039,.039,'chrome','aluminium','metal',true);
    for(let i=0;i<count;i++) {
      const a=L*i/count, b=L*(i+1)/count;
      sheet(a+.006,b-.006,deck+.122,deck+1.068,.008,'clear');
      sheet(b-.006,a+.006,deck+.122,deck+1.068,-.008,'clear');
      box(a-.008,a+.008,deck+.121,deck+1.073,-.014,.014,'frost','metal','metal',true);
    }
    const band=[min(l,r)-.05,min(n,s)-.05,max(l,r)+.05,max(n,s)+.05];
    solid(...band,deck+1.105,deck,false);
    // Only the metal top bar interrupts a view through the transparent rail.
    B.view(...band,deck+1.066,deck+1.105);
  }
  const l=west+.24,r=east-.24,n=north+.24,s=south-.24;
  rail(l,n,r,n);rail(r,n,r,s);rail(r,s,l,s);
  rail(l,s,l,stair.s);rail(l,stair.n,l,n);

  // The glass roof access lantern has a partly shaded lift well and
  // a fine stainless steel frame. No floating glass or unguarded holes.
  const a=-116.75,b=-113.33,c=-59.87,d=-56.45;
  const high=deck+3.31, base=deck+.115;
  solid(a,c,b,d,high+.081,deck);
  block(a,c,b,d,deck,base,'metal','black');
  block(a+.272,c+.31,b-.57,d-.595,base,high-.07,'pane2','joint');
  block(a-.053,c-.053,b+.053,d+.053,high-.085,high+.081,'chrome','aluminium','line');
  loop(rectangle(a,c,b,d),(u,v,i)=>{
    const {L,box,sheet}=frame(v,u);
    for(let k=0;k<3;k++) {
      const x=L*k/3;
      box(x-.027,x+.027,base,high-.036,-.05,.025,'metal','metal','metal',true);
      sheet(x+.029,x+L/3-.026,base,high-.07,.016,'clear');
      sheet(x+L/3-.026,x+.029,base,high-.07,-.012,'clear');
    }
    if(i===3) {
      box(.92,L-.92,base,deck+2.25,-.27,-.022,'post');
      for(const x of [.98,L/2+.018])box(x,x+.702,base,deck+2.16,-.033,-.006,'aluminium');
      box(L/2-.23,L/2+.23,deck+2.28,deck+2.36,-.115,.006,'line');
    }
  });
  block(a+.11,c+.11,b-.11,d-.11,high+.052,high+.089,'chalk','stone');
}

function approach(B,site) {
  const {face,block,top,rod,solid,platform,coll}=B;
  const {left:l,right:r,start:n,end:s,low,high}=ramp;
  const {start,end,count,n:a,s:b}=stair;
  // The west walk climbs from the Sejong-daero 21-gil pavement. Its
  // profile follows the measured terrain, then meets a level turning area.
  // The collision profile falls linearly from the first edge. Keep the
  // underside just below the visible tread tops, away from the walker.
  const slope=(l,n,r,s,h,fallX,drop)=>{
    const pts=rectangle(l,n,r,s);
    pts.push(...pts.splice(0,fallX?1:2));
    coll.push({pts:pts.map(([u,v])=>[fixed(u-site.x),fixed(v-site.z)]),h:fixed(h-site.dem),
      fall:[fixed(drop),fixed(fallX?r-l:s-n)]});
  };
  // A bevel along the angled kerb bridges the 23 cm drop between the
  // road worker's pavement and bare DEM. Stay behind the motor lane.
  const lip=[[l,-68.54],[r,-66.53],[r,n],[l,n]];
  face(lip.slice().reverse().map(([x,z])=>[x,low,z]),'paving');
  loop(lip,(u,v,i)=>{
    if(i===2)return;
    const {sheet,L}=B.frame(v,u);
    sheet(0,L,40.52,low,0,'granite');
  });
  platform(lip,low);
  // People arriving around the south wall need a side entry from bare
  // ground. The old end of the lip was a 263 mm step at x = -134.04.
  // Keep this short stone return off the angled north pavement. Its low
  // end follows the tile, and its opposite end meets the level lip.
  const toe=l-2.5, front=-67.53, back=n-.02, heel=heightAt(toe,front)+.016;
  const incline=(low-heel)/(l-toe);
  assert.ok(incline>.06 && incline<.085,'check west approach grade');
  face([[toe,heel,front],[toe,heel,back],[l,low,back],[l,low,front]],'paving');
  for(const z of [front,back]) {
    const side=[[toe,40.73,z],[toe,heel,z],[l,low,z],[l,40.73,z]];
    face(z===front?side:side.reverse(),'granite');
  }
  B.frame([toe,front],[toe,back]).sheet(0,back-front,40.73,heel,0,'granite');
  platform(rectangle(toe,front,l,back),heel,[heel-site.dem,0,0,incline,site.x-toe]);

  const rise=(high-low)/(s-n);
  slope(l,n,r,s,high-.16,false,high-low);
  face([[l,low,n],[l,high,s],[r,high,s],[r,low,n]],'paving');
  for(const x of [l,r]) {
    const pts=[[x,40.57,n],[x,40.57,s],[x,high,s],[x,low,n]];
    face(x===l?pts:pts.reverse(),'granite');
  }
  platform(rectangle(l,n,r,s),low,[low-site.dem,rise,site.z-n]);
  block(l,s,r,b,40.74,high,'granite','paving');
  platform(rectangle(l,s,r,b),high);
  solid(l,s,r,b,high-.16);

  // The live height difference is larger than in the oblique photo.
  // The top tread extends to the roof so the existing wall is reachable
  // before the walker's collision radius meets it. A stepped slope describes
  // all fourteen horizontal landings using the same run as the mesh.
  for(let i=0;i<count;i++) {
    const u=start+i*run, v=u+run, y=high+(i+1)*riser;
    top(u,a,v,b,y,'treads');
    face([[u,y-riser,a],[u,y-riser,b],[u,y,b],[u,y,a]],'stone');
    for(const z of [a,b]) {
      const pts=[[u,40.69,z],[u,y,z],[v,y,z],[v,40.69,z]];
      face(z===a?pts:pts.reverse(),'granite');
    }
    top(u+.023,a+.058,u+.057,b-.058,y+.004,'metal');
    for(let j=1;j<6;j++) {
      const w=a+(b-a)*j/6;
      top(u,w-.005,v,w+.005,y+.004,'joint');
    }
  }
  platform(rectangle(start,a,end,b),high,[high+riser-site.dem,0,0,riser/run,site.x-start,riser]);
  // The pier beneath the last landing has a visible side at the bend.
  // Keep the walking camera out of the pier and the upper stair cheeks.
  block(end,a,west+.63,b,40.69,eave,'granite','stone');
  solid(end,a,west+.63,b,eave);
  for(let i=count-6;i<count;i+=2) {
    const x=start+i*run;
    B.view(x,a,x+2*run,b,40.69,high+(i+2)*riser);
  }
  slope(start,a,end,b,deck-.16,true,deck-high);

  // A slim rail follows the ramp, the return and each edge of the steps.
  // No rail crosses a landing. Their narrow collision bands are separate
  // from the pavement and stay within the side kerbs.
  function hand(p,q,count) {
    const f=(i,h)=>p.map((v,j)=>v+(q[j]-v)*i/count+(j===1?h:0));
    rod(f(0,.96),f(count,.96),.033,'chrome',8);
    rod(f(0,.58),f(count,.58),.018,'metal');
    for(let i=0;i<=count;i++) {
      const foot=f(i,-.015), cap=f(i,.96);
      if(q[0]>p[0] && q[1]>p[1]) {
        const step=Math.floor((foot[0]-start)/run)+1;
        foot[1]=high+riser*step-.014;
      }
      rod(foot,cap,.026,'metal');
      const [x,y,z]=foot;
      block(x-.052,z-.052,x+.052,z+.052,y-.027,y+.061,'post','metal');
    }
    const band=[min(p[0],q[0])-.038,min(p[2],q[2])-.038,max(p[0],q[0])+.038,max(p[2],q[2])+.038];
    if(q[1]===p[1])solid(...band,q[1]+1,undefined,false);
    else slope(...band,q[1]+1,q[0]!==p[0],q[1]-p[1]);
  }
  for(const x of [l+.078,r-.078])hand([x,low,n+.03],[x,high,s-.05],6);
  hand([l+.078,high,s],[l+.078,high,b-.06],4);
  hand([l+.078,high,b-.06],[r-.063,high,b-.06],2);
  for(const z of [a+.105,b-.105])hand([start+run*.42,high+riser,z],[end-run*.58,deck,z],4);
}

// Every opaque face is planar. Let glTF derive its flat normal from the
// final triangles, so adjoining faces can share positions at hard edges.
// Keep the clear railings' authored normals and vertex colours.
async function compactMaru(doc,io) {
  io.registerExtensions([KHRTextureTransform,EXTTextureWebP])
    .setVertexLayout(VertexLayout.SEPARATE);
  const [opaque]=doc.getRoot().listMeshes()[0].listPrimitives();
  const mat=opaque.getMaterial(), day=opaque.getAttribute('TEXCOORD_0').getArray();
  const night=opaque.getAttribute('TEXCOORD_1');
  // The paired tiles differ by precisely this offset after UNORM16 rounding.
  assert.ok(night.getArray().every((v,i)=>v-day[i]===(i%2?0:32767)));
  const tx=doc.createExtension(KHRTextureTransform).setRequired(true);
  mat.getEmissiveTextureInfo().setTexCoord(0)
    .setExtension('KHR_texture_transform',tx.createTransform().setOffset([32767/65535,0]));
  night.dispose();
  const normal=opaque.getAttribute('NORMAL'), vectors=normal.getArray(), idx=opaque.getIndices().getArray();
  assert.ok(idx.every((v,i)=>[0,1,2].every(k=>vectors[v*3+k]===vectors[idx[i-i%3]*3+k])),
    'keep authored normals on smooth faces');
  normal.dispose();
  weldPrimitive(opaque);

  const atlas=mat.getBaseColorTexture();
  doc.createExtension(EXTTextureWebP).setRequired(true);
  atlas.setImage(await sharp(atlas.getImage()).webp({lossless:true}).toBuffer()).setMimeType('image/webp');
}

export async function buildMaru(site) {
  const B=draw(site);
  hall(B,site); terrace(B,site); approach(B,site);
  const asset=await B.finish(await B.png({palette:false}),compactMaru);
  const def={id,name,r:34,h:fixed(deck+3.41-site.dem),near:440,pre:105,ev:260,emissiveNight:.72,
    keepShopFronts:true,walkableRoof:true,walkSlope:true,coll:B.coll,plat:B.plat,viewColl:B.viewColl,viewWalls:B.viewWalls};
  return {asset,def};
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const site=maruSite(), {asset,def}=await buildMaru(site);
  installRetail(site,def,asset,null,'Seoul Hall of Urbanism & Architecture');
}
