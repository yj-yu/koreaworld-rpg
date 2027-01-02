import {el,button} from '../dom.js';
import {frames,cols,rows,edit,reel,ticket,unroll} from './drum.js';
import {stage,paints} from './cutouts.js';

const cast=[['종이 물고기','Paper fish'],['노란 별','Golden star'],['분홍 연','Pink kite']];
const samples=[['뛰어오르기','Leap'],['서로의 궤도','Orbits'],['스쳐 가기','Passing by']];
const indices=Array.from({length:frames},(_,i)=>i);
const keyMap={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};

export function mount({root,t,restore,save,tools,notify}) {
  let film=unroll(restore?.code)??reel();
  let index=indices.includes(restore?.index)?restore.index:0;
  let active=[0,1,2].includes(restore?.active)?restore.active:0;
  let onion=true;
  let timer;
  const undoPile=[];
  const redoPile=[];
  el(root,'style','',`
    #kw-light .drum-view canvas {display:block;width:100%;touch-action:manipulation;border-radius:12px;cursor:crosshair}
    #kw-light .drum-strip {display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;margin:12px 0}
    #kw-light .drum-strip button {padding:4px;min-width:0;font-size:14px}
    #kw-light .drum-strip [aria-current=true] {color:#ffcd7e;border:2px solid #ffcd7e}
    #kw-light .drum-strip canvas {width:100%;display:block}
    #kw-light .drum-maker .row {margin:10px 0}
    #kw-light .drum-maker button[aria-pressed=true] {border-color:#83f0dc;background:#10484b}
    #kw-light .drum-maker summary {cursor:pointer;margin:14px 0}
    #kw-light .drum-maker select {flex:none}
  `);
  el(root,'p','muted',t(['종이 조각을 고르고 무대 위를 눌러 옮겨 보세요. 방향키로도 움직일 수 있어요.',
    'Choose a paper cutout and tap the stage to move it. Arrow keys work too.']));
  const wrap=el(root,'div','lw-columns drum-maker');
  const left=el(wrap,'section');
  const view=el(left,'div','drum-view');
  const canvas=el(view,'canvas');
  canvas.width=1200;
  canvas.height=800;
  canvas.tabIndex=0;
  canvas.setAttribute('role','group');
  const readout=el(left,'p');
  const nav=el(left,'div','row');
  const play=button(nav,'',()=>timer?pause():animate(),'primary');
  button(nav,t(['이전 장','Previous frame']),()=>seek(index-1));
  button(nav,t(['다음 장','Next frame']),()=>seek(index+1));
  const rate=el(nav,'select');
  rate.setAttribute('aria-label',t(['재생 속도','Playback speed']));
  for(const n of [1,2,4,6]) el(rate,'option','',n+' fps').value=String(n);
  rate.value='4';
  rate.onchange=()=>{if(timer) animate()};
  const strip=el(left,'div','drum-strip');
  const cells=indices.map(i=>{
    const b=button(strip,'',()=>seek(i));
    b.setAttribute('aria-label',t(['필름 칸','Film frame'])+' '+(i+1));
    const thumb=el(b,'canvas');
    thumb.width=180;thumb.height=120;
    el(b,'span','',String(i+1));
    return {b,thumb};
  });
  const panel=el(wrap,'section','panel');
  const toolsRow=el(panel,'div','row');
  const actors=cast.map((pair,i)=>{
    const b=button(toolsRow,t(pair),()=>{
      pause();
      active=i;
      refresh();
    });
    b.style.color=paints[i];
    return b;
  });
  const controls=el(panel,'div','row');
  const rotate=button(controls,t(['45도 돌리기','Rotate 45°']),()=>action({kind:'rotate'}));
  button(controls,t(['다음 장에 복사','Copy to next']),()=>{
    action({kind:'repeat'});
    seek(index+1);
  });
  const ghost=button(controls,t(['앞뒤 장 겹쳐 보기','Show adjacent frames']),()=>{
    pause();
    onion=!onion;
    refresh();
  });
  const group=el(panel,'div','row');
  const label=el(group,'label','',t(['끝 장','End frame']));
  const end=el(group,'select');
  end.id=label.htmlFor='drum-end';
  for(const i of indices) el(end,'option','',String(i+1)).value=String(i);
  end.value=String((index+6)%frames);
  const fill=button(group,t(['사이 장 채우기','Fill in between']),()=>{
    action({kind:'fill',end:Number(end.value)});
  });
  end.onchange=()=>{pause();refresh()};
  el(panel,'p','muted',t(['현재 장부터 고른 끝 장까지 이 조각의 중간 위치와 각도를 채웁니다. 열두 번째 다음은 첫 장이에요.',
    'Interpolate this cutout between the current frame and the end frame. Frame one follows frame twelve.']));
  const commands=el(panel,'div','row');
  button(commands,t(['이 조각의 좌우 반전','Mirror this cutout']),()=>action({kind:'mirror'}));
  button(commands,t(['필름 거꾸로','Reverse film']),()=>action({kind:'reverse'}));
  const history=el(panel,'div','row');
  const undo=button(history,t(['필름 편집 취소','Undo film edit']),()=>pop(undoPile,redoPile));
  const redo=button(history,t(['필름 편집 복구','Redo film edit']),()=>pop(redoPile,undoPile));
  const details=el(panel,'details');
  el(details,'summary','',t(['다른 예시로 바꾸기','Replace with a sample']));
  const presets=el(details,'div','row');
  samples.forEach((pair,i)=>button(presets,t(pair),()=>commit(reel(i))));
  const share=el(panel,'div','lw-share');
  el(share,'label','',t(['회전 그림통 코드','Drum animation code'])).htmlFor='drum-code';
  const code=el(share,'input');
  code.id='drum-code';
  code.maxLength=96;
  code.spellcheck=false;
  const buttons=el(share,'div','row');
  button(buttons,t(['코드 선택','Select code']),()=>{pause();code.focus();code.select()});
  button(buttons,t(['필름 불러오기','Load film']),()=>{
    const copy=unroll(code.value);
    if(!copy) return notify(t(['그림통 코드를 확인하세요.','Check the drum code.']));
    commit(copy);
  });
  function pause() {
    clearInterval(timer);
    timer=null;
    play.textContent=t(['그림통 재생','Play reel']);
    play.setAttribute('aria-pressed','false');
    refresh();
  }
  function animate() {
    clearInterval(timer);
    timer=setInterval(()=>{
      index=(index+1)%frames;
      refresh();
    },1000/Number(rate.value));
    play.textContent=t(['재생 멈추기','Pause preview']);
    play.setAttribute('aria-pressed','true');
    refresh();
  }
  function seek(i) {
    index=(i+frames)%frames;
    pause();
  }
  function remember() {
    code.value=ticket(film);
    save({code:code.value,active,index});
  }
  function pop(from,to) {
    if(!from.length) return;
    to.push({film,index,active});
    ({film,index,active}=from.pop());
    pause();
    remember();
  }
  function commit(next) {
    pause();
    if(next===film) return;
    undoPile.push({film,index,active});
    if(undoPile.length>48) undoPile.shift();
    redoPile.length=0;
    film=next;
    remember();
    refresh();
  }
  function action(op) {
    commit(edit(film,index,active,op));
  }
  function shift(dx,dy) {
    const p=film[index][active];
    action({kind:'place',x:p.x+dx,y:p.y+dy});
  }
  canvas.onclick=e=>{
    const r=canvas.getBoundingClientRect();
    action({kind:'place',x:Math.floor(cols*(e.clientX-r.left)/r.width),
      y:Math.floor(rows*(e.clientY-r.top)/r.height)});
  };
  canvas.onkeydown=e=>{
    if(Object.hasOwn(keyMap,e.key)) {
      e.preventDefault();
      shift(...keyMap[e.key]);
    }
  };
  let previous;
  function refresh() {
    const p=film[index][active];
    readout.textContent=(index+1)+' / '+frames+', '+t(cast[active])+' ('+(p.x+1)+', '+(p.y+1)+') '+p.a*45+'°';
    canvas.setAttribute('aria-label',readout.textContent);
    stage(canvas,film,index,active,onion,!timer);
    cells.forEach(({b,thumb},i)=>{
      b.setAttribute('aria-current',String(i===index));
      if(previous!==film) stage(thumb,film,i,2,false,false);
    });
    previous=film;
    actors.forEach((b,i)=>b.setAttribute('aria-pressed',String(active===i)));
    ghost.setAttribute('aria-pressed',String(onion));
    undo.disabled=!undoPile.length;
    redo.disabled=!redoPile.length;
    fill.disabled=(Number(end.value)-index+frames)%frames<2;
  }
  function hidden() {
    if(document.hidden) pause();
  }
  document.addEventListener('visibilitychange',hidden);
  tools.step=()=>rotate.click();
  code.value=ticket(film);
  pause();
  return ()=>{
    clearInterval(timer);
    document.removeEventListener('visibilitychange',hidden);
  };
}
