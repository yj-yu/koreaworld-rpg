// Identify window rectangles in the game's own day and night maps. These
// materials also paint signs, lights, machinery, doors and even solid walls.
// Neither the material name nor a rectangular UV island is sufficient.
import { Matrix4,Vector3 } from 'three';
import { PNG } from 'pngjs';

const near=(x,y)=>Math.abs(x-y)<.01; // less than one hundredth of a texel, including UNORM16
const integer=x=>near(x,Math.round(x));
const read=texture=>{
  const {data,width}=PNG.sync.read(Buffer.from(texture.getImage()));
  return (x,y)=>data.readUIntBE(4*(y*width+x),3);
};

// civic-detail.mjs paints eight 12 m strips with six office bays each.
// The daylight and illuminated pictures share one 1024 sheet. Recover
// the actual roller stops and ceiling lamps, including closed offices.
export function officeBands(id,node,prim,coords) {
  if (!id.startsWith('models/heroes/') || node.getName()!==id.slice(id.lastIndexOf('/')+1)+'-windows' ||
      !Number.isSafeInteger(node.getExtras().standardCount) || prim.getMode()!==4 ||
      coords?.bindings.albedo!==0 || coords.bindings.glow!==1 || Object.keys(coords.bindings).length!==2) return;
  const mat=prim.getMaterial(),sheet=mat?.getBaseColorTexture();
  if (mat?.getName()!=='windows' || mat.getAlphaMode()!=='OPAQUE' || sheet?.getMimeType()!=='image/png' ||
      sheet!==mat.getEmissiveTexture() || sheet.getSize().join('/')!=='1024/1024') return;
  const pixel=read(sheet),bands=[];
  for (const y of [2,90,830,918]) for (const x of [2,254]) for (let k=0;k<6;k++) {
    const sample=j=>pixel(x+41*k+22,y+j);
    if (sample(2)!==0x869690 || sample(8)!==0x869690) return;
    const bulb=sample(6);
    const lamp=(bulb>>16)>217 && ((bulb>>8)&255)>218 && (bulb&255)>207;
    if (!lamp && bulb!==0x869690) return;
    let end=9;
    for (;end<52;end++) {
      const colour=sample(end);
      if ((colour>>16)<132 || ((colour>>8)&255)<147 || (colour&255)<144) break;
    }
    if (end===52 || (end>9 && end<20)) return;
    bands.push(end+(lamp?64:0));
  }
  // Some parts also contain faces with the atlas halves swapped.
  // The shader checks both offsets. Require a real paired opening here.
  const [day,night]=coords.channels,ix=prim.getIndices();
  if (!ix || ix.getCount()%3) return;
  const points=new Array(prim.getAttribute('POSITION').getCount());
  const tops=[2,90,830,918];
  for (let i=0;i<points.length;i++) {
    const [u,v]=day.getElement(i,[]),[s,t]=night.getElement(i,[]);
    if (Math.abs(s-u-.5)>.00002 || Math.abs(t-v)>.00002) continue;
    const px=u*1024,py=v*1024;
    const col=px<250?0:1,row=py<86?0:py<500?1:py<914?2:3;
    const x=px-2-col*252,y=py-tops[row];
    if (x>=-.02 && x<=244.02 && y>=-.02 && y<=80.02) points[i]={x,y,tile:col+2*row};
  }
  for (let j=0;j<ix.getCount();j+=3) {
    const a=points[ix.getScalar(j)],b=points[ix.getScalar(j+1)],c=points[ix.getScalar(j+2)];
    if (a && a.tile===b?.tile && a.tile===c?.tile &&
        Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))>128) return bands;
  }
}

