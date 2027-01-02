// Each bench owns its draft. A tab editing a different experiment cannot
// overwrite this one by saving a stale copy of the whole museum.
export const rooms = ['mirror','shadow','color','camera','water','sun','waves','motion'];
export const prefix = 'koop.light-workshop.1/';
export const glass = rooms.flatMap(room =>
  Array.from({length:3}, (_, mode) => ({room,mode})));
export const stops = glass.flatMap(({room,mode}) =>
  Array.from({length:8}, (_,level) => ({room,mode,level})));

export function indexOf(place) {
  const room = rooms.indexOf(place?.room);
  if (room < 0 || !Number.isInteger(place.mode) || place.mode < 0 || place.mode >= 3 ||
      !Number.isInteger(place.level) || place.level < 0 || place.level >= 8) return -1;
  return room * 24 + place.mode * 8 + place.level;
}

function validMoves(value) {
  return Number.isSafeInteger(value) && value >= 0 && value <= 10000000;
}

function asDraft(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  try {
    const text=JSON.stringify(value);
    if (text.length > 16384) return null;
    const copy=JSON.parse(text);
    if (copy && typeof copy==='object' && !Array.isArray(copy)) return copy;
  } catch {}
  return null;
}

function readSlot(raw) {
  let value;
  try {
    if (typeof raw==='string' && raw.length<20000) value=JSON.parse(raw);
  } catch {}
  const valid=value?.version===1;
  const best=valid && validMoves(value.best) ? value.best : null;
  const draft=valid ? asDraft(value.draft) : null;
  return {best,draft};
}

export function shelf(storage, onFailure=()=>{}) {
  const fallback=new Map();
  let warned=false;
  function fail() {
    if (warned) return;
    warned=true;
    onFailure();
  }
  function read(name) {
    if (fallback.has(name)) return fallback.get(name);
    try { return storage.getItem(prefix+name); }
    catch { fail(); return null; }
  }
  function write(name,value) {
    try {
      if (value==null) storage.removeItem(prefix+name);
      else storage.setItem(prefix+name,value);
      fallback.delete(name);
    } catch {
      fallback.set(name,value);
      fail();
    }
  }
  function key(place) {
    const id=indexOf(place);
    if (id===-1) throw new RangeError('Invalid bench');
    return place.room+'/'+place.mode+'/'+place.level;
  }
  function status(place) {
    return readSlot(read(key(place)));
  }
  function store(place,slot) {
    const empty=slot.draft===null && slot.best===null;
    write(key(place), empty ? null : JSON.stringify({version:1,...slot}));
  }
  function save(place,value) {
    const draft=asDraft(value);
    if (value!==null && !draft) return false;
    store(place,{...status(place),draft});
    if (draft) write('last',String(indexOf(place)));
    else if (read('last')===String(indexOf(place))) write('last',null);
    return true;
  }
  function finish(place,moves) {
    if (!validMoves(moves)) return null;
    const previous=status(place).best;
    const best=Math.min(previous??moves,moves);
    store(place,{best,draft:null});
    if (read('last')===String(indexOf(place))) write('last',null);
    return {previous,best,moves};
  }
  function resume() {
    const id=read('last');
    const place=typeof id==='string' && /^\d{1,3}$/.test(id) ? stops[Number(id)] : null;
    if (place && status(place).draft) return place;
    return stops.find(s=>status(s).draft) ?? null;
  }
  function summary() {
    return stops.map(place=>{
      const {draft,best}=status(place);
      return {...place,started:!!draft,best};
    });
  }
  return {
    status,save,finish,resume,summary,
    show(id) {
      if(!Number.isInteger(id)||id<0||id>=16) throw new RangeError('Unknown scene');
      const key='night/'+id;
      const status=()=>readSlot(read(key));
      return {
        status,
        save(value) {
          const draft=asDraft(value);
          if(value!==null && !draft) return false;
          const {best}=status();
          write(key,best===null&&!draft?null:JSON.stringify({version:1,draft,best}));
          return true;
        },
        finish(moves) {
          if(!validMoves(moves)) return null;
          const previous=status().best;
          const best=Math.min(previous??moves,moves);
          write(key,JSON.stringify({version:1,best,draft:null}));
          return {previous,moves,best};
        }
      };
    },
    maker(room) {
      if (!rooms.includes(room)) throw new RangeError("Unknown studio");
      return {
        restore:readSlot(read("maker/"+room)).draft,
        save(value) {
          const draft=asDraft(value);
          if (value!==null && !draft) return false;
          write("maker/"+room,draft?JSON.stringify({version:1,draft}):null);
          return true;
        }
      };
    },
    get temporary(){ return warned; },
    course:()=>parseCourse(read('course')),
    setCourse(course) {
      if (!course.length) { write('course',null); return; }
      write('course',courseCode(course));
    }
  };
}

// A tour shares only the locations, never someone else's progress or text.
// Two base-36 digits per location let the code fit on a small paper ticket.
const digits=n=>n.toString(36).toUpperCase().padStart(2,'0');
export const capacity=12;
export function courseCode(course) {
  const ids=course.map(indexOf);
  if (ids.includes(-1) || ids.length<1 || ids.length>capacity ||
      new Set(ids).size!==ids.length) throw new RangeError('Invalid tour');
  const check=ids.reduce((n,id)=>(n*101+id+1)%1291,1);
  return ['L1',...ids.map(digits),digits(check)].join('-');
}
export function parseCourse(code) {
  if (typeof code!=='string'||code.length>80) return [];
  const text=code.trim().toUpperCase();
  if (!/^L1(?:-[A-Z0-9]{2}){2,13}$/.test(text)) return [];
  const list=text.split('-').slice(1,-1).map(id=>stops[parseInt(id,36)]);
  try { return courseCode(list)===text ? list : []; }
  catch { return []; }
}

export function nextStop(list,place,summary) {
  const id=indexOf(place);
  const current=list.findIndex(s=>indexOf(s)===id);
  if (current<0) return null;
  for (let n=1;n<list.length;n++) {
    const target=list[(current+n)%list.length];
    if (summary[indexOf(target)]?.best===null) return target;
  }
  return null;
}
