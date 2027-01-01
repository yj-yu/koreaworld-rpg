// The southernmost occupied 250 m cell in each 16 km strip, rounded
// outwards to kilometres. The exact island and border test is only loaded
// close to this envelope, on a jump or while travelling overland.
const edge = [246,234,206,58,39,12,12,12,18,21,22,19,30,21,23,47,70,82,81,82,81,82,82,94,281,289,308,320,332,351,353,362,472,496,508,517,521];
export const possible = (x,z) => z < -11000 && -z >= edge[Math.floor((x+256000)/16000)]*1000;

const crossingModule = () => import(/* @vite-ignore */ new URL('app-ext/crossing.js', document.baseURI).href);

// A saved position may need the exact frontier before the start screen opens.
// Fetch the boundary only. Travel still owns admission and all terrain.
export function firstBoundary(x, z, load = crossingModule) {
  if (possible(x, z)) return load().then(m => m.warmBoundary()).catch(() => {});
}

export function regionTravel(streamer, pause, toast, load = crossingModule, wait=15000) {
  let gate, busy=false;
  function needed(x,z,moving) {
    return busy || (gate ? gate.needed(x,z,moving) : possible(x,z));
  }
  async function travel(x,z,spawn) {
    if (busy) return false;
    busy=true;
    try {
      // The world stands still while busy. A request that never answers must
      // give it back, like one that fails.
      let timer;
      const late=new Promise((_,fail)=>{timer=setTimeout(()=>fail(Error('no answer')),wait);});
      try { gate ||= await Promise.race([load().then(m=>m.crossing(streamer,pause,possible)),late]); }
      finally { clearTimeout(timer); }
      return await gate.travel(x,z,spawn);
    } catch(e) {
      console.warn('Travel',e);
      toast('지도를 불러오지 못했습니다. 연결을 확인하고 다시 시도해 주세요.',true);
      return false;
    } finally { busy=false; }
  }
  return { needed, travel, get busy() { return busy; } };
}
