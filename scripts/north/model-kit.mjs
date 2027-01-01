// Parametric facades. Coordinates in metres, +X east, +Y up, +Z south.
// All local vertices are baked before shipping. One position, colour and UV stream per site.
import { deflateRawSync } from 'node:zlib';
export const { sin, cos, PI, sqrt, hypot, min, max, abs, round } = Math;
export const DEG = PI/180, TAU = PI*2;
export const TEX = { paint: 0, glass: 1, office: 2, stone: 3, tile: 4, paving: 5, panel: 6, tower: 7,
  station: 8, clock: 9, flame: 10, ivy: 10, arch: 11, dorm: 12, screen: 13, ryomyong: 14, rim: 15, billboard: 16 };
export const pt = (x, y, z) => [x, y, z];
export const add = (p,q) => p.map((v,i) => v+q[i]);
export const diff = (p,q) => p.map((v,i) => v-q[i]);
export const scale = (a,k) => a.map(v => v*k);
export const mix = (a,b,t) => add(a,scale(diff(b,a),t));
const unit = a => scale(a,1/(hypot(...a) || 1));
const cross = ([x,y,z],[a,b,c]) => [y*c-z*b,z*a-x*c,x*b-y*a];
export const turn = (x,z,angle) => [x*cos(angle)-z*sin(angle),x*sin(angle)+z*cos(angle)];
export function tint(color, mult) {
  const c = n => max(0,min(255,round(((color>>n)&255)*mult)));
  return c(16)<<16 | c(8)<<8 | c(0);
}
const full = [[0,0],[1,0],[1,1],[0,1]];

