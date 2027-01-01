import {calendarCounts} from '../culture-calendar-core.js';

// Only dates with records can inspire invitations. Bookings, transport
// passes and applause exist entirely within this strategy game.
export function invitations(districts,district,month,level) {
  const rows=[...districts.values()].map(row=>({
    name:row.name,region:row.region,counts:calendarCounts(row),
  }));
  const home=rows.find(row=>row.name===district);
  if (!home || !Number.isInteger(month) || month<1 || month>12 || ![1,2,3].includes(level)) {
    throw Error('Unknown circuit');
  }
  let seed=rows.indexOf(home)*257+month*11+level;
  function pick(pool) {
    seed=(Math.imul(seed,48271)+1)>>>0;
    return pool[seed%pool.length];
  }
  const route=[];
  let neighbours=new Set([home.region]);
  for (let turn=1;turn<=level+3;turn++) {
    const index=(month-1+turn)%12;
    const available=rows.filter(row=>row.counts.some(series=>series[index]));
    const stops=[];
    const seen=new Set();
    for (let n=0;n<3;n++) {
      const options=available.filter(r=>!seen.has(r.name));
      if (!options.length) break;
      const near=options.filter(r=>neighbours.has(r.region));
      const far=options.filter(r=>!neighbours.has(r.region));
      const row=pick(n===0 && near.length?near:n===1 && far.length?far:options);
      const [a,b]=row.counts.map(series=>series[index]);
      const kind=a && b?pick([0,1]):a?0:1;
      const intensity=row.counts[kind][index];
      seen.add(row.name);
      stops.push({
        name:row.name,region:row.region,month:index+1,
        counts:[a,b],kind,applause:1+Math.min(4,Math.floor(Math.log2(intensity))),
      });
    }
    if (!stops.length) throw Error('No invitations for month');
    route.push(stops);
    neighbours=new Set(stops.map(stop=>stop.region));
  }
  const plan={route,home:home.region,passes:level+1};
  // Some months have no registered events in a whole province.
  while (plan.passes<route.length && !itinerary(plan)) plan.passes++;
  return plan;
}

export function travel(plan,path) {
  let region=plan.home,passes=plan.passes,applause=0,last=-1;
  const journal=[];
  for (const [i,choice] of path.entries()) {
    const stop=plan.route[i]?.[choice];
    if (!stop || !Number.isInteger(choice)) return null;
    const fare=Number(stop.region!==region);
    if (fare>passes) return null;
    const bonus=last!==-1 && stop.kind!==last?2:0;
    passes-=fare;
    applause+=stop.applause+bonus;
    journal.push({stop,fare,bonus,applause});
    region=stop.region;
    last=stop.kind;
  }
  return {region,passes,applause,journal};
}

// Every prefix with the same region, ticket balance and last event type
// has the same future options. Keep the first best route on ties.
export function itinerary(plan,prefix=[]) {
  const initial=travel(plan,prefix);
  if (!initial) return null;
  const memo=new Map();
  function best(turn,region,passes,last) {
    if (turn===plan.route.length) return {gain:0,path:[]};
    const key=[turn,region,passes,last].join('/');
    if (memo.has(key)) return memo.get(key);
    let result=null;
    for (const [i,stop] of plan.route[turn].entries()) {
      const fare=Number(stop.region!==region);
      if (fare>passes) continue;
      const next=best(turn+1,stop.region,passes-fare,stop.kind);
      if (!next) continue;
      const gain=stop.applause+(last!==-1 && last!==stop.kind?2:0)+next.gain;
      if (!result || gain>result.gain) result={gain,path:[i,...next.path]};
    }
    memo.set(key,result);
    return result;
  }
  const result=best(prefix.length,initial.region,initial.passes,initial.journal.at(-1)?.stop.kind??-1);
  if (!result) return null;
  return {value:initial.applause+result.gain,path:[...prefix,...result.path]};
}
