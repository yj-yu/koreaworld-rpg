// Values crossing this boundary are chosen explicitly. Names, chat,
// account data, wallet and coordinates never go to an inference engine.
// This function can also run in an isolated Playwright page.
export function sense(limit) {
  const g=globalThis.__game, s=globalThis.__seoulsim;
  if (!g?.npc || !g.st?.pos || !Number.isSafeInteger(limit) || limit<1) return null;
  const me=g.residentBody?.person?.uuid ?? g.npc.life?.n?.uuid;
  const visible=new Map(), p=g.st.pos;
  const h=g.hour??g.clockH?.()??12;
  const hour=Number.isFinite(h) && h>=0?h%24:12;
  const time=(Number.isInteger(s?.day)?s.day:0)*24+hour;
  const weather=['rain','snow','fog'].includes(g.weather?.mode)?g.weather.mode:'other';
  for (const group of [g.npc.active,g.npc.crowd]) for (const a of group??[]) {
    const n=a?.npc, id=n?.uuid;
    if (a?.ab || a?.kdT>0 || !n || typeof id!=='string' || !id.length || id.length>160 ||
        id===me || visible.has(id)) continue;
    const x=a.x-p.x,y=a.y-p.y,z=a.z-p.z,d=x*x+y*y+z*z;
    if (!Number.isFinite(d) || d>160*160) continue;
    const activity=a.activity==='home_rest'?'home':a.activity==='commute_transit'?'transit':
      a.activity==='work_focus'?(n.age<20?'school':'work'):'out';
    visible.set(id,{id,d,activity,waiting:!!a.xg});
  }
  const people=[...visible.values()].sort((a,b)=>a.d-b.d).slice(0,limit)
    .map(({id,activity,waiting})=>({id,activity,waiting}));
  const ids=new Set(people.map(r=>r.id));
  const encounters=[];
  for (const row of (s?.so?.log??g.npc.encounters)?.slice(-128)??[]) {
    if (!Array.isArray(row)) continue;
    const [stamp,,a,,b,,kind]=row;
    if ((!ids.has(a) && !ids.has(b)) || a===me || b===me || a===b ||
        typeof stamp!=='string' || typeof a!=='string' || typeof b!=='string' ||
        a.length>160 || b.length>160 || !/^(fam|cow|sch|nb)(_walk)?$/.test(kind)) continue;
    encounters.push({stamp:stamp.slice(0,32),a,b,kind});
  }
  return {people,encounters,weather,time};
}

// A line belongs to this exact session. The board is a view, never an
// additional save slot. The caller only merges reports with matching IDs.
export function showMinds(rows) {
  const view=globalThis.__koopDetail?.minds;
  if (!view) return 0;
  const s=globalThis.__seoulsim;
  const board=s?.minds;
  const english=!!globalThis.__i18n?.on;
  for (const [id,last] of view) if (board?.get(id)===last) board.delete(id);
  view.clear();
  if (!rows.length) return 0;
  // The user can change bodies while a model is running. Only present
  // results to citizens still on screen who are not the current body.
  const g=globalThis.__game,me=g?.residentBody?.person?.uuid??g?.npc?.life?.n?.uuid;
  const ids=new Set();
  for (const list of [g?.npc?.active,g?.npc?.crowd]) for(const a of list??[]) {
    if (a?.npc && !a.ab && !(a.kdT>0) && a.npc.uuid!==me) ids.add(a.npc.uuid);
  }
  for(const row of rows) {
    if (!ids.has(row.id)) continue;
    const item={...row,thought:english?row.en:row.thought};
    view.set(row.id,item);
    if (board instanceof Map && !board.has(row.id)) board.set(row.id,item);
  }
  return view.size;
}
