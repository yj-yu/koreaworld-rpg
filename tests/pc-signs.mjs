// Portable checks need no browser. --paint uses the original local fonts,
// --country exercises all 17 near tiles, --visit checks worker publication.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {crc32,inflateSync} from 'node:zlib';
import {DataUtils} from 'three';
import {setSignBrands} from '../src/signs.js';
import {shopSigns} from '../tools/pc/world/shop-signs.mjs';
import {defaultSignBook,prepareSignBook,readSignBook} from '../tools/pc/world/sign-book.mjs';
import {regionCache} from '../tools/pc/world/region-cache.mjs';
import {buildRegion,liveRegions} from '../tools/pc/world/region.mjs';
import {places} from '../tools/pc/world/visits.mjs';

const {brands,look}=JSON.parse(readFileSync(new URL('../public/data/sign-brands.json',import.meta.url)));
setSignBrands(brands,look);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const half=DataUtils.fromHalfFloat;
function inspect(file,x,z) {
  assert.equal(file.toString('latin1',0,4),'KSG2');
  assert.equal(file.readInt32LE(4),x);
  assert.equal(file.readInt32LE(8),z);
  const [n,q,h,len,crc]=[12,16,20,24,28].map(i=>file.readUInt32LE(i));
  assert.ok(n>0 && n<=20000 && q>=n && q<=500000 && h>0 && h<=4096 && !(h%64));
  const atlas=16*n+44*q;
  assert.equal(len,atlas+4096*h);
  const data=inflateSync(file.subarray(32),{maxOutputLength:len});
  assert.equal(data.length,len);
  assert.equal(crc32(data),crc);
  assert.equal(data[atlas+32*4096+32],255);
  let pos=0,letters=0,outline=0,bright=0;
  const centres=[];
  for (let i=0;i<n;i++) {
    const origin=[0,4,8].map(j=>data.readInt32LE(pos+j));
    centres.push(origin);
    const count=data.readUInt32LE(pos+12);
    pos+=16;
    assert.ok(count && pos+count*44<=atlas);
    for (let j=0;j<count;j++,pos+=44) {
      const normal=[24,25,26].map(k=>data.readInt8(pos+k));
      assert.ok(Math.abs(Math.hypot(...normal)-127)<2);
      assert.ok(data.readInt8(pos+27)>=0);
      const [u,v,r,b]=[28,30,32,34].map(k=>data.readUInt16LE(pos+k));
      assert.ok(r>=u && b>=v && b<=h*16);
      if (Math.max(r,b)>=1024) {
        const left=Math.round(u/16),top=Math.round(v/16),right=Math.round(r/16);
        let ink=false;
        for (let row=top;row<top+64 && !ink;row++) {
          const begin=atlas+row*4096;
          if (data.subarray(begin+left,begin+right).some(Boolean)) ink=true;
        }
        assert.ok(ink,'empty lettering');
        letters++;
      }
      for (const k of [36,38,40]) {
        const colour=half(data.readUInt16LE(pos+k));
        assert.ok(Number.isFinite(colour) && colour>=0);
      }
      const em=half(data.readUInt16LE(pos+42));
      assert.ok(Number.isFinite(em));
      if (em<-.5) outline++;
      if (em>1.5) bright++;
    }
  }
  assert.equal(pos,atlas);
  return {n,q,centres,letters,outline,bright};
}

