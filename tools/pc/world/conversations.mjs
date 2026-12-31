// Only installed on the private PC page. All participants, speaking turns
// and authored gestures come from the game. A turn contains no dialogue.
import { GESTURES } from '../../../public/people/gestures.js';
import '../../../public/people/contact-moves.js';

export const actions=['talk_hand','talk_both','wave_small','wave','point','give','take',
  'think','laugh','surprise','v_sign','hips','cheer','high_five','reach','beckon',
  'thumb_up','shrug','big_heart','smile_hair','hug','tears',
  'phone','photo','selfie','text','call','touch','pick_up','bow','bow_deep','lean_knees',
  'watch','stretch','flyer','snack','map_point','reassure','umbrella',
  'knocked_down','on_stretcher','by_fallen','cover_head','calm_down','tumble','bumped','cup'];
// Keep the paper in one grip. The offer parameter moves that same
// arm out towards the passer and back between offers.
// The last value bounds the local pose clock. Street helpers wait
// up to 90 s and peacemakers 40 s, with time to lower their arms.
const clocks={knocked_down:2,by_fallen:91,calm_down:41,tumble:9,bumped:1.4};
export const cues=Object.fromEntries(actions.map((name,i)=>
  [name,[i+1,name==='flyer'?0:GESTURES[name].seconds,clocks[name]??6]]));

