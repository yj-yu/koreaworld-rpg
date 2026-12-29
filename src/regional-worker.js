import { regionPack } from './region-pack.js';
import { groundPixels } from './atlas-ground.js';

// The game stores 32x32 half-kilometre cells per regional pack.
// Draw in tile-local metres; only the flattened tile crosses to the UI.
const decoder = new TextDecoder();
async function read(url,stops) {
  // Some WebViews support OffscreenCanvas but lack AbortSignal.timeout.
  // Keep the deadline through body consumption, even after headers arrive.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(),15000);
  try {
    const response = await fetch(url,{signal:controller.signal});
    if (!response.ok) throw Error('Missing map layer');
    // Layer order determines the encoding, including versioned stop URLs.
    if (stops) return await response.json();
    const stream = response.body.pipeThrough(new DecompressionStream('deflate-raw'));
    return await new Response(stream).arrayBuffer();
  } finally {
    clearTimeout(timer);
  }
}
async function readLayer(url,index) {
  if(!url) return null;
  const data=await read(url,index===3);
  if(index===3) {
    if(!Array.isArray(data)) throw Error('Invalid stop layer');
    return data;
  }
  if(index===0) return groundPixels(new Uint8Array(data));
  return regionPack(data,index===1);
}
function drawPack(g,{dv,u8},buildings,labels) {
  const u = i => dv.getUint16(i,true), signed = i => dv.getInt16(i,true)*.1;
  // Rural cells often use only the lowest height band. Avoid allocating
  // native paths and issuing canvas calls for empty bands.
  const paths = [];
  const signCells=new Set();
  for (let slot=0;slot<1024;slot++) {
    let o = dv.getUint32(4+slot*4,true);
    if (o === dv.getUint32(8+slot*4,true)) continue;
    const x=(slot%32)*500, z=(slot>>5)*500;
    const count=u(o);
    o+=2;
    for (let j=0;j<count;j++) {
      if (!buildings) {
        const band=Math.min(4,u8[o]), n=u(o+4);
        const path=paths[band] ??= new Path2D();
        o+=6;
        for(let i=0;i<n;i++,o+=4) {
          const a=x+250+signed(o), b=z+250+signed(o+2);
          if (i) path.lineTo(a,b); else path.moveTo(a,b);
        }
        continue;
      }
      const n=u8[o]&15, h=u8[o+2], angle=u8[o+3]*Math.PI/256;
      const path=paths[h>=100?2:h>=32?1:0] ??= new Path2D();
      o+=4;
      if (n) {
        for(let i=0;i<n;i++,o+=4) {
          const a=x-250+u(o)/64, b=z-250+u(o+2)/64;
          if(i) path.lineTo(a,b); else path.moveTo(a,b);
        }
      } else {
        const a=x-250+u(o)/64, b=z-250+u(o+2)/64;
        const c=Math.cos(angle), s=Math.sin(angle), w=u8[o+4]/4, d=u8[o+5]/4;
        path.moveTo(a-c*w+s*d,b-s*w-c*d);
        path.lineTo(a+c*w+s*d,b+s*w-c*d);
        path.lineTo(a+c*w-s*d,b+s*w+c*d);
        path.lineTo(a-c*w-s*d,b-s*w+c*d);
        o+=6;
      }
      path.closePath();
    }
    if (buildings) {
      // Avoid a single giant path with hundreds of thousands of rings.
      for(let i=0;i<3;i++) {
        if (!paths[i]) continue;
        g.fillStyle=['#deddd9','#cacfd5','#b5c4d5'][i];
        g.fill(paths[i]);
        paths[i]=null;
      }
      const signs=u8[o++];
      for(let j=0;j<signs;j++) {
        const len=u8[o+5];
        const a=x-250+u(o)/64, b=z-250+u(o+2)/64;
        const id=Math.floor(a/350)*100+Math.floor(b/350);
        o+=6+len;
        // Once a 350 m label cell has a usable shop, skip the remaining
        // UTF-8 decodes in that cell (also across 500 m pack slots).
        if (signCells.has(id)) continue;
        const name=decoder.decode(u8.subarray(o-len,o));
        if (name.length>=3 && name.length<=12 && !/서울/.test(name)) {
          labels.push([name,'shop',a,b]);
          signCells.add(id);
        }
      }
    }
  }
  if (!buildings) {
    g.lineCap=g.lineJoin='round';
    for(let i=4;i>=0;i--) {
      if (!paths[i]) continue;
      const w=[44,32,23,16,10][i];
      g.strokeStyle=['#ce8733','#d5a041','#d3b270','#c4bcac','#d8d4cc'][i];
      g.lineWidth=w+9;
      g.stroke(paths[i]);
      g.strokeStyle=['#ffbc69','#ffe292','#fff2ba','#fffdf6','#fff'][i];
      g.lineWidth=w;
      g.stroke(paths[i]);
    }
  }
}
function stopLabels(key,stops,labels) {
  const [x,z]=key.split('_').map(Number);
  for(const row of stops || []) {
    if(!Array.isArray(row)) continue;
    const [a,b,,,name]=row;
    if(typeof name==='string' && name && name.length<=14 && Number.isFinite(a) && Number.isFinite(b))
      labels.push([name,'bus',a/10-x*16000,b/10-z*16000]);
  }
}
self.onmessage = async ({data:{key,urls,stopsOnly}}) => {
  try {
    if(stopsOnly) {
      const labels=[];
      stopLabels(key,await readLayer(urls[3],3),labels);
      self.postMessage({key,labels});
      return;
    }
    // Decode each layer inside its own promise so one short response cannot
    // erase roads or stops that succeeded. Allocate a raster only if needed.
    const results = await Promise.allSettled(urls.map(readLayer));
    const [land,buildings,roads,stops] = results.map(r=>r.value);
    const partial=results.some(r=>r.status==='rejected'), labels=[];
    if(!land && !buildings && !roads) {
      stopLabels(key,stops,labels);
      self.postMessage({key,labels,partial});
      return;
    }
    const canvas=new OffscreenCanvas(1600,1600), g=canvas.getContext('2d');
    if (land) {
      const mask=new OffscreenCanvas(400,400);
      mask.getContext('2d').putImageData(new ImageData(land,400,400),0,0);
      g.drawImage(mask,0,0,1600,1600);
    }
    g.scale(.1,.1);
    if (buildings) drawPack(g,buildings,true,labels);
    if (roads) drawPack(g,roads,false,labels);
    stopLabels(key,stops,labels);
    const image=canvas.transferToImageBitmap();
    self.postMessage({key,image,labels,partial},[image]);
  } catch {
    self.postMessage({key,partial:true,labels:[]});
  }
};
