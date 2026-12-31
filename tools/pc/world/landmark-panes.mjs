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

function layout(mat) {
  const day=mat.getBaseColorTexture(),night=mat.getEmissiveTexture();
  if (day?.getMimeType()!=='image/png' || night?.getMimeType()!=='image/png') return;
  const [width,height]=day.getSize(),[w,h]=night.getSize();
  if (height!==h || ![128,256,512].includes(height) || ![256,512].includes(width) ||
      ![128,256,512].includes(w)) return;
  const colour=read(day);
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
  const grid=layout(mat);
  if (!grid) return [];
  const {kind,width,height,pitch,stride,rows,good}=grid,civic=kind==='civic';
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
    const first=(l-(civic?.5:0))/stride,end=(r+(civic?.5:0))/stride;
    const floor=(lo-.5)/pitch,top=(hi+.5)/pitch;
    if (![first,end,floor,top].every(integer) || l<0 || r>width ||
        Math.round(floor)<0 || Math.round(top)>rows) continue;
    const left=Math.round(first),low=Math.round(floor);
    const bays=Math.round(end)-left,levels=Math.round(top)-low;
    if (bays<1 || levels<1 || (kind==='residential' && levels!==rows)) continue;
    if (civic && !Array.from({length:levels},(_,i)=>good.subarray((low+i)*64+left,
      (low+i)*64+left+bays)).every(row=>row.every(Boolean))) continue;
    const origin=point(a),up=point(b).sub(origin),across=point(d).sub(origin);
    if (up.y<levels*1.7 || up.y>levels*6 || Math.hypot(up.x,up.z)>.012 ||
        Math.abs(across.y)>.012 || across.length()<bays*.4 ||
        point(c).distanceTo(origin.clone().add(across).add(up))>.02) continue;
    const front=up.clone().cross(across).normalize();
    if (civic) front.negate();
    panels.push({grid,indices:[a,b,c,d],origin,across,up,front,bays,levels});
    j+=3;
  }
  return panels;
}
