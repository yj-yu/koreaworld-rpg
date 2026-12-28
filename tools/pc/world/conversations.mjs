// All participants and speaking turns come from the game. No text is read.
// The private native bridge also supplies the hand animation table. Electron
// keeps the game's own hands, mouth and gestures, and reads only face poses.

// Self-contained for page.addInitScript. Keep clocks outside pooled actors.
// The game supplies the pairs. There is no neighbour search or new activity.
export function installConversations({origin,budget,cues}) {
  if (origin && (location.origin!==origin || window!==window.top)) return;
  if (budget.level<2) return;
  const radius=budget.level===3?24:12,limit=budget.level===3?12:6;
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
  const rise=x=>(x=clamp(x),x*x*(3-2*x));
  const beat=(age,at,length)=>rise(1-Math.abs((age-at)*2/length-1));
  const envelope=(age,length,fade)=>rise(age/fade)*rise((length-age)/fade);
  const blocked=a=>a.ab || a.sit || a.kdT>0 || a.shv || a._crossWalk || a.xg || a.re ||
    a.specT>0 || a.dgT>0 || a.fell || a._escort ||
    a.st?.loud && a.st.scene!=='child' && a.st.scene!=='elder' ||
    a.hl || a.wsPh || a.gesture && a.gesture!=='none' || a.gaitMode===2 ||
    (a.gaitMode<0 && a.gaitMode!==-3) || globalThis.__koopDetail?.alert?.(a);
  // Respect the original hand assignments in people/habits.js. A briefcase
  // or cane leaves the left hand free, a cup or shopping bag the right.
  const both=cues && new Set(['talk_both','give','take','think','surprise','hips','cheer',
    'shrug','big_heart','hug','tears'].map(name=>cues[name][0]));
  const available=a=>{
    if (a.hH || a.hih || a.strl || a.soloCanopy || a.sharedCanopy || a.passGrip ||
        a.liftGrip || a._umb || a.task || a.gaitMode<0 || a.fadeMode<0 || a.wv>0 ||
        a.carry && typeof a.carry!=='object' || a.sbg && !Number.isInteger(a.sbg)) return 0;
    const right=!(a.carry || a.snack);
    const left=!(a.sbg || a.trl || a.smk || a._dog || a.activity==='dog_walk');
    return right && left ? 2 : right ? 1 : left ? -1 : 0;
  };
  const distance=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
  let past=new WeakMap(),requests=new WeakMap(),previous,previousFrame;
  const projectFrame=(viewer,owner,frame)=>{
    if (!viewer || owner!==previous || frame<previousFrame) {
      past=new WeakMap();requests=new WeakMap();
    }
    previous=owner;previousFrame=frame;
    if (!viewer) return;
    const cast=new Map();
    const so=globalThis.__seoulsim?.so;
    function observe(a,face) {
      // Spoken turns between companions and small groups are the only
      // addition to the installed renderer. Its direct chat already animates.
      if (!cues && (a.act || a.st?.scene || a.grT>0 || a.talkT>0 || a.chatGaze)) {
        past.delete(a);
        return;
      }
      if (!(a.st?.peer || a._cp || a.grT>0 || a.talkT>0 || past.has(a)) ||
          !a.npc?.uuid || a.npc.uuid===owner || !(distance(a,viewer)<radius*radius) ||
          !(Math.abs(a.y-viewer.y)<2) || blocked(a)) {
        past.delete(a);
        return;
      }
      const t=Number.isFinite(so?.t)?so.t:face[4];
      const job=a.st?.scene && a.act;
      if (job && typeof job==='object' && !requests.has(job)) requests.set(job,t);
      cast.set(a,{face,t});
    }
    function paired(a,b,range) {
      if (!cast.has(a) || !cast.has(b) || a===b || a.npc.uuid===b.npc.uuid ||
          !(Math.abs(a.y-b.y)<1.05)) return false;
      const d=distance(a,b);
      return d>.04 && d<range*range;
    }
    function turns() {
      const length=so?.J?.bubble || 1.9;
      for (const q of so?.say??[]) {
        const age=so.t-q.t0;
        if (!(age>=0 && age<length) || !cast.has(q.a)) continue;
        const m=q.meeting;
        let group;
        if (m) {
          if (m.closed || !m.talking || m.until<=so.t || m.a.st!==m.sa || m.b.st!==m.sb ||
              m.a.npc!==m.na || m.b.npc!==m.nb || m.sa.peer!==m.b || m.sb.peer!==m.a ||
              !paired(m.a,m.b,2.1)) continue;
          group=[m.a,m.b];
          // The new arrival is still walking into the triangle at first.
          if (m.c && m.c.st===m.sc && m.sc?.peer===m.a && distance(m.c,m.sc)<.25 &&
              paired(m.c,m.a,2.2) && paired(m.c,m.b,2.2)) group.push(m.c);
          if (!group.includes(q.a)) continue;
        } else {
          const b=q.walkWith;
          if (!b || q.a._cp!==b || b._cp!==q.a || !paired(q.a,b,3.5)) continue;
          group=[q.a,b];
        }
        for (const a of group) {
          const row=cast.get(a);
          // A later interjection takes the floor, regardless of array order.
          if (row.line && row.line.t0>=q.t0) continue;
          row.line=q;
          const speaking=q.a===a;
          let peer=speaking ? (a===group[0]?group[1]:group[0]) : q.a;
          if (speaking && group.length===3 && age>length*.55)
            peer=group.find(b=>b!==a && b!==peer);
          row.turn={peer,speaking,age,length,kind:m?.k||'walk',third:a===m?.c};
        }
      }
    }
    function project(a,row,seen) {
      const {face,t}=row,id=a.npc.uuid,st=a.st;
      const direct=a.talkT>0 && a.w?.w===a && a.w.talkT>0 && paired(a,a.w,5);
      const greeting=a.grT>0 && a.grW?.grW===a && a.grW.grT>0 && paired(a,a.grW,3);
      const scene=st?.scene && st.peer;
      const wave=st?.scene==='friend' && a.act?.name==='wave' && scene?.npc &&
        seen.has(scene) && !blocked(scene) && Math.abs(a.y-scene.y)<1.05 && distance(a,scene)<=400;
      const staged=scene && (scene.npc ? wave || paired(a,scene,6) && scene.st?.scene===st.scene :
        Number.isFinite(scene.x+scene.z) && distance(a,scene)<36);
      const turn=row.turn;
      const peer=direct?a.w:greeting?a.grW:staged?scene:turn?.peer;
      let last=past.get(a);
      if (last && (last.id!==id || last.npc!==a.npc || last.t>t || t-last.t>.6 ||
          last.frame>frame || last.peer?.npc!==last.person || last.person?.uuid!==last.peerId)) {
        past.delete(a);last=null;
      }
      if (!peer && (!last || !cast.has(last.peer) || st && last.st!==st || a.talkT>0 || a.grT>0)) {
        past.delete(a);
        return;
      }
      if (!last) {
        last={id,npc:a.npc,t,frame,yaw:0,bend:0,joy:0,weight:0,brow:0};
        past.set(a,last);
      }
      // Manual simulation steps need not render another browser frame.
      const dt=t-last.t;
      last.t=t;last.frame=frame;
      const seed=((Math.imul(a.hs0|0,2654435761)>>>8)+.5)/16777216;
      let yaw=0,bend=0,joy=0,brow=0,voice=0,hand,side=seed<.23?-1:1,elapsed=0,strength=0;
      if (peer) {
        const mode=direct?'direct':greeting?'greet':staged?'scene':'turn';
        if (last.mode!==mode || last.peer!==peer || direct && last.speaker!==!!a.say) {
          last.start=t;last.speaker=direct && !!a.say;
        }
        last.mode=mode;last.peer=peer;last.person=peer.npc;last.peerId=peer.npc?.uuid;last.st=st;
        const angle=Math.atan2(peer.x-a.x,peer.z-a.z)-a.yaw;
        const turnTo=Math.atan2(Math.sin(angle),Math.cos(angle));
        const target=clamp(turnTo,-.85,.85),age=t-last.start;
        const friendly=face[3]>=0 && !(peer.mo<0) && st?.scene!=='quarrel' && !st?.loud;
        const speak=(s,len)=>{
          const k=envelope(s,len,.22);
          // Estimated jaw rhythm, no speech analysis or sound on this link.
          voice=k*(.18+.09*Math.sin(s*22+seed*4)+.065*Math.sin(s*14.1));
          brow=.31*beat(s,.08,.75);
        };
        const move=(name,s,scale=1,len=cues?.[name]?.[1])=>{
          if (!Object.hasOwn(cues,name) || !(s>=0 && s<len)) return;
          hand=cues[name][0];elapsed=s;strength=scale*envelope(s,len,Math.min(.34,len*.32));
        };
        if (direct) {
          // The existing detail layer already handles their gaze and reply.
          if (last.speaker) {
            speak(age,Math.min(age+a.talkT,5.4));
            move(seed<.22?'talk_both':'talk_hand',age-.12,.8);
          } else brow=.24*beat(age,.35+seed*.2,.8);
        } else if (greeting) {
          // The game already bows both bodies. Stagger eye contact and recovery.
          const lead=a.hs0===peer.hs0 ? id<peer.npc.uuid : a.hs0<peer.hs0;
          const k=beat(age,lead?0:.16,.95);
          yaw=(target-face[1])*.48*k;
          brow=.32*k;
          if (friendly) joy=.13*k;
        } else if (staged) {
          const act=a.act,name=act?.name,s=t-requests.get(act);
          const other=peer.act,heard=t-requests.get(other);
          yaw=(target-face[1])*(scene.npc ? .55 : .7);
          if (act?.side) side=act.side==='L'?-1:1;
          const talking=name==='talk_hand' || name==='talk_both';
          const replying=other?.name==='talk_hand' || other?.name==='talk_both';
          // A new line may start before the previous hand clip finishes.
          const interrupted=talking && replying && heard<s;
          if (name && !act.at && !act.need && !interrupted &&
              (name!=='hug' || distance(a,peer)<.55)) move(name,s);
          if (name==='bow') bend=.15*envelope(s,1.9,.52);
          if (name==='bow_deep') bend=.21*envelope(s,3,.7);
          if (name==='nod') bend=.095*beat(s,.04,.56)+.056*beat(s,.63,.55);
          if (name==='shake_head') yaw+=.23*Math.sin(s*9)*envelope(s,1.6,.25);
          if (name==='look') yaw+=.55*(envelope(s,1.9,.5)-envelope(s-2.2,1.9,.5));
          if (name==='surprise') brow=.62*beat(s,0,1.7);
          if (talking && !interrupted) speak(s,cues[name][1]);
          else if (replying || other?.name==='point') {
            const listen=beat(heard,.38+seed*.34,.85);
            brow=.28*listen;
            if (friendly && !bend) bend=.052*listen;
          }
          if (st.scene==='quarrel' && name!=='hug' && name!=='laugh') joy=-.18;
          // Only the source can start a search or assign a helper. Keep
          // these exchanges separate from cheerful street conversations.
          if (st.loud) {
            joy=-.15;
            if (name==='tears') {
              const k=envelope(s,cues.tears[1],.35);
              bend=.08*k;joy-=.28*k;brow=.56*k;
            } else if (other?.name==='tears' || name==='lean_knees') {
              bend=.105;brow=.36;
            }
          }
          if (friendly) {
            if (name==='high_five' || name==='wave' || name==='wave_small' || name==='hug' ||
                name==='v_sign' || name==='big_heart' || name==='thumb_up') joy=.34*envelope(s,cues[name][1],.3);
            if (name==='laugh') joy=.48*envelope(s,cues.laugh[1],.36);
            else if (other?.name==='laugh') joy=Math.max(joy,.4*beat(heard,.18+seed*.17,1.65));
          }
        } else {
          const {age:s,length:len,kind,speaking,third}=turn;
          const walk=kind==='walk',formal=kind==='cow'||kind==='nb';
          const delay=speaking ? .07 : .33+seed*.22+(third ? .16 : 0);
          const k=beat(s,delay,speaking ? .64 : .78);
          const interest=walk ? .68*envelope(s,len,.48) : .68;
          yaw=(target-face[1])*interest;
          if (walk) yaw*=.75;
          bend=k*(speaking ? .031 : formal ? .085 : .058)*(walk ? .5 : 1);
          if (friendly) joy=k*(formal ? .11 : .23);
          if (!speaking) {
            brow=.22*k;
            if (!walk && !formal && seed>.65) bend+=.032*beat(s,delay+.6,.46);
          } else if (cues) {
            speak(s,len);
            // A companion keeps a smaller gesture on the outside hand.
            if (walk) side=turnTo>0?1:-1;
            const emphatic=!walk && !formal && seed<.32 && !third;
            move(emphatic?'talk_both':'talk_hand',s-.08,walk ? .38 : formal ? .64 : .86,len-.12);
          }
        }
        if (Math.abs(turnTo)>2.1 && !staged) yaw=bend=joy=brow=voice=strength=0;
      } else last.mode=null;
      const follow=1-Math.exp(-dt*(peer?12:8));
      for (const [key,to] of [['yaw',yaw],['bend',bend],['joy',joy],['brow',brow]])
        last[key]+=(to-last[key])*follow;
      if (!peer && Math.abs(last.yaw)+last.bend+Math.abs(last.joy)+last.brow+last.weight<.002) {
        past.delete(a);
        return;
      }
      if (Math.abs(face[1])<1 && !a.nodWeight && !(a.lauW>.05) && !(a.wv>0)) {
        face[1]=clamp(face[1]+last.yaw,-1.1,1.1);
        const lean=face[2]<.5?-face[2]*.14:(face[2]-.5)*.44;
        const tilt=lean+last.bend;
        if (last.bend>.0001) face[2]=tilt<0?clamp(-tilt/.14,0,.49):clamp(.5+tilt/.44);
        if (Math.abs(face[3])<.65) face[3]=clamp(face[3]+last.joy*(1-Math.abs(face[3])/.65),-1,1);
        if (st?.loud || st?.scene==='quarrel') face[3]=Math.min(0,face[3]);
      }
      if (!cues) return;
      // Ease one motion away before switching sides or starting another.
      const free=available(a);
      if (free!==2) {
        if (hand===cues.talk_both[0]) hand=cues.talk_hand[0];
        if (!free || both.has(hand)) strength=0;
        if (!free || last.side!==free || both.has(last.hand)) last.weight=0;
        if (free) side=free;
      }
      if (last.weight>.015 && (last.hand!==hand || last.side!==side)) {
        last.weight*=Math.exp(-dt*18);last.elapsed+=dt;
      } else {
        last.hand=hand;last.side=side;last.elapsed=elapsed;
        last.weight+=(strength-last.weight)*(1-Math.exp(-dt*18));
      }
      const arm=last.hand && last.weight>.015;
      if (arm || last.brow>.01 || voice>.01) {
        const request=[face[0],arm?last.hand:0,last.side,last.elapsed,arm?last.weight:0,last.brow,voice];
        if (arm && last.hand===cues.high_five[0] && hand===last.hand && peer?.st?.peer===a &&
            peer.act?.name==='high_five' && paired(a,peer,1.32)) request.push(cast.get(peer).face[0]);
        return request;
      }
    }
    return {observe,finish(seen) {
      if (!cast.size) return;
      turns();
      if (!cues) {
        for (const [a,row] of cast) project(a,row,seen);
        return;
      }
      const out=[];
      for (const [a,row] of cast) {
        const action=project(a,row,seen);
        if (action) out.push({action,range:distance(a,viewer)});
      }
      if (!out.length) return;
      const selected=out.sort((a,b)=>a.range-b.range).slice(0,limit).map(x=>x.action);
      // An incomplete greeting must never leave one palm hanging in space.
      for (const action of selected) {
        if (action[1]===cues.high_five[0] &&
            !selected.some(other=>other[0]===action[7] && other[7]===action[0])) {
          action.length=7;
          action[1]=cues.wave_small[0];
        }
      }
      return selected.sort((a,b)=>a[0]-b[0]);
    }};
  };
  if (!cues) return projectFrame;
  globalThis.__koopConversations=projectFrame;
}
