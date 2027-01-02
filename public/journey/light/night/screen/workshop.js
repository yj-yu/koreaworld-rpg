import { light, panels, installation } from './installation.js';
import { fresh, restoreLog } from '../../color/journal.js';

export function welcome(level,draft) {
  if (draft!=null && (draft.v!==1 || ![0,1].includes(draft.brief))) return null;
  const brief=draft?.brief??0;
  const game=installation(level,brief);
  const log=restoreLog(game,draft?.log);
  if (!log || (draft!=null && !draft.log)) return null;
  const lens=draft===null || draft===undefined?0:draft.lens;
  if(lens!==null && !game.stage.views.includes(lens)) return null;
  return {game,log,lens};
}

export function switchBrief(level,brief) {
  const game=installation(level,brief);
  return {game,log:fresh(game),lens:0};
}

export function pack(game,log,lens) {
  return {v:1,brief:game.mode,log,lens};
}

export function swapKey(a,b) {
  return 's'+Math.min(a,b)+Math.max(a,b);
}

export function socket(i) {
  return panels[Math.floor(i/2)]+(i%2+1);
}

export function lamp(stage,state,i,lens) {
  const panel=Math.floor(i/2);
  const turn=state[stage.bulbs.length+panel];
  const bulb=stage.bulbs[state[i]];
  const [name,axis]=bulb;
  return {
    name,axis,angle:(axis+turn)%4,
    rgb:light(bulb,turn,null),seen:light(bulb,turn,lens)
  };
}

export function nextStep(t,key) {
  if(key[0]==='s') {
    return t(['램프 교환','Swap bulbs'])+' '+socket(Number(key[1]))+' ↔ '+socket(Number(key[2]));
  }
  return panels[key[1]]+' '+t(['등 회전','Rotate panel'])+' '+(key[2]==='+'?'+':'−')+'45°';
}
