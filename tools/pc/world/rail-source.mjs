// Read-only renderer for the original public rail layer. The browser owns
// routes, trains, obstruction tests, tunnel cuts and all boarding rules.
// Never install timers, a mock document or a mutable __game on the host.
import { registerHooks } from 'node:module';
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { Scene } from 'three';
import * as THREE from '../../../src/three-ns.js';
import { decodeBores } from '../../../public/structs/rail-bores/codec.js';
import { boreIndex } from '../../../public/structs/rail-bores/index.js';
import { readFileSync,observe } from './build-inputs.mjs';

const root=new URL('../../../public/',import.meta.url),base=pathToFileURL(realpathSync(root)+'/').href;
const layer=new URL('props-ext/railways.js?pc-rail-static',root).href;
const bores=new URL('structs/rail-bores/layer.js?pc-rail-static',root).href;

// Bind private browser dependencies in this import only. Keep the line
// generator, height rules, station and bridge builders, clipping against
// roads and route tables in the source. A changed hook must fail visibly.
function edit(source,before,after,count=1) {
  if(source.split(before).length!==count+1) throw Error('Rail source binding changed at '+before);
  return source.replaceAll(before,()=>after);
}
function staticLayer(source) {
  const start='export function createRailways({ THREE }, scene, heightAt) {';
  // The public layer now shares a frame queue with other browser modules.
  // Its fallback timer would race the isolated queue in this offline job.
  // Schedule each original work slice on our local frame, including disposal.
  source=edit(source,start,start+`
    const {window,document,fetch,requestAnimationFrame:nextTurn,cancelAnimationFrame:dropTurn,
      setInterval,clearInterval,createRailBores,createParkedTrains,trains}=scene.userData.offline;
    const globalThis=window;
  `);
  // Supply the static route sink. Loading animated trains in this worker
  // would spawn an animation loop and duplicate the separate MOV1 stream.
  source=edit(source,'let TR = null, trP = null,','let TR = trains, trP = Promise.resolve(),');
  // Record source ownership before the renderer sorts its triangle index.
  // Concrete UVs also occur on bridges. They are not a platform identifier.
  source=edit(source,'nSlab.push({ f,','nSlab.push({ start:P.length/3,elev,f,');
  source=edit(source,'platformKit(quad, { n,','nSlab.at(-1).kit=P.length/3; platformKit(quad, { n,');
  source=edit(source,'if (pair && (span.first','nSlab.at(-1).end=P.length/3; if (pair && (span.first');
  source=edit(source,'const along = I.length ?',
    'scene.userData.offline.platforms=scene.userData.offline.platformRanges(nSlab,joined); const along = I.length ?');
  // Bake the source's close-up cross sections on both sides of a tile
  // boundary. The live camera thresholds would change rail vertices when
  // a track anchor is close to one tile centre but not its neighbour.
  for(const [threshold,fixed,count] of [
    ['near = d0 < (low ? 220 : 500)','near = true'],
    ['slope = d0 < (low ? 450 : 1000)','slope = true'],
    ['const FLANK = 300','const FLANK = Infinity'],
    ['tramGrade?.(S,px,pz,low?220:500,','tramGrade?.(S,px,pz,Infinity,'],
    ['(low ? 300 : 500) ** 2','Infinity',2],
    ['(low ? 350 : 700) ** 2','Infinity'],
    ['(low ? 120 : 250)','Infinity'],
    // Keep the original material's .6 m sleepers throughout the tile.
    // The browser's separate instance ring follows the player at runtime.
    ['slR = low ? SLEEPER_R_LOW : SLEEPER_R','slR = 0']
  ]) source=edit(source,threshold,fixed,count);
  return source;
}
// pack() keeps all surviving vertices in source order. Map the starts of
// the structure and its canopy independently of the camera's axis order.
function platformRanges(slabs,removed) {
  let index=0,live=0;
  function mapped(i) {
    if(!Number.isInteger(i) || i<index || i>removed.length) throw Error('Invalid rail platform range');
    while(index<i) if(!removed[index++]) live++;
    return live;
  }
  return slabs.map(({start,kit,end,...s})=>({...s,start:mapped(start),kit:mapped(kit),end:mapped(end)}));
}
async function original() {
  const hook=registerHooks({load(url,context,next) {
    const result=next(url,context);
    if(url!==layer && url!==bores) return result;
    const code=Buffer.from(result.source).toString('utf8');
    const source=url===layer ? staticLayer(code) : edit(code,
      'function createRailBores({ url, heightAt, onReady })',
      'function createRailBores({ url, heightAt, onReady, createBoreTable, globalThis })');
    return {...result,source};
  }});
  try {
    const {createRailways}=await import(layer);
    const {createRailBores}=await import(bores);
    return {createRailways,createRailBores};
  } finally {hook.deregister();}
}
let ready;
const index=new URL('data/railways.json',root);
const files=JSON.parse(readFileSync(index));
const local=/^(?:korea\/rw_|rail\/s_)-?\d+_-?\d+\.json$/;
function readTile(url) {
  const path=url.href.slice(root.href.length);
  if(!url.href.startsWith(root.href) || !local.test(path)) throw Error('Unexpected rail asset');
  observe(url);
  const file=realpathSync(url);
  if(!pathToFileURL(file).href.startsWith(base)) throw Error('Outside public rail data');
  return JSON.parse(readFileSync(file));
}
function within(list,size,x,z) {
  for(let i=0;i<list?.length;i+=2) {
    const dx=Math.max(0,Math.abs(x-(list[i]+.5)*size)-size/2);
    const dz=Math.max(0,Math.abs(z-(list[i+1]+.5)*size)-size/2);
    if(dx*dx+dz*dz < 1500*1500) return true;
  }
  return false;
}
export function railRange(tx,tz,north) {
  const x=(tx+.5)*1000,z=(tz+.5)*1000;
  return within(files.k,16000,x,z) || within(files.s,4000,x,z) || within(north?.railTiles,16000,x,z);
}
function boreTable() {
  let near;
  return {near(...args) {
    if(!near) {
      const bytes=readFileSync(new URL('data/rail-tunnels.bin',root));
      near=boreIndex(decodeBores(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)));
    }
    return near(...args);
  }};
}