function portable(root) {
  const sample={get(label) {
    const line=label.startsWith('w:');
    return {width:line?150:.88,size:line?40:0,pixels:Buffer.alloc(line?16384:4096,197)};
  }};
  const x=-41,z=449,front=[x*1000+12.3452,z*1000+89.1236,0,6,2,8,0,1,1,0,12,{fl:4},1];
  const signs=['바다 CAFE','책방','노래방'].map((name,i)=>[front,4,2,.8,2.1,2.9,1,0,name,1,null,null,0,i===2?4:0]);
  const first=shopSigns(x,z,signs,sample,true);
  const info=inspect(first,x,z);
  assert.equal(info.n,3);
  assert.ok(info.letters && info.outline && info.bright);
  for (const [north,east,up] of info.centres) {
    assert.ok(Math.abs(north+89124)<1000 && Math.abs(east-16345)<1000 && Math.abs(up-2500)<1000);
  }
  assert.equal(first.buffer.byteLength,first.length);
  assert.equal(shopSigns(x,z,[],sample),null);
  assert.equal(shopSigns(x,z,signs,null),null);
  const missing={get:()=>undefined};
  const plate={text:'동문시장',x:x*1000+112.125,z:z*1000+880.625,y:23.243,yaw:.7,w:5,h:1.25};
  const local=inspect(shopSigns(x,z,[],sample,true,[plate]),x,z);
  assert.equal(local.n,1);
  assert.equal(local.letters,1);
  assert.deepEqual(local.centres,[[-880625,112125,23243]]);
  const both=inspect(shopSigns(x,z,signs,sample,true,[plate]),x,z);
  assert.equal(both.n,info.n+1);
  assert.deepEqual(both.centres,[...info.centres,...local.centres]);
  assert.equal(shopSigns(x,z,[],missing,false,[plate]),null);
  assert.throws(()=>shopSigns(x,z,[],missing,true,[plate]),/Missing shop glyph/);
  assert.throws(()=>shopSigns(x,z,[],sample,true,[{...plate,w:Infinity}]),/Invalid local nameplate/);
  assert.equal(shopSigns(x,z,signs,missing),null);
  assert.throws(()=>shopSigns(x,z,signs,missing,true),/Missing shop glyph/);
  assert.deepEqual(shopSigns(x,z,signs,sample,true),first,'fresh tile after fallback');
  assert.throws(()=>inspect(first,x+1,z));
  assert.throws(()=>inspect(first.subarray(0,-1),x,z));
  const broken=Buffer.from(first);
  broken[28]^=1;
  assert.throws(()=>inspect(broken,x,z));

  const out=join(root,'build','atlas'),stem=x+'_'+z,base=join(out,stem);
  mkdirSync(out,{recursive:true});
  for (const ext of ['.kwr','.json']) writeFileSync(base+ext,'same');
  const font='public/data/sign-fonts/round.woff2';
  mkdirSync(join(root,'public/data/sign-fonts'),{recursive:true});
  writeFileSync(join(root,font),'one');
  const put=signs=>{
    const cache=regionCache(out,root,2,'local');
    cache.store(stem,[font],{geometry:sha('same'),layout:sha('same'),signs});
    cache.finish();
  };
  const hit=(book='local')=>regionCache(out,root,2,book).current(stem,base);
  put(null);
  assert.ok(hit());
  writeFileSync(base+'.ksg',first);
  assert.ok(!hit());
  put(sha(first));
  assert.ok(hit());
  assert.ok(!hit('other'));
  writeFileSync(join(root,font),'two');
  assert.ok(!hit());
  writeFileSync(join(root,font),'one');
  writeFileSync(base+'.ksg',broken);
  assert.ok(!hit());
  rmSync(base+'.ksg');
  assert.ok(!hit());
  console.log('[PASS] Shop boards, signed emission, isolated atlas, corruption and cache invalidation');
}

