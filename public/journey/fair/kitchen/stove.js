import {draw, shuffle, stations} from './pantry.js';

// One prep cook. A second person transfers each tray to its station.
// The tray queues at that station if an earlier batch is not ready yet.
export function kitchenClock() {
  return { prep:0, tools:stations.map(()=>0), late:0, finish:0 };
}

export function fire(clock, ticket) {
  const {dish,due}=ticket;
  const ready=clock.prep+dish.prep;
  const start=Math.max(clock.tools[dish.station],ready);
  const end=start+dish.heat;
  const tools=clock.tools.slice();
  tools[dish.station]=end;
  const delay=Math.max(0,end-due);
  return {
    prepped:clock.prep, ready, start, end, delay,
    clock:{prep:ready,tools,late:clock.late+delay,finish:Math.max(clock.finish,end)}
  };
}

export function simulate(tickets, order) {
  let clock=kitchenClock();
  const rows=[];
  const seen=new Set();
  for (const id of order) {
    if (!Number.isInteger(id) || !tickets[id] || seen.has(id)) throw Error('Unknown or duplicate ticket');
    const step=fire(clock,tickets[id]);
    rows.push({...step,id});
    clock=step.clock;
    seen.add(id);
  }
  return {...clock,rows};
}

// Find the fastest all-on-time schedule. The bit mask prevents reusing a
// ticket. Bound cost by seven tickets, and prune missed windows immediately.
export function schedules(tickets) {
  const paths=[];
  const order=[];
  let best=Infinity;
  function visit(clock, mask) {
    if (clock.late || clock.finish>best) return;
    if (order.length===tickets.length) {
      if (clock.finish<best) paths.length=0;
      best=clock.finish;
      paths.push(order.slice());
      return;
    }
    for (let id=0;id<tickets.length;id++) {
      if (mask & (1<<id)) continue;
      order.push(id);
      visit(fire(clock,tickets[id]).clock,mask | (1<<id));
      order.pop();
    }
  }
  visit(kitchenClock(),0);
  return {paths,best};
}

export function ticketsFor(seed,level,menu) {
  const rand=draw(seed ^ 0x957da4);
  const extra=shuffle(menu,rand).slice(0,2);
  const tickets=shuffle(menu.concat(extra),rand).map((dish,id)=>({id,dish,due:Infinity}));
  // Construct deadlines around a valid run, and conceal its sequence behind
  // shuffled ticket numbers. Times are deliberately abstract festival turns.
  const hidden=shuffle(tickets.map(t=>t.id),rand);
  const base=simulate(tickets,hidden);
  for (const {id,end} of base.rows) tickets[id].due=end+rand(5-level);
  return tickets;
}

// Route hints can back out of an impossible prefix. This is shared by the
// stove, service and balance puzzles, which all record ordered decisions.
export function nextStep(paths, actions) {
  let keep=-1, path;
  for (const candidate of paths) {
    let same=0;
    while (same<actions.length && candidate[same]===actions[same]) same++;
    if (same>keep) {
      keep=same;
      path=candidate;
    }
  }
  if (!path) throw Error('No solution');
  if (keep<actions.length) return {undo:actions.length-keep};
  return keep<path.length ? {next:path[keep]} : null;
}
