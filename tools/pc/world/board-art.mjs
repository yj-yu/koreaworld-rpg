// Use the game's canvas and its own faces. Each glyph or word is drawn
// once, with a second page for the faces a small web atlas would drop.
import { readdirSync } from 'node:fs';
import sharp from 'sharp';
import { signedStreets } from './board-sites.mjs';
import { paintDocument } from './transport-paint.mjs';
import { readFileSync } from './build-inputs.mjs';
import { bakeGlyphSign } from '../../../src/signs.js';
import { planBoards } from './board-plan.mjs';

const root=new URL('../../../',import.meta.url);

// Let the source load its own typefaces, Unicode ranges and named
// subsets. The paint document serves this neighbourhood from disk only.
function signFiles(add,cells) {
  for (const name of ['street-areas','street-areas-list','street-signs','street-signs-list']) {
    const path='props-ext/'+name+'.js';
    add(path,readFileSync(new URL('public/'+path,root)));
  }
  const path='data/street-signs/';
  const subsets=new Set();
  for (const name of signedStreets(cells)) {
    const file=path+name+'.json',data=readFileSync(new URL('public/'+file,root));
    for (const [,stem] of JSON.parse(data).fonts) subsets.add(stem);
    add(file,data,'application/json');
  }
  const folder=new URL('public/'+path+'fonts/',root);
  for (const file of readdirSync(folder)) {
    if (!/^[a-z0-9]+\.woff2$/.test(file) && !subsets.has(file)) continue;
    add(path+'fonts/'+file,readFileSync(new URL(file,folder)),'font/woff2');
  }
}

// Execute in the closed canvas document. Keep the browser's kerning,
// glyph cell pitch and drawing code. Emit each letter once per city book.
async function paintLetters({chars,words,faces,cells}) {
  const imports=document.createElement('script');
  imports.type='importmap';
  imports.textContent=JSON.stringify({imports:{three:'/three.module.js'}});
  document.head.append(imports);
  const {GLYPH_CELL,loadSignFaces,setBaseFace,getSignAtlas,disposeSignAtlas}=
    await import(new URL('src/sign-glyphs.js',document.baseURI).href);
  await loadSignFaces(faces.files,path=>'/'+path);
  await document.fonts.ready;
  if (document.fonts.size!==faces.files.length) throw Error('Missing local sign face');
  if (cells.length) {
    const real=await import(new URL('props-ext/street-signs.js',document.baseURI).href);
    await Promise.all(cells.map(({tx,tz})=>real.want(tx,tz)));
    await document.fonts.ready;
  }
  setBaseFace(faces.sets[8]);
  const pages=[],letters=[],lines=[];
  let atlas=getSignAtlas();
  const side=atlas.texture.image.width;
  const rect=[],solid=atlas.solidUv([0,0]);
  function take() {
    if (!atlas.paint(Infinity)) throw Error('Incomplete street artwork');
    const {data,width,height}=atlas.texture.image;
    if (GLYPH_CELL!==64 || width!==side || width!==4096 || height>side ||
        data.length!==width*height || atlas.count>4096) throw Error('New glyph format');
    const bytes=data.subarray(0,Math.ceil(atlas.count/64)*64*width);
    function pack() {
      if (bytes.toBase64) return bytes.toBase64();
      let s='';
      for(let i=0;i<bytes.length;i+=32768) s+=String.fromCharCode(...bytes.subarray(i,i+32768));
      return btoa(s);
    }
    pages.push({data:pack(),count:atlas.count});
    disposeSignAtlas();
  }
  function coords() {
    // Two 4096-cell sheets share one vertically stacked PC mask.
    const [u,v,s,t]=rect;
    return [u,(v+pages.length)/2,s,(t+pages.length)/2];
  }
  for (const ch of chars) {
    if (atlas.count>=4096) { take();atlas=getSignAtlas(); }
    const slot=atlas.glyph(ch);
    if (!slot) { letters.push(null);continue; }
    atlas.uv(slot,rect);
    letters.push([atlas.adv(slot),...coords()]);
  }
  for (const word of words) {
    let line=atlas.word(word);
    if (!line) { take();atlas=getSignAtlas();line=atlas.word(word); }
    if (!line) throw Error('Could not typeset sign line');
    atlas.wordUv(line,rect);
    lines.push([line[1],line[2],...coords()]);
  }
  take();
  if (pages.length>2) return null;
  if (pages.length===1) {
    // A neighbourhood export uses one sheet. Scale only the vertical
    // bounds. The glyph advance and word baseline are in canvas pixels.
    for (const a of letters) if (a) { a[2]*=2; a[4]*=2; }
    for (const a of lines) { a[3]*=2; a[5]*=2; }
  }
  return {pages,letters,lines,fonts:document.fonts.size,solid:[solid[0],solid[1]/pages.length]};
}