// An isolated frame queue allows all original local tile requests to settle
// before running the first build slice. No gameplay manager receives a write.
export async function readRails({tx,tz,north,streamer,heightAt,surfaceAt,coverAt,prepare,visit}) {
  const {createRailways,createRailBores}=await (ready??=original());
  const x=(tx+.5)*1000,z=(tz+.5)*1000,scene=new Scene(),frames=new Map();
  const sources=[],paths=[],routes={},pending=[];
  let next=0,error;
  const keep=(file,data)=>{paths.push(file);sources.push(data);return data;};
  const localNorth=north && {
    railTiles:north.railTiles,railPlatform:north.railPlatform,tramGrade:north.tramGrade,
    rail(key) {
      const request=north.rail(key).then(data=>keep('north/rw_'+key,data),e=>{error=e;return null;});
      pending.push(request);
      return request;
    },
    tramTracks(lines){routes.trams=lines;},
    railTraffic(lines){routes.north=lines;}
  };
  const game={st:{pos:{x,z}},mobile:{lowSpecActive:false},surfaceAt,coverAt,
    streamer:{...streamer,korea:{north:localNorth}}};
  const window={__game:game};
  const nothing=()=>{};
  scene.userData.offline={
    window,platformRanges,document:{baseURI:root.href},
    setInterval:nothing,clearInterval:nothing,
    requestAnimationFrame(cb){frames.set(++next,cb);return next;},
    cancelAnimationFrame:id=>frames.delete(id),
    async fetch(url) {
      try {
        const data=url.href===index.href?files:keep(url.href.slice(root.href.length),readTile(url));
        return {ok:true,json:async()=>data};
      } catch(e) {error=e;return {ok:false};}
    },
    createRailBores:options=>createRailBores({...options,globalThis:window,createBoreTable:boreTable}),
    createParkedTrains:()=>({*plan(){return [];},show:nothing,dispose:nothing}),
    trains:{
      setPlayer:nothing,dispose:nothing,
      setTracks(lines,platforms){routes.lines=lines;routes.platforms=platforms;},
      setCrossings(rows){routes.crossings=rows;}
    }
  };
  const rail=createRailways({THREE},scene,heightAt);
  try {
    await new Promise(resolve=>setImmediate(resolve));
    await Promise.all(pending);
    if(error) throw error;
    if(!await prepare(sources,paths)) return [];
    for(let n=0;frames.size || rail.busy;n++) {
      if(n>=4096) throw Error('Rail geometry did not settle');
      for(const [id,cb] of [...frames]) {frames.delete(id);cb();}
      await new Promise(resolve=>setImmediate(resolve));
      if(error) throw error;
    }
    return await visit({scene,rail,routes,paths});
  } finally {rail.dispose();frames.clear();}
}
