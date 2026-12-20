// Replay the packaged near roads on their actual DEM triangles.
// Run the city and regional workers separately. Each owns the worker
// globals and uses the same offline line and pavement data as the client.
// node scripts/audit-road-surfaces.mjs [--seoul] [--stride=1] [--out=...]
// For a complete parallel regional check use --part=1/4 through --part=4/4
// with a separate output file per process. Each macro is read exactly once.
import fs from 'node:fs';
import {parseArgs} from 'node:util';
import {hdChunk} from '../public/traffic-ext/hd-roads.js';
import {regionalChunks,regionalChunk} from './lib/paint-regions.mjs';

const {min,max,floor,abs}=Math;
const {values:{seoul,stride:step,out,list,part}}=parseArgs({options:{
  seoul:{type:'boolean'},stride:{type:'string',default:'1'},
  out:{type:'string'},list:{type:'string'},part:{type:'string'},
}});
const stride=Number(step);
if(!Number.isSafeInteger(stride) || stride<1)throw Error('Invalid stride');
if(part!=null && (list || seoul || stride!==1 || !/^[1-9]\d*\/[1-9]\d*$/.test(part)))
  throw Error('Use --part=i/N with a full regional check');
const input=list ? JSON.parse(fs.readFileSync(list,'utf8')) : null;
const summary=()=>({triangles:0,area:0,samples:0,buried:0,carriagewayBuried:0,inverted:0,min:Infinity,max:-Infinity});
const report={scope:seoul?'seoul':'regional',stride,tiles:0,withGround:0,before:summary(),after:summary(),issues:[]};
if(part)report.part=part;
let tx,tz,seen=0,example,visible;
function inspect({pos:p,idx,detail},ranges,ht,done,end,tiles) {
  if(!ranges.length || !tiles.length)return;
  if(done)report.withGround++;
  const stats=done?report.after:report.before, cell=tiles[0].cell;
  const surface=new Uint8Array(detail.length);
  for(let i=0;i<ranges.length;i+=3)surface.fill(1,ranges[i],ranges[i+1]);
  if(done)surface.fill(1,end);
  let low,high,xMin,zMin;
  function probe(x,y,z) {
    const gap=y-(visible?max(ht(x,z),visible(x,z)):ht(x,z));
    if(!Number.isFinite(gap))throw Error('Non-finite sample at '+[tx,tz,x,z]);
    if(gap<low){low=gap;xMin=x;zMin=z;}
    high=max(high,gap);
    stats.samples++;
  }
  // The signed distance is linear on each overlap polygon. Check all
  // corners, including grid vertices entirely inside a wide road face.
  function edge(a,b) {
    const x=p[a],y=p[a+1],z=p[a+2],dx=p[b]-x,dy=p[b+1]-y,dz=p[b+2]-z;
    probe(x,y,z);
    for(let axis=0;axis<4;axis++) {
      const u=axis===0?x:axis===1?z:axis===2?x+z:x-z;
      const d=axis===0?dx:axis===1?dz:axis===2?dx+dz:dx-dz;
      for(let s=(floor(min(u,u+d)/cell)+1)*cell;s<max(u,u+d);s+=cell) {
        const t=(s-u)/d;
        probe(x+dx*t,y+dy*t,z+dz*t);
      }
    }
  }
  for(let m=0;m<idx.length;m+=3) {
    const i=idx[m],j=idx[m+1],k=idx[m+2];
    if(!surface[i] || !surface[j] || !surface[k])continue;
    const a=i*3,b=j*3,c=k*3;
    const x=p[a],z=p[a+2],y=p[a+1],bx=p[b],bz=p[b+2],cx=p[c],cz=p[c+2];
    const det=(bx-x)*(cz-z)-(cx-x)*(bz-z);
    if(!det)continue;
    low=Infinity; high=-Infinity;
    edge(a,b);edge(b,c);edge(c,a);
    probe((x+bx+cx)/3,(y+p[b+1]+p[c+1])/3,(z+bz+cz)/3);
    const x1=max(x,bx,cx),z1=max(z,bz,cz);
    for(let u=(floor(min(x,bx,cx)/cell)+1)*cell;u<x1;u+=cell)
      for(let v=(floor(min(z,bz,cz)/cell)+1)*cell;v<z1;v+=cell) {
        const s=((u-x)*(cz-z)-(v-z)*(cx-x))/det,t=((v-z)*(bx-x)-(u-x)*(bz-z))/det;
        if(s>0 && t>0 && s+t<1)probe(u,y*(1-s-t)+p[b+1]*s+p[c+1]*t,v);
      }
    stats.area+=abs(det)*.5;
    stats.triangles++;
    stats.min=min(stats.min,low);stats.max=max(stats.max,high);
    if(det>0)stats.inverted++;
    if(low<0) {
      stats.buried++;
      if(detail[i]>=10)stats.carriagewayBuried++;
    }
    if(done && (low<0 || det>0) && (!example || low<example.gap))
      example={tx,tz,gap:low,x:xMin,z:zMin,area:-det*.5,detail:detail[i]};
  }
}
function checkpoint() {
  if(out)fs.writeFileSync(out,JSON.stringify(report));
  console.log(report.scope,report.tiles,'tiles',report.after.triangles,'faces',
    report.before.buried,'to',report.after.buried,'buried',report.after.inverted,'inverted');
}
async function run(chunk,build) {
  if(!chunk || ++seen%stride)return;
  ({tx,tz}=chunk);example=null;
  await build(chunk);
  report.tiles++;
  if(example)report.issues.push(example);
  if(report.tiles%2000===0)checkpoint();
}
if(seoul) {
  const {roadWorker,manifest}=await import('./lib/seoul-road-worker.mjs');
  const {displayedGround}=await import('./lib/displayed-ground.mjs');
  visible=await displayedGround(manifest.terrain.tiles);
  const root=new URL('../public/',import.meta.url);
  globalThis.fetch=async url=>{
    const file=new URL(url,root);
    return file.protocol==='file:' && fs.existsSync(file) ?
      new Response(fs.readFileSync(file)) : new Response(null,{status:404});
  };
  const build=await roadWorker({observePavement:inspect});
  for(const cell of input?input.map(([tx,tz])=>manifest.chunks[tx+','+tz]):Object.values(manifest.chunks))
    await run(cell,async ch=>build(tx,tz,true,await hdChunk(ch)));
} else {
  const {workerFor}=await import('./lib/regional-worker.mjs');
  async function build(ch) {
    const worker=await workerFor(ch);
    worker.run(await hdChunk(ch),false,inspect);
  }
  if(input)for(const [x,z] of input)await run(await regionalChunk(x,z),build);
  else for await(const chunk of regionalChunks(...(part ? part.split('/').map(Number) : [])))await run(chunk,build);
}
checkpoint();
console.log(report.before,report.after,report.issues.slice(0,4));
if(!report.after.samples || report.after.buried || report.after.inverted)process.exitCode=1;
