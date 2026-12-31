// Simulation work is independent of UE's graphics settings. These modules
// live outside the production browser build, including the look-ahead grid.
import { availableParallelism, totalmem } from 'node:os';

export function profile(name='auto',threads=availableParallelism(),memory=totalmem()) {
  if (name==='auto') {
    name=memory>=48*2**30 && threads>=16 ? 'ultra'
      : memory>=24*2**30 && threads>=8 ? 'full' : 'mini';
  }
  // "shared" is the original reference run. Each increment gives real
  // schedules and road users more slots. Transit capacity stays authoritative.
  const level=['shared','mini','full','ultra'].indexOf(name);
  if (level<0) throw Error('Use --profile auto, shared, mini, full or ultra');
  return Object.freeze({name,level,people:[1,1.25,2,4][level],cars:[1,1.25,2,3][level],
    navMs:[1.5,2,3,5][level],horizon:[0,2,3,4][level]});
}

// Same exact questions in the street and the local settings window.
export function residentReply(row,text,english,missing,company) {
  if (typeof text!=='string' || text.length>56) return;
  // Answer only specific questions from firsthand observations. Leave
  // all other turns, promises and transactions with the original game.
  const question=text.trim();
  const i=+!!english;
  const short=question.toLowerCase().replace(/\s+/g,'').replace(/[?？!.]+$/,'').replace(/^혹시/,'');
  // A wave alone does not identify its recipient, even at arm's length.
  if (/^(?:(?:방금|아까)?손(?:을)?흔(?:들었어요|드셨어요|든거예요|드신거예요)|didyou(?:just)?wave|wereyouwaving)$/.test(short)) {
    if (row.facts?.doing==='wave') return row.current?.[i]??missing;
    if (row.facts?.last==='wave') return row.previous?.[i]??missing;
    return missing;
  }
  if (/^(?:(?:지금)?누구(?:랑|하고|와)(?:같이|함께)?(?:걸어요|걷고(?:있어요|계세요)|가세요|가요)|whoareyouwalkingwith(?:rightnow)?)$/.test(short)) {
    const withMe={
      fam:['가족이랑 같이 걷고 있어요.','I’m walking with my family.'],
      friend:['친구랑 같이 가는 길이에요.','I’m walking with a friend.'],
      sch:['같은 학교 다니는 사람이랑 걷고 있어요.','I’m walking with someone from school.'],
      cow:['같은 직장에 다니는 분이랑 가고 있어요.','I’m walking with someone from work.'],
      colleague:['동료랑 같이 가는 길이에요.','I’m walking with a colleague.'],
      nb:['이웃이랑 같이 걷고 있어요.','I’m walking with a neighbour.']
    };
    const role=company?.();
    return typeof role==='string' && Object.hasOwn(withMe,role)?withMe[role][i]:missing;
  }
  // Company was checked against the two live walkers. All other
  // observations still need their own row from the street worker.
  if (!row) return;
  if (/^(?:(?:우리)?(?:음식|주문|주문한거)(?:이|가)?(?:벌써|이제)?나왔(?:어요|어|나요)|isour(?:food|order)here|hasour(?:food|order)arrived)$/.test(short)) {
    if (row.facts?.doing==='seated') return english?'Nothing has arrived yet.':'아직 나온 건 없어요.';
    return row.facts?.doing==='served'?row.current?.[i]??missing:missing;
  }
  // Use only the current plan, never a guessed duration, venue or booking.
  const noPlan=row.facts?.dayEnd===true && !row.facts.next
    ? english?'I don’t have anything else scheduled today.':'오늘은 이 뒤로 따로 잡아 둔 일정이 없어요.' : missing;
  const when=/^(?:다음일정(?:은|이)?(?:몇시|언제)(?:예요|에요|인가요|야)|(?:whenis|whattimeis)yournext(activity|shift|class))$/.exec(short);
  const until=/^(?:다음일정까지(?:시간이)?(?:얼마나?|몇분)남았(?:어요|나요|어)|howlong(?:isit)?untilyournext(activity|shift|class))$/.exec(short);
  if (when || until) {
    const minute=row.facts?.nextMinute;
    const kind=(when || until)[1];
    if (!row.upcoming?.[i] && (!kind || kind==='activity')) return noPlan;
    if (!row.upcoming?.[i] || !Number.isInteger(minute) || minute<=0 || minute>=1440 ||
        (kind && kind!=='activity' && row.facts.next!==kind)) return missing;
    if (until) {
      const left=row.facts.nextIn;
      if (!Number.isInteger(left) || left<1 || left>minute) return missing;
      if (left>90 && !short.includes('몇분')) {
        const h=Math.floor(left/60),m=left%60;
        const duration=english ? h+(h===1?' hour':' hours')+(m?' and '+m+(m===1?' minute':' minutes'):'') :
          h+'시간'+(m?' '+m+'분':'');
        return row.upcoming[i]+' '+(english?'About '+duration+' to go.':duration+' 정도 남았어요.');
      }
      const wait=english ? 'About '+left+(left===1?' minute':' minutes')+' to go.' :
        left+'분 정도 남았어요.';
      return row.upcoming[i]+' '+wait;
    }
    const hour=Math.floor(minute/60),m=minute%60;
    const clock=english ? 'Around '+(hour%12||12)+':'+String(m).padStart(2,'0')+(hour<12?' am.':' pm.') :
      (hour<12?'오전 ':'오후 ')+(hour%12||12)+'시'+(m?' '+m+'분':'')+'쯤이요.';
    return row.upcoming[i]+' '+clock;
  }
  if (/^(?:(?:평소(?:에|엔|에는)?|보통)?(?:한가하면|시간(?:이)?나면|쉴때|쉬는시간|여유가생기면)(?:은|는|엔|에|에는)?(?:보통|주로)?(?:뭐(?:하세요|해요|하고지내세요)|어떻게시간을보내세요)|(?:howdoyouspend|whatdoyoudoin)your(?:spare|free)time)$/.test(short))
    return row.hobby?.[i]??missing;
  if (/^(?:지금)?(?:뭐|무엇을)(?:하시는지|하고계신지)궁금해요$/.test(short))
    return row.current?.[i]??missing;
  if (/^(?:지금|오늘)?(?:배(?:가)?고프세요|배고파요|출출하세요|areyouhungry)$/.test(short) && row.facts)
    return row.facts.need==='hungry'?row.condition?.[i]??missing:missing;
  if (/^(?:지금|오늘)?(?:피곤하세요|피곤해요|많이피곤하시죠|areyoutired)$/.test(short) && row.facts)
    return row.facts.need==='tired'?row.condition?.[i]??missing:missing;
  if (/^(?:왜(?:그렇게|이렇게)?(?:서두르세요|서둘러요|뛰어가세요)|whyareyou(?:rushing|hurrying|inahurry))$/.test(short))
    return row.cue==='hurry' && row.facts?.doing==='hurry' ? row.current?.[i]??missing : missing;
  if (/^(?:(?:아까|방금)?왜(?:그렇게)?(?:서두르셨어요|서둘렀어요|뛰어가셨어요)|whywereyou(?:rushing|hurrying|inahurry))$/.test(short))
    return row.facts?.last==='hurry' ? row.previous?.[i]??missing : missing;
  if (/^(?:(?:요즘(?:은)?\s*)?(?:취미(?:가|는)?\s*(?:뭐예요|뭐야|어떻게\s*되세요)|(?:뭘|뭐|무엇을)\s*할\s*때(?:가)?\s*(?:(?:가장|제일)\s*)?(?:즐거워요|좋아요|재밌어요)|쉬는\s*날(?:엔|에는)?\s*뭐\s*(?:하세요|해요))|what (?:do you (?:like to do|do) for fun|are your hobbies|is your hobby|makes you (?:happy|happiest)))[?？!. ]*$/i.test(question))
    return row.hobby?.[i]??missing;
  if (/^(?:(?:지금\s*)?(?:뭐|무엇을)\s*(?:하세요|하고\s*(?:있어|있어요|계세요)|해요|해)|what are you (?:doing|up to)(?: (?:now|right now))?)[?？!. ]*$/i.test(question))
    return row.current?.[i]??missing;
  if (/^(?:(?:지금)?어디(?:로)?(?:가세요|가(?:시)?는(?:길이에요|중이에요|거예요|(?:길인)?지궁금해요)|가요|가)|whereareyou(?:going|headed|heading)(?:now)?)$/.test(short))
    return ['food','toward','dog','hike','run','walk','errand','visit','cafe','transit'].includes(row.facts?.doing)
      ? row.current?.[i]??missing : missing;
  if (/^(?:(?:(?:아까|방금|좀\s*전(?:에)?|그\s*전에(?:는)?)\s*)?(?:뭐|무엇을)\s*(?:하다(?:가)?\s*(?:오셨어요|왔어요|왔어)|하고\s*(?:계셨어요|있었어요|있었어))|what were you doing (?:earlier|before(?: this)?|just now))[?？!. ]*$/i.test(question))
    return row.previous?.[i]??missing;
  if (/^(?:(?:다음|이따|이따가|이제)(?:엔|에는|에)?(?:일정(?:이|은)?뭐예요|뭐(?:하실거예요|할거야|할거예요|하세요|하실(?:계획|생각)(?:이에요|이세요|인지궁금(?:해요|한데요))))|what(?:'s|is)next(?:foryou)?|what(?:willyoudo|areyoudoing)next)$/.test(short))
    return row.upcoming?.[i]??noPlan;
  if (/^(?:(?:(?:지금|오늘)\s*)?컨디션(?:은|이)?\s*어때(?:요)?|how (?:do you feel|are you feeling)(?: (?:today|now))?)[?？!. ]*$/i.test(question))
    return row.condition?.[i]??missing;
  if (/^(?:그\s*전에(?:는)?\s*무슨\s*일(?:이)?\s*(?:있었|났)(?:어|어요|나요)|what happened before that)[?？!. ]*$/i.test(question))
    return row.before?.report?.[i]??missing;
  if (/^(?:그\s*전에(?:는)?\s*(?:누가\s*)?신고했(?:어|어요|나요)|who (?:called|reported it) before that)[?？!. ]*$/i.test(question))
    return row.before?.call?.[i]??missing;
  if (/^(?:그\s*전에(?:는)?\s*(?:누가\s*)?도와줬(?:어|어요|나요)|who helped before that)[?？!. ]*$/i.test(question))
    return row.before?.help?.[i]??missing;
  if (/^(?:그때\s*(?:뭐|어떻게)\s*(?:하셨어요|했어요|했어)|what did you do then)[?？!. ]*$/i.test(question))
    return row.action?.[i]??missing;
  if (/^(?:(?:아까\s*|방금\s*)?무슨\s*일(?:이)?\s*(?:있었(?:어|어요|나요)|났(?:어|어요|나요)|이에요)|what happened(?: here| earlier)?)[?？!. ]*$/i.test(question))
    return row.report?.[i]??missing;
  if (/^(?:(?:경찰(?:차)?|순찰차)(?:은|는|가|이)?\s*(?:왔|도착했)(?:어|어요|나요)|did (?:(?:the )?police|(?:the|a) patrol car) (?:arrive|come))[?？!. ]*$/i.test(question))
    return row.police?.[i]??missing;
  if (/^(?:구급차(?:는|가)?\s*(?:왔|도착했)(?:어|어요|나요)|did (?:an|the) ambulance (?:arrive|come))[?？!. ]*$/i.test(question))
    return row.ambulance?.[i]??missing;
  if (/^(?:(?:누가\s*)?신고했(?:어|어요|나요)|(?:who (?:called|reported)|did anyone (?:call|report))(?: it| for help)?)[?？!. ]*$/i.test(question))
    return row.call?.[i]??missing;
  if (/^(?:(?:누가\s*)?도와줬(?:어|어요|나요)|who helped|did anyone help)[?？!. ]*$/i.test(question))
    return row.help?.[i]??missing;
  if (/^(?:(?:아까\s*)?(?:누구|누굴)\s*만났(?:어|어요|나요)|who did you (?:meet|see)(?: earlier)?)[?？!. ]*$/i.test(question))
    return row.meeting?.[i]??missing;
  if (/^(?:(?:아까\s*)?(?:누구(?:한테|에게)\s*)?길(?:을)?\s*(?:물어봤|알려\s*(?:줬|드렸))(?:어|어요|나요)|did you (?:ask (?:someone )?for|give(?: someone)?) directions)[?？!. ]*$/i.test(question))
    return /^(ask|guide)_/.test(row.facts?.met)?row.meeting?.[i]??missing:missing;
  if (!/^(?:(?:지금\s*)?(?:무슨|어떤)\s*생각\s*(?:중|해|하세요|중이에|하고\s*(?:있어|계세요))?(?:요|세요)?|what(?:'s| is) on your mind|what are you thinking(?: about)?)[?!. ]*$/i.test(text.trim())) return;
  if (!row.line) return missing;
  return english?row.en:row.cue==='witness'?row.line:'“'+row.line+'” 하는 생각이 들었어요.';
}

// Also installed before the first script on the private loopback page.
// Must remain self-contained for Playwright. Never attach to the public game.
export function installDetail({budget,origin,early,session},reply=residentReply) {
  if (origin && (location.origin!==origin || window!==window.top)) return;
  if (!budget.level) return;
  if (globalThis.__koopDetail && !(early?.desktopPending && globalThis.__koopDetail===early))
    throw Error('A detail layer is already active');
  // Increase everyday traffic only. Keep buses, emergency vehicles,
  // deliveries and special-duty fleets tied to the original service.
  const kinds=new Set(['sedan','sedan_l','ev','suv','suv_mid','kcar_box','hatch','moto']);
  const stats={ticks:0,tracks:0,queries:0,candidates:0,slowed:0,stops:0,paths:0,turns:0,risks:0,playerYields:0};
  const history=new WeakMap(), cells=new Map(), bins=[];
  const span=12, key=(x,z)=>x*1048576+z;
  const extent=span*524288;
  let used=0,epoch=0,west,east,north,south;
  // Resolve the actual neighbour chosen by pedestrianFlow.steer. A
  // stroller, street prop or far-crowd proxy has no speaking partner here.
  const walkers=budget.level>=2 ? new WeakMap() : null;
  let clock=0;
  // Index where each person can walk during the look-ahead. One runner
  // used to widen every driver's search by as much as 24 m on all sides.
  // A track that crosses several cells is tested just once per vehicle.
  function insert(t) {
    if (!(Math.abs(t.x)<extent && Math.abs(t.z)<extent)) return;
    const endX=t.x+t.vx*budget.horizon,endZ=t.z+t.vz*budget.horizon;
    t.x0=Math.min(t.x,endX); t.x1=Math.max(t.x,endX);
    t.z0=Math.min(t.z,endZ); t.z1=Math.max(t.z,endZ);
    west=Math.min(west,t.x0); east=Math.max(east,t.x1);
    north=Math.min(north,t.z0); south=Math.max(south,t.z1);
    const x1=Math.floor(t.x1/span),z1=Math.floor(t.z1/span);
    for (let x=Math.floor(t.x0/span);x<=x1;x++) for (let z=Math.floor(t.z0/span);z<=z1;z++) {
      const idx=key(x,z);
      let list=cells.get(idx);
      if (!list) {
        list=bins[used++]??=[];
        list.length=0;
        cells.set(idx,list);
      }
      list.push(t);
    }
  }
  // The base game's obstacle grid already sees somebody standing in the
  // street. Predict only a real stride on foot, including the first steps
  // off the pavement. A bus passenger, a new body or a teleport has no track.
  const player={player:true};
  function stride(g,dt) {
    const s=g?.st,p=s?.pos;
    if (s?.mode!=='walk' || !p || s.seat || s.inCar || s.bike || s.hallEye || s.metro || s.swimP ||
        s.onGround===false || g.traffic?.busTrip || !Number.isFinite(p.x+p.y+p.z)) return;
    const id=g.residentBody?.person?.uuid??g.npc?.life?.n?.uuid;
    const dx=p.x-player.x,dz=p.z-player.z,speed2=(dx*dx+dz*dz)/(dt*dt);
    const valid=player.epoch===epoch-1 && id===player.id && Math.abs(p.y-player.y)<1 && speed2>.04 && speed2<=64;
    player.epoch=epoch; player.id=id;
    player.x=p.x; player.y=p.y; player.z=p.z;
    if (!valid) return;
    player.vx=dx/dt; player.vz=dz/dt;
    insert(player);
  }
  // One recent fall during player contact. Read it on the existing
  // pedestrian pass, even though the fallen person has no traffic track.
  let fallen=null,contact=null;
  function frame(npc,dt,sample,offset) {
    if (!budget.horizon) return;
    fallen=contact=null;
    stats.ticks++;
    sampleEdge=sample;
    ownOffset=offset;
    // An empty district must not retain old tracks (and the walker
    // chains they point to) in bins we no longer visit.
    for (let i=0;i<used;i++) bins[i].length=0;
    cells.clear();
    used=0;
    epoch++;
    if (!(dt>0 && dt<=.2)) return;
    clock+=dt;
    west=north=Infinity;
    east=south=-Infinity;
    stride(globalThis.__game,dt);
    if (!npc) return;
    let tracks=0;
    for (const group of [npc.active,npc.crowd]) for (const a of group||[]) {
      if (!a || a.ab || a.sit || !Number.isFinite(a.x+a.y+a.z)) continue;
      if (a.kdT>0) {
        if (budget.level>=2 && a.shv?.fall && Number.isFinite(a.shv.t) && a.npc?.uuid && (!contact || a.shv.t<contact.t)) {
          fallen=a;
          contact=a.shv;
        }
        continue;
      }
      let t=history.get(a);
      if (!t) history.set(a,t={});
      if (t.epoch===epoch) continue;
      const dx=a.x-t.x,dz=a.z-t.z;
      // Reject a teleport, a changed deck, a gap or a new track.
      const ok=t.epoch===epoch-1 && t.id===a.npc?.uuid && dx*dx+dz*dz<=36*dt*dt && Math.abs(a.y-t.y)<1;
      if (walkers) {
        if (!ok || t.walk!==a._walk) {
          if (t.pass) t.pass.over=true;
          t.behind=null;
          t.nextPass=t.epoch ? clock+.35 : 0;
          if (a._walk) walkers.set(a._walk,a);
          t.walk=a._walk;
        }
        if (t.pass && (t.pass.over || clock-t.pass.start>1.3)) t.pass=null;
      }
      t.id=a.npc?.uuid;
      // Use last tick's closest oncoming vehicle. Turning and relaxing
      // follow simulation time, even if several views read the same face.
      if (!ok) { t.look=0; t.cross=0; }
      else {
        const alert=t.eta<Infinity;
        const amount=alert?t.angle:0;
        t.look+=(amount-t.look)*(1-Math.exp(-dt*(alert?8:4)));
        t.cross=Math.max(0,t.cross-dt);
      }
      if (a.lrT!=null && a.lrT!==t.lrT) t.cross=1.35;
      t.lrT=a.lrT;
      t.eta=Infinity;
      t.yaw=a.yaw;
      t.vx=ok?dx/dt:0;
      t.vz=ok?dz/dt:0;
      t.x=a.x; t.y=a.y; t.z=a.z; t.epoch=epoch;
      insert(t);
      tracks++;
    }
    stats.tracks=Math.max(stats.tracks,tracks);
  }
  // Follow the very same edge samples used by updateAgentPose. The car
  // may still be pulling out or approaching a stop. Start at its measured
  // position, following changes to the lane without snapping to its centre.
  // No navigation calls, speculative routes, edits to the car, or per-car arrays.
  const sample=new Float64Array(6);
  const path=new Float64Array(4*32);
  let sampleEdge,ownOffset;
  // During an actual turn the incoming tangent can point straight at an
  // empty pavement. Follow the steering curve already committed by
  // updateAgentPose, including its moving control point. Never choose an exit.
  // Leave roundabouts with custom timing, ramps and incomplete data alone.
  function turnPath(a,reach) {
    const c=a.cv,m=a.motion,e=a.edge;
    if (!c || c.length<8 || c.distances || c[14] || e.ys || a.nx?.ys || a.rampExit ||
        a.swT>0 || !(c[6]>0) || !(reach>0)) return 0;
    const exit=c[13]||c[6], total=c[6]+exit, at=c[6]+m[0]-(c[7]?0:e.L);
    if (!(exit>0 && at>=0 && at<total && Number.isFinite(total))) return 0;
    let dx=0,dz=0;
    // Once the exit road is loaded, its lane centre can differ from the
    // original control point. Use the game's own endpoint correction.
    const lane=c[7] && sampleEdge && ownOffset && e.pts && e.cumLen && exit<=e.L && a.pk!==e;
    if (lane) {
      sample[0]=exit;
      sampleEdge(e,sample,sample);
      const offset=ownOffset(a,e,exit);
      dx=sample[0]-sample[3]*offset-c[4];
      dz=sample[1]+sample[2]*offset-c[5];
    }
    const left=total-at, end=Math.min(reach,lane?e.L-m[0]:left);
    if (!(end>.01)) return 0;
    const steps=Math.min(31,Math.ceil(end/(budget.level===3?1.25:budget.level===2?1.75:2.5)));
    let n=0;
    for (let j=0;j<=steps;j++) {
      const d=end*j/steps;
      let x,z;
      if (d<=left || !lane) {
        const t=Math.min(1,(at+d)/total), k=1-t, b=2*t*k;
        x=k*k*c[0]+b*(c[2]+(c[8]?t*c[9]:0))+t*t*c[4];
        z=k*k*c[1]+b*(c[3]+(c[8]?t*c[10]:0))+t*t*c[5];
        if (lane) {
          const u=(m[0]+d)/exit,f=u*u*(3-2*u);
          x+=dx*f; z+=dz*f;
        }
      } else {
        const s=m[0]+d;
        sample[0]=s;
        sampleEdge(e,sample,sample);
        const offset=ownOffset(a,e,s);
        x=sample[0]-sample[3]*offset; z=sample[1]+sample[2]*offset;
      }
      if (!Number.isFinite(x+z)) return 0;
      if (!j) {
        if (Math.hypot(x-m[4],z-m[6])>1) return 0;
        x=m[4]; z=m[6];
      } else if (Math.hypot(x-path[n-4],z-path[n-2])>2*(d-path[n-1])+1) return 0;
      path[n++]=x; path[n++]=m[5]; path[n++]=z; path[n++]=d;
    }
    stats.turns++;
    return n;
  }
  function trace(a,reach) {
    const m=a.motion,e=a.edge,s=m[0];
    if (!(reach>.01) || !sampleEdge || !ownOffset || !e.pts || !e.cumLen || !(s>=0 && s<e.L) ||
        !Number.isFinite(a.lo) || a.cv || a.swT>0 || (a._le && a._le!==e)) return 0;
    if (e.cumLen.length<=2 && !e.ys && !e.j0 && !e.j1 && !e.hd &&
        !e.crA && !e.clA && !e.taperEnd && !e.forkStart && !e.forkEnd) return 0;
    const nominal=ownOffset(a,e,s);
    if (!Number.isFinite(nominal)) return 0;
    sample[0]=s;
    sampleEdge(e,sample,sample);
    if (Math.abs(m[4]-(sample[0]-sample[3]*a.lo))>1 ||
        Math.abs(m[6]-(sample[1]+sample[2]*a.lo))>1) return 0;
    const lift=e.ys?m[5]-sample[4]:0;
    path[0]=m[4]; path[1]=m[5]; path[2]=m[6]; path[3]=0;
    const end=Math.min(e.L-s,reach);
    // More samples in the more capable profiles. Keep corner points, even
    // if the incoming and outgoing pieces have very different lengths.
    const step=budget.level===3?2.5:budget.level===2?3.5:4.5;
    let i=4,d=0,j=1;
    while (d<end) {
      while (j<e.cumLen.length && e.cumLen[j]<=s+d+.01) j++;
      const corner=j<e.cumLen.length?e.cumLen[j]-s:end;
      // Reserve enough samples for the entire visible range on dense data.
      const left=(path.length-i)/4;
      d=left<=1?end:Math.min(end,d+step,left>Math.ceil((end-d)/step)?corner:end);
      sample[0]=s+d;
      sampleEdge(e,sample,sample);
      const offset=a.lo+(ownOffset(a,e,s+d)-nominal);
      const x=sample[0]-sample[3]*offset,z=sample[1]+sample[2]*offset;
      const y=e.ys?sample[4]+lift:m[5];
      if (!Number.isFinite(x+y+z) || Math.hypot(x-path[i-4],z-path[i-2])>2*(d-path[i-1])+1) return 0;
      path[i++]=x; path[i++]=y; path[i++]=z; path[i++]=d;
    }
    stats.paths++;
    return i;
  }
  // Intersect a walking track with the front and rear of the vehicle
  // during each part of the actual lane, including motion along the road.
  function meet(t,n,speed,half,width) {
    for (let i=4;i<n;i+=4) {
      const ux=path[i]-path[i-4],uz=path[i+2]-path[i-2],len=Math.hypot(ux,uz);
      if (len<.01) continue;
      const fx=ux/len,fz=uz/len;
      const begin=path[i-1]/speed,end=path[i+3]/speed;
      const dx=t.x-path[i-4],dz=t.z-path[i-2];
      const along=dx*fx+dz*fz,forward=t.vx*fx+t.vz*fz;
      if (i===4 && along<=0) continue;
      const closing=len/(end-begin)-forward;
      const at=along+begin*forward;
      if (closing<=.1 || at < -half || at>len+half-forward*(end-begin)) continue;
      const eta=begin+Math.max(0,(at-half)/closing);
      if (eta>budget.horizon) continue;
      const leave=Math.min(end,begin+(at+half)/closing);
      const across=dx*fz-dz*fx,sideways=t.vx*fz-t.vz*fx;
      const near=across+sideways*Math.max(0,eta-.35);
      const far=across+sideways*Math.min(budget.horizon,leave+.35);
      if (near*far>0 && Math.min(Math.abs(near),Math.abs(far))>width) continue;
      const y=path[i-3]+(path[i+1]-path[i-3])*Math.max(0,Math.min(1,(at+forward*(eta-begin))/len));
      if (Math.abs(t.y-y)<=1.65) return eta;
    }
    return Infinity;
  }
  // Anticipate pedestrians moving into the lane. Intersect their measured
  // motion with the swept width of the vehicle at the time it will pass.
  // This only lowers an existing target speed. Signal phases, following
  // distance, right of way and the actual brakes stay in the original loop.
  function approach(a,limit) {
    if (!cells.size || !(limit>0) || a.pursuit || a.sr || !a.edge) return limit;
    const m=a.motion, x=m[4],y=m[5],z=m[6],fx=m[7],fz=m[8];
    const speed=Math.max(m[1],Math.min(3,limit));
    const half=a.len*.5, width=a.wid*.5+.48;
    if (!(speed>0 && Math.abs(fx*fx+fz*fz-1)<.01 && half>0 && half<=32 && width>0 && width<=12 &&
        Math.abs(x)<extent && Math.abs(z)<extent) || !Number.isFinite(x+y+z+speed)) return limit;
    stats.queries++;
    // Only an already committed steering curve can cross a road boundary.
    const reach=Math.min(55,speed*budget.horizon+half+1);
    const range=Math.min(reach,a.edge.L-m[0]+half);
    if (!(range>0)) return limit;
    // Distant vehicles must not sample roads for an empty neighbourhood.
    const padding=width+half;
    const radius=(a.cv?reach*2:range)+padding+Math.abs(a.lo||0)+Math.abs(a.edge.w||0)+2;
    if (x<west-radius || x>east+radius || z<north-radius || z>south+radius) return limit;
    const n=a.cv?turnPath(a,reach-half):trace(a,range-half);
    let x0=x,x1=x,z0=z,z1=z;
    if (n) {
      for (let i=4;i<n;i+=4) {
        x0=Math.min(x0,path[i]); x1=Math.max(x1,path[i]);
        z0=Math.min(z0,path[i+2]); z1=Math.max(z1,path[i+2]);
      }
    } else {
      x0=Math.min(x,x+range*fx); x1=Math.max(x,x+range*fx);
      z0=Math.min(z,z+range*fz); z1=Math.max(z,z+range*fz);
    }
    const pad=n?padding:width;
    const ax=Math.floor((x0-pad)/span),bx=Math.floor((x1+pad)/span);
    const az=Math.floor((z0-pad)/span),bz=Math.floor((z1+pad)/span);
    let target=limit;
    for (let i=ax;i<=bx;i++) for(let j=az;j<=bz;j++) {
      const list=cells.get(key(i,j));
      if (!list) continue;
      for (const t of list) {
        if (t.query===stats.queries) continue;
        t.query=stats.queries;
        if (t.player && (a.reck || a.ru)) continue;
        if (t.x1<x0-pad || t.x0>x1+pad || t.z1<z0-pad || t.z0>z1+pad) continue;
        stats.candidates++;
        let eta,gap;
        const dx=t.x-x,dz=t.z-z;
        if (n) {
          eta=meet(t,n,speed,half,width);
          if (!Number.isFinite(eta)) continue;
          gap=eta*speed;
        } else {
          if (Math.abs(t.y-y)>1.65) continue;
          const along=dx*fx+dz*fz,across=dx*fz-dz*fx;
          if (along<=0 || along>range) continue;
          const closing=speed-t.vx*fx-t.vz*fz;
          if (!(closing>.1)) continue;
          eta=Math.max(0,(along-half)/closing);
          if (eta>budget.horizon) continue;
          const sideways=t.vx*fz-t.vz*fx;
          const near=across+sideways*Math.max(0,eta-.35);
          const far=across+sideways*Math.min(budget.horizon,eta+a.len/closing+.35);
          if (near*far>0 && Math.min(Math.abs(near),Math.abs(far))>width) continue;
          gap=along-half;
        }
        if (m[1]>1.5 && eta<2 && eta<t.eta && dx*dx+dz*dz<400 && Number.isFinite(t.yaw)) {
          const angle=Math.atan2(-dx,-dz)-t.yaw;
          const local=Math.atan2(Math.sin(angle),Math.cos(angle));
          if (Math.abs(local)<2.1) {
            t.angle=Math.max(-.92,Math.min(.92,local));
            t.eta=eta;
            stats.risks++;
          }
        }
        // Allow 1.4 m at rest, reaction time and 2.4 m/s² comfortable deceleration.
        const free=gap-1.4-Math.max(0,m[1])*.45;
        const cap=Math.sqrt(4.8*Math.max(0,free));
        if (t.player && cap<limit) stats.playerYields++;
        target=Math.min(target,cap);
      }
    }
    if (target<limit) { stats.slowed++; if (target===0) stats.stops++; }
    return target;
  }
  const minds=new Map();
  // Keep the game's actual pose. Let a recent local observation colour
  // a neutral expression for a moment. Never accumulate changes on the
  // actor, and never redirect a turn, a greeting or a held conversation.
  const gestures=new WeakMap();
  // Read only the partner already selected by the game. Keep all timing
  // here, outside citizen records, and never sample the content of a line.
  const exchanges=new WeakMap();
  const reach2=budget.level===3 ? 24*24 : 12*12;
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  const pulse=(age,start,len)=>smooth(1-Math.abs((age-start)*2/len-1));
  const occupied=a=>a.ab || a.kdT>0 || a.sit || a.wv>0 || a.gaitMode<0 || a.grT>0 ||
    a.gesture && a.gesture!=='none' || a.wsPh || a.re || a._crossWalk || a.act;
  // Posture has separate encodings for bending forward and back.
  // Add a small lean in radians, leaving an untouched pose bit for bit.
  function tiltPose(posture,amount) {
    if (!amount) return posture;
    const tilt=(posture<.5 ? -posture*.14 : (posture-.5)*.44)+amount;
    return tilt<0 ? Math.min(.49,-tilt/.14) : Math.min(.99,.5+tilt/.44);
  }
  function exchange(a,time,head,posture,smile,viewer,owner) {
    const id=a.npc?.uuid;
    const talking=a.talkT>0 && a.w;
    const free=!(a.talkT>0) && !a.chat && !a.say && !a.shv;
    const yielding=free && (a.ntX||0)**2+(a.ntZ||0)**2>.025;
    const witness=free && !yielding && fallen && !fallen.ab && fallen.kdT>0 &&
      fallen.shv===contact && !!fallen.npc?.uuid;
    const peer=talking || (yielding && viewer) || (witness && fallen);
    const other=talking && peer!==viewer;
    let last=exchanges.get(a);
    if (!peer && !last) return;
    const dx=a.x-viewer.x,dz=a.z-viewer.z;
    if (!id || id===owner || !(dx*dx+dz*dz<reach2) || Math.abs(a.y-viewer.y)>2 ||
        occupied(a) || a.xg || a.gaitMode===2 || a.st?.peer || !Number.isFinite(a.yaw) ||
        (other && (peer===a || !peer.npc?.uuid || peer.w!==a || !(peer.talkT>0) || occupied(peer)))) {
      if (last) exchanges.delete(a);
      return;
    }
    // The shader clock is wall time. Local playback and the walkers
    // can advance several steps between renders, or pause together.
    const now=globalThis.__seoulsim?.so?.t;
    if (Number.isFinite(now)) time=now;
    // Identities may change in place during a body switch. A new session,
    // a time wrap or a gap in sampling must not replay a stranger's reply.
    if (last && (last.id!==id || last.owner!==owner || time<last.at || time-last.at>1)) {
      exchanges.delete(a);
      if (!peer) return;
      last=null;
    }
    let yaw=0,bend=0,joy=0;
    if (peer) {
      const x=peer.x-a.x,z=peer.z-a.z,d2=x*x+z*z;
      const range=witness ? 3.5 : yielding ? 4 : 5;
      if (!(d2>.04 && d2<range*range && Math.abs(peer.y-a.y)<(witness ? .85 : 1.35))) {
        if (last) exchanges.delete(a);
        return;
      }
      const angle=Math.atan2(x,z)-a.yaw,turn=Math.atan2(Math.sin(angle),Math.cos(angle));
      if (Math.abs(turn)>(witness ? 1.4 : 1.9)) {
        exchanges.delete(a);
        return;
      }
      const key=peer===viewer ? null : peer.npc.uuid;
      const role=witness ? (peer.shv.held ? 'help' : 'fall') : yielding ? 'pass' : a.say ? 'speak' : 'listen';
      if (!last || last.peer!==key) {
        last={id,owner,peer:key,start:time,at:time,yaw:0,bend:0,joy:0};
        exchanges.set(a,last);
      }
      if (last.role!==role) { last.role=role; last.start=time; last.reply=-Infinity; }
      const age=time-last.start, seed=(a.hs0>>>0)%13/13;
      // A short look at a passer they actually make room for. In a
      // conversation look aside briefly to think, then meet the other
      // person's eyes again. Timing and amplitudes are estimates.
      const target=Math.max(-.87,Math.min(.87,turn));
      if (witness) {
        // Only the actual helping hand releases the concerned look.
        // Use contact time so arriving late never replays the fall.
        const helped=role==='help';
        const k=helped ? pulse(age,0,.95) : pulse(peer.shv.t,.07+seed*.22,2.3);
        yaw=(target-head)*(helped ? .42 : .8)*k;
        bend=(helped ? .035 : .085)*k;
        if (!helped) joy=-.32*k;
      } else if (yielding) {
        const k=pulse(age,.04,1.15);
        yaw=(target-head)*.66*k;
        bend=-.036*k;
      } else {
        const speaking=role==='speak';
        const beat=pulse(age,speaking ? .08 : .42+seed*.25,speaking ? .54 : .72);
        const glance=pulse(age,1.1+seed*.6,.85);
        yaw=(target-head)*(speaking ? .32 : .48)+(seed<.5?-1:1)*glance*(speaking ? .18 : .065);
        bend=(speaking ? .029 : .055)*beat;
        // A listener can return a smile or a laugh, never force one
        // during an argument. The speaker sees a quieter response.
        const laughing=other && peer.lauW>.05;
        if (laughing && !last.laughing) last.reply=time;
        last.laughing=laughing;
        const reply=pulse(time-last.reply,.18+seed*.16,1.1);
        const friendly=other && (peer.mo>0 || peer.nodWeight>.05);
        if (smile>=0 && !(other && peer.mo<0)) joy=Math.max((friendly ? .18 : .08)*beat,.28*reply);
      }
    } else last.role=null;
    const follow=1-Math.exp(-(time-last.at)*(peer?10:6));
    last.at=time;
    last.yaw+=(yaw-last.yaw)*follow;
    last.bend+=(bend-last.bend)*follow;
    last.joy+=(joy-last.joy)*follow;
    if (!peer && Math.abs(last.yaw)+Math.abs(last.bend)+Math.abs(last.joy)<.002) {
      exchanges.delete(a);
      return;
    }
    // Preserve authored nods and laughter.
    if (a.nodWeight>0 || a.lauW>0 || Math.abs(head)>.95 || Math.abs(smile)>=.65) return;
    const q=tiltPose(posture,last.bend);
    return [head+last.yaw*(1-Math.abs(head)/.95),q,smile+last.joy*(1-Math.abs(smile)/.65)];
  }
  // Walkers have already chosen a passing side. Let the one making
  // room look over first and the other acknowledge it a beat later.
  // Only their local faces change. Durations and angles are estimates.
  function ready(a,t,viewer,owner) {
    return t?.epoch===epoch && t.id && t.id===a.npc?.uuid && t.id!==owner &&
      t.walk && t.walk===a._walk && !t.walk.pair && !exchanges.has(a) &&
      (a.x-viewer.x)**2+(a.z-viewer.z)**2<reach2 && Math.abs(a.y-viewer.y)<2 &&
      !occupied(a) && !a.st && !a.stall && !a.xg && !a._cp && !a._rd && !a._rb && !a.shv && !a.hH &&
      !(a.talkT>0 || a.lauW>0 || a.nodWeight>0) && !a.chat && !a.say && !a.hl &&
      !a.strl && !a._escort && !a.snack && !a.task && !a.drunk && !a.cmp &&
      (a.ntX||0)**2+(a.ntZ||0)**2<.01 && a.gaitMode===1 &&
      Number.isFinite(a.yaw) && !risk(a);
  }
  const effort=w=>1-w.scale+Math.abs(w.lean)*.6;
  // A faster walker sees the person ahead, not the other way round.
  // Look for an actual sidestep from behind, then for a closing gap.
  // Keep no extra references to either walker or the street's linked list.
  function overtaking(t,u,bx,bz,x,z) {
    const gap=x*bx+z*bz,side=x*bz-z*bx;
    if (gap>.5 && gap<1.7 && Math.abs(t.walk.lean)>.12) {
      t.behind=u.id;
      t.approach=clock;
    }
    if (t.behind!==u.id || clock-t.approach>1.5 || !(gap>0 && Math.abs(side)>.58 && Math.abs(side)<1.06)) return;
    const pace=u.vx*bx+u.vz*bz,closing=t.vx*bx+t.vz*bz-pace;
    if (pace>.58 && closing>.4 && closing<1.6 && gap<closing*.32) return Math.sign(side);
  }
  // Feet can finish a sidestep in one tick. Give the head time to
  // settle. Multiple views in a tick get the same turn.
  function glanceTurn(t,wanted) {
    const limit=1.7*(clock-t.turnAt);
    t.turnAt=clock;
    t.turn+=Math.max(-limit,Math.min(limit,wanted-t.turn));
    return t.turn;
  }
  function acknowledge(a,viewer,owner,head,posture,smile) {
    const t=history.get(a),w=a._walk;
    if (!t || !t.pass && !w?.by) return;
    let pass=t.pass;
    if (!pass) {
      if (w.by.by && w.by.by!==w || w.by.tick!==w.tick || t.nextPass>clock || !ready(a,t,viewer,owner)) return;
      const b=walkers.get(w.by),u=b && history.get(b),q=b?._walk;
      if (b===a || !u || u.pass || u.nextPass>clock || !ready(b,u,viewer,owner) ||
          t.id===u.id || w.by!==q) return;
      const x=b.x-a.x,z=b.z-a.z,d2=x*x+z*z;
      const ax=w.intentX??w.headingX,az=w.intentZ??w.headingZ;
      const bx=q.intentX??q.headingX,bz=q.intentZ??q.headingZ;
      const seed=(Math.imul(a.hs0^b.hs0,2654435761)>>>0)/4294967296;
      if (w.by.by!==w) {
        if (!(ax*bx+az*bz>.94 && Math.abs(a.y-b.y)<.35)) return;
        const side=overtaking(t,u,bx,bz,x,z);
        if (!side) return;
        t.pass=u.pass=pass={first:w,second:q,owner,start:clock,seed,side};
      } else {
        if (!(d2>.75 && d2<10 && Math.abs(a.y-b.y)<.65 &&
              ax*x+az*z>.15 && bx*x+bz*z<-.15 && ax*bx+az*bz<.25)) return;
        // A clear crossing or an oncoming walker, never just a queue.
        const diff=effort(w)-effort(q);
        if (!(Math.max(effort(w),effort(q))>.025)) return;
        const first=diff>.04 || Math.abs(diff)<=.04 && t.id<u.id ? a : b;
        const closing=(t.vx-u.vx)*x+(t.vz-u.vz)*z;
        const duration=closing>.2 ? Math.max(.70,Math.min(1.1,d2/closing)) : 1;
        t.pass=u.pass=pass={first:first._walk,second:first===a?q:w,owner,start:clock,seed,duration,
          nod:Math.abs(diff)>.15 || seed<.3};
      }
      t.turn=u.turn=0;
      t.turnAt=u.turnAt=clock;
      t.behind=u.behind=null;
      t.nextPass=u.nextPass=clock+5+seed*4;
    }
    if (pass.over) return;
    const first=pass.first===w,b=walkers.get(first?pass.second:pass.first),u=history.get(b);
    if (pass.owner!==owner || u?.pass!==pass || !ready(a,t,viewer,owner) ||
        !ready(b,u,viewer,owner) || Math.abs(a.y-b.y)>.75) {
      pass.over=true;
      return;
    }
    const age=clock-pass.start,{duration,seed}=pass;
    // The first walker's face can be turned away or absent from
    // the view. Never answer before there was a glance to see.
    if (!first && pass.seen==null) return;
    if (pass.side) {
      const p=pass.first,q=pass.second;
      // Walk records still hold the positions before the step. Both
      // people see the same gap from the new positions in this frame.
      const x=first ? b.x-a.x : a.x-b.x,z=first ? b.z-a.z : a.z-b.z;
      const gap=x*q.intentX+z*q.intentZ,side=x*q.intentZ-z*q.intentX;
      if (p.tick!==q.tick || p.by && p.by!==q || q.by && q.by!==p || Math.abs(a.y-b.y)>.4 ||
          !(p.intentX*q.intentX+p.intentZ*q.intentZ>.84 && side*pass.side>.4 && side*pass.side<1.22)) {
        pass.over=true;
        return;
      }
      // Wait until the passer comes abreast. Never answer someone who
      // stopped behind, or look back over a shoulder to follow them.
      if (!first && pass.reply==null) {
        if (gap>0 || age>.61 || age-pass.seen<.1) return;
        pass.reply=age;
      }
      const glance=first ? pulse(age,0,.5+.1*seed)*smooth((gap+.34)/.29) :
        pulse(age,pass.reply,.46+.12*seed)*smooth((.05-gap)/.12);
      // Keep an existing expression and yield to the walker's own gaze.
      const weight=glance*smooth((.36-Math.abs(head))/.19)*smooth((.5-Math.abs(smile))/.2);
      if (!weight && !t.turn) return;
      if (first && weight>.03) pass.seen??=age;
      const angle=pass.side*(first ? .18+.05*seed : -.17+.04*seed);
      return [head+glanceTurn(t,(angle-head)*weight),posture,smile];
    }
    const beat=first ? 0 : Math.max(.14+seed*.13,pass.seen+.11);
    const x=b.x-a.x,z=b.z-a.z,forward=x*Math.sin(a.yaw)+z*Math.cos(a.yaw);
    const ahead=smooth((forward+.1)/.8);
    const look=pulse(age,beat,duration*.87)*ahead;
    if (!first && age<beat+.06 && effort(pass.first)>effort(w)+.12) pass.nod=true;
    const nod=pass.nod && !first ? pulse(age,beat+.06,.52)*ahead : 0;
    if (!(look || nod || t.turn) || Math.abs(head)>.75 || Math.abs(smile)>.55) return;
    if (first && look>.025) pass.seen??=age;
    const delta=Math.atan2(x,z)-a.yaw;
    const angle=Math.max(-.76,Math.min(.76,Math.atan2(Math.sin(delta),Math.cos(delta))));
    const yaw=head+glanceTurn(t,(angle-head)*look*(first ? .46 : .42));
    const q=tiltPose(posture,nod*(.043+.022*seed));
    return [yaw,q,smile+(smile<0?0:(first ? .065 : .13)*Math.max(nod,look))];
  }
  // A stop has its own small line, with one place per rider. A new
  // arrival can acknowledge the neighbour who watches them settle in.
  // Key the memory by the assigned place. Never retain a queue in a face.
  const waits=walkers && new WeakMap();
  function atRest(a,t,viewer,owner) {
    return t?.epoch===epoch && t.id && t.id===a.npc?.uuid && t.id!==owner &&
      a._rd===10 && !a._bus && a.gaitMode===0 && (a.st.x-a.x)**2+(a.st.z-a.z)**2<.04 &&
      (a.x-viewer.x)**2+(a.z-viewer.z)**2<reach2 && Math.abs(a.y-viewer.y)<2 &&
      Number.isFinite(a.yaw) && Math.cos(a.st.yaw-a.yaw)>.94 &&
      !occupied(a) && !risk(a) && !exchanges.has(a) && !a.st.peer &&
      !a.chat && !a.say && !a.shv && !a.hl && !a.task && !a.snack && !a._cp && !a.xg &&
      !a.cmp && !a._escort && !a.hH && !a.stall && !a.strl &&
      !(a.talkT>0 || a.nodWeight>0 || a.lauW>0);
  }
  function stopTurn(a,b) {
    const angle=Math.atan2(b.x-a.x,b.z-a.z)-a.yaw;
    return Math.atan2(Math.sin(angle),Math.cos(angle));
  }
  function atShelter(a,viewer,owner,head,posture,smile) {
    const place=a.st,line=place?.qk?.line,t=history.get(a);
    if (!line) return;
    if (place.qk.serving || !t || t.epoch!==epoch || !t.id || t.id!==a.npc?.uuid || t.id===owner ||
        !((a.x-viewer.x)**2+(a.z-viewer.z)**2<reach2) || Math.abs(a.y-viewer.y)>2) {
      waits.delete(place);
      return;
    }
    let s=waits.get(place);
    if (!s || s.id!==t.id || s.owner!==owner || clock-s.at>.45) {
      s={id:t.id,owner,met:-Infinity};
      waits.set(place,s);
    }
    s.at=clock;
    if (!s.still) {
      const dx=place.x-a.x,dz=place.z-a.z,d2=dx*dx+dz*dz;
      if (a.gaitMode===1 && d2<4 && d2>.04 && dx*t.vx+dz*t.vz>.12) s.walk=clock;
      if (a.gaitMode!==0 || !(d2<.04)) return;
      s.still=clock;
    }
    let pair=s.pair;
    if (!pair) {
      // Read the queue once on arrival. No polling or repeat greetings
      // from people who have been standing here all along. Allow the
      // four-second watch check on arrival to finish first.
      if (!(s.still-s.walk<.8) || clock-s.still<.25 || clock-s.still>5.6 ||
          !atRest(a,t,viewer,owner) || Math.abs(head)>.8) return;
      s.walk=undefined;
      const index=line.indexOf(a);
      if (index<0) return;
      let best=2.2*2.2,j=-1;
      for (let i=0;i<line.length;i++) {
        const b=line[i];
        if (b._rd===11) return;
        if (b===a || b.st?.qk!==place.qk || Math.abs(b.y-a.y)>.35) continue;
        const r=waits.get(b.st),d=(b.x-a.x)**2+(b.z-a.z)**2;
        if (!r || !(d>.55*.55 && d<best && clock-r.still>.6 && clock-r.at<.25 &&
            clock-r.met>5 && r.owner===owner && r.id===b.npc?.uuid && r.id!==t.id &&
            atRest(b,history.get(b),viewer,owner) && Math.abs(stopTurn(b,a))<2.12 && Math.abs(stopTurn(a,b))<2.25)) continue;
        best=d;j=i;
      }
      if (j<0) return;
      const b=line[j],r=waits.get(b.st);
      r.walk=undefined;
      s.met=r.met=clock;
      const seed=((a.hs0^b.hs0)>>>0)%17/17;
      pair=s.pair=r.pair={start:clock,lead:r.id,first:j,second:index,seed};
    }
    const first=pair.lead===t.id,b=line[first?pair.second:pair.first];
    const r=b && waits.get(b.st),age=clock-pair.start;
    if (age>1.28 || pair.over) { s.pair=null; return; }
    if (line[first?pair.first:pair.second]!==a || b?.st?.qk!==place.qk || r?.pair!==pair ||
        r.id!==b.npc?.uuid || Math.abs(b.y-a.y)>.35 || !atRest(a,t,viewer,owner) ||
        !atRest(b,history.get(b),viewer,owner) || Math.abs(head)>.84 || Math.abs(smile)>.6) {
      pair.over=true;
      return;
    }
    if (!first && pair.seen==null) return;
    const start=first ? 0 : Math.max(pair.seen+.1,.26+pair.seed*.12);
    const weight=pulse(age,start,first ? .82 : .78);
    if (!weight) return;
    const angle=stopTurn(a,b);
    const target=Math.max(-.87,Math.min(.87,angle));
    const yaw=Math.max(-.38,Math.min(.38,target-head))*weight;
    if (first && Math.abs(yaw)>.022) pair.seen??=age;
    const nod=first ? 0 : pulse(age,start+.1,.5)*(.025+.018*pair.seed);
    const pose=tiltPose(posture,nod);
    return [head+yaw,pose,smile+(smile<0 ? 0 : weight*(first ? .04 : .08))];
  }
  function risk(actor,holdingHands=false) {
    const t=history.get(actor);
    // A routine left-right check only needs the head. An oncoming
    // vehicle still takes priority over every social pose.
    return t?.epoch===epoch && t.id===actor.npc?.uuid &&
      (Math.abs(t.look)>.006 || !holdingHands && t.cross>0);
  }
  function react(actor,time,head,posture,smile,viewer,owner) {
    const id=actor.npc?.uuid,row=minds.get(id);
    const alert=risk(actor);
    if (budget.level>=2 && viewer && Number.isFinite(time) && !alert) {
      const answer=exchange(actor,time,head,posture,smile,viewer,owner) ||
        (actor._rd===10 ? atShelter(actor,viewer,owner,head,posture,smile) :
          acknowledge(actor,viewer,owner,head,posture,smile));
      if (answer) { gestures.delete(actor); return answer; }
    } else {
      exchanges.delete(actor);
      if (actor._rd===10) waits?.delete(actor.st);
      const pass=history.get(actor)?.pass;
      if (pass) pass.over=true;
    }
    if (!Number.isFinite(time) || actor.ab || actor.kdT>0 || actor.sit ||
        actor.wv>0 || actor.say || actor.chat || actor.nodWeight>0 || actor.gaitMode<0 ||
        Math.abs(smile)>=.65 || Math.abs(head)>.32) {
      gestures.delete(actor);
      return;
    }
    if (alert && !history.get(actor).cross && !occupied(actor) && !actor.xg && !actor.st?.peer) {
      const weight=(1-Math.abs(head)/.32)*(1-Math.abs(smile)/.65);
      return [head+history.get(actor).look*weight,posture,smile];
    }
    if (!row || occupied(actor) || actor.talkT>0 || actor.lauW>0) { gestures.delete(actor); return; }
    let ref=gestures.get(actor);
    if (!ref || ref.id!==id || ref.cue!==row.cue || time<ref.start) {
      ref={id,cue:row.cue,start:time};
      gestures.set(actor,ref);
    }
    const age=time-ref.start;
    if (age>=3.6) return;
    const weight=smooth(age/.5)*smooth((3.6-age)/1.4);
    const q=posture;
    let yaw=0,bend=0,expression=0;
    switch(row.cue) {
      case 'wait':
        if (!actor.xg) return;
        yaw=.24*Math.sin(2.4*age);
        break;
      case 'fam': case 'sch': case 'nb': case 'cow':
        expression=.26;
        break;
      case 'meal': case 'rest': case 'food': case 'cafe':
        expression=.11;break;
      case 'walk': case 'hike': case 'dog': case 'visit':
        expression=.14;
        yaw=.09*Math.sin(1.65*age);
        break;
      case 'seaside': case 'seaRest': {
        if (actor.ph || actor.xg || actor.st || actor._np || actor.activity!=='park_leisure' ||
            !actor.ch?.seaSide || actor.pts!==actor.ch.p) return;
        if (row.cue==='seaRest') {
          // The street turns the body. Scan the view once with the head.
          if (!(actor.wt>0) || !Number.isFinite(actor.restYaw)) return;
          yaw=.13*Math.sin(1.8*age);
          expression=.10;
          break;
        }
        // The sign belongs to the path. Look the other way on the
        // return leg and stagger the glance within the same window.
        if (actor.gaitMode!==1 || actor.wt>0) return;
        const side=actor.ch.seaSide*actor.d;
        if (Math.abs(side)!==1 || ref.side && ref.side!==side) return;
        ref.side=side;
        const t=age-(actor.hs0>>>5 & 7)*.12;
        yaw=-.18*side*smooth(t/.6)*smooth((2.5-t)/1.35);
        expression=.12;
        break;
      }
      case 'toward': case 'errand': case 'door':
        yaw=.1*Math.sin(2.3*age);break;
      case 'snow': case 'rain': case 'shelter':
        // Briefly check the footing. Stay within the same half of the
        // native posture encoding and yield to the umbrella animation.
        if (q>=.5 && !actor.umbrella) bend=Math.min(.085,1-q);
        break;
      case 'shift': case 'class': case 'leave':
        yaw=.11*Math.sin(3.1*age);
        break;
      case 'hurry':
        // A short, focused dip. Do not change the stride, steer the head
        // away from traffic or play a stale worker sample after a stop.
        if (budget.level<2 || alert || !actor._rush || actor.gaitMode!==2 || !actor._clear ||
            actor._jog || actor.xg || actor.umbrella || actor._rd || q<.5) {
          gestures.delete(actor);
          return;
        }
        bend=Math.min(.12,1-q)*(.65+.35*pulse(age,.4,1.3));
        expression=-.085;
        break;
      case 'hungry': expression=-.105;break;
      case 'tired':
        expression=-.18;
        // The posture encoding changes sign at .5. Avoid crossing
        // that discontinuity or interfering with a strong lean.
        bend=q<.5?Math.min(.11,.5-q)*.95:Math.min(.105,1-q);
        break;
      default:return;
    }
    const freedom=weight*(1-Math.abs(smile)/.65);
    return [head+yaw*weight*(1-Math.abs(head)/.32),q+bend*freedom,smile+expression*freedom];
  }
  // These are live links from npc-sim.js and npc.js. A prior encounter,
  // nearby stranger or shared destination cannot establish present company.
  // Never send the other person's name, ID or relationship list to a worker.
  const calendar={};
  let walking, change=0;
  function company(id,g=globalThis.__game,observe) {
    const npc=typeof g?.npc==='function'?g.npc():g?.npc;
    if (!id || npc?.talkingTo!==id || npc.guestOnly) return;
    const owner=g.residentBody?.person?.uuid??npc.life?.n?.uuid;
    // canContact also requires a local phone owner. A visitor without a
    // resident body may still ask the current person a street question.
    if (owner && npc.canContact?.(id)===false) return;
    const live=a=>a?.npc?.uuid && a.npc.uuid!==owner && !a.ab && !a.inside && !a.sit &&
      !a.fell && !a.re && !(a.kdT>0) && !a._rd && Number.isFinite(a.y);
    const byId=a=>a?.npc?.uuid===id;
    const a=npc.active?.find(byId)??npc.crowd?.find(byId);
    if (!live(a)) return;
    const b=a._cp || (a.cmp ? npc.active?.find(t=>t?.npc?.uuid===a.cmp) :
      npc.active?.find(t=>t?.cmp===id));
    if (!live(b) || b.npc.uuid===id || !(Math.hypot(b.x-a.x,b.z-a.z)<=2.6) ||
        !calendar.sameLevel?.(a,b)) return;
    // Only an explicit question needs a way to compare the two ends of
    // a slow reply. Keep a weak reference to one pair, never a resident list.
    function present(tie) {
      if (tie && observe) {
        if (!walking?.has(a.npc) || !walking.has(b.npc)) {
          walking=new WeakSet([a.npc,b.npc]);
          change++;
        }
        observe(change);
      }
      return tie;
    }
    if (a._cp) {
      if (b._cp!==a || !(npc.active?.includes(b) || npc.crowd?.includes(b))) return;
      const tie=calendar.censusTie?.(a.npc.sim,b.npc.sim);
      if (tie) return present(tie);
      // Non-census populations keep the relationship calculation private.
      // Their simulator records the kind when it forms this walking pair.
      const log=globalThis.__seoulsim?.so?.log??npc.encounters;
      const peer=b.npc.uuid;
      if (Array.isArray(log)) for (let j=log.length-1;j>=Math.max(0,log.length-128);j--) {
        const entry=log[j];
        if (!Array.isArray(entry) || !((entry[2]===id && entry[4]===peer) ||
            (entry[2]===peer && entry[4]===id))) continue;
        if (['fam_walk','cow_walk','sch_walk'].includes(entry[6])) return present(entry[6].slice(0,3));
      }
      return;
    }
    const lead=a.cmp?b:a,follow=a.cmp?a:b;
    const tie=lead.npc.rel?.find?.(r=>r?.[0]===follow.npc.uuid)?.[1];
    if (follow.cmp!==lead.npc.uuid || !['f','c','n'].includes(tie)) return;
    return present(calendar.introductionTie?.(lead.npc,follow.npc));
  }
  function recall(id,text,english) {
    const row=minds.get(id);
    const g=globalThis.__game;
    if (id===(g?.residentBody?.person?.uuid??g?.npc?.life?.n?.uuid)) return;
    // The tray or seats can change between a sample and the question.
    if (g?.npc?.guestOnly || row?.facts?.doing==='served' || row?.facts?.doing==='seated') {
      const guest=g?.npc?.guestOnly && g.npc.talkingTo===id && g.npc.guests?.find(a=>a.npc?.uuid===id);
      if (!guest?.inside || !guest.table || guest.mode!=='sit' || g.npc.canContact?.(id)===false ||
          row?.facts?.doing!==(guest.table.served?'served':'seated')) return;
    }
    return reply(row,text,english,undefined,()=>company(id,g));
  }
  const layer=early??{};
  delete layer.desktopPending;
  globalThis.__koopDetail=Object.freeze(Object.assign(layer,{budget,stats,frame,approach,minds,recall,react,alert:risk,calendar,company,session,
    count:(kind,count)=>kinds.has(kind)?Math.round(count*budget.cars):count}));
}

export async function attachDetail(page,url,budget) {
  if (!budget.level) return;
  if (!/^http:\/\/127\.0\.0\.1:\d+\/$/.test(url)) throw Error('Expected loopback');
  const origin=new URL(url).origin;
  await page.addInitScript({content:'('+installDetail+')('+JSON.stringify({origin,budget})+','+residentReply+')'});
  if (budget.level>=2) {
    // Only the native pose reader needs the full gesture and wardrobe graph.
    const {installConversations}=await import('./conversations.mjs');
    const {cues}=await import('./gesture-cues.mjs');
    await page.addInitScript(installConversations,{origin,budget,cues});
  }
}
