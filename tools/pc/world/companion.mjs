// Keep the original game in charge of the HUD, controls, transactions and
// saves. An explicit F8 switches views without sending a page or keystrokes.
import { readFileSync,statSync } from 'node:fs';
import { join } from 'node:path';
import { publish } from './protocol.mjs';

export function readyForView(frame,regions) {
  return !!frame && !frame.controlsBlocked && (frame.player.inside || regions.has(frame.tile.join('_')));
}

// This callback is installed only on a fresh loopback game page. Do not
// change the player's quality preference or spend GPU time drawing two
// full-resolution worlds when the native window is active.
export function installCompanion(origin) {
  if (window!==window.top || !/^http:\/\/127\.0\.0\.1:\d+$/.test(origin) ||
      location.origin!==origin || location.pathname!=='/') return;
  // Only this disposable local page has a native view. Neither query
  // parameters nor a previous tab should unlock desktop graphics.
  window.__koopApp='desktop';
  document.addEventListener('DOMContentLoaded',()=>{
    document.documentElement.classList.add('koop-app','koop-desktop');
  },{once:true});
  let renderer,ratio,low,enabled=false;
  const restore=()=>{
    if (renderer && renderer.getPixelRatio()===low) renderer.setPixelRatio(ratio);
    renderer=undefined;
  };
  function reduce() {
    if (renderer || !enabled || document.hasFocus()) return;
    const r=window.__game?.renderer;
    if (!r?.getPixelRatio || !r.setPixelRatio || r.getPixelRatio()<=.4) return;
    renderer=r;
    ratio=r.getPixelRatio();
    low=Math.min(.4,ratio);
    renderer.setPixelRatio(low);
  }
  addEventListener('focus',restore);
  addEventListener('pagehide',restore);
  addEventListener('blur',reduce);
  addEventListener('keydown',event=>{
    const g=window.__game;
    if (!enabled || !event.isTrusted || event.repeat || event.code!=='F8' ||
        event.ctrlKey || event.altKey || event.metaKey || event.shiftKey ||
        !g?.worldFrames || g.modalOpen || g.ui?.isOpen || g.map?.bigOpen ||
        document.body.classList.contains('ui-modal') ||
        document.activeElement?.matches('input,textarea,select,[contenteditable]')) return;
    event.preventDefault();
    window.__koopView.request++;
  },true);
  window.__koopView={request:0,enable(){enabled=true;reduce();}};
}

// The two windows own separate atomic records. Unlike KWI2 a view change
// has no gameplay meaning. Reject old sessions and repeated packets.
export function companion(page,folder,session,clock=()=>performance.now()) {
  const incoming=join(folder,'Game.kwv'),outgoing=join(folder,'Unreal.kwv');
  let next=0,seen=0,sent=0,ready=false;
  return async frame=>{
    if (ready && frame?.viewRequest>sent && !frame.controlsBlocked) {
      const serial=frame.viewRequest;
      if (Number.isSafeInteger(serial) && serial<=0xffffffff) {
        const packet=Buffer.alloc(12);
        packet.write('KWV1');
        packet.writeUInt32LE(session,4);
        packet.writeUInt32LE(serial,8);
        publish(outgoing,packet);
        sent=serial;
      }
    }
    const now=clock();
    if (now<next) return;
    next=now+100;
    let data;
    try {
      if (statSync(incoming,{throwIfNoEntry:false})?.size!==12) return;
      data=readFileSync(incoming);
    } catch(e) {
      if (['ENOENT','EBUSY','EPERM','EACCES'].includes(e.code)) return;
      throw e;
    }
    if (data.length!==12 || data.toString('latin1',0,4)!=='KWV1' || data.readUInt32LE(4)!==session) return;
    const serial=data.readUInt32LE(8);
    if (!ready) {
      await page.evaluate(()=>globalThis.__koopView?.enable());
      ready=true;
    }
    if (serial<=seen) return;
    seen=serial;
    await page.bringToFront();
  };
}
