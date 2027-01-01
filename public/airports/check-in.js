import {kioskX,kioskZ,bagDropX} from './kiosk.js';
import {createBaggageRecovery} from './baggage-recovery.js';
import {period,closes} from './service.js';
import {kioskSeat} from './seat-allocation.js';

const tr=text=>globalThis.__i18n?.tr?.(text)??text;
const dwell=.8;

// The board rotates after departure. After gate closure only the next
// flight can accept bags or print a new boarding pass.
function eligible(current,t){
  const flight=current(t);
  return flight.elapsed>=closes?current(t,(flight.start+period)*1000):flight;
}

// After the clock check at the counter, the printed departure is
// eligible. Read its own slot once, including any live route changes,
// instead of first scheduling the flight whose gate already closed.
function bagFlight(current,t,cutoff){
  return Number.isFinite(cutoff)?current(t,cutoff-closes*1000):eligible(current,t);
}

// A local claim receipt, not a reservation. Keep the six digits and
// offline numbering without putting the crew identifier on the pass.
function claimTag(flight,traveller){
  let value=Math.abs(flight.slot*37)%1000000;
  if(traveller!=null){
    const key=flight.number+'/'+flight.dest.code+'/'+traveller;
    for(let i=0;i<key.length;i++)value=(value*31+key.charCodeAt(i))%1000000;
  }
  return 'KO'+String(value).padStart(6,'0');
}