function layout(mat,leveled) {
  const day=mat.getBaseColorTexture(),night=mat.getEmissiveTexture();
  if (day?.getMimeType()!=='image/png' || night?.getMimeType()!=='image/png') return;
  const [width,height]=day.getSize(),[w,h]=night.getSize();
  if (height!==h || ![128,256,512].includes(height) || ![256,512].includes(width) ||
      ![128,256,512].includes(w)) return;
  const colour=read(day);
  // scripts/lib/leveled-glass.mjs keeps a lamp palette and foyer in
  // the top 24 rows. Recover the sill pitch from the painted floors.
  // A mechanical screen starts one texel off this grid.
  if (leveled && width===256 && colour(0,0)===0xffffff) {
    const emission=read(night);
    if (emission(0,0)!==0xffbc6c || emission(w*3/8,0)!==0xfc2d13 ||
        emission(w*7/8,0)!==0x74dbb5) return;
    const samples=[1,17,29,53,77,97];
    const repeated=y=>samples.every(x=>colour(x,height-1)===colour(x,height-1-y));
    for (let pitch=4;pitch<=9;pitch++) {
      if (repeated(pitch) && repeated(2*pitch) && repeated(3*pitch) && !repeated(Math.floor(pitch/2)))
        return {kind:'leveled',width,height,pitch,stride:4,band:repeated(1)?2:1,rows:Math.floor((height-24)/pitch)};
    }
    // The coastal kit paints a second, narrower rail above the sill.
    // Read the last real floor, excluding the bronze roof wash above it.
    if (w===128 && height===256 && repeated(10) && repeated(20) && !repeated(5)) {
      const pitch=10,rail=3;
      const marked=y=>samples.every(x=>colour(x,y)===colour(0,height-1) &&
        colour(x,y-rail)===colour(0,height-1-rail) &&
        emission(x,y)===emission(0,height-1) && emission(x,y-rail)===emission(0,height-1));
      let rows=0;
      while ((rows+1)*pitch<=height-24 && marked(height-1-rows*pitch)) rows++;
      if (rows>=4 && colour(0,height-1)!==colour(0,height-1-rail))
        return {kind:'leveled',width,height,pitch,stride:4,band:1,rail,rows};
    }
    return;
  }
  // scripts/lib/civic-glass.mjs also permits custom panels anywhere under
  // the lamp strip. Check each occupied cell again when reading the quad.
  if (width===512 && w===width && height===512 && colour(0,0)===0xd4e4ec &&
      colour(128,0)===0xd73a2f && read(night)(0,0)===0xcce8fd) {
    const good=new Uint8Array(64*40);
    for (let j=0;j<40;j++) for (let i=0;i<64;i++) {
      const x=i*8,y=height-12*(j+1);
      let valid=true;
      for (let u=0;u<8;u++) if (colour(x+u,y)!==0x1e3441 || (u && colour(x+u,y+11)!==0x2d475a)) valid=false;
      for (let v=1;v<12;v++) if (colour(x,y+v)!==0x1e3441) valid=false;
      if (valid) good[j*64+i]=1;
    }
    return {kind:'civic',width,height,pitch:12,stride:8,rows:40,good};
  }
  // scripts/lib/highrise-atlas.mjs. Reject the custom cladding variant.
  if (width===256 && w===width && height===512 && colour(0,511)===0x3a5169) {
    for (let y=128;y<height;y++) {
      const frame=(height-1-y)%6===0;
      for (let x=0;x<width;x++)
        if ((frame || x%8===0)!==(colour(x,y)===0x3a5169)) return;
    }
    return {kind:'tower',width,height,pitch:6,stride:8,rows:64};
  }
  // scripts/lib/residential-shell.mjs and gen-yongho-w.mjs
  if (width!==w || width!==height) return;
  const band=width===512?2:1,ink=band===2?0xcfd1cf:0x3c5874;
  const frame=(x,y)=>colour(x,y)===ink;
  let pitch=band;
  if (!frame(0,height-1) || frame(1,height-1-band)) return;
  while (pitch<height && !frame(1,height-1-pitch)) pitch++;
  if (pitch<3 || pitch>16) return;
  let rows=0;
  for (let bottom=height;bottom>=pitch;bottom-=pitch) {
    if (!frame(1,bottom-1) || !frame(1,bottom-band) || frame(1,bottom-1-band)) break;
    for (let x=0;x<width;x++) if (frame(x,bottom-1-band)!==(x%4===0)) return;
    rows++;
  }
  if (rows>=4) return {kind:'residential',width,height,pitch,stride:4,band,rows};
}

