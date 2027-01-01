// One session, one checkout. Only engine code and pre-baked art need a
// build. Local web mode never invokes UE, Python or an asset conversion.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync,readFileSync,readdirSync,lstatSync,mkdirSync } from 'node:fs';
import { join,dirname,resolve,basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { liveArt,synchronize } from './sync.mjs';
import { boardInputs,letteringSources } from './world/board-inputs.mjs';
import { hanShaders } from './world/han-inputs.mjs';
import { writeChanged } from './mesh-cache.mjs';
import { python } from '../../scripts/lib/python.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const project='apps/unreal';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');

function engine(action,folder,option) {
  const args=['-B',join(project,'BuildTools','prepare.py'),action];
  if (option) args.push('--engine',option);
  if (action!=='editor') args.push('--scene',join(folder,'out/pc-ue/Unreal'));
  const output=execFileSync(python,args,{cwd:folder,encoding:'utf8',
    stdio:['ignore',action==='editor'?'pipe':'inherit','inherit']});
  if (action==='editor') return JSON.parse(output);
}

function fingerprint(dir,contents) {
  if (!existsSync(dir)) return null;
  const list=[];
  function visit(current,key) {
    const meta=lstatSync(current);
    if (meta.isSymbolicLink()) throw Error('Unexpected link '+key);
    if (meta.isDirectory()) {
      for (const name of readdirSync(current).sort()) visit(join(current,name),key+'/'+name);
    } else if (meta.isFile()) {
      list.push([key,contents?digest(readFileSync(current)):[meta.size,meta.mtimeMs]]);
    }
  }
  visit(dir,'');
  return list.length?digest(JSON.stringify(list)):null;
}

function rootFromExe(editor) {
  if (!editor) return;
  let current=resolve(editor);
  if (!/^UnrealEditor(?:\.exe)?$/.test(basename(current))) throw Error('Expected UnrealEditor');
  while (dirname(current)!==current) {
    if (basename(current)==='Engine') return dirname(current);
    current=dirname(current);
  }
  throw Error('Use UE_ROOT or select the editor under Engine/Binaries');
}

export function prepareEditor({folder=root,editor,invoke=engine,refresh=synchronize,
                              art=liveArt,log=console.log}={}) {
  const install=invoke('editor',folder,rootFromExe(editor));
  if (!install?.exe || !install.root || !Array.isArray(install.version)) throw Error('Editor unavailable');
  if (editor && resolve(editor)!==resolve(install.exe)) throw Error('Editor differs from selected installation');
  const app=join(folder,project),receipt=join(folder,'out/pc-sync/editor.json');
  const input=join(folder,'out/pc-ue/Unreal'),content=join(app,'Content/KOOP');
  const generated=()=>fingerprint(join(content,'Generated'),false);
  const binaries=()=>fingerprint(join(app,'Binaries'),false);
  const source=()=>digest(JSON.stringify([digest(install.root),install.version,process.platform,process.arch,
    ...[...letteringSources,...hanShaders].map(path=>fingerprint(join(folder,path),true)),
    ...['Source','Config','KOOPWorld.uproject'].map(path=>fingerprint(join(app,path),true))]));
  const revision=dir=>{
    const files=['World.json','Skips.kws'].map(name=>fingerprint(join(dir,name),true));
    return files.every(Boolean)?digest(JSON.stringify(files)):null;
  };
  let old;
  try { old=JSON.parse(readFileSync(receipt)); }
  catch (e) { if (e.code!=='ENOENT' && !(e instanceof SyntaxError)) throw e; }
  const code=source(),boards=boardInputs(folder);
  let models=art(folder,boards);
  let scene=revision(input);
  if (old?.models!==models || !scene || old.scene!==scene) {
    refresh({folder,requested:['unreal']});
    scene=revision(input);
    if (!scene || models!==art(folder,boards)) throw Error('Model inputs changed. Restart development.');
    // A first bake or a newly surveyed street may discover more neighbours.
    // Compare the pinned set first, then retain the freshly observed inputs.
    const updated=boardInputs(folder);
    if (JSON.stringify(boards)!==JSON.stringify(updated)) models=art(folder,updated);
  }
  const binary=binaries();
  const compile=old?.code!==code || !binary || old.binary!==binary;
  if (compile) invoke('build',folder,install.root);
  const matching=()=>revision(join(content,'Runtime'))===scene;
  const meshes=generated();
  const bake=compile || !meshes || old?.meshes!==meshes || !matching();
  if (bake) invoke('bake',folder,install.root);
  if (compile || bake || models!==old?.models || scene!==old?.scene) {
    const result={code,models,scene,binary:binaries(),meshes:generated()};
    if (models!==art(folder) || scene!==revision(input))
      throw Error('Model inputs or the exported scene changed during editor preparation. Restart development.');
    if (!result.binary || !result.meshes || !matching() || code!==source())
      throw Error('No matching UE build. Resolve the build error before playing.');
    mkdirSync(dirname(receipt),{recursive:true});
    writeChanged(receipt,JSON.stringify(result)+'\n');
  }
  log('개발판 준비 / UE development',{compile,bake});
  return install.exe;
}

export async function develop(args=process.argv.slice(2)) {
  if (args.some(a=>/^--(built|pack|client)(=|$)/.test(a))) throw Error('Use pc:link for an archived game or a packaged client');
  const web=args.includes('--web'), direct=args.includes('--direct');
  if (direct) {
    if (web) throw Error('Select either --web or --direct');
    args=args.filter(arg=>arg!=='--direct');
  }
  if (!web) {
    const i=args.findIndex(a=>a==='--editor'||a.startsWith('--editor='));
    const [arg,value]=i<0?[]:args.splice(i,args[i]==='--editor'?2:1);
    const editor=i<0?process.env.UE_EDITOR:value??arg.slice(9);
    if (arg && (!editor || editor.startsWith('--'))) throw Error('Missing --editor path');
    args.push('--editor',prepareEditor({editor}));
  }
  if (direct) return (await import('./world/player.mjs')).drive(args);
  await (await import('./world/link.mjs')).run(args);
}
if (import.meta.main) await develop();
