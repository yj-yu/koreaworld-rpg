// Match the local game layout independently of the grouping used by the
// renderer. The door may be on either side of a kilometre boundary.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import * as T from 'three';
import { buildDome } from '../../../public/places/gocheok-hall.js';
import { layout,seat,CAPACITY } from '../../../public/places/gocheok-seats.js';
import { DECK } from '../../../public/places/gocheok-plan.js';
import { domeSeats,roofParts } from '../../../tools/pc/world/landmark-dome.mjs';
import { plan } from '../../../tools/pc/world/landmark-stands.mjs';
import { worldFrame } from '../../../tools/pc/world/frame.mjs';
import { installScenes } from '../../../tools/pc/world/scene-source.mjs';
import { encodeFrame } from '../../../tools/pc/world/protocol.mjs';
import { hallBlock,viewerBlock,withLayers,yardBlock } from '../../../tools/pc/world/layers.mjs';

export function verifyDome(index) {
  const previous=globalThis.document;
  let hall;
  try {
    globalThis.document={createElement:()=>({getContext:()=>null})};
    hall=buildDome(T,{low:false});
  } finally {
    if (previous===undefined) delete globalThis.document;
    else globalThis.document=previous;
  }
  // Each lamp face leaves the original skin once. Read back every
  // position in source order, including the bezels just behind the lamps.
  const roof=hall.group.getObjectByName('gocheok-vault');
  const [skin,lights]=roofParts(roof);
  assert.equal(skin.geometry.index.count+lights.geometry.index.count,roof.geometry.index.count);
  const {position:at,color:tint}=roof.geometry.attributes;
  const rows=[skin,lights].map(mesh=>mesh.geometry.attributes.position.array),used=[0,0];
  for (let i=0;i<at.count;i+=4) {
    const k=+(tint.getX(i)===1 && tint.getY(i)===1 && tint.getZ(i)===1);
    for (let j=0;j<12;j++) assert.equal(rows[k][used[k]++],at.array[3*i+j]);
  }
  assert.deepEqual(used,rows.map(row=>row.length));
  assert.equal(used[1]/12,1616);
  const detail=domeSeats(hall);
  const bytes=plan(detail);
  const {positions,offset}=index(bytes,18);
  assert.equal(positions.size,CAPACITY);
  const visits=new Set();
  for (const row of layout()) for (let i=0;i<row.count;i++) {
    const a=seat(row,i);
    const key=[-a.z,a.x,a.y+DECK].map(v=>Math.round(Math.fround(v)*4096)).join(',');
    const k=positions.get(key);
    assert.ok(k && !visits.has(k),'Dome seat '+key);
    visits.add(k);
    const yaw=bytes.readInt16LE(k+6)*Math.PI/32768;
    assert.ok(Math.abs(Math.sin(yaw)+Math.sin(a.yaw))<.00005);
    assert.ok(Math.abs(Math.cos(yaw)-Math.cos(a.yaw))<.00005);
    assert.ok(Math.abs(bytes.readUInt16LE(k+16)/32768-Math.min(1.39,row.pitch/.625))<.000016);
    assert.equal(bytes.readUInt16LE(k+14),i);
  }
  assert.equal(visits.size,CAPACITY);
  const {geometry}=detail.seats;
  const {position:p,uv}=geometry.attributes;
  const triangles=[geometry.index.count/3,...detail.levels.map(m=>m.geometry.index.count/3)];
  assert.ok(triangles[0]>triangles[1] && triangles[1]>triangles[2]);
  const mid=bytes.readUInt32LE(offset);
  assert.equal(bytes.readUInt32LE(offset+12),triangles[1]*3);
  assert.equal(bytes.readUInt32LE(offset+mid+16),triangles[2]*3);
  // Compare the inlaid UVs to the source enamel sheet at both widths.
  const plate=hall.group.getObjectByName('gocheok-seat-numbers').geometry.attributes.position;
  const origin=new T.Vector3().fromBufferAttribute(plate,0);
  const width=origin.distanceTo(new T.Vector3().fromBufferAttribute(plate,1));
  const height=origin.distanceTo(new T.Vector3().fromBufferAttribute(plate,3));
  let tags=0,metal=0;
  for (let i=0;i<p.count;++i) {
    if (uv.getX(i)<0) metal++;
    if (uv.getX(i)<=2) continue;
    for (const scale of [1,1.39])
      assert.ok(Math.abs((uv.getX(i)-8)*scale*width-p.getX(i)*scale)<.00001);
    assert.ok(Math.abs(uv.getY(i)*height+.744-p.getY(i))<.00001);
    ++tags;
  }
  assert.ok(tags && metal);
  writeFileSync('dome.kst',bytes);
  console.log('[PASS] Gocheok seat pivots, widths, orientations, labels and mould triangles',visits.size,triangles);
  try { checkEntry(hall); }
  finally { hall.dispose(); }
}