async function typeset(rows,faces) {
  const symbols=new Set(),short=new Set();
  // A PC book can roll over to a second sheet, then split between
  // cells. Keep the full recorded face for every letter of the line.
  const collect={run:chars=>chars,glyph(ch){symbols.add(ch);return 1;},adv:()=>.9,uv(){},solidUv(){},
    word(s){short.add(s);return [1,60,40];},wordUv(){}};
  const measure={v:0,i:0,dry:1};
  for(const {items} of rows) for(const it of items) bakeGlyphSign(measure,it,collect);
  const chars=[...symbols].sort(),words=[...short].sort();
  // Split only between chunks. No individual sign changes scale or face.
  if (chars.length+4*words.length>9400 && rows.length>1) return;
  const cells=rows.filter(r=>r.items.some(it=>it.real)).map(({tx,tz})=>({tx,tz}));
  const book=await paintDocument(add=>{
    if (cells.length) signFiles(add,cells);
    for(const file of ['src/sign-glyphs.js','src/three-ns.js']) add(file,readFileSync(new URL(file,root)));
    for(const stem of faces.files) {
      if (!/^[a-z0-9-]+$/.test(stem)) throw Error('Unexpected font '+stem);
      const file='data/sign-fonts/'+stem+'.woff2';
      add(file,readFileSync(new URL('public/'+file,root)),'font/woff2');
    }
  },async page=>{
    const fonts=new Set(),missing=[];
    page.on('request',r=>{ if (r.resourceType()==='font') fonts.add(r.url()); });
    page.on('requestfailed',r=>missing.push(r.url()));
    const result=await page.evaluate(paintLetters,{chars,words,faces,cells});
    if (missing.length || result && result.fonts!==fonts.size)
      throw Error('Missing local street artwork '+missing.join(', '));
    return result;
  });
  if (!book) return;
  const {letters,lines,pages,solid}=book;
  if (letters.some(g=>!g)) throw Error('Missing sign letter');
  const map=new Map(chars.map((ch,i)=>[ch,letters[i]?i+1:0]));
  const note=new Map(words.map((word,i)=>[word,[i+1,lines[i][0],lines[i][1]]]));
  function rect(out,values,start) {
    for(let a=0;a<4;a++) out[a]=values[start+a];
    return out;
  }
  const atlas={run:chars=>chars,glyph(ch){const k=map.get(ch);if(k==null)throw Error('Absent street letter');return k;},
    adv:k=>k?letters[k-1][0]:1,uv:(k,out)=>rect(out,letters[k-1],1),
    solidUv(out){out[0]=solid[0];out[1]=solid[1];return out;},
    word(s){const e=note.get(s);if(!e)throw Error('Absent street word');return e;},
    wordUv:(e,out)=>rect(out,lines[e[0]-1],2)};
  return {atlas,pages};
}

async function image(pages) {
  const size=4096, pixels=size*size;
  const grayAlpha=Buffer.alloc(2*pixels*pages.length,255);
  for (let p=0;p<pages.length;p++) {
    const slice=Buffer.from(pages[p].data,'base64');
    if (slice.length>pixels || slice.length!==Math.ceil(pages[p].count/64)*64*size)
      throw Error('Incomplete letter sheet');
    for (let i=0,k=p*pixels*2+1;i<pixels;i++,k+=2) grayAlpha[k]=slice[i]??0;
  }
  return sharp(grayAlpha,{raw:{width:size,height:size*pages.length,channels:2}})
    .png({compressionLevel:5}).toBuffer();
}

