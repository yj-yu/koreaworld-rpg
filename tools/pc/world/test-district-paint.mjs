// Manual source-to-cook comparison. Use --all for every pair of maps.
// No account, running server, image download or installed editor required.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readInput } from '../editor-input.mjs';
import { mkdtempSync,rmSync,readFileSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { districtTags,districtCode } from './district-tags.mjs';
import { atlasSheets,districtSheets,withDistricts,stageDistricts } from './district-paint.mjs';
import { canPaint } from './transport-paint.mjs';
import { displaySites } from './display-sites.mjs';
import { cookDisplays } from './display-models.mjs';
import { checkSeasonRows,visitSeasons } from './test-seasonal-displays.mjs';
import { readModel } from '../gltf.mjs';
import { encodeMesh } from '../ue-mesh.mjs';
import { encodeFrame } from './protocol.mjs';
import { frameWriter,crowdTables,capabilities,withLayers,skyBlock } from './layers.mjs';
import { windowBlock,landmarkPhase,installSkyline } from './windows.mjs';
import { placements,landmarks as sites } from './landmarks.mjs';
import { schedule,lightsFor } from './landmark-light.mjs';
import { Color,Scene,Group,Mesh } from 'three';
import { Document } from '@gltf-transform/core';
import { compile } from '../../../scripts/lib/cxx.mjs';
import { python } from '../../../scripts/lib/python.mjs';

const directory=mkdtempSync(join(tmpdir(),'koop-district-'));
const here=n=>join(directory,n);
const tool=n=>fileURLToPath(new URL('../../../apps/unreal/BuildTools/'+n,import.meta.url));
const save=(n,v)=>writeFileSync(here(n),v);
const list=atlasSheets(),keys=list.flatMap(d=>d.sites);
assert.ok(keys.includes('outdoorRink') && keys.includes('station'));
assert.equal(list.find(d=>d.sites.includes('jangchonwon'))?.source.finish,'north-jangchonwon.js');
assert.equal(list.find(d=>d.sites.includes('chongjinWalk'))?.source.finish,'north-chongjin-walk.js');
assert.equal(list.find(d=>d.sites.includes('inpungwon'))?.source.finish,'north-inpungwon.js');
assert.equal(new Set(keys).size,keys.length);
assert.equal(list.find(d=>d.sites.includes('hyesanStation'))?.source.finish,'north-hyesan-station.js');
assert.throws(()=>districtSheets([{key:'../missing'}]));
assert.throws(()=>districtSheets([{key:'repeat'},{key:'repeat'}]));
assert.throws(()=>districtTags({key:'a',shine:2},6));
const select=process.argv.includes('--all')?list:list.filter(d=>
  d.sites.some(k=>['station','sinuiju','outdoorRink','hamhungCorner','goeup','hyesanStation','tv','chollima','jangchonwon','inpungwon','chongjinWalk'].includes(k)));
const hash=b=>createHash('sha256').update(b).digest('hex');

async function compatibility() {
  const signs=[];
  for (const key of keys) {
    const bytes=districtTags({key,shine:3},6);
    for(let j=0;j<6;j++) {
      assert.equal(bytes[j*2],bytes[0]);
      assert.equal(bytes[j*2+1],(j<3?1:-1)*bytes[1]);
    }
    signs.push([districtCode(key),bytes[0],bytes[1]].join(' '));
  }
  save('Signs.txt',signs.join('\n'));
  const frame={world:'seoulworld-rpg',schema:1,tile:[0,0],axes:['east','up','south'],units:'m',
    frame:1,actors:[],sky:{hour:12,windowRates:[.1,.2,.3,.4]},
    player:{mode:'walk',position:[0,2,0],yaw:0,model:'kr-worker_0',scale:1},
    camera:{position:[0,2,1],quaternion:[0,0,0,1],aspect:16/9,verticalFov:60}};
  const base=encodeFrame(frame,75,1);
  const WIN1=windowBlock(frame,true);
  const ATM1=skyBlock({...frame,atmosphere:{opacity:.5,film:.25,falling:.125,north:-1,east:2}});
  save('SkyFirst.kxl',withLayers(base,{ATM1,WIN1}));
  save('SkyLast.kxl',withLayers(base,{WIN1,ATM1}));
  const winter=Date.parse('2026-12-21T18:30:00+09:00'),summer=Date.parse('2026-06-21T18:30:00+09:00');
  // Night begins 45 minutes after sunset (17:17 on 21 December).
  const season=utcMs=>landmarkPhase({lat:37.56,lon:126.97,sky:{hour:18.5,utcMs}});
  assert.equal(season(winter),2);
  assert.equal(season(summer),0);
  assert.equal(landmarkPhase({sky:{hour:18}}),1);
  assert.equal(landmarkPhase({sky:{hour:18,tod:'morning',pinned:'night'}}),0);
  const bank={id:'bank',emissiveDay:.11,emissiveNight:1.18};
  assert.deepEqual(schedule(bank,{gain:{bank:2.75}}),{ramp:[.11,.55*2.75,2.75],power:1.18});
  assert.deepEqual(schedule({id:'same'}),{ramp:[0,.55,1]});
  assert.throws(()=>schedule({id:'invalid',emissiveNight:-1}));
  const doc=new Document(),steel=doc.createMaterial(),dark=doc.createMaterial(),hot=doc.createMaterial('Emissive');
  const lit=doc.createMaterial().setEmissiveFactor([.1,.2,.3]);
  const node=(name,material)=>doc.createNode(name).setMesh(doc.createMesh()
    .addPrimitive(doc.createPrimitive().setMaterial(material)));
  const lamps=lightsFor([node('beam',steel),node('glow',steel),node('wall',dark),node('torch',hot),node('g',lit)]);
  assert.equal(lamps.size,3);
  assert.deepEqual(lamps.get(steel),{lampTint:new Color(0xffd28a).toArray(),lampPower:1.6});
  assert.deepEqual(lamps.get(lit),{lampTint:[.1,.2,.3],lampPower:1});
  assert.equal(lamps.get(hot).lampPower,1);
  const faint=doc.createMaterial().setEmissiveFactor([.001,0,0]);
  assert.deepEqual(lightsFor([node('wall',faint)]).get(faint),{lampTint:[0,0,0],lampPower:0});
  const extended=windowBlock({...frame,sky:{...frame.sky,tod:'sunset'}},true,true);
  assert.equal(extended.length,36);
  assert.deepEqual(extended.subarray(0,32),WIN1);
  save('LandmarkFirst.kxl',withLayers(base,{WIN1:extended,ATM1}));
  save('LandmarkLast.kxl',withLayers(base,{ATM1,WIN1:extended}));
  const scene=new Scene(),group=new Group(),fixture=new Mesh();
  group.name='seoul-hero-landmarks';
  fixture.name='lm-roof-lights';
  fixture.material.uniforms={gain:{value:{r:.18375}}};
  scene.add(group);
  globalThis.__game={scene};
  try {
    installSkyline();
    assert.equal(globalThis.__koopSkyline(),undefined);
    group.add(fixture);
    assert.equal(globalThis.__koopSkyline(),.18375);
    fixture.visible=false;
    assert.equal(globalThis.__koopSkyline(),0);
    scene.remove(group);
    assert.equal(globalThis.__koopSkyline(),undefined);
  } finally {
    delete globalThis.__koopSkyline;
    delete globalThis.__game;
  }
  const source=JSON.parse(readFileSync(new URL('../../../public/data/landmarks-meta.json',import.meta.url))).skyline.trim.lines;
  let segments=0;
  for (const [id,lines] of Object.entries(source)) {
    const entry=sites.find(s=>s.id===id);
    const rows=placements(...entry.tile,{pos:[],idx:[],entranceHeights:new Map([[id,87.5]])});
    const placed=rows.find(r=>r.id===id);
    assert.deepEqual(placed.skyline,lines);
    assert.equal(placed.location[2],100*((entry.fixed?entry.y:87.5)+entry.yOff));
    segments+=lines.length;
  }
  assert.ok(segments>0);
  save('Skyline.txt',Object.values(source).flat().map(row=>row.join(' ')).join('\n'));
  for (const gain of [NaN,Infinity,1.01,-.01,undefined]) {
    assert.equal(windowBlock({...frame,sky:{...frame.sky,skyline:gain}},true,true,true).length,36);
  }
  const {windows,districts,landmarks,skyline}=capabilities;
  const crowd=await crowdTables(75);
  for (const feature of [0,windows,windows|landmarks,windows|districts,windows|districts|landmarks,
      windows|skyline,windows|districts|landmarks|skyline]) {
    const channel=frameWriter(directory,75);
    await channel.prepare(crowd);
    const ack=Buffer.alloc(12);
    ack.write('KXA1');ack.writeUInt32LE(75,4);ack.writeUInt32LE(feature,8);
    save('Features.kxl',ack);
    for (const [id,pinned] of ['noon','night','sunset'].entries()) {
      frame.sky.pinned=pinned;
      frame.sky.skyline=[0,1,.18375][id];
      const packet=channel.write(frame,1);
      const legacy=!(feature&districts),full=!legacy && !!(feature&landmarks);
      const roof=full && !!(feature&skyline);
      const win=windowBlock(frame,!legacy,full,roof);
      assert.equal(win.length,roof?40:full?36:legacy?16:32);
      if (roof) assert.equal(win.readFloatLE(36),Math.fround(frame.sky.skyline));
      if (full) assert.equal(win.readUInt32LE(32),[0,2,1][id]);
      assert.deepEqual(packet,feature?withLayers(base,{WIN1:win}):base);
      if (feature) save(legacy?'Legacy.kxl':(roof?'Roof':full?'Lamp':'')+id+'.kxl',packet);
    }
  }
  console.log('[PASS] Skyline source and shared placement',Object.keys(source).length,segments);
  const flags=process.argv.includes('--sanitize')?['-O1','-fsanitize=address,undefined',
    '-fno-omit-frame-pointer','-fno-sanitize-recover=all']:['-O2'];
  compile(['-std=c++17','-Wall','-Wextra','-Werror','-Wshadow',
    ...flags,tool('districts.cpp'),'-o',here('read')],{stdio:'inherit'});
  execFileSync(here('read'),[directory],{stdio:'inherit'});
  await checkSeasonRows(directory,crowd,frame,flags);
}
async function roof(id,glb,entry,nodes) {
  const {addPavilion}=await import('./pavilion.mjs');
  const base={tier:'base',sourceHash:entry.sha256,credit:entry.credit,license:entry.license,
    parts:[{sourceNode:nodes[0].getName()}]};
  const variants=[base];
  let saves=0;
  function parts(name,tier,info,category,_,doc) {
    ++saves;
    assert.deepEqual([name,tier,category],[id,'detail','prop']);
    const [node]=doc.getRoot().listNodes();
    const [prim]=node.getMesh().listPrimitives();
    const mesh=encodeMesh(node,prim,false,null,false);
    assert.equal(node.getName(),'Taebong cover tiles');
    assert.equal(mesh.readUInt32LE(8)/3,234840);
    const p=prim.getAttribute('POSITION').getArray(),n=prim.getAttribute('NORMAL').getArray();
    const tri=prim.getIndices().getArray();
    for (let i=0;i<tri.length;i+=3) {
      const a=tri[i]*3,b=tri[i+1]*3,c=tri[i+2]*3;
      const u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2];
      const x=p[c]-p[a],y=p[c+1]-p[a+1],z=p[c+2]-p[a+2];
      const dot=(v*z-w*y)*(n[a]+n[b]+n[c])+(w*x-u*z)*(n[a+1]+n[b+1]+n[c+1])+
        (u*y-v*x)*(n[a+2]+n[b+2]+n[c+2]);
      if (!(dot>0)) assert.fail('Inverted ceramic lighting on face '+i/3);
    }
    return {tier,sourceHash:info.sha256,parts:[{sourceNode:node.getName()}]};
  }
  const cook=(list,hit)=>addPavilion(id,glb,list,parts,{get:()=>hit});
  assert.deepEqual(await cook(variants),base.parts);
  assert.equal(variants.length,2);
  const [detail]=variants;
  assert.equal(detail.baseHash,base.sourceHash);
  assert.notEqual(detail.sourceHash,base.sourceHash);
  assert.deepEqual(detail.parts,[...base.parts,{sourceNode:'Taebong cover tiles'}]);
  assert.equal(variants.at(-1),base);
  const replacement={tier:'detail',package:'native'};
  const custom=[replacement,base];
  assert.equal(await cook(custom),undefined);
  assert.deepEqual(custom,[replacement,base]);
  const restored=[base];
  assert.equal(await cook(restored,detail),detail.parts);
  assert.equal(restored[0],detail);
  assert.equal(saves,1);
}

