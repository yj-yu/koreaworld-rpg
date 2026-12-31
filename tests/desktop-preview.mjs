// node tests/desktop-preview.mjs
// One installed file, a duplicate path, a new entry page and an optional region.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import cache from '../apps/desktop/files.js';
import { desktopFiles } from '../apps/desktop/play.js';
import { buildPreview } from '../tools/pc/desktop-preview.mjs';
import setup from '../tools/pc/preview/prepare.cjs';

const dir = fs.mkdtempSync(join(tmpdir(),'KO-OP preview '));
try {
  const old = join(dir,'app-files.txt'), dist = join(dir,'dist'), out = join(dir,'test kit');
  const data = join(dir,'private profile'), live = join(data,'KO-OP','game');
  const profile = join(data,'KO-OP Preview','trial1'), game = join(profile,'game');
  const body = 'already on disk', html = 'first view', key = cache.digest(body);
  const store = (g,h) => join(g,'store',h.slice(0,2),h);
  const file = (name,s,pack=0) => ['file',name,cache.digest(s),Buffer.byteLength(s),pack].join('\t');
  const large=Buffer.alloc(1024*1024+37,23);
  const list = (version,entry) => [
    'build\t'+version,'pack\tbase\t1\t기본\tBase','pack\tseoul\t1\t서울\tSeoul','pack\tnorth\t0\t북부\tNorth',
    file('index.html',entry),file('world.json',body),file('twice.json',body,1),file('another.glb',version,2),
    file('korea/demo.bin',large,2),file('other.bin',large,2),''
  ].join('\n');
  fs.mkdirSync(dist);
  fs.mkdirSync(join(live,'store',key.slice(0,2)),{recursive:true});
  fs.writeFileSync(join(live,'my-save'),'unchanged');
  fs.writeFileSync(old,list('official','before'));
  fs.writeFileSync(join(live,'list.txt'),fs.readFileSync(old));
  fs.writeFileSync(join(dist,'app-files.txt'),list('trial1',html));
  const make=() => buildPreview(old,out,{ dist,revision:'a'.repeat(40) });
  fs.writeFileSync(join(dist,'index.html'),'wrong');
  assert.throws(make,/Rebuild/);
  assert.ok(!fs.existsSync(out));
  fs.writeFileSync(join(dist,'index.html'),html);
  assert.deepEqual(make(),{ from:'official',to:'trial1',reused:1,changed:1,bytes:html.length });
  assert.deepEqual(fs.readdirSync(join(out,'patch')),[cache.digest(html)]);
  assert.throws(make,/EEXIST/);
  // The earlier release stored the same content only in an optional
  // region. Pack it once, even though two paths in Seoul refer to it.
  const early=join(dir,'earlier.txt'), both=join(dir,'two releases');
  fs.writeFileSync(early,list('earlier','first')
    .replace(file('world.json',body),file('world.json',body,2))
    .replace(file('twice.json',body,1),file('twice.json',body,2)));
  fs.writeFileSync(join(dist,'twice.json'),body);
  assert.deepEqual(buildPreview(old,both,{dist,revision:'b'.repeat(40),others:[early,old]}),
    {from:'official, earlier',to:'trial1',reused:0,changed:2,bytes:html.length+body.length});
  assert.match(fs.readFileSync(join(both,'README.txt'),'utf8'),/official, earlier/);
  assert.deepEqual(fs.readdirSync(join(both,'patch')).sort(),[key,cache.digest(html)].sort());
  for (const name of ['Start.cmd','Start.command']) {
    const script=fs.readFileSync(join(out,name),'utf8');
    assert.match(script,/--user-data-dir=.*KO-OP Preview[\\/]trial1/);
    assert.match(script,/https:\/\/koop-preview\.invalid\/\?server=off/);
    assert.doesNotMatch(script,/@BUILD@|@VERSION@/);
  }
  const setupArgs = { home:data, kit:out, build:'trial1', parse:cache.parse, digest:cache.digest };
  const stage = () => setup.prepare(setupArgs);
  assert.throws(() => setup.prepare({...setupArgs,build:'../KO-OP'}));
  assert.throws(stage,/Finish Base/);
  assert.ok(!fs.existsSync(game));
  fs.writeFileSync(store(live,key),'x'.repeat(body.length));
  assert.throws(stage,/Invalid game file/);
  assert.deepEqual(fs.readdirSync(profile),[]);
  fs.writeFileSync(store(live,key),body);
  const start = spawnSync(process.execPath,[join(out,'prepare.cjs'),data,'trial1'],{encoding:'utf8'});
  assert.equal(start.status,0,start.stderr);
  assert.ok(stage().ready);
  assert.deepEqual(JSON.parse(fs.readFileSync(join(game,'packs.json'))),['base','seoul']);
  assert.equal(fs.readFileSync(join(live,'list.txt'),'utf8'),fs.readFileSync(old,'utf8'));
  assert.equal(fs.readFileSync(join(live,'my-save'),'utf8'),'unchanged');
  assert.ok(!fs.existsSync(join(game,'my-save')));
  assert.equal(fs.readdirSync(join(live,'store')).length,1);
  // Replacing a cache file in one game should leave the other playable.
  fs.unlinkSync(store(live,key));
  const base='https://koop-preview.invalid/';
  const play=cache.createFiles({ dir:game,base,get:async()=>{ throw Error('offline'); } });
  await play.ready;
  assert.equal((await play.home()).build,'trial1');
  for (const name of ['world.json','twice.json'])
    assert.equal((await play.answer(base+name)).bytes.toString(),body);
  // A fixed preview may read additional places as they are visited.
  // Do not select a pack, copy a region, or trust bytes just by length.
  const ext=cache.digest(large), cachePath=store(live,ext);
  let remote=0;
  const request=async()=>{ remote++; return {status:404,bytes:Buffer.alloc(0)}; };
  const preview=desktopFiles({dir:game,base,request});
  preview.prime();
  assert.equal((await preview.answer(base+'?server=off',true)).bytes.toString(),html);
  await preview.files.ready;
  const tile=()=>preview.answer(base+'korea/demo.bin?v='+ext.slice(0,10));
  assert.equal((await tile()).status,404);
  fs.mkdirSync(dirname(cachePath),{recursive:true});
  fs.writeFileSync(cachePath,Buffer.alloc(large.length));
  assert.equal((await tile()).status,404);
  fs.writeFileSync(cachePath,large);
  const [a,b]=await Promise.all([tile(),preview.answer(base+'other.bin')]);
  assert.deepEqual(a.bytes,large);
  assert.equal(a.bytes,b.bytes,'one read per content key');
  assert.equal(b.name,'other.bin');
  assert.equal(await preview.answer(base+'other.bin?v=ffffffffff'),null);
  assert.equal(await preview.answer(base+'my-save'),null);
  assert.equal(remote,0,'no network check, including navigation');
  assert.ok(!fs.existsSync(store(game,ext)));
  assert.equal(preview.files.state().packs[2].want,false);
  assert.equal(preview.files.state().packs[2].haveFiles,0);
  // The ordinary game still checks the live version. Neither its
  // catalog nor its local selection is changed by the test window.
  const publicBase='https://example.org/';
  const regular=desktopFiles({dir:game,base:publicBase,request});
  await regular.files.ready;
  assert.equal((await regular.answer(publicBase+'other.bin')).status,404);
  assert.equal(remote,1);
  fs.unlinkSync(cachePath);
  assert.equal((await tile()).bytes,a.bytes,'re-use the bounded memory entry');
  assert.equal(fs.readFileSync(join(live,'my-save'),'utf8'),'unchanged');
  assert.deepEqual(JSON.parse(fs.readFileSync(join(game,'packs.json'))),['base','seoul']);
  const legacy=store(join(data,'koop-desktop','game'),cache.digest('trial1'));
  fs.mkdirSync(dirname(legacy),{recursive:true});
  fs.writeFileSync(legacy,'trial1');
  assert.equal((await preview.answer(base+'another.glb')).bytes.toString(),'trial1');

  // The offline launcher never downloads. The other launcher fetches only
  // missing map data for this exact commit. Publish the whole city or none.
  {
    const base=join(dir,'old map'), dist=join(dir,'updated map'), kit=join(dir,'repair kit');
    const revision='e'.repeat(40), home=join(dir,'online'), build='walk';
    const cell='chunks/c_-2_8.bin', props='data/arch-inst/-2_8.bin', hlod='chunks/hlod.bin';
    const raw=Buffer.alloc(20); raw.write('SEOU');
    const packed=Buffer.from(raw); packed.write('SEO3');
    const arch=Buffer.from([7,8,9]), far=Buffer.from([1,0]);
    const catalog=(v,entry)=>['build\t'+v,'pack\tbase\t1\t기본\tBase','pack\tseoul\t1\t서울\tSeoul',
      file('index.html',entry),file(cell,packed,1),file(props,arch,1),file(hlod,far,1),''].join('\n');
    fs.mkdirSync(join(dist,'chunks'),{recursive:true});
    fs.writeFileSync(base,catalog('former','old'));
    fs.writeFileSync(join(dist,'app-files.txt'),catalog(build,html));
    fs.writeFileSync(join(dist,'index.html'),html);
    fs.writeFileSync(join(dist,hlod),far);
    buildPreview(base,kit,{dist,revision,withCode:true});
    for (const ext of ['cmd','command']) {
      assert.doesNotMatch(fs.readFileSync(join(kit,'Start.'+ext),'utf8'),/--repair-map|@REPAIR@/);
      const online=fs.readFileSync(join(kit,'Repair-Map-Online.'+ext),'utf8');
      assert.match(online,/"walk" --repair-map/);
      assert.match(online,/NODE_USE_ENV_PROXY/);
      assert.doesNotMatch(online,/@REPAIR@/);
      assert.ok(!fs.existsSync(join(out,'Repair-Map-Online.'+ext)));
    }
    const {recoverMap}=await import(pathToFileURL(join(kit,'map-repair.mjs')));
    const install=repair=>setup.prepare({...setupArgs,home,kit,build,repair});
    assert.throws(()=>install(),/Repair-Map-Online/);
    const prefix='https://raw.githubusercontent.com/yj-yu/koreaworld-rpg/'+revision+'/public/';
    let requests=0;
    const restore=(get)=>install(files=>recoverMap(files,get));
    for (const path of ['index.html','chunks/../c_-1_3.bin',cell+'?x','data/arch-inst/2_3.bin.js']) {
      await assert.rejects(recoverMap([{path:cell,size:20},{path,size:10}],()=>requests++),/Finish Base/);
    }
    for (const files of [Array(1025).fill({path:cell,size:12}),
      Array(129).fill({path:props,size:128*1024}),[{path:cell,size:128*1024+1}]])
      await assert.rejects(recoverMap(files,()=>requests++),/Finish Base/);
    assert.equal(requests,0);
    await assert.rejects(restore(()=>Promise.reject(Error('unavailable'))),/Check access/);
    await assert.rejects(restore(()=>new Response(null,{status:404})),/HTTP 404/);
    await assert.rejects(restore(()=>new Response(Buffer.alloc(128*1024+1))),/size limit/);
    await assert.rejects(restore(url=>new Response(url.endsWith(cell)?raw:Buffer.from([7,8,0]))),/Invalid map/);
    assert.deepEqual(fs.readdirSync(join(home,'KO-OP Preview',build)),[]);
    const ready=await restore((url,opts)=>{
      assert.equal(opts.redirect,'error');
      assert.equal(opts.credentials,'omit');
      assert.ok(url===prefix+cell || url===prefix+props);
      requests++;
      return new Response(url===prefix+cell?raw:arch);
    });
    assert.equal(requests,2);
    for (const bytes of [packed,arch,far])
      assert.deepEqual(fs.readFileSync(store(join(ready.folder,'game'),cache.digest(bytes))),bytes);
    assert.ok(install(()=>assert.fail('ready snapshots stay offline')).ready);
  }

  // A new public build can retire a required tile after a kit ships.
  // Only a complete snapshot under this account can fill the gap.
  {
    const kit=join(dir,'second kit'), home=join(dir,'second profile');
    const past=join(home,'KO-OP Preview','past'), city=join(past,'game');
    fs.writeFileSync(join(dist,'app-files.txt'),list('next',html));
    buildPreview(old,kit,{dist,revision:'b'.repeat(40)});
    const install=()=>setup.prepare({...setupArgs,home,kit,build:'next'});
    const candidate=store(city,key);
    fs.mkdirSync(dirname(candidate),{recursive:true});
    fs.writeFileSync(candidate,body);
    assert.throws(install,/Finish Base/,'a staging directory is not an installation');
    fs.writeFileSync(join(city,'list.txt'),list('past','older'));
    fs.writeFileSync(join(past,'my-save'),body);
    fs.writeFileSync(candidate,'x'.repeat(body.length));
    assert.throws(install,/Finish Base/,'same name and size do not identify the bytes');
    fs.unlinkSync(candidate);
    if (process.platform!=='win32') {
      fs.symlinkSync(join(past,'my-save'),candidate);
      assert.throws(install,/Finish Base/,'never follow a link to profile data');
      fs.unlinkSync(candidate);
      fs.rmdirSync(dirname(candidate));
      fs.writeFileSync(join(past,key),body);
      fs.symlinkSync(past,dirname(candidate),'dir');
      assert.throws(install,/Finish Base/,'never follow a linked directory');
      fs.unlinkSync(dirname(candidate));
      fs.mkdirSync(dirname(candidate));
    }
    fs.writeFileSync(candidate,body);
    const duplicate=store(city,cache.digest(html));
    fs.mkdirSync(dirname(duplicate),{recursive:true});
    fs.writeFileSync(duplicate,html);
    const result=install();
    assert.equal(result.reused+result.copied,2,'also reuse a matching version of a supplied file');
    assert.equal(result.changed,0);
    assert.ok(!fs.existsSync(join(result.folder,'my-save')));
    fs.unlinkSync(candidate);
    fs.unlinkSync(duplicate);
    assert.equal(fs.readFileSync(store(join(result.folder,'game'),cache.digest(html)),'utf8'),html);
    assert.equal(fs.readFileSync(store(join(result.folder,'game'),key),'utf8'),body);
    assert.ok(install().ready);
  }
  assert.ok(!fs.existsSync(store(game,cache.digest('trial1'))));
  console.log('[PASS] PC offline regional reads, version keys, coalescing, integrity and isolation');
  // An update removed old code, a table and a Seoul map cell from the
  // installed game. Recover only those files and reuse the installed model.
  const kit=join(dir,'for later'), home=join(dir,'a later player');
  const code='export const food="만두";', art='geometry';
  const cell=Buffer.from([0, 128, 254, 255, 0, 22]), map='korea/sg_-1_0.bin';
  const board='phone/transit/boards/1a.bin', departures=Buffer.from([2,15,46,233,12]);
  const extended=(v,entry)=>list(v,entry).trimEnd()+'\n'+[
    file(board,departures),file('phone/transit/boards/f.bin','regional',2),
    file('food.js',code),file('city.glb',art,1),file(map,cell,1),file('korea/sg_0_5.bin','north',2),''
  ].join('\n');
  fs.writeFileSync(old,extended('official','before'));
  fs.writeFileSync(join(dist,'app-files.txt'),extended('trial1',html));
  fs.writeFileSync(join(dist,'food.js'),code);
  fs.mkdirSync(join(dist,'korea'));
  fs.writeFileSync(join(dist,map),cell);
  fs.mkdirSync(dirname(join(dist,board)),{recursive:true});
  fs.writeFileSync(join(dist,board),departures);
  const built=buildPreview(old,kit,{dist,revision:'c'.repeat(40),withCode:true});
  assert.equal(built.reserved,4,'one table, one script, one Seoul cell and one installed timetable page');
  const prepare=()=>setup.prepare({...setupArgs,home,kit});
  assert.throws(prepare,/Finish Base/,'models are still required');
  const from=store(join(home,'KO-OP','game'),cache.digest(art));
  fs.mkdirSync(dirname(from),{recursive:true});
  fs.writeFileSync(from,art);
  const indexPath=join(kit,'reserve.json'), index=JSON.parse(fs.readFileSync(indexPath,'utf8'));
  assert.deepEqual(Object.keys(index).sort(),[key,cache.digest(code),cache.digest(cell),cache.digest(departures)].sort());
  const overwrite=range=>fs.writeFileSync(indexPath,JSON.stringify({...index,[cache.digest(code)]:range}));
  overwrite([-1,20]);
  assert.throws(prepare,/Invalid reserve range/);
  overwrite(index[key]);
  assert.throws(prepare,/Invalid reserve file/);
  assert.deepEqual(fs.readdirSync(join(home,'KO-OP Preview','trial1')),[]);
  overwrite(index[cache.digest(code)]);
  const restored=prepare();
  assert.equal(restored.changed,5);
  assert.equal(restored.reused+restored.copied,1);
  for (const data of [body,code,html,art])
    assert.equal(fs.readFileSync(store(join(restored.folder,'game'),cache.digest(data)),'utf8'),data);
  assert.deepEqual(fs.readFileSync(store(join(restored.folder,'game'),cache.digest(cell))),cell);
  assert.deepEqual(fs.readFileSync(store(join(restored.folder,'game'),cache.digest(departures))),departures);
  assert.ok(prepare().ready);

  // A regional module changed while the player still has the public
  // pack. It must be the preview's module, even before the map is present.
  const guide = 'export const port = 12', port = 'app-ext/regional/ports.js';
  const region = join(dir,'guide'), catalog = extended('trial2',html)+file(port,guide,2)+'\n';
  fs.writeFileSync(join(dist,'app-files.txt'),catalog);
  fs.mkdirSync(dirname(join(dist,port)),{recursive:true});
  fs.writeFileSync(join(dist,port),guide);
  const info = buildPreview(old,region,{dist,revision:'c'.repeat(40),withCode:true});
  assert.equal(info.changed,built.changed+1);
  const id = cache.digest(guide), script = join(region,'patch',id);
  const go = () => setup.prepare({...setupArgs,home,kit:region,build:'trial2'});
  fs.writeFileSync(script,guide.replace('12','13'));
  assert.throws(go,/Invalid game file/);
  fs.writeFileSync(script,guide);
  const site = join(go().folder,'game');
  assert.equal(fs.readFileSync(store(site,id),'utf8'),guide);
  assert.deepEqual(JSON.parse(fs.readFileSync(join(site,'packs.json'))),['base','seoul']);
  assert.ok(!fs.existsSync(store(site,cache.digest('north'))));
  assert.ok(!fs.existsSync(store(join(home,'KO-OP','game'),id)));
  assert.ok(go().ready);
  console.log('[PASS] Preview guide code travels without the optional map or any change to the installed packs');

  // Only one reference still has the table. It must fit the explicit
  // allowance once, even if two search pages share the same bytes.
  const table = 'ports in March', page = 'app-ext/regional/ports.json', same = 'trial3';
  const previous = join(dir,'other list'), delta = join(dir,'routes');
  const version = extended(same,html)+[file(page,table,2),file('copy.json',table,2),''].join('\n');
  fs.writeFileSync(previous,version);
  fs.writeFileSync(join(dist,'app-files.txt'),version);
  fs.writeFileSync(join(dist,page),table);
  fs.writeFileSync(join(dist,'another.glb'),same);
  const build = regionBytes => buildPreview(previous,delta,{
    dist,revision:'c'.repeat(40),withCode:true,others:[old],regionBytes
  });
  const needed = Buffer.byteLength(table)+Buffer.byteLength(same);
  assert.throws(()=>build(-1),/regional byte limit/);
  assert.throws(()=>build(needed-1),/Regional differences/);
  assert.ok(!fs.existsSync(delta),'reject an oversized kit before writing anything');
  assert.equal(build(needed).regional,needed);
  assert.ok(!fs.existsSync(join(delta,'patch',cache.digest(large))));
  const original = join(home,'KO-OP','game');
  const current = store(original,cache.digest(same)), broken = store(original,cache.digest(table));
  for (const f of [current,broken]) fs.mkdirSync(dirname(f),{recursive:true});
  fs.writeFileSync(current,same);
  fs.writeFileSync(broken,table.replace('March','April'));
  const startRegion = () => setup.prepare({...setupArgs,home,kit:delta,build:same});
  const backup = join(delta,'patch',cache.digest(table));
  fs.writeFileSync(backup,'bad');
  assert.throws(startRegion,/Invalid game file/);
  fs.writeFileSync(backup,table);
  const selected = join(startRegion().folder,'game');
  assert.deepEqual(JSON.parse(fs.readFileSync(join(selected,'packs.json'))),['base','seoul']);
  assert.ok(!fs.existsSync(store(selected,cache.digest(same))));
  assert.equal(fs.readFileSync(store(selected,cache.digest(table)),'utf8'),table);
  const player=desktopFiles({dir:selected,base,request}), calls=remote;
  await player.files.ready;
  assert.equal((await player.answer(base+page)).bytes.toString(),table);
  assert.equal((await player.answer(base+'another.glb')).bytes.toString(),same);
  assert.equal(remote,calls);
  assert.equal(fs.readFileSync(broken,'utf8'),table.replace('March','April'));
  assert.ok(startRegion().ready);
  console.log('[PASS] Regional changes fit the byte limit and still use intact public data offline');
  console.log('[PASS] Desktop preview, small delta, offline reuse, separate profiles and recovery');
} finally {
  fs.rmSync(dir,{recursive:true,force:true});
}