// Round blade ends in the source share the same point on the last
// column. Drop only collapsed triangles. The cylindrical metal return
// can wind inwards even though all its normals face out. In UE the back
// face would be culled. Keep the original normals, UVs and colours.
function boardFaces(index,p,n) {
  let end=0;
  for (let i=0;i<index.length;i+=3) {
    const first=index[i],second=index[i+1],third=index[i+2];
    const a=first*3,b=second*3,c=third*3;
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
    const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
    const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
    const area2=nx*nx+ny*ny+nz*nz;
    if (!area2) continue;
    const dot=nx*n[a]+ny*n[a+1]+nz*n[a+2];
    const flip=dot<0 && dot*dot>.98*area2 &&
      n[a]===n[b] && n[b]===n[c] && n[a+1]===n[b+1] && n[b+1]===n[c+1] &&
      n[a+2]===n[b+2] && n[b+2]===n[c+2];
    index[end++]=first;
    index[end++]=flip?third:second;
    index[end++]=flip?second:third;
  }
  if (!end) throw Error('Empty sign cell');
  return index.subarray(0,end);
}

function bake({tx,tz,items},atlas) {
  // countSignVerts reserves room for lettering that can still change.
  // Measure exact geometry with the final artwork before allocating it.
  const dry={dry:1,v:0,i:0};
  for (const it of items) bakeGlyphSign(dry,it,atlas);
  const {v,i}=dry;
  if (!v || v>500000 || i!==v*1.5) throw Error('Review sign geometry '+[tx,tz]);
  const mesh={v:0,i:0,pos:new Float64Array(v*3),norm:new Int8Array(v*4),col:new Float32Array(v*3),
    em:new Float32Array(v),idx:new Uint32Array(i),uv:new Uint16Array(v*2)};
  for (const it of items) bakeGlyphSign(mesh,it,atlas);
  if (mesh.v!==v || mesh.i!==i) throw Error('Sign counts changed '+[tx,tz]);
  const xyz=new Float32Array(v*3),normals=new Float32Array(v*3),finish=new Float32Array(v*2);
  // Work within a half-kilometre cell before reducing positions to floats.
  // Text and paint are only millimetres apart. Centre on this cell.
  const x=tx*500+250,z=tz*500+250;
  for (let j=0;j<v;j++) {
    const pos=j*3,n=j*4;
    xyz[pos]=mesh.pos[pos]-x;
    xyz[pos+1]=mesh.pos[pos+1];
    xyz[pos+2]=mesh.pos[pos+2]-z;
    for (let k=0;k<3;k++) normals[pos+k]=mesh.norm[n+k]/127;
    finish[2*j]=mesh.em[j];
    finish[2*j+1]=Math.max(0,mesh.norm[n+3]/127);
  }
  const raised=items.some(it=>it.real?.parts.some(p=>p[0]==='T' && p[10]>0));
  return {tx,tz,signs:items.length,recorded:items.filter(it=>it.real).length,
    painted:items.filter(it=>it.paint).length,raised,
    xyz,normals,finish,colors:mesh.col,uv:mesh.uv,indices:boardFaces(mesh.idx,xyz,normals)};
}

export async function boardArt(tiles) {
  const {rows,faces}=await planBoards(tiles),books=[];
  async function draw(group) {
    if (!group.length) return;
    const book=await typeset(group,faces);
    if (!book) {
      if (group.length===1) throw Error('Street letters exceed two pages');
      const cut=group.length>>1;
      await draw(group.slice(0,cut));
      return draw(group.slice(cut));
    }
    const {pages,atlas}=book;
    const mask=await image(pages);
    books.push({mask,slots:pages.map(p=>p.count),cells:group.map(row=>bake(row,atlas))});
  }
  // A survey edit must not move the UVs of every shop in the city.
  // Keep the unsigned book independent. Recorded neighbours share
  // 8 km sheets split at the east origin and centred north to south.
  const sections=new Map();
  for (const row of rows) {
    if (!row.items.length) continue;
    const key=row.items.some(it=>it.real) ? [row.tx>>4,(row.tz+8)>>4].join(',') : 'plain';
    if (!sections.has(key)) sections.set(key,[]);
    sections.get(key).push(row);
  }
  for (const group of sections.values()) await draw(group);
  return {books,empty:rows.filter(row=>!row.items.length).map(row=>row.key)};
}