// Preserve the index winding. The civic kit draws across first, the other
// builders draw upwards first. Welded vertices and centimetre nodes occur in
// newer GLBs, so use the actual four indices and the full world transform.
export function windowPanels(node,prim) {
  const uv=prim.getAttribute('TEXCOORD_0'),pos=prim.getAttribute('POSITION'),idx=prim.getIndices();
  const mat=prim.getMaterial();
  if (!uv || !idx || !mat || prim.getMode()!==4 || prim.getAttribute('TEXCOORD_1') ||
      mat.getAlphaMode()!=='OPAQUE' || mat.getNormalTexture() || mat.getMetallicRoughnessTexture() ||
      mat.getOcclusionTexture() || [mat.getBaseColorTextureInfo(),mat.getEmissiveTextureInfo()]
        .some(t=>!t || t.getTexCoord()!==0 || t.listExtensions().length)) return [];
  const grid=layout(mat,node.getExtras().standardCount!==undefined);
  if (!grid) return [];
  const {kind,width,height,pitch,stride,rows,good}=grid;
  const civic=kind==='civic',leveled=kind==='leveled';
  const transform=new Matrix4().fromArray(node.getWorldMatrix());
  const point=i=>new Vector3().fromArray(pos.getElement(i,[])).applyMatrix4(transform);
  const pixel=i=>{
    const [u,v]=uv.getElement(i,[]);
    return [u*width,(1-v)*height];
  };
  const panels=[];
  for (let j=0;j+5<idx.getCount();j+=3) {
    const a=idx.getScalar(j),c=idx.getScalar(j+2);
    if (idx.getScalar(j+3)!==a || idx.getScalar(j+4)!==c) continue;
    const b=idx.getScalar(j+(civic?5:1)),d=idx.getScalar(j+(civic?1:5));
    const [l,lo]=pixel(a),[r,hi]=pixel(c);
    if (hi<=lo || r<=l) continue;
    const [u,v]=pixel(b),[x,y]=pixel(d);
    if (!near(l,u) || !near(hi,v) || !near(r,x) || !near(lo,y)) continue;
    const first=(l-(civic ? .5 : 0))/stride,end=(r+(civic ? .5 : 0))/stride;
    const floor=(lo-(leveled && lo>1 ? 0 : .5))/pitch,top=(hi+(leveled ? 0 : .5))/pitch;
    if (!integer(floor) || !integer(top) || (!leveled && (!integer(first) || !integer(end))) ||
        l<0 || r>width || Math.round(floor)<0 || Math.round(top)>rows) continue;
    const left=Math.round(first),low=Math.round(floor);
    const bays=leveled ? end-first : Math.round(end)-left,levels=Math.round(top)-low;
    if (bays<(leveled ? .2 : 1) || levels<1 || (kind==='residential' && levels!==rows)) continue;
    if (civic && !Array.from({length:levels},(_,i)=>good.subarray((low+i)*64+left,
      (low+i)*64+left+bays)).every(row=>row.every(Boolean))) continue;
    const origin=point(a),up=point(b).sub(origin),across=point(d).sub(origin);
    if (up.y<levels*1.7 || up.y>levels*6 || Math.hypot(up.x,up.z)>.012 ||
        Math.abs(across.y)>.012 || across.length()<bays*.4 ||
        point(c).distanceTo(origin.clone().add(across).add(up))>.02) continue;
    const front=up.clone().cross(across).normalize();
    if (civic) front.negate();
    panels.push({grid,start:j,indices:[a,b,c,d],origin,across,up,front,bays,levels});
    j+=3;
  }
  return panels;
}

// Mark only complete, isolated window surfaces. Reject connected islands
// touching a non-window triangle. Interpolating an active tag towards zero
// would put a moving stripe through a shared lobby or mechanical screen.
export function paneCoordinates(id,node,prim,coords) {
  const mat=prim.getMaterial();
  if (coords?.channels.length!==1 || !id.startsWith('models/heroes/') ||
      mat?.getName()!==id.slice(id.lastIndexOf('/')+1)+'_water') return;
  const panels=windowPanels(node,prim);
  if (!panels.length) return;
  const {grid}=panels[0],{width,height,pitch,stride,kind}=grid;
  const ix=prim.getIndices(),uv=prim.getAttribute('TEXCOORD_0');
  const parent=Int32Array.from({length:uv.getCount()},(_,i)=>i);
  const active=new Uint8Array(ix.getCount()/3);
  const root=i=>{
    while (i!==parent[i]) {
      parent[i]=parent[parent[i]];
      i=parent[i];
    }
    return i;
  };
  for (const {start,indices} of panels) {
    active[start/3]=active[start/3+1]=1;
    const first=root(indices[0]);
    for (const i of indices) parent[root(i)]=first;
  }
  const blocked=new Uint8Array(parent.length);
  for (let j=0;j<ix.getCount();j++) if (!active[Math.floor(j/3)]) blocked[root(ix.getScalar(j))]=1;
  const mask=new Uint8Array(parent.length);
  for (const {indices} of panels) if (!blocked[root(indices[0])]) for (const i of indices) mask[i]=1;
  if (!mask.includes(1)) return;
  // Keep UV0 intact. UV1 measures bays and storeys from the centre of
  // the painted separators. Bias by two so that (0,0) is always unmarked.
  const band=grid.band??1;
  const offset=kind==='civic' ? .5 : -band*.5;
  const tag={getElement(i,out) {
    if (mask[i]) {
      uv.getElement(i,out);
      out[0]=2+(out[0]*width-.5)/stride;
      out[1]=2+((1-out[1])*height+offset)/pitch;
    } else out[0]=out[1]=0;
    return out;
  }};
  const result={channels:[coords.channels[0],tag],paneGrid:[stride/width,pitch/height,.5/stride,band*.5/pitch]};
  if (grid.rail) result.paneRail=grid.rail/pitch;
  return result;
}
