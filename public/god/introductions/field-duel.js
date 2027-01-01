import { fingerprint } from './city-chain.js';
import { proofs } from './field-press.js';
import { analyst, guarantee, options, playableRoutes, scout } from './field-duel-plan.js';

const modes = ['pair','scout','analyst'];
const legal = (n,list) => Number.isInteger(n) && n >= 0 && n < list.length;
const copy = row => row.path.slice();

export function duelTable(sheet) {
  if (!sheet) return null;
  const routes = playableRoutes(sheet);
  if (routes.length < 2) return null;
  return { sheet,routes,plan:analyst(sheet) };
}

function player(routes) {
  return { pool:routes,history:[],paid:0 };
}

function purchase(sheet,state,target,column) {
  if (!legal(column,sheet.columns)) return false;
  const value = target.cells[column];
  const next = state.pool.filter(row => row.cells[column] === value);
  if (!next.length || next.length === state.pool.length) return false;
  const cost = sheet.columns[column].cost;
  state.history.push({ column,value,cost,before:state.pool.length,after:next.length });
  state.pool = next;
  state.paid += cost;
  return true;
}

function compare(a,b) {
  const diff = a.paid-b.paid || a.history.length-b.history.length;
  return diff === 0 ? null : diff < 0 ? 0 : 1;
}

function machine(table,mode,pool) {
  return mode === 'scout' ? scout(table.sheet,pool) : table.plan(pool).column;
}

function result(table,mode,secrets,players) {
  const { sheet,routes } = table;
  const body = ['DUEL1',sheet.area,sheet.legs,sheet.scale,sheet.stamp,mode,
    ...secrets.map(n => n.toString(36)),
    ...players.map(p => p.history.map(h => h.column.toString(36)).join(''))].join('-');
  return {
    code:body+'-'+fingerprint(body).toString(36),
    winner:compare(...players), mode,
    traces:players.map((p,i) => ({
      path:copy(routes[secrets[1-i]]),paid:p.paid,history:p.history.map(h => ({...h})),
    })),
  };
}

// Use a fresh view for each decision. A delayed button from the last
// handoff must never spend ink for the other detective.
export function duel(table,mode,computerPick) {
  if (!table || !modes.includes(mode)) return null;
  const { routes,sheet } = table;
  const cpu = mode !== 'pair';
  if (cpu && !legal(computerPick,routes)) return null;
  const secrets = [null,cpu ? computerPick : null];
  const players = [player(routes),player(routes)];
  let turn = 0, phase = 'choose', covered = true, version = 0;
  function reveal(token) {
    if (!covered || version !== token || phase === 'end') return false;
    covered = false;
    version++;
    return true;
  }
  function cover() {
    if (covered || phase === 'end') return false;
    covered = true;
    version++;
    return true;
  }
  function choose(token,pick) {
    if (phase !== 'choose' || token !== version || covered || !legal(pick,routes)) return false;
    secrets[turn] = pick;
    phase = secrets[1] == null ? 'choose' : 'ask';
    turn = phase === 'choose' ? 1 : 0;
    covered = !cpu;
    version++;
    return true;
  }
  function ask(token,column) {
    if (phase !== 'ask' || covered || token !== version) return false;
    if (!purchase(sheet,players[turn],routes[secrets[1-turn]],column)) return false;
    version++;
    if (cpu) {
      const peer = players[1];
      // One reply per human turn. Once the human has finished, the
      // machine answers its remaining questions without another tap.
      while (peer.pool.length > 1) {
        const move = machine(table,mode,peer.pool);
        if (!purchase(sheet,peer,routes[secrets[0]],move)) throw Error('Invalid detective policy');
        if (players[0].pool.length > 1) break;
      }
    } else if (players[1-turn].pool.length > 1) {
      turn = 1-turn;
      covered = true;
    }
    if (players.every(p => p.pool.length === 1)) {
      phase = 'end';
      covered = false;
    }
    return true;
  }
  function view() {
    const status = { phase,version,turn,covered,mode };
    if (phase === 'end') return { ...status,report:result(table,mode,secrets,players) };
    if (covered || phase === 'choose') return status;
    const current = players[turn];
    return {
      ...status, paid:current.paid,
      history:current.history.map(h => ({...h})),
      questions:options(sheet,current.pool),
      candidates:current.pool.map(copy),
      opponentFinished:players[1-turn].pool.length === 1,
    };
  }
  return { view,cover,reveal,choose,ask };
}

// A finished record can be viewed offline. Reconstruct every answer,
// fee and tie break; never accept a claimed score, winner or CPU move.
export function readDuel(sites,districts,text) {
  if (typeof text !== 'string' || text.length > 150) return null;
  const code = text.trim();
  const parts = code.split('-');
  if (parts.length !== 11 || parts[0] !== 'DUEL1' ||
      fingerprint(parts.slice(0,-1).join('-')).toString(36) !== parts[10]) return null;
  const mode = parts[5];
  if (!modes.includes(mode)) return null;
  const [area,legs,scale,stamp] = parts.slice(1,5).map(Number);
  const sheet = proofs(sites,districts,area,legs,scale);
  if (!sheet || sheet.stamp !== stamp) return null;
  const table = duelTable(sheet);
  if (!table) return null;
  const secrets = parts.slice(6,8).map(v => parseInt(v,36));
  if (secrets.some(i => !legal(i,table.routes))) return null;
  const players = [];
  for (let i = 0; i < 2; i++) {
    const sequence = parts[8+i];
    if (!sequence.length || sequence.length > sheet.columns.length) return null;
    const state = player(table.routes);
    for (const c of sequence) {
      const column = parseInt(c,36);
      if (state.pool.length === 1 || (i === 1 && mode !== 'pair' &&
          column !== machine(table,mode,state.pool))) return null;
      if (!purchase(sheet,state,table.routes[secrets[1-i]],column)) return null;
    }
    if (state.pool.length !== 1) return null;
    players.push(state);
  }
  const report = result(table,mode,secrets,players);
  return report.code === code ? { table,report } : null;
}

export function reviewTurn(table,trace,step) {
  if (!trace || !legal(step,trace.history)) return null;
  let pool = table.routes;
  for (const { column,value } of trace.history.slice(0,step)) {
    pool = pool.filter(r => r.cells[column] === value);
  }
  const actual = trace.history[step];
  const advice = table.plan(pool);
  if (advice?.column == null) return null;
  const price = col => guarantee(table.sheet,pool,col,table.plan);
  const played = price(actual.column);
  if (!played) return null;
  return {
    before:pool.length,played,advice,preferred:price(advice.column),
    excess:played.worst-advice.worst,
    survivors:pool.filter(r => r.cells[actual.column] === actual.value).map(copy),
  };
}