export class Model {
  constructor(site, near) {
    this.site = site;
    this.near = near;
    this.angle = 0;
    this.org = [0,0];
    this.data = [];
    this.obstacles = [];
    this.treads = [];
  }
  frame(x,z,angle,fn) {
    const oa = this.angle, oo = this.org;
    this.org = add(oo,turn(x,z,oa));
    this.angle = oa+angle;
    fn();
    this.angle = oa;
    this.org = oo;
  }
  vertex(p, color, texture, uv) {
    const [x,z] = add(this.org, turn(p[0],p[2],this.angle));
    // The capital's lamps need only the last 32 rows of their cell. The
    // regional artwork in this same slot (ivy) still uses the whole square.
    const cell=texture===TEX.billboard ? TEX.flame : texture;
    const h=texture===TEX.flame && !this.site.city ? uv[1]*.108 : uv[1];
    const u = (cell%4 + .009 + .982*uv[0])/4;
    const v = 1 - (floor4(cell) + .009 + .982*(1-h))/4;
    this.data.push(x,p[1],z,color, u, v);
  }
  tri(a,b,c,color,texture=0,uv=full) {
    this.vertex(a,color,texture,uv[0]);
    this.vertex(b,color,texture,uv[1]);
    this.vertex(c,color,texture,uv[2]);
  }
  face(a,b,c,d,color,texture=0,uv=full) {
    this.tri(a,b,d,color,texture,[uv[0],uv[1],uv[3]]);
    this.tri(b,c,d,color,texture,[uv[1],uv[2],uv[3]]);
  }
  // UV patches contain exactly one repeat per requested bay and per floor.
  wall(a,b,d,c,color,texture=0,cols=1,rows=1,repeat=8) {
    if (!texture) return this.face(a,b,c,d,color);
    const n = max(1,round(cols)), m = max(1,round(rows));
    for (let i=0;i<n;i+=repeat) for (let j=0;j<m;j+=repeat) {
      const u=min(repeat,n-i), v=min(repeat,m-j);
      const p = (x,y) => mix(mix(a,b,x/n),mix(d,c,x/n),y/m);
      this.face(p(i,j),p(i+u,j),p(i+u,j+v),p(i,j+v),color,texture,
        [[0,0],[u/repeat,0],[u/repeat,v/repeat],[0,v/repeat]]);
    }
  }
  // All collision rings are in the same local frame as the rendered mesh.
  block(pts, top, low) {
    if (this.near) this.obstacles.push([top,low ?? null,...pts.flatMap(([x,z])=>add(this.org,turn(x,z,this.angle)).map(v=>round(v*100)/100))]);
  }
  rect(x,z,w,d,top,low) {
    this.block([[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]],top,low);
  }
  // Elevated floors over a passage are reached from a neighbouring landing.
  // Ground-level travellers must keep the lower walking surface.
  loft(x,z,w,d,top,low) {
    if(!(low<top && w>0 && d>0))throw Error('Invalid upper deck '+this.site.key);
    if(this.near)(this.lofts??=[]).push(this.obstacles.length);
    this.rect(x,z,w,d,top,low);
  }
  // A ramp uses the same diagonal as face(). The first edge is level,
  // as is the opposite edge. Short rises keep the solid edge below the
  // walking collision sample on the uphill approach.
  incline(pts,start,end) {
    if(!this.near)return;
    if(pts.length!==4 || !Number.isFinite(start+end) || abs(end-start)>.2)
      throw Error('Invalid ramp '+this.site.key);
    (this.inclines??=[]).push([this.obstacles.length,end-start]);
    this.block(pts,max(start,end));
  }
  tread(x,z,w,d,top) {
    if(this.near)this.treads.push(this.obstacles.length);
    this.rect(x,z,w,d,top);
  }
  box(x,z,w,d,y,t,color,texture=0,bay=3.5,floor=3.4,top=color) {
    const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
    const p=[[a,y,e],[b,y,e],[b,y,c],[a,y,c]], q=p.map(([u,_,v])=>[u,t,v]);
    for (let i=0;i<4;i++) {
      const j=(i+1)%4;
      this.wall(p[i],p[j],q[i],q[j],color,texture,(i%2?d:w)/bay,(t-y)/floor);
    }
    this.face(...q,top);
    if (y>0) this.face(...p.reverse(),tint(color,.68));
  }
  ring(x,z,rx,rz,y,r2,d2,t,color,n=24,roof=color,angle=0,texture=0,rows=1) {
    const v=(k,rx,rz,h)=>[x+rx*cos(angle+k*TAU/n),h,z+rz*sin(angle+k*TAU/n)];
    for(let i=0;i<n;i++){
      const a=v(i,rx,rz,y), b=v(i+1,rx,rz,y), c=v(i+1,r2,d2,t), d=v(i,r2,d2,t);
      this.wall(b,a,c,d,color,texture,1,rows);
      if (roof!=null && r2 && d2) this.tri([x,t,z],c,d,roof);
      if (roof!=null && y>0) this.tri([x,y,z],a,b,tint(color,.71));
    }
  }
  disc(x,z,r,y,t,color,n=20) { this.ring(x,z,r,r,y,r,r,t,color,n); }
  beam(a,b,width,color,sides=4) {
    const axis=unit(diff(b,a)), r=unit(cross(axis,abs(axis[1])>.96?[1,0,0]:[0,1,0])), s=cross(axis,r);
    const off=i=>scale(add(scale(r,cos((i+.5)*TAU/sides)),scale(s,sin((i+.5)*TAU/sides))),width*.5/cos(PI/sides));
    for(let i=0;i<sides;i++){
      const u=off(i),v=off(i+1);
      this.face(add(a,u),add(a,v),add(b,v),add(b,u),color);
    }
  }
  // Exposed turf is contiguous, between permanent masonry and seasonal
  // leaves. It follows the local snow line without a second surface.
  turf(draw) {
    const solid=this.data;
    this.data=this.grass??=[];
    try {draw();} finally {this.data=solid;}
  }
  // Append deciduous crowns to the same vertex stream as the wood. One
  // draw range can then omit every leaf without a separate winter asset.
  foliage(draw) {
    const solid=this.data;
    this.data=this.leaves??=[];
    try {draw();} finally {this.data=solid;}
  }
  // Only near rigs split into moving pieces. Local pivots follow nested
  // model frames exactly, including tilted axles on sloping ground.
  moving([x,y,z],[u,v,w],period,draw) {
    if(!this.near)return draw();
    const [px,pz]=add(this.org,turn(x,z,this.angle)),[ax,az]=turn(u,w,this.angle);
    const parts=this.parts??=[],solid=this.data;
    const vertices=this.data=[];
    try{draw();}finally{this.data=solid;}
    if(!vertices.length)throw Error('Empty moving part '+this.site.key);
    const clean=x=>round(x*1e5)/1e5;
    parts.push({vertices,pivot:[px,y,pz].map(clean),axis:[ax,v,az].map(clean),period});
  }
  finish() {
    if(this.parts) {
      if(this.leaves || this.shine!=null)throw Error('Overlapping animated ranges '+this.site.key);
      let start=this.data.length/6;
      this.motion=this.parts.map(({vertices,...part})=>{
        const entry={start,...part};
        start+=vertices.length/6;
        return entry;
      });
      this.data=this.data.concat(...this.parts.map(p=>p.vertices));
    }
    const start=this.grass?.length?this.data.length/6:-1;
    if(start>=0) {
      if(this.motion||this.shine!=null)throw Error('Overlapping turf '+this.site.key);
      this.data=this.data.concat(this.grass);
      this.turfStart=start;
    }
    const leaf=this.leaves?.length?this.data.length/6:-1;
    if(leaf>=0) {
      if(this.shine!=null)throw Error('Overlapping finish ranges '+this.site.key);
      this.data=this.data.concat(this.leaves);
      this.leaf=leaf;
    }
    const b=Buffer.alloc(this.data.length/6*13);
    for(let i=0,k=0;i<this.data.length;i+=6,k+=13){
      const [x,y,z,color,u,v]=this.data.slice(i,i+6);
      if (![x,y,z,color,u,v].every(Number.isFinite)) throw Error('Non-finite coordinate '+this.site.key);
      b.writeInt16LE(round(x*50),k); b.writeInt16LE(round(y*50),k+2); b.writeInt16LE(round(z*50),k+4);
      b[k+6]=color>>16; b[k+7]=color>>8; b[k+8]=color;
      b.writeUInt16LE(round(u*65535),k+9); b.writeUInt16LE(round(v*65535),k+11);
    }
    if(!this.site.pack)return b;
    // Hair, fingers, chains and overlapping stonework can collapse onto
    // the same points at 2 cm precision. Keep the first opaque face only.
    // Vertex offsets for the separately shaded bronze use this same stream.
    const seen=new Set(), shine=this.shine;
    let end=0,part=0;
    for(let i=0;i<b.length;i+=39) {
      if(this.motion && i===this.motion[part]?.start*13)this.motion[part++].start=end/13;
      if(i===shine*13)this.shine=end/13;
      if(i===start*13)this.turfStart=end/13;
      if(i===leaf*13)this.leaf=end/13;
      const a=b.readUIntLE(i,6), c=b.readUIntLE(i+13,6), d=b.readUIntLE(i+26,6);
      if(a===c || c===d || d===a)continue;
      const delta=k=>b.readInt16LE(i+k+13)-b.readInt16LE(i+k);
      const side=k=>b.readInt16LE(i+k+26)-b.readInt16LE(i+k);
      const u=delta(0),v=delta(2),w=delta(4),x=side(0),y=side(2),z=side(4);
      if(u*y===v*x && w*x===u*z && v*z===w*y)continue;
      const key=[a,c,d].sort((a,b)=>a-b).join('/');
      if(seen.has(key))continue;
      seen.add(key);
      if(end!==i)b.copyWithin(end,i,i+39);
      end+=39;
    }
    return b.subarray(0,end);
  }
}
function floor4(i) { return i>>2; }

