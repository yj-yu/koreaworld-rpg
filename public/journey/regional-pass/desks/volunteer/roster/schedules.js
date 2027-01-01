// The register lists season ranges and language support, not live staffing
// or visitor demand. All rota limits, workloads and route queries here
// belong to the exercise. In particular no calendar dates are inferred.
const tongues = ['english','japanese','chinese'];
export const colours = ['blue','green','gold','red','violet'];

// A second visitor in the same period needs a second volunteer, including
// when both speak the same language. A return visit (third column) needs
// somebody from the preceding team to bring the case forward.
const summer = {
  id:'summer', hours:'summer',
  capacity:[2,2,2,2,2],
  away:[[],[],[],[],[]],
  periods:[
    ['map',0],
    [1,'route'],
    ['map',2],
    ['route',0],
  ],
};

const winter = {
  id:'winter', hours:'winter',
  capacity:[2,2,2,2,3],
  away:[[3],[4],[0],[0],[1]],
  periods:[
    [0,1],
    [1,'map',true],
    [2,'map',true],
    ['route',2,true],
    ['route',0,true],
  ],
};

const busy = {
  id:'relay', hours:'summer',
  capacity:[3,2,3,2,3],
  away:[[2,5],[3],[0],[4],[1]],
  periods:[
    [0,0],
    ['map',1,true],
    [1,2,true],
    ['route','map',true],
    ['route',0],
    [2,0,true],
  ],
};

export const chapters = [summer,winter,busy];

export function clock(minute) {
  const h = String(Math.floor(minute / 60)).padStart(2,'0');
  const m = String(minute % 60).padStart(2,'0');
  return h + ':' + m;
}

export function slots(pair, count) {
  if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(Number.isInteger)) return null;
  const [from,to] = pair;
  if (from < 0 || to >= 1440 || to - from < count) return null;
  const boundary = i => from + Math.floor((to-from) * i / count);
  return Array.from({length:count},(_,i)=>[boundary(i),boundary(i+1)]);
}

export function schedule(desk, route, chapter) {
  const { hours, periods, capacity, away, id } = chapter;
  const times = slots(desk[hours],periods.length);
  const flags = desk.languages || '';
  // Give priority to languages actually marked Y. Preserve the language
  // of an unsupported request while changing the job to a referral.
  const order = [0,1,2].sort((a,b)=>Number(flags[b] === 'Y') - Number(flags[a] === 'Y'));
  const skill = i => flags[order[i]] === 'Y' ? tongues[order[i]] : 'refer';
  function task(code) {
    if (typeof code === 'string') return { skill:code };
    return {
      skill:skill(code), language:tongues[order[code]],
      reported:flags[order[code]] ?? '?',
    };
  }
  const skills = [
    ['map',skill(0)],
    [skill(1),'refer'],
    [skill(2),'route'],
    ['map','refer'],
    ['route',skill(0)],
  ];
  const crew = colours.map((colour,i)=>({
    colour, skills:[...new Set(skills[i])], capacity:capacity[i], away:away[i],
  }));
  // A daily-open record and one without that mark use different stops
  // as examples. Neither is a promise that the office is open today.
  const stops = route.filter(Boolean);
  const offset = desk.daily ? 0 : 1;
  const calls = periods.map(([first,second,repeat],i)=>({
    interval:times?.[i] ?? null,
    tasks:[task(first),task(second)],
    repeat:!!repeat,
    stop:stops.length ? stops[(i+offset)%stops.length] : desk.area || desk.name,
  }));
  return { id, hours, crew, calls };
}
