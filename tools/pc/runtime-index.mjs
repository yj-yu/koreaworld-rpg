// One closure for the offline rule bundle, archive and cross-browser tests.
// Follow only literal game modules. Assets and tooling stay explicitly listed.
// Parsing never runs the modules or looks inside a player directory.
import { readFileSync,realpathSync,statSync } from 'node:fs';
import { join,posix,resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isBuiltin } from 'node:module';
import { parseSync } from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));
const source = /^(?:src|public)\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*\.m?js$/;
const reviewed = /^(?:world\.json|(?:src|tools\/pc|public)\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(?:js|mjs|json|bin))$/;

export function moduleRequests(file,code) {
  const {module:m,errors} = parseSync(file,code);
  if (errors.length) throw Error('Check '+file+' '+errors[0].message);
  const requests = m.staticImports.map(row=>row.moduleRequest.value);
  for (const row of m.staticExports) for (const part of row.entries)
    if (part.moduleRequest) requests.push(part.moduleRequest.value);
  let dynamic=0;
  for (const {moduleRequest:{start,end}} of m.dynamicImports) {
    const spec = code.slice(start,end);
    if (/^(['"`])[^'"`\\$]*\1$/.test(spec)) requests.push(spec.slice(1,-1));
    else dynamic++;
  }
  return {requests,dynamic};
}

export function runtimeFiles(folder=root) {
  const base=realpathSync(folder);
  const load=path=>{
    const abs=join(base,path);
    if (realpathSync(abs)!==abs || !statSync(abs).isFile()) throw Error('Linked or non-file rule '+path);
    return readFileSync(abs,'utf8');
  };
  const roots=JSON.parse(load('tools/pc/runtime-files.json'));
  if (!Array.isArray(roots) || !roots.length ||
      !roots.every(f=>typeof f==='string' && reviewed.test(f)) ||
      new Set(roots).size!==roots.length) throw Error('Invalid runtime-files.json');
  const listed=new Set(roots),found=new Set(roots);
  for (const file of found) {
    if (!/\.m?js$/.test(file)) {
      // Validate data roots without decoding large binaries as text.
      const abs=join(base,file);
      if (realpathSync(abs)!==abs || !statSync(abs).isFile()) throw Error('Linked or non-file data '+file);
      continue;
    }
    const {requests,dynamic}=moduleRequests(file,load(file));
    if (dynamic) throw Error('Unresolved dynamic dependency in offline rules: '+file);
    for (const request of requests) {
      if (request.startsWith('node:') && isBuiltin(request)) continue;
      if (!/^\.{1,2}\//.test(request) || request.includes('\\'))
        throw Error('Expected a local relative import in '+file+': '+request);
      const path=posix.join(posix.dirname(file),request);
      if (!listed.has(path) && !source.test(path))
        throw Error('Unexpected offline dependency in '+file+': '+path);
      found.add(path);
    }
  }
  return [...found].sort();
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))
  console.log(JSON.stringify(runtimeFiles()));
