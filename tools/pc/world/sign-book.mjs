// The local atlas cook runs the game's own canvas painter in a closed
// document. Never start a browser in the region worker. Keep the masks
// and measured advances in a private machine cache, outside both packs.
// Only used masks are copied to a tile. No font files enter the client.
import { createHash } from 'node:crypto';
import { mkdirSync,readFileSync } from 'node:fs';
import { release } from 'node:os';
import { dirname,join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync,inflateRawSync } from 'node:zlib';
import { publish } from './protocol.mjs';

const root = new URL('../../../',import.meta.url);
const read = name => readFileSync(new URL(name,root));
const hash = bytes => createHash('sha256').update(bytes).digest();
const catalogue='public/data/sign-brands.json', licence='public/data/sign-fonts/OFL.txt';
const modules=['sign-glyphs','three-ns'].map(n=>'src/'+n+'.js');
const atlasSize=4096, cell=64, headerBytes=72;
export const defaultSignBook=()=>process.env.KOOP_SIGN_BOOK ||
  fileURLToPath(new URL('out/pc-sync/signs.kgd',root));

function sources() {
  const {look,brands}=JSON.parse(read(catalogue));
  const fonts=look.faces.files.map(name=>'public/data/sign-fonts/'+name+'.woff2');
  const inputs=['tools/pc/world/sign-book.mjs','tools/pc/world/transport-paint.mjs',
    'tools/pc/world/market-sites.mjs','public/props/market-gates.js',
    'public/props/market-streets.js','public/props/sokcho-market.js',
    'tools/pc/world/station-sites.mjs','public/props/station-fronts.js',
    'package-lock.json',catalogue,licence,...modules,...fonts];
  const fingerprint=createHash('sha256').update(JSON.stringify([process.platform,process.arch,release(),process.versions.node]));
  for (const file of inputs) fingerprint.update(file).update(hash(read(file)));
  return {look,brands,fonts,inputs,key:fingerprint.digest()};
}

// Besides the game's six named faces and trade symbols, the base face
// depends on locally installed fonts. Include modern Hangul and KS X 1001
// punctuation, full-width digits and Hanja even in an unvisited district.
function repertoire({look,brands}) {
  const letters=new Set([...JSON.stringify(brands)]),words=new Set();
  for (let c=32;c<=126;c++) letters.add(String.fromCharCode(c));
  // Local businesses use accented names beyond the KS X 1001 set.
  // Keep the source spelling, advance and ink, including e.g. "Café".
  // Town signs can also include kana and their long vowel mark U+30FC.
  for (const [first,last] of [[0xa1,0x17f],[0x1e00,0x1eff],[0x2010,0x2027],
    [0x3001,0x3029],[0x3041,0x3096],[0x309b,0x30ff],[0xff01,0xff9f]]) {
    for (let c=first;c<=last;c++) {
      const char=String.fromCharCode(c);
      if (!/\p{Default_Ignorable_Code_Point}/u.test(char)) letters.add(char);
    }
  }
  for (let c=0xac00;c<=0xd7a3;c++) letters.add(String.fromCharCode(c));
  const decoder=new TextDecoder('euc-kr');
  for (let i=0xa1;i<=0xfd;i++) for (let j=0xa1;j<=0xfe;j++) {
    const c=decoder.decode(Uint8Array.of(i,j));
    if (c.length===1 && c!=='\ufffd' && c.trim()) letters.add(c);
  }
  for (const [i,set] of look.faces.sets.entries())
    for (const c of set) letters.add(String.fromCharCode(i+1)+c);
  for (const [,icon,a,b] of look.trades) {
    if (icon) letters.add('\x07'+icon);
    if (a) words.add(a);
    if (b) words.add(b);
  }
  return {letters:[...letters],words:[...words]};
}

// Reuse the original slot packing, font selection, bearings and baseline.
// Each call returns one R8 strip and exact JS numbers for text layout.
async function paint({letters,words}) {
  const api=await import(new URL('/src/sign-glyphs.js',location.href).href);
  api.disposeSignAtlas();
  try {
    const atlas=api.getSignAtlas(),entries=[];
    for (const c of letters) {
      const s=atlas.glyph(c);
      if (!s) throw Error('Sign sheet overflow');
      entries.push([c,atlas.adv(s),0,s]);
    }
    for (const text of words) {
      const [s,w,h]=atlas.word(text);
      entries.push(['w:'+text,w,h,s]);
    }
    atlas.flush();
    const {data,width}=atlas.texture.image;
    if (width!==4096 || api.GLYPH_CELL!==64) throw Error('Changed sign font grid');
    const used=Math.ceil(atlas.count/64)*64*width;
    const bytes=data.subarray(0,used);
    let encoded;
    if (bytes.toBase64) encoded=bytes.toBase64();
    else {
      let binary='';
      for (let i=0;i<used;i+=16384) binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
      encoded=btoa(binary);
    }
    return {entries,encoded};
  } finally { api.disposeSignAtlas(); }
}

