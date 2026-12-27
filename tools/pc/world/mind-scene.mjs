// Values crossing this boundary are chosen explicitly. Names, chat,
// account data, wallet and coordinates never go to an inference engine.
// This function can also run in an isolated Playwright page.
// Desktop dialogue supplies a view of just the resident in the current
// conversation. The full street observer keeps its original defaults.
export function sense(limit,calendar=globalThis.__koopDetail?.calendar,
                      g=globalThis.__game,s=globalThis.__seoulsim) {
  if (!g?.npc || !g.st?.pos || !Number.isSafeInteger(limit) || limit<1) return null;
  const me=g.residentBody?.person?.uuid ?? g.npc.life?.n?.uuid;
  const visible=new Map(), p=g.st.pos;
  const h=g.hour??g.clockH?.()??12;
  const hour=Number.isFinite(h) && h>=0?h%24:12;
  const time=(Number.isInteger(s?.day)?s.day:0)*24+hour;
  const weather=['rain','snow','fog'].includes(g.weather?.mode)?g.weather.mode:'other';
  let scheduled=0,sleeping=0;
  // A short look ahead is a presentation cue. The running game chooses
  // where to go, the meal, the work shift, and every relationship.
  function school(n) {
    const role=calendar?.storyRole?.(n);
    return role===undefined?n.age<20:role==='c'||role==='t';
  }
  function observe(n,activity) {
    if (!calendar?.planAt || !Array.isArray(n.plan) || !n.plan.length) return;
    try {
      // bedHour caches a non-enumerable value. Keep that off the actor.
      const person=Object.create(n),now=calendar.planAt(person,hour);
      if (!now) return;
      scheduled++;
      if (activity==='home' && calendar.sleepPeriod(person,now,hour)) return 'asleep';
      if (hour<23.75) {
        const soon=calendar.planAt(person,hour+.25);
        if (soon && soon[2]!==now[2]) {
          if (calendar.isMealActivity?.(soon[2])) return 'meal';
          if (soon[2]==='work_focus') return school(n)?'class':'shift';
          if (soon[2]==='commute_transit') return 'leave';
          if (soon[2]==='home_rest' && now[3]!=='home') return 'rest';
        }
      }
      const {ene,hun,soc,fun}=calendar.dailyNeeds(person,hour);
      // Only the strongest low need earns a passing thought. Never
      // describe a missed meal while the person is already eating.
      const low=Math.min(ene,hun,soc,fun);
      if (!Number.isFinite(low) || low>=.32) return;
      if (low===hun && calendar.isMealActivity?.(now[2])===false) return 'hungry';
      if (low===ene && now[2]!=='cafe_break') return 'tired';
      if (low===soc && now[2]!=='social_chat') return 'talk';
      if (low===fun && now[2]!=='park_leisure') return 'break';
    } catch { /* Keep the visible action when a transient plan is incomplete. */ }
  }
  for (const group of [g.npc.active,g.npc.crowd]) for (const a of group??[]) {
    const n=a?.npc, id=n?.uuid;
    if (a?.ab || a?.kdT>0 || !n || typeof id!=='string' || !id.length || id.length>160 ||
        id===me || visible.has(id)) continue;
    const x=a.x-p.x,y=a.y-p.y,z=a.z-p.z,d=x*x+y*y+z*z;
    if (!Number.isFinite(d) || d>160*160) continue;
    const activity=a.activity==='home_rest'?'home':a.activity==='commute_transit'?'transit':
      a.activity==='work_focus'?(school(n)?'school':'work'):'out';
    visible.set(id,{id,d,activity,waiting:!!a.xg,n});
  }
  const people=[];
  for (const {id,activity,waiting,n} of [...visible.values()].sort((a,b)=>a.d-b.d).slice(0,limit)) {
    const cue=observe(n,activity);
    if (cue==='asleep') {sleeping++;continue;}
    people.push({id,activity,waiting,...(cue && {cue})});
  }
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
  return {people,encounters,weather,time,scheduled,sleeping};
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
