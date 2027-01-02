// The regional builders already model the exact glass panes and openings.
// Only decorate recognised quads on that source, preserving the original
// placement, tint, roughness strip, night mask and sign triangles.
import {createHash} from 'node:crypto';

// modern-kit.mjs uses the heritage three-bucket strip. On other monuments
// the very same "water" bucket can mean a pool, porcelain or polished metal.
// Limit the layer to the actual civic / transport building generators.
const prefix='models/heroes/';
const civic=new Set([
  'sejong-presidential-archives','cheongju-national-museum','cheongju-airport-terminal',
  'buyeo-national-museum','gongju-national-museum','daejeon-national-science-museum',
  'daejeon-leeungno-museum','daejeon-museum-of-art','daejeon-convention-center-2',
  'daejeon-korail-towers','daejeon-expo-tower','daejeon-station-ktx',
  'civic-daejeon-city-hall','civic-sejong-city-hall','civic-chungbuk-office',
  'civic-chungnam-office','civic-cheonan-city-hall','civic-daejeon-convention',
  'civic-daejeon-central-post','civic-cheongju-central-post','arts-daejeon-center',
  'arts-sejong-center','station-ktx-cheonan-asan','station-ktx-osong','station-city-jecheon',
  'terminal-daejeon','terminal-cheongju','terminal-cheonan','county-buyeo-hall','county-taean-hall'
]);
const market='gwangju-yangdong-market';
const byte=x=>Math.round(255*(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055));
function match(rgb,palette) {
  return palette.some(hex=>rgb.every((x,k)=>Math.abs(x-(hex>>(16-8*k)&255))<=2));
}
// The two newer exporters use different UV0 atlases. A texel alone
// cannot identify glass. Use only their single-colour vertical rectangles.
const archives='sejong-presidential-archives',terminal='terminal-cheongju';
function atlasFace(site,rgb,u,v,up,width,height) {
  if(up>.018) return;
  const colour=rgb[0]*65536+rgb[1]*256+rgb[2];
  if(site===archives) {
    // gen_hero_sejong_presidential_archives.py emits the long stone
    // courses in b3a997. Other colours include steel and the light lattice.
    if(u===4 && v===4 && colour===0xb3a997 && height>=.85 && width>=4) return 6;
  } else if(site===terminal && u===8 && v===32) {
    // cheongju.mjs uses 4a6474 (496375 after the linear byte round trip)
    // on its window ribbons and 7e8f94 on the plant room glazing.
    // The UV-varying entrance, signs and lit bays retain their own atlas.
    if(colour===0x496375 && width>=4 && height>=2 && height<=4.4) return 1;
    if(colour===0x7e8f94 && width>=2.8 && width<=3.2 && Math.abs(height-5.05)<.03) return 1;
  }
}

const awnings=[0x5a7268,0x8d5c4c,0x5c6e82,0x94805a];
function surface(site,glowing,rgb,mask,up,width,height) {
  const [r,g,b]=rgb;
  if(site===market) {
    // gen-gwangju-yangdong-market.mjs: openings, shutter slats and the
    // sloping canvas. The hand-lettered sign and its box are much shorter.
    if(up>.92 && up<.95 && Math.abs(height-.55)<.02 && width>3 && match(rgb,awnings)) return 4;
    if(up>.018) return;
    if(Math.abs(height-2.75)<.035 && width>=3.8 && width<=8) {
      if(glowing && r>120 && r<166 && g<r && b<g && b>82) return 2;
      if(!glowing && match(rgb,[0x79828a])) return 3;
    }
    if(height>1.3 && height<2.4 && match(rgb,[0x465c65,0x9d8c6c])) return 1;
    if(!glowing && height>2 && match(rgb,[0xa89c8c,0x9b9c96])) return 5;
    return;
  }
  if(up>.018) return;
  // Keep the original cool glazing colour. Never infer a window from a
  // flat wall, chrome handrail, small accent or warm backlit letter.
  const bucket=Math.round(mask*255);
  if([96,159,191].includes(bucket) && b>r+5 && g>r && b<184 && b>=g-6 &&
      width>=.78 && width<=90 && height>=.7 && height<=32) return 1;
  if(![32,64].includes(bucket)) return;
  if(site==='cheongju-national-museum' && match(rgb,[0xaaa397,0xb4b5b1,0xcfcac0,0xc9cbc8])) return 5;
  if(site==='sejong-presidential-archives' && match(rgb,[0xc4bba9,0xa8a59d])) return 6;
}