async function draw(source) {
  const {paintDocument}=await import('./transport-paint.mjs');
  const {marketNames}=await import('./market-sites.mjs');
  const {stationNames}=await import('./station-sites.mjs');
  const plateNames=[...new Set([...marketNames,...stationNames])];
  const {letters,words}=repertoire(source);
  const result=await paintDocument(add=>{
    for (const path of modules) add(path,read(path));
    for (const path of source.fonts) add(path.slice(7),read(path),'font/woff2');
  },async page=>{
    await page.addScriptTag({type:'importmap',content:JSON.stringify({imports:{three:'/three.module.js'}})});
    await page.evaluate(async files=>{
      const {loadSignFaces}=await import(new URL('/src/sign-glyphs.js',location.href).href);
      await loadSignFaces(files,key=>new URL(key,location.href).href);
      await document.fonts.ready;
      if (files.some((_,i)=>![...document.fonts].some(f=>f.family==='sg'+(i+1) && f.status==='loaded')))
        throw Error('Incomplete shop sign fonts');
    },source.look.faces.files);
    const index=[],parts=[];
    for (let i=0;i<letters.length;i+=1024) {
      const {entries,encoded}=await page.evaluate(paint,{letters:letters.slice(i,i+1024),words:i?[]:words});
      const data=Buffer.from(encoded,'base64');
      for (const [label,w,h,s] of entries) {
        const stride=h?4*cell:cell,mask=Buffer.alloc(stride*cell);
        const start=(Math.floor(s/64)*atlasSize+s%64)*cell;
        for (let y=0;y<cell;y++) {
          const at=start+y*atlasSize;
          data.copy(mask,y*stride,at,at+stride);
        }
        if (label.trim() && !/^\p{Default_Ignorable_Code_Point}$/u.test(label) && !mask.some(Boolean)) throw Error('Missing shop ink '+JSON.stringify(label));
        const packed=deflateRawSync(mask,{level:3});
        index.push([label,w,h,packed.length]);
        parts.push(packed);
      }
    }
    // Market gates use the original full 256 x 64 nameplate rather
    // than a tightly cropped trade strip. Keep the same font and baseline.
    const plates=await page.evaluate(names=>{
      const can=document.createElement('canvas');
      can.width=256;can.height=64;
      const c=can.getContext('2d',{willReadFrequently:true});
      c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';
      c.font='bold 46px "Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
      return names.map(name=>{
        c.clearRect(0,0,256,64);
        c.fillText(name,128,34,236);
        const rgba=c.getImageData(0,0,256,64).data;
        return btoa(String.fromCharCode(...rgba.filter((_,i)=>i%4===3)));
      });
    },plateNames);
    for (const [i,name] of plateNames.entries()) {
      const mask=Buffer.from(plates[i],'base64');
      if (mask.length!==4*cell*cell || !mask.some(Boolean)) throw Error('Missing nameplate '+name);
      const packed=deflateRawSync(mask,{level:3});
      index.push(['w:site:'+name,256,46,packed.length]);
      parts.push(packed);
    }
    const meta=Buffer.from(JSON.stringify(index));
    const body=Buffer.concat([meta,...parts]);
    const head=Buffer.alloc(headerBytes);
    head.write('KGB1');
    source.key.copy(head,4);
    head.writeUInt32LE(meta.length,36);
    hash(body).copy(head,40);
    return Buffer.concat([head,body]);
  });
  return Buffer.isBuffer(result)?result:null;
}

function open(bytes,key) {
  if (bytes.toString('ascii',0,4)!=='KGB1' || bytes.length<headerBytes ||
      !bytes.subarray(4,36).equals(key) || !bytes.subarray(40,72).equals(hash(bytes.subarray(headerBytes))))
    throw Error('Invalid local shop sign book');
  let offset=headerBytes+bytes.readUInt32LE(36);
  if (offset>bytes.length) throw Error('Truncated shop sign book');
  const entries=new Map();
  for (const [label,width,size,n] of JSON.parse(bytes.subarray(headerBytes,offset))) {
    if (typeof label!=='string' || !label || entries.has(label) ||
        !(width>0&&width<512&&size>=0&&size<=64) || !Number.isInteger(n) || n<=0 || n>32768)
      throw Error('Invalid shop sign metrics');
    entries.set(label,{width,size,start:offset,end:offset+n});
    offset+=n;
  }
  if (offset!==bytes.length) throw Error('Incorrect shop sign book length');
  return {
    digest:bytes.subarray(40,72).toString('hex'),
    get(label) {
      const row=entries.get(label);
      if (!row) return;
      const {width,size,start,end}=row,n=cell*cell*(size?4:1);
      const pixels=inflateRawSync(bytes.subarray(start,end),{maxOutputLength:n});
      if (pixels.length!==n) throw Error('Missing shop sign pixels');
      return {width,size,pixels};
    },
  };
}

// Only the offline visit command writes this cache. The original game
// and a live worker with no matching book still use the existing shops.
export async function prepareSignBook(out,{force=false}={}) {
  const source=sources(),path=join(out,'..','pc-sync','signs.kgd');
  const describe=book=>({path,digest:book.digest,inputs:source.inputs});
  if (!force) {
    try { return describe(open(readFileSync(path),source.key)); }
    catch (e) { if (e.code && e.code!=='ENOENT') throw e; }
  }
  const bytes=await draw(source);
  if (!bytes) return null;
  if (!source.key.equals(sources().key)) throw Error('Sign inputs changed during paint');
  const book=open(bytes,source.key);
  mkdirSync(dirname(path),{recursive:true});
  publish(path,bytes);
  return describe(book);
}

export function readSignBook(path=defaultSignBook(),expected) {
  let book;
  try {book=open(readFileSync(path),sources().key);}
  catch (e) {if (expected) throw e;return null;}
  if (expected && expected!==book.digest) throw Error('Changed shop sign masks');
  return book;
}
