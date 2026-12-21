// An HTTP Date is quantized to a whole second. Intersect samples straddling
// the tick, then advance on monotonic time, independent of OS clock changes.
export function serviceClock() {
  let offset, next=0, busy=false;
  const now=()=>offset==null ? Date.now() : performance.now()+offset;
  async function sync() {
    if (busy || typeof location==='undefined' || !/^https?:$/.test(location.protocol) || performance.now()<next) return;
    busy=true;
    let lo=-Infinity,hi=Infinity;
    try {
      for(let i=0;i<5;i++) {
        const start=performance.now();
        const res=await fetch(new URL('data/subway-meta.json',document.baseURI),{
          method:'HEAD',cache:'no-store',signal:AbortSignal.timeout(2500)});
        const end=performance.now(), date=Date.parse(res.headers.get('date'));
        if(!res.ok || !Number.isFinite(date) || Number(res.headers.get('age'))>0) break;
        lo=Math.max(lo,date-end);
        hi=Math.min(hi,date+1000-start);
        if(hi-lo<260) break;
        if(i<4) await new Promise(resolve=>setTimeout(resolve,190));
      }
      if(hi>=lo && hi-lo<1300) offset=(hi+lo)/2;
    } catch { /* Offline play continues from the last good sample. */ }
    finally { busy=false; next=performance.now()+300000; }
  }
  return {now,sync};
}
