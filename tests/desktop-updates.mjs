// Offline, no install, no Electron process. Exercise the release writer,
// the same range reader used by F8, and native menu decisions together.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { indexFile, installerName, validIndex, ranges } from '../apps/desktop/update-blocks.js';
import { newer, releaseFor, releaseRequest, check, prepare, verified, tidy, interval } from '../apps/desktop/update-source.js';
import { download, savedBytes, sha256 } from '../apps/desktop/download.js';
import { desktopUpdates } from '../apps/desktop/updates.js';

const root = await fs.mkdtemp(path.join(os.tmpdir(), 'koop-updates-'));
const dir = path.join(root, 'updates'), downloads = path.join(root, 'downloads');
const options = { dir, downloads, current:'1.6.9', platform:'win32', arch:'x64' };
const ok = new AbortController().signal;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const json = data => Response.json(data, { headers:{ etag:'W/"desktop"' } });
const asset = (name, bytes) => ({ name, size:bytes.length, digest:'sha256:' + sha(bytes),
  state:'uploaded', browser_download_url:'https://example.invalid/never' });
const filename = v => installerName(v, options.platform, options.arch);
const release = (version, assets, extra) => ({ tag_name:'pc-v' + version, assets, draft:false, prerelease:false, ...extra });
const select = rows => releaseFor(rows, options.current, options.platform, options.arch);
const spec = version => release(version, [asset(filename(version),Buffer.from('setup'))]);
const file = path.join(dir,filename('1.6.12'));
try {
  await Promise.all([fs.mkdir(dir), fs.mkdir(downloads)]);
  for (const v of ['1.6.9','1.6.8','1.5.999','1.6.010','1.6.10-beta','1.6.12/../../x','9','1.6.10\n']) {
    assert.equal(newer(v,options.current),false);
  }
  assert.ok(newer('1.6.10',options.current) && newer('1.7.0','1.6.12') && newer('2.0.0','1.9.99'));
  assert.equal(select([spec('1.6.8'), spec('1.6.9')]),undefined);
  assert.equal(select([{...spec('1.6.11'), draft:true}, {...spec('1.6.12'), prerelease:true},
    {...spec('1.6.12'),tag_name:'v1.6.12'},spec('1.6.12-rc.1')]),undefined);
  const mac = release('1.6.18',[asset('KO-OP-1.6.18-mac-universal.dmg',Buffer.from('mac'))]);
  assert.equal(select([mac]),undefined);
  assert.equal(releaseFor([mac],'1.6.9','darwin','arm64').setup.name,mac.assets[0].name);
  assert.equal(select([spec('1.6.11'),{...spec('1.6.13'),tag_name:'app-v1.6.13'},spec('1.6.12')]).version,'1.6.13');
  const untrusted = spec('1.6.15');
  untrusted.assets[0].digest = null;
  assert.throws(() => select([spec('1.6.12'),untrusted]),/integrity/);
  const setup = select([spec('1.6.12')]).setup;
  assert.equal(setup.url,'https://github.com/yj-yu/koreaworld-rpg/releases/download/pc-v1.6.12/' + filename('1.6.12'));
  let calls = 0;
  const checkFeed = async (url,init) => {
    assert.equal(url,'https://api.github.com/repos/yj-yu/koreaworld-rpg/releases?per_page=10');
    if (++calls === 2) {
      assert.equal(init.headers['If-None-Match'],'W/"desktop"');
      return new Response(null,{status:304});
    }
    assert.ok(!init.headers['If-None-Match']);
    return json([spec(calls === 1 ? '1.6.12' : '1.6.13')]);
  };
  await check(checkFeed,options,ok,true,10);
  assert.deepEqual(await check(checkFeed,options,ok,true,100),{version:'1.6.12'});
  assert.equal(calls,1);
  assert.deepEqual(await check(checkFeed,options,ok,true,10+interval),{version:'1.6.12'});
  assert.equal((await check(checkFeed,options,ok,false,11+interval)).setup.name,filename('1.6.13'));
  await assert.rejects(check(()=>new Response('x',{headers:{'content-length':3000000}}),options,ok,false),/network/);
  const redirected = [];
  const request = releaseRequest((url,init) => {
    assert.equal(init.redirect,'manual');
    assert.equal(init.credentials,'omit');
    redirected.push(url);
    return url === setup.url ? Response.redirect('https://release-assets.githubusercontent.com/file') : new Response('ok');
  });
  await request(setup.url,{});
  await request(setup.url,{});
  assert.equal(redirected.length,3);
  for (const url of ['http://objects.githubusercontent.com/a','https://objects.githubusercontent.com.example.invalid/a']) {
    await assert.rejects(releaseRequest(()=>Response.redirect(url))(setup.url,{}),/network/);
  }
  console.log('[PASS] Stable versions, platform, trusted assets, redirect reuse, cache hints, ETag and manual refresh');

  const original = createHash('shake256',{outputLength:2*1024*1024}).update('old setup').digest();
  const target = Buffer.concat([Buffer.from('new header'),original.subarray(0,1200000),Buffer.from('insert'),original.subarray(1200000)]);
  const seed = path.join(downloads,filename(options.current));
  const newerSetup = path.join(root,filename('1.6.12'));
  await fs.writeFile(seed,original);
  await fs.writeFile(newerSetup,target);
  execFileSync(process.execPath,[fileURLToPath(new URL('../apps/desktop/update-blocks.js',import.meta.url)),newerSetup]);
  const map = await fs.readFile(newerSetup+'.blocks.json');
  const listing = release('1.6.12',[asset(filename('1.6.12'),target),asset(filename('1.6.12')+'.blocks.json',map)]);
  const update = select([listing]), next = JSON.parse(map);
  assert.ok(validIndex(next,update.setup));
  assert.ok(!validIndex({...next,blocks:[[target.length,sha(target)]]},update.setup));
  assert.ok(!validIndex({...next,sha256:sha(original)},update.setup));
  for (const data of [original,target,Buffer.alloc(16*1024-1),Buffer.alloc(128*1024+16*1024)]) {
    const input = path.join(root,'sample');
    await fs.writeFile(input,data);
    const idx = await indexFile(input);
    let start = 0;
    for (const [length,hash] of idx.blocks) {
      assert.equal(hash,sha(data.subarray(start,start+length)));
      start += length;
    }
    assert.equal(start,data.length);
  }
  assert.deepEqual(ranges({blocks:[[1,'a']]},{blocks:Array.from({length:100},(_,i)=>[1,i%2?'a':'b'])}),[]);
  const plan = await prepare(()=>new Response(map),options,update,ok);
  assert.equal(plan.source,seed);
  assert.ok(plan.reuse > target.length * 0.75);
  assert.equal(plan.receive+plan.reuse,target.length);
  assert.equal((await prepare(()=>new Response('{}'),options,update,ok)).receive,target.length);
  let received = 0;
  const remote = (url,init) => {
    if (url === update.index.url) return new Response(map);
    assert.equal(url,update.setup.url);
    const [a,b] = init.headers.Range.slice(6).split('-').map(Number);
    received += b+1-a;
    return new Response(target.subarray(a,b+1),{status:206,headers:{'content-range':'bytes '+a+'-'+b+'/'+target.length}});
  };
  const pause = new AbortController();
  await assert.rejects(download(remote,file,update.setup,pause.signal,n=>{
    if (n>700000) pause.abort();
  },plan),{name:'AbortError'});
  assert.equal(await savedBytes(file),0);
  const resume = await prepare(remote,options,update,ok);
  assert.ok(resume.offset>700000);
  assert.equal(resume.receive+received,plan.receive);
  await assert.rejects(download(()=>new Response(target),file,update.setup,ok,()=>{},resume),/range/);
  const full = await prepare(remote,options,update,ok,false);
  assert.equal(full.receive,target.length);
  await download(remote,file,update.setup,ok,()=>{},resume);
  assert.equal(received,plan.receive);
  assert.equal(await sha256(file),sha(target));
  assert.equal(await sha256(seed),sha(original));
  assert.ok((await prepare(remote,options,update,ok)).ready);
  await fs.rename(file,plan.part);
  await fs.writeFile(plan.part,Buffer.alloc(target.length));
  await assert.rejects(download(remote,file,update.setup,ok,()=>{},plan),/integrity/);
  assert.equal(await savedBytes(file),0);
  assert.equal(await savedBytes(plan.part),0);
  await assert.rejects(download(()=>new Response('oops',{status:206,headers:{'content-range':'bytes 1-4/50'}}),
    file,update.setup,ok,()=>{},plan),/network/);
  const old = path.join(dir,filename('1.6.8')), keep = path.join(dir,filename(options.current));
  await fs.copyFile(seed,keep);
  await fs.writeFile(old,'earlier');
  await fs.writeFile(path.join(dir,'notes.txt'),'keep');
  await tidy(options,plan.part);
  assert.equal(await savedBytes(old),0);
  assert.ok(await savedBytes(keep));
  assert.equal(await fs.readFile(path.join(dir,'notes.txt'),'utf8'),'keep');
  console.log('[PASS] Build index, shifted blocks, interruption, resume, full cost fallback, trusted final file and cleanup');

  for (const ko of [true,false]) {
    let quit = 0, opened = 0, choice = 0, last, count = 0;
    const progress = [];
    const window = { isDestroyed:()=>false, setProgressBar:n=>progress.push(n) };
    const app = {
      getVersion:()=>options.current, getPath:name=>name==='userData'?root:downloads,
      requestSingleInstanceLock:()=>true, hasSingleInstanceLock:()=>false, releaseSingleInstanceLock(){},
      quit(){quit++;},
    };
    const dialog = { async showMessageBox(w,config) {
      assert.equal(w,window);
      assert.equal(/[가-힣]/.test(JSON.stringify(config)),ko);
      assert.equal(config.cancelId,config.buttons.length-1);
      last=config;return {response:choice};
    } };
    const shell = { async openPath(name){assert.equal(name,file);opened++;return '';} };
    const updates = desktopUpdates({ app,dialog,shell,game:()=>window,ko,changed(){},platform:'win32',arch:'x64',
      request:(url,init)=>url.startsWith('https://api.github.com/') ? (count++,json([listing])) : remote(url,init) });
    const click = ()=>updates.menu[0].click();
    updates.recording(true);
    await click();
    assert.equal(count,0);
    updates.recording(false);
    choice = 1;
    await click();
    assert.equal(await savedBytes(file),0);
    choice = 0;
    await click();
    assert.ok(await verified(file,update.setup,ok));
    assert.equal(progress.at(-1),-1);
    assert.equal(quit+opened,0);
    assert.ok(last.detail.includes('MB'));
    choice=2;
    await click();
    assert.equal(quit+opened,0);
    choice=0;
    await click();
    assert.equal(opened,1);
    assert.equal(quit,1);
    updates.close();
    await fs.unlink(file);
  }
  console.log('[PASS] Korean and English menu, recording priority, explicit consent and verified setup handoff');

  // Only the indexed universal ZIP has priority over the traditional DMG.
  // A Mac user opens the verified file in Finder to move the app by hand.
  const zipName = v => installerName(v,'darwin','arm64','zip');
  const zip = zipName('1.6.18');
  const macRelease = () => releaseFor([mac],'1.6.9','darwin','arm64');
  mac.assets.push(asset(zip,target));
  assert.ok(macRelease().setup.name.endsWith('.dmg'));
  mac.assets.push(asset(zip+'.blocks.json',map));
  assert.equal(macRelease().setup.name,zip);
  const oldZip = path.join(downloads,zipName('1.6.9'));
  await fs.copyFile(seed,oldZip);
  const zipPlan = await prepare(()=>new Response(map),{...options,platform:'darwin',arch:'arm64'},macRelease(),ok);
  assert.equal(zipPlan.source,oldZip);
  assert.equal(zipPlan.receive,plan.receive);
  await fs.writeFile(zipPlan.file,target);
  for (const ko of [true,false]) {
    const w = { isDestroyed:()=>false };
    let reveal = 0, choice = 1;
    const updates = desktopUpdates({ ko, platform:'darwin', arch:'arm64', changed(){}, game:()=>w,
      app:{ getPath:n=>n==='userData'?root:downloads, getVersion:()=>options.current, hasSingleInstanceLock:()=>true },
      request:()=>json([mac]), shell:{showItemInFolder:f=>{assert.equal(f,zipPlan.file);reveal++;}},
      dialog:{ showMessageBox:async (_,spec)=>{
        assert.match(spec.detail,/Finder/);
        assert.equal(/[가-힣]/.test(spec.detail),ko);
        return { response:choice };
      } },
    });
    await updates.menu[0].click();
    assert.equal(reveal,0);
    choice=0;
    await updates.menu[0].click();
    assert.equal(reveal,1);
    updates.close();
  }
  console.log('[PASS] Mac indexed ZIP priority, DMG fallback, ZIP reuse and explicit Finder handoff');
} finally {
  await fs.rm(root,{recursive:true,force:true});
}
