// A compact run table of 250 m destination cells. This contains no world
// tiles. Match the first sample of every row to the previous row by index.
export function boundary(buffer) {
  const v = new DataView(buffer);
  if (v.getUint32(0,true) !== 0x3142504b) throw Error('Invalid KPB1');
  const x0=v.getInt32(4,true), z0=v.getInt32(8,true);
  const h=v.getUint16(14,true)*8, offsets=new Uint16Array(h+1);
  const edges=new Int16Array(buffer,16+2*h);
  for (let j=0;j<h;j++) {
    const n=v.getUint16(16+2*j,true), a=offsets[j];
    offsets[j+1]=a+n;
    if (j) for(let i=0;i<n && offsets[j-1]+i<a;i++) edges[a+i]+=edges[offsets[j-1]+i];
  }
  if (offsets[h] !== edges.length) throw Error('Truncated KPB1');
  // A margin is used only when walking back, to avoid thrashing at the edge.
  return (x,z,margin=0) => {
    const col=(x-x0)/250, row=(z-z0)/250;
    for(let j=Math.max(0,Math.floor(row-margin));j<h && j<=row+margin;j++) {
      for(let i=offsets[j];i<offsets[j+1];i+=2) {
        if(edges[i]>col+margin) break;
        if(edges[i+1]>col-margin) return true;
      }
    }
    return false;
  };
}
export async function locate() {
  const r=await fetch('data/frontier.bin');
  if(!r.ok)throw Error('Crossing data '+r.status);
  const body=r.body.pipeThrough(new DecompressionStream('deflate-raw'));
  return boundary(await new Response(body).arrayBuffer());
}

// Only the first crossing can take a prefetched lookup. Never keep a failed
// or hung request for a retry after travel gives control back to the player.
let early;
export function warmBoundary() {
  if (!early) {
    const p = early = locate();
    p.catch(() => { if (early === p) early = null; });
  }
}
function firstLookup() {
  const saved = early;
  early = null;
  return saved || locate();
}

const style=`
#crossing{box-sizing:border-box;max-width:min(374px,calc(100vw - 32px));width:100%;max-height:calc(100dvh - 28px);position:fixed;margin:auto;padding:24px 22px 20px;overflow:auto;background:#14232e;color:#f9fbfd;border:1px solid #50616d;border-radius:19px;box-shadow:0 16px 70px #0009;font:500 15px/1.56 system-ui,sans-serif;word-break:keep-all}
#crossing::backdrop{background:#061018a6}
#crossing span{display:flex;align-items:center;gap:7px;color:#ffca74;font-size:13px;font-weight:750}
#crossing h2{color:inherit;text-wrap:balance;margin:10px 0 8px;font:760 21px/1.37 system-ui,sans-serif}
#crossing p{color:#c4d3df;margin:0;text-wrap:pretty}
#crossing footer{margin-top:22px;display:flex;gap:9px}
#crossing button{flex:1;min-width:0;color:#f3f7fc;background:#2d414e;border:0;box-shadow:none;border-radius:11px;min-height:46px;cursor:pointer;font:bold 16px system-ui,sans-serif}
#crossing button:last-child{background:#ffd08a;color:#24221d;flex:1.32}
#crossing button:active{filter:brightness(.86)}
#crossing button:focus-visible{outline:2px solid white;outline-offset:2px}
#crossing [hidden]{display:none}
#crossing progress{width:100%;display:block;accent-color:#ffd08a;height:6px;margin:18px 0 2px}
@media(max-height:370px){#crossing{padding:14px 17px}#crossing h2{font-size:18px;margin:5px 0}#crossing footer{margin-top:12px}}
`;
const tr=s=>globalThis.__i18n?.tr(s) || s;
export function confirmCrossing(load) {
  return new Promise(resolve=>{
    const d=document.createElement('dialog');
    d.id='crossing';
    d.setAttribute('aria-labelledby','crossing-title');
    d.setAttribute('aria-describedby','crossing-details');
    d.innerHTML='<style>'+style+'</style><span><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M8.5 3a1.7 1.7 0 0 1 3 0l7 12a1.7 1.7 0 0 1-1.5 2.5H3A1.7 1.7 0 0 1 1.5 15zM10 7v4m0 3v.1"/></svg></span><h2 id="crossing-title"></h2><p id="crossing-details" role="status"></p><progress hidden></progress><footer><button autofocus></button><button></button></footer>';
    const [cancel,go]=d.querySelectorAll('button'), message=d.querySelector('p');
    const bar=d.querySelector('progress'), actions=d.querySelector('footer');
    d.querySelector('span').append(tr('지역 이동 안내'));
    d.querySelector('h2').textContent=tr('휴전선을 넘어 북한으로 이동하시겠습니까?');
    message.textContent=tr('넘어가면 북한 지도와 주변 지형을 불러옵니다. 취소하면 지금 위치에 머뭅니다.');
    cancel.textContent=tr('취소');
    go.textContent=tr('넘어가기');
    function done(ok) {
      d.close();
      d.remove();
      resolve(ok);
    }
    cancel.onclick=()=>done(false);
    d.oncancel=e=>{e.preventDefault(); if(!actions.hidden)done(false);};
    d.onkeydown=e=>e.stopPropagation();
    go.onclick=async()=>{
      if(actions.hidden)return;
      actions.hidden=true;
      bar.hidden=false;
      // The world stands still behind this window. A request that never
      // answers must leave a way back.
      const slow=setTimeout(()=>{
        go.hidden=true;
        actions.hidden=false;
        cancel.focus();
      },12000);
      message.textContent=tr('북한 지도와 주변 지형을 불러오는 중입니다.');
      try { await load(); if(d.open)done(true); }
      catch(e) {
        if(!d.open)return;
        console.warn('Crossing',e);
        go.hidden=false;
        bar.hidden=true;
        actions.hidden=false;
        message.textContent=tr('지도를 불러오지 못했습니다. 연결을 확인하고 다시 시도해 주세요.');
        go.textContent=tr('다시 시도');
        cancel.focus();
      } finally { clearTimeout(slow); }
    };
    if(document.pointerLockElement)document.exitPointerLock();
    document.body.append(d);
    d.showModal();
  });
}

// Resolve the exact frontier once, only after the player reaches its
// coarse envelope. A declined crossing leaves both the world and its
// provider untouched. Warm-up failures must release a partial world.
export async function crossing(streamer, pause, possible, prompt=confirmCrossing, lookup=firstLookup) {
  const inside = await lookup();
  let turn=0;
  function needed(x,z,moving) {
    // A small margin lets someone circle an island or walk out onto a pier.
    if (streamer.korea?.north) return z>-130000 && !inside(x,z,moving ? 3 : 0);
    return possible(x,z) && inside(x,z);
  }
  async function travel(x,z,spawn) {
    if (streamer.korea?.north) {
      streamer.korea.disableNorth();
      return true;
    }
    if (!inside(x,z)) return true;
    const mine=++turn;
    let live=true;
    const check=()=>{ if(!live)throw Error('called off'); };
    async function enter() {
      const kr = await streamer.enableKorea();
      check();
      await kr.enableNorth();
      try {
        check();
        await kr.north.warm(x,z);
        check();
        await streamer.ensureInitial(x,z);
      } catch (e) {
        if(mine===turn)kr.disableNorth();
        throw e;
      }
    }
    if (spawn) { await enter(); return true; }
    pause();
    const ok=await prompt(enter);
    live=false;
    if(!ok && streamer.korea?.north)streamer.korea.disableNorth();
    return ok;
  }
  return { needed, travel };
}
