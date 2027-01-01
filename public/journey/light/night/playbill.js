import {programme,sceneAt,progress,scenes} from './guide.js';
import {button,el,focus} from '../dom.js';
import {labs} from '../catalog.js';
import {panorama} from './finale/panorama.js';
import {script} from './finale/capture.js';

function style(root) {
  el(root,'style','',`
    #kw-light .opening {display:grid;grid-template-columns:1fr 1fr;gap:14px}
    #kw-light .opening .panel {min-width:0}
    #kw-light .opening canvas {width:100%;display:block;border-radius:10px;margin-bottom:10px}
    #kw-light .opening time {color:#ffcd7e;font-weight:bold}
    #kw-light .lw-part {display:grid;grid-template-columns:1fr 1fr;gap:8px}
    #kw-light .lw-part button {text-align:left;line-height:1.45;padding:10px;min-width:0}
    #kw-light .lw-part small {display:block;color:#83f0dc}
    #kw-light .lw-part span {display:block;font-weight:400;color:#d5dfed;margin:6px 0}
    #kw-light .opening .lw-link {padding:4px}
    #kw-light .lw-curtain {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
    #kw-light .lw-curtain canvas {width:100%;border-radius:10px}
    @media (max-width:820px){#kw-light .opening {grid-template-columns:1fr}}
    @media (max-width:365px){#kw-light .lw-part {grid-template-columns:1fr}}
  `);
}

export function playbill({root,t,book,go}) {
  style(root);
  const state=progress(book);
  const ending=state.complete===scenes.length;
  const target=sceneAt(state.start);
  el(root,'h3','',t(['오늘 밤, 과학관이 문을 엽니다','Tonight the museum opens']));
  el(root,'p','muted',t(['서울의 가상 과학관에서 열리는 야간 전시입니다. 네 팀의 일을 어떤 순서로든 도와줄 수 있어요.',
    'A night exhibition at a fictional Seoul museum. Help the four crews in any order.']));
  const bar=el(root,'div','row lw-actions');
  if(ending) button(bar,t(['개막 상영 보기','Watch the premiere']),()=>go('premiere'),'primary');
  button(bar,t(state.records[state.start].draft?['작업 이어서 하기','Resume the show']:
    ['다음 작업 시작','Start next scene'])+' / '+t(target.title),()=>go('scene',{id:state.start}),ending?'':'primary');
  el(bar,'span','muted',t(['준비한 장면','Scenes ready'])+' '+state.complete+' / '+scenes.length);
  const stages=el(root,'div','opening');
  programme.forEach((chapter,part)=>{
    const item=el(stages,'article','panel');
    const ready=state.awards[part]===4;
    const poster=el(item,'canvas');
    poster.setAttribute('aria-hidden','true');
    panorama(poster,script(part),1.5,{pan:30,offset:3});
    const time=el(item,'time','',chapter.time);
    time.dateTime=chapter.time;
    el(item,'h3','',t(chapter.label)+' ('+state.awards[part]+'/4)');
    el(item,'p',ready?'lw-pass':'muted',t(ready?chapter.ending:chapter.invitation));
    const list=el(item,'div','lw-part');
    chapter.titles.forEach((pair,level)=>{
      const id=part*4+level;
      const {best,draft}=state.records[id];
      const b=button(list,(level+1)+'. '+t(pair),()=>go('scene',{id}));
      el(b,'span','',t(chapter.descriptions[level]));
      if(draft) el(b,'small','',t(['이어서 작업','Resume scene']));
      if(best!==null) el(b,'small','','✓ '+t(['최소 조작','Fewest moves'])+' '+best);
    });
    const links=el(item,'div','row');
    el(links,'span','muted',t(['관련 전시','Related halls']));
    for(const room of chapter.rooms) button(links,t(labs[room].label),()=>go('room',{room,night:true}),'lw-link');
  });
}

export function sceneDone({root,t,book,go},id,result) {
  const state=progress(book);
  const next=state.next(id);
  const {chapter,part}=sceneAt(id);
  const title=el(root,'h3','',t(['상영 준비 완료','Ready for the show'])+' / '+state.complete+' '+t(['장면','scenes']));
  if(state.awards[part]===4) el(root,'p','',t(chapter.ending));
  el(root,'p','muted',t(['이번 조작','This attempt'])+' '+result.moves+' / '+t(['최소 조작','Fewest moves'])+' '+result.best);
  const nav=el(root,'div','row');
  if(next!==null) button(nav,t(['다음 장면으로','Next scene'])+' / '+t(sceneAt(next).title),()=>go('scene',{id:next}),'primary');
  else button(nav,t(['개막 상영 보기','Watch the premiere']),()=>go('premiere'),'primary');
  button(nav,t(['이 장면 다시','Replay scene']),()=>go('scene',{id}));
  button(nav,t(['야간 개장 순서표','Night programme']),()=>go('night'));
  focus(title);
  root.scrollIntoView({block:'nearest'});
}

export function premiere({root,t,go,book}) {
  if(progress(book).complete!==scenes.length) return go('night');
  style(root);
  const caption=el(root,'h3');
  const strip=el(root,'div','lw-curtain');
  const frames=programme.map((chapter,i)=>{
    const pane=el(strip,'div');
    const canvas=el(pane,'canvas');
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',t(chapter.label));
    el(pane,'small','muted',chapter.time+' '+t(chapter.label));
    return {canvas,b:script(i)};
  });
  const nav=el(root,'div','row lw-actions');
  let index=0;
  let timer;
  const play=button(nav,'',()=>{
    if(timer) return pause();
    if(index===95) index=0;
    play.textContent=t(['상영 일시정지','Pause film']);
    timer=setInterval(()=>{
      index++;
      render();
      if(index===95) pause();
    },110);
  },'primary');
  button(nav,t(['한 장 넘기기','Step one frame']),()=>{
    pause();
    index=(index+1)%96;
    render();
  });
  button(nav,t(['처음 장면으로','Rewind film']),()=>{
    pause();
    index=0;
    render();
  });
  const line=el(root,'p');
  el(root,'p','muted',t(['이 작품은 서울을 떠올리며 그린 가상의 풍경입니다. 화면에 보이는 광학 실험은 단순화한 모형입니다.',
    'An imagined cityscape inspired by Seoul. Optical experiments use simplified models.']));
  function render() {
    const part=Math.floor(index/24);
    const chapter=programme[part];
    caption.textContent=t(chapter.label)+' / '+(index+1)+' '+t(['번째 장면','of 96']);
    line.textContent=t(chapter.ending);
    frames.forEach(({canvas,b},i)=>{
      const frame=Math.max(0,Math.min(23,index-24*i));
      if(frames[i].last!==frame) {
        frames[i].last=frame;
        panorama(canvas,b,frame*4/23,{pan:34,offset:3});
      }
      canvas.style.opacity=part===i?'1':'0.55';
    });
  }
  function pause() {
    clearInterval(timer);
    timer=null;
    play.textContent=t(['상영 시작','Play film']);
  }
  pause();
  render();
  return pause;
}
export {sceneAt};