async function displays() {
  const rows=displaySites(),ids=new Set(),sheets=new Set();
  const all=process.argv.includes('--all');
  const sample=rows.filter(r=>all || /^exhibits\/(kaesong-gantry|taebong|cycle-parking|kuju-yard|hoeryong-walk-street|onsong-park)\/0$/.test(r.id));
  assert.ok(sample.length>=3);
  const models=await cookDisplays(sample);
  await visitSeasons(sample,models,directory);
  assert.equal(models.length,sample.length);
  let triangles=0;
  for (const [i,{id,placement,glb,entry}] of models.entries()) {
    assert.ok(!ids.has(id) && id===sample[i].id);
    ids.add(id);
    assert.equal(entry.sha256,createHash('sha256').update(glb).digest('hex'));
    const [tx,tz,north,east,up]=placement,{x,y=0,z}=sample[i].site;
    assert.ok(Math.hypot(tx*1000+east/100-x,tz*1000-north/100-z,up/100-y)<1e-8);
    const nodes=(await readModel(glb,id)).getRoot().listNodes();
    if (id==='exhibits/taebong/0') await roof(id,glb,entry,nodes);
    assert.ok(nodes.length>0 && nodes.length<=8);
    for (const node of nodes) for (const part of node.getMesh().listPrimitives()) {
      const map=part.getMaterial().getBaseColorTexture();
      if (map) {
        assert.ok(part.getAttribute('TEXCOORD_0'));
        sheets.add(createHash('sha256').update(map.getImage()).digest('hex'));
      }
      const geometry=encodeMesh(node,part,!!map,null,part.getMaterial().getAlphaMode()==='MASK');
      triangles+=geometry.readUInt32LE(8)/3;
      for (let j=16;j<16+geometry.readUInt32LE(4)*56;j+=56) {
        const length=Math.hypot(...[12,16,20].map(k=>geometry.readFloatLE(j+k)));
        assert.ok(Math.abs(length-1)<1e-5,id+' lost its normal');
      }
    }
  }
  assert.ok(triangles>0 && sheets.size);
  console.log('[PASS] Original street scenery',{models:ids.size,triangles,sheets:sheets.size});
}
// Keep all input tables and global worker state in a dedicated worker.
async function boards() {
  const {cookBoards,boardSurface,boardDocument,boardEntry,boardAnchor,boardId}=await import('./board-models.mjs');
  const {surfaceCoordinates,encodeTexture,encodeStreetMask}=await import('../ue-textures.mjs');
  const {boardKey,letteringKey}=await import('./board-inputs.mjs');
  const {boardCells}=await import('./board-sites.mjs');
  const all=process.argv.includes('--all');
  const selection=all ? undefined : new Set(['3_-2','0_0']);
  const reference=JSON.parse(readFileSync(new URL('../../../public/chunks/manifest.json',import.meta.url)));
  const expected=new Set(boardCells(reference,selection).map(([k])=>k));
  const before=[globalThis.fetch,globalThis.self,globalThis.postMessage];
  const {inputs,books,empty}=await cookBoards(selection);
  assert.match(boardKey(inputs),/^[a-f0-9]{64}$/);
  assert.match(letteringKey(),/^[a-f0-9]{16}$/);
  for (const key of empty) assert.ok(expected.delete(key),key);
  assert.deepEqual([globalThis.fetch,globalThis.self,globalThis.postMessage],before);
  assert.ok(inputs.includes('public/data/street-boards/bomun.json'));
  assert.ok(inputs.includes('public/data/street-walls/bomun.json'));
  assert.ok(inputs.some(s=>s.endsWith('.woff2')) && inputs.includes('src/signs.js'));
  assert.ok(inputs.includes('public/data/street-signs/myeongdong-rest.json'));
  assert.ok(inputs.includes('public/data/street-signs/fonts/roman.woff2'));
  assert.ok(inputs.some(s=>s.startsWith('public/data/street-signs/fonts/myeongdong-') && s.endsWith('.woff2')));
  assert.ok(books.length);
  const recorded=new Map();
  let signs=0,painted=0,triangles=0,slots=0,glow=0,ages=0;
  for (const {mask,cells,slots:pages} of books) {
    assert.ok(cells.every(c=>!!c.recorded===!!cells[0].recorded));
    if (cells[0].recorded) for (const c of cells)
      assert.deepEqual([c.tx>>4,(c.tz+8)>>4],[cells[0].tx>>4,(cells[0].tz+8)>>4]);
    slots+=pages.reduce((a,b)=>a+b);
    const {info,data}=await sharp(mask).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true});
    assert.deepEqual([info.width,info.height,info.channels],[4096,4096*pages.length,4]);
    await assert.rejects(encodeTexture(mask,3,33071,33071),/encoding/);
    const single=await encodeStreetMask(mask,33071,33071);
    assert.equal(single.length,24+info.width*info.height);
    assert.deepEqual([4,8,12,16,20].map(i=>single.readUInt32LE(i)),[4096,info.height,3,1,1]);
    for (let j=24;j<single.length;j++)
      if (single[j]!==data[(j-24)*4+3]) assert.fail('Coverage mismatch at '+j);
    await assert.rejects(encodeStreetMask(mask,10497,33071),/Invalid street mask/);
    // White photo mask with the game's solid centre, an open margin
    // and visible ink in the first actual letter.
    const a=(x,y)=>data[(y*4096+x)*4+3];
    assert.equal(a(32,32),255);
    assert.equal(a(0,0),0);
    let filled=0;
    for (let y=0;y<64;y++) for (let x=64;x<4096;x++) if (a(x,y)) ++filled;
    assert.ok(filled>64);
    const sheet=createHash('sha256').update(mask).digest('hex');
    for (const cell of cells) {
      const {tx,tz}=cell,key=tx+','+tz;
      assert.ok(expected.delete(key),key);
      assert.ok(inputs.includes('public/chunks/'+reference.chunks[key].sFile));
      const [x,z,north,east,up]=boardAnchor(tx,tz);
      assert.deepEqual([x*1000+east/100,z*1000-north/100,up],[tx*500+250,tz*500+250,0]);
      assert.match(boardId(tx,tz),/^exhibits\/seoul-[np][0-9]+-[np][0-9]+\/0$/);
      assert.match(boardEntry(cell,sheet).sha256,/^[a-f0-9]{64}$/);
      const doc=boardDocument(cell,mask);
      const [node]=doc.getRoot().listNodes();
      const [part]=node.getMesh().listPrimitives(),coords=surfaceCoordinates(part);
      boardSurface(node,part,coords);
      const mesh=encodeMesh(node,part,true,coords,true);
      assert.equal(mesh.readUInt32LE(8),cell.indices.length);
      if (cell.recorded) {
        assert.ok(cell.recorded<=cell.signs);
        recorded.set(key,cell.recorded);
        if ([0,1].includes(tx) && [0,1].includes(tz)) assert.equal(cell.raised,true);
      }
      if (!cell.recorded) assert.equal(cell.raised,false);
      signs+=cell.signs;
      painted+=cell.painted;
      triangles+=cell.indices.length/3;
      for (let i=0;i<mesh.readUInt32LE(4);i++) {
        const at=16+56*i,read=j=>mesh.readFloatLE(at+j);
        assert.ok(Math.abs(read(0)+100*cell.xyz[i*3+2])<.004 && Math.abs(read(4)-100*cell.xyz[i*3])<.004);
        assert.ok(Math.abs(Math.hypot(read(12),read(16),read(20))-1)<1e-5);
        assert.ok(Math.abs(read(24)-cell.uv[2*i]/65535)<1e-6 && Math.abs(read(28)-cell.uv[2*i+1]/65535)<1e-6);
        assert.equal(read(32),cell.finish[2*i]);
        assert.equal(read(36),cell.finish[2*i+1]);
        if (read(32)>0) ++glow;
        if (read(36)>0) ++ages;
      }
      for (let j=0;j<cell.indices.length;j+=3) {
        const p=cell.xyz,n=cell.normals;
        const a=cell.indices[j]*3,b=cell.indices[j+1]*3,c=cell.indices[j+2]*3;
        const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
        const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
        assert.ok((y*w-z*v)*n[a]+(z*u-x*w)*n[a+1]+(x*v-y*u)*n[a+2]>0,key+' sign winding');
      }
    }
  }
  assert.equal(expected.size,0);
  assert.ok(glow && ages);
  assert.ok(signs>0 && painted>0 && painted<signs && slots>0);
  // Recorded Myeongdong walls on both sides of the 500 m boundaries.
  // Low roofs and conflicting rows can legitimately remove some signs.
  const placed=['0,0','0,1','1,0','1,1'].map(k=>recorded.get(k));
  assert.ok(placed.every(n=>n>0) && placed.reduce((n,s)=>n+s,0)>1500);
  console.log('[PASS] Original street signs',{inputs:inputs.length,books:books.length,signs,painted,placed,triangles,slots});
}

