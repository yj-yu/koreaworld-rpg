// Use the ordinary web build as the only source of the playable world.
// node tools/pc/desktop-preview.mjs [--with-code] <published app-files.txt> <new directory> [other catalogs...]
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, relative, isAbsolute, dirname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { parseArgs } from 'node:util';
import cache from '../../apps/desktop/files.js';
import { REGION_TILE } from '../../scripts/app-files.mjs';

const root = fileURLToPath(new URL('../../',import.meta.url));
const text = file => readFileSync(file,'utf8');
const city = list => new Map([...list.files.values()]
  .filter(f => ['base','seoul'].includes(list.packs[f.pack].id)).map(f => [f.hash,f]));
// Only the two installed packs enter the reserve. Nearby departures are
// split into small binary pages. A timetable update can replace many at once.
const recoverable = path => /\.(?:m?js|json|html|css|webmanifest)$/i.test(path)
  || path === 'chunks/hlod.bin'
  || /^phone\/transit\/boards\/[a-f0-9]+\.bin$/.test(path)
  || (path.endsWith('.bin') && REGION_TILE.test(path));

export function buildPreview(reference, out, { dist=join(root,'dist'), revision, others=[], withCode=false, regionBytes=0 } = {}) {
  if (!Number.isSafeInteger(regionBytes) || regionBytes < 0) throw Error('Invalid regional byte limit');
  const web = cache.parse(text(reference)), catalog = text(join(dist,'app-files.txt'));
  const next = cache.parse(catalog), installed = city(web), wanted = city(next);
  // Optional data normally stays in the public installation. Find just
  // the versions absent from at least one supported public catalog.
  const hashes = list => new Set([...list.files.values()].map(f => f.hash));
  const shared = regionBytes ? hashes(web) : null;
  let regional = 0;
  // Two players may have downloaded Seoul on different days. Depend only
  // on content available in the selected packs on *every* supported day.
  const builds = new Set([web.build]);
  for (const file of others) {
    const older = cache.parse(text(file)), available = city(older);
    if (shared) {
      const known = hashes(older);
      for (const hash of shared) if (!known.has(hash)) shared.delete(hash);
    }
    builds.add(older.build);
    for (const hash of installed.keys()) if (!available.has(hash)) installed.delete(hash);
  }
  if (withCode || shared) for (const f of next.files.values()) {
    if (wanted.has(f.hash)) continue;
    if (/\.m?js$/i.test(f.path)) {
      if (!withCode) continue;
    } else {
      if (!shared || shared.has(f.hash)) continue;
      regional += f.size;
    }
    wanted.set(f.hash,f);
    installed.delete(f.hash);
  }
  if (regional > regionBytes) throw Error('Regional differences need '+regional+' bytes, limit '+regionBytes);
  const from = [...builds].join(', ');
  const version = JSON.parse(text(join(root,'apps/desktop/package.json'))).version;
  // These substitutions appear in the two launch scripts.
  if (![next.build,...builds].every(b => /^[\w-]{1,32}$/.test(b)) || !/^\d+\.\d+\.\d+$/.test(version))
    throw Error('Invalid preview version');
  const source = revision ?? execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
  if (!/^[a-f0-9]{40}$/.test(source)) throw Error('Invalid revision');
  const template = name => text(join(root,'tools/pc/preview',name))
    .replaceAll('@BUILD@',next.build).replaceAll('@BASE@',from)
    .replaceAll('@VERSION@',version).replaceAll('@SOURCE@',source);
  let changed = 0, bytes = 0;
  mkdirSync(dirname(resolve(out)),{recursive:true});
  mkdirSync(out);
  try {
    const patch = join(out,'patch');
    mkdirSync(patch);
    // The public install can replace a script, table or Seoul map cell
    // after the preview ships. Inflate only the missing versions.
    const reserve = [], ranges = {};
    let offset = 0;
    for (const [hash,f] of wanted) {
      const shared = installed.has(hash);
      if (shared && !(withCode && recoverable(f.path))) continue;
      const file = resolve(dist,f.path), key = relative(dist,file);
      if (key === '..' || key.startsWith('..'+sep) || isAbsolute(key)) throw Error('Unexpected catalog path');
      const data = readFileSync(file);
      if (data.length !== f.size || cache.digest(data) !== hash) throw Error('Rebuild '+f.path);
      if (shared) {
        const member = gzipSync(data);
        ranges[hash] = [offset,member.length];
        reserve.push(member);
        offset += member.length;
        continue;
      }
      writeFileSync(join(patch,hash),data,{flag:'wx'});
      changed++;
      bytes += f.size;
    }
    if (reserve.length) {
      writeFileSync(join(out,'reserve.gz'),Buffer.concat(reserve));
      writeFileSync(join(out,'reserve.json'),JSON.stringify(ranges));
    }
    writeFileSync(join(out,'app-files.txt'),catalog);
    copyFileSync(join(root,'apps/desktop/files.js'),join(out,'files.cjs'));
    copyFileSync(join(root,'tools/pc/preview/prepare.cjs'),join(out,'prepare.cjs'));
    const launcher = (name,option) => {
      writeFileSync(join(out,name+'.cmd'),template('Start.cmd').replaceAll('@REPAIR@',option).replace(/\r?\n/g,'\r\n'));
      writeFileSync(join(out,name+'.command'),template('Start.command').replaceAll('@REPAIR@',option).replaceAll('\r',''),{mode:0o755});
    };
    launcher('Start','');
    if (withCode) {
      copyFileSync(join(root,'scripts/lib/pack-city-cell.mjs'),join(out,'pack-city-cell.mjs'));
      writeFileSync(join(out,'map-repair.mjs'),template('map-repair.mjs'));
      launcher('Repair-Map-Online',' --repair-map');
    }
    writeFileSync(join(out,'README.txt'),template('README.txt'));
    for (const name of ['NOTICE','LICENSE','LICENSE-DATA.md','docs/ASSETS.md']) {
      mkdirSync(dirname(join(out,name)),{recursive:true});
      copyFileSync(join(root,name),join(out,name));
    }
    return { from, to:next.build, reused:wanted.size-changed, changed, bytes, ...(regionBytes && {regional}),
      ...(withCode && { reserved:reserve.length, compressed:offset }) };
  } catch (error) {
    rmSync(out,{recursive:true,force:true});
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {values,positionals:[reference,out,...others]} = parseArgs({options:{'with-code':{type:'boolean'},'region-bytes':{type:'string'}},allowPositionals:true});
  if (!reference || !out) throw Error('node tools/pc/desktop-preview.mjs [--with-code] [--region-bytes N] <published app-files.txt> <new directory> [other catalogs...]');
  console.log(buildPreview(reference,out,{others,withCode:values['with-code'],regionBytes:Number(values['region-bytes'] ?? 0)}));
}