async function country(book) {
  const {openMap,manifest}=await import('../tools/pc/world/terrain.mjs');
  const {localWorker}=await import('../tools/pc/world/local-worker.mjs');
  const {shopRooms}=await import('../tools/pc/world/shop-rooms.mjs');
  const {tradeBoards}=await import('../tools/pc/world/trade-boards.mjs');
  const map=await openMap(),worker=await localWorker(manifest);
  let count=0,latin=0,hangul=0,packed=0,ink=0;
  const expected=new Map();
  try {
    for (const {key,site:{tile:[tx,tz]}} of places) {
      const signs=[],shops=new Map(),byChunk=new Map();
      for (const x of [tx*2,tx*2+1]) for (const z of [tz*2,tz*2+1]) {
        const fronts={},job=await map.cell(x,z,'near',fronts);
        const chunk=await worker({id:1,...job},'built');
        if(chunk.shop) shops.set(job.key,chunk.shop);
        if(chunk.coll) byChunk.set(job.key,chunk.coll);
        const rooms=shopRooms(chunk,job,manifest,worker,fronts.rows,signs);
        assert.deepEqual(rooms,shopRooms(chunk,job,manifest,worker,fronts.rows));
      }
      const file=shopSigns(tx,tz,signs,book,true);
      expected.set(key,{file,candidates:!file&&tradeBoards({tx,tz,coll:{byChunk},shops,signs},()=>true)});
      if (!signs.length) { assert.equal(file,null);continue; }
      const {n,letters}=inspect(file,tx,tz);
      assert.equal(n,signs.length);
      count+=n;ink+=letters;packed+=file.length;
      for (const it of signs) {latin+=/[A-Za-z]/.test(it[8]);hangul+=/[가-힣]/.test(it[8]);}
    }
  } finally {map.restore();}
  assert.ok(places.length===17 && count && latin && hangul && ink);
  for (const key of ['seoul','busan','jeju']) assert.ok(expected.get(key).file);
  console.log('[PASS] Original near tiles',places.length,{count,latin,hangul,ink,packed});
  return expected;
}

// Additional words for empty boards may extend the KSG2 glyph sheet,
// but cannot alter even one quad or an occupied cell of the original.
function preservesSigns(original,expanded,x,z) {
  if(!original || !expanded) return assert.equal(expanded,original);
  const info=b=>({
    count:b.readUInt32LE(12),start:b.readUInt32LE(12)*16+b.readUInt32LE(16)*44,
    bytes:inflateSync(b.subarray(32))
  });
  const before=info(original),after=info(expanded);
  inspect(expanded,x,z);
  assert(after.count>=before.count);
  assert(before.bytes.subarray(0,before.start).equals(after.bytes.subarray(0,before.start)));
  if(before.count===after.count) return assert.equal(sha(original),sha(expanded));
  const ink=before.bytes.subarray(before.start),page=after.bytes.subarray(after.start);
  for(let t=0;t<ink.length;t+=64*4096) for(let col=0;col<4096;col+=64) {
    let occupied=false,changed=false;
    for(let r=0;r<64;r++) {
      const at=t+r*4096+col,old=ink.subarray(at,at+64);
      occupied||=old.some(Boolean);
      changed||=!old.equals(page.subarray(at,at+64));
    }
    assert(!(occupied&&changed),'A named sign glyph changed');
  }
}

