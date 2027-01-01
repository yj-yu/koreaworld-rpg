import { fingerprint } from './city-chain.js';
import { fieldCourse } from './field-course.js';

// A contact sheet has two rows of three frames. A is the studio and
// cannot be visited again. The grain and edge marks survive on separate
// negatives, each of which leaves multiple paths even when fully read.
function permutations(length) {
  const paths = [];
  function extend(path) {
    if (path.length > length) return paths.push(path);
    for (let i = 1; i <= 5; i++) if (!path.includes(i)) extend([...path,i]);
  }
  extend([0]);
  return paths;
}

function sheet(course, edition) {
  const ids = [0,1,2,3,4,5];
  const at = i => course.stops[i].place;
  const x = i => at(i).lon * .79, y = i => at(i).lat;
  const across = [x, i => x(i)+y(i), i => x(i)-y(i)][edition];
  const above = [y, i => y(i)-x(i), i => y(i)+x(i)][edition];
  ids.sort((a,b) => above(b)-above(a) || a-b);
  const result = [];
  for (const row of [0,1]) {
    const group = ids.slice(3*row,3*row+3);
    group.sort((a,b) => across(a)-across(b) || a-b);
    group.forEach((id,col) => { result[id] = [row,col]; });
  }
  return result;
}

function evidence(cells, answer, paths) {
  const cards = [];
  for (const side of [0,1]) {
    const value = (p,i) => cells[p[i]][side];
    const add = (a,b,read) => {
      const result = read(answer);
      const matches = paths.map(p => read(p) === result);
      if (matches.every(Boolean)) return;
      cards.push({ id: cards.length, side, a, b, result, matches });
    };
    for (let i = 1; i < answer.length; i++) add(i,0,p => value(p,i));
    // Adjacent-frame clues can rule out paths on two legs in one call.
    for (let i = 1; i < answer.length-1; i++) {
      add(i,i+1,p => Math.sign(value(p,i+1) - value(p,i)));
    }
  }
  return cards;
}

export function contactCase(sites, districts, index) {
  if (!Number.isInteger(index) || index < 0 || index >= districts.length * 9) return null;
  const area = Math.floor(index/9), level = Math.floor(index/3)%3, edition = index%3;
  const course = fieldCourse(sites,districts[area],level);
  if (!course) return null;
  const cells = sheet(course,edition);
  const paths = permutations(level+2);
  const key = fingerprint([course.district,level,course.stops.map(s => s.place),cells]);
  // Three distinct editions per district and length. Keep the solo
  // solution out of the pool so reading a solo hint cannot solve a pair.
  const pool = paths.filter(p => p.join() !== course.path.join());
  const offset = fingerprint([course.district,level]) % pool.length;
  const answer = pool[(offset+edition) % pool.length];
  const cards = evidence(cells,answer,paths);
  return { index, area, level, edition, course, paths, cells, cards,
    stamp: fingerprint([key,index,answer,cards.map(c => c.result)]) };
}

export function narrowContact(film, ids) {
  if (!Array.isArray(ids) || ids.some(id => !Number.isInteger(id) || !film.cards[id])) return null;
  return film.paths.map((_,i) => i).filter(i => ids.every(id => film.cards[id].matches[i]));
}

export function contactOptions(film, pool, side) {
  const options = [];
  for (const card of film.cards) {
    if (card.side !== side) continue;
    const left = pool.filter(i => card.matches[i]);
    if (left.length < pool.length) options.push({ id: card.id, left });
  }
  return options;
}

// The remaining pool determines exactly which clues can still help.
// A useless broadcast cannot change the next decision, so skip a side
// automatically when all its information has already become public.
export function nextContact(film, pool, preferred) {
  if (pool.length <= 1) return null;
  for (const side of [preferred,1-preferred]) {
    const options = contactOptions(film,pool,side);
    if (options.length) return { side, options };
  }
  return null;
}

export function shortestContact(film, pool, preferred = 0) {
  const memo = new Map();
  function search(left,side) {
    if (left.length === 1) return [];
    const key = side + '/' + left.join('.');
    if (memo.has(key)) return memo.get(key);
    const turn = nextContact(film,left,side);
    if (!turn) return null;
    let best = null;
    for (const move of turn.options.sort((a,b) => a.left.length - b.left.length)) {
      const tail = search(move.left,1-turn.side);
      if (tail && (!best || tail.length + 1 < best.length)) best = [move.id,...tail];
      if (best?.length === 1) break;
    }
    memo.set(key,best);
    return best;
  }
  return search(pool,preferred);
}

function initial(film) {
  const pool = narrowContact(film,[]);
  return { pool, turn: nextContact(film,pool,0), ids: [], history: [] };
}

function broadcast(film, state, id) {
  const move = state.turn?.options.find(o => o.id === id);
  if (!move) return null;
  return { pool: move.left, turn: nextContact(film,move.left,1-state.turn.side),
    ids: [...state.ids,id], history: [...state.history, { id, before:state.pool.length, after:move.left.length }] };
}

export function replayContact(film, ids) {
  if (!Array.isArray(ids) || ids.length > film.cards.length) return null;
  let state = initial(film);
  for (const id of ids) {
    state = broadcast(film,state,id);
    if (!state) return null;
  }
  return state;
}

export function contactCode(film, ids) {
  if (!replayContact(film,ids)) return null;
  const body = [film.index.toString(36),film.stamp.toString(36),ids.map(n => n.toString(36)).join('')].join('.');
  return 'FRAME1/' + body + '/' + fingerprint(body).toString(36);
}

export function readContact(sites,districts,code) {
  if (typeof code !== 'string' || code.length > 60 ||
      !/^FRAME1\/[a-z0-9]{1,2}\.[a-z0-9]{1,7}\.[a-z0-9]{0,14}\/[a-z0-9]{1,7}$/.test(code)) return null;
  const [,body,check] = code.split('/');
  if (check !== fingerprint(body).toString(36)) return null;
  const [raw,stamp,moves] = body.split('.');
  const film = contactCase(sites,districts,parseInt(raw,36));
  if (!film || film.stamp.toString(36) !== stamp) return null;
  const ids = [...moves].map(c => parseInt(c,36));
  if (contactCode(film,ids) !== code) return null;
  return { film, ids };
}
