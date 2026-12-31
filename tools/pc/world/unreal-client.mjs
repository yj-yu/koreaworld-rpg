// Both local game modes can run with an editor bake or a packaged
// Development build. Shipping builds never opt into the developer link.
import { statSync, existsSync, readFileSync } from 'node:fs';
import { join, resolve, dirname, basename } from 'node:path';
import { distances } from './scenery.mjs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const project=fileURLToPath(new URL('../../../apps/unreal/KOOPWorld.uproject',import.meta.url));
// The hardware profiles of the picture, shared with apps/unreal/BuildTools/prepare.py.
const presets=JSON.parse(readFileSync(new URL('../../../apps/unreal/BuildTools/graphics.json',import.meta.url),'utf8'));

// Console commands for the live picture. A Mac takes the light profile as prepare.py does,
// another machine keeps the engine's own settings unless a profile is named.
export function liveCommands(budget,graphics,platform=process.platform) {
  const name=graphics ?? (platform==='darwin' ? 'mini' : undefined);
  if (name!==undefined && !Object.hasOwn(presets,name)) throw Error('Use --graphics '+Object.keys(presets).join(' or '));
  // The link carries sixty states a second. A faster picture would only draw one of them twice.
  const commands=['t.MaxFPS 60'];
  if (name!==undefined) commands.push(...presets[name].commands);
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

export function unrealClient({editor,client,web}) {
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
  return {exe,args};
}

export function launchUnreal({exe,args},folder,radius,budget,graphics) {
  const options=[...args,'-ExecCmds='+liveCommands(budget,graphics).join(',')];
  const {vista,district}=distances(budget);
  return spawn(exe,options,{env:{...process.env,KOOP_LINK:resolve(folder),KOOP_RADIUS:String(Number(radius)),
    KOOP_VISTA:String(vista),KOOP_DISTRICT:String(district)},
    stdio:'inherit',shell:false});
}