async function tradeChecks() {
  const {tradeBoards}=await import('../tools/pc/world/trade-boards.mjs');
  const {roomOf,WORDS}=await import('../public/props-ext/shop-words.js');
  const x=183,z=267,ox=x*1000,oz=z*1000;
  const face=[ox+20,oz+24,0,4.2,2,8,0,1,1,0,40,{fl:4},1];
  const item=[face,2,1.7,.8,3.2,4.1,1,0,'책방',1,null,null,0,0];
  const f=[ox+20,0,oz+24,ox+60,0,oz+24,ox+60,4.2,oz+24,ox+20,4.2,oz+24];
  const seed=2,d=(seed*2+1)*512;
  const shop={pos:f,norm:[0,0,1,0,0,1,0,0,1,0,0,1],uv:[0,d,10,d,10,d+1,0,d+1]};
  const ctx={tx:x,tz:z,shops:new Map([['366,534',shop]]),coll:{byChunk:new Map()},signs:[]};
  const plain=tradeBoards(ctx,()=>true);
  assert.equal(plain.length,7);
  for(const p of plain) {
    const bay=(p.x-ox-22)/4,room=roomOf(seed,bay);
    assert(WORDS[room]?.includes(p.word)&&p.z===oz+24,'Match the actual room');
  }
  assert.deepEqual(tradeBoards(ctx,()=>false),[]);
  assert.deepEqual(tradeBoards({...ctx,tx:x-1},()=>true),[]);
  const twice=Object.fromEntries(Object.entries(shop).map(([k,v])=>[k,v.concat(v)]));
  const duplicate=tradeBoards({...ctx,shops:new Map([['366,534',twice]])},()=>true);
  assert.deepEqual(duplicate,plain,'Repeated front');
  const porch={byChunk:new Map([['366,534',[{porch:[ox+22,oz+24,1]}]]])};
  const vacant=tradeBoards({...ctx,coll:porch},()=>true);
  assert(!vacant.some(p=>p.x===ox+22));
  const stair=(a,y=0,yaw=0,scale=[1,1,1])=>({asset:'models/villa-stair-entry',
    location:[-2400,a*100,y*100],yaw,scale});
  const trim=tradeBoards(ctx,()=>true,[stair(24)]);
  const first=plain.find(p=>p.x===ox+22);
  const fitted=trim.find(p=>p.seed===first.seed);
  assert(fitted.inset && fitted.word===first.word && fitted.box===false);
  assert(fitted.x-fitted.free/2>=first.x-first.free/2-.0001);
  assert(fitted.x+fitted.free/2<=ox+24-1.77-.099);
  assert(!tradeBoards(ctx,()=>true,[stair(22)]).some(p=>p.seed===first.seed));
  assert(!tradeBoards(ctx,()=>true,[stair(24),stair(20)]).some(p=>p.seed===first.seed));
  assert.deepEqual(tradeBoards(ctx,()=>true,[stair(22,9)]),plain);
  assert.deepEqual(tradeBoards(ctx,()=>true,[stair(24,0,0,[1,.1,1])]),plain);
  const side=tradeBoards(ctx,()=>true,[stair(23,0,-90)]).find(p=>p.seed===first.seed);
  assert(side.inset && side.x+side.free/2<=ox+23-.20-.099);
  const named=tradeBoards({...ctx,signs:[item]},()=>true);
  assert.equal(named.length,plain.length-1);
  assert(!named.some(p=>p.x===ox+22));
  for(const k of [0,1])assert(named.some(p=>(p.seed>>>12)%4===k));
  const book={get(label) {
    const line=label.startsWith('w:');
    return {width:line?150:.88,size:line?40:0,pixels:Buffer.alloc(line?16384:4096,197)};
  }};
  const original=shopSigns(x,z,[item],book,true);
  const mixed=shopSigns(x,z,[item],book,true,[],named);
  assert.equal(inspect(mixed,x,z).n,1+named.length);
  preservesSigns(original,mixed,x,z);
  assert.deepEqual(shopSigns(x,z,[item],book,true),original);
  assert.deepEqual(shopSigns(x,z,[item],book,true,[],named),mixed);
  assert.equal(shopSigns(x,z,[],null,true,[],named),null);
  const missing={get:()=>undefined};
  assert.equal(shopSigns(x,z,[],missing,false,[],named),null);
  assert.throws(()=>shopSigns(x,z,[],missing,true,[],named),/Missing shop glyph/);
  assert.throws(()=>shopSigns(x,z,[],book,true,[],[{...named[0],y:Infinity}]),/Invalid trade face/);
  console.log('[PASS] Original room words, named sign priority, porch, full and printed boards');
}
await tradeChecks();

