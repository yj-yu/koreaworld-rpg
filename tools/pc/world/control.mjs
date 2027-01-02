// The native client's existing keyboard and mouse protocol drives a local
// fixed-step process. No browser or operating-system events are emitted.
import { randomInt } from 'node:crypto';
import { join } from 'node:path';
import { frameWriter } from './layers.mjs';
import { inputState, publishFrame, readInput } from './protocol.mjs';
import { meadowFiles } from './meadow.mjs';

export function control(play, folder, vehicle, session=randomInt(1,0xffffffff)) {
  let serial=0, last, fraction=0, heartbeat=-Infinity;
  const layers=frameWriter(folder,session);
  if (play.ground?.presentHall) layers.allowPassage();
  const meadow=meadowFiles(folder,play.ground);
  const output=join(folder,'Latest.kwf'), input=join(folder,'Keys.kwi');
  const receive=inputState(session,(key,down)=>{
    if (!down) { play.keys.delete(key); return; }
    if (key==='KeyF') {
      if (play.st.mode==='drive') play.park();
      else play.drive(vehicle);
    } else if (key==='KeyG') play.suit();
    else play.keys.add(key);
  },play.look,time=>{heartbeat=time;},{
    enabled:()=>layers.passage && !!play.ground?.presentHall,
    apply(ready,press) {
      play.ground.presentHall(ready && play.st.mode==='walk');
      if (press) play.ground.pressHall();
    }
  });
  let sent=-Infinity;
  const write=async frame=>{
    play.outfits?.apply(frame);
    if (play.nearby) await play.nearby.advance(frame,last,layers.canFit,!play.outfits?.busy,layers);
    if (layers.meadow && play.ground) frame.meadow=await meadow.frame(frame);
    await publishFrame(output,layers.write(frame,++serial));
    sent=last;
    return frame;
  };
  async function tick(now) {
    if (!Number.isFinite(now) || now<last) throw Error('Expected a monotonic timestamp');
    const inputBytes=readInput(input);
    const elapsed=now-(last??now);
    last=now;
    // Loading a new cell or suspending the machine can block this process.
    // Do not drive on stale input after a pause. Simulated time also pauses.
    if (elapsed>=500) {
      fraction=0;
      await receive(inputBytes,now,false);
      heartbeat=-Infinity;
    } else await receive(inputBytes,now);
    // The UE process can spend minutes loading its first map or waiting
    // in the background. Keep a still startup frame until receiving input.
    if (now-heartbeat>=500) {
      fraction=0;
      // UE suppresses input if its last frame is older than 500 ms.
      // Renew the serial without ticking the world, trips or rewards.
      if (now-sent<250) return null;
      const initial=!serial, still=await write(play.frame());
      return initial ? still : null;
    }
    fraction+=elapsed*.06;
    const count=Math.floor(fraction+1e-9);
    if (!count) return serial ? null : write(play.frame());
    fraction-=count;
    return write(await play.step(count));
  }
  function release() {
    meadow.dispose();
    fraction=0;
    heartbeat=-Infinity;
    return receive(null,Infinity,false);
  }
  return {session,tick,layers,get connected(){return last-heartbeat<500;},release};
}
