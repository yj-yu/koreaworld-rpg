// Seat IDs follow the actual cabin, including the different letters in each class.
import {seats,seatNear} from './cabin.js';
const id=seat=>seats.indexOf(seat)+1;
const tr=text=>globalThis.__i18n?.tr?.(text)??text;
const earlier=(time,key,other,who)=>time<other || time===other && String(key)<String(who);

// In the flight room walking players send a seat ID in X (0 when standing)
// and the selection time relative to departure in Z. Do not move the plane
// or the world player to these network coordinates.
export function seatPlan(st,room,run,time,toast){
  const net={room,x:0,y:0,z:0,yaw:0}, occupied=new Map();
  let mine=null,ground;
  function take(seat){
    mine=seat;net.x=id(seat);
    net.z=Math.round(Math.min(5000,Math.max(-120,time.now()/1000-run.at))*100)/100;
    ground?.place(seat);
    return seat;
  }
  function release(){
    if(mine)ground?.place(null,mine);
    mine=null;net.x=net.z=0;
  }
  function nearest(x,z){
    return take(seatNear(x,z,60,s=>!occupied.has(s)));
  }
  function refresh(){
    occupied.clear();
    const crew=st.airCrew;
    crew?.passengers?.(room,(e,index,stamp)=>{
      const seat=seats[index-1];
      if(!seat||!Number.isFinite(stamp))return;
      const prev=occupied.get(seat);
      if(!prev||earlier(stamp,e.id,prev.stamp,prev.peer.id))occupied.set(seat,{peer:e,stamp});
    });
    const rival=mine&&occupied.get(mine);
    if(!rival)return;
    if(!earlier(rival.stamp,rival.peer.id,net.z,crew.id)){occupied.delete(mine);return;}
    if(ground)release();
    else nearest(mine.x,mine.z);
    toast?.(tr('다른 승객이 먼저 앉았습니다.')+(mine?' '+mine.label:''));
  }
  const plan={
    net,refresh,release,nearest,
    get mine(){return mine;},
    dock(place){ground=place;},
    depart(spot){
      ground?.dispose();ground=null;
      refresh();
      if(spot&&!mine)nearest(spot.x,spot.z);
    },
    busy(seat){return occupied.has(seat);},
    choose(seat){
      refresh();
      if(!seat||!id(seat)||occupied.has(seat)){
        toast?.(tr('이미 사용 중인 좌석입니다.'));
        return false;
      }
      take(seat);return true;
    },
    peer(e){
      const seat=seats[(e.flight?e.attitude?.seat:e.tx)-1];
      if(occupied.get(seat)?.peer!==e)return;
      return ground?{...seat,world:ground.position(seat)}:seat;
    },
    close(){ground?.dispose();ground=null;occupied.clear();release();}
  };
  return plan;
}

// Both on the ground and in flight, E uses the closest free seat in
// arm's reach. Looking across the aisle selects the opposite half row.
// Only the other seats beside it are offered as direct click/touch targets.
export function targetSeat(x,z,yaw,plan){
  const side=Math.sin(yaw);
  // Round out tiny projection errors at the aisle centre in parked aircraft.
  const px=Math.abs(side)>.42?Math.sign(side)*.32:(Math.abs(x)<.001?0:x);
  const near=seatNear(px,z,.95);
  if(!near||!plan?.busy(near))return near;
  return seatNear(px,z,1.5,s=>s.row===near.row&&s.side===near.side&&!plan.busy(s))||near;
}

export function cabinPrompt(act,plan){
  if(typeof document==='undefined'||!document.body?.append)return;
  const box=document.createElement('div');
  box.id='air-prompt';
  box.style.cssText='position:fixed;left:50%;transform:translateX(-50%);z-index:30;white-space:nowrap';
  box.hidden=true;
  document.body.append(box);
  let last='',row,choices=[];
  function button(label,seat,disabled=false){
    const b=document.createElement('button');
    b.type='button';b.className='glass';b.textContent=label;b.disabled=disabled;
    b.style.cssText='min-height:44px;min-width:44px;padding:7px 10px;border-radius:22px;color:#fff;font:600 14px system-ui,sans-serif;margin:0 2px;cursor:pointer';
    if(disabled)b.style.opacity='.55';
    b.onclick=e=>{e.stopPropagation();b.blur();act(seat);};
    box.append(b);
  }
  return {
    offer(text,up,near){
      const touch=document.body.classList.contains('mb-touch');
      const key=touch?'':'E  ';
      if(row!==near){
        row=near;
        choices=near?seats.filter(s=>s.row===near.row&&s.side===near.side).sort((a,b)=>b.x-a.x):[];
      }
      const tag=[text,up,key,near?.label,...choices.map(s=>plan?.busy(s))].join('/');
      if(tag===last)return;
      last=tag;box.hidden=!text;box.replaceChildren();
      box.style.bottom='calc('+(up?160:84)+'px + env(safe-area-inset-bottom,0px))';
      if(!text)return;
      if(!near){button(key+tr(text));return;}
      for(const seat of choices){
        const busy=plan?.busy(seat);
        const label=busy?seat.label+' ×':seat===near?key+seat.label+' '+tr(text):seat.label;
        button(label,seat,busy);
      }
    },
    dispose(){box.remove();}
  };
}
