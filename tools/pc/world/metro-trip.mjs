// Evaluated in a fresh offline game with the main loop paused. Use the
// earnings from the taxi replay and the ordinary entrance and exit readers.
export async function metroTrip({quest,inspect=false}) {
  const g=window.__game, {subway,st}=g;
  const [cities,q]=await Promise.all([g.loadCities(),g.ensureQuests()]);
  const origin=st.pos.clone(), balance=q.stats().won;
  const saved=!!cities.rail.saved['서울역'];
  const station=subway.stations.find(s=>s.name==='서울역');
  const stop=station && subway.rideTo(station);
  if (!stop) throw Error('Seoul Station missing from map');

  // Older packs move on selection. In the walkable system this only
  // highlights a station. Start on the street outside City Hall instead.
  let fare, paidStamp=0;
  if (subway.walkable) {
    if (stop!==station || !origin.equals(st.pos) || st.metro || q.stats().won!==balance ||
        saved!==!!cities.rail.saved['서울역'])
      throw Error('Map selection moved, charged or rewarded the passenger');
    const [{recentSpend}]=await Promise.all([import('/lib/spend-log.js'),g.ensureInteract()]);
    const start=subway.stations.find(s=>s.id==='city-hall');
    if (!start) throw Error('City Hall missing from map');
    subway.refreshHeights({x:start.exitX,z:start.exitZ});
    const mouth=g.scene.userData.mxSeoul().find(p=>p.x===start.exitX && p.z===start.exitZ);
    if (!mouth) throw Error('No street entrance at City Hall');
    const dx=Math.sin(mouth.yaw),dz=Math.cos(mouth.yaw);
    st.pos.set(mouth.mx+.12*dx,0,mouth.mz+.12*dz);
    st.pos.y=g.surfaceAt(st.pos.x,st.pos.z);
    st.onGround=true;
    g.velVec.set(2*dx,0,2*dz);
    const hour=g.hour;
    try {
      g.hour=12;
      const quote=g.interact.metroQuote(start);
      fare=quote.sf;
      if (quote.closed || !(fare>0 && fare<=balance)) throw Error('No affordable City Hall departure');
      subway.update(.05,st.pos,g.env.tod);
      const t=st.metro;
      if (t?.station!==start) throw Error('Missed City Hall entrance');

      function walk(target,until,side=0) {
        for (let i=0;i<1000 && st.metro && !until();i++) st.metro.step(.05,[side?0:1,side,true]);
        if (!until()) throw Error('Blocked on the way to '+target);
      }
      async function pass(reader) {
        walk('reader',()=>reader.pending);
        // The loaded quest manager settles on the microtask queue. Finish
        // this trip before the first HTTP time sample or the next city tick.
        for (let i=0;i<32 && reader.pending;i++) await Promise.resolve();
        if (!reader.ticket) throw Error('Metro reader did not settle');
      }
      // The optional graphics audit reads the existing render scene. It
      // must not change the input sequence or write to the wallet.
      if (inspect) await window.__koopStage('entry');
      const receipts=recentSpend().length;
      await pass(t.barrier);
      if (inspect) await window.__koopStage('paid');
      const log=recentSpend();
      if (t.barrier.ticket.origin!==start || q.stats().won!==balance-fare ||
          log.length!==receipts+1 || log[0]?.[3]!==fare)
        throw Error('City Hall ticket, receipt and fare disagree');

      // Cross to the southbound platform via the signed passage.
      walk('platform',()=>t.z>=t.path.platform+1.5);
      if (t.platform.next!==stop) {
        const door=t.doors.find(d=>d.platform.next===stop);
        if (!door) throw Error('No platform for Seoul Station');
        st.camYaw=t.yaw;
        walk('passage',()=>t.cross,door.side);
        if (inspect) await window.__koopStage('passage');
        walk('opposite platform',()=>!t.cross);
        walk('centre aisle',()=>Math.abs(t.x)<.23);
        st.camYaw=t.yaw+Math.PI;
      }
      const run=t.runs.find(r=>r.order[r.start+1]===stop);
      if (!run) throw Error('No direct service to Seoul Station');
      const real=Date.now;
      const cycle=1+Math.ceil((real()/1000-run.times[run.start])/run.headway);
      const due=(cycle*run.headway+run.times[run.start])*1000;
      let now=due-3000;
      // Advance only the synchronous ride, using the train's own timetable.
      // All wallet and storage operations use the original clock.
      try {
        Date.now=()=>now;
        walk('closed platform doors',()=>t.ride || t.z>=t.path.edge-.5);
        // Hold forward for 600 ms. Check the stop on every step, then
        // admit the passenger only after the timetable opens the doors.
        for (let i=0;i<12;i++) {
          now+=50;
          t.step(.05,[1,0,true]);
          if (t.ride || Math.abs(t.z-t.path.edge+.49)>.01) throw Error('Passenger crossed a closed door');
        }
        if (inspect) await window.__koopStage('closed');
        now=due+1700;
        if (inspect) {
          t.step(.05,[0,0,false]);
          await window.__koopStage('open');
        }
        walk('train',()=>t.ride);
        if (inspect) await window.__koopStage('aboard');
        const platform=st.pos.clone(), ticket=t.barrier.ticket, boarded=t.ride;
        const r=t.run, next=r.start+1;
        if (r.order[next]!==stop || t.ride.cycle!==cycle || t.ride.doors!==1) throw Error('Wrong train');
        const arrival=i=>(t.ride.cycle*r.headway+r.times[i])*1000;
        now=arrival(next)-r.tracks[r.start].duration*500;
        t.step(.05,[0,0,false]);
        if (!(t.ride.speed>0 && !t.ride.doors && st.pos.distanceTo(platform)>20)) throw Error('Train did not depart');
        if (inspect) await window.__koopStage('moving');
        // Hold the same exit input in motion and at the stop. A passenger
        // should reach the door but stay aboard until the service opens it.
        st.camYaw=t.yaw;
        for (let i=0;i<12 && st.metro===t;i++) t.step(.05,[1,0,true]);
        if (st.metro!==t || t.ride!==boarded || t.z<t.path.edge+.52 || t.z>t.path.edge+.54 ||
            t.barrier.ticket!==ticket || q.stats().won!==balance-fare)
          throw Error('Moving carriage lost the passenger, ticket or fare');
        now=arrival(next)+1500;
        t.step(.05,[0,0,false]);
        if (t.ride.index!==next || t.ride.speed || t.ride.doors!==1) throw Error('Missed arrival');
        if (inspect) await window.__koopStage('arrival');
        st.camYaw=t.yaw;
        walk('Seoul Station',()=>st.metro!==t);
        if (st.metro?.station!==stop || !st.metro.transfer || st.metro.ride) throw Error('Wrong station');
        const distance=r.metres[next]-r.metres[r.start];
        if (st.metro.transfer!==ticket || !(distance>0) || Math.abs(ticket.metres-distance)>.01 ||
            !Number.isFinite(ticket.metres) || recentSpend().length!==log.length)
          throw Error('Wrong transfer ticket, ride distance or receipt count');
        now+=1500;
        st.metro.step(.05,[0,0,false]);
      } finally { Date.now=real; }
      const dest=st.metro;
      if (inspect) await window.__koopStage('alight');
      await pass(dest.settle);
      if (inspect) await window.__koopStage('exit');
      walk('street',()=>!st.metro);
      // Discovery polls the actual passenger position independently of
      // g.tick. A slow frame can earn the station stamp before the exit.
      if (!saved && cities.rail.saved['서울역']) paidStamp=cities.guideFacts().reward.rail[1];
      const expected=balance-fare+paidStamp;
      if (!dest.exited || q.stats().won!==expected || recentSpend().length!==log.length ||
          JSON.parse(localStorage.getItem(quest)).won!==expected)
        throw Error('Unexpected fare at Seoul Station exit');
    } finally {
      g.hour=hour;
      st.metro?.cancel();
    }
  }

  // Settle the real railway reward before the next purchase or phone gift.
  const stamped=Boolean(cities.rail.saved['서울역']),before=q.stats().won;
  cities.checkRail(st.pos.x,st.pos.z);
  await g.ensureQuests();
  const credit=stamped?0:cities.guideFacts().reward.rail[1];
  if (!cities.rail.saved['서울역'] || q.stats().won-before!==credit)
    throw Error('Rail stamp and wallet disagree at Seoul Station');
  cities.checkRail(st.pos.x,st.pos.z);
  await g.ensureQuests();
  if (q.stats().won-before!==credit || JSON.parse(localStorage.getItem(quest)).won!==before+credit)
    throw Error('Railway reward repeated or missing from save');
  const total=paidStamp+credit;
  if (subway.walkable && total!==(saved?0:cities.guideFacts().reward.rail[1]))
    throw Error('Expected one railway reward for the entire journey');
  return {name:stop.name,fare,credit:total,distance:origin.distanceTo(st.pos),
    error:Math.hypot(stop.spawnX-st.pos.x,stop.spawnZ-st.pos.z)};
}
