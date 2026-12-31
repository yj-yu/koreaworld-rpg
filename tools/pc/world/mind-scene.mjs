// Values crossing this boundary are chosen explicitly. Names, chat,
// account data, wallet and coordinates never go to an inference engine.
// This function can also run in an isolated Playwright page.
// Desktop dialogue supplies a view of just the resident in the current
// conversation. The full street observer keeps its original defaults.
export function sense(limit,calendar=globalThis.__koopDetail?.calendar,
                      g=globalThis.__game,s=globalThis.__seoulsim,askDay=false) {
  if (!g?.npc || !g.st?.pos || !Number.isSafeInteger(limit) || limit<1) return null;
  const me=g.residentBody?.person?.uuid ?? g.npc.life?.n?.uuid;
  const visible=new Map(), p=g.st.pos;
  // Match the street clock (including a fast-forwarded resident). A
  // negative hour means the ambient lighting override is inactive.
  const h=g.hour!=null && +g.hour>=0?+g.hour:g.npc.simH??g.clockH?.()??12;
  const hour=Number.isFinite(h) && h>=0?h%24:12;
  const time=(Number.isInteger(s?.day)?s.day:0)*24+hour;
  const weather=['rain','snow','fog'].includes(g.weather?.mode)?g.weather.mode:'other';
  let scheduled=0,sleeping=0;
  // Read the reaction chosen by street-reacts.js, never a radius around
  // the event. Its target, exact position and other witnesses stay here.
  function witnessed(a) {
    const r=a.re,e=r?.e;
    if (!Number.isSafeInteger(e?.id) || e.id<1 || typeof e.kind!=='string' || !/^(blast|fire|danger|hit|crash|chase|pursuit|theft|land|pass|boom|shock)$/.test(e.kind) ||
        !/^(watch|glance|duck|flee|calm|go|back|help|fetch|part|talk)$/.test(r.ph) ||
        r.ph==='glance' && !(r.t>=r.wait)) return;
    // A first sample during the witnesses' exchange also sees the incident.
    // Its told flag means a bubble appeared. Only a caller can report it.
    const role=r.ph==='help' && e.kind==='hit' && r.told && r.down>.8 ? 'help' :
      r.ph==='watch' && (r.act2||r.act)==='call' && r.told ? 'call' :
      r.ph==='duck' && r.pose==='duck' ? 'duck' :
      r.ph==='flee' && Math.hypot(a.x-r.x0,a.z-r.z0)>.7 ? 'away' : '';
    return {event:e.id,kind:e.kind,role};
  }
  // A short look ahead is a presentation cue. The running game chooses
  // where to go, the meal, the work shift, and every relationship.
  function school(n) {
    const role=calendar?.storyRole?.(n);
    return role===undefined?n.age<20:role==='c'||role==='t';
  }
  // Street activities describe an outing. Only visible actions prove a
  // stop. A meal route, a stop at a door and eating are different facts.
  function doing(a,street) {
    // A companion gets this table only while both seats are occupied.
    // The tray can arrive before payment. Neither proves a finished meal.
    if (a.inside && a.mode==='sit' && a.table) return a.table.served?'served':'seated';
    if (street && a.xg) return 'wait';
    if (a.snack>0) return 'snack';
    if (a.sit && a.st?.rest) return 'bench';
    const meal=a._np?.meal;
    if (meal && !meal.arrived) return 'toward';
    if (meal?.arrived && a.wt>0 && a.vi===meal.turn+1) return 'door';
    if (a._crossWalk && !a.xg) return 'cross';
    if (a.gesture==='phone' && !a.re) return 'phone';
    // stepGait ends a wave before the greeting timer runs out.
    // Observe the pose rather than inferring who is being greeted.
    if (street && a.gaitMode===-3 && !a.re) return 'wave';
    switch (a.activity) {
      case 'lunch_local': case 'dinner_local': case 'breakfast_local': return 'food';
      case 'errand_shop': return 'errand';
      case 'cafe_break': return 'cafe';
      case 'social_chat': return 'visit';
      case 'night_fountain': return 'walk';
      case 'park_leisure':
        if (street && a.ch?.seaSide && a.pts===a.ch.p && !a._np && !a.st && !a.ph) {
          if (!(a.wt>0)) return 'seaside';
          if (Number.isFinite(a.restYaw)) return 'seaRest';
        }
        return 'walk';
      case 'rain_shelter': return 'shelter';
      case 'exercise_run': return 'run';
      case 'dog_walk': return 'dog';
      case 'hike': return 'hike';
    }
    // The schedule can still say home, school or work on a street.
    // Walking and running alone do not establish a destination.
    if (street && a.gaitMode===1) return 'walking';
    if (street && a.gaitMode===2) return 'running';
    if (street && a.gaitMode===0 && a.activity==='work_focus') return 'out';
  }
  // The conversation card selects hobbies from the game's templates.
  // Only run the selector for that partner. No biography, free-form field,
  // response history or set of interests belongs in the ambient sample.
  function interest(n) {
    const book=calendar?.getNpcTemplates?.();
    if (!book || !calendar.npkTrait) return;
    const name=calendar.npkTrait(n)?.[0];
    if (typeof name==='string' && name.length<64 &&
        (book.npk?.some(item=>item[1]===name) || book.ch?.hobby===name || book.pr?.d?.hobby===name)) return name;
  }
  function intention(n,now,soon,partner) {
    if (!soon || soon[2]===now[2] && !(partner && soon[2]==='commute_transit' && soon[3]!==now[3])) return;
    if (calendar.isMealActivity?.(soon[2])) return 'meal';
    switch (soon[2]) {
      case 'work_focus':return school(n)?'class':'shift';
      case 'commute_transit':
        // Night workers can head to work in the evening. Only the
        // destination category in the actual row can distinguish trips.
        if (partner && soon[3]==='home') return 'homeward';
        if (partner && soon[3]==='work') return school(n)?'toSchool':'toWork';
        return 'leave';
      case 'home_rest':return now[3]!=='home'?'rest':partner?'pause':undefined;
      case 'cafe_break':return 'cafe';
      case 'errand_shop':return 'errand';
      case 'social_chat':return 'visit';
      case 'park_leisure':return 'walk';
      case 'exercise_run':return 'run';
      case 'hike':return partner?'hike':undefined;
      case 'dog_walk':return partner?'dog':undefined;
    }
  }
  const sameActivity=(a,b)=>a[2]===b[2] && a[3]===b[3] && a[6]===b[6];
  // Only the current F8 partner looks past the next activity. Read
  // one continuous part of today's shared calendar. A trip home, a
  // meal on arrival and time to rest can have three different starts.
  function laterToday(n,person,now,row) {
    if (!row.next) return;
    const plan=n.plan,start=plan.indexOf(now);
    if (start<0) return;
    let meal=!calendar.isMealActivity || calendar.isMealActivity(now[2]);
    let homeward=now[2]==='commute_transit' && now[3]==='home';
    let rest=false,prev=now;
    const mark=(kind,at)=>{
      const minute=Math.round(at*60);
      if (minute>hour*60 && minute<1440) {
        row[kind+'Minute']=minute;
        row[kind+'In']=minute-Math.floor(hour*60+1e-7);
      }
    };
    for (let i=start+1;i<plan.length && prev[1]<24;i++) {
      const slot=plan[i],at=prev[1];
      if (!slot || slot[0]!==at || !(slot[1]>at && slot[1]<=24) || !Number.isFinite(slot[1]) ||
          calendar.planAt(person,at)!==slot) return;
      if (!sameActivity(prev,slot)) {
        const next=intention(n,prev,slot,true);
        if (!next) return;
        if (!meal && next==='meal') { meal=true;mark('meal',at); }
        if (!homeward && next==='homeward') {
          homeward=true;
          mark('homeward',at);
          if (prev[2]==='work_focus' && prev[3]==='work' && row.homewardMinute)
            row.fromDuty=school(n)?'class':'shift';
        }
        if (!rest && slot[2]==='home_rest' && slot[3]==='home') { rest=true;mark('rest',at); }
        if (meal && homeward && rest) return;
      }
      prev=slot;
    }
  }
  function condition(n,person,now) {
    // Old packs can only reuse the ambient cue within a game minute.
    // The shared incremental reader always sees the exact time. Key its
    // progress by the original person, never by our short-lived wrapper.
    const cache=n.uuid!==g.npc.talkingTo && calendar.cache;
    const minute=Math.floor(time*60);
    let met=0;
    if (cache && n.met) for (const count of Object.values(n.met)) met+=count;
    const old=cache?.get?.(n);
    if (old && old.minute===minute && old.plan===n.plan && old.row===now && old.action===now[2] &&
        old.age===n.age && old.ties===n.ties?.length && old.met===met) return old.need;
    const {ene,hun,soc,fun}=calendar.dailyNeeds(person,hour,n);
    const low=Math.min(ene,hun,soc,fun);
    let need;
    if (Number.isFinite(low) && low<.32) {
      if (low===hun && calendar.isMealActivity?.(now[2])===false) need='hungry';
      else if (low===ene && now[2]!=='cafe_break') need='tired';
      else if (low===soc && now[2]!=='social_chat') need='talk';
      else if (low===fun && now[2]!=='park_leisure') need='break';
    }
    if (cache) cache.set(n,{minute,plan:n.plan,row:now,action:now[2],age:n.age,ties:n.ties?.length,met,need});
    return need;
  }
  function observe(n,row,actor) {
    if (!calendar?.planAt || !Array.isArray(n.plan) || !n.plan.length) return;
    try {
      // bedHour caches a non-enumerable value. Keep that off the actor.
      const person=Object.create(n),now=calendar.planAt(person,hour);
      if (!now) return;
      scheduled++;
      // npc/pace decides whether there is time to walk. Its signal can
      // survive a stop or a change of shift. Require the same plan row,
      // an actual running stride and a clear approach before using it.
      if (actor?._rush===true && actor.gaitMode===2 && actor._clear>0 && actor._pace>actor.spd &&
          !actor._at && !actor._jog && !actor._rd && !actor.re && !actor._cp && !actor.cmp &&
          actor._gk===now[0]+now[2] && (row.doing==='running' || row.doing==='visit') &&
          (now[2]==='commute_transit' || now[2]==='social_chat' || now[2]==='work_focus' && now[3]==='work'))
        row.doing='hurry';
      if (row.activity==='home' && calendar.sleepPeriod?.(person,now,hour)) return 'asleep';
      // Ask for the very next interval, even when a short stop would
      // otherwise be skipped. Tomorrow's plan is not known tonight.
      const talking=n.uuid===g.npc.talkingTo, end=now[1];
      const boundary=Number.isFinite(end) && end>hour && end<24 && (talking || end-hour<=1.5);
      let at=boundary?end:hour+.25, last=now;
      let soon=at<24 && calendar.planAt(person,at);
      // Only the current partner can answer about the rest of today's
      // shift. Join adjacent fragments of the same activity in the same
      // place. Never jump a gap, an unknown activity or a short stop.
      if (talking && boundary) {
        for (let i=0;soon && i<n.plan.length;i++) {
          if (soon[0]!==at || !Number.isFinite(soon[1]) || soon[1]<=at || soon[1]>24) {
            soon=null;
            break;
          }
          if (!sameActivity(soon,now)) break;
          last=soon;
          at=soon[1];
          soon=at<24 && calendar.planAt(person,at);
        }
      }
      const next=intention(n,now,soon,talking && boundary);
      // Only a complete final interval proves there's nothing else on
      // today's calendar. A missing or partial timetable proves nothing.
      if (talking && !next && last[1]===24 && last===n.plan.at(-1) && n.plan[0]?.[0]===0) row.dayEnd=true;
      if (next) {
        row.next=next;
        // A look-ahead sample alone does not tell us the start time.
        // Announce it only where two actual rows meet today.
        if (boundary && soon[0]===at) {
          const minute=Math.round(at*60);
          if (minute>hour*60 && minute<1440) {
            row.nextMinute=minute;
            // Count the minutes on the displayed game clock, including
            // after fast travel. A real-world timer would drift.
            const left=minute-Math.floor(hour*60+1e-7);
            if (left>0 && (talking || left<=90)) row.nextIn=left;
          }
        }
        if (at-hour<=.25 && soon[2]!==now[2]) {
          if (soon[2]==='commute_transit') row.cue='leave';
          else if (['meal','shift','class','rest'].includes(next)) row.cue=next;
        }
      }
      const need=calendar.dailyNeeds && condition(n,person,now);
      if (need && !(need==='hungry' && row.doing==='snack') && !(need==='tired' && (row.doing==='bench' || row.doing==='seaRest'))) {
        row.need=need;
        row.cue??=need;
      }
      if (askDay && talking && boundary) laterToday(n,person,now,row);
    } catch { /* Keep the visible action when a transient plan is incomplete. */ }
  }
  // The street can keep running behind a restaurant window. In a guest
  // scene attend only to the current table and never its street double.
  const inside=g.npc.guestOnly;
  const groups=inside?[g.npc.guests]:[g.npc.active,g.npc.crowd];
  for (const group of groups) for (const a of group??[]) {
    const n=a?.npc, id=n?.uuid;
    if (inside && (id!==g.npc.talkingTo || !a?.inside || a.mode!=='sit' || !a.table ||
        g.npc.canContact?.(id)===false)) continue;
    if (a?.ab || a?.kdT>0 || !n || typeof id!=='string' || !id.length || id.length>160 ||
        id===me || visible.has(id)) continue;
    const x=a.x-p.x,y=a.y-p.y,z=a.z-p.z,d=x*x+y*y+z*z;
    if (!Number.isFinite(d) || d>160*160) continue;
    const activity=a.activity==='home_rest'?'home':a.activity==='commute_transit'?'transit':
      a.activity==='work_focus'?(school(n)?'school':'work'):'out';
    const incident=!inside && witnessed(a);
    // In a crowd keep the current conversation partner in the sample.
    const priority=id===g.npc.talkingTo?-2:incident?-1:0;
    visible.set(id,{id,d,priority,activity,waiting:!!a.xg,n,incident,a});
  }
  const people=[], actions=[];
  for (const {id,activity,waiting,n,incident,a} of [...visible.values()].sort((a,b)=>a.priority-b.priority||a.d-b.d)) {
    if (people.length>=limit) break;
    const street=!inside && !a.inside && !a.guestScene;
    const row={id,activity,waiting}, action=doing(a,street);
    // An actual street pose, a caller or a conversation is evidence of
    // being awake. A schedule-only actor still follows the sleep filter.
    if (activity==='home' && (action || incident || id===g.npc.talkingTo ||
        street && Number.isFinite(a.gaitMode))) row.activity='out';
    if (action) row.doing=action;
    if (observe(n,row,street?a:null)==='asleep') {sleeping++;continue;}
    if (id===g.npc.talkingTo) {
      try {
        const hobby=interest(n);
        if (hobby) row.hobby=hobby;
      } catch { /* Older profiles can lack a hobby or the template data. */ }
    }
    if (incident?.role==='call' || incident?.role==='help') actions.push(a);
    if (incident) row.incident=incident;
    people.push(row);
  }
  if (inside) return {people,encounters:[],weather,time,scheduled,sleeping};
  // A witness can answer about another person's actions only when both
  // reacted to the same incident at the same time. Check the observer's
  // forward view and deck here. Only two yes/no observations leave the scene.
  // Check the game's building outlines only for otherwise visible pairs.
  // Keep street fixtures out. Bound probes even at a crowded incident and
  // withhold the extra account if the budget runs out.
  const coll=g.streamer?.collider, point={x:0,z:0};
  let checks=Math.min(96,limit*3);
  function clear(a,x,z,d) {
    if (typeof coll?.hits!=='function') return true;
    const n=Math.ceil(Math.sqrt(d)/.8);
    if (n>checks) return false;
    for (let i=0;i<n;i++) {
      const k=(i+.5)/n;
      point.x=a.x+k*x; point.z=a.z+k*z;
      checks--;
      if (coll.hits(point,.4,null)) return false;
    }
    return true;
  }
  if (actions.length) for (const {id,incident} of people) {
    if (!incident) continue;
    const {a}=visible.get(id);
    if (a.re.ph!=='watch' || !Number.isFinite(a.yaw)) continue;
    const fx=Math.sin(a.yaw),fz=Math.cos(a.yaw);
    for (const other of actions) {
      if (other===a || other.re.e!==a.re.e || Math.abs(a.y-other.y)>1.65) continue;
      const x=other.x-a.x,z=other.z-a.z,d=x*x+z*z,dot=x*fx+z*fz;
      if (d>36 || dot<=0 || dot*dot<.25*d) continue;
      const key=other.re.pose==='call'?'sawCall':other.re.pose==='squat'?'sawHelp':null;
      if (key && !incident[key] && clear(a,x,z,d)) incident[key]=true;
    }
  }
  // Only witnesses to this event can add an arrival. Read the stopped
  // vehicle, never an ETA or destination. Share the existing visibility
  // budget and only send facts, without dispatch records or positions.
  const d=g.traffic?.dispatch, sites=d?.roadside?.sites;
  if (sites?.size) for (const {id,incident} of people) {
    if (!incident || !['hit','crash'].includes(incident.kind)) continue;
    const {a}=visible.get(id);
    for (const site of sites) {
      if (!site.job || !site.events?.has(a.re.e)) continue;
      if (site.job.F?.by?.key===id) {
        incident.role='call';
        incident.reported=site.job.F.to;
      }
      if (!checks || !['watch','calm'].includes(a.re.ph) || !Number.isFinite(a.yaw) ||
          typeof coll?.hits!=='function') continue;
      for (const r of d.runs || []) {
        if (r.state!=='there' || r.away || !r.ag?.active) continue;
        const patrol=r===site.job.run;
        if (!patrol && !(r.kind==='ambulance' && Math.abs(r.y-site.y)<2.5 &&
            Math.hypot(r.x-site.x,r.z-site.z)<17 && d.rescue?.jobs?.some(q=>q.run===r))) continue;
        const m=r.ag.motion;
        const x=m[4]-a.x,z=m[6]-a.z,ds=x*x+z*z,dot=x*Math.sin(a.yaw)+z*Math.cos(a.yaw);
        if (Math.abs(m[5]-a.y)>2 || ds>26*26 || dot<=0 || dot*dot<.25*ds || !clear(a,x,z,ds)) continue;
        incident[patrol?'sawPolice':'sawAmbulance']=true;
      }
    }
  }
  const encounters=[];
  const log=s?.so?.log??g.npc.encounters;
  if (!people.length || !Array.isArray(log) || !log.length) return {people,encounters,weather,time,scheduled,sleeping};
  // A single-person observation and a quiet street already have the
  // exact roster. Only build another index when we skipped people.
  const ids=people.length===visible.size?visible:new Set(people.map(r=>r.id));
  for (let i=Math.max(0,log.length-128);i<log.length;i++) {
    const row=log[i];
    if (!Array.isArray(row) || row.pending) continue;
    const [stamp,at,a,,b,,kind]=row;
    if ((!ids.has(a) && !ids.has(b)) || a===me || b===me || a===b ||
        typeof stamp!=='string' || typeof a!=='string' || typeof b!=='string' ||
        a.length>160 || b.length>160 || typeof kind!=='string' ||
        !/^(?:(?:fam|cow|sch|nb|friend)(?:_walk)?|ask_(?:cv|exit|mk))$/.test(kind)) continue;
    // The social log may still hold a meeting that predates this sample.
    // Its second column is the game's local hour rounded to 0.01 h.
    const hourAt=typeof at==='string' && /^\d{1,2}\.\d{2}$/.test(at)?Number(at):NaN;
    const age=hourAt<=24?Math.max(0,hour-hourAt+(hourAt>hour+.0051?24:0)):0;
    if (age>=2) continue;
    const visit={stamp:stamp.slice(0,32),a,b,kind,age};
    if (!kind.startsWith('ask_') && (row.earlier==='talk' || row.earlier==='walk' || row.earlier==='both'))
      visit.earlier=row.earlier;
    encounters.push(visit);
  }
  return {people,encounters,weather,time,scheduled,sleeping};
}

