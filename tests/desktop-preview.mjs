// node tests/desktop-preview.mjs
// One installed file, a duplicate path, a new entry page and an optional region.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import cache from '../apps/desktop/files.js';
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
  const list = (version,entry) => [
    'build\t'+version,'pack\tbase\t1\t기본\tBase','pack\tseoul\t1\t서울\tSeoul','pack\tnorth\t0\t북부\tNorth',
    file('index.html',entry),file('world.json',body),file('twice.json',body,1),file('another.glb',version,2),''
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
  // An update removed old code, a table and a Seoul map cell from the
  // installed game. Recover only those files and reuse the installed model.
  const kit=join(dir,'for later'), home=join(dir,'a later player');
  const code='export const food="만두";', art='geometry';
  const cell=Buffer.from([0, 128, 254, 255, 0, 22]), map='korea/sg_-1_0.bin';
  const extended=(v,entry)=>list(v,entry).trimEnd()+'\n'+[
    file('food.js',code),file('city.glb',art,1),file(map,cell,1),file('korea/sg_0_5.bin','north',2),''
  ].join('\n');
  fs.writeFileSync(old,extended('official','before'));
  fs.writeFileSync(join(dist,'app-files.txt'),extended('trial1',html));
  fs.writeFileSync(join(dist,'food.js'),code);
  fs.mkdirSync(join(dist,'korea'));
  fs.writeFileSync(join(dist,map),cell);
  const built=buildPreview(old,kit,{dist,revision:'c'.repeat(40),withCode:true});
  assert.equal(built.reserved,3,'one table, one script and one Seoul cell');
  const prepare=()=>setup.prepare({...setupArgs,home,kit});
  assert.throws(prepare,/Finish Base/,'models are still required');
  const from=store(join(home,'KO-OP','game'),cache.digest(art));
  fs.mkdirSync(dirname(from),{recursive:true});
  fs.writeFileSync(from,art);
  const indexPath=join(kit,'reserve.json'), index=JSON.parse(fs.readFileSync(indexPath,'utf8'));
  assert.deepEqual(Object.keys(index).sort(),[key,cache.digest(code),cache.digest(cell)].sort());
  const overwrite=range=>fs.writeFileSync(indexPath,JSON.stringify({...index,[cache.digest(code)]:range}));
  overwrite([-1,20]);
  assert.throws(prepare,/Invalid reserve range/);
  overwrite(index[key]);
  assert.throws(prepare,/Invalid reserve file/);
  assert.deepEqual(fs.readdirSync(join(home,'KO-OP Preview','trial1')),[]);
  overwrite(index[cache.digest(code)]);
  const restored=prepare();
  assert.equal(restored.changed,4);
  assert.equal(restored.reused+restored.copied,1);
  for (const data of [body,code,html,art])
    assert.equal(fs.readFileSync(store(join(restored.folder,'game'),cache.digest(data)),'utf8'),data);
  assert.deepEqual(fs.readFileSync(store(join(restored.folder,'game'),cache.digest(cell))),cell);
  assert.ok(prepare().ready);
  console.log('[PASS] Desktop preview, small delta, offline reuse, separate profiles and recovery');
} finally {
  fs.rmSync(dir,{recursive:true,force:true});
}
