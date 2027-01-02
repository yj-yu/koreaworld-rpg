// Seat IDs follow the actual cabin, including the different letters in each class.
import {seats,seatNear} from './cabin.js';
import {seatDirection,seatHint} from './seat-guidance.js';
import {replacementSeat,rowStart,seatByLabel,settleTicket} from './seat-allocation.js';
const id=seat=>seats.indexOf(seat)+1;
const tr=text=>globalThis.__i18n?.tr?.(text)??text;
const earlier=(time,key,other,who)=>time<other || time===other && String(key)<String(who);

// In the flight room walking players send a seat ID in X (0 when standing)
// and the selection time relative to departure in Z. Do not move the plane
// or the world player to these network coordinates.
export function seatPlan(st,room,run,time,toast){
  const net={room,x:0,y:0,z:0,yaw:0};
  let occupied;
  let mine=null,ground,lastSeat,companion=null,companionPolicy=null;
  function take(seat){
    if(!seat)return null;
    if(mine && mine!==seat && companion){
      companion=null;companionPolicy=null;
      if(st.airTrip?.flightKey===flightKey){
        st.airTrip.companion=null;st.airTrip.companionPolicy=null;
      }
    }
    mine=seat;lastSeat=seat;net.x=id(seat);
    net.z=Math.round(Math.min(5000,Math.max(-120,time.now()/1000-run.at))*100)/100;
    // Keep the passenger's own seat choice in the local trip snapshot. The
    // flight view can be reconstructed after a save/return without touching
    // the shared bid packet or reserving a seat for a no-show.
    if(st.airTrip?.flightKey===flightKey)st.airTrip.seat=seat.label;
    ground?.place(seat);
    return seat;
  }
  function release(){
    if(mine)ground?.place(null,mine);
    mine=null;companion=null;companionPolicy=null;net.x=net.z=0;
    if(st.airTrip?.flightKey===flightKey){
      st.airTrip.seat=null;st.airTrip.companion=null;st.airTrip.companionPolicy=null;
    }
  }
  function nearest(x,z){
    return take(seatNear(x,z,60,s=>!occupied?.has(s)));
  }
  const flightKey=`${run.slot}/${run.number}/${run.dest?.code??''}`;
  // Keep one entry per occupied seat across frames. Only bids from this
  // snapshot compete, even when a different peer now uses the same seat.
  function bid(peer,index,stamp){
    const seat=seats[index-1];
    if(!seat||!Number.isFinite(stamp))return;
    occupied??=new Map();
    const prev=occupied.get(seat);
    if(!prev)occupied.set(seat,{peer,stamp,seen:true});
    else if(!prev.seen||earlier(stamp,peer.id,prev.stamp,prev.peer.id)){
      prev.peer=peer;prev.stamp=stamp;prev.seen=true;
    }
  }
  function finish(entry,seat){
    if(entry.seen)entry.seen=false;
    else occupied.delete(seat);
  }
  function dock(place){
    // A stand can change while the seat plan and its network bids survive.
    if(ground && ground!==place)occupied?.forEach(entry=>{entry.parked=null;});
    ground=place;
  }
  function refresh(){
    const crew=st.airCrew;
    crew?.passengers?.(room,bid);
    if(!occupied?.size)return;
    occupied.forEach(finish);
    const rival=mine&&occupied.get(mine);
    if(!rival)return;
    // Pilot poses carry no bid time. Match the priority that aircrew.passengers
    // assigns the pilot remotely so both clients don't switch seats together.
    const stamp=st.airPilot?.seats===plan?-121:net.z;
    if(!earlier(rival.stamp,rival.peer.id,stamp,crew.id)){occupied.delete(mine);return;}
    // A network update can beat the first movement frame after departure.
    // Resolve that bid as in flight even if the stand is still attached.
    if(ground && time.now()<run.at*1000)release();
    else {
      // Respect the selected class and seat kind. If the class is full,
      // a belted passenger still needs the nearest available seat.
      const replacement=replacementSeat(plan,mine);
      if(replacement)take(replacement);
      else nearest(mine.x,mine.z);
    }
    toast?.(tr('다른 승객이 먼저 앉았습니다.')+(mine?' '+mine.label:''));
  }
  const plan={
    net,refresh,release,nearest,
    get mine(){return mine;},
    get lastSeat(){return lastSeat;},
    dock,
    assignTicket(requested){
      refresh();
      if(!requested)return;
      const best=occupied?.has(requested)?replacementSeat(plan,requested):requested;
      if(best)return take(best);
    },
    snapshot(){
      return {
        flightKey,
        seat: mine?.label ?? null,
        companion: companion?.label ?? null,
        companionPolicy: companionPolicy ?? null
      };
    },
    restore(saved){
      const label=typeof saved==='string'?saved:saved?.seat;
      const key=typeof saved==='string'?flightKey:saved?.flightKey;
      if(!label || key!==flightKey)return null;
      refresh();
      const requested=seatByLabel(label);
      if(!requested || occupied?.has(requested))return null;
      const result=take(requested);
      const savedCompanion=typeof saved==='string'?null:saved?.companion;
      if(savedCompanion)chooseCompanion(savedCompanion,saved?.companionPolicy??'together');
      return result;
    },
    reassign(label){
      refresh();
      const requested=seatByLabel(label);
      if(!requested || occupied?.has(requested))return null;
      return take(requested);
    },
    chooseCompanion(label,policy='together'){
      if(!mine)return null;
      refresh();
      if(label==='cancel'){
        companion=null;companionPolicy=null;
        if(st.airTrip?.flightKey===flightKey){
          st.airTrip.companion=null;st.airTrip.companionPolicy=null;
        }
        return {cancelled:true};
      }
      const wanted=label&&seatByLabel(label);
      if(wanted && (wanted===mine || occupied?.has(wanted)))return null;
      let candidate=wanted;
      if(!candidate){
        let distance=Infinity;
        for(const seat of seats){
          if(seat===mine || occupied?.has(seat))continue;
          const score=Math.abs(seat.row-mine.row)*10+Math.abs(seat.x-mine.x);
          if(score<distance){distance=score;candidate=seat;}
        }
      }
      if(!candidate)return null;
      if(policy==='together' && candidate.row!==mine.row)return null;
      companion=candidate;companionPolicy=policy==='separate'?'separate':'together';
      if(st.airTrip?.flightKey===flightKey){
        st.airTrip.companion=companion.label;
        st.airTrip.companionPolicy=companionPolicy;
      }
      return companion;
    },
    cancelCompanion(){return this.chooseCompanion('cancel');},
    get companion(){return companion;},
    get companionPolicy(){return companionPolicy;},
    depart(spot,label){
      // Place a standing passenger while the stand still owns the cabin.
      // A seated passenger must resolve a late rival in flight, not stand up.
      const ticket=label&&!mine;
      const assigned=ticket?settleTicket(plan,label):undefined;
      ground?.dispose();dock(null);
      if(!ticket)refresh();
      if(spot&&!mine)nearest(spot.x,spot.z);
      return assigned;
    },
    busy(seat){return !!occupied?.has(seat);},
    choose(seat){
      refresh();
      if(!seat||!id(seat)||occupied?.has(seat)){
        toast?.(tr('이미 사용 중인 좌석입니다.'));
        return false;
      }
      take(seat);return true;
    },
    peer(e){
      const seat=seats[(e.flight?e.attitude?.seat:e.tx)-1];
      const entry=occupied?.get(seat);
      if(entry?.peer!==e)return;
      if(!ground)return seat;
      // Only the seat determines the parked position, even when the
      // winning passenger changes. Vacating the seat drops this entry.
      return entry.parked??={...seat,world:ground.position(seat)};
    },
    close(){ground?.dispose();ground=null;occupied=undefined;release();}
  };
  return plan;
}