// A line belongs to this exact session. The board is a view, never an
// additional save slot. The caller only merges reports with matching IDs.
export function showMinds(rows,actors) {
  // Only the installed renderer needs references to the current bodies.
  // Keep them out of the worker, the public board and the native wire.
  actors?.clear();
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
  const ids=new Map();
  for (const row of rows) ids.set(row.id,null);
  const inside=g?.npc?.guestOnly;
  const groups=inside?[g.npc.guests]:[g?.npc?.active,g?.npc?.crowd];
  for (const list of groups) for(const a of list??[]) {
    const id=a?.npc?.uuid;
    if (inside && (id!==g.npc.talkingTo || !a?.inside || a.mode!=='sit' || !a.table ||
        g.npc.canContact?.(id)===false)) continue;
    if (id===me || ids.get(id)!==null || a.ab || a.kdT>0) continue;
    const p=g?.st?.pos;
    if (p && a && !((a.x-p.x)**2+(a.y-p.y)**2+(a.z-p.z)**2<=160*160)) continue;
    ids.set(id,a);
  }
  for(const row of rows) {
    const who=ids.get(row.id);
    if (!who) continue;
    // A delayed worker reply must not follow the pair out of the shop,
    // cross the window or turn a previous tray into the present one.
    const table=row.facts?.doing;
    if (inside ? table!==(who.table.served?'served':'seated') : table==='served'||table==='seated') continue;
    actors?.set(row.id,who);
    const item={...row,thought:english?row.en:row.thought};
    view.set(row.id,item);
    if (board instanceof Map && !board.has(row.id)) board.set(row.id,item);
  }
  return view.size;
}
