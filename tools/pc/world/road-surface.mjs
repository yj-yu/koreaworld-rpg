import {kerbOf,withKerb} from '../../../public/traffic-ext/road-marks/kerb-code.js';
import {wordShapes} from '../../../public/structs/bus-words.js';
import {CODE as trackStart} from '../../../public/structs/footways/worker.js';

// The web renderer's road colours also carry style, alignment and lane
// suppression flags. Decode these before making ordinary vertex colours.
// Opaque regional roads have two spare scalar slots in KWM1. Store both
// bit fields there exactly, with no new file or vertex stride. Older
// readers see a dark neutral green and ignore alpha on opaque asphalt.
const codeScale=2**22, dashScale=2**24;
const unit=x=>Math.max(0,Math.min(1,x));

export function streetChannels(part,regional=true,local) {
  const {detail,col}=part,n=detail.length;
  if (col.length!==3*n || part.uv.length!==2*n) throw Error('Invalid road channels');
  if (local && (local.length!==3*n || local===part.pos)) throw Error('Expected a local road copy');
  const color=new Float32Array(n*(regional?4:3)),tags=new Float32Array(2*n);
  const uv=part.uv.slice();
  for (let i=0;i<n;i++) {
    const r=col[3*i],g=col[3*i+1],b=col[3*i+2],d=detail[i];
    const k=(regional?4:3)*i;
    let red=r,green=g,blue=b,alpha=1,tag=d,aux=g;
    if (d>=10) {
      const code=Math.floor(Math.max(0,-4*r));
      // kerb-code.js uses the sign for dashed and double yellow lines.
      // Below bit 23 a quarter keeps a dashed zero distinct from +0. At
      // large magnitudes Float32 has already rounded that quarter away.
      const bits=Math.floor(Math.abs(b)+.5);
      if (!(code<2**18 && bits>=0 && bits<dashScale) ||
          (b<0 && Math.fround(withKerb(b,kerbOf(b)))!==b)) throw Error('Unexpected web lane flags');
      // streamer-shaders.json moves projected vertices when vRdLine.w
      // exceeds .5. Bit 8 only does this on a road with no bus or median.
      // Move the display copy. Collision, the DEM and the route stay put.
      if (local && code>=256 && code<512) local[3*i+1]-=.025;
      red=r<0?-r-code*.25:r;
      blue=red+.012;
      green=red+.006;
      if (regional) {
        // All 24 alpha bits are in use. The style channel has four
        // spare low bits. A quarter is exact and rounds to the old code.
        green=.125+(code+(b<0 ? .25 : 0))/codeScale;
        alpha=bits/dashScale;
      }
    } else if (d===1 && g>4 && uv[2*i]>=-8) {
      // The green channel is a kerb offset, blue is a width in metres.
      // Keep both, even when a taper reaches zero. Interpolate the width
      // linearly in full-precision UV1.x inside the existing walk band.
      // Ordinary colour channels must never receive these survey values.
      tag=1+Math.min(31.99,Math.max(0,b))/64;
      aux=8+(g-trackStart);
      red=.4009; green=.3619; blue=.325;
    } else if ((d===2 || d===3) && b<-.39) {
      // Raised crossing. Keep length and the longitudinal clipping plane
      // separate from ordinary stop bars and diagonal crossing stripes.
      tag=d+4;
      aux=-b;
      if (d===2) uv[2*i+1]=g;
      red=.255;green=.068;blue=.044;
    } else if (d===6 || d===7) {
      // The original 6/7 mean a yellow keep-clear edge and a nested
      // island. Native 6/7 already identify two types of raised pad.
      // The quarter tags are exactly representable in half UVs.
      tag=d+.25;
      if (d===7) aux=r; // Third edge distance before colour clamping.
    } else if (d===2) {
      aux=r*30+(g>=.5?32:0)+(b>=.5?64:0);
      red=.17;green=.175;blue=.18;
      // Surveyed diagonal stripes have a local phase independent of the
      // kerb. Its sign and slope must survive interpolation across the pad.
      if (g<-.5) {
        tag=2.25;
        if (regional) alpha=.5+(g+4)/128;
      }
    }
    tags[2*i]=tag;
    tags[2*i+1]=aux;
    color[k]=unit(red);
    color[k+1]=unit(green);
    color[k+2]=unit(blue);
    if (regional) color[k+3]=unit(alpha);
  }
  return {color,tags,uv};
}

