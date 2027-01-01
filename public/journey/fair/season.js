// A run belongs to the game, not to a real event or a ticketing account.
export const tents = ['stage','kitchen','parade','crew'];
export const workshops=['backstage','garden','craft'];
export const storageKey = 'seoulworld-rpg.district-fair.v1';
export const seasons = [
  ['달빛 마당','Moonlit square'], ['연날리기 잔치','Kite carnival'],
  ['새싹 나들이','First shoots'], ['꽃비 소풍','Petal picnic'],
  ['초록 운동회','Green field day'], ['물길 산책','Waterside walk'],
  ['별밤 장터','Starlight stalls'], ['그늘 잔치','Summer shade'],
  ['가을 편지','Autumn letters'], ['단풍 마당','Maple courtyard'],
  ['온기 나눔','Sharing warmth'], ['겨울 소원','Winter wishes'],
];
export function theme(month,en) { return seasons[month-1][Number(en)]; }

export function edition(district,month,level) {
  return [district,month,level].join('/');
}

export function seedOf(run,tent) {
  let seed = 17;
  for (const char of edition(run.district,run.month,run.level)+'/'+run.round+'/'+tent) {
    seed = (Math.imul(seed,31) + char.charCodeAt(0)) >>> 0;
  }
  return seed || 1;
}

export function total(run) {
  return run.results.reduce((sum,result)=>sum+result.stars,0);
}

export function empty() {
  return {round:0,active:null,book:[]};
}

function valid(run,districts) {
  return run && districts.has(run.district) && Number.isInteger(run.month) && run.month>0 &&
    run.month<=12 && [1,2,3].includes(run.level) && Number.isSafeInteger(run.round) &&
    run.round>0 && run.round<1e9 && Array.isArray(run.results) &&
    new Set(run.results.map(r=>r?.tent)).size===run.results.length &&
    run.results.every(r=>r && tents.includes(r.tent) && [1,2,3].includes(r.stars)) &&
    (!run.results.some(r=>r.tent==='crew') || run.results[3]?.tent==='crew');
}

export function decode(raw,districts) {
  if (!raw) return empty();
  const data = JSON.parse(raw);
  if (!data || !Number.isSafeInteger(data.round) || data.round<0 || data.round>=1e9 ||
      !Array.isArray(data.book) || data.book.length>120 ||
      (data.active!==null && (!valid(data.active,districts) || data.active.round!==data.round ||
        data.active.results.length>=tents.length))) throw Error('Invalid fair save');
  const ids = new Set();
  for (const run of data.book) {
    if (run.encore!==undefined && (!Array.isArray(run.encore) || run.encore.length!==3 ||
      !run.encore.every(n=>Number.isInteger(n) && n>=0 && n<=3))) throw Error('Invalid workshop log');
    if (!valid(run,districts) || run.round>data.round || run.results.length!==tents.length ||
        (data.active && run.round===data.round) || ids.has(run.round)) throw Error('Invalid fair album');
    ids.add(run.round);
  }
  return data;
}

// Preserve the best showing for the same town, theme and level. Replays
// on ties keep the latest order, so visitors can try a different route.
export function begin(data,district,month,level) {
  if (data.active) throw Error('Festival in progress');
  const round = data.round+1;
  return {...data,round,active:{round,district,month,level,results:[]}};
}
export function finish(data,tent,stars) {
  const run = data.active;
  if (!run || !tents.includes(tent) || ![1,2,3].includes(stars) ||
      run.results.some(r=>r.tent===tent) || (tent==='crew' && run.results.length!==3))
    throw Error('Unexpected festival result');
  const completed = {...run,results:[...run.results,{tent,stars}]};
  if (completed.results.length<tents.length) return {...data,active:completed};
  const key = item=>edition(item.district,item.month,item.level);
  const previous = data.book.find(r=>key(r)===key(run));
  const book = previous && total(previous)>total(completed) ? data.book :
    [{...completed,encore:previous?.encore || [0,0,0]},...data.book.filter(r=>key(r)!==key(run))].slice(0,120);
  return {...data,active:null,book};
}

export function progress(book) {
  const districts = new Set(), months = new Set(), perfect = new Set();
  let stars = 0;
  for (const run of book) {
    districts.add(run.district);
    months.add(run.month);
    stars+=total(run);
    if (total(run)===12) perfect.add(run.district);
  }
  return {places:districts.size,months:months.size,perfect:perfect.size,stars};
}

// A blocked storage API leaves a playable session. Unreadable or newer
// saves must never be replaced by a session opened in another tab.
export function ledger(storage,districts) {
  let raw, data = empty(), offline=false;
  try {
    raw=storage.getItem(storageKey);
    data=decode(raw,districts);
  } catch {
    offline=true;
  }
  return {
    get data() { return data; },
    get offline() { return offline; },
    commit(next) {
      const encoded=JSON.stringify(next);
      const checked=decode(encoded,districts);
      if (!offline) {
        try {
          if (raw!==storage.getItem(storageKey)) offline=true;
          else {
            storage.setItem(storageKey,encoded);
            raw=encoded;
          }
        } catch {
          offline=true;
        }
      }
      data=checked;
    },
  };
}

export function recordEncore(data,run,workshop,stars) {
  const i=workshops.indexOf(workshop);
  if (i<0 || ![1,2,3].includes(stars)) throw Error('Bad workshop');
  const pos=data.book.findIndex(item=>item.round===run.round);
  if (pos<0) throw Error('Missing poster');
  const book=data.book.slice();
  const encore=(book[pos].encore || [0,0,0]).slice();
  encore[i]=Math.max(stars,encore[i]);
  book[pos]={...book[pos],encore};
  return {...data,book};
}