// Both on the ground and in flight, E uses the closest free seat in
// arm's reach. Looking across the aisle selects the opposite half row.
// Only the other seats beside it are offered as direct click/touch targets.
export function targetSeat(x,z,yaw,plan){
  const side=Math.sin(yaw);
  // Round out tiny projection errors at the aisle centre in parked aircraft.
  const lookingAcross=Math.abs(side)>.42;
  const px=lookingAcross?Math.sign(side)*.32:(Math.abs(x)<.001?0:x);
  const near=seatNear(px,z,.95);
  // Favour the pass in its own row. Looking across the aisle still
  // selects that half row, and another seat can always be tapped.
  const preferred=plan?.preferred;
  if(preferred && near?.row===preferred.row &&
      (preferred.side===near.side || px===0) && !plan.busy(preferred))return preferred;
  if(!near||!plan?.busy(near))return near;
  // Keep a deliberate look towards a full side. Walking straight, offer
  // the opposite seats if this whole side is occupied. All seats in a row
  // share z and are contiguous, so compare only their lateral distances.
  let best, distance=Infinity;
  for(let i=rowStart(near.row);i<seats.length&&seats[i].row===near.row;i++){
    const seat=seats[i], across=seat.side!==near.side;
    if(seat===near || (across && lookingAcross) || plan.busy(seat))continue;
    const delta=Math.abs(seat.x-px);
    if(!best || (best.side!==near.side && !across) || (best.side===seat.side && delta<distance)){
      best=seat;distance=delta;
    }
  }
  return best||near;
}