// Reconstruct rectangle pairs across both indexed and split normals from
// their one common diagonal. An unmatched or bent triangle stays untouched.
// Source KWM is UE centimetres. The two new floats are ONLY on detail.
export function fittedFront(site,part,bytes) {
  const glowing=part.sourceNode===site+'_glow';
  const maps=part.maps??{};
  const atlas=!glowing && (site===archives && maps.glow && Object.keys(maps).length===1 ||
    site===terminal && maps.albedo && maps.glow && maps.orm && Object.keys(maps).length===3);
  if(!civic.has(site) && site!==market || (!glowing && part.sourceNode!==site+'_panel') ||
      part.material!=='prop' || part.alpha || part.treeWind || part.libraryKey ||
      (!atlas && site!==market && !maps.orm) ||
      Object.entries(maps).some(([k,v])=>v.uv!==0 || !atlas && !['glow','orm'].includes(k))) return;
  const n=bytes.readUInt32LE(4),m=bytes.readUInt32LE(8);
  if(bytes.toString('ascii',0,4)!=='KWM1' || bytes.readUInt32LE(12)!==14 ||
      !n || m%3 || bytes.length!==16+n*56+m*4) throw Error('Invalid landmark mesh');
  const a=new Float32Array(bytes.buffer,bytes.byteOffset+16,n*14);
  const ids=new Uint32Array(bytes.buffer,bytes.byteOffset+16+n*56,m);
  const corners=new Map(),edges=new Map(),tags=new Map(),counts={};
  for(let i=0;i<n;i++) {
    if(a[i*14+8] || a[i*14+9]) return;
    const v=i*14,s=a[v]+','+a[v+1]+','+a[v+2];
    if(!corners.has(s)) corners.set(s,i);
  }
  for(let i=0;i<m;i+=3) {
    const verts=[ids[i],ids[i+1],ids[i+2]].map(k=>k*14),v=verts[0];
    const up=Math.abs(a[v+5]);
    if(up>.02 && !(site===market && up>.92 && up<.95)) continue;
    if(verts.some(j=>j>=14*n || a[j+6]!==a[v+6] || a[j+7]!==a[v+7] ||
        a[j+10]!==a[v+10] || a[j+11]!==a[v+11] || a[j+12]!==a[v+12])) continue;
    const h=verts.map(j=>a[j+2]),bottom=Math.min(...h),top=Math.max(...h),height=(top-bottom)*.01;
    if(height<.35 || h.some(z=>z>bottom+.12 && z<top-.12)) continue;
    const len=verts.map((j,k)=>{
      const next=verts[(k+1)%3];
      return Math.hypot(a[next]-a[j],a[next+1]-a[j+1],a[next+2]-a[j+2]);
    });
    const d=len.indexOf(Math.max(...len)),j=verts[d],l=verts[(d+1)%3];
    if(Math.abs(a[j+2]-a[l+2])<.1) continue;
    const width=len[(d+1)%3];
    const cross=verts[(d+2)%3];
    const horizontal=Math.abs(a[cross+2]-a[j+2])<.12?len[(d+2)%3]:width;
    if(horizontal<33) continue;
    const rgb=[10,11,12].map(k=>byte(a[v+k]));
    const kind=atlas?atlasFace(site,rgb,Math.round(a[v+6]*255),Math.round(a[v+7]*255),up,horizontal*.01,height):
      surface(site,glowing,rgb,a[v+6],up,horizontal*.01,height);
    if(!kind) continue;
    const corner=j=>corners.get(a[j]+','+a[j+1]+','+a[j+2]);
    const ends=[corner(j),corner(l)].sort((x,y)=>x-y);
    const key=ends[0]+':'+ends[1]+':'+kind;
    if(!edges.has(key))edges.set(key,[]);
    edges.get(key).push({i,verts,kind,top,bottom,rgb});
  }
  for(const pair of edges.values()) {
    if(pair.length!==2) continue;
    const [p,q]=pair;
    if(p.rgb.some((c,i)=>c!==q.rgb[i]) || p.top!==q.top || p.bottom!==q.bottom) continue;
    const group=pair.flatMap(s=>s.verts),level=h=>[...new Map(group.filter(j=>Math.abs(a[j+2]-h)<.12)
      .map(j=>[a[j]+','+a[j+1],j])).values()];
    const [l,r,...rest]=level(p.bottom),cap=level(p.top);
    if(l===undefined || r===undefined || rest.length || cap.length!==2)continue;
    const x=a[r]-a[l],y=a[r+1]-a[l+1],size=Math.hypot(x,y);
    if(size<33) continue;
    const u=j=>((a[j]-a[l])*x+(a[j+1]-a[l+1])*y)/(size*size);
    const turn=x*a[l+4]-y*a[l+3];
    const us=cap.map(u).sort((a,b)=>a-b);
    if(Math.abs(us[0])>.012 || Math.abs(us[1]-1)>.012 || Math.abs(turn)<size*(p.kind===4?.3:.8)) continue;
    const drift=cap.map(j=>Math.abs((a[j]-a[l])*y-(a[j+1]-a[l+1])*x)/size);
    if(p.kind===4?drift.some(x=>Math.abs(x-145)>3):drift.some(x=>x>2.5)) continue;
    for(const s of pair) s.verts.forEach((j,k)=>{
      const along=Number(u(j)>.5),high=Number(Math.abs(a[j+2]-p.top)<.12);
      tags.set(s.i+k,[s.kind+.125+.75*(turn>0?along:1-along),high]);
    });
    counts[p.kind]=(counts[p.kind]??0)+1;
  }
  if(!tags.size)return;
  const table=new Map(),order=[],index=new Uint32Array(m);
  for(let i=0;i<m;i++) {
    const src=ids[i],[u,v]=tags.get(i)??[0,0],key=src*128+16*u+v;
    if(!table.has(key)) { table.set(key,order.length);order.push({src,u,v}); }
    index[i]=table.get(key);
  }
  const result=Buffer.alloc(16+order.length*56+m*4);
  bytes.copy(result,0,0,16);
  result.writeUInt32LE(order.length,4);
  order.forEach(({src,u,v},i)=>{
    const offset=16+i*56;
    bytes.copy(result,offset,16+src*56,16+(src+1)*56);
    result.writeFloatLE(u,offset+32);result.writeFloatLE(v,offset+36);
  });
  Buffer.from(index.buffer).copy(result,16+order.length*56);
  return {bytes:result,counts};
}

// Apply after the source fit or the complete fitted pine tier. A supplied
// artist tier has precedence and is never edited. No second placement.
export function civicDetail(id,model,library,read,save) {
  if(!library || !id.startsWith(prefix)) return;
  const site=id.slice(prefix.length);
  if(!civic.has(site) && site!==market)return;
  let changed=false;
  const parts=model.parts.map(original=>{
    if(original.libraryKey || ![site+'_panel',site+'_glow'].includes(original.sourceNode))return original;
    const decorated=fittedFront(site,original,read(original));
    if(!decorated)return original;
    const part={...original,libraryKey:library,vertices:decorated.bytes.readUInt32LE(4)};
    save(part,decorated.bytes);
    changed=true;
    return part;
  });
  if(!changed)return;
  const hash=createHash('sha256').update(model.sourceHash).update(library);
  for(const p of parts)hash.update(p.hash);
  return {...model,parts,tier:'detail',sourceHash:hash.digest('hex'),
    credit:(model.credit??'KO-OP')+', estimated finishes on the original civic and market fronts'};
}
