// Compare two inventories of the *same* game. This is a playback guide,
// never a reason to omit mandatory tests. No git, build or network access.
import { existsSync,readFileSync } from 'node:fs';
import { join,resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { inspect } from './coverage.mjs';
import { assets,assetChanges,siteChanges } from './asset-index.mjs';
import { storageChanges,storageIndex } from './storage-index.mjs';

const handles={
  movement:['test:pc-motion','test:pc-flight','test:pc-vehicles'],
  people:['test:pc-wardrobe','test:pc-expression','test:pc-closure','test:pc-outfit'],
  citizens:['test:pc-city','test:pc-minds','test:pc-trip'],
  save:['test:clients','pc:slot:check'],
  rendering:['test:pc-windows','test:pc-layers'],
  world:['test:pc-scenery','test:pc-world']
};

export function impact(before,after) {
  function indexed(data) {
    if (data?.format!==1 || !Array.isArray(data.rows)) throw Error('Expected a KO-OP source inventory');
    const byPath=new Map();
    for(const row of data.rows) {
      if (typeof row?.file!=='string' || !/^(?:public|src)\/[\w./-]+\.m?js$/.test(row.file) ||
          row.file.includes('..') || byPath.has(row.file) || !/^[a-f0-9]{64}$/.test(row.sha256) ||
          ![row.imports,row.reachableFrom,row.phases??[],row.requestedBy??[]].every(a=>Array.isArray(a) && a.every(k=>typeof k==='string')))
        throw Error('Invalid source inventory row');
      byPath.set(row.file,row);
    }
    return byPath;
  }
  const old=indexed(before),now=indexed(after);
  const dependents=new Map(),touched=new Set(),phases=new Set(),clients=new Set();
  const link=(dependency,caller)=>{
    if (!dependents.has(dependency)) dependents.set(dependency,new Set());
    dependents.get(dependency).add(caller);
  };
  const files=[...new Set([...old.keys(),...now.keys()])].sort();
  const changes=[];
  for (const name of files) {
    const a=old.get(name),b=now.get(name);
    for(const row of [a,b]) if (row) {
      for(const path of row.imports) link(path,name);
      for(const parent of row.requestedBy??[]) if (old.has(parent)||now.has(parent)) link(name,parent);
    }
    if (a?.sha256===b?.sha256) continue;
    changes.push({file:name,change:!a?'added':!b?'removed':'modified',group:(b??a).group,
      offline:!!(a?.offline || b?.offline),observed:!!a?.observed,
      previous:a?.phases??[],computed:!!(a?.dynamic || b?.dynamic)});
    touched.add(name);
  }
  // Follow removals through the old graph too. A visited set is essential
  // for cycle members and for shared modules with a large fan-out.
  const data=assetChanges(before.assets,after.assets);
  const sites=siteChanges(before.assets,after.assets,data)??null;
  for (const change of data??[]) {
    for (const name of change.requestedBy) if (old.has(name)||now.has(name)) touched.add(name);
    for (const phase of change.previous) phases.add(phase);
  }
  for (const name of touched) {
    for (const row of [old.get(name),now.get(name)]) if (row) {
      for (const client of row.reachableFrom) clients.add(client);
    }
    for(const phase of old.get(name)?.phases??[]) phases.add(phase);
    for(const user of dependents.get(name)??[]) touched.add(user);
  }
  const commands=new Set();
  const filesLike=re=>data?.some(c=>re.test(c.file));
  const northern=filesLike(/^public\/north\//) || changes.some(c=>/^public\/app-ext\/(?:north-|pyongyang\.|crossing\.|heritage\.)/.test(c.file)
    || c.file==='src/region-travel.js' || [...c.previous,...(now.get(c.file)?.phases??[])]
      .some(p=>['pyongyang','venues','districts','heritage'].includes(p)));
  const stops=/^(?:src\/(?:props\/(?:bus-stops|streetlight[s-]|shelter)|sign-glyphs)|public\/(?:busb\/|data\/(?:traffic-meta|bus-boards)\.|props-ext\/(?:bus-boards|korea-stops)\.|app-ext\/guide-signs\.))/;
  if (filesLike(stops) || changes.some(c=>stops.test(c.file)))
    commands.add('test:pc-stops -- --sanitize --art --visit');
  // A new trace replaces the baseline. Finish the comparison before that.
  if (sites?.rows.length) {
    commands.add('pc:sync -- --target unreal');
    commands.add('pc:art:check -- --all');
    if (sites.rows.some(r=>r.change!=='removed')) commands.add('pc:art:check -- --visit');
  }
  if (changes.length || data?.length)
    commands.add(northern?'pc:source:check -- --profile ultra --trace --atlas':'pc:source:check -- --trace');
  if (changes.some(c=>c.offline) || data?.some(c=>c.offline)) commands.add('test:clients');
  if (data?.length) commands.add('pc:sync -- --check');
  if (filesLike(/^public\/data\/(npc|citizens)\//)) {
    commands.add('test:pc-city');
    commands.add('test:pc-minds');
  }
  if (filesLike(/^public\/(models\/citizens\/|avatar-assets\/|data\/avatar-)/))
    commands.add('test:pc-wardrobe');
  if (filesLike(/^public\/(north\/|chunks\/|korea\/|models\/|data\/landmarks-)|^data\//))
    commands.add('test:pc-world');
  if (filesLike(/^public\/north\//)) {
    commands.add('test:pc-districts');
    commands.add('test:pc-district-paint');
  }
  if (filesLike(/^public\/(rail\/|metro\/|models\/(fleet|traffic)-|data\/(subway|fleet|traffic))|^data\/(ngii|roads)\//))
    commands.add('test:pc-vehicles');
  const station=/^(?:public\/(?:metro\/|data\/subway)|src\/subway(?:\/|[.-]))/;
  if (filesLike(station) || changes.some(c=>station.test(c.file)))
    commands.add('test:pc-scenes -- --sanitize --ride');
  if (changes.some(c=>c.group==='mobility')) {
    for (const name of ['test:pc-motion','test:pc-vehicles','test:pc-city']) commands.add(name);
  }
  // A late loaded wallet, store or fare calculation can affect what the
  // player takes back from another client even without an offline import.
  if ([...touched].some(f=>/^public\/(?:phone|interact|economy|gov|god|quests|avatar)\//.test(f)) ||
      changes.some(c=>c.previous.some(p=>['jobs','metro','purchase','phone','residents'].includes(p)))) {
    commands.add('pc:slot:check -- --motion');
  }
  for(const name of clients) if (Object.hasOwn(handles,name)) for(const command of handles[name]) commands.add(command);
  const storage=storageChanges(before.storage,after.storage);
  // A computed key can change without changing the number of storage
  // calls. Retest edits, including deleted helpers in the old graph.
  const computedIndex=data=>{
    const index=new Map();
    for (const {file,unresolved} of data?.computed??[]) {
      if ((file!=='index.html' && !old.has(file) && !now.has(file)) || index.has(file) ||
          !Number.isSafeInteger(unresolved) || unresolved<1) throw Error('Invalid computed storage row');
      index.set(file,unresolved);
    }
    return index;
  };
  const a=computedIndex(before.storage),b=computedIndex(after.storage);
  const computedStorage=[];
  for (const file of new Set([...a.keys(),...b.keys()])) {
    const from=a.get(file)??0,to=b.get(file)??0;
    if (from!==to || touched.has(file)) computedStorage.push({file,from,to});
  }
  if (storage.length || computedStorage.length) {
    commands.add('pc:coverage -- --check-storage');
    commands.add('pc:slot:check -- --motion');
  }
  return {changes,assetChanges:data??null,sites,storage,computedStorage,affected:touched.size,adapters:[...clients].sort(),phases:[...phases].sort(),
    extraPlayback:changes.filter(row=>!row.previous.length || row.computed).map(row=>row.file),
    commands:[...commands]};
}

export function compare(root,argv) {
  const {values}=parseArgs({args:argv,options:{from:{type:'string'},json:{type:'boolean'}}});
  const previous=values.from??join(root,'out/pc-coverage/trace.json');
  if (!existsSync(previous)) throw Error('먼저 원본 검사 실행 / Run npm run pc:source:check -- --trace first');
  const then=JSON.parse(readFileSync(previous,'utf8'));
  const now=inspect(root);
  if (then.assets) now.assets=assets(root);
  now.storage=storageIndex(root,now.rows.map(r=>r.file));
  const result=impact(then,now);
  if (values.json) return console.log(JSON.stringify(result));
  console.table(result.changes);
  if (!result.assetChanges) {
    console.log('이전 기록에 에셋이 없습니다. 새 기준을 만드세요. / No prior asset inventory. Record a new baseline.');
  } else {
    console.log('데이터와 에셋 변경 수 / Changed game inputs',result.assetChanges.length);
    if (result.assetChanges.length) console.table(result.assetChanges.slice(0,40));
    if (result.assetChanges.length>40) console.log('전체 목록 / Full list with --json');
  }
  if (result.sites) {
    if (!result.sites.placementsCompared)
      console.log('이전 기록은 파일 변경만 비교 가능 / Prior trace supports file changes only');
    console.log('변경된 장소 수 / Changed landmarks',result.sites.rows.length);
    if (result.sites.rows.length) console.table(result.sites.rows.slice(0,40));
  }
  if (result.storage.length) console.table(result.storage);
  if (result.computedStorage.length) {
    console.log('계산되는 저장 이름을 다시 확인 / Recheck computed storage keys');
    console.table(result.computedStorage);
  }
  console.log('변경과 참조 파일 / Changed and dependent modules',result.affected);
  console.log('PC 경로 / Adapter paths',result.adapters);
  console.log('지난 실행에서 관측한 단계 / Previously active in',result.phases);
  console.log('직접 재생할 원본 / Exercise separately',result.extraPlayback);
  if (values.from && result.sites?.rows.length)
    console.log('장소 방문에도 같은 --from 경로 사용 / Pass the same --from path when visiting changed sites');
  for(const name of result.commands) console.log('npm run '+name);
  console.log('요청 기록은 실제 표시와 다를 수 있습니다. / Verify the actual render and any unobserved loads.');
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url)
  compare(process.cwd(),process.argv.slice(2));