function checkEntry(hall) {
  const scene=new T.Scene(),origin=new T.Vector3(0,20+DECK,1000);
  hall.group.position.copy(origin);
  scene.add(hall.group,new T.HemisphereLight(...hall.sky));
  const st={mode:'walk',pos:new T.Vector3(-.25,20,999.75),yaw:0,camDist:.045};
  const game=globalThis.__game={THREE:T,worldFrames:5,manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},
    keys:new Set(),env:{sun:{h:12,alt:47,az:123}},clockH:()=>12,st,camera:new T.PerspectiveCamera()};
  const enter=()=>{
    st.home={K:{site:{id:'gocheok'}},active:true};
    st.seat={indoor:()=>({kind:'hall',scene}),netPose:()=>({sit:.455})};
  };
  function sample() {
    game.camera.position.copy(st.pos);
    const frame=worldFrame();
    frame.hall=frame.secondary?.hall;
    return frame;
  }
  assert.ok(installScenes(true));
  assert.equal(sample().secondary,undefined);
  enter();
  assert.ok(installScenes());
  assert.equal(sample().secondary,undefined);
  assert.ok(installScenes(true));
  const first=sample();
  assert.equal(first.hall.flags,6);
  assert.equal(first.hall.seats,CAPACITY);
  assert.equal(first.secondary.rows,undefined);
  const base=encodeFrame(first,126,1),payload=hallBlock(first);
  assert.equal(payload.length,28);
  writeFileSync('hall.kwf',withLayers(base,{HLL1:payload}));
  writeFileSync('duplicate.kwf',withLayers(base,{HLL1:payload,SCN1:Buffer.alloc(16)}));
  for (const invalid of [{flags:1},{sky:NaN},{sky:13},{centre:[0,0,0]},{seats:0},{seats:131073}])
    assert.equal(hallBlock({...first,hall:{...first.hall,...invalid}}),undefined);
  st.pos.set(.25,20,1000.25);
  st.seat.netPose=()=>null;
  st.camDist=3;
  const next=sample();
  assert.equal(next.hall.flags,0);
  writeFileSync('walk.kwf',withLayers(encodeFrame(next,126,2),{HLL1:hallBlock(next)}));
  for (let i=0;i<2;i++) {
    st.home=st.seat=null;
    assert.equal(sample().secondary,undefined);
    enter();
    assert.equal(sample().hall.seats,CAPACITY);
  }
  st.home.K.site.id='other';
  assert.equal(sample().secondary,undefined);
  st.home=st.seat=null;
  const body={visible:true};
  game.getPerson=()=>body;
  st.airView={inside:true,next(){body.visible=!body.visible;}};
  assert.equal(sample().viewerFlags,8);
  st.seat={doing:{sit:.435}};
  const deck=sample();
  assert.equal(deck.viewerFlags,12);
  assert.match(deck.player.model,/_24$/);
  assert.equal(deck.secondary,undefined);
  const chair=viewerBlock(deck);
  // A bench can be outside. A cooked indoor hall cannot retain an
  // outdoor pose, even if its door is in the same streaming cell.
  const pose={centre:[5,7,-11],q:[0,.6,0,.8]};
  const yard=yardBlock({...deck,yards:{mats:0x8121,flow:.375,poses:[pose,pose,null,pose]}});
  assert.equal(yard.length,96);
  assert.equal(yardBlock(deck),undefined);
  assert.equal(yardBlock({...deck,yards:{mats:0,flow:0}}).length,12);
  assert.equal(yardBlock({...deck,player:{inside:true},yards:{poses:[pose]}}),undefined);
  assert.throws(()=>yardBlock({...deck,yards:{poses:[{...pose,q:[0,0,0,0]}]}}));
  assert.throws(()=>yardBlock({...deck,yards:{mats:65536,flow:.125}}));
  writeFileSync('outside.kwf',withLayers(encodeFrame(deck,126,5),{VWR1:chair,YRD1:yard}));
  writeFileSync('inside.kwf',withLayers(base,{YRD1:yard,HLL1:payload}));
  writeFileSync('seated.kwf',withLayers(encodeFrame(deck,126,3),{VWR1:chair}));
  writeFileSync('conflict.kwf',withLayers(base,{HLL1:payload,VWR1:chair}));
  st.airView.next();
  const eye=sample();
  assert.equal(eye.viewerFlags,14);
  assert.equal(eye.player.inside,false);
  writeFileSync('view.kwf',withLayers(encodeFrame(eye,126,4),{VWR1:viewerBlock(eye)}));
  st.seat=null;
  assert.equal(sample().viewerFlags,10);
  st.airView.next();
  st.airView=null;
  assert.equal(sample().viewerFlags,undefined);
  assert.match(sample().player.model,/_16$/);
  st.seat={doing:{sit:.435}};
  assert.equal(sample().viewerFlags,4);
  st.seat.doing.sit=0;
  assert.equal(sample().viewerFlags,undefined);
  delete globalThis.__koopScenes;
  delete globalThis.__game;
}
