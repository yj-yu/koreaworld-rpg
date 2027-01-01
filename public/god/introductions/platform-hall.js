import { fingerprint } from './city-chain.js';

// Only the interchange, line memberships and adjacent stops come from
// the metro data. All platforms, links and times below are board-game
// pieces. One tick is half a minute, starting at 23:30 in the story.
export function interchanges(index) {
  const hubs = [];
  for (const station of index.stations.values()) {
    if (!station.gu?.endsWith('구') || !station.signEn || station.lines.length < 3) continue;
    const platforms = [];
    for (const line of station.lines) {
      const incoming = new Set(), outgoing = new Set();
      for (const run of index.runs) {
        if (run.line !== line) continue;
        run.order.forEach((id,i) => {
          if (id !== station.id) return;
          if (i) incoming.add(run.order[i-1]);
          if (i+1 < run.order.length) outgoing.add(run.order[i+1]);
        });
      }
      if (incoming.size && outgoing.size) platforms.push({ line,incoming:[...incoming],outgoing:[...outgoing] });
    }
    if (platforms.length >= 3) hubs.push({ station,platforms });
  }
  return hubs;
}

export function concourse(hub,level) {
  const n = hub.platforms.length, links = [];
  function connect(a,b,ticks,stepFree) {
    links.push({ a,b,ticks,stepFree,id:links.length });
  }
  // Each line has a step-free spoke. The quicker perimeter links
  // sometimes require stairs. The central transfer desk is node n.
  const seed = fingerprint(hub.station.id);
  for (let i = 0; i < n; i++) {
    connect(i,n,2+((seed>>i)&1),true);
    connect(i,(i+1)%n,1+((seed>>(i+4))&1),i%2 === 1);
  }
  if (level) {
    const slow = links[(seed%n)*2+1];
    slow.closed = [5,13];
    if (level === 2) links[((seed+1)%n)*2].closed = [13,21];
  }
  return { links,n };
}

// A link under maintenance is unavailable for the entire crossing.
// Waiting until it reopens is legal. Earlier arrivals can always wait
// to reproduce a later walk, so one earliest label per node suffices.
export function walkHall(hall,start,end,time,stepFree = false) {
  const valid = n => Number.isInteger(n) && n >= 0 && n <= hall.n;
  if (!valid(start) || !valid(end) || !Number.isSafeInteger(time) || time < 0) return null;
  const labels = new Map([[start,{ at:start,time,wait:0,steps:[] }]]);
  const visited = new Set();
  while (true) {
    let here;
    for (const label of labels.values()) {
      if (!visited.has(label.at) && (!here || label.time < here.time)) here = label;
    }
    if (!here) return null;
    if (here.at === end) return here;
    visited.add(here.at);
    for (const link of hall.links) {
      if (stepFree && !link.stepFree) continue;
      const { a,b,ticks,closed,id } = link;
      const to = a === here.at ? b : b === here.at ? a : -1;
      if (to < 0 || visited.has(to)) continue;
      let leave = here.time;
      if (closed && leave < closed[1] && leave+ticks > closed[0]) leave = closed[1];
      const arrive = leave+ticks;
      if ((labels.get(to)?.time ?? Infinity) <= arrive) continue;
      labels.set(to,{ at:to,time:arrive,wait:here.wait+leave-here.time,
        steps:[...here.steps,{ from:here.at,to,leave,arrive,id }] });
    }
  }
}

export function escort(board,guide,position,job) {
  const approach = walkHall(board.hall,position.at,job.from,position.time);
  const meet = Math.max(job.ready,approach.time);
  const welcome = job.familiar.includes(guide) ? 0 : 1;
  const cross = walkHall(board.hall,job.from,job.to,meet+welcome,job.stepFree);
  return { approach,meet,welcome,cross,at:job.to,time:cross.time,slack:job.due-cross.time };
}

function randomizer(seed) {
  let state = seed;
  return size => {
    state = (Math.imul(state,1664525)+1013904223) >>> 0;
    return Math.floor(state / 4294967296 * size);
  };
}

function castFor(graph,hub,random,count) {
  const available = graph.people.filter(p => graph.links[p.id]?.some(e => e.to !== p.id));
  const volunteers = [], riders = [];
  const used = new Set();
  for (let i = 0; i < 2; i++) {
    // A known contact can skip the introduction. Do not create a new
    // relationship or treat the opposite direction as a verified tie.
    const candidates = available.filter(p => !used.has(p.id) &&
      graph.links[p.id].some(e => e.to !== p.id && graph.people[e.to] && !used.has(e.to)));
    const local = candidates.filter(p => p.district === hub.station.gu);
    const pool = local.length ? local : candidates;
    if (!pool.length) return null;
    const rider = pool[random(pool.length)].id;
    const edges = graph.links[rider].filter(e => e.to !== rider && !used.has(e.to) && graph.people[e.to]);
    const contact = edges[random(edges.length)].to;
    volunteers.push(contact);
    riders.push(rider);
    used.add(rider);
    used.add(contact);
  }
  const rest = graph.people.map(p => p.id).filter(id => !used.has(id));
  while (riders.length < count && rest.length) riders.push(rest.splice(random(rest.length),1)[0]);
  return riders.length === count ? { volunteers,riders } : null;
}

export function platformBoard(graph,hub,level,edition = 0) {
  if (!hub || ![0,1,2].includes(level) || ![0,1,2,3].includes(edition)) return null;
  const count = [5,7,8][level];
  const random = randomizer(fingerprint([hub.station.id,level,edition]));
  const cast = castFor(graph,hub,random,count);
  if (!cast) return null;
  const hall = concourse(hub,level);
  const starts = [{ at:hall.n,time:0 },{ at:random(hall.n),time:0 }];
  const board = { hub,hall,level,edition,starts,volunteers:cast.volunteers,jobs:[] };
  const positions = starts.slice();
  for (const [i,rider] of cast.riders.entries()) {
    const guide = i < 2 ? i : Number(positions[0].time > positions[1].time);
    const from = random(hall.n), to = (from+1+random(hall.n-1))%hall.n;
    const origins = hub.platforms[from].incoming, destinations = hub.platforms[to].outgoing;
    const familiar = [];
    for (const [g,id] of cast.volunteers.entries()) {
      if (graph.links[rider]?.some(edge => edge.to === id)) familiar.push(g);
    }
    const job = {
      rider,from,to,origin:origins[random(origins.length)],dest:destinations[random(destinations.length)],
      stepFree:i === 1 || random(4) === 0, familiar,
      ready:Math.max(0,positions[guide].time+random(5)-2),
    };
    // Use a feasible witness to set the ticket windows, then discard
    // its assignments. Players and hints must solve the published board.
    const end = escort(board,guide,positions[guide],{...job,due:0});
    job.due = end.time+2-level+random(4);
    positions[guide] = end;
    board.jobs.push(job);
  }
  board.jobs.sort((a,b) => a.ready-b.ready || a.due-b.due || a.rider-b.rider);
  board.stamp = fingerprint([graph.rosterKey,hub.station.id,hub.platforms,hall,starts,cast.volunteers,board.jobs]);
  return board;
}