// Self-contained for page.addInitScript. Keep clocks outside pooled actors.
// The game supplies the pairs. There is no neighbour search or new activity.
export function installConversations({origin,budget,cues,styles}) {
  if (origin && (location.origin!==origin || window!==window.top)) return;
  if (budget.level<2) return;
  const radius=budget.level===3?24:12,limit=budget.level===3?12:6;
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
  const rise=x=>(x=clamp(x),x*x*(3-2*x));
  const beat=(age,at,length)=>rise(1-Math.abs((age-at)*2/length-1));
  const envelope=(age,length,fade)=>rise(age/fade)*rise((length-age)/fade);
  const variation=a=>((Math.imul(a.hs0|0,2654435761)>>>8)+.5)/16777216;
  // Estimated jaw rhythm, no speech analysis or sound on this link.
  const jaw=(s,len,seed)=>envelope(s,len,.22)*(.18+.09*Math.sin(s*22+seed*4)+.065*Math.sin(s*14.1));
  const atWindow=a=>a.st?.scene==='window' && a.st.peer?.st?.scene==='window' &&
    a.st.peer.npc?.guardianUuid===a.npc.uuid;
  const blocked=(a,joining,witness)=>a.ab || a.sit || a.kdT>0 || a.shv || a.re && !witness ||
    a.specT>0 || a.dgT>0 || a.fell || !joining && (a._crossWalk || a.xg || a._escort && !atWindow(a) && !(a.st?.loud && a.st.scene==='child')) ||
    a.st?.loud && a.st.scene!=='child' && a.st.scene!=='elder' && a.st.scene!=='faint' ||
    // habits.js suspends screen and call walk styles during a street scene.
    a.hl || a.wsPh && !a.st?.scene || a.gesture && a.gesture!=='none' ||
    a.gaitMode===2 && !(a.st?.scene==='dropped' && (!a.st.peer?.st || a.st.returnTo===a.st.peer.npc)) ||
    (a.gaitMode<0 && a.gaitMode!==-3) || globalThis.__koopDetail?.alert?.(a,joining);
  // Respect the original hand assignments in people/habits.js. A briefcase
  // or cane leaves the left hand free, a cup or shopping bag the right.
  const both=new Set(['talk_both','give','take','think','surprise','hips','cheer',
    'shrug','big_heart','hug','tears','photo','selfie','text','bow','bow_deep','lean_knees','stretch','flyer','map_point','reassure'].map(name=>cues[name][0]));
  const replies=new Set(['take','give','wave_small','shake_head']);
  // _umb is the cached cloth colour. It can outlive a shower.
  const hasCanopy=a=>a.soloCanopy || a.sharedCanopy || a.passGrip || a.liftGrip;
  const readingRow=a=>a.gaitMode===-1 || a.fadeMode===-1 && a.fadeWeight>0;
  const available=(a,busy=0,eating=false,screen=false)=>{
    if (a.hH || a.hih && a.st?.scene!=='window' || a.strl || hasCanopy(a) ||
        a.task || !screen && (a.gaitMode<0 || a.fadeMode<0) || a.wv>0 ||
        a.carry && typeof a.carry!=='object' || a.sbg && !Number.isInteger(a.sbg)) return busy;
    const right=!(a.carry || a.snack && !eating);
    const left=!(a.sbg || a.trl || a.smk || a._dog || a.activity==='dog_walk');
    return right && left ? 2 : right ? 1 : left ? -1 : 0;
  };
  const distance=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
  // Read the line locally. If another event took it over, do not animate
  // the old words. No strings or incident data go to the native client.
  const lineAge=a=>{
    const r=a.re;
    return r.told && r.line && a.gl===r.line && r.t>=r.at?r.t-r.at:Infinity;
  };
  // A line can be heard before there is a valid pose (e.g. the
  // listener is still approaching). Retain only the selection for that
  // speaker, never arm history from a different person or scene.
  const freeHand=new Set(['wave','wave_small','talk_hand','point','thumb_up'].map(n=>cues[n][0]));
  let voices,sips,devices,steps;
  function selection(a) {
    const pose=past.get(a);
    if (pose) return pose;
    const mark=a.st||a;
    let voice=voices?.get(mark);
    if (!voice || voice.npc!==a.npc || voice.id!==a.npc.uuid) {
      voice={npc:a.npc,id:a.npc.uuid};
      (voices??=new WeakMap()).set(mark,voice);
    }
    return voice;
  }
  let sequence=0;
  // turnHead in npc.js supplies the pair and both horizontal turns.
  // Do not steer either head away from traffic or another response.
  const distracted=(p,t,walking=false)=>p.xg || p._crossWalk || p.lrT>t-1.35 || p.talkT>0 || p.grT>0 ||
    !walking && p._cp || p.nodWeight>0 || p.ntL>t || p.snT>t || p.dgL>t || globalThis.__koopDetail?.alert?.(p);
  function tilt(face,angle,weight) {
    if (!(weight>0)) return;
    const start=face[2]<.5?-face[2]*.14:(face[2]-.5)*.44;
    const bend=start+(angle-start)*weight;
    face[2]=bend<0?clamp(-bend/.14,0,.49):clamp(.5+bend/.44);
  }
  function familyLook(a,b,adult,child,grip,w,t) {
    const dy=a.y-b.y+.92*(a.hM-b.hM),dt=t-grip.lookT;
    if (a._bd!==b || !(dy>.02) || !Number.isFinite(dy) || !Number.isFinite(t) ||
        distracted(a,t) || distracted(b,t)) {
      grip.look=0;
      return;
    }
    // A fleeting interruption can end before the heads return to
    // centre. Resume from that angle instead of repeating the nod.
    const looking=a.chat && b.chat && a._bdT>t;
    if (!grip.look || !(dt>=0 && dt<=.3)) {
      grip.look=looking?1:0;
      grip.age=0;
    } else {
      grip.look=clamp(grip.look+(looking?dt:-dt)/.52);
      if (looking) grip.age+=dt;
    }
    grip.lookT=t;
    if (!grip.look) return;
    const age=grip.age,delay=.17+.12*variation(a);
    const angle=Math.atan2(dy,Math.hypot(a.x-b.x,a.z-b.z));
    const weight=w*rise(grip.look);
    tilt(child,-Math.min(.064,angle*.11),weight*rise(age/.32)*rise((-child[1]-.08)/.55));
    tilt(adult,Math.min(.158,angle*.23)+.026*beat(age,delay+.31,.68),
      weight*rise((age-delay)/.39)*rise((adult[1]-.08)/.55));
  }
  // Street reactions are already decided by npc/street-reacts.js.
  // Keep clocks here only while a visible actor has a job to do.
  let reactions,assisted;
  const poses={squat:'by_fallen',call:'call',film:'photo',duck:'cover_head',part:'calm_down',puff:'lean_knees'};
  // Use the original contact clock, including an approach that starts
  // before the hands meet and an interrupted reach. Only send local
  // coordinates. A person can enter view after the impact.
  function impact(a,face,range,time,state) {
    const hit=a.shv,down=hit.fall;
    if (!Number.isFinite(hit.t) || hit.t<0 || a.fell || a.kdA || a.sit) return;
    let action;
    if (down) {
      if (!(a.kdT>0 && hit.k>=0 && hit.k<=1) || !Number.isFinite(hit.k)) return;
      const hand=hit.offer,side=hand?.side==='L'?-1:1;
      const phase=(hit.front?1:0)+(hit.rise?2:0);
      action=[face[0],cues.tumble[0],side,Math.min(hit.t,cues.tumble[2]),1,0,0,hit.k,phase];
      if (hand?.k>0 && hand.k<=1 && Number.isFinite(hand.k) && Math.abs(hand.x)<=.55 &&
          Math.abs(hand.z)<=.55 && Math.abs(hand.y)<=1.8 && [hand.x,hand.y,hand.z].every(Number.isFinite))
        action.push(hand.k,hand.x,hand.y,hand.z);
    } else {
      const hands=available(a,null);
      if (hands===null || a.st || a.act || a.re || a.hl || a.wsPh || a.specT>0 || a.dgT>0 ||
          hit.t>cues.bumped[2] || !(hit.hard>=0 && hit.hard<=1) ||
          !(Math.abs(hit.x)<=1 && Math.abs(hit.z)<=1) || ![hit.x,hit.z,hit.hard].every(Number.isFinite)) return;
      const start=rise(hit.t/.05),fade=rise((1.4-hit.t)/.35);
      action=[face[0],cues.bumped[0],hands===-1?-1:1,hit.t,start*fade,.42*beat(hit.t,0,.43),0,
        hit.x,hit.z,hit.hard,Math.abs(hands)];
    }
    if (state?.role!==hit) state={role:hit,npc:a.npc,id:a.npc.uuid};
    state.t=time;
    (reactions??=new WeakMap()).set(a,state);
    return {action,state,range,face:down?face:null,down:down?a:null};
  }
  function reaction(a,face,time,viewer,owner) {
    const r=a.re,down=a.kdT>0,range=distance(a,viewer);
    if (!Number.isFinite(time) || !a.npc?.uuid || a.npc.uuid===owner || a.ab ||
        !(range<radius*radius && Math.abs(a.y-viewer.y)<2)) return;
    let state=reactions?.get(a);
    if (state && (state.npc!==a.npc || state.id!==a.npc.uuid || time<state.t || time-state.t>.6)) state=null;
    if (a.shv && (!down || a.shv.fall)) return impact(a,face,range,time,state);
    const seed=variation(a);
    let name,age,w=1,side=1,voice=0,brow=0,patient;
    if (down) {
      // A late arrival sees the body already lying down. The airborne
      // phase starts the fall. The final .9 s of kdT play the recovery.
      name=a.fell?.bed?'on_stretcher':'knocked_down';
      if (state?.name!==name || a.kdA && !state.air) {
        // Reverse an interrupted lift from the last sampled arm position.
        // If the person is recovering, finish before the sit-up starts.
        const moving=a.fell?.bed ? state?.name==='knocked_down' : a.kdA;
        const carried=state?.name==='on_stretcher' ? Math.min(.68,state.t-state.start) :
          state?.until>state?.t ? (state.until-state.t)*state.rate : 0;
        state={name,start:time-(moving?0:1)};
        if (a.fell?.bed && moving) state.start-=carried;
        else if (carried && !moving && a.kdT>1) {
          const seconds=Math.min(carried,a.kdT-1);
          state.until=time+seconds;
          state.rate=carried/seconds;
        }
      }
      state.air=a.kdA;
      if (state.until>time+1e-6 && a.kdT>1) {
        name='on_stretcher';
        age=(state.until-time)*state.rate;
      } else age=name==='on_stretcher'?time-state.start:a.kdT<=1?1+clamp((1-a.kdT)/.9):clamp(time-state.start);
      w=name==='on_stretcher'?1:rise(age/.1);
    } else {
      if (a.sit || a.fell || a.shv || a.st || a.act || a.gaitMode || a.fadeWeight ||
          a.talkT>0 || a.grT>0 || a.gesture && a.gesture!=='none' || r?.out || r?.ph==='talk') return;
      // A loaded helper can lean and speak. A task, hand-hold or
      // canopy still takes precedence over the whole gesture.
      const hands=available(a,null);
      name=Object.hasOwn(poses,r?.pose)?poses[r.pose]:null;
      const reply=r?.ph==='up';
      if (!name && !reply && !state?.ease) return;
      if (name && hands===null) return;
      if (!hands && (name==='call' || name==='photo')) return;
      if (name==='by_fallen') {
        patient=r.e?.who;
        if (r.ph!=='help' || !(r.down>0) || !patient || patient===a || patient.ab ||
            !(patient.kdT>0) || patient.fell?.bed || patient.fell?.state==='treating' ||
            !(distance(a,patient)<9) || Math.abs(a.y-patient.y)>1.5) return;
        // The target slot may outlive the person. Keep the identity
        // with the source event, even across a gap in visibility.
        const id=patient.npc?.uuid,original=assisted?.get(r.e);
        if (!id || original && original!==id) return;
        if (!original) (assisted??=new WeakMap()).set(r.e,id);
      }
      if (name) {
        side=hands===-1?-1:1;
        if (state?.role!==r || state.name!==name || state.side!==side || state.released!=null || state.hands!==hands) {
          const elapsed=patient?r.down:name==='call' || name==='photo'?r.t-.5:0;
          state={role:r,name,side,hands,ease:patient ? .5 : .23,
            start:time-(elapsed>0?elapsed:0)};
        }
        age=time-state.start;
        w=rise(age/state.ease);
      } else if (!reply) {
        // Hands leave the phone or the ground smoothly. Other jobs and
        // occupied hands always win over the end of this gesture.
        if (r && state.role!==r || hands!==state.hands) return;
        state.released??=state.t;
        name=state.name;
        side=state.side;
        age=time-state.start;
        w=rise((state.released-state.start)/state.ease)*(1-rise((time-state.released)/state.ease));
        if (!w) return;
      } else {
        if (state?.role!==r || state.name) state={role:r};
        age=w=0;
      }
      // Only move the jaw while the actual question, answer or call
      // is current. A later announcement may have taken over the line.
      if (r?.told && a.gl && a.gm>time && (reply || patient || name==='call' && !state.released)) {
        const duration=reply?3:r.phone?4.5:3.2,said=duration-(a.gm-time);
        const since=reply?r.t-1.1:patient?r.down-.8:r.t-1.6;
        if (Math.abs(since-said)<.2 && (!r.phone || r.phone===a.gl)) {
          state.line??=a.gl;
          if (state.line===a.gl) {
            voice=jaw(said,Math.min(duration,1.9+seed*.5),seed);
            brow=.32*beat(said,.04,.94);
          }
        }
      }
      if (reply && !voice && !brow) return;
    }
    state.npc=a.npc;state.id=a.npc.uuid;state.t=time;
    (reactions??=new WeakMap()).set(a,state);
    const cue=name && cues[name];
    const action=[face[0],cue?cue[0]:0,side,Math.min(age,cue?cue[2]:0),w,brow,voice];
    if (state.ease && name!=='call' && state.hands!==2) action.push(Math.abs(state.hands));
    return {action,state,range,patient,face:down?face:null,down:down?a:null};
  }
  let loads;
  let past=new WeakMap(),requests=new WeakMap(),grips=new WeakMap(),carried=new WeakMap(),previous,previousFrame;
  globalThis.__koopConversations=(viewer,owner,frame,scenes,weather,simTime,canScreen=false)=>{
    if (!viewer || owner!==previous || frame<previousFrame) {
      voices=undefined;reactions=undefined;sips=undefined;devices=undefined;loads=undefined;steps=undefined;
      past=new WeakMap();requests=new WeakMap();grips=new WeakMap();carried=new WeakMap();
    }
    previous=owner;previousFrame=frame;
    if (!viewer) return;
    const cast=new Map(),sample=++sequence;
    let walkers,responding;
    const so=globalThis.__seoulsim?.so;
    let counters,diners;
    // The game owns the umbrella and its place on the walking pair.
    // Use the same grip as people/habits.js, including the instant the
    // shaft moves from one person to the other. Never infer one from rain.
    let covers;
    function cover(a,face) {
      const shared=a.passGrip || a.sharedCanopy, grip=shared || a.soloCanopy || a.liftGrip;
      const range=distance(a,viewer);
      if (!a.npc?.uuid || a.npc.uuid===owner || !(range<radius*radius) || !(Math.abs(a.y-viewer.y)<2) ||
          a.sit || a.ab || a.hH || a.hih || a.strl || a.kdT>0 || a.fell || a.shv || a.snack ||
          a.gaitMode<0 || a.fadeMode<0 && a.fadeWeight || a.st?.loud || a.re?.phone) return;
      const phase=shared?0:Math.max(0,a.coverPhase||0);
      // The closed cloth is invisible. The hands are already lifting
      // before it opens and ease back into the stride after closing.
      const closed=.15+1.1*.995;
      const u=clamp((1.46-phase)/(1.46-closed));
      const weight=grip===a.liftGrip ? grip.weight : grip.opening ? 1 : u*u*(3-2*u);
      if (!(weight>0 && weight<=1) || phase>=2.2) return;
      const c=Math.cos(a.yaw),s=Math.sin(a.yaw),dx=grip.x-a.x,dz=grip.z-a.z;
      const x=c*dx-s*dz,y=grip.y-a.y-.77,z=s*dx+c*dz;
      if (!(Math.abs(x)<=1.5 && y>.25 && y<2.4 && Math.abs(z)<=1.5)) return;
      const side=x>0?-1:1;
      const right=a.carry || a.bagHand,left=a._dog || a.smk || a.activity==='dog_walk';
      if (side>0 ? right : left) return;
      const lean=shared?.lean, lx=lean?.[0]??0,lz=lean?.[2]??0;
      const tilt=shared?clamp(c*lx-s*lz,-.4,.4):grip.tilt??0;
      const pitch=shared?clamp(s*lx+c*lz,-.4,.4):grip.pitch??0;
      // Go from one hand to two before letting go. An occupied
      // second hand never leaves its own grip.
      const mix=shared?clamp(shared.mix??shared.weight??0):-1;
      const help=shared ? mix>0 && mix<1 && grip.exchange : phase>0 ? 1 : 0;
      const assist=help && !right && !left && !a.sbg && !a.trl ? Math.sign(help) : 0;
      const colour=Number.isInteger(a._umb)?a._umb&0xffffff:0x2b3a55;
      const action=[face[0],cues.umbrella[0],side,phase,weight,0,0,x,y,z,tilt,pitch,mix,assist,colour];
      if (!action.every(Number.isFinite) || Math.abs(tilt)>.8 || Math.abs(pitch)>2.23) return;
      const last=carried.get(a),keep=last?.npc===a.npc && last.sent===sample-1;
      (covers??=[]).push({a,action,keep,range:keep?Math.max(0,Math.sqrt(range)-.2)**2:range});
    }
    // The left hand already belongs to this purchase. Keep it there
    // when the speaker gestures with the right. Code 4 alone can also
    // mean a bouquet, a book or a sealed parcel from a shop.
    let drinks;
    function coffee(a,face) {
      const item=a.buy;
      if (item && (item.code!==a.sbg || item.who && item.who!==a.npc ||
          item.id!==(a.sbg===4?'cup-iced':'cup'))) return;
      if (!a.npc?.uuid || a.npc.uuid===owner || a.ab || a.sit || a.shv || a.kdT>0 || a.st?.loud ||
          a.hH || a.hih || a.hihK || a.strl || a.trl || a.smk || a._dog || a.activity==='dog_walk' ||
          a.gaitMode<0 || a.gaitMode>1 || a.fadeMode<0 && a.fadeWeight || a.re?.hot || a.re?.phone ||
          a.act?.two || a.act?.side==='L' || a.task || a.fell || a.snack) return;
      const range=distance(a,viewer);
      if (!(range<radius*radius) || !(Math.abs(a.y-viewer.y)<2)) return;
      const last=sips?.get(a);
      const keep=last?.sample===sample-1 && last.npc===a.npc && last.item===item && last.code===a.sbg;
      (drinks??=[]).push({a,face,range:keep?Math.max(0,Math.sqrt(range)-.25)**2:range});
    }
    function sip(a,other) {
      const t=simTime,seed=a.hs0>>>0;
      if (!Number.isFinite(t)) return 0;
      let d=sips?.get(a);
      if (!d || d.npc!==a.npc || d.id!==a.npc.uuid || d.item!==a.buy ||
          d.code!==a.sbg || d.sample<sample-1 || d.t>t || t-d.t>.5) {
        d={npc:a.npc,id:a.npc.uuid,item:a.buy,code:a.sbg,t,wait:9+seed%17,level:0};
        (sips??=new WeakMap()).set(a,d);
      }
      const dt=t-d.t;
      d.t=t;d.sample=sample;d.wait-=dt;
      // Same break as people/habits.js. The speaker gets the floor
      // first. A shorter pause cannot fit the 4.2 second movement.
      const quiet=!a.w && !a.hl && !a.wsPh && !a.ph && !a.chatGaze && !a.gaitMode && !a.fadeWeight && !a.st && !a.act && !a.re &&
        !a.xg && !a._crossWalk && !a.chat && !(a.talkT>0 || a.grT>0 || a.wv>0) &&
        (!a.gesture || a.gesture==='none') && (!a.buy || a.buy.sip) &&
        !(other?.[1] || other?.[6]) && !(a.circle?.speaking || a.circle?.peer);
      if (!quiet) d.start=undefined;
      else if (!d.level && d.start==null && d.wait<=0 &&
            (a.circle?.pause==null || a.circle.pause>4.4 && a.restIn>4.4)) {
        d.start=t;
        d.wait=16+(seed>>>3)%21;
      }
      if (d.start!=null) {
        const age=t-d.start;
        d.level=clamp(Math.min((age-.5)/.75,(3.85-age)/.75));
        if (age>=4.2) d.start=undefined;
      } else d.level=Math.max(0,d.level-dt/.55);
      return rise(d.level);
    }
    // The gait already chose a call or a glance at the display.
    // Follow that choice and the 0.4 s release in npc.js. Never add
    // another phone to a shop scene or the response to an incident.
    let phones;
    const style=k=>k===styles.call?cues.call[0]:k===styles.screen?cues.phone[0]:0;
    function handset(a,face,last) {
      // A planned pause (ph) is not a phone. Wait for the source
      // to play standScreen. Exclude unrelated gestures on the next step.
      const still=a.gaitMode===-1,leaving=a.fadeMode===-1 && a.fadeWeight>0;
      if (still && (a.gesture!=='phone' || !(a.wt>0)) || a.gaitMode< -1 ||
          a.fadeWeight && a.fadeMode< -1) return;
      const current=still?cues.phone[0]:a.wsPh?style(a.ws):0;
      const previous=leaving?cues.phone[0]:a.wsB>0?style(a.wsP):0;
      const keep=last?.sample===sample-1 && last.npc===a.npc && last.id===a.npc?.uuid;
      const tail=keep && last.pause;
      if (!canScreen && (still || leaving || tail)) return;
      if (!current && !previous && !tail || !a.npc?.uuid || a.npc.uuid===owner || a.ab || a.sit || a.fell ||
          a.shv || a.kdT>0 || a.hihK || a.trl || a.act || a.st?.scene ||
          a.stall && !a.w && !a.stallDone || a.re || a.snack || a.talkT>0 || a.grT>0 ||
          a.gaitMode>1 || a.fadeWeight && a.fadeMode>1 ||
          !still && a.gesture && a.gesture!=='none') return;
      const range=distance(a,viewer);
      if (!(range<radius*radius && Math.abs(a.y-viewer.y)<2)) return;
      const free=available(a,0,false,still || leaving);
      if (!free) return;
      if (!current && !tail && (!keep || last.code!==previous)) return;
      const side=free===2?(keep?last.side:still?-1:1):free;
      const clock=Number.isFinite(simTime)?simTime:face[4];
      const same=keep && side===last.side;
      const mix=previous===current?0:rise(a.wsB||0);
      let code=current || previous,weight=current?1-mix:mix;
      let from=same && current && previous && current!==previous &&
        (last.code===previous || last.from===previous)?previous:0;
      let reading=current===cues.phone[0]?weight:previous===cues.phone[0] && keep?mix:0;
      // Measure the route along one wrist in seconds. A short stop can
      // reverse before the phone reaches the display, even from a call.
      // The 160 ms gait fade then ends well before the hand is down.
      const display=.56,ear=display+.42;
      const at=id=>id===cues.call[0]?ear:id===cues.phone[0]?display:0;
      let travel=at(code)*weight+at(from)*(1-weight),pause=false;
      if (still || leaving || tail) {
        const start=same?last.travel:0;
        const dt=same?clamp(clock-last.clock,0,.125):.025;
        let goal=at(current);
        // idleCue gives advance notice of the normal end of a glance.
        const left=a.restIn-a.cueEnd;
        if (still && left>0 && left<=cues.phone[1]+1e-6) goal=Math.min(goal,left+.1);
        travel=start+clamp(goal-start,-dt,dt);
        if (travel<1e-6) return;
        pause=still || leaving || travel!==goal || a.wsB>0;
        code=travel>=ear?cues.call[0]:cues.phone[0];
        from=travel>display && travel<ear?cues.call[0]:0;
        weight=from?rise((ear-travel)/(ear-display)):rise(travel/display);
        reading=code===cues.phone[0]?weight:0;
      }
      if (!from && !weight) return;
      const action=[face[0],code,side,Math.max(0,clock%4.8),weight,0,0];
      if (from) action.push(-1,action[3],1);
      (phones??=[]).push({a,face,action,from,reading,clock,travel,pause,
        range:keep?Math.max(0,Math.sqrt(range)-.25)**2:range});
    }
    // The right hand and the type of bag belong to the source walker.
    // Only use the pedestrian already being visited by worldFrame.
    let luggage,packed;
    function carryBag(a,face) {
      const b=a.carry;
      const directions=a.st?.scene==='ask' || a.st?.scene==='way';
      if (!a.npc?.uuid || a.npc.uuid===owner || !b.w || a.ab || a.sit || a.snack ||
          (a.st || a.act) && !directions ||
          a.gaitMode!==0 && a.gaitMode!==1 && a.gaitMode!==-1 ||
          a.fadeWeight && a.fadeMode!==1 && a.fadeMode!==0 && a.fadeMode!==-1 ||
          a.trl || a.strl || a.hH || a.hih || a.hihK || a.task || a.re || a.fell || a.kdT>0 || a.shv ||
          a.smk || a._dog || a.activity==='dog_walk' || a.sbg && a.sbg!==4 && a.sbg!==5) return;
      const kind=b.rigid?1:b.w===.088?3:b.body===0x8d6080?4:2;
      const range=distance(a,viewer);
      if (!(range<(budget.level===3?196:64)) || !(Math.abs(a.y-viewer.y)<2)) return;
      const last=loads?.get(a),same=last?.sent===sample-1 && last.npc===a.npc && last.kind===kind;
      (luggage??=[]).push({a,i:face[0],kind,range:same?Math.max(0,Math.sqrt(range)-.35)**2:range});
    }
    function packBags(active,fitGrip) {
      let room=Math.min(limit-active.length,limit/3);
      for (const {a,i,kind} of luggage.sort((x,y)=>x.range-y.range)) {
        const action=active.find(g=>g[0]===i);
        if (readingRow(a) && action?.[1]!==cues.phone[0] && action?.[1]!==cues.call[0]) continue;
        if (action) {
          if (!action[1]) {
            if (action.length!==7) continue;
          } else if (action[2]!==-1 || !(action[1]===cues.cup[0] && !action[8] ||
              action[1]===cues.umbrella[0] && !action[13] ||
              action[1]===cues.call[0] || action[1]===cues.phone[0] ||
              action.length===7 && freeHand.has(action[1]))) continue;
        } else {
          if (!room || hasCanopy(a) || a.sbg || a.wsPh || a.hl) continue;
          active.push([i,0,1,0,0,0,0]);
          room--;
        }
        (packed??=[]).push([i,kind]);
        fitGrip?.(a,i);
        (loads??=new WeakMap()).set(a,{sent:sample,npc:a.npc,kind});
      }
      packed?.sort((x,y)=>x[0]-y[0]);
    }
    function observe(a,face) {
      if (a.kdT>0 || a.shv || a.re?.pose || a.re?.ph==='up' || reactions?.has(a)) {
        const entry=reaction(a,face,simTime,viewer,owner);
        if (entry) {
          past.delete(a);
          (responding??=[]).push(entry);
          return;
        }
        reactions?.delete(a);
      }
      if (a.carry?.w) carryBag(a,face);
      if (hasCanopy(a)) cover(a,face);
      else if (a.sbg===4 || a.sbg===5) coffee(a,face);
      const device=devices?.get(a);
      if (styles && (a.wsPh || a.wsB>0 || readingRow(a) || device?.pause && device.sample===sample-1))
        handset(a,face,device);
      // The shared meal starts after the conversation, without a shop
      // or a speaking role. The original place and both owners matter
      // even when the link reuses the same crowd slot.
      const diner=a.st?.sharedMeal;
      if (diner) {
        past.delete(a);
        const range=distance(a,viewer);
        if (diner.actor===a && diner.place===a.st && diner.person===a.npc && diner.id===a.npc?.uuid &&
            diner.activity===a.activity && diner.snack===a.snack && a.snack>0 && a.snack<14 &&
            a.npc.uuid!==owner && !a.act && !a.gaitMode && !blocked(a) && available(a,0,true) &&
            range<radius*radius && Math.abs(a.y-viewer.y)<2)
          (diners??=[]).push({a,face,diner,range});
        return;
      }
      // The source assigns one seller and at most one guest to each
      // counter. Keep those exact identities, even on a crowded street.
      if (a.stall && !a.st && !a.act && !a.hH && !a._cp && !(a.talkT>0 || a.grT>0)) {
        const t=simTime,vendor=a.stall===a._cid;
        if (!Number.isFinite(t) || a.stallDone || !(a.wt>99) || !a.npc?.uuid || a.npc.uuid===owner || blocked(a) ||
            a.gaitMode || a.fadeWeight || a.ph || a.chatGaze || a.nodWeight || a.gm>t ||
            a.ntT>t || a.snT>t || a.ang>t || a.nodAt>t-.82 || a.wv>0 || a.task ||
            a.carry && typeof a.carry!=='object' || a.strl || a.trl || a.smk || a.sbg || a._dog ||
            hasCanopy(a) || weather==='rain' || weather==='snow' ||
            !vendor && a._cid!=='guest:'+a.stall ||
            !(distance(a,viewer)<radius*radius && Math.abs(a.y-viewer.y)<2)) {
          past.delete(a);
          return;
        }
        // Retain the speaker's cadence and the previous selection just
        // like any other gesture. A recycled slot has a different owner.
        let last=past.get(a);
        if (last?.npc!==a.npc || last.counter!==a._cid || last.t>t || t-last.t>.6) {
          last={npc:a.npc,counter:a._cid,seed:variation(a)};
          past.set(a,last);
        }
        last.t=t;
        let pair=counters?.get(a.stall);
        if (!pair) (counters??=new Map()).set(a.stall,pair={});
        if (vendor) pair.vendor=a;
        else pair.guest=a;
        cast.set(a,{face,t,pair,seed:last.seed});
        return;
      }
      const joining=a.hH && (a.hih || a.hihK?.hih) && !a.st;
      const replying=!a.st && a.act && !a.act.need && replies.has(a.act.name);
      const witness=a.re?.ph==='talk' && a.re.mate && !a.re.pose && !a.re.out && !a.re.phone &&
        !a.st && !a.act && !a.hH && !a._cp;
      if (!(witness || joining || a.st?.peer || a.circle?.peer || a._cp || a.drunk || a.grT>0 || a.talkT>0 || replying || past.has(a)) ||
          !a.npc?.uuid || a.npc.uuid===owner || !(distance(a,viewer)<radius*radius) ||
          !(Math.abs(a.y-viewer.y)<2) || blocked(a,joining,witness)) {
        past.delete(a);
        return;
      }
      const t=Number.isFinite(so?.t)?so.t:face[4];
      if (joining) {
        if (a.strl || a.trl || hasCanopy(a) ||
            a.task || a.gaitMode<0 || a.fadeMode<0 || a.fadeWeight && a.fadeMode===2 ||
            a.wv>0 || (a.hih ? a.carry || a.snack : a.smk || a._dog || a.activity==='dog_walk')) {
          past.delete(a);
          return;
        }
        const row={face,t};
        (walkers??=new Map()).set(a,row);
        // Preserve an ongoing conversation, except when looking for traffic.
        if ((a._cp || a.talkT>0 || past.has(a)) && !blocked(a)) cast.set(a,row);
        else past.delete(a);
        return;
      }
      const job=(a.st?.scene || replying) && a.act;
      if (job && typeof job==='object' && !requests.has(job)) requests.set(job,t);
      cast.set(a,{face,t});
    }
    // npc.js chooses the two walkers and computes the same grip once
    // per actor. They may have stepped at slightly different times.
    function holdHands(out,point) {
      for (const [a,row] of walkers) {
        const {face,t}=row;
        const b=a.hihK,peer=walkers.get(b);
        if (a.hih || !peer || !b.hih || (b.cmp || b.npc.guardianUuid)!==a.npc.uuid ||
            a.npc.uuid===b.npc.uuid || !(Math.abs(a.y-b.y)<.24)) continue;
        const p=a.hH,q=b.hH;
        if (!(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<.22)) continue;
        const dx=b.x-a.x,dz=b.z-a.z,c=Math.cos(a.yaw),s=Math.sin(a.yaw);
        // Use the shoulder gap used by writeHands, including when a
        // child follows half a stride behind. Ease off at its .7 m limit.
        const across=dx*c-dz*s;
        const gap=Math.hypot(dx-.2*c-.16*Math.cos(b.yaw),dz+.2*s+.16*Math.sin(b.yaw));
        const close=rise((across-.14)/.15)*rise((.7-gap)/.09)*rise((Math.cos(b.yaw-a.yaw)-.35)/.44);
        if (!(close>0)) continue;
        let grip=grips.get(a);
        if (!grip || grip.leader!==a.npc || grip.follower!==b.npc || t<grip.t || t-grip.t>.3) {
          grip={leader:a.npc,follower:b.npc,start:t};
          grips.set(a,grip);
        }
        grip.t=t;
        const w=close*rise((t-grip.start)/.32);
        if (!(w>.01)) continue;
        const [x,y,z]=point((p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2);
        const i=face[0],j=peer.face[0],range=Math.max(distance(a,viewer),distance(b,viewer));
        row.grip=[i,cues.reach[0],-1,0,w,0,0,j,x,y,z];
        peer.grip=[j,cues.reach[0],1,0,w,0,0,i,x,y,z];
        out.push({range,action:row.grip,state:grip,linked:true,guardian:b.cmp?undefined:a},
          {range,action:peer.grip,state:grip,linked:true});
      }
    }
    function bendToFood(face,tilt,close=0) {
      if (tilt || close) {
        const bend=face[2]<.5?-face[2]*.14:(face[2]-.5)*.44;
        const down=(bend+tilt)*(1-close);
        face[2]=down<=0?clamp(-down/.14,0,.49):clamp(.5+down/.44);
      }
    }
    function snackPose(a,face,time,brow) {
      // habits.js gives the right hand to the cane or bag first.
      // A masked guest keeps the skewer low.
      const side=a.carry?-1:1;
      const phase=face[10]&1?0:time%cues.snack[1];
      const w=envelope(a.snack,14,.34);
      const voice=.5*envelope(phase-1.4,.55,.2);
      // Ease out a glance as the hand rises, then let it return
      // when the food is clear.
      const close=envelope(phase-.8,1.8,.64);
      face[1]*=1-close;
      bendToFood(face,.044*beat(phase,.45,1.62),close);
      if (w>.001 || voice || brow) return [face[0],cues.snack[0],side,phase,w,brow,voice];
    }
    function atCounter(a,{face,t,pair,seed}) {
      const {vendor,guest}=pair;
      if (!guest || a!==vendor && a!==guest) return;
      const ordering=a===guest,other=ordering?vendor:guest;
      // snackAt is the original serving time. Once served, only the
      // game's active snack clock can show a skewer or start a bite.
      const eating=guest.snack>0 && guest.snack<14;
      const age=eating?guest.snack:t-guest.snackAt;
      if (!Number.isFinite(age) || !eating && (guest.snackAt==null || age>=0) ||
          age < -2 || !ordering && age>.75) return;
      const id=face[0];
      let voice=0,brow=0,tilt=0,code=0,side=1,phase=0,w=0;
      if (other && paired(a,other,3.1) && Math.abs(a.y-other.y)<.48) {
        const dx=other.x-a.x,dz=other.z-a.z,d=Math.hypot(dx,dz);
        // They stand either side of a counter. Neither reaches across the
        // gap to touch the other hand. The seller indicates the food.
        if (d>1.6 && dx*Math.sin(a.yaw)+dz*Math.cos(a.yaw)>.6*d &&
            dx*Math.sin(other.yaw)+dz*Math.cos(other.yaw)<-.6*d) {
          const angle=Math.atan2(dx,dz)-a.yaw;
          const turn=Math.atan2(Math.sin(angle),Math.cos(angle));
          const focus=envelope(age+2,2.75,.36);
          face[1]+=focus*(clamp(turn,-.65,.65)-face[1])*.84;
          // Use the same break for both speakers, with a slightly
          // different cadence at each counter.
          const ask=-1.96+.09*cast.get(guest).seed,reply=-.98+.19*cast.get(vendor).seed;
          const s=age-(ordering?ask:reply),len=ordering?reply-.16-ask:.16-reply;
          voice=jaw(s,len,seed);
          brow=.28*beat(s,.08,.62);
          tilt=(.067+.043*seed)*beat(age,(ordering?reply:ask)+.22,.54);
          const free=available(a);
          if (free && (!eating || !ordering)) {
            side=free===2?(turn<0?-1:1):free;
            code=(!ordering && free===2 && seed<.56?cues.give:cues.talk_hand)[0];
            phase=clamp(s,0,len);
            w=(ordering?.44+seed*.18:.68+seed*.17)*envelope(s,len,.32);
          }
        }
      }
      if (ordering && eating) return snackPose(a,face,age,brow);
      bendToFood(face,tilt);
      if (w>.001 || voice || brow) return [id,w?code:0,side,phase,w,brow,voice];
    }
    function paired(a,b,range) {
      if (!cast.has(a) || !cast.has(b) || a===b || a.npc.uuid===b.npc.uuid ||
          !(Math.abs(a.y-b.y)<1.05)) return false;
      const d=distance(a,b);
      return d>.04 && d<range*range;
    }
    // The person who was a step behind glances over once they have
    // caught up. Let the leader answer a little later. Only a pair from
    // the same simulated walk can do this, never two nearby strangers.
    function alongside(a,w) {
      const b=w.b,first=cast.get(a),second=cast.get(b);
      const t=Number.isFinite(simTime)?simTime:first.t;
      if (!second || a._cp!==b || b._cp!==a || b._wt!==w ||
          a.npc!==w.na || b.npc!==w.nb || a.npc.uuid!==w.ua || b.npc.uuid!==w.ub ||
          first.turn || second.turn || first.speaker || second.speaker ||
          !paired(a,b,3) || Math.abs(a.y-b.y)>.42) return;
      for (const p of [a,b]) if (p.gaitMode!==1 || p.wt>0 || p.st || p.act || p.snack || p.sbg ||
          p._np || p._rd || p.hH || p._dog || p.hih || p.hihK || p.re || p.task || p.circle ||
          p.wv>0 || p.lauW>.05 || p.chat || p.chatGaze ||
          p.wsB>0 || hasCanopy(p) || distracted(p,t,true)) return;
      const x=b.x-a.x,z=b.z-a.z;
      const s=(Math.sin(a.yaw)+Math.sin(b.yaw))*.5,c=(Math.cos(a.yaw)+Math.cos(b.yaw))*.5;
      const gap=x*s+z*c,side=x*c-z*s;
      if (!(c*c+s*s>.86 && Math.abs(side)<1.6)) return;
      let m=steps?.get(w);
      if (!m) {
        if (Math.abs(gap)<.82) return;
        (steps??=new WeakMap()).set(w,m={});
      }
      if (m.sample!==sample-1 || t<m.t || t-m.t>.3) {
        m.behind=null;
        m.met=null;
        if (t<m.t) m.next=0;
      }
      m.t=t;m.sample=sample;
      if (m.met==null) {
        if (t<m.next) return;
        if (Math.abs(gap)>.82) {
          const behind=gap>0?a:b;
          if (m.behind!==behind) { m.behind=behind;m.since=t; }
          m.ready=t-m.since>=.24;
          m.last=t;
          return;
        }
        if (!m.behind || !m.ready || t-m.last>3 || Math.abs(gap)>.32 || Math.abs(side)<.48) return;
        m.met=t;
        m.side=Math.sign(side);
        m.next=t+8;
      }
      const age=t-m.met;
      if (age>=1.82 || Math.abs(gap)>.65 || side*m.side<.38) {
        m.met=m.behind=null;
        return;
      }
      first.turn={kind:'alongside',age,peer:b,reply:m.behind===b};
      second.turn={kind:'alongside',age,peer:a,reply:m.behind===a};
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
          if (m.c && (!m.guest || m.guest.joined) && m.c.st===m.sc &&
              m.sc?.peer===(m.guest?.friend||m.a) && distance(m.c,m.sc)<.25 &&
              paired(m.c,m.a,2.2) && paired(m.c,m.b,2.2)) group.push(m.c);
          if (!group.includes(q.a) || q.to && !group.includes(q.to)) continue;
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
          // A newcomer can know the second person. Their welcome has an
          // addressee, even when the other listener is closer.
          let peer=speaking ? q.to || (a===group[0]?group[1]:group[0]) : q.a;
          if (speaking && !q.to && group.length===3 && age>length*.55)
            peer=group.find(b=>b!==a && b!==peer);
          const kind=q.to ? m.guest.kind : m?.k||'walk';
          row.turn={peer,speaking,age,length,kind,third:a===m?.c,welcome:!!q.to};
        }
      }
    }
    // Bubbles can overlap. The latest authored line in each live scene
    // takes the floor, even during a bow or a handoff. Do not restart it
    // when the mark, the pose or the list of nearby actors changes.
    function streetLines() {
      if (!scenes?.speechAge) return;
      for (const s of scenes.live) {
        if (s.loud && (s.kind!=='child' && s.kind!=='elder' && s.kind!=='faint' || !s.held)) continue;
        // While pointing, the guide's mark faces a spot down the
        // street. Only the actual person who asked can get a look back.
        if (s.kind==='ask' && s.held) {
          const [asker,guide]=s.cast;
          if (asker?.st?.scene==='ask' && guide?.st?.scene==='ask' &&
              s.held.get(asker)===asker.st && s.held.get(guide)===guide.st && paired(asker,guide,1.65))
            cast.get(guide).asker=asker;
        }
        // A direction mark can be a point in space. Only the two people
        // comparing the map can respond to each other's hands.
        if (s.kind==='way' && s.held) {
          const [a,b]=s.cast;
          if (a?.act?.name==='map_point' && available(a)===2 && paired(a,b,1.4) &&
              a.st?.scene==='way' && b.st?.scene==='way' && s.held.get(a)===a.st && s.held.get(b)===b.st) {
            cast.get(a).mapFriend=b;
            cast.get(b).mapOwner=a;
          }
        }
        // Face the phone being held up in this scene, even when a
        // selfie mark is just a point in space. A bystander cannot
        // become the photographer when either actor leaves view.
        if ((s.kind==='photo' || s.kind==='selfie') && s.held) {
          const [owner,friend,camera]=s.cast,self=s.kind==='selfie',lens=self?owner:camera;
          if (lens?.act?.name===s.kind && available(lens)===2 && paired(owner,friend,1) &&
              s.cast.every(a=>a.st?.scene===s.kind && s.held.get(a)===a.st) &&
              (self || (owner.st.peer===camera && friend.st.peer===camera &&
                paired(owner,camera,4.5) && paired(friend,camera,4.5)))) {
            const a=cast.get(owner),b=cast.get(friend);
            a.lens=b.lens=lens;a.partner=friend;b.partner=owner;
          }
        }
        let speaker,age=Infinity;
        for (const a of s.cast) {
          if (s.loud && (!a.st || s.held.get(a)!==a.st)) continue;
          if (s.kind==='faint' && cast.has(a)) cast.get(a).beforeFall=s.w;
          const elapsed=scenes.speechAge(a);
          if (elapsed<age) { age=elapsed;speaker=a; }
        }
        if (!speaker) continue;
        for (const a of s.cast) {
          const row=cast.get(a);
          if (!row || a.st?.scene!==s.kind || a.talkT>0 || a.grT>0 || a.re) continue;
          if (s.loud && s.held.get(a)!==a.st) continue;
          row.speaker=speaker;row.since=age;
        }
      }
    }
    // Use the standing group chosen by npc-places. Both the speaker and the
    // person being addressed must be visible on this client. A third listener
    // cannot keep gesturing to a speaker who has just been interrupted.
    function placeTurn(a) {
      const c=a.circle,b=c.peer;
      if (!c.key || b.circle?.key!==c.key || !(c.age>=0 && c.age<c.length) || !paired(a,b,2.3)) return;
      const speaker=c.speaking?a:b,target=speaker.circle?.peer;
      if (speaker.circle?.speaking && target?.circle?.peer===speaker && target.circle.key===c.key &&
          (speaker===a || target===a || paired(speaker,target,2.3))) return c;
    }
    function project(a,row,seen) {
      const {face,t}=row,id=a.npc.uuid,st=a.st;
      const incident=a.re;
      if (incident && (!incident.e || !paired(a,incident.mate,4.2) ||
          incident.mate.re?.mate!==a || incident.mate.re.e!==incident.e)) {
        past.delete(a);
        return;
      }
      const direct=a.talkT>0 && a.w?.w===a && a.w.talkT>0 && paired(a,a.w,5);
      const greeting=a.grT>0 && a.grW?.grW===a && a.grW.grT>0 && paired(a,a.grW,3);
      // The photographer has left. Keep looking at the phone on the
      // owner's own mark until the other friend walks back into view.
      const reviewing=st?.scene==='photo' && a.act?.name==='text';
      const paper=st?.scene==='flyer' && a.act?.need==='flyer';
      const scene=row.reader || row.offer || (paper || reviewing ? st : st?.scene && st.peer);
      // The departing person has already given up their street marker.
      const goodbye=(st?.scene==='friend' || st?.scene==='seeoff') && a.act?.name==='wave' ||
        st?.scene==='bye' && (a.act?.name==='bow' || a.act?.name==='nod') && !scene?.st;
      const farewell=goodbye && scene?.npc && seen.has(scene) && !blocked(scene) &&
        Math.abs(a.y-scene.y)<1.05 && distance(a,scene)<=400;
      const steady=st?.scene==='tipsy' && a.act?.name==='restrain' && a.act.hold &&
        (scene?.drunk || scene?.st?.scene==='tipsy') && paired(a,scene,1.05);
      let last=past.get(a);
      if (last && (last.id!==id || last.npc!==a.npc || last.incident!==incident || last.t>t || t-last.t>.6 ||
          last.frame>frame || last.peer?.npc!==last.person || last.person?.uuid!==last.peerId)) {
        past.delete(a);last=null;
      }
      // The owner can turn to wait for the finder. Pick up the actual
      // grip even if this client first sees them during the approach.
      const picking=st?.scene==='dropped' && a.act?.name==='pick_up' && a.act.hold && typeof a.act.at==='function';
      const found=st?.scene==='dropped' && scene?.npc && (picking || st.returnTo===scene.npc);
      const staged=scene && (scene.npc ? paper || found || farewell || steady || paired(a,scene,6) && scene.st?.scene===st.scene :
        Number.isFinite(scene.x+scene.z) && distance(a,scene)<36);
      if (!row.turn && !row.speaker && a.circle?.peer) row.turn=placeTurn(a);
      const turn=row.turn;
      const peer=incident?incident.mate:direct?a.w:greeting?a.grW:staged?scene:row.reply||turn?.peer;
      // At the end of a group conversation each head returns at its own
      // speed. One partner may already be at rest on a second read of the
      // same frame. Their presence in the crowd still permits the fade.
      const leaving=!peer && !st && last?.st?.peer && !last.st.scene && seen.has(last.peer) &&
        !last.peer.st && !blocked(last.peer) && distance(a,last.peer)<9 && Math.abs(a.y-last.peer.y)<1.05;
      if (!peer && (!last || !cast.has(last.peer) && !leaving || st && last.st!==st || a.talkT>0 || a.grT>0)) {
        past.delete(a);
        return;
      }
      if (!last) {
        last={id,npc:a.npc,incident,t,frame,yaw:0,bend:0,joy:0,weight:0,brow:0};
        past.set(a,last);
      }
      // Manual simulation steps need not render another browser frame.
      const dt=t-last.t;
      last.t=t;last.frame=frame;
      const free=available(a,row.beforeFall!=null?null:0);
      const shoot=staged && !direct && !greeting && (free===2 || free && st.scene==='dropped') &&
        (st.scene==='photo' || st.scene==='selfie' || st.scene==='dropped');
      if (!shoot || last.st!==st && !found) last.holding=0;
      const seed=variation(a);
      let yaw=0,bend=0,joy=0,brow=0,voice=0,hand,side=seed<.23?-1:1,elapsed=0,strength=0,exchange,support,leaflet;
      if (peer) {
        const mode=incident?'incident':direct?'direct':greeting?'greet':staged?'scene':'turn';
        if (last.mode!==mode || last.peer!==peer || direct && last.speaker!==!!a.say) {
          last.start=t;last.speaker=direct && !!a.say;
        }
        last.mode=mode;last.peer=peer;last.person=peer.npc;last.peerId=peer.npc?.uuid;last.st=st;
        const angle=Math.atan2(peer.x-a.x,peer.z-a.z)-a.yaw;
        const turnTo=Math.atan2(Math.sin(angle),Math.cos(angle));
        const target=clamp(turnTo,-.85,.85),age=t-last.start;
        const friendly=face[3]>=0 && !(peer.mo<0) && st?.scene!=='quarrel' && !st?.loud;
        const speak=(s,len)=>{
          if (row.speaker) return;
          voice=jaw(s,len,seed);
          brow=.31*beat(s,.08,.75);
        };
        const move=(name,s,scale=1,len=cues[name]?.[1])=>{
          if (!Object.hasOwn(cues,name) || !(s>=0 && s<len)) return;
          hand=cues[name][0];elapsed=s;strength=scale*envelope(s,len,Math.min(.34,len*.32));
        };
        if (incident) {
          // street-reacts starts the second bubble just before the first
          // one expires. Move only the current speaker's jaw. The listener
          // acknowledges them, checks the scene, then looks back to reply.
          const mine=lineAge(a),theirs=lineAge(peer),s=Math.min(mine,theirs);
          yaw=(target-face[1])*.64;joy=-.17;
          if (s<2.4) {
            if (mine<theirs) {
              speak(s,2.4);
              bend=.034*beat(s,.1,.84);
              if (distance(a,peer)>.8*.8) move('talk_hand',s-.12,.54,2.05);
            } else {
              const nod=beat(s,.3+seed*.22,.84);
              bend=.066*nod;brow=.32*nod;
              const e=incident.e;
              if (Number.isFinite(e.x) && Number.isFinite(e.z) && distance(a,e)>.25) {
                const d=Math.atan2(e.x-a.x,e.z-a.z)-a.yaw;
                const angle=Math.atan2(Math.sin(d),Math.cos(d));
                if (Math.abs(angle)<1.65)
                  yaw+=(clamp(angle,-.84,.84)-face[1]-yaw)*.8*envelope(s-.86,1.27,.47);
              }
            }
          }
        } else if (direct) {
          // The existing detail layer already handles their gaze and reply.
          if (last.speaker) {
            speak(age,Math.min(age+a.talkT,5.4));
            move(seed<.22?'talk_both':'talk_hand',age-.12,.8);
          } else brow=.24*beat(age,.35+seed*.2,.8);
        } else if (greeting) {
          // The source chooses who speaks, including for regional lines.
          // Follow its clock even when the pair just came into view.
          const g=a._gr, lead=g ? g.first===a : a.hs0===peer.hs0 ? id<peer.npc.uuid : a.hs0<peer.hs0;
          const s=g?.line ? g.duration-a.grT : age;
          const k=beat(s,lead?0:.16,.95);
          if (lead && g?.line && a.gl===g.line && a.gm===g.until) speak(s,Math.min(1.25,g.duration));
          yaw=(target-face[1])*.48*k;
          brow=Math.max(brow,.32*k);
          if (friendly) joy=.13*k;
        } else if (row.reply) {
          // Keep walking. A passer who is already beyond the offer
          // neither reaches backwards nor swivels to face the seller.
          const s=t-requests.get(a.act),name=a.act.name,k=envelope(s,1.27,.34);
          yaw=(target-face[1])*.56*k;
          if (name==='shake_head') yaw+=.31*k*Math.sin(9*s);
          else if (name==='wave_small') move(name,s,.71,1.2);
          else {
            const d=Math.sqrt(distance(a,peer));
            bend=.083*beat(s,.12,.73);
            // street-scenes uses 'give' for a one-handed 'take' with
            // luggage. Both can reach on the promoter's side of the path.
            side=turnTo>0?-1:1;
            leaflet=peer;
            // The paper is already held out to the side of the path.
            // Ease down as it passes the shoulder or across a step.
            const reach=rise((d-.43)/.44)*rise((1.65-d)/.42)*
              rise((Math.cos(turnTo)-.065)/.42)*rise((.24-Math.abs(a.y-peer.y))/.12);
            move('take',s,.8*reach,1.15);
          }
        } else if (staged) {
          const act=a.act,name=act?.name,s=t-requests.get(act);
          const other=peer.act,heard=t-requests.get(other);
          yaw=(target-face[1])*(scene.npc ? .55 : .7);
          if (act?.side) side=act.side==='L'?-1:1;
          const talking=name==='talk_hand' || name==='talk_both';
          const replying=other?.name==='talk_hand' || other?.name==='talk_both';
          // A new line may start before the previous hand clip finishes.
          const interrupted=talking && replying && heard<s;
          if (shoot) {
            // Between taking the shot and giving the phone back, keep
            // holding it and signal with the other hand.
            if (name==='photo' || name==='selfie' || name==='text')
              last.holding=st.scene==='selfie'?(act.side?side:last.holding || -1):1;
            if (last.holding && name==='thumb_up') side=-1;
          }
          // The photographer borrows the phone, then gives it back. Both
          // reaches start on the later request. Neither changes ownership
          // in the simulation, and the third person keeps posing for them.
          if (paper) {
            hand=cues.flyer[0];side=1;strength=1;
            // Only extend towards the person picked by street-scenes.
            // Relax between offers, without dropping or re-gripping.
            const reach=row.offer ? envelope(s,1.72,.48)*rise((Math.sqrt(distance(a,peer))-.43)/.48)*
              rise((Math.cos(turnTo)-.1)/.65) : 0;
            const before=last.hand===hand ? last.elapsed:0;
            elapsed=before+clamp(reach-before,-3*dt,3*dt);
            if (!row.offer) yaw=0;
            else if (a.gm>t) speak(s,1.7);
          } else if (st.scene==='late' && name==='watch') {
            side=free===2?-1:side;
            move(name,s,1,1.46);
            yaw=(.1*side-face[1])*strength;
            bend=.186*strength;
          } else if (st.scene==='late' && name==='surprise') {
            move(name,s,.56,.6);
          } else if (found && shoot) {
            side=last.holding=free<0?-1:1;
            if (picking) {
              const p=act.at(),dx=p.x-a.x,dz=p.z-a.z,c=Math.cos(a.yaw),sn=Math.sin(a.yaw);
              const x=dx*c-dz*sn,y=p.y-a.y-.024,z=dx*sn+dz*c;
              const k=act.arg?.k;
              if (!(Math.abs(x)<=.6 && Math.abs(y)<=.15 && z>=.1 && z<=.8 && k>=0 && k<=1)) {
                past.delete(a);return;
              }
              // Keep the prop on the original mark, including when a
              // frame is sampled twice or the actor enters view late.
              if (last.pick!==act) { last.pick=act;last.k=0;last.lift=false; }
              if (k<last.k) last.lift=true;
              last.k=k;last.ground=[x,y,z,+(free===2)];
              hand=cues.pick_up[0];elapsed=last.lift?2.1-.6*k:.7*k;
              strength=rise(k);yaw=-face[1]*strength;
            } else {
              brow=.53*beat(s,0,.88);
              if (s>.7) speak(s-.7,1.65);
              if (a.gaitMode===2) yaw*=.25;
            }
          } else if ((st.scene==='photo' || st.scene==='dropped') && (name==='give' || name==='take')) {
            // When a hand is occupied the street director uses a
            // one-handed 'give' in place of the two-handed 'take'.
            // Only the original donor has the phone requirement.
            const give=name==='give' && act.need==='phone',donor=give?act:other,receiver=give?other:act;
            const returning=st.scene==='dropped';
            const receives=receiver?.name==='take' || returning && receiver?.name==='give' && !receiver.need;
            const partner=available(peer);
            const when=give?heard:s;
            if (give && shoot && last.offer!==act) {
              last.offer=act;
              last.holding=partner && paired(a,peer,1.24) && peer.st?.peer===a && !receives?(free<0?-1:1):0;
            }
            if (donor?.name==='give' && donor.need==='phone' && receives && shoot &&
                peer.st?.peer===a && paired(a,peer,1.24) && (returning?partner:partner===2) &&
                when>=0 && when<1.36) {
              side=free<0?-1:1;exchange=peer;
              last.holding=give===(when<.67)?side:0;
              move(give?'give':'take',when,1,1.36);
            }
          } else if (name==='map_point' && st.scene==='way' && Number.isFinite(act.arg?.age)) {
            // The local arm solver accepts six seconds. Pass two seconds
            // of this long pose per unit. Never restart it on re-entry.
            const at=act.arg.age,up=envelope(at-1.2,6.9,.55);
            hand=cues.map_point[0];elapsed=clamp(at*.5,0,6);strength=rise(at/.34);
            bend=.168*(1-up)*strength;
            yaw+=(-side*.55-face[1]-yaw)*(1-up)*strength;
            const b=row.mapFriend;
            if (b && !a.gaitMode && !b.gaitMode) {
              const d=Math.atan2(b.x-a.x,b.z-a.z)-a.yaw;
              const angle=Math.atan2(Math.sin(d),Math.cos(d));
              if (Math.abs(angle)<2.7) {
                const k=beat(at,3.45+.21*seed,2.66);
                yaw+=(clamp(angle,-.7,.7)-face[1]-yaw)*k;
              }
              brow=.26*beat(at,4.9+seed*.25,.92);
            }
          } else if (name==='phone' || name==='text' || name==='call' || name==='photo' || name==='selfie') {
            side=last.holding || (act.side==='L'?-1:1);
            if (act.hold) {
              hand=cues[name][0];elapsed=Math.min(5.4,s);strength=rise(s/.34);
            } else move(name,s);
            if (name==='text' || name==='phone') {
              yaw=-face[1]*.6*strength;
              bend=.168*strength;
            } else if (name==='selfie' && friendly) {
              yaw=side*-.14*strength;
              bend=-.033*strength;
              joy=.34*strength;
            }
          } else if ((st.scene==='window' || row.beforeFall>0) && name==='touch' && act.hold && Array.isArray(act.arg?.point) &&
              act.arg.point.length===3 && act.arg.point.every(n=>Number.isFinite(n) && Math.abs(n)<=2)) {
            // This mark is already in the actor's local posing space.
            hand=cues.touch[0];elapsed=Math.min(s,5);strength=rise(s/.45);
            last.touch=act.arg.point;
          } else if (name==='reassure' && st.scene==='child' && act.hold && peer.npc?.guardianUuid===a.npc.uuid &&
              !a.gaitMode && !peer.gaitMode && distance(a,peer)<1.44) {
            hand=cues.reassure[0];elapsed=Math.min(s,5);strength=rise(s/.55);
            brow=.38*strength;
          } else if (name==='lean_knees' && act.hold) {
            hand=cues.lean_knees[0];elapsed=Math.min(s,5);strength=rise(s/.65);
          } else if (steady) {
            // The source chose two companions to walk the person home.
            // Use only the inside arm. Let go when falling behind or
            // turning a corner, then wait until they are alongside again.
            const dx=peer.x-a.x,dz=peer.z-a.z,c=Math.cos(a.yaw),sn=Math.sin(a.yaw);
            const across=dx*c-dz*sn,forward=dx*sn+dz*c;
            side=across<0?1:-1;
            hand=cues.reach[0];support=peer;elapsed=Math.min(s,5);
            strength=rise(s/.68)*rise((Math.abs(across)-.29)/.15)*rise((.76-Math.abs(across))/.17)*
              rise((.42-Math.abs(forward))/.23)*rise((Math.cos(a.yaw-peer.yaw)-.55)/.32);
            yaw*=.45+.55*beat(s,.25,1.6);
            bend=.05*beat(s,.48,1.25);
          } else if (st.scene==='dropped' && name==='surprise' && other?.name==='give') {
            // Finish the startled reaction before reaching for the lost phone.
            move(name,s,.78,.84);
          } else if (name && !act.at && !act.need && !interrupted &&
              (name!=='hug' || distance(a,peer)<.55)) move(name,s);
          if (name==='bow') bend=.15*envelope(s,1.9,.52);
          if (name==='bow_deep') bend=.21*envelope(s,3,.7);
          if (name==='bow' || name==='bow_deep') {
            if (last.holding) side=last.holding;
            yaw*=1-strength;
          }
          if (name==='nod') bend=.095*beat(s,.04,.56)+.056*beat(s,.63,.55);
          if (name==='hug' && other?.name==='hug' && strength) {
            // Turning towards the same local shoulder puts the two
            // faces on opposite sides. Release before stepping apart.
            const k=envelope(s-.08,cues.hug[1]-.26,.53);
            yaw+=k*(.24+.11*seed);
            bend=.035*k;
          }
          if (name==='shake_head') yaw+=.23*Math.sin(s*9)*envelope(s,1.6,.25);
          if (name==='look') yaw+=.55*(envelope(s,1.9,.5)-envelope(s-2.2,1.9,.5));
          if (st.scene==='selfie' && (name==='v_sign' || name==='smile_hair'))
            bend=-.042*strength;
          if (other?.name==='text' && Number.isFinite(peer.yaw) &&
              (st.scene==='way' || st.scene==='selfie' || st.scene==='photo') &&
              (!name || s>=(name==='bow'?1.9:cues[name]?.[1])) && Math.abs(turnTo)<1.45) {
            // A companion leans in after the map or picture comes up.
            const k=rise((heard-.2)/.46);
            const dx=peer.x-a.x+.34*Math.sin(peer.yaw),dz=peer.z-a.z+.34*Math.cos(peer.yaw);
            const glance=Math.atan2(dx,dz)-a.yaw;
            yaw+=((clamp(Math.atan2(Math.sin(glance),Math.cos(glance)),-.92,.92)-face[1])-yaw)*k;
            bend=.152*k;brow=.14*beat(heard,.4,.7);
          }
          if (row.mapOwner && !a.gaitMode && !row.mapOwner.gaitMode) {
            const owner=row.mapOwner,at=owner.act.arg?.age;
            if (Number.isFinite(at) && (!name || name==='point' && s>2.2)) {
              const read=(envelope(at-.12,1.95,.39)+rise((at-7.68)/.69))*rise((1.52-Math.abs(turnTo))/.49);
              bend=.162*read;
              brow=Math.max(brow,.2*beat(at,.27+.22*seed,.83));
              // Follow the pointing hand just before the feet turn.
              const d=owner.st.yaw-a.yaw,angle=Math.atan2(Math.sin(d),Math.cos(d));
              const k=beat(at,2.12+seed*.28,1.32);
              yaw+=(clamp(angle,-.73,.73)-face[1]-yaw)*k;
            }
          }
          if (st.scene==='ask') {
            // The passer notices the raised screen. The owner looks
            // back up for an answer before putting the phone away.
            if (row.asker===peer && other?.name==='text' && other.hold && available(peer) && Math.abs(turnTo)<1.25) {
              const k=beat(heard,.13+seed*.27,1.83);
              bend+=.126*k;brow=Math.max(brow,.21*k);
            }
            if (name==='text' && !free) bend=0;
            if (name==='text' && act.hold && (other?.name==='think' || other?.name==='nod') && heard<s) {
              const k=rise((heard-.16-seed*.17)/.56);
              yaw+=((target-face[1])*.64-yaw)*k;bend*=1-k;
            }
            if (name==='point' && row.asker) {
              const b=row.asker,d=Math.atan2(b.x-a.x,b.z-a.z)-a.yaw;
              const angle=Math.atan2(Math.sin(d),Math.cos(d));
              if (Math.abs(angle)<2.65) {
                const k=beat(s,1.44+seed*.12,1.36);
                yaw+=(clamp(angle,-.61,.61)-face[1]-yaw)*k;
                brow=Math.max(brow,.15*k);
              }
            }
            if (name==='shrug') brow=Math.max(brow,.29*beat(s,.16,1.08));
            if (other?.name==='shrug' || other?.name==='shake_head')
              bend+=.074*beat(heard,.63+seed*.22,.83);
          }
          if (name==='surprise') brow=.62*beat(s,0,1.7);
          if (talking && !interrupted) speak(s,cues[name][1]);
          else if (replying || other?.name==='point') {
            const listen=beat(heard,.38+seed*.34,.85);
            brow=.28*listen;
            if (friendly && !bend) bend=.052*listen;
            // Follow the other person's pointing direction after first
            // looking at them. Their body turn still belongs to the game.
            if (other?.name==='point' && (st.scene==='ask' || st.scene==='way' || atWindow(a)) &&
                Number.isFinite(peer.st?.yaw)) {
              const delta=peer.st.yaw-a.yaw;
              const glance=Math.atan2(Math.sin(delta),Math.cos(delta));
              if (Math.abs(glance)<2.6)
                yaw+=(clamp(glance,-.8,.8)-face[1]-yaw)*envelope(heard-.25,1.35,.43);
            }
          }
          if (st.scene==='window') {
            if (name==='point' || name==='beckon') {
              speak(s,1.6);
              if (friendly) joy=.28*envelope(s,1.85,.45);
            }
            // The child is still facing the shop. Look back briefly
            // when called, then turn with the source's final body cue.
            const g=row.guardian;
            if (g?.act?.name==='beckon' && !scene.npc) {
              const k=envelope(t-requests.get(g.act)-.18,1.72,.55);
              const to=Math.atan2(g.x-a.x,g.z-a.z)-a.yaw;
              yaw+=(clamp(Math.atan2(Math.sin(to),Math.cos(to)),-.85,.85)-yaw-face[1])*k;
              bend=-.05*k;
            }
          }
          // A listener acknowledges the line a little later. The source
          // still owns any pointing, contact, bow or turn towards a prop.
          if (row.speaker===peer && (!name || talking) && !act?.hold &&
              paired(a,peer,5) && Math.abs(turnTo)<1.45) {
            const k=beat(row.since,.28+seed*.24,.74);
            brow=Math.max(brow,.22*k);
            bend+=(st.scene==='quarrel' ? .018 : .055)*k;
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
            if (row.lens && !a.gaitMode && !row.partner.gaitMode) {
              // Estimated phone centre at arm's length. Turn the eyes
              // before smiling. Look across as the hearts go up, then
              // back at the lens in time for the second picture.
              const lens=row.lens,self=st.scene==='selfie',shot=t-requests.get(lens.act);
              const dx=self?(lens.act.side==='L'?.25:-.25):0,dz=self?.49:.41;
              const x=lens.x-a.x+dx*Math.cos(lens.yaw)+dz*Math.sin(lens.yaw);
              const z=lens.z-a.z-dx*Math.sin(lens.yaw)+dz*Math.cos(lens.yaw);
              const aim=Math.atan2(x,z)-a.yaw,angle=Math.atan2(Math.sin(aim),Math.cos(aim));
              const k=rise((shot-.22-seed*.18)/.48);
              if (Math.abs(angle)<1.1) {
                const across=name==='big_heart'?beat(s,.02+seed*.2,.97):0;
                const b=row.partner;
                const sign=(b.x-a.x)*Math.cos(a.yaw)>(b.z-a.z)*Math.sin(a.yaw)?1:-1;
                yaw+=(clamp(angle+sign*.39*across,-.72,.72)-face[1]-yaw)*k;
                joy=Math.max(joy,.42*rise((shot-.47-seed*.37)/.58));
                brow=Math.max(brow,.22*beat(shot,.35+seed*.31,.82));
              }
            }
            // Notice the returning wave, then meet the friend's eyes.
            // Aim near the palm without following each flick of the wrist.
            if (st.scene==='seeoff' && other?.name==='wave' && peer.st?.scene==='seeoff' &&
                peer.st.peer===a && !a.gaitMode && !peer.gaitMode && Math.abs(turnTo)<1 && paired(a,peer,8)) {
              const k=beat(heard,.13+.21*seed,1.36),dx=other.side==='L'?.35:-.35;
              const x=peer.x-a.x+dx*Math.cos(peer.yaw)+.26*Math.sin(peer.yaw);
              const z=peer.z-a.z-dx*Math.sin(peer.yaw)+.26*Math.cos(peer.yaw);
              const d=Math.atan2(x,z)-a.yaw;
              yaw+=(clamp(Math.atan2(Math.sin(d),Math.cos(d)),-.66,.66)-face[1]-yaw)*k;
              brow=Math.max(brow,.27*k);
              joy=Math.max(joy,.39*beat(heard,.36+.23*seed,1.82));
            }
            if (name==='laugh') joy=.48*envelope(s,cues.laugh[1],.36);
            else if (other?.name==='laugh') joy=Math.max(joy,.4*beat(heard,.18+seed*.17,1.65));
          }
        } else if (turn?.kind==='alongside') {
          // Silent, without taking a gesture slot or changing either
          // stride. Ease out if one of them slips behind again.
          const s=turn.age-(turn.reply ? .41 : .03)-.12*seed;
          const k=envelope(s,1.17,.42)*rise((2.08-Math.abs(turnTo))/.46);
          yaw=(target-face[1])*.54*k;
          bend=(turn.reply ? .068 : .042)*beat(s,.17,.63)*k;
          if (friendly) joy=.15*k;
        } else if (turn?.kind==='shelter') {
          // A quick thank-you and a smaller answering nod. Keep both
          // hands in their current jobs and let a spoken line take over.
          const s=turn.age-(turn.holder ? .36 : .06)-.14*seed;
          const near=rise((2.1-Math.abs(turnTo))/.46);
          const glance=near*envelope(s,1.26,.39);
          yaw=(target-face[1])*.52*glance;
          bend=(turn.holder ? .061 : .103)*near*beat(s,turn.holder ? .31 : .19,.59);
          if (friendly) joy=(turn.holder ? .16 : .21)*glance;
        } else if (turn===a.circle) {
          // The small crowd pose already carries the listener's nod.
          // Keep a seller's hands below the customer's face and let the
          // customer consider the answer after looking up.
          const {age:s,length:len,kind,speaking}=turn;
          const sale=kind==='vendor'||kind==='customer',quiet=kind==='park'||kind==='gather'||kind==='guardian'||kind==='pupil';
          const k=beat(s,speaking ? .09 : .34+seed*.21,.83);
          yaw=(target-face[1])*.48*envelope(s,len,.32);
          if (friendly) joy=k*(sale ? .11 : quiet ? .16 : .24);
          if (speaking) {
            speak(s,len);
            bend=k*(kind==='guardian' ? .075 : sale ? .046 : .025);
            const wide=!quiet && kind!=='customer' && turn.emphasis;
            if (!turn.wave) move(wide?'talk_both':'talk_hand',s-.11,quiet ? .42 : sale ? .56 : .77,len-.19);
          } else {
            brow=.25*k;
            if (kind==='customer' && peer.circle.emphasis && free===2 && len>1.85)
              move('think',s-.8,.6,len-.9);
          }
        } else {
          const {age:s,length:len,kind,speaking,third,welcome}=turn;
          const walk=kind==='walk',formal=kind==='cow'||kind==='nb';
          const delay=speaking ? .07 : .33+seed*.22+(third ? .16 : 0);
          const k=beat(s,delay,speaking ? .64 : .78);
          const interest=walk ? .68*envelope(s,len,.48) : .68;
          yaw=(target-face[1])*interest;
          // A companion falling in behind can still hear the line. Fade
          // the glance and the outside hand as they leave the visual field.
          const across=walk?rise((2.1-Math.abs(turnTo))/.52):1;
          if (walk) yaw*=.75*across;
          bend=k*(speaking ? .031 : formal ? .085 : .058)*(walk ? .5 : 1);
          if (friendly) joy=k*(formal ? .11 : .23);
          if (!speaking) {
            brow=.22*k;
            if (!walk && !formal && seed>.65) bend+=.032*beat(s,delay+.6,.46);
          } else {
            speak(s,len);
            // A companion keeps a smaller gesture on the outside hand.
            if (walk) side=turnTo>0?1:-1;
            const emphatic=!walk && !formal && seed<.32 && !third;
            if (welcome && formal) {
              // A slight bow when greeting a neighbour or a colleague.
              // Someone with a bag or an umbrella can still nod.
              if (free===2) move('bow',s-.05,third ? .58 : .38,len-.1);
              else bend+=.095*beat(s,.05,.87);
            } else if (welcome && third) {
              move('wave_small',s-.04,.78,len-.08);
            } else move(emphatic?'talk_both':'talk_hand',s-.08,walk ? .38*across : formal ? .64 : .86,len-.12);
          }
        }
        // Estimate the standing eye line as in npc-life.js. Only a little
        // of it belongs in FAC1, which also moves the shoulders. Keep
        // authored bows, reaching hands and emergency poses in charge.
        if (Math.abs(turnTo)<1.45 && turn?.kind!=='alongside' && !greeting && !st?.loud && !a.sit && !peer.sit &&
            (!staged || a.act?.name==='talk_hand' || a.act?.name==='talk_both' ||
              st.scene==='window' && (a.act?.name==='beckon' || !a.act)) &&
            a.hM>.65 && a.hM<2.5 && peer.hM>.65 && peer.hM<2.5) {
          const dy=.92*(a.hM-peer.hM)+a.y-peer.y;
          const line=Math.atan2(dy,Math.max(.42,Math.sqrt(distance(a,peer))-.4));
          bend+=clamp(.32*line,-.052,.093);
        }
        if (Math.abs(turnTo)>2.1 && !staged) {
          yaw=bend=joy=brow=strength=0;
          if (turn?.kind!=='walk') voice=0;
        }
      } else last.mode=null;
      const follow=1-Math.exp(-dt*(peer?12:8));
      // In a three-person exchange the next speaker may be on the other
      // side. Let the head turn at a bounded rate, even on a dropped frame.
      last.yaw+=clamp((yaw-last.yaw)*follow,-3.1*dt,3.1*dt);
      for (const [key,to] of [['bend',bend],['joy',joy],['brow',brow]])
        last[key]+=(to-last[key])*follow;
      if (!peer && Math.abs(last.yaw)+Math.abs(last.bend)+Math.abs(last.joy)+last.brow+last.weight<.002) {
        past.delete(a);
        return;
      }
      if (Math.abs(face[1])<1 && !a.nodWeight && !(a.lauW>.05) && !(a.wv>0)) {
        face[1]=clamp(face[1]+last.yaw,-1.1,1.1);
        const lean=face[2]<.5?-face[2]*.14:(face[2]-.5)*.44;
        const tilt=lean+last.bend;
        if (Math.abs(last.bend)>.0001) face[2]=tilt<0?clamp(-tilt/.14,0,.49):clamp(.5+tilt/.44);
        if (Math.abs(face[3])<.65) face[3]=clamp(face[3]+last.joy*(1-Math.abs(face[3])/.65),-1,1);
        if (incident || st?.loud || st?.scene==='quarrel') face[3]=Math.min(0,face[3]);
      }
      // Both the hand on the chest and the lean on the knees end
      // at the next authored beat, before the body starts to fall.
      if (row.beforeFall!=null) strength*=rise((row.beforeFall-.08)/.38);
      // Ease one motion away before switching sides or starting another.
      if (free!==2) {
        if (hand===cues.talk_both[0]) hand=cues.talk_hand[0];
        if (hand===cues.text[0]) hand=cues.phone[0];
        const brace=row.beforeFall!=null && free!==null;
        if (!(brace && hand===cues.lean_knees[0]) &&
            (!free || support || (leaflet ? side!==free : both.has(hand) && !exchange))) strength=0;
        if (!(brace && last.hand===cues.lean_knees[0]) &&
            (!free || last.side!==free || both.has(last.hand) && !last.exchange && !last.leaflet || last.support)) last.weight=0;
        if (free) side=free;
      }
      // Start a reach at the top of a wave, or bring the raised phone
      // straight into view after a selfie. The two numbers describing
      // the outgoing pose are local solver inputs only.
      // In the friends scene two simultaneous 'take' gestures mean a
      // two-handed greeting. Both people need both hands available.
      const clasp=hand===cues.take[0] && st?.scene==='friend' && free===2;
      if (clasp && last.side) side=last.side;
      const reach=(hand===cues.high_five[0] || clasp) && free && last.side===side;
      const review=hand===cues.text[0] && last.holding && last.side===side && st?.scene==='selfie';
      if (!(reach || review) || elapsed>.52) last.from=null;
      else if (last.hand===(review?cues.selfie:cues.wave)[0] && last.weight>.015) {
        last.from=[last.elapsed,last.weight];
        last.hand=hand;last.weight=0;
      }
      const maxStep=dt*(last.support?1.65:2.35);
      if (hand===cues.pick_up[0] || last.hand===cues.pick_up[0]) {
        last.weight=strength;last.hand=hand;last.side=side;last.elapsed=elapsed;
        last.exchange=last.support=last.leaflet=null;
      } else if (last.weight>.015 && (last.hand!==hand || last.side!==side)) {
        last.weight-=Math.min(maxStep,last.weight*(1-Math.exp(-dt*18)));
        last.elapsed=last.hand===cues.flyer[0]?Math.max(0,last.elapsed-3*dt):Math.min(6,last.elapsed+dt);
      } else {
        last.hand=hand;last.side=side;last.elapsed=elapsed;last.exchange=exchange;last.support=support;last.leaflet=leaflet;
        last.weight+=clamp((strength-last.weight)*(1-Math.exp(-dt*18)),-maxStep,maxStep);
        // Both participants must finish lowering their arms before the
        // next step (a thank-you bow can start after just 1.2 seconds).
        if (exchange) last.weight=rise(elapsed/.53)*rise((1.2-elapsed)/.5);
      }
      // The outgoing wave already has its own recovery. Applying that
      // and the link's fade together would lower the arm twice as fast.
      if (last.hand===cues.wave[0]) last.elapsed=Math.min(last.elapsed,1.85);
      const arm=last.hand && (last.weight>.015 || last.from || last.hand===cues.pick_up[0]) &&
        (!last.exchange || last.exchange===exchange);
      const carry=last.holding && (!arm || last.hand===cues.thumb_up[0] && last.side===-1 ||
        last.hand===cues.bow[0] || last.hand===cues.bow_deep[0]);
      if (arm || carry || last.brow>.01 || voice>.01) {
        const request=[face[0],arm?last.hand:0,arm?last.side:last.holding||last.side,last.elapsed,arm?last.weight:0,last.brow,voice];
        if (arm && last.hand===cues.touch[0]) request.push(...last.touch);
        if (arm && last.hand===cues.lean_knees[0] && free!==2) request.push(Math.abs(free));
        if (arm && last.hand===cues.pick_up[0]) request.push(...last.ground);
        // Local solver hint: no partner, retain the original grip.
        if (carry) request.push(-1,last.holding);
        const meet=last.hand===cues.take[0] && st?.scene==='friend'?'take':
          last.hand===cues.high_five[0]?'high_five':last.hand===cues.hug[0]?'hug':null;
        row.greeting=arm && meet;
        if (row.greeting && peer?.st?.peer===a && a.act?.name===meet && peer.act?.name===meet &&
            paired(a,peer,meet==='hug'?.62:1.32)) request.push(cast.get(peer).face[0]);
        if (last.from && (review || request.length===8)) {
          if (review) request.push(-1);
          request.push(...last.from);
        }
        if (arm && (last.exchange || last.support)) {
          if ((last.exchange || last.support)!==peer || !cast.has(peer)) return;
          request.push(cast.get(peer).face[0]);
        }
        if (arm && last.leaflet) {
          if (last.leaflet!==row.reply) return;
          row.leaflet=cast.get(last.leaflet).face[0];
        }
        return request;
      }
    }
    return {observe,get bags(){ return packed; },finish(seen,point,fitGrip) {
      if (!cast.size && !walkers && !covers && !drinks && !phones && !diners && !luggage && !responding) return;
      if (cast.size) { turns();streetLines(); }
      // Do not thank a companion whose umbrella did not fit in the
      // previous sample. Only the game's two original walkers qualify.
      if (covers) for (const {a,keep} of covers) {
        if (!keep || !a.passGrip) continue;
        const w=a._wt,top=w?.canopy;
        if (!top || top.now!==a.coverAt) continue;
        const age=top.now-top.since,b=a._cp;
        if (!(age>=0 && age<1.95) || !b || b._cp!==a || b._wt!==w || !paired(a,b,1.12) ||
            !(w.a===a && w.b===b || w.a===b && w.b===a) ||
            w.na!==w.a.npc || w.nb!==w.b.npc || w.ua!==w.na.uuid || w.ub!==w.nb.uuid ||
            a.st || b.st || a.act || b.act || a.grT>0 || b.grT>0 || a.talkT>0 || b.talkT>0) continue;
        const holder=cast.get(a),guest=cast.get(b);
        if (holder.turn || guest.turn) continue;
        holder.turn={kind:'shelter',age,peer:b,holder:true};
        guest.turn={kind:'shelter',age,peer:a};
      }
      // After the photographer leaves, only the companion still has a
      // reference to the owner who is showing them the picture.
      for (const a of cast.keys()) {
        if (a._wt?.a===a) alongside(a,a._wt);
        const b=a.st?.peer;
        if (a.st?.scene==='flyer' && a.act?.name==='give' && a.act.need==='flyer' && available(a)===2 &&
            b?.npc && b.npc.uuid!==owner && seen.has(b) && !b.st && !blocked(b) &&
            Math.abs(a.y-b.y)<1.05 && distance(a,b)<16) {
          cast.get(a).offer=b;
          // No second search for a passer. A previous response or an
          // unrelated gesture on another pedestrian cannot answer this offer.
          const row=cast.get(b);
          if (row && !b.hH && !b.act?.need && replies.has(b.act?.name) &&
              requests.get(b.act)>=requests.get(a.act)) row.reply=a;
        }
        if (atWindow(a) && paired(a,b,6)) cast.get(b).guardian=a;
        if (a.st?.scene==='photo' && b?.st?.scene==='photo' && b.act?.name==='text' && paired(a,b,1.6))
          cast.get(b).reader=a;
        // Three colleagues stand in a ring before their parting bows.
        // Both listeners follow the current line, including the one
        // whose original mark points at the other listener.
        if (a.st?.scene!=='bye' || b?.st?.scene!=='bye') continue;
        const c=b.st.peer;
        if (c?.st?.scene!=='bye' || c.st.peer!==a || !paired(a,b,2.2) || !paired(a,c,2.2)) continue;
        const line=p=>p.act?.name==='talk_hand' || p.act?.name==='talk_both'?requests.get(p.act):-Infinity;
        const start=line(a);
        if (cast.get(a).t-start<2.2 && start>line(b) && start>line(c)) {
          cast.get(b).reader=a;
          cast.get(c).reader=a;
        }
      }
      const out=[];
      if (walkers) holdHands(out,point);
      if (responding) for (const item of responding) {
        // The patient gets a place before a crouching helper. Never
        // kneel beside someone who was culled or taken away.
        if (item.patient && !responding.some(p=>p.down===item.patient)) continue;
        out.push(item);
      }
      for (const [a,row] of cast) {
        let action=row.pair?atCounter(a,row):project(a,row,seen);
        if (row.speaker===a) {
          // A greeting can start before a friend turns or comes within
          // reach. Animate only the face until the normal pose is ready.
          const seed=variation(a),voice=jaw(row.since,1.45+seed*.36,seed),brow=.31*beat(row.since,.08,.75);
          if (action) { action[5]=Math.max(action[5],brow);action[6]=voice; }
          else if (brow>.01 || voice>.01) action=[row.face[0],0,1,0,0,brow,voice];
        }
        if (!action) continue;
        if (!row.grip) out.push({action,state:selection(a),greeting:row.greeting,leaflet:row.leaflet,range:distance(a,viewer)});
        else {
          row.grip[5]=action[5];
          row.grip[6]=action[6];
          const busy=a.hih ? a.sbg || a.smk || a._dog || a.activity==='dog_walk' : a.carry || a.snack;
          if (!busy && action[6] && row.turn?.speaking)
            row.grip[3]=1.6*row.turn.age/row.turn.length;
        }
      }
      if (!out.length && !covers && !drinks && !phones && !diners && !luggage) return;
      // Walking sway can swap two equally distant gestures every other
      // step. Keep the previous selection within a 20 cm margin (estimate).
      // The hard radius and all eligibility checks apply on every sample.
      if (out.length>limit) for (const item of out) if (item.state.sent===sample-1)
        item.range=Math.max(0,Math.sqrt(item.range)-.2)**2;
      const group=out.sort((a,b)=>!!b.down-!!a.down || a.range-b.range).slice(0,limit);
      // The two hands share a clock. Omit either and both have to ease
      // back into contact instead of reappearing at full extension.
      for (let i=limit;i<out.length;i++) if (out[i].linked) out[i].state.start=out[i].state.t;
      const selected=group.map(x=>x.action);
      // An incomplete greeting must never leave one palm hanging in space.
      for (const {action,greeting} of group) {
        if (greeting &&
            !selected.some(other=>other[0]===action[7] && other[7]===action[0] && other[1]===action[1])) {
          if (action.length===10) action[7]=-1;
          else action.length=7;
          action[1]=cues.wave_small[0];
        }
      }
      // The distance cap can split a pair. Never transfer to a culled
      // hand, or to an unrelated person who reused the same actor slot.
      const ready=(action,i)=>{
        const seller=group[i].leaflet;
        if (seller!=null) {
          if (!selected.some(g=>g[0]===seller && g[1]===cues.flyer[0])) return false;
          action.push(seller);
          return true;
        }
        if (group[i].linked)
          return selected.some(g=>g.length===11 && g[1]===cues.reach[0] && g[0]===action[7] && g[7]===action[0]);
        if (action.length!==8 || group[i].greeting || action[1]!==cues.give[0] && action[1]!==cues.take[0]) return true;
        const other=action[1]===cues.give[0]?cues.take[0]:cues.give[0];
        if (selected.some(g=>g[0]===action[7] && g[7]===action[0] && g[1]===other && g[3]===action[3])) return true;
        if ((action[1]===cues.give[0])!==(action[3]<.67)) return false;
        action[1]=action[4]=0;
        action[7]=-1;
        action[8]=action[2];
        return true;
      };
      const active=selected.filter((action,i)=>{
        if (!ready(action,i)) return false;
        const {state,guardian,face}=group[i];
        if (face) {
          // Gradually centre the gaze on the way down. Release it as
          // the original idle stance takes over again.
          const t=action[3],keep=action[1]===cues.tumble[0]?1-rise(action[7]):
            action[1]===cues.on_stretcher[0]?0:1-rise(t/.44)*rise((2-t)/.46);
          face[1]*=keep;face[3]*=keep;
        }
        state.sent=sample;
        if (guardian) {
          const child=guardian.hihK;
          familyLook(guardian,child,walkers.get(guardian).face,walkers.get(child).face,state,action[4],simTime);
        }
        return true;
      });
      // Use spare places only. Catch a companion's eye between bites
      // if both diners made the cut. No dialogue is started here.
      if (diners && active.length<limit) {
        const served=diners.sort((x,y)=>x.range-y.range).slice(0,limit-active.length);
        for (const {a,face,diner} of served) {
          const companion=served.find(p=>p.a===diner.other && p.diner.other===a);
          let brow=0;
          if (companion && !(companion.face[10]&1) && !a.chatGaze && !distracted(a,simTime)) {
            const b=companion.a,angle=Math.atan2(b.x-a.x,b.z-a.z)-a.yaw;
            const turn=Math.atan2(Math.sin(angle),Math.cos(angle));
            if (Math.abs(turn)<.96) {
              const phase=companion.diner.foodTime%cues.snack[1];
              const look=beat(phase,1.18+.25*variation(a),1.82);
              face[1]+=(clamp(turn,-.62,.62)-face[1])*.74*look;
              brow=.17*look;
            }
          }
          const action=snackPose(a,face,diner.foodTime,brow);
          if (action) active.push(action);
        }
      }
      // Fill spare places only. A wave, handoff or other grip wins.
      // A talking face can keep its own expression under the canopy.
      if (covers) for (const {a,action} of covers.sort((x,y)=>x.range-y.range)) {
        const r=active.find(g=>g[0]===action[0]);
        if (r) {
          if (r[1] || r.length!==7) continue;
          action[5]=r[5];action[6]=r[6];
          active[active.indexOf(r)]=action;
        } else if (active.length<limit) active.push(action);
        else continue;
        carried.set(a,{npc:a.npc,sent:sample});
      }
      // Only spare slots. A grip, a phone or a two-handed response
      // keeps its entire record. A talking face or a free right hand
      // shares one record with the cup and keeps its own clock.
      if (drinks) for (const {a,face} of drinks.sort((x,y)=>x.range-y.range)) {
        const i=active.findIndex(g=>g[0]===face[0]),other=active[i];
        if (other ? other.length!==7 || other[1] &&
            (other[2]!==1 || !freeHand.has(other[1])) : active.length>=limit) continue;
        const level=sip(a,other);
        if (level) {
          // Bring the mouth back over the rim before the last part
          // of the reach. The next speaker can interrupt at any time.
          const look=rise(level*1.45);
          face[1]*=1-look;
          tilt(face,0,look);
        }
        active[i<0?active.length:i]=[face[0],cues.cup[0],-1,level,1,other?.[5]??0,other?.[6]??0,
          a.sbg,other?.[1]??0,other?.[1]?other[3]:0,other?.[4]??0];
      }
      // A customer can check a message with the free hand. Keep
      // the cup still until that hand is free again. Use the same
      // record, and never interrupt a reply or a paired gesture.
      if (phones) for (const {a,face,action,reading,from,clock,travel,pause} of phones.sort((x,y)=>x.range-y.range)) {
        const held=active.find(g=>g[0]===face[0]);
        if (held) {
          if (held[1]!==cues.cup[0] || held[8] || held[3] || action[2]!==1) continue;
          held[8]=action[1];held[9]=action[3];held[10]=action[4];
          if (from) held.push(-1,action[8],action[9]);
        } else if (active.length<limit) active.push(action);
        else continue;
        if (reading && !a.hl && !a.chatGaze && !distracted(a,simTime)) {
          face[1]*=1-.6*reading;
          tilt(face,.168,reading);
        }
        if (!a.carry && readingRow(a)) fitGrip?.(a,face[0]);
        (devices??=new WeakMap()).set(a,{sample,npc:a.npc,id:a.npc.uuid,side:action[2],code:action[1],from,clock,travel,pause});
      }
      if (luggage) packBags(active,fitGrip);
      return active.sort((a,b)=>a[0]-b[0]);
    }};
  };
}
