// This is a local tester for a KO-OP development build. The normal game,
// its catalog, browser storage, model directory and save files stay separate.
// Start uses only local files. Only Repair-Map-Online opts into recovery.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { join } = path;
const { gunzipSync } = require('node:zlib');

function prepare({ home, kit, build, parse, digest, repair, report = () => {} }) {
  if (!home || !path.isAbsolute(home) || !/^[\w-]{1,32}$/.test(build)) throw Error('Expected profile parent and build');
  const text = fs.readFileSync(join(kit,'app-files.txt'),'utf8');
  const list = parse(text);
  if (list.build !== build) throw Error('Different builds. / 서로 다른 시험판입니다.');
  const folder = join(home,'KO-OP Preview',build);
  const game = join(folder,'game');
  const result = { folder, reused:0, changed:0, copied:0 };
  if (fs.existsSync(game)) {
    // Publish the complete snapshot by one directory rename. A normal
    // second launch does not walk or hash a whole city again.
    if (fs.readFileSync(join(game,'list.txt'),'utf8') !== text)
      throw Error('Unexpected preview folder. / 다른 버전의 체험판 폴더입니다.');
    return { ...result, ready:true };
  }
  const packs = ['base','seoul'];
  const files = new Map();
  const installs = ['KO-OP','koop-desktop'].map(n => join(home,n,'game','store')).filter(p => fs.existsSync(p));
  const patch = join(kit,'patch');
  const supplied = new Set(fs.existsSync(patch) ? fs.readdirSync(patch) : []);
  const valid = (file,hash,size) => {
    const info = fs.lstatSync(file,{throwIfNoEntry:false});
    return info?.isFile() && info.size === size && digest(fs.readFileSync(file)) === hash;
  };
  for (const f of list.files.values()) {
    if (!packs.includes(list.packs[f.pack].id)) {
      if (!supplied.has(f.hash)) continue;
      // The PC reader can serve matching optional data on demand.
      // Stage the patch only when neither public store has this version.
      if (!/\.m?js$/i.test(f.path) && installs.some(dir => {
        const file = join(dir,f.hash.slice(0,2),f.hash);
        try { return fs.existsSync(file) && valid(file,f.hash,f.size); }
        catch { return false; }
      })) continue;
    }
    files.set(f.hash,f);
  }
  // Only immutable, already downloaded game content is shared. Derive
  // every filename from a validated hash, never from a catalog path.
  const source = (hash) => {
    if (supplied.has(hash)) return join(patch,hash);
    for (const dir of installs) {
      const file = join(dir,hash.slice(0,2),hash);
      if (fs.existsSync(file)) return file;
    }
  };
  // An update can retire a public file before this kit's first launch.
  // Look in completed local snapshots for missing files and duplicates
  // of the patch. Never follow links or take paths from another catalog.
  let snapshots;
  function previous(hash,size) {
    if (!snapshots) {
      snapshots = [];
      const root = path.dirname(folder);
      try {
        for (const d of fs.readdirSync(root,{withFileTypes:true})) {
          if (!d.isDirectory() || d.name === build || !/^[\w-]{1,32}$/.test(d.name)) continue;
          const city = join(root,d.name,'game'), store = join(city,'store');
          try {
            if (fs.lstatSync(city).isDirectory() && fs.lstatSync(join(city,'list.txt')).isFile() &&
                fs.lstatSync(store).isDirectory()) snapshots.push(store);
          } catch { /* incomplete or removed */ }
        }
      } catch { /* no readable snapshots */ }
    }
    for (const store of snapshots) {
      const dir = join(store,hash.slice(0,2)), file = join(dir,hash);
      try {
        if (fs.lstatSync(dir,{throwIfNoEntry:false})?.isDirectory() && valid(file,hash,size)) return file;
      } catch { /* retired or absent in this build */ }
    }
  }
  // Read the optional index only on a cache miss. The catalog alone
  // supplies output paths, expected sizes and the content digest.
  let index, reserve, lengthOnDisk;
  function restore(hash,size) {
    const file = join(kit,'reserve.json');
    if (!index) {
      if (!fs.existsSync(file)) return;
      index = JSON.parse(fs.readFileSync(file,'utf8'));
    }
    if (!Object.hasOwn(index,hash)) return;
    const [offset,length] = index[hash];
    if (reserve === undefined) {
      reserve = fs.openSync(join(kit,'reserve.gz'),'r');
      lengthOnDisk = fs.fstatSync(reserve).size;
    }
    if (!Number.isSafeInteger(offset) || offset<0 || !Number.isSafeInteger(length) || length<1 ||
        length>size*2+128 || offset+length>lengthOnDisk) throw Error('Invalid reserve range');
    const member = Buffer.alloc(length);
    for (let n=0; n<length;) {
      const count = fs.readSync(reserve,member,n,length-n,offset+n);
      if (!count) throw Error('Truncated reserve');
      n += count;
    }
    const data = gunzipSync(member,{maxOutputLength:Math.max(size,1)});
    if (data.length !== size || digest(data) !== hash) throw Error('Invalid reserve file / 손상된 예비 파일 '+hash);
    return data;
  }
  fs.mkdirSync(folder,{ recursive:true });
  const temp = fs.mkdtempSync(join(folder,'stage-'));
  const destination = h => join(temp,'store',h.slice(0,2),h);
  function publish() {
    fs.writeFileSync(join(temp,'list.txt'),text);
    fs.writeFileSync(join(temp,'packs.json'),JSON.stringify(packs));
    fs.renameSync(temp,game);
    return result;
  }
  function abort(error) {
    // Only this attempt's private staging directory is ours to remove.
    fs.rmSync(temp,{recursive:true,force:true,maxRetries:3});
    throw error;
  }
  const missing = [];
  async function recover() {
    const pieces = await repair(missing);
    for (const {hash,size} of missing) {
      const bytes = pieces.get(hash);
      if (!Buffer.isBuffer(bytes) || bytes.length !== size || digest(bytes) !== hash)
        throw Error('Invalid map / 맞지 않는 지도 자료 ' + hash);
      fs.writeFileSync(destination(hash),bytes,{flag:'wx'});
      result.changed++;
    }
    return publish();
  }
  try {
    for (let i=0; i<256; i++) fs.mkdirSync(join(temp,'store',i.toString(16).padStart(2,'0')),{ recursive:true });
    let checked=0;
    for (const file of files.values()) {
      const {hash,size} = file;
      let src = source(hash);
      const dest = destination(hash);
      if (src && !valid(src,hash,size))
        throw Error('Invalid game file / 손상된 게임 파일 ' + hash);
      if (!src || supplied.has(hash)) src = previous(hash,size) || src;
      if (!src) {
        const data = restore(hash,size);
        if (data) {
          fs.writeFileSync(dest,data,{flag:'wx'});
          result.changed++;
        } else if (repair) missing.push(file);
        else {
          const hint = fs.existsSync(join(kit,'map-repair.mjs')) ?
            '\nFor missing map tiles, try Repair-Map-Online. / 지도 파일이 바뀌었다면 Repair-Map-Online을 실행하세요.' : '';
          throw Error('Finish Base game and Seoul landmarks in KO-OP first. This kit requires matching files.\n먼저 KO-OP에서 기본 파일과 서울 건물을 모두 받으세요. 공개판이 바뀌어도 파일이 없을 수 있습니다.' + hint);
        }
      } else if (path.dirname(src) === patch) {
        fs.copyFileSync(src,dest,fs.constants.COPYFILE_EXCL);
        result.changed++;
      } else {
        // KO-OP replaces cache entries atomically. The preview still
        // works if a later deployment retires the original directory entry.
        try { fs.linkSync(src,dest); result.reused++; }
        catch (error) {
          if (!['EXDEV','ENOTSUP','EPERM','EACCES'].includes(error.code)) throw error;
          fs.copyFileSync(src,dest,fs.constants.COPYFILE_EXCL | fs.constants.COPYFILE_FICLONE);
          result.copied++;
        }
      }
      if (++checked % 5000 === 0) report(checked,files.size);
    }
    return missing.length ? recover().catch(abort) : publish();
  } catch (error) {
    return abort(error);
  } finally {
    if (reserve !== undefined) fs.closeSync(reserve);
  }
}

if (require.main === module) {
  const { parse, digest } = require('./files.cjs');
  async function main() {
    const repair = process.argv[4] === '--repair-map' ? (await import('./map-repair.mjs')).recoverMap : null;
    const data = await prepare({ home:process.argv[2], kit:__dirname, build:process.argv[3], parse, digest, repair,
      report:(n,total) => console.log(n + ' / ' + total) });
    console.log('KO-OP Preview',data.ready ? 'ready' : JSON.stringify({linked:data.reused,new:data.changed,copied:data.copied}));
  }
  main().catch(error => { console.error(error.message); process.exitCode=1; });
}

module.exports = { prepare };