export function cabinPrompt(act,plan,printed,companionAct){
  if(typeof document==='undefined'||!document.body?.append)return;
  const box=document.createElement('div');
  box.id='air-prompt';
  box.style.cssText='position:fixed;left:50%;transform:translateX(-50%);z-index:30;white-space:nowrap;width:max-content;max-width:calc(100vw - 16px)';
  box.hidden=true;
  document.body.append(box);
  const preferred=printed&&seatByLabel(printed);
  const hint=preferred&&document.createElement('div');
  if(hint){
    plan.preferred=preferred;
    hint.hidden=true;
    hint.className='glass';
    hint.style.cssText='margin:0 auto 6px;width:fit-content;max-width:calc(100vw - 42px);white-space:normal;text-align:center;padding:6px 10px;border-radius:13px;font:600 13px/1.35 system-ui,sans-serif;color:#ffdc87;background:#102239ea;pointer-events:none';
    box.append(hint);
  }
  const actions=document.createElement('div');
  actions.style.cssText='display:flex;justify-content:center;max-width:calc(100vw - 16px);margin:auto';
  box.append(actions);
  const choices=[];
  let row,lastNear,lastText,lastKey,lastUp,lastBusy,lastDirection,lastLang,lastLocked;
  let pending=false;
  function button(label,seat,disabled=false,handler=()=>act(seat)){
    const b=document.createElement('button');
    b.type='button';b.className='glass';b.textContent=label;b.disabled=disabled;
    b.style.cssText='min-height:44px;min-width:44px;padding:7px 10px;border-radius:22px;color:#fff;font:600 14px system-ui,sans-serif;margin:0 2px;cursor:pointer';
    if(disabled)b.style.opacity='.55';
    b.onclick=e=>{
      e.stopPropagation();
      // The action toggles between sitting and standing. A second finger
      // can hit another button from the same row before the next draw.
      if(pending || disabled || b.isConnected===false)return;
      pending=true;
      b.blur();handler();
      // A second thumb can tap while the first is still steering down
      // the aisle. End that gesture only once the seat was accepted.
      if(seat && plan?.mine===seat){
        const mobile=globalThis.__game?.mobile;
        if(mobile?.enabled)mobile.releaseLeftStick?.();
      }
    };
    b.style.whiteSpace='normal';
    b.style.wordBreak='keep-all';
    if(seat && seat===preferred && !disabled){
      b.style.color='#182736';
      b.style.background='#ffdc87';
    }
    actions.append(b);
  }
  return {
    offer(text,up,near,z,locked=false){
      pending=false;
      const touch=document.body.classList.contains('mb-touch');
      const key=touch||locked?'':'E  ';
      if(row?.row!==near?.row || row?.side!==near?.side){
        row=near;
        choices.length=0;
        if(near){
          // Both sides are built window first. Show letters in reading
          // order on the right too, without sorting or a new array.
          for(let i=rowStart(near.row);i<seats.length&&seats[i].row===near.row;i++){
            if(seats[i].side===near.side)choices.push(seats[i]);
          }
          if(near.side<0)choices.reverse();
        }
      }
      // No strings, DOM edits or seat filtering for ordinary walking
      // within a half-row. A distant seat can change independently.
      let busyMask=0;
      for(let i=0;i<choices.length;i++)if(plan?.busy(choices[i]))busyMask|=1<<i;
      const lang=globalThis.__i18n?.on;
      const direction=hint&&up?seatDirection(preferred,z,near,plan.busy(preferred)):undefined;
      if(hint && (direction!==lastDirection || lang!==lastLang)){
        lastDirection=direction;
        hint.hidden=!direction;
        hint.textContent=seatHint(preferred,direction,tr);
        box.hidden=!text&&!direction;
      }
      if(near===lastNear&&text===lastText&&up===lastUp&&key===lastKey&&
         busyMask===lastBusy&&lang===lastLang&&locked===lastLocked)return;
      lastLocked=locked;
      lastNear=near;lastText=text;lastKey=key;lastUp=up;lastBusy=busyMask;lastLang=lang;
      box.hidden=!text&&!direction;
      actions.replaceChildren();
      box.style.bottom='calc('+(up?160:84)+'px + env(safe-area-inset-bottom,0px))';
      if(!text)return;
      if(!near||locked){
        button(key+tr(text),undefined,locked);
        if(plan?.mine && companionAct && !locked){
          const current=plan.companion;
          button(current?tr('동행석 취소'):tr('동행석 선택'),undefined,false,
            ()=>companionAct(current?'cancel':'together'));
          if(!current)button(tr('분리석으로 배정'),undefined,false,
            ()=>companionAct('separate'));
        }
        return;
      }
      for(const seat of choices){
        const busy=plan?.busy(seat);
        const label=busy?seat.label+' ×':seat===near?key+seat.label+' '+tr(text):seat.label;
        button(label,seat,busy);
      }
      if(plan?.mine && companionAct && !locked){
        const current=plan.companion;
        button(current?tr('동행석 취소'):tr('동행석 선택'),undefined,false,
          ()=>companionAct(current?'cancel':'together'));
        if(!current)button(tr('분리석으로 배정'),undefined,false,
          ()=>companionAct('separate'));
      }
    },
    dispose(){
      if(preferred && plan.preferred===preferred)delete plan.preferred;
      box.remove();
    }
  };
}
