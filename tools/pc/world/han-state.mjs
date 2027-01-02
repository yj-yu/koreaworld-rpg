// Private PC rendering data. All game decisions stay with the same functions
// that choose the wave strength and the Banpo fountain in browser play.
import { waveK } from '../../../src/tree-wind.js';
import { fountainOn } from '../../../src/hanriver.js';

const level=x=>Number.isFinite(x) && x>=0 && x<=1;
export function riverBlock(frame,now=Date.now(),pools) {
  const sky=frame.sky,r=sky?.river;
  if (!r || frame.player.inside) return;
  // A linked browser supplies the wave uniform directly. Direct play
  // passes its own weather observation through the same wind curve.
  const wave=r.wave??waveK({mode:sky.weather,liveOn:r.live,liveData:{windSpeedMs:r.speed??undefined}});
  const rain=sky.wet??0,cloud=Math.max(rain,sky.cloud??0,r.snow??0),shade=r.shade??0;
  if (!Number.isFinite(wave) || !(wave>=0 && wave<=4) || ![rain,cloud,shade].every(level)) return;
  const date=sky.utcMs??now;
  if (!Number.isFinite(date) || Math.abs(date)>8.63e15) return;
  const clock=Number.isFinite(sky.hour)?sky.hour:undefined;
  const display=fountainOn(date,clock,/rain|snow/.test(sky.weather));
  const flowing=display<0 ? sky.tod==='night' || sky.tod==='sunset' : display>0;
  const basin=pools?.(r,date);
  const bytes=Buffer.alloc(basin ? 28 : 20);
  for (const [i,value] of [wave,rain,cloud,shade].entries()) bytes.writeFloatLE(value,4*i);
  bytes.writeUInt32LE(+flowing,16);
  if (basin) {
    bytes.writeUInt32LE(basin[0],20);
    bytes.writeUInt32LE(basin[1],24);
  }
  return bytes;
}
