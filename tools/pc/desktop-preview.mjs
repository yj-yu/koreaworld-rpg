// Use the ordinary web build as the only source of the playable world.
// node tools/pc/desktop-preview.mjs <published app-files.txt> <new directory> [other catalogs...]
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, relative, isAbsolute, dirname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import cache from '../../apps/desktop/files.js';

const root = fileURLToPath(new URL('../../',import.meta.url));
const text = file => readFileSync(file,'utf8');
const city = list => new Map([...list.files.values()]
  .filter(f => ['base','seoul'].includes(list.packs[f.pack].id)).map(f => [f.hash,f]));

export function buildPreview(reference, out, { dist=join(root,'dist'), revision, others=[] } = {}) {
  const web = cache.parse(text(reference)), catalog = text(join(dist,'app-files.txt'));
  const next = cache.parse(catalog), installed = city(web), wanted = city(next);
  // Two players may have downloaded Seoul on different days. Depend only
  // on content available in the selected packs on *every* supported day.
  const builds = new Set([web.build]);
  for (const file of others) {
    const older = cache.parse(text(file)), available = city(older);
    builds.add(older.build);
    for (const hash of installed.keys()) if (!available.has(hash)) installed.delete(hash);
  }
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
    for (const [hash,f] of wanted) {
      if (installed.has(hash)) continue;
      const file = resolve(dist,f.path), key = relative(dist,file);
      if (key === '..' || key.startsWith('..'+sep) || isAbsolute(key)) throw Error('Unexpected catalog path');
      const data = readFileSync(file);
      if (data.length !== f.size || cache.digest(data) !== hash) throw Error('Rebuild '+f.path);
      writeFileSync(join(patch,hash),data,{flag:'wx'});
      changed++;
      bytes += f.size;
    }
    writeFileSync(join(out,'app-files.txt'),catalog);
    copyFileSync(join(root,'apps/desktop/files.js'),join(out,'files.cjs'));
    copyFileSync(join(root,'tools/pc/preview/prepare.cjs'),join(out,'prepare.cjs'));
    writeFileSync(join(out,'Start.cmd'),template('Start.cmd').replace(/\r?\n/g,'\r\n'));
    writeFileSync(join(out,'Start.command'),template('Start.command').replaceAll('\r',''),{mode:0o755});
    writeFileSync(join(out,'README.txt'),template('README.txt'));
    for (const name of ['NOTICE','LICENSE','LICENSE-DATA.md','docs/ASSETS.md']) {
      mkdirSync(dirname(join(out,name)),{recursive:true});
      copyFileSync(join(root,name),join(out,name));
    }
    return { from, to:next.build, reused:wanted.size-changed, changed, bytes };
  } catch (error) {
    rmSync(out,{recursive:true,force:true});
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [reference,out,...others] = process.argv.slice(2);
  if (!reference || !out) throw Error('node tools/pc/desktop-preview.mjs <published app-files.txt> <new directory> [other catalogs...]');
  console.log(buildPreview(reference,out,{others}));
}
