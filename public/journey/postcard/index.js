import { journey, roadBook } from './road.js';
import { mountRoad, roadStyle, roadArt } from './screen.js';

// The phone samples once a second even when closed. Keep no panel references
// and leave the single trail tracker available for a concurrent walk.
export function createArrival(game){
  let lastJump, airborne=false, blockedAt;
  function sample(){
    const st=game?.st, p=st?.pos;
    if(!p)return false;
    const jump=st.tpFrom;
    if(jump && jump!==lastJump){
      lastJump=jump;
      // main.js writes target world coordinates at offsets 4 and 5.
      blockedAt=jump[3]==='search'||jump[3]==='travel'
        ? {x:jump[4]??p.x,z:jump[5]??p.z} : undefined;
    }
    if(st.mode==='fly'||st.airRide){
      airborne=true;
      return false;
    }
    if(airborne){
      airborne=false;
      blockedAt={x:p.x,z:p.z};
    }
    if(game.traffic?.busTrip||st.busRide){
      blockedAt=undefined;
      return false;
    }
    if(blockedAt && Math.hypot(p.x-blockedAt.x,p.z-blockedAt.z)>=30)blockedAt=undefined;
    return !blockedAt;
  }
  return {sample};
}

// Rail entrances from rail-data.js and rail-points.js. Market areas from
// rural/places.js, piers from islands/piers.js, lookout from world-static.json.
export function mount(root,ctx){
  // Existing rail entrances, rural market areas, ferry piers and the Haenam lookout.
  const book=roadBook();
  const points={
    ...book.points,
    dae:[36.32247,127.40329], ik:[35.940368,126.946686],
    jeon:[35.83075,127.141], gw:[35.13726,126.791093],
    mok:[34.782533,126.384088], salt:[34.715696,125.936498],
    hae:[34.573,126.599], end:[34.2948806,126.525085]
  };
  const owner=ctx.active();
  const english=ctx.t('지역 여행')!=='지역 여행';
  const key='seoulworld-rpg.postcard.v1.'+encodeURIComponent(owner);
  let live=true;
  const current=()=>live&&ctx.current()&&ctx.active()===owner;
  function atStop(id){
    const p=ctx.position();
    if(!current()||ctx.arrival?.sample()===false||ctx.mode()!=='foot'||!p)return false;
    const [lat,lon]=points[id];
    return Math.hypot((p.lat-lat)*111000,(p.lon-lon)*111000*Math.cos(lat*Math.PI/180))<=250;
  }
  let raw,game;
  try{
    if(!owner||typeof owner!=='string')throw Error('actor');
    raw=globalThis.localStorage.getItem(key);
    if(raw&&raw.length>8192)throw Error('oversize');
    game=journey(book,raw===null?[]:JSON.parse(raw));
  }catch{
    root.textContent=english?'Cannot read this travel log. No changes made.':'여행 기록을 읽을 수 없어 변경하지 않았습니다.';
    return;
  }
  const style=document.createElement('style');
  style.textContent=roadStyle;
  const panel=document.createElement('div');
  root.replaceChildren(style,panel);
  const clear=mountRoad(panel,{
    book,game,current,atStop,en:english,art:roadArt,
    guide:(id,name)=>ctx.navigate(...points[id],name),
    commit(next,state,from){
      function write(){
        if(!current()||next.length&&!next.at(-1).startsWith('start:')&&!atStop(from))return false;
        try{
          const storage=globalThis.localStorage;
          if(storage.getItem(key)!==raw)return false;
          const encoded=JSON.stringify(next);
          storage.setItem(key,encoded);
          raw=encoded;
          return true;
        }catch{return false;}
      }
      const locks=globalThis.navigator?.locks;
      return locks?.request?locks.request(key,write):write();
    }
  });
  return ()=>{live=false;clear();root.replaceChildren()};
}