import {water} from './north-jangja-berth.js';
import {frozen} from './north-jangja-frost.js';

// Import winter equipment only after the lake has frozen. The bank
// and the lunch tables stay usable while this detail streams in.
export function winter(T,scene,site,collider){
  let active,pending,ice=false,check=-Infinity,retry=-Infinity;
  let generation=0,gone=false;
  function release(){
    generation++;
    pending?.return();
    pending=null;
    active?.dispose();
    active=null;
  }
  async function load(id,ms){
    try{
      const {race}=await import('./north-jangja-race.js');
      if(id!==generation)return;
      const stream=race(T,scene,site,collider,m=>{
        if(id!==generation){m.dispose();return;}
        active=m;
        pending=null;
      });
      pending=stream;
      if(globalThis.__koopWork)await globalThis.__koopWork.run(stream);
      else while(!stream.next().done){ /* offline */ }
    }catch(error){
      if(generation===id){
        console.warn('Kanggye ice',error);
        retry=ms+30000;
        ice=false;
        release();
      }
    }
  }
  function frame(ms,pos,h,bare){
    if(gone)return;
    const weather=globalThis.__game?.weather;
    if(!bare||weather?.mode==='rain'||!weather){
      if(ice){ice=false;release();}
      check=-Infinity;
      return;
    }
    if(ms<check||ms-check>=1000){
      check=ms;
      const on=ms>=retry&&frozen(bare,weather);
      if(ice!==on){
        ice=on;
        if(on)return load(++generation,ms);
        release();
      }
    }
    active?.frame(ms,pos,h??globalThis.__game?.clockH?.()??12);
  }
  function floor(x,z){
    if(active?.inside(x,z))return water+active.level;
  }
  return {frame,floor,dispose(){gone=true;release();}};
}
