import { scenes } from './story.js';
import { transmission } from '../../waves/physics.js';
import { equals, validVector } from '../../color/spectra.js';

const bulbs={
  R:[2,0,0], G:[0,2,0], B:[0,0,2], C:[0,2,2],
  M:[2,0,2], Y:[2,2,0], W:[2,2,2]
};
export const panels='ABCD';

export function light([name,axis],turn,lens) {
  // For multiples of 45°, cos² is exactly 0, 1/2 or 1.
  // Quantize only to remove floating point roundoff in those cases.
  const ratio=lens==null?1:transmission(3*(axis+turn),3*lens);
  return bulbs[name].map(n=>Math.round(n*ratio));
}

function illuminate(stage,left,right,turn,lens) {
  const a=light(stage.bulbs[left],turn,lens);
  const b=light(stage.bulbs[right],turn,lens);
  return a.map((n,i)=>n+b[i]);
}

export function picture(stage,state,lens) {
  return stage.motifs.map((_,i)=>illuminate(stage,state[2*i],state[2*i+1],state[stage.bulbs.length+i],lens));
}

export function matches(current,target) {
  return current.every((rgb,i)=>equals(rgb,target[i]));
}

function valid(stage,state) {
  const size=stage.bulbs.length;
  if(!validVector(state,size+stage.motifs.length)) return false;
  const order=state.slice(0,size);
  return new Set(order).size===size && order.every(id=>id>=0 && id<size) &&
    state.slice(size).every(turn=>turn>=0 && turn<4);
}

function move(stage,state,key) {
  if(typeof key!=='string') return null;
  const next=state.slice();
  if(/^s[0-7][0-7]$/.test(key)) {
    const i=Number(key[1]),j=Number(key[2]);
    if(i>=j || j>=stage.bulbs.length || Math.floor(i/2)===Math.floor(j/2)) return null;
    [next[i],next[j]]=[next[j],next[i]];
  } else if(/^t[0-3][+-]$/.test(key)) {
    const index=stage.bulbs.length+Number(key[1]);
    if(index>=state.length) return null;
    next[index]=(state[index]+(key[2]==='+'?1:3))%4;
  } else return null;
  return next;
}

// The order of bulbs in a panel has no optical effect. Enumerate
// compatible unordered pairs per panel before combining disjoint sets.
function options(stage,panel) {
  const choices=[];
  for(let a=0;a<stage.bulbs.length;a++) for(let b=a+1;b<stage.bulbs.length;b++) {
    for(let turn=0;turn<4;turn++) {
      if(stage.views.every(lens=>equals(illuminate(stage,a,b,turn,lens),stage.targets[lens][panel]))) {
        choices.push({a,b,turn});
      }
    }
  }
  return choices;
}

function compatible(stage) {
  const candidates=stage.motifs.map((_,i)=>options(stage,i));
  const arrangements=[];
  function visit(pairs,mask) {
    if(pairs.length===candidates.length) {
      arrangements.push(pairs);
      return;
    }
    for(const pair of candidates[pairs.length]) {
      const bits=(1<<pair.a)|(1<<pair.b);
      if(!(mask & bits)) visit([...pairs,pair],mask|bits);
    }
  }
  visit([],0);
  return arrangements;
}

function solve(stage,state,arrangements) {
  let best=null;
  for(const pairs of arrangements) {
    const turns=[];
    pairs.forEach(({turn},i)=>{
      const delta=(turn-state[stage.bulbs.length+i]+4)%4;
      if(delta===3) turns.push('t'+i+'-');
      else for(let n=0;n<delta;n++) turns.push('t'+i+'+');
    });
    // Try both socket orders. Sorting a permutation by exchanges gives
    // a shortest path. Any within-panel exchange can instead be omitted
    // by choosing the opposite socket order for the same final picture.
    for(let mask=0;mask<(1<<pairs.length);mask++) {
      const order=pairs.flatMap(({a,b},i)=>mask&(1<<i)?[b,a]:[a,b]);
      const prep=[];
      const next=state.slice(0,stage.bulbs.length);
      let legal=true;
      for(let i=0;i<order.length;i++) {
        const j=next.indexOf(order[i]);
        if(i===j) continue;
        if(Math.floor(i/2)===Math.floor(j/2)) {
          legal=false;
          break;
        }
        prep.push('s'+i+j);
        [next[i],next[j]]=[next[j],next[i]];
      }
      if(legal && (!best || prep.length+turns.length<best.length)) best=prep.concat(turns);
    }
  }
  return best;
}

export function installation(level,brief) {
  if(!Number.isInteger(level)||!scenes[level]||![0,1].includes(brief)) throw new RangeError('Unknown commission');
  const {briefs,...source}=scenes[level];
  const {plan,...order}=briefs[brief];
  const targets={};
  for(const lens of [null,...source.views]) targets[lens]=picture(source,plan,lens);
  const stage={...source,targets,order,names:briefs.map(b=>b.name)};
  const arrangements=compatible(stage);
  return {
    mode:brief,level,stage,valid:state=>valid(stage,state),
    move:(state,key)=>move(stage,state,key),
    won:state=>stage.views.every(lens=>matches(picture(stage,state,lens),targets[lens])),
    solve:state=>solve(stage,state,arrangements)
  };
}