async function inspect() {
  assert.ok(canPaint(),'Set CHROME_PATH to a Chromium installation');
  await boards();
  await displays();
  const cooked=await stageDistricts(directory,select);
  const table=new Map(),seen=new Set();
  for (const entry of cooked) for (const {code,key} of entry.sites) {
    assert.equal(code,districtCode(key));
    assert.ok(!table.has(key));
    table.set(key,entry);
  }
  save('District.json',JSON.stringify(cooked));
  execFileSync(python,['-B','-c',`
import json,pathlib,sys
sys.path.insert(0,sys.argv[1])
from prepare import check_districts
base=pathlib.Path(sys.argv[2])
data=json.loads((base/'District.json').read_text())
check_districts(base,data,{})
site=data[0]['sites'][0]
site['code']+=1
try:
    check_districts(base,data,{})
except Exception:
    pass
else:
    raise AssertionError('Wrong site accepted')
`,tool('.'),directory],{stdio:'inherit'});
  let pixels=0;
  await withDistricts(select,async draw=>{
    for (const row of select) {
      const original=await draw(row);
      const part=table.get(row.sites[0]);
      for(const key of row.sites) assert.equal(table.get(key),part);
      assert.deepEqual(part.properties,original.properties);
      for(const channel of ['albedo','glow']) {
        const entry=part.maps[channel];
        const data=readInput(here('Textures/'+entry.name+'.kwt'));
        assert.equal(hash(data),entry.hash);
        assert.equal(data.toString('ascii',0,4),'KWT1');
        const [w,h]=[4,8].map(i=>data.readUInt32LE(i));
        if(row.sites.some(k=>['jangchonwon','inpungwon','chongjinWalk'].includes(k)))assert.deepEqual([w,h],[256,256]);
        const source=await sharp(Buffer.from(original[channel],'base64')).ensureAlpha().raw().toBuffer();
        assert.equal(data.length,24+4*w*h);
        assert.equal(source.length,4*w*h);
        for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
          const i=(y*w+x)*4,j=24+((h-y-1)*w+x)*4;
          if (data[j]!==source[i+2] || data[j+1]!==source[i+1] ||
              data[j+2]!==source[i] || data[j+3]!==source[i+3])
            throw Error('District map mismatch '+entry.name+' '+x+' '+y);
        }
        pixels+=w*h;seen.add(entry.hash);
      }
    }
  });
  assert.notEqual(table.get('station').surfaceKey,table.get('outdoorRink').surfaceKey);
  console.log('[PASS] District maps, orientation and colour',{sites:table.size,
    groups:select.length,materials:cooked.length,images:seen.size,pixels});
}
try {
  await compatibility();
  if(!process.argv.includes('--protocol')) await inspect();
  if (process.argv.includes('--all')) await import('../../../apps/unreal/BuildTools/bridges.mjs');
} finally { rmSync(directory,{recursive:true,force:true}); }
