import { element as el } from '../directory-controls.js';
import { libraryAreas } from '../reading-areas.js';
import { localReader } from './readers.js';
import { playbill } from './playbill.js';
import { cast, restoreStage, stage, shift, direction } from './theater.js';
import { cutout } from './cutouts.js';

export function tour({ panel,journal,en,area,page,action,leave,choose,names,saveFailed,fromMail },initialShow) {
  const lang = en ? 1 : 0;
  const name = region=>libraryAreas.find(([id])=>region===id)[lang];
  const positions = show=>restoreStage(show,journal.edition,journal.stage(show.id));
  const done = show=>stage(show,positions(show))?.complete;
  const title = en ? 'Traveling paper theater' : '전국 순회 종이극장';
  function index() {
    page(title,null);
    el('p',panel,en ? 'Complete a delivery in each of three regions to collect the props for a show. Then line up the actors on stage.' :
      '세 권역에서 지정된 운송을 마쳐 공연 소품을 모으세요. 소품이 다 모이면 등장 순서를 맞춰 막을 올릴 수 있습니다.');
    action(panel,fromMail ? (en ? "Back to case" : "사건으로 돌아가기") : (en ? "Back to deliveries" : "운송으로 돌아가기"),leave);
    const count = playbill.filter(done).length;
    el('h3',panel,(en ? 'Shows opened ' : '개막한 작품 ') + count + ' / ' + playbill.length);
    if (count===playbill.length) action(panel,en ? 'Final curtain call' : '마지막 커튼콜',curtain,'relay-main');
    const local = show=>show.acts.some(([id])=>area===id);
    for (const show of [...playbill].sort((a,b)=>Number(local(b))-Number(local(a)))) {
      const card = el('article',panel);
      const found = cast(show,journal.edition);
      el('strong',card,show.title[lang]);
      const list = el('div',card,null,'paper-collection');
      show.acts.forEach(([region],i)=>{
        const prop = el('div',list);
        cutout(prop,region,i);
        if (!found[i]) prop.className = 'paper-missing';
        el('small',prop,name(region));
      });
      const amount = found.filter(Boolean).length;
      el('small',card,(en ? 'Props ' : '소품 ') + amount + ' / 3');
      const label = done(show) ? (en ? 'Watch again' : '공연 다시 보기') :
        amount===3 ? (en ? 'Direct show' : '공연 연출') : (en ? 'Find props' : '소품 찾기');
      action(card,label,()=>open(show)).setAttribute('aria-label',label + ' / ' + show.title[lang]);
    }
  }
  function open(show) {
    const initial = positions(show);
    if (!initial) return gather(show);
    if (stage(show,initial).complete) return perform(show);
    direct(show,initial);
  }
  function gather(show) {
    page(show.title[lang],null);
    action(panel,en ? 'All shows' : '공연 목록',index);
    el('p',panel,en ? 'Choose any starting library in the indicated region. Earlier deliveries count.' :
      '표시된 권역에서 출발 도서관을 자유롭게 골라 주세요. 이전에 마친 운송도 인정됩니다.');
    const found = cast(show,journal.edition);
    show.acts.forEach((act,i)=>{
      const [region,mode] = act;
      const letter = localReader(region,mode);
      const card = el('article',panel,null,'paper-assignment');
      cutout(card,region,i);
      el('strong',card,name(region) + ' / ' + act[3+lang]);
      el('small',card,letter.reader[lang] + ' / ' + letter.title[lang]);
      if (found[i]) {
        el('b',card,en ? 'Collected' : '소품 도착');
        el('p',card,letter.thanks[lang],'relay-note');
      } else {
        action(card,name(region) + ' / ' + names[mode][lang],()=>choose(region,mode,()=>gather(show)));
      }
    });
  }
  function direct(show,initial) {
    page(show.title[lang],null);
    action(panel,en ? 'All shows' : '공연 목록',index);
    el('p',panel,en ? 'Slide each row left or right so the number of dots in every column matches its target. Dots wrap around.' :
      '각 칸의 점 개수가 목표와 같아지도록 소품 줄을 좌우로 미세요. 끝을 넘은 점은 반대쪽에 나타납니다.');
    const board = el('div',panel,null,'paper-board');
    const message = el('div',panel);
    message.setAttribute('role','status');
    const rows = [];
    const history = [initial];
    const controls = el('div',panel,null,'relay-footer');
    const undo = action(controls,en ? 'Undo' : '되돌리기',()=>{
      if (history.length>1 && save(history.at(-2))) {
        history.pop();
        render();
      }
    });
    const hint = action(controls,en ? 'Hint' : '힌트',()=>{
      const next = direction(show,history.at(-1));
      if (!next) return;
      const prop = show.acts[next.actor][3+lang];
      const text = en ? (next.delta>0 ? 'right' : 'left') : (next.delta>0 ? '오른쪽' : '왼쪽');
      message.textContent = en ? 'Move ' + prop + ' one step ' + text + '.' :
        prop + ' 줄을 ' + text + '으로 한 칸 옮겨 보세요.';
      rows[next.actor].buttons[Number(next.delta>0)].focus();
    });
    const watch = action(panel,en ? 'Raise the curtain' : '막 올리기',()=>perform(show),'relay-main');
    function cells(title) {
      const heading = el('div',board,title,'paper-track');
      const line = el('div',board,null,'paper-line');
      const dots = show.target.map(()=>el('span',line));
      return {heading,dots};
    }
    const goals = cells(en ? 'Target' : '목표');
    show.target.forEach((n,i)=>{ goals.dots[i].textContent = n; });
    show.acts.forEach((act,i)=>{
      const row = cells('');
      cutout(row.heading,act[0],i);
      const prop = act[3+lang];
      el('span',row.heading,prop);
      row.buttons = [-1,1].map(delta=>{
        const move = action(row.heading,delta===1 ? '→' : '←',()=>{
          const next = shift(history.at(-1),i,delta);
          if (!save(next)) return;
          history.push(next);
          if (history.length>65) history.shift();
          render();
        });
        const side = en ? (delta===1 ? 'right' : 'left') : (delta===1 ? '오른쪽' : '왼쪽');
        move.setAttribute('aria-label',prop + ' ' + side);
        return move;
      });
      rows.push(row);
    });
    const total = cells(en ? 'On stage' : '등장 수');
    function save(next) {
      if (journal.turn(show.id,next.join(''))) return true;
      saveFailed();
      return false;
    }
    function render() {
      const result = stage(show,history.at(-1));
      result.scenes.forEach(({actors,match},i)=>{
        rows.forEach((row,j)=>{
          row.dots[i].textContent = actors.includes(j) ? '●' : '';
          row.dots[i].classList.toggle('paper-on',actors.includes(j));
        });
        total.dots[i].textContent = (match ? '✓' : '') + actors.length;
        total.dots[i].classList.toggle('paper-match',match);
      });
      message.textContent = (en ? 'Matched cues ' : '맞은 장면 ') + result.matches + ' / 8';
      undo.disabled = history.length===1 || result.complete;
      hint.disabled = result.complete;
      watch.hidden = !result.complete;
      if (result.complete) {
        for (const row of rows) for (const b of row.buttons) b.disabled = true;
        watch.focus();
      }
    }
    render();
  }
  function perform(show) {
    const { scenes } = stage(show,positions(show));
    page(show.title[lang],null);
    action(panel,en ? 'All shows' : '공연 목록',index);
    const frame = el('div',panel,null,'paper-scene');
    const text = el('div',panel,null,'relay-note');
    text.setAttribute('role','status');
    const nav = el('div',panel,null,'relay-footer');
    let beat = 0;
    const back = action(nav,en ? 'Previous' : '이전',()=>paint(beat-1));
    const next = action(nav,en ? 'Next' : '다음',()=>paint(beat+1));
    function paint(index) {
      beat = index;
      const finale = beat===scenes.length;
      const cast = finale ? [0,1,2] : scenes[beat].actors;
      frame.replaceChildren();
      text.replaceChildren();
      el('strong',text,finale ? (en ? 'Finale' : '마지막 장면') : (beat+1) + ' / 8');
      for (const i of cast) {
        const act = show.acts[i];
        const figure = el('div',frame);
        cutout(figure,act[0],i);
        el('small',figure,act[3+lang]);
        if (!finale) el('p',text,act[5+lang]);
      }
      if (!cast.length) el('p',text,en ? 'The lights dim. The stage falls silent.' : '조명이 어두워지고 무대가 잠시 고요해진다.');
      if (finale) el('p',text,show.ending[lang]);
      back.disabled = !beat;
      next.disabled = finale;
    }
    paint(0);
  }
  function curtain() {
    page(en ? 'Final curtain call' : '마지막 커튼콜',null);
    action(panel,en ? 'All shows' : '공연 목록',index);
    el('p',panel,en ? 'Fifteen readers take a bow. Choose a cast to see the show they made together.' :
      '열다섯 독자가 함께 인사합니다. 출연진을 골라 함께 만든 공연을 다시 보세요.');
    for (const show of playbill) {
      const group = el('article',panel);
      action(group,show.title[lang],()=>perform(show));
      for (const [region,mode] of show.acts) {
        const letter = localReader(region,mode);
        el('small',group,name(region) + ' / ' + letter.reader[lang]);
      }
    }
  }
  const first = playbill.find(show=>show.id===initialShow);
  if (first) open(first);
  else index();
}
