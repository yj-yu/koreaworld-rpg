// Night-time PC views must use the original clock, latitude, catalogue
// and limiting magnitude. No editor, network, game saves or web bundle.
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {crc32} from 'node:zlib';
import {execFileSync,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {parseArgs} from 'node:util';
import {cityGlow,extinct,nelm,planetsAt,skyRot,skySqm,starColor} from '../public/lib/star-sky.js';
import {worldFrame} from '../tools/pc/world/frame.mjs';
import {encodeFrame} from '../tools/pc/world/protocol.mjs';
import {capabilities,capabilitiesExt,extensionShift,frameWriter,withLayers} from '../tools/pc/world/layers.mjs';
import {nightSky} from '../tools/pc/world/night-sky.mjs';
import {surveyLayers} from '../tools/pc/world/survey-live.mjs';

const at=Date.parse('2026-12-16T21:00:00+09:00'),rad=Math.PI/180;
const {s}=JSON.parse(readFileSync(new URL('../public/data/stars-bsc5.json',import.meta.url)));
const game={
  manifest:{origin:{lat:37.5665,lon:126.978,kx:88000,kz:111000}},worldFrames:12,keys:new Set(),
  st:{mode:'walk',pos:{x:0,y:18,z:0},yaw:0},
  camera:{position:{x:0,y:21,z:3},quaternion:{x:0,y:0,z:0,w:1},aspect:16/9,fov:65},
  env:{tod:'night',sun:{moon:{at,sunAlt:-32,sunAz:250,alt:-12,az:320,frac:.1}}},
  clockH:()=>21,
};
const frame=worldFrame(game);
assert.equal(frame.sky.utcMs,at);
const late={...game,clockH:()=>.125};
assert.equal(worldFrame(late).sky.utcMs,at+3.125*3600000);
assert.equal(worldFrame({...game,env:{sun:{alt:-10}}}).sky.utcMs,undefined);
const mountain={...frame,lat:36.66,lon:129.15};
const change=(f,sky)=>({...f,sky:{...f.sky,...sky}});

// Build an independent comparison from the original public functions.
// Check every selected equatorial direction, including the five planets.
function verify(bytes,{sky,lat,lon}) {
  const moon={up:sky.moonAltitude>3,alt:sky.moonAltitude,frac:sky.moonFraction};
  const limit=nelm(skySqm(lat,lon,moon,sky.altitude));
  assert.equal(bytes.readFloatLE(0),Math.fround(Math.log1p(cityGlow(lat,lon))/Math.log(100)));
  assert.equal(bytes.readFloatLE(4),Math.fround(limit));
  const count=bytes.readUInt32LE(8);
  assert.ok(count<=4096 && bytes.length===16+12*count && bytes.length<=524288);
  const copy=Buffer.from(bytes);copy.fill(0,12,16);
  assert.equal(bytes.readUInt32LE(12),crc32(copy)||1);
  let offset=16;
  const rot=skyRot(sky.utcMs,lat,lon);
  function compare([x,y,z],mag,rgb) {
    const dot=i=>x*rot[i]+y*rot[i+1]+z*rot[i+2];
    const up=dot(3);
    if (up<.035) return;
    const d=limit-mag-extinct(Math.asin(up)/rad),power=Math.min(1,(d+.2)/1.2);
    if (power<.01) return;
    const coordinates=[-dot(6),dot(0),up];
    for (let i=0;i<3;i++) {
      assert.ok(Math.abs(bytes.readInt16LE(offset+2*i)/32767-coordinates[i])<.000017);
      assert.ok(Math.abs(bytes[offset+6+i]/255-rgb[i])<=.002);
    }
    assert.ok(Math.abs(bytes[offset+9]/255-power)<.002);
    assert.ok(Math.abs(bytes.readUInt16LE(offset+10)-(650+1650*Math.max(0,Math.min(1,d/7))))<.51);
    offset+=12;
  }
  for (let i=0;i<s.length;i+=4) {
    const a=s[i]*rad,b=s[i+1]*rad;
    compare([Math.cos(b)*Math.cos(a),Math.cos(b)*Math.sin(a),Math.sin(b)],s[i+2],starColor(s[i+3]*100));
  }
  for (const p of planetsAt(sky.utcMs)) if (p.elong>=12) compare(p.v,p.mag,p.color);
  assert.equal(offset,bytes.length);
  return count;
}
const stars=nightSky();
const city=stars(frame),nCity=verify(city,frame);
const dark=stars(mountain),nDark=verify(dark,mountain);
assert.ok(nCity>0 && nDark>nCity*4);
assert.equal(stars(change(mountain,{utcMs:at+7999,cloud:1,weather:'rain'})),dark);
assert.equal(stars({...mountain,lat:mountain.lat+.0008}),dark);
const moved=stars({...mountain,lat:mountain.lat+.001});
assert.notEqual(moved,dark);
assert.notDeepEqual(moved,dark);
const later=change(mountain,{utcMs:at+8000});
const rotated=stars(later);
verify(rotated,later);
assert.notDeepEqual(rotated,dark);
const full=change(mountain,{moonAltitude:60,moonFraction:1,utcMs:at+16000});
assert.ok(verify(stars(full),full)<nDark);
const twilight=change(mountain,{altitude:-8,utcMs:at+24000});
assert.ok(verify(stars(twilight),twilight)<nDark);
for (const f of [change(frame,{altitude:1}),change(frame,{utcMs:null}),change(frame,{altitude:undefined}),
  {...frame,lat:NaN},{...frame,lon:361},{...frame,player:{...frame.player,inside:true}}]) {
  assert.equal(stars(f),undefined);
  assert.deepEqual(stars(frame),city);
}

const folder=mkdtempSync(join(tmpdir(),'KO OP night ')),session=157;
try {
  const {values}=parseArgs({options:{reader:{type:'string'},native:{type:'boolean'},
    sanitize:{type:'boolean'},input:{type:'string'}}});
  const base=encodeFrame(frame,session,1),ack=Buffer.alloc(12);
  ack.write('KXA1');ack.writeUInt32LE(session,4);
  const table=Buffer.alloc(12);
  table.writeUInt32LE(session,4);table.writeUInt32LE(1,8);
  let clock=0;
  const writer=frameWriter(folder,session,()=>clock);
  await writer.prepare({table,faces:[]});
  const link=join(folder,'Features.kxl');
  writeFileSync(link,ack);
  assert.deepEqual(writer.write(frame,1),base);
  assert.equal(surveyLayers(base,frame,ack),base);
  assert.equal(capabilitiesExt.sky,16384);
  // KXA1 bit 14 means social gestures on a live link. A previous
  // session's KXB1 file cannot turn that into a night-sky request.
  const common=Buffer.from(ack);
  common.writeUInt32LE(capabilities.social,8);
  writeFileSync(link,common);
  clock+=250;
  assert.deepEqual(writer.write(frame,1),base);
  const second=Buffer.from(ack);
  second.write('KXB1');
  second.writeUInt32LE(capabilitiesExt.sky<<extensionShift,8);
  second.writeUInt32LE(session+1,4);
  writeFileSync(join(folder,'Features2.kxl'),second);
  clock+=250;
  assert.deepEqual(writer.write(frame,1),base);
  second.writeUInt32LE(session,4);
  writeFileSync(link,ack);
  writeFileSync(join(folder,'Features2.kxl'),second);
  // The stand-alone survey reader still speaks the original private mask.
  ack.writeUInt32LE(capabilitiesExt.sky,8);
  clock+=250;
  const packet=withLayers(base,{SKY1:city});
  assert.deepEqual(writer.write(frame,1),packet);
  assert.deepEqual(surveyLayers(base,frame,ack),packet);
  for (const f of [change(frame,{altitude:1}),change(frame,{utcMs:undefined})]) {
    const plain=encodeFrame(f,session,2);
    assert.deepEqual(writer.write(f,2),plain);
    assert.equal(surveyLayers(plain,f,ack),plain);
  }
  const optional=Object.fromEntries(Array.from({length:11},(_,i)=>['T'+String(i).padStart(3,'0'),Buffer.from([1])]));
  const twelve=withLayers(base,{...optional,SKY1:city});
  assert.equal(twelve.readUInt32LE(8),12);
  assert.throws(()=>withLayers(base,{...optional,SKY1:city,BAD1:Buffer.alloc(1)}));
  let reader=values.reader;
  if (values.native || values.sanitize) {
    reader=join(folder,'night-reader');
    const extra=values.sanitize?['-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']:[];
    execFileSync(process.env.CXX||'c++',['-std=c++17','-O1','-Wall','-Wextra','-Werror',...extra,
      fileURLToPath(new URL('pc-survey-live.cpp',import.meta.url)),'-o',reader],{stdio:'inherit'});
  }
  const run=input=>spawnSync(reader,[],{input,stdio:['pipe','pipe','inherit']}).status;
  if (reader) {
    const reply=execFileSync(reader,[],{input:base});
    assert.equal(reply.toString('ascii',0,4),'KXA1');
    assert.equal(reply.readUInt32LE(4),session);
    assert.ok(reply.readUInt32LE(8)&capabilitiesExt.sky);
    assert.equal(run(packet),0);
    assert.equal(run(twelve),0);
    for (const damage of [
      b=>b.writeFloatLE(1.1,0),b=>b.writeFloatLE(Infinity,4),
      b=>b.writeUInt32LE(4097,8),b=>b.fill(0,16,22),
      b=>b.writeInt16LE(-1,20),b=>b.writeUInt16LE(119,26),b=>b.writeUInt16LE(4001,26),
    ]) {
      const bad=Buffer.from(city);damage(bad);
      assert.equal(run(withLayers(base,{SKY1:bad})),2);
    }
    assert.equal(run(withLayers(base,{SKY1:city.subarray(0,-1)})),2);
    assert.equal(run(withLayers(base,{SKY1:Buffer.concat([city,Buffer.alloc(1)])})),2);
  }
  if (values.input) {
    const survey=JSON.parse(readFileSync(join(values.input,'Index.json')));
    assert.equal(survey.kind,'pc-street-survey');
    let frames=0,count=0;
    for (const row of survey.views) {
      if (!row.layers) continue;
      assert.match(row.layers,/^layers\/[a-z]+-(day|evening|night)\.kwf$/);
      const packet=readFileSync(join(values.input,row.layers));
      assert.equal(createHash('sha256').update(packet).digest('hex'),row.layerHash);
      if (reader) assert.equal(run(packet),0);
      let p=16+packet.readUInt32LE(4),found=0;
      while (p<packet.length) {
        const n=packet.readUInt32LE(p+4);
        if (packet.toString('ascii',p,p+4)==='SKY1') {
          const layer=Buffer.from(packet.subarray(p+8,p+8+n));
          const stars=layer.readUInt32LE(8),epoch=layer.readUInt32LE(12);
          assert.ok(stars<=4096 && n===16+12*stars);
          if (row.sun< -18) assert.ok(stars>0);
          layer.fill(0,12,16);
          assert.equal(crc32(layer)||1,epoch);
          found++;frames++;count+=stars;
        }
        p+=8+n;
      }
      assert.equal(p,packet.length);
      assert.equal(found,Number(row.sun<1),row.place);
    }
    assert.ok(frames>0);
    console.log('[PASS] Offline night survey',{frames,count});
  }
  console.log('[PASS] SKY1, original stars and planets, clock, city, rotation, fallback and negotiated frames',
    {catalogue:s.length/4,nCity,nDark});
} finally {rmSync(folder,{recursive:true,force:true});}