async function visit(folder,descriptor,expected) {
  const old=process.env.KOOP_SIGN_BOOK;
  process.env.KOOP_SIGN_BOOK=descriptor.path;
  const live=liveRegions();
  const found=path=>existsSync(path)?sha(readFileSync(path)):null;
  try {
    const seen=new Map();
    for (const key of ['incheon','sejong','incheon']) {
      const tile=places.find(p=>p.key===key).site.tile,base=join(folder,tile.join('_'));
      await live.build(...tile,folder);
      const shaSigns=found(base+'.ksg'),shaGeometry=found(base+'.kwr');
      if (expected) {
        const {file,candidates}=expected.get(key),built=shaSigns&&readFileSync(base+'.ksg');
        if(file || !candidates.length) preservesSigns(file,built,...tile);
        else {
          // No named signs in this source. Check every extra board
          // against an original shop opening before the clearance pass.
          const [tx,tz]=tile,liveShops=inspect(built,tx,tz),left=new Set(candidates);
          assert(liveShops.letters>0 && liveShops.n<=left.size);
          for(const [north,east,up] of liveShops.centres) {
            const match=Array.from(left).find(p=>{
              const dx=tx*1000+east*.001-p.x,dz=tz*1000-north*.001-p.z;
              return Math.abs(dx*p.nx+dz*p.nz)<1.3 && Math.abs(dx*p.nz-dz*p.nx)<p.free*.5 &&
                Math.abs(up*.001-p.y)<1.1;
            });
            assert(match,'Empty frontage has no source opening');
            left.delete(match);
          }
        }
      }
      if (seen.has(key)) assert.equal(seen.get(key),shaSigns);
      seen.set(key,shaSigns);
      await buildRegion(...tile,folder,false,null);
      assert.equal(found(base+'.ksg'),null);
      assert.equal(found(base+'.kwr'),shaGeometry);
    }
    assert.ok(seen.get('incheon'));
    console.log('[PASS] Live revisit, sidecar retirement and unchanged regional geometry');
  } finally {
    await live.stop();
    if (old===undefined) delete process.env.KOOP_SIGN_BOOK;
    else process.env.KOOP_SIGN_BOOK=old;
  }
}

const root=mkdtempSync(join(tmpdir(),'KO OP signs '));
try {
  portable(root);
  const args=process.argv.slice(2);
  if (args.some(key=>['--paint','--country','--visit'].includes(key))) {
    const out=join(root,'atlas');
    const descriptor=args.includes('--paint')?await prepareSignBook(out,{force:true}):{path:defaultSignBook()};
    assert.ok(descriptor,'Set CHROME_PATH for the isolated sign painter');
    const book=readSignBook(descriptor.path,descriptor.digest);
    assert.ok(book,'Use --paint or provide a current KOOP_SIGN_BOOK');
    for (const char of 'Café뇨끼ĐàNẵngŁódź') assert.ok(book.get(char)?.pixels.some(Boolean),char);
    const {marketNames}=await import('../tools/pc/world/market-sites.mjs');
    const {stationNames}=await import('../tools/pc/world/station-sites.mjs');
    for(const text of [...marketNames,...stationNames]) {
      const plate=book.get('w:site:'+text);
      assert.equal(plate?.pixels.length,16384);
      assert.ok(plate.pixels.some(Boolean));
    }
    for (const [i,chars] of look.faces.sets.entries())
      for (const c of chars) assert.ok(book.get(String.fromCharCode(i+1)+c)?.pixels.some(Boolean));
    for (const [,icon,a,b] of look.trades) {
      assert.ok(book.get('\x07'+icon)?.pixels.some(Boolean));
      for (const text of [a,b]) if (text) assert.equal(book.get('w:'+text).pixels.length,16384);
    }
    if (args.includes('--paint')) {
      assert.deepEqual(await prepareSignBook(out),descriptor);
      const path=join(root,'invalid.kgd');
      writeFileSync(path,readFileSync(descriptor.path).subarray(0,-1));
      assert.equal(readSignBook(path),null);
      assert.throws(()=>readSignBook(path,descriptor.digest));
      assert.throws(()=>readSignBook(descriptor.path,'wrong'));
    }
    console.log('[PASS] Seven original faces, word strips and local sign book');
    const expected=args.includes('--country')?await country(book):null;
    if (args.includes('--visit')) await visit(join(root,'regions'),descriptor,expected);
  }
} finally {rmSync(root,{recursive:true,force:true});}
