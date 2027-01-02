// Both local game modes can run with an editor bake or a packaged
// Development build. Shipping builds never opt into the developer link.
import { statSync, lstatSync, existsSync, readFileSync } from 'node:fs';
import { join, resolve, dirname, basename } from 'node:path';
import { homedir,tmpdir } from 'node:os';
import { distances } from './scenery.mjs';
import { spawn,execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const project=fileURLToPath(new URL('../../../apps/unreal/KOOPWorld.uproject',import.meta.url));
// The hardware profiles of the picture, shared with apps/unreal/BuildTools/prepare.py.
const presets=JSON.parse(readFileSync(new URL('../../../apps/unreal/BuildTools/graphics.json',import.meta.url),'utf8'));

// Game processes signed with Sandbox.Server.entitlements can stat some
// host temp files but cannot read them. Keep the shared packets inside
// their own container. Only the game creates the container on a new Mac.
export function macSessionRoot(home,identifier,initialize) {
  if (!['io.github.yjyu.koop.local.KOOPWorld','com.YourCompany.KOOPWorld'].includes(identifier))
    throw Error('Expected a local KOOPWorld Mac development bundle');
  const bundle=join(home,'Library','Containers',identifier);
  const root=join(bundle,'Data','tmp');
  if (!existsSync(root)) initialize();
  for (const dir of [bundle,dirname(root),root])
    if (!lstatSync(dir,{throwIfNoEntry:false})?.isDirectory())
      throw Error('Missing or linked KOOPWorld app container '+dir);
  return root;
}

export function sessionRoot(target) {
  if (process.platform!=='darwin' || !target?.exe.endsWith('/KOOPWorld.app/Contents/MacOS/KOOPWorld'))
    return tmpdir();
  const plist=join(dirname(dirname(target.exe)),'Info.plist');
  const id=execFileSync('/usr/bin/plutil',['-extract','CFBundleIdentifier','raw',plist],{encoding:'utf8'}).trim();
  return macSessionRoot(homedir(),id,()=>{
    execFileSync(target.exe,['-KoopInitSession','-NullRHI','-unattended','-NoSound','-NoSplash'],
      {timeout:120000,stdio:['ignore','ignore','inherit']});
  });
}

const cinematic=JSON.parse(readFileSync(new URL('../../../apps/unreal/BuildTools/cinematic.json',import.meta.url),'utf8'));

const balanced=JSON.parse(readFileSync(new URL('../../../apps/unreal/BuildTools/balanced.json',import.meta.url),'utf8'));

function checkPreset(name) {
  if (name!==undefined && name!=='cinematic' && name!=='balanced' && !Object.hasOwn(presets,name))
    throw Error('Use --graphics '+Object.keys(presets).join(' or ')+' or balanced or cinematic');
}

// Console commands for the live picture. A Mac takes the light profile as prepare.py does,
// another machine keeps the engine's own settings unless a profile is named.
export function liveCommands(budget,graphics,platform=process.platform) {
  const name=graphics ?? (platform==='darwin' ? 'mini' : undefined);
  checkPreset(name);
  // Keep the 60 Hz limit of the live picture unless cinematic was requested explicitly.
  const commands=name==='cinematic' ? [...cinematic.commands] :
    name==='balanced' ? balanced.commands.map(c=>c==='t.MaxFPS 0'?'t.MaxFPS 60':c) :
    name==='realtime' ? [...presets.realtime.commands] :
    ['t.MaxFPS 60',...(presets[name]?.commands??[])];
  // Only the live development client receives these overrides. UE graphics
  // console variables stay adjustable independently from simulation density.
  if (budget?.level) {
    const [street,car,walkers]=[[120,52,0],[120,52,12],[200,92,32],[320,150,64]][budget.level];
    const weather=[0,6144,16384,49152][budget.level];
    commands.push('r.KOOP.StreetLightDistance '+street,'r.KOOP.VehicleLightDistance '+car,
      'r.KOOP.CrowdRigCount '+walkers,'r.KOOP.Precipitation '+weather);
  }
  return commands;
}

export function unrealClient({editor,client,web,graphics,base,english}) {
  if (base && (web || (editor===undefined && client===undefined)))
    throw Error('Use --base with an Unreal editor or Development client');
  checkPreset(graphics);
  if (graphics!==undefined && (web || (editor===undefined && client===undefined)))
    throw Error('Use --graphics with an Unreal editor or Development client');
  if (editor===undefined && client===undefined) return null;
  if (web || (editor!==undefined && client!==undefined))
    throw Error('Choose exactly one of --editor, --client or --web');
  const game=client!==undefined, input=game?client:editor;
  if (!input) throw Error('Missing executable path');
  let exe=resolve(input);
  if (game && basename(exe)==='KOOPWorld.app') exe=join(exe,'Contents','MacOS','KOOPWorld');
  // Follow the actual process so closing a Windows bootstrap executable
  // does not accidentally tear down the live simulation and its save.
  if (game && basename(exe)==='KOOPWorld.exe') {
    const inner=join(dirname(exe),'KOOPWorld','Binaries','Win64','KOOPWorld.exe');
    if (existsSync(inner)) exe=inner;
  }
  const names=game ? /^KOOPWorld(?:-(?:Win64|Linux|Mac)-Development)?(?:\.exe)?$/ : /^UnrealEditor(?:\.exe)?$/;
  if (!names.test(basename(exe)) || !statSync(exe,{throwIfNoEntry:false})?.isFile())
    throw Error(game?'Pass --client with the KOOPWorld Development executable':'Pass --editor with the path to UnrealEditor');
  const args=game?[]:[project,'-game'];
  args.push('-KoopLink','-windowed');
  if (base) args.push('-KoopBase');
  if (english) args.push('-KoopEnglish');
  return graphics ? {exe,args,graphics} : {exe,args};
}

// Only the scenery workers and UE consume this level. Keep a shared
// reference session free of optional layers even on a high-end display.
export function viewBudget(target,budget) {
  return target?.graphics==='cinematic' && budget.level ? {level:3} : budget;
}

export function launchOptions({args,graphics},budget) {
  const options=[...args];
  if (graphics==='cinematic') options.push(...cinematic.flags);
  if (graphics==='balanced') options.push(...balanced.flags);
  if (graphics==='realtime') {
    const [w,h]=presets.realtime.window;
    options.push('-KoopRealtime','-ResX='+w,'-ResY='+h);
  }
  // UE reads a single -ExecCmds value, including all the local view overrides.
  options.push('-ExecCmds='+liveCommands(budget,graphics).join(','));
  return options;
}

export function launchUnreal(target,folder,radius,budget) {
  const options=launchOptions(target,budget);
  const {exe}=target;
  const {vista,district}=distances(budget);
  return spawn(exe,options,{env:{...process.env,KOOP_LINK:resolve(folder),KOOP_RADIUS:String(Number(radius)),
    KOOP_VISTA:String(vista),KOOP_DISTRICT:String(district)},
    stdio:'inherit',shell:false});
}