// WebGL clips projected paint in the fragment shader. The native road is
// opaque, including its depth pass and shadows. Cut the same intervals
// into actual triangles so the gaps do not become a continuous stripe.
export function cutPaint(part) {
  const {pos,norm,uv,col,detail,idx}=part;
  // Unseen collision faces of the footbridges (public/structs/footbridge-detail.js shells)
  const unseen=i=>uv[2*i]>99 && detail[i]<.5;
  if (!detail.some((_,i)=>unseen(i)) && !detail.includes(4) && !detail.includes(6) && !detail.includes(7) && !detail.includes(9) &&
      !col.some((v,i)=>i%3===2 && v<-.39)) return part;
  const extra=[],indices=[];
  const vertex=i=>({i,x:uv[2*i],y:uv[2*i+1],r:col[3*i],g:col[3*i+1],b:col[3*i+2],
    p:pos.subarray(3*i,3*i+3),n:norm.subarray(3*i,3*i+3),d:detail[i]});
  function clip(poly,dist) {
    if (!poly.length) return poly;
    const out=[];
    let a=poly.at(-1),da=dist(a);
    for (const b of poly) {
      const db=dist(b);
      if ((da<0 && db>0)||(da>0 && db<0)) {
        const t=da/(da-db);
        const mix=(x,y)=>x+(y-x)*t;
        out.push({x:mix(a.x,b.x),y:mix(a.y,b.y),r:mix(a.r,b.r),g:mix(a.g,b.g),b:mix(a.b,b.b),
          p:a.p.map((v,i)=>mix(v,b.p[i])),n:a.n.map((v,i)=>mix(v,b.n[i])),d:a.d});
      }
      if (db>=0) out.push(b);
      a=b;da=db;
    }
    return out;
  }
  function emit(poly) {
    if (poly.length<3) return;
    for (const v of poly) if (v.i===undefined) { v.i=detail.length+extra.length;extra.push(v); }
    for (let k=2;k<poly.length;k++) indices.push(poly[0].i,poly[k-1].i,poly[k].i);
  }
  function dashed(poly,width) {
    if (poly.length<3) return;
    const y=poly.map(p=>p.y);
    const start=Math.floor(Math.min(...y)/8),end=Math.floor(Math.max(...y)/8);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || end-start>1024)
      throw Error('Unexpected stripe interval');
    for (let i=start;i<=end;i++)
      emit(clip(clip(poly,p=>p.y-8*i),p=>8*i+width-p.y));
  }
  function outline(poly) {
    // The 16 cm continuous edge and the slashes just touch. Disjoint
    // triangles avoid overdraw, including on the diagonal of a quad.
    emit(clip(poly,p=>.16-p.x));
    const strip=clip(poly,p=>p.x-.16);
    if (strip.length<3) return;
    const along=strip.map(p=>p.y-p.x);
    const start=Math.ceil(Math.min(...along)-.105),end=Math.floor(Math.max(...along)+.105);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || end-start>1024)
      throw Error('Unexpected keep-clear interval');
    for (let k=start;k<=end;k++)
      emit(clip(clip(strip,p=>p.y-p.x-k+.105),p=>k+.105-p.y+p.x));
  }
  const letters=detail.includes(9) && wordShapes();
  function words(face) {
    // The web discards everything between the letters. Give the cut paint new vertices, as ordinary white paint.
    const f=face.map(v=>({...v,i:undefined,d:3}));
    for (const shape of letters) {
      const turn=Math.sign(shape.reduce((s,[x,y],i)=>{
        const [X,Y]=shape[(i+1)%shape.length];
        return s+x*Y-X*y;
      },0));
      emit(shape.reduce((poly,[x,y],i)=>{
        const [X,Y]=shape[(i+1)%shape.length];
        return clip(poly,p=>turn*((X-x)*(p.y-y)-(Y-y)*(p.x-x)));
      },f.map(v=>({...v}))));
    }
  }
  for (let i=0;i<idx.length;i+=3) {
    const a=idx[i],b=idx[i+1],c=idx[i+2],d=detail[a];
    if (unseen(a)) continue;
    if (d===4) {
      const f=[vertex(a),vertex(b),vertex(c)];
      if (f.every(v=>v.x<=1)) dashed(f,3);
      else if (f.every(v=>v.x>=1)) dashed(f,4);
      else {
        dashed(clip(f,v=>1-v.x),3);
        dashed(clip(f,v=>v.x-1),4);
      }
    } else if (d===9) {
      words([vertex(a),vertex(b),vertex(c)]);
    } else if (d===6) {
      outline([vertex(a),vertex(b),vertex(c)]);
    } else if (d===7) {
      // Mirror the signed edge distances in the web fragment shader.
      const f=[vertex(a),vertex(b),vertex(c)];
      emit(clip(clip(clip(f,p=>p.x+.001),p=>p.y+.001),p=>(p.r-p.x-p.y)*.707107+.001));
    } else if ((d===2 || d===3) && col[3*a+2]<-.39) {
      const f=[vertex(a),vertex(b),vertex(c)];
      emit(d===2?clip(clip(f,p=>p.g),p=>-2*p.b-p.g):clip(clip(f,p=>p.y),p=>3.6-p.y));
    } else indices.push(a,b,c);
  }
  const extend=(arr,size)=>{const v=new Float32Array(arr.length+extra.length*size);v.set(arr);return v;};
  const result={pos:extend(pos,3),col:extend(col,3),norm:extend(norm,3),uv:extend(uv,2),
    detail:extend(detail,1),idx:Uint32Array.from(indices)};
  for (const {i,p,n,x,y,r,g,b,d} of extra) {
    result.pos.set(p,3*i);result.norm.set(n,3*i);result.uv.set([x,y],2*i);
    result.col.set([r,g,b],3*i);result.detail[i]=d;
  }
  return result;
}
