// Check the real street factories in the closed painter, then exercise
// the optional session with and without support for active site rows.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync,realpathSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from '../../../scripts/lib/cxx.mjs';
import { readModel } from '../gltf.mjs';
import { displaySources } from './display-sites.mjs';
import { displayTerrain } from './display-models.mjs';
import { capabilities,frameWriter,seasonBlock } from './layers.mjs';
import { paintDocument } from './transport-paint.mjs';
import { visitLesson } from './test-practice-kart.mjs';
import { installStreet } from './street-source.mjs';

export async function checkSeasonRows(root,tables,frame,flags) {
  const make=async bits=>{
    const live=frameWriter(root,75);
    await live.prepare(tables);
    const ack=Buffer.alloc(12);
    ack.write('KXA1');ack.writeUInt32LE(75,4);ack.writeUInt32LE(capabilities.street,8);
    writeFileSync(join(root,'Features.kxl'),ack);
    ack.write('KXB1');ack.writeUInt32LE(bits,8);
    writeFileSync(join(root,'Features2.kxl'),ack);
    live.write(frame,1);
    return live;
  };
  const current=await make(256),old=await make(8);
  assert.ok(current.seasons && !old.seasons);
  for (const active of [1,3,12,28,32]) {
    const seasons={active,willow:[1,.53,.18]},f={...frame,seasons};
    const data=current.write(f,2);
    assert.ok(data.includes('NDS1') && !old.write(f,2).includes('NDS1'));
    // This is the only layer in this negotiation. The KXL1 envelope
    // itself adds 16 bytes to the otherwise unwrapped KWF4.
    assert.equal(data.length-old.write(f,2).length,16+(active&8?24:12));
    writeFileSync(join(root,active+'.kxl'),data);
  }
  for (const active of [0,2,4.1,8,16,64]) assert.equal(seasonBlock({active}),undefined);
  assert.equal(seasonBlock({active:12,willow:[1,NaN,1]}),undefined);
  assert.deepEqual(current.write(frame,3),old.write(frame,3));
  const out=join(root,process.platform==='win32'?'season.exe':'season');
  const file=fileURLToPath(new URL('../../../apps/unreal/BuildTools/seasons.cpp',import.meta.url));
  compile(['-std=c++17','-Wall','-Wextra','-Werror',...flags,file,'-o',out],{stdio:'inherit'});
  execFileSync(out,[],{cwd:root,stdio:'inherit'});
}

async function replay({row,tile}) {
  const g=globalThis.__game,T=g.THREE;
  const {createScenery}=await import(new URL(row.module,document.baseURI).href);
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const terrain=async()=>({heights:new Float32Array(bytes(tile.heights).buffer),cover:bytes(tile.cover)});
  const extra=new Set(),collider={addExtra:b=>extra.add(b),removeExtra:b=>extra.delete(b)};
  const enter=()=>createScenery({T,scene:g.scene,sites:[row.site],terrain,collider});
  const read=()=>globalThis.__koopStreet(0,0).seasons;
  const empty=()=>{if (read() || extra.size || g.scene.children.length) throw Error('Display was retained');};
  empty();
  const early=enter();
  early.dispose();await early.ready;empty();
  const frames=[];
  for (let visit=0;visit<2;visit++) {
    const view=enter();
    try {
      await view.ready;
      if (!extra.size) throw Error('Missing original bounds');
      for (const k of ['bare','spring','summer','autumn','bare']) {
        view.watch?.(()=>({k}));
        const state=read(),willow=g.scene.getObjectByName('KP Hoeryong willows');
        if (!state || willow && state.willow.some((v,i)=>v!==willow.material.color.toArray()[i]))
          throw Error('Incorrect live display');
        const visible=g.scene.children.filter(m=>m.visible);
        const size=visible.reduce((s,m)=>s+(m.count??1)*Math.min(m.geometry.drawRange.count,m.geometry.index.count),0);
        frames.push({state,size});
        g.scene.visible=false;
        if (read()) throw Error('Hidden view emitted a street display');
        g.scene.visible=true;
      }
    } finally { view.dispose(); }
    empty();
  }
  return frames;
}

export async function visitSeasons(sample,models,folder) {
  const rows=sample.filter(r=>/^exhibits\/(kuju-yard|hoeryong-walk-street|onsong-park)\/0$/.test(r.id));
  assert.equal(rows.length,3);
  const dir=realpathSync(fileURLToPath(new URL('../../../public/',import.meta.url)));
  const {modules,terrain}=displaySources(dir,rows),tiles=await displayTerrain(rows,terrain);
  await paintDocument(add=>{
    for (const m of modules) add(m,readFileSync(join(dir,m)));
  },async page=>{
    await page.evaluate(async()=>{
      const THREE=await import(new URL('three.module.js',document.baseURI).href);
      globalThis.__game={THREE,scene:new THREE.Scene()};
    });
    assert.ok(await page.evaluate(installStreet,{sites:true}));
    const bits=new Map([['KP Kuju stonework',1],['KP Kuju leaves',2],['KP Hoeryong piers',4],
      ['KP Hoeryong willows',8],['KP Hoeryong crowns',16],['KP practice streets',32]]);
    for (const row of rows) {
      const tile=tiles[row.placement.slice(0,2).join('_')];
      const frames=await page.evaluate(replay,{row,tile});
      if (row.id==='exhibits/onsong-park/0') await visitLesson(page,row,tile,folder);
      const {glb}=models.find(m=>m.id===row.id);
      const nodes=(await readModel(glb,row.id)).getRoot().listNodes();
      assert.deepEqual(frames.slice(0,5),frames.slice(5));
      for (const {state,size} of frames) {
        const packet=seasonBlock(state);
        assert.ok(packet && size && nodes.every(n=>bits.has(n.getName())));
        const visible=nodes.filter(n=>bits.get(n.getName())&packet.readUInt32LE(0));
        const baked=visible.reduce((s,n)=>s+n.getMesh().listPrimitives()[0].getIndices().getCount(),0);
        assert.equal(baked,size,row.id);
      }
      if (row.id.includes('hoeryong')) {
        assert.notDeepEqual(frames[1].state.willow,frames[3].state.willow);
        assert.ok(frames[0].size<frames[1].size);
      }
    }
  });
  console.log('[PASS] Streamed street displays, four seasons, exact leaf ranges and disposal');
}
