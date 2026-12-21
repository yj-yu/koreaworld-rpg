import { features } from '../world/portrait.mjs';
import { portraitFile,readPortrait,portraitLimit } from '../world/portrait-file.mjs';
import { viewer } from './view.mjs';

const $=id=>document.getElementById(id);
const data=JSON.parse($('wardrobe').textContent);
$('wardrobe').remove();
const {entries,icons}=data;
const editable=typeof window.savePortrait==='function';
let language=data.lang==='ko'?0:1, view, active=0, group=0, lighting=0, camera=0;
let current=data.sculpt, original={...current}, comparing=false, busy=false;
let past=[],future=[],start,settle,notify,writing=false;
let ready=false;
const tr=(ko,en)=>language?en:ko;
const tabs=[
  ['윤곽','Shape',0,6],['눈','Eyes',6,16],['코','Nose',16,21],
  ['입','Lips',21,26],['메이크업','Makeup',26,32]
];
const lights=[['자연광','Daylight'],['노을','Sunset'],['야간','Night']];
const shots=[['얼굴','Face'],['상반신','Bust'],['전신','Full']];
const styles=[
  ['기본','Original',{}],
  ['맑은 인상','Fresh',{eye:.26,arch:-.34,liner:-.25,fullness:.22,flush:.45,tint:.3,smile:.32,chin:-.21,iris:.23,underEye:.42,lipRatio:-.22,noseAngle:.31}],
  ['선명한 인상','Defined',{jaw:-.44,malar:.5,arch:.6,tilt:.54,gap:-.25,fold:.45,bridge:.35,liner:.67,lip:.24,tint:.54,chinDepth:.26,contour:.39,cupid:.35}],
  ['차분한 인상','Calm',{jaw:.32,gap:.27,eye:-.36,brow:-.44,arch:-.4,fold:.32,smile:-.47,lip:.32,tip:.21,browWeight:.26,irisShade:-.38}],
  ['햇살과 주근깨','Sun-kissed',{chin:.27,eye:.19,mouth:.35,tilt:-.2,freckles:.84,flush:.65,alar:.25,iris:-.12,smile:.54,warmth:.44,irisShade:.52}]
];
Object.assign(icons,{
  undo:'M4 4v7h7M4 11a8 8 0 1 1 2 7',redo:'M20 4v7h-7m7 0a8 8 0 1 0-2 7',
  reset:'M4 5v6h6M4 11a8 8 0 1 1 2 7M12 8v5l3 2',
  prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
  load:'M12 3v13M7 11l5 5 5-5M4 16v4h16v-4',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5',
  sunset:'M2 18h20M4 21h16M6 15a6 6 0 0 1 12 0M12 3v3M4 7l2 2M20 7l-2 2',
  center:'M3 8V3h5M16 3h5v5M21 16v5h-5m-8 0H3v-5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  split:'M12 2v20M9 5H4v14h5m6-14h5v14h-5',
  orbit:'M7 15a11 5 0 1 1 10 0M3 11l4 4-4 3M11 8h2M12 7v2',
  check:'M4 12l5 5L20 6',down:'M6 9l6 6 6-6'
});
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[name]+'"/></svg>';
const button=(id,path,label,only=false)=>`<button id="${id}" type="button" title="${label}" aria-label="${label}">${path?icon(path):''}${only?'':'<span>'+label+'</span>'}</button>`;
const title=()=>tr('캐릭터 스튜디오','Character Studio');
document.body.insertAdjacentHTML('beforeend',`
<main>
  <section id="stage">
    <div id="wash"></div>
    <canvas id="model" tabindex="0"></canvas>
    <header><div class="identity"><strong>KO-OP</strong><span id="brand"></span></div>
      <div class="compact" id="options"></div></header>
    <div id="outfit"></div>
    <div id="message" role="status" aria-live="polite"></div>
    <div id="camera"></div>
  </section>
  <section id="tools">
    <div id="heading"></div>
    <div id="looks"></div>
    <div role="group" id="tabs"></div>
    <div id="controls"></div>
    <footer><div id="save"></div><small id="hint"></small></footer>
  </section>
</main>
<input type="file" id="input" accept=".json,application/json" hidden>
`);
function message(text,persist=false) {
  clearTimeout(notify);
  $('message').textContent=text;
  if (!persist) notify=setTimeout(()=>{$('message').textContent='';},2600);
}
function history() {
  $('undo').disabled=!past.length;
  $('redo').disabled=!future.length;
  $('reset').disabled=!Object.keys(current).length;
  $('compare').setAttribute('aria-pressed',String(comparing));
  const action=comparing?tr('편집 보기','Show edits'):tr('원본 비교','Compare');
  $('compare').querySelector('span').textContent=action;
  $('compare').setAttribute('aria-label',action);
  $('compare').title=action;
  const selects=styles.findIndex(([,__,s])=>features.every(([k])=>(current[k]||0)===(s[k]||0)));
  $('style').value=String(selects);
}
function controls() {
  const [, ,first,last]=tabs[group];
  $('tabs').innerHTML=tabs.map((a,i)=>`<button aria-pressed="${group===i}" data-group="${i}">${a[language]}</button>`).join('');
  $('controls').classList.toggle('many',last-first>5);
  $('controls').innerHTML=features.slice(first,last).map(([key,ko,en])=>`
    <div class="field">
      <label for="${key}">${tr(ko,en)}</label>
      <button type="button" class="zero" data-reset="${key}" aria-label="${tr(ko+' 초기화','Reset '+en)}" title="${tr('이 항목 초기화','Reset this value')}"></button>
      <input id="${key}" type="range" min="${key==='freckles'?0:-100}" max="100" step="1">
    </div>`).join('');
  $('controls').scrollTop=0;
  positions();
}
function positions() {
  for (const el of $('controls').querySelectorAll('input')) {
    const v=Math.round((current[el.id]??0)*100);
    el.value=String(v);
    el.setAttribute('aria-valuetext',String(v));
    el.previousElementSibling.textContent=(v>0?'+':'')+v;
    el.previousElementSibling.classList.toggle('changed',v!==0);
    const base=el.min==='0'?0:50;
    el.style.setProperty('--a',Math.min(base,base+v*(base?.5:1))+'%');
    el.style.setProperty('--b',Math.max(base,base+v*(base?.5:1))+'%');
  }
  history();
}
function redraw(moving=false) {
  clearTimeout(settle);
  const values=comparing?original:current;
  view?.sculpt(values,moving?'draft':'full');
  settle=moving?setTimeout(()=>{
    settle=undefined;
    view?.sculpt(comparing?original:current);
  },155):undefined;
}
function log(before) {
  if (portraitFile(before)===portraitFile(current)) return;
  past.push(before);
  if (past.length>96) past.shift();
  future=[];
}
function edit(next,remember=true) {
  if (!busy) message('');
  const before=current;
  comparing=false;
  current=next;
  if (remember) log(before);
  positions();redraw();
}
function go(undo) {
  const [from,to]=undo?[past,future]:[future,past];
  if (busy || !from.length) return;
  to.push(current);edit(from.pop(),false);
}
function cameraControls() {
  $('camera').innerHTML=`<div class="framing">${shots.map((name,i)=>`<button data-shot="${i}" aria-pressed="${camera===i}">${name[language]}</button>`).join('')}</div>`+
    button('front','center',tr('정면 보기','Front view'),true)+button('compare','split',tr('원본 비교','Compare'));
  $('front').onclick=()=>{view?.front();message(tr('정면 보기','Front view'));};
  $('compare').onclick=()=>{
    comparing=!comparing;history();redraw();
    message(comparing?tr('편집 전','Before edits'):tr('편집한 얼굴','Your edits'));
  };
}
function sky() {
  $('stage').dataset.light=lighting;
  const name=lights[lighting][language];
  $('light').innerHTML=icon(['sun','sunset','moon'][lighting])+'<span>'+name+'</span>';
  $('light').title=tr('조명 바꾸기','Change lighting')+' ('+name+')';
  $('light').setAttribute('aria-label',$('light').title);
  view?.light(lighting);
}
function names() {
  $('outfit').innerHTML=button('prev','prev',tr('이전 코디','Previous outfit'),true)+
    `<div><small>${tr('코디','Outfit')} &nbsp; ${String(active+1).padStart(2,'0')} / ${entries.length}</small><strong>${entries[active].label[language]}</strong></div>`+
    button('next','next',tr('다음 코디','Next outfit'),true);
  $('prev').disabled=$('next').disabled=busy;
  $('prev').onclick=()=>wear(-1);
  $('next').onclick=()=>wear(1);
  if (entries.length===1) {
    $('outfit').innerHTML='<strong>'+entries[active].label[language]+'</strong>';
  }
}
function lock() {
  for (const id of ['prev','next','light','picture','commit']) {
    const el=$(id);
    if (el) el.disabled=busy || !ready || (writing && id==='commit');
  }
  $('camera').inert=$('tools').inert=busy || !ready;
  $('stage').setAttribute('aria-busy',String(busy));
  $('model').tabIndex=busy || !ready?-1:0;
}
async function wear(step) {
  if (busy || !view) return;
  busy=true;
  const previous=active;
  active=(active+step+entries.length)%entries.length;
  names();
  lock();
  message(tr('코디 불러오는 중','Fitting outfit'),true);
  try {
    await view.wear(entries[active],comparing?original:current);
    ready=true;
    message('');
  } catch (e) {
    active=previous;names();
    console.error(e);
    message(tr('3D 코디를 열지 못했습니다.','Could not load this 3D outfit.'),true);
  } finally {
    busy=false;lock();
  }
}
function download(name,blob) {
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function save() {
  if (writing || busy || !ready) return;
  const snapshot={...current};
  if (editable) {
    writing=true;lock();
    try {
      const changed=await window.savePortrait(snapshot);
      original=snapshot;comparing=false;redraw();history();
      // A slow graphics driver can stall a frame longer than the toast.
      // Keep the receipt until another action. Edits made while writing
      // belong to the next save, never to the snapshot we just committed.
      const pending=portraitFile(current)!==portraitFile(snapshot);
      const receipt=changed?tr('현재 인물에 저장했습니다.','Saved to the current character.'):
        tr('변경 사항이 없습니다.','No changes to save.');
      message(pending?tr('이후 수정한 내용은 아직 저장되지 않았습니다.','Newer edits are still unsaved.'):receipt,true);
    } catch {
      message(tr('저장되지 않았습니다. 저장 칸을 확인하고 다시 여세요.','Not saved. Check the slot and reopen the studio.'),true);
    } finally {writing=false;lock();}
  } else {
    download('KO-OP-portrait.json',new Blob([portraitFile(snapshot)],{type:'application/json'}));
    message(tr('얼굴 설정 파일을 내보냈습니다.','Face preset exported.'));
  }
}
function picture() {
  if (!view) return;
  // A photo taken while the slider is still settling gets the final rig.
  if (settle!==undefined) redraw();
  view.render();
  const c=$('model'),shot=document.createElement('canvas');
  shot.width=c.width;shot.height=c.height;
  const ctx=shot.getContext('2d'),g=ctx.createLinearGradient(0,0,shot.width,shot.height);
  const stops=[['#c5c1b7','#697477'],['#f0bea6','#845f59'],['#716b88','#344057']][lighting];
  g.addColorStop(0,stops[0]);g.addColorStop(1,stops[1]);
  ctx.fillStyle=g;ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(c,0,0);
  shot.toBlob(blob=>{
    if (!blob) return message(tr('사진을 저장하지 못했습니다.','Could not save photo.'));
    download('KO-OP-portrait.png',blob);message(tr('사진을 내보냈습니다.','Photo exported.'));
  });
}
function build() {
  document.documentElement.lang=language?'en':'ko';
  document.title='KO-OP | '+title();
  $('brand').textContent=title();
  $('stage').setAttribute('aria-label',title());
  $('model').setAttribute('aria-label',tr('3D 인물. 드래그 또는 방향키로 회전하고 휠로 확대하세요.','3D character. Drag or use arrows to turn. Scroll to zoom.'));
  $('model').title=tr('드래그로 회전, 휠로 확대','Drag to rotate, scroll to zoom');
  $('options').innerHTML=button('light','sun',tr('조명 변경','Lighting'))+
    button('picture','camera',tr('사진 저장','Save photo'),true)+button('locale','net',tr('EN','KO'));
  $('locale').onclick=()=>{
    language=1-language;build();$('locale').focus({preventScroll:true});
    if (!view) unsupported();
    else if (busy) message(tr('코디 불러오는 중','Fitting outfit'),true);
    else message('');
  };
  $('picture').onclick=picture;
  $('light').onclick=()=>{lighting=(lighting+1)%lights.length;sky();};
  $('heading').innerHTML='<h1>'+tr('얼굴 편집','Edit face')+'</h1>'+button('undo','undo',tr('실행 취소','Undo'),true)+
    button('redo','redo',tr('다시 실행','Redo'),true)+button('reset','reset',tr('전체 초기화','Reset all'),true);
  $('undo').onclick=()=>go(true);$('redo').onclick=()=>go(false);
  $('reset').onclick=()=>edit({});
  $('looks').innerHTML=icon('spark')+`<label for="style">${tr('스타일','Style')}</label><select id="style">
    <option value="-1" disabled>${tr('직접 편집','Custom')}</option>
    ${styles.map((s,i)=>`<option value="${i}">${s[language]}</option>`).join('')}</select>`+icon('down');
  $('style').onchange=()=>edit({...styles[Number($('style').value)][2]});
  $('save').innerHTML=button('open','load',tr('불러오기','Import'))+
    button('commit',editable?'check':'share',editable?tr('인물에 저장','Save to character'):tr('설정 내보내기','Export preset'));
  $('hint').textContent=editable?tr('현재 인물의 PC용 얼굴 설정만 저장합니다.','Only this character’s PC face settings change.'):
    tr('얼굴 설정만 저장합니다. 코디와 조명은 미리보기용입니다.','Presets save face edits only. Clothes and lighting are for preview.');
  $('open').onclick=()=>$('input').click();
  $('commit').onclick=save;
  $('tabs').setAttribute('aria-label',tr('편집 부위','Features'));
  names();sky();cameraControls();controls();lock();
}
$('input').onchange=async()=>{
  const file=$('input').files[0];
  if (!file) return;
  try {
    if (file.size>portraitLimit) throw Error();
    edit(readPortrait(await file.text()));
    message(tr('설정을 불러왔습니다.','Preset loaded.'));
  } catch {message(tr('올바른 얼굴 설정 파일을 선택하세요.','Select a valid face preset.'));}
  finally {$('input').value='';}
};
$('tabs').onclick=e=>{
  const tab=e.target.closest('button');
  if (!tab) return;
  group=Number(tab.dataset.group);controls();
  $('tabs').children[group].focus({preventScroll:true});
};
$('controls').onclick=e=>{
  const key=e.target.closest('button')?.dataset.reset;
  if (!key) return;
  const copy={...current};delete copy[key];edit(copy);
};
$('controls').oninput=e=>{
  const slider=e.target;
  if (!busy) message('');
  start??=current;
  current={...current};comparing=false;
  const amount=Number(slider.value)/100;
  if (amount) current[slider.id]=amount;
  else delete current[slider.id];
  positions();redraw(true);
};
$('controls').onchange=()=>{if(start) log(start);start=null;history();};
$('camera').addEventListener('click',e=>{
  const b=e.target.closest('[data-shot]');
  if (!b) return;
  camera=Number(b.dataset.shot);view?.frame(camera);
  for(const el of $('camera').querySelectorAll('[data-shot]')) el.setAttribute('aria-pressed',String(el===b));
});
window.addEventListener('keydown',e=>{
  if (!e.altKey && (e.ctrlKey||e.metaKey) && ['y','z'].includes(e.key.toLowerCase())) {
    e.preventDefault();go(!e.shiftKey && e.key.toLowerCase()==='z');
  }
});
function unsupported() {
  message(tr('WebGL 2를 지원하는 PC에서 여세요.','Open on a PC with WebGL 2 support.'),true);
}
build();
try {
  view=viewer($('model'));
  $('model').addEventListener('webglcontextlost',()=>{
    ready=false;
    lock();
    message(tr('3D 화면이 중단됐습니다. 복구를 기다려 주세요.','3D view interrupted. Waiting for graphics to recover.'),true);
  });
  $('model').addEventListener('webglcontextrestored',()=>wear(0));
  wear(0);
} catch(e) {
  console.error(e);
  unsupported();
}