// Water artwork shares the stone atlas. Check that only whole triangles use
// the reserved rectangle before marking the near material for animation.
function flowPatch([cell,x,y,w,h],bytes) {
  const left=cell%4*256+x,bottom=1024-floor4(cell)*256-y-h;
  let crest=-Infinity;
  for(let i=0;i<bytes.length;i+=39) {
    let hits=0;
    for(let k=i;k<i+39;k+=13) {
      const u=bytes.readUInt16LE(k+9)*1024/65535-left;
      const v=bytes.readUInt16LE(k+11)*1024/65535-bottom;
      if(u<-.021||u>w+.021||v<-.021||v>h+.021)continue;
      crest=max(crest,bytes.readInt16LE(k+2)/50);
      hits++;
    }
    if(hits && hits!==3)throw Error('Partial water triangle in cell '+cell);
  }
  if(!Number.isFinite(crest))throw Error('Empty cascade in cell '+cell);
  return [left/1024,bottom/1024,w/1024,h/1024,crest];
}

// Group matching bytes before deflate. A repeated height, colour or UV
// now costs a zero and no extra quantisation or vertex reordering is needed.
export function detailPlanes(vertices) {
  if (!vertices.length || vertices.length % 39) throw Error('Incomplete KP triangle');
  const out=Buffer.allocUnsafe(vertices.length);
  for (let byte=0, i=0;byte<13;byte++) {
    let prev=0;
    for (let j=byte;j<vertices.length;j+=13) {
      const next=vertices[j];
      out[i++]=next-prev;
      prev=next;
    }
  }
  return out;
}

export function packModels(sites, recipes, writeDetail) {
  const blocks=[], directory=[];
  let offset=0;
  for(const site of sites){
    const entry={ key:site.key };
    for(const near of [false,true]){
      const m=new Model(site,near);
      recipes[site.key](m);
      const bytes=m.finish();
      entry[near?'near':'far']=[offset,bytes.length/13];
      if(m.turfStart!=null)(entry.turf??=[])[near?1:0]=m.turfStart;
      if(m.leaf!=null)(entry.leaves??=[])[near?1:0]=m.leaf;
      if(m.shine!=null)entry[near?'nearShine':'farShine']=m.shine;
      if(near)entry.colliders=m.obstacles;
      if(near && m.treads.length)entry.treads=m.treads;
      if(near && m.lofts)entry.lofts=m.lofts;
      if(near && m.inclines)entry.inclines=m.inclines;
      if(near && m.motion)entry.motion=m.motion;
      if(near && m.jet)entry.flow=flowPatch(m.jet,bytes);
      // Tiny houses and towers stay inline. Keep collision and both sets
      // of counts in the district even when near vertices load separately.
      if(near && writeDetail && bytes.length>=100000) {
        // Older pages may still have the previous decoder in memory.
        // Their inline near range must be a complete, valid mesh too.
        entry.detail={hash:writeDetail(bytes),count:entry.near[1],shine:entry.nearShine};
        entry.near=entry.far;
        entry.nearShine=entry.farShine;
      } else {
        offset+=bytes.length;
        blocks.push(bytes);
      }
    }
    directory.push(entry);
  }
  const header=Buffer.from(JSON.stringify(directory)), size=Buffer.alloc(4);
  size.writeUInt32LE(header.length);
  console.log(directory.map(r=>r.key+' '+r.near[1]/3+'/'+r.far[1]/3).join(', '));
  return deflateRawSync(Buffer.concat([size,header,...blocks]),{level:9});
}
