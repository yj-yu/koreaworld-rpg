import {blueprint,canInstall,readySlots,randomSequence,shuffle} from './plans.js';
import {inventory,nextCut,prepareStock} from './cutting.js';
import {makeJig,adjustment,slide} from './fitting.js';

export function commission(seed,level,month,kind) {
  const draw=randomSequence(seed^Math.imul(month,0x9e3779b1)^Math.imul(kind+1,0x45d9f3b));
  const joints=blueprint(kind,level,draw);
  const stock=shuffle(prepareStock(shuffle(joints.map(j=>j.length),draw),draw),draw);
  const jig=makeJig(level,draw);
  const best=nextCut({joints,stock},inventory({joints,stock},[])).saved;
  return {joints,kind,stock,jig,best,minimum:adjustment(jig,jig.initial).steps};
}

export function begin(job) {
  return {phase:'cut',cuts:[],joins:[],slides:[],pads:job.jig.initial};
}

export function advance(job,state,action) {
  const {phase,cuts,joins,slides,pads}=state;
  if (action.type==='undo') {
    if (phase==='cut'&&cuts.length) return {...state,cuts:cuts.slice(0,-1)};
    if (phase==='join'&&joins.length) return {...state,joins:joins.slice(0,-1)};
    if (phase==='level'&&slides.length) return {...state,slides:slides.slice(0,-1),pads:slides.at(-1)};
  }
  if (phase==='cut') {
    if (action.type==='cut') {
      const next=cuts.concat({board:action.board,piece:action.piece});
      if (inventory(job,next)) return {...state,cuts:next};
    }
    if (action.type==='next'&&cuts.length===job.joints.length) return {...state,phase:'join'};
  }
  if (phase==='join') {
    if (action.type==='join') {
      const {piece,index}=action;
      if (job.joints[piece]&&!joins.some(j=>j.piece===piece)&&
          canInstall(job,joins.map(j=>j.index),index,job.joints[piece])) {
        return {...state,joins:joins.concat({piece,index})};
      }
    }
    if (action.type==='next'&&joins.length===job.joints.length) return {...state,phase:'level'};
    if (action.type==='previous') return {...state,phase:'cut',joins:[]};
  }
  if (phase==='level') {
    if (action.type==='slide') {
      const next=slide(pads,action.from,action.to);
      if (next!==pads) return {...state,pads:next,slides:slides.slice(-99).concat([pads])};
    }
    if (action.type==='next'&&!adjustment(job.jig,pads).steps) return {...state,phase:'receipt'};
  }
  return state;
}

export function remainingParts(job,state) {
  return state.cuts.filter(c=>!state.joins.some(j=>j.piece===c.piece)).map(c=>c.piece);
}

export function guide(job,state) {
  if (state.phase==='cut'&&state.cuts.length<job.joints.length) {
    const plan=nextCut(job,inventory(job,state.cuts));
    return plan&&plan.saved===job.best?{type:'cut',...plan}:{type:'undo'};
  }
  if (state.phase==='join'&&state.joins.length<job.joints.length) {
    const slot=readySlots(job.joints,state.joins.map(j=>j.index))[0];
    const piece=remainingParts(job,state).find(i=>job.joints[i].length===slot.length);
    return {type:'join',piece,index:slot.index};
  }
  if (state.phase==='level') {
    const {move}=adjustment(job.jig,state.pads);
    if (move) return {type:'slide',...move};
  }
  return {type:'next'};
}

export function results(job,state) {
  const {saved,dust,scrap}=inventory(job,state.cuts);
  const stars=state.phase!=='receipt'?0:
    1+Number(saved===job.best)+Number(state.slides.length===job.minimum);
  return {saved,dust,scrap,stars};
}
