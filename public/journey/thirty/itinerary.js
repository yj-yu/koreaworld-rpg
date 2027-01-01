// Codes describe only the selected exercises, never progress, answers or
// account information. Keep these codes stable when the hub is reordered.
const symbols = {
  transfer:'T',dispatch:'D',platform:'P',letters:'L',repair:'R',
  depot:'E',studio:'M',signs:'S',cabin:'C',timing:'W'
};
const decode = new Map(Object.entries(symbols).map(([game,symbol])=>[symbol,game]));
export const maximum = 12;

function token(item) {
  if (!item || !Object.hasOwn(symbols,item.game) ||
      typeof item.game!=='string' || typeof item.hold!=='boolean' ||
      !Number.isInteger(item.level) || item.level<0 || item.level>=8) {
    throw new RangeError('Invalid timetable item');
  }
  return symbols[item.game]+(item.level+1)+(item.hold?'B':'A');
}

export function encode(items) {
  if (!Array.isArray(items) || !items.length || items.length>maximum) {
    throw new RangeError('Invalid timetable length');
  }
  const tokens = items.map(token);
  if (new Set(tokens).size!==tokens.length) throw new RangeError('Repeated exercise');
  return 'BUS1-'+tokens.join('-');
}

export function parseCode(value) {
  if (typeof value!=='string' || value.length>90) return null;
  const code = value.trim().toUpperCase();
  const parts = code.split('-');
  if (parts.shift()!=='BUS1' || !parts.length || parts.length>maximum ||
      new Set(parts).size!==parts.length) return null;
  const items = [];
  for (const part of parts) {
    if (!/^[A-Z][1-8][AB]$/.test(part) || !decode.has(part[0])) return null;
    items.push({game:decode.get(part[0]),level:Number(part[1])-1,hold:part[2]==='B'});
  }
  return items;
}

export function suggested(level) {
  const item = (game,hold,n=level)=>({game,hold,level:n});
  const pair = game=>[item(game,false),item(game,true)];
  const later = (level+1)%8;
  return [
    {
      name:['한 정류장의 두 시간표','Two clocks at one stop'],
      note:['같은 퍼즐에서 출발을 바꾸고 결과를 비교하세요.',
        'Change departure and compare both versions of each puzzle.'],
      items:[...pair('transfer'),...pair('platform'),...pair('dispatch')]
    },
    {
      name:['잃어버린 저녁','The lost evening'],
      note:['승객의 하루를 복원한 뒤 약속을 다시 잡아 보세요.',
        'Recover the evening, then rearrange the meetings.'],
      items:[item('letters',false),item('timing',false),item('studio',true),item('letters',true)]
    },
    {
      name:['첫차 준비부터 대체 수송까지','From charging to relief'],
      note:['전력을 나누고 차량을 보내고 끊긴 구간을 이으세요.',
        'Allocate power, send the fleet and cover the interruption.'],
      items:[item('depot',false),item('dispatch',true),item('repair',true),item('repair',false,later)]
    },
    {
      name:['문 앞에서 좌석까지','From entrance to seat'],
      note:['걷는 길과 표지판을 설계한 뒤 차 안의 공간까지 살펴보세요.',
        'Build a path, guide people through the hall and make room on board.'],
      items:[item('platform',true),item('signs',true),item('cabin',true),item('cabin',false,later)]
    }
  ];
}

export function progress(journal,items) {
  const rows = items.map(item=>{
    const {level,game,hold} = item;
    const best = journal.record(level,game,hold);
    return {...item,best,draft:journal.inProgress(level,game,hold)};
  });
  const done = rows.filter(row=>row.best).length;
  const next = rows.findIndex(row=>!row.best);
  return {rows,done,next,complete:next===-1 && done>0};
}

// Editor transactions only affect a temporary list until Save is pressed.
// An invalid paste never replaces the player's current selection.
export function editor(saved) {
  const original = saved ? parseCode(saved) : [];
  if (!original) throw new RangeError('Unknown itinerary');
  let history = [original];
  let index = 0;
  const current = ()=>history[index];
  const copy = ()=>current().map(item=>({...item}));
  const code = ()=>current().length ? encode(current()) : '';
  function change(items) {
    const next = items.length ? encode(items) : '';
    if (next===code()) return false;
    history.splice(index+1);
    history.push(items);
    if (history.length>40) history.shift();
    index = history.length-1;
    return true;
  }
  function load(text) {
    const items = parseCode(text);
    if (!items) return false;
    change(items);
    return true;
  }
  function add(item,both=false) {
    const items = copy();
    const additions = both ? [{...item,hold:false},{...item,hold:true}] : [item];
    for (const candidate of additions) {
      const id = token(candidate);
      if (!items.some(x=>token(x)===id)) {
        if (items.length===maximum) return 'full';
        items.push({game:candidate.game,level:candidate.level,hold:candidate.hold});
      }
    }
    return change(items) ? 'added' : 'duplicate';
  }
  function remove(i) {
    if (!Number.isInteger(i) || !current()[i]) return false;
    const items = copy();
    items.splice(i,1);
    return change(items);
  }
  function move(i,delta) {
    const j = i+delta;
    if (!Number.isInteger(i) || ![-1,1].includes(delta) || !current()[i] || !current()[j]) return false;
    const items = copy();
    [items[i],items[j]] = [items[j],items[i]];
    return change(items);
  }
  function undo(delta) {
    if (![-1,1].includes(delta) || !history[index+delta]) return false;
    index += delta;
    return true;
  }
  return {
    load,add,remove,move,undo,
    get items() { return copy(); },
    get changed() { return code()!==(saved || ''); },
    get code() { return code(); },
    get previous() { return index>0; },
    get next() { return index+1<history.length; }
  };
}
