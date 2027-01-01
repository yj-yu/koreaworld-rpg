import { blocks } from './blocks.js';
import { blockOf,spawn,step,won,collected } from './steps.js';
import { hint } from './hint.js';
import { board,keyFor } from './board.js';

export function alley({t,body,action,el,note,reset,valid,back,records}) {
  let token;
  function title(value) {
    token = reset();
    const heading = el('strong',value,'display:block;font-size:18px;overflow-wrap:anywhere',body);
    heading.tabIndex = -1;
    heading.setAttribute('role','heading');
    heading.setAttribute('aria-level','2');
    heading.focus({preventScroll:true});
  }
  function control(label,run,primary) {
    const view = token;
    const b = action(label,()=>{ if (valid(view)) run(); },primary);
    return b;
  }
  function menu() {
    title(t('골목 고양이의 하루','An alley cat for a day'));
    note(t('가상의 골목에서 햇살 세 곳을 찾아 밥그릇으로 돌아오세요. 밝은 테두리를 누르면 한 칸 움직여요.',
      'Find three sun patches then return to the bowl in each fictional lane. Tap an outlined tile to move.'));
    const count = records.filter(Boolean).length;
    note(t('다녀온 골목 ','Lanes explored ')+count+'/'+blocks.length);
    blocks.forEach((block,i)=>{
      const record = records[i];
      const badge = record ? ' / '+record.beats+t('박',' beats')+(record.perfect?' ★':'') : '';
      control((i+1)+'. '+t(...block.title)+badge,()=>play(i));
    });
    control(t('‹ 권역 선택','‹ Regions'),back);
  }

  function play(i) {
    const config = blocks[i];
    const block = blockOf(config);
    const initial = spawn(block);
    const history = [initial];
    const target = hint(block,initial).cost;
    const name = (i+1)+' / '+t(...config.title);
    function draw() {
      const state = history.at(-1);
      if (won(block,state)) return end(state);
      title(name);
      const current = token;
      const count = block.sunny.filter(n=>collected(block,state,n)).length;
      const number = note('☀ '+count+'/3 / '+state.beats+t('박',' beats')+' / '+t('최단 ','Best possible ')+target);
      number.setAttribute('role','status');
      function move(to) {
        if (!valid(current)) return;
        const next = step(block,state,to);
        if (!next) return;
        history.push(next);
        if (history.length>61) history.shift();
        draw();
      }
      const mark = board({block,state,t,el,body,go:move});
      const key = keyFor(block,t);
      if (key) note(key);
      const message = note(count===3 ? t('밥그릇으로 가세요!','Head to the bowl!') : t(...config.clue));
      message.setAttribute('role','status');
      const tools = el('div','','display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px',body);
      const undo = control(t('한 칸 무르기','Undo'),()=>{
        if (history.length>1) {
          history.pop();
          draw();
        }
      });
      undo.disabled = history.length===1;
      if (undo.disabled) undo.style.opacity = '0.5';
      const help = control(t('다음 한 걸음','Hint'),()=>{
        const advice = hint(block,state);
        if (!advice) {
          message.textContent = t('길이 끊겼어요. 무르거나 처음부터 시작하세요.',
            'The path is cut off. Undo a move or restart.');
          return;
        }
        mark(advice.next);
        message.textContent = advice.next===state.at ?
          t('고양이를 눌러 한 박자 기다리세요.','Tap the cat to wait one beat.') :
          t('금색 테두리로 움직여 보세요.','Try the tile outlined in gold.');
      });
      tools.append(undo,help);
      control(t('처음부터','Restart'),()=>play(i));
      control(t('골목 목록','All lanes'),menu);
    }
    function end(state) {
      const perfect = target===state.beats;
      if (!records[i] || state.beats<records[i].beats) records[i] = {beats:state.beats,perfect};
      title(name);
      note(t('밥을 챙겨 주는 이웃이 쪼그려 앉아 반겨 줘요.',
        'Your neighbour crouches down and sets out dinner.'));
      note(state.beats+t('박',' beats')+' / '+t('최단 ','Best possible ')+target);
      if (perfect) note(t('★ 가장 짧은 길을 찾았어요!','★ A shortest path!'));
      if (i+1<blocks.length) control(t('다음 골목','Next lane'),()=>play(i+1),true);
      control(t('다시 하기','Play again'),()=>play(i));
      control(t('골목 목록','All lanes'),menu);
    }
    draw();
  }
  menu();
}
