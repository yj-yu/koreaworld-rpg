import { districtLight } from '../../../public/app-ext/pyongyang.js';
import { lightHour } from '../../../public/app-ext/north-world.js';
// Keep the very same storeys, window bays and occupancy estimates used by
// the streaming game. A material cannot infer these from world position.
import { occK,windowRatesForHour } from '../../../src/night-windows-lit.js';
import { isRestDay } from '../../../public/lib/kr-holidays.js';
import { sunTimes,sunPhase } from '../../../public/lib/sun-times.js';
import { fixedPhase } from '../../../src/session-time.js';

export function windowCoordinates(group,source) {
  if (!source?.length || !['wall','glass','shop'].includes(group)) return;
  if (source.length%2) throw Error('Invalid facade coordinates');
  // Half UVs cannot represent fractions of a floor near 32784. Split the
  // block before interpolation, as in streamer.js. Never convert the
  // building or floor to an Unreal world origin / streaming tile offset.
  const uv=new Float32Array(source.length),tag=new Float32Array(source.length);
  for(let i=0;i<source.length;i+=2) {
    const u=source[i],v=source[i+1];
    if (!Number.isFinite(u+v)) throw Error('Invalid facade coordinates');
    const block=Math.floor(v/512);
    if (block<1 || block>64) {tag[i+1]=-1;continue;} // parapets, details and untagged faces
    uv[i]=u;
    uv[i+1]=v-block*512-16;
    tag[i]=block;
    tag[i+1]=group==='shop'?2:1;
  }
  return {uv,tag};
}

// A renderer-free replay has no material uniforms. Use its own clock and
// the same province lookup, calendar and rates as the source game.
function offlineRates({lat,lon,sky}) {
  const hour=sky?.hour;
  if (!Number.isFinite(hour) || !Number.isFinite(lat) || !Number.isFinite(lon)) return;
  const date=sky.utcMs??Date.now();
  if (!Number.isFinite(new Date(date).valueOf())) return;
  const rest=Number.isInteger(sky.weekday)?sky.weekday===0 || sky.weekday===6:isRestDay(date);
  const sun=sunTimes(lat,lon,date);
  return windowRatesForHour(hour,rest,sun?.set,sun?.rise,occK(sky.sido));
}

// The applied environment is authoritative, even if its last update
// trails the clock. An offline replay has no environment object.
export function landmarkPhase({sky,lat,lon}) {
  let phase=sky?.tod??sky?.pinned;
  if (!['morning','noon','sunset','night'].includes(phase)) {
    const hour=sky?.hour??12;
    if (!Number.isFinite(hour)) throw Error('Invalid landmark hour');
    phase=[lat,lon,sky?.utcMs].every(Number.isFinite) && Number.isFinite(new Date(sky.utcMs).valueOf())
      ?sunPhase(hour,lat,lon,sky.utcMs):fixedPhase(hour);
  }
  return phase==='night'?2:phase==='sunset'?1:0;
}

// Installed only in the private game window when Unreal requests the
// original roof lighting. The same uniform drives both near and far art.
export function installSkyline(wantTower=false) {
  let group,lights;
  if (wantTower) globalThis.__koopTower=()=>{
    // The site owns distance, air quality, dusk, visits and disposal.
    // Never keep a reference after it streams out or recompute PM here.
    const game=globalThis.__game,sites=game?.sites?.list;
    if (!Array.isArray(sites)) return;
    const visit=sites.find(s=>s?.id==='namsan-tower')?.on?.debug;
    const glow=visit?.glow,paint=glow?.material,c=paint?.color;
    if (!visit?.up && game.scene?.visible && glow?.visible && glow.parent===game.scene &&
        paint?.visible && c?.isColor) return [c.r,c.g,c.b];
  };
  globalThis.__koopSkyline=()=>{
    const scene=globalThis.__game?.scene;
    if (!scene) return;
    if (!group || group.parent!==scene) {
      group=scene.children.find(o=>o.name==='seoul-hero-landmarks');
      lights=undefined;
    }
    if (!group) return;
    if (!lights || lights.parent!==group) lights=group.children.find(o=>o.name==='lm-roof-lights');
    const value=lights?.material?.uniforms?.gain?.value?.r;
    if (Number.isFinite(value) && value>=0 && value<=1) return group.visible && lights.visible ? value : 0;
  };
}

export function towerBlock(rgb) {
  if (!Array.isArray(rgb) || rgb.length!==3 ||
      !rgb.every(v=>Number.isFinite(v) && v>=0 && v<=1) || !rgb.some(v=>v>0)) return;
  const out=Buffer.alloc(12);
  for (let i=0;i<3;i++) out.writeFloatLE(rgb[i],4*i);
  return out;
}

export function windowBlock(frame,districts=false,landmarks=false,skyline=false) {
  const rates=frame.sky?.windowRates??offlineRates(frame);
  if (!rates) return;
  if (!Array.isArray(rates) || rates.length!==4) throw Error('Invalid occupancy vector');
  const gain=skyline && landmarks && districts ? frame.sky?.skyline : undefined;
  const extra=Number.isFinite(gain) && gain>=0 && gain<=1;
  const block=Buffer.alloc(extra?40:districts?(landmarks?36:32):16);
  if (districts) {
    const hour=lightHour(frame.sky?.pinned??null)??frame.sky?.hour??12;
    if (!Number.isFinite(hour)) throw Error('Invalid district hour');
    districtLight(hour).forEach((v,i)=>block.writeFloatLE(v,16+4*i));
    if (landmarks) block.writeUInt32LE(landmarkPhase(frame),32);
    if (extra) block.writeFloatLE(gain,36);
  }
  for(let i=0;i<4;i++) {
    if (!Number.isFinite(rates[i]) || rates[i]<0 || rates[i]>1) throw Error('Invalid occupancy estimate');
    block.writeFloatLE(rates[i],4*i);
  }
  return block;
}
