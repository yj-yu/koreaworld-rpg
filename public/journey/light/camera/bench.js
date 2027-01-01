// Lengths on both optical benches are centimetres. We draw the positive
// height axis upward, so an inverted image has a negative signed height.
export function pinhole({distance,depth,offset},height) {
  const scale=-depth/distance;
  return {
    center:offset*scale,
    height:height*scale,
    top:(offset+height/2)*scale,
    bottom:(offset-height/2)*scale,
    scale
  };
}

// Paraxial model for a thin positive lens. Distances are measured from
// the lens. The axial ray is undeviated and the parallel ray passes F.
export function lens({distance,screen,focal},height) {
  const virtual=distance<focal;
  const parallel=distance===focal;
  const image=parallel?Infinity:distance*focal/(distance-focal);
  const chief=-screen*height/distance;
  const marginal=height*(1-screen/focal);
  return {
    virtual,parallel,image,chief,marginal,
    split:Math.abs(chief-marginal),
    height:parallel?null:-image*height/distance,
    focused:distance>focal && Math.abs(chief-marginal)<1e-6
  };
}

// Whole-stop controls. The photographic markings are rounded. We use
// exact powers of two for light ratios rather than squaring the labels.
export const apertures=['2','2.8','4','5.6','8','11','16'];
export const speeds=['1/15','1/30','1/60','1/125','1/250','1/500','1/1000'];
export const gains=[100,200,400,800,1600,3200,6400];
export function exposure({iris,time,iso},scene) {
  const stops=scene.light+iso-iris-time;
  return {
    stops,brightness:2**stops,
    smear:scene.motion/Number(speeds[time].slice(2)),
    noise:iso>scene.grain,
    depth:iris>=scene.near,
    fast:time>=scene.freeze
  };
}

const pin=[
  // object height, distance, box depth, offset, available screen height
  [12,24,12,0,18],
  [8,24,18,4,16],
  [14,36,12,-3,14],
  [12,30,24,2,16],
  [16,42,18,-4,16],
  [10,18,18,-2,16],
  [8,30,30,3,14],
  [18,48,24,5,16]
];
const focus=[
  // focal length, object distance, screen distance, object height
  [6,12,12,3],
  [6,18,9,5],
  [8,12,24,3],
  [10,30,15,6],
  [12,20,30,4],
  [8,24,12,8],
  [9,12,36,2],
  [12,30,20,6]
];
const scenes=[
  // zero-gain reading, minimum shutter index, minimum iris, max gain, px/s
  [3,1,0,0,27],
  [2,2,0,1,54],
  [4,1,3,1,25],
  [1,3,0,2,110],
  [3,4,1,3,180],
  [5,2,4,2,42],
  [2,4,2,4,231],
  [3,5,3,5,450]
];
const range=(start,end,step=1)=>Array.from({length:1+Math.floor((end-start)/step)},(_,i)=>start+i*step);

export function bench(mode,level) {
  if (!Number.isInteger(level) || level<0 || level>7) throw new RangeError('Unknown scene');
  if (mode===0) {
    const [height,distance,depth,offset,frame]=pin[level];
    return {
      mode,level,height,frame,
      target:pinhole({distance,depth,offset},height),
      options:{
        distance:level<2?[distance]:range(12,48,6),
        depth:range(6,30,6),
        offset:level===0?[0]:range(-5,5)
      },
      start:{distance:level<2?distance:24,depth:6,offset:0}
    };
  }
  if (mode===1) {
    const [focal,distance,screen,height]=focus[level];
    return {
      mode,level,height,target:lens({distance,screen,focal},height),
      options:{
        distance:level<2?[distance]:range(6,36,2),
        screen:range(6,36),
        focal:level<3?[focal]:[6,8,9,10,12]
      },
      start:{distance:level<2?distance:10,screen:8,focal:level<3?focal:10}
    };
  }
  if (mode!==2) throw new RangeError('Unknown instrument');
  const [light,freeze,near,grain,motion]=scenes[level];
  return {
    mode,level,light,freeze,near,grain,motion,
    options:{iris:range(0,6),time:range(0,6),iso:range(0,grain)},
    start:{iris:0,time:0,iso:0}
  };
}

export function measure(b,p) {
  if (b.mode===0) {
    const r=pinhole(p,b.height);
    const fits=Math.max(Math.abs(r.top),Math.abs(r.bottom))<=b.frame/2;
    const centered=Math.abs(r.center-b.target.center)<1e-5;
    const sized=Math.abs(r.height-b.target.height)<1e-5;
    return {...r,fits,centered,sized,won:fits && centered && sized};
  }
  if (b.mode===1) {
    const r=lens(p,b.height);
    const sized=r.height!==null && Math.abs(r.height-b.target.height)<1e-5;
    return {...r,sized,won:r.focused && sized};
  }
  const r=exposure(p,b);
  return {...r,won:r.stops===0 && r.fast && r.depth && !r.noise};
}

export function legal(b,p) {
  return !!p && Object.keys(b.options).every(key=>b.options[key].includes(p[key]));
}

function checked(b,p) {
  return Object.fromEntries(Object.keys(b.options).map(key=>[key,p[key]]));
}

// Exhaustive search is tiny (at most 2,480 station settings). Prefer
// keeping a player's chosen knobs in place, then the shortest dial turns.
export function guidance(b,p) {
  const keys=Object.keys(b.options);
  let cost=Infinity;
  let best;
  const q={};
  function walk(i,score) {
    if (score>=cost) return;
    if (i===keys.length) {
      if (measure(b,q).won) {
        best={...q};
        cost=score;
      }
      return;
    }
    const key=keys[i];
    const choices=b.options[key];
    const from=choices.indexOf(p[key]);
    for (let k=0;k<choices.length;k++) {
      q[key]=choices[k];
      walk(i+1,score+(from===k?0:100+Math.abs(from-k)));
    }
  }
  walk(0,0);
  return best;
}

export function loadBench(b,draft) {
  const empty=()=>({p:{...b.start},past:[],moves:0});
  if (draft?.format!==1 || draft.mode!==b.mode || draft.level!==b.level ||
      !legal(b,draft.p) || !Array.isArray(draft.past) || draft.past.length>40 ||
      !draft.past.every(p=>legal(b,p)) ||
      !Number.isInteger(draft.moves) || draft.moves<draft.past.length ||
      draft.moves>999999) return empty();
  return {p:checked(b,draft.p),past:draft.past.map(p=>checked(b,p)),moves:draft.moves};
}

export function snapshot(b,state) {
  return {format:1,mode:b.mode,level:b.level,...state};
}

export function turn(b,state,key,value) {
  if (!Object.hasOwn(b.options,key) || !b.options[key].includes(value) ||
      state.p[key]===value) return state;
  return {
    p:{...state.p,[key]:value},
    moves:state.moves+1,
    past:[...state.past.slice(-39),state.p]
  };
}
export function rewind(state) {
  if (!state.past.length) return state;
  return {p:state.past.at(-1),past:state.past.slice(0,-1),moves:state.moves-1};
}