// A printed seat is a preference. The flight room resolves conflicts on
// departure, so a kiosk never holds a multiplayer seat for a no-show.
export function regionalCheckIn(time) {
  let side=0, held=0, pass, cutoff, began;
  const bags=createBaggageRecovery();
  function reset(){
    side=held=0;
    pass=undefined;
  }
  const matches=flight=>!!pass&&pass.slot===flight.slot&&pass.number===flight.number&&pass.to===flight.dest.code;
  function missed(toast){
    toast(tr(pass?.tag?'이전 항공편 수속이 만료되어 부친 짐을 돌려받았습니다.':'탑승이 마감되어 대기실로 돌아왔습니다.'));
    pass=undefined;
  }
  function scan(x,z,dt,current,t,toast,traveller) {
    // The outer lanes stop at z=13.28 in front of the bag terminals.
    const drop=z>=13.27 && z<14.25 && Math.abs(Math.abs(x)-bagDropX)<.76;
    const near=z>kioskZ+.36 && z<kioskZ+1.29 && Math.abs(Math.abs(x)-kioskX)<.63;
    const at=drop?2*Math.sign(x):near?Math.sign(x):0;
    // A completed scan can outlive its flight while the tab is suspended.
    // Require a fresh approach before printing a different destination.
    // A bag counter cannot rebook an expired pass, even on first contact.
    if(at && (drop || at===side) && pass && time){
      const now=time.now();
      // A clock correction can reopen the previous departure. Keep the
      // future ticket and its receipt, but require a fresh bag drop.
      if(drop && now<cutoff-period*1000){
        if(at!==side || held>0 && held<dwell)
          toast(pass.tag?tr('수하물표 {0}').replace('{0}',pass.tag):tr('탑승 준비 중'));
        side=at;
        held=dwell;
        return;
      }
      if(now>=cutoff){
        side=at;
        held=dwell;
        if(pass.tag)return missed(toast);
        pass=undefined;
        return toast(tr('탑승 마감 / 입구에서 다음 항공편으로 다시 수속하세요.'));
      }
    }
    if(at!==side){
      side=at;
      held=0;
      if(drop){
        if(!pass)toast(tr('먼저 입구의 셀프 수속 기기에서 탑승권을 받으세요.'));
        else if(pass.tag){
          if(!matches(bagFlight(current,t,time&&cutoff)))return missed(toast);
          toast(tr('수하물표 {0}').replace('{0}',pass.tag));
        }
        else toast(tr('가방을 부치려면 잠시 멈춰 주세요.'));
      }else if(at){
        // A fresh approach after closure starts a new dwell. Settle the
        // old ticket now so the next frame cannot cancel this scan.
        began=time?.now();
        // The whole dwell may fit in a previous slot after clock sync.
        // Do not replace a future ticket, even for the same destination.
        if(pass && began<cutoff-period*1000){
          held=dwell;
          return toast(tr('탑승 준비 중'));
        }
        const expired=pass&&began>=cutoff;
        if(expired&&pass.tag)missed(toast);
        else{
          if(expired)pass=undefined;
          toast(tr(at<0?'창가석 수속 / 잠시 멈춰 주세요.':'통로석 수속 / 잠시 멈춰 주세요.'));
        }
      }
    }
    if(!at || held>=dwell || drop&&(!pass||pass.tag))return;
    held+=Math.min(.2,dt);
    if(held+1e-9<dwell)return;
    held=dwell;
    const flight=drop?bagFlight(current,t,time&&cutoff):eligible(current,t);
    if(drop){
      if(!matches(flight)){
        pass=undefined;
        toast(tr('탑승 마감 / 입구에서 다음 항공편으로 다시 수속하세요.'));
        return;
      }
      pass.tag=claimTag(flight,traveller);
      const acceptedAt=time?.now?.() ?? 0;
      bags.accepted({tag:pass.tag,flight,acceptedAt,ownerId:traveller,location:'arrival-belt'});
      toast(tr('수하물표 {0} / 도착 후 가방을 찾으세요.').replace('{0}',pass.tag));
      return;
    }
    // The same departure must be eligible at both ends of the scan.
    // A suspended tab can jump ahead, and the first server clock sample
    // can move a fast device back across the previous gate's cutoff.
    const until=(flight.start+closes)*1000;
    if(began!=null && (began<until-period*1000 || began>=until)){
      return toast(tr('탑승 마감 / 입구에서 다음 항공편으로 다시 수속하세요.'));
    }
    // A seat reprint may coincide with a live route change. Require
    // a fresh approach before issuing a pass to the replacement city.
    if(pass && pass.slot===flight.slot && pass.to!==flight.dest.code)return missed(toast);
    const label=kioskSeat(flight.slot,at<0,traveller);
    const tag=matches(flight)?pass.tag:null;
    if(pass?.tag&&!tag)missed(toast);
    cutoff=until;
    pass={slot:flight.slot, number:flight.number, to:flight.dest.code, label, tag};
    if(tag){
      toast(tr('{0}행 {1} / 01번 탑승구 / {2}석 / 수하물표 {3}').replace('{0}',pass.to)
        .replace('{1}',pass.number).replace('{2}',label).replace('{3}',tag));
      return;
    }
    toast(tr('{0}행 {1} / 01번 탑승구 / {2}석 / 짐은 양쪽 끝에서 부치세요.')
      .replace('{0}',pass.to).replace('{1}',pass.number).replace('{2}',label));
  }
  function validate(flight,toast){
    if(!pass || matches(flight))return true;
    // The previous gate can reopen while the passenger is in security.
    // Keep the printed seat and claim receipt for the booked departure.
    if(flight.slot<pass.slot){
      toast(tr('탑승 준비 중'));
      return false;
    }
    // On a slot rollover or live schedule update, only a flight to the
    // same destination can accept this passenger without a new approach.
    if(pass.to!==flight.dest.code){
      missed(toast);
      return false;
    }
    toast(tr(pass.tag?'항공편 변경으로 가방을 돌려받았습니다. 기내에서 빈 좌석을 선택하세요.':'항공편이 변경됐습니다. 기내에서 빈 좌석을 선택하세요.'));
    pass=undefined;
    return true;
  }
  return {scan,validate,reset,missed,
    bagStatus:(tag,now)=>bags.status(tag,now),
    delayBag:(tag,options)=>bags.delay(tag,options),
    moveBag:(tag,options)=>bags.move(tag,options),
    bagNotice:(tag,now)=>bags.notice(tag,now),
    cancelBag:(tag,options)=>bags.cancel(tag,options),
    claimBag:(tag,options)=>bags.claim(tag,options),
    revisitBag:(tag,now)=>bags.revisit(tag,now),
    saveBaggage:()=>bags.exportState(),
    restoreBaggage:saved=>bags.restoreState(saved),
    get pass(){return pass;},get seat(){return pass?.label;},get tag(){return pass?.tag;}};
}
