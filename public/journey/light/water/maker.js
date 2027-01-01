import { node,button } from '../mirror/view.js';
import { seed, demo, limits, parseCode, toCode, validDesign, stencil, testDesign,
  fromDesign, restoreDesign } from './design.js';
import { bounds, tankPath } from './tank.js';
import { revise } from './engine.js';
import { knobs, setting, readings } from './language.js';
import { aquarium } from './aquarium-art.js';
import { metering, run, stepper } from './index.js';
import { style } from './style.js';

const fields = [
  ['얕은 고리','Shallow hoop'],['깊은 고리','Deep hoop'],['진주','Pearl'],
  ['층 경계 깊이','Boundary depth'],['아래층','Lower layer'],['허용 오차','Tolerance']
];

const messages = {
  invalid:['AQ1 코드의 숫자와 길이를 확인하세요.','Check the digits and length of the AQ1 code.'],
  ready:['시작하자마자 성공해요. 진주를 중심에서 옮기세요.',
    'The starting beam already wins. Move the pearl off centre.'],
  blocked:['가능한 경로가 없어요. 허용 오차를 넓히거나 시험광에 맞춰 보세요.',
    'No solution. Widen the tolerance or align the sensors to the probe.'],
  edge:['가장자리 여백이 필요해요. 시험광을 안쪽으로 옮기세요.',
    'The sensors need space at the edges. Move the probe inward.'],
  number:['표시된 범위 안의 정수를 넣으세요.','Enter a whole number within the displayed range.']
};

function numeric(i,value,t) {
  const field = node('div','wa-cell');
  const label = t(fields[i]);
  const [lo,hi] = limits[i];
  const row = node('div','wa-line');
  const input = node('input');
  input.type = 'number';
  input.inputMode = 'numeric';
  input.min = String(lo);
  input.max = String(hi);
  input.value = String(value);
  input.setAttribute('aria-label',label);
  input.dataset.index = String(i);
  const minus = button('less-'+i,'−');
  const plus = button('more-'+i,'+');
  minus.disabled = value === lo;
  plus.disabled = value === hi;
  minus.setAttribute('aria-label',label+' '+t(['줄이기','Decrease']));
  plus.setAttribute('aria-label',label+' '+t(['늘리기','Increase']));
  row.append(minus,input,plus);
  const hint = i<2 ? t(['0 끄기, 34~606','0 off, 34 to 606']) : lo+'~'+hi;
  const top = node('div','wa-head');
  top.append(node('strong','',label),node('span','wa-note',hint));
  field.append(top,row);
  return field;
}

export function mount({root,restore,save,t,tools,notify}) {
  const loaded = restoreDesign(restore);
  const protect = restore != null && !loaded;
  const states = loaded || [[seed,demo]];
  let probing = false;
  let stopPlay = null;
  const shell = node('section','wa-room');
  const controls = node('div','wa-tools');
  const edit = button('edit',t(['배치','Layout']));
  const probe = button('probe',t(['시험광','Probe']));
  const undo = button('undo',t(['되돌리기','Undo']));
  const play = button('play',t(['풀어 보기','Play']),'primary');
  controls.append(edit,probe,undo,button('sample',t(['예제','Sample'])),button('verify',t(['검증','Test'])),play);
  const body = node('div','wa-body');
  const graphic = node('div','wa-stack');
  const figure = node('div');
  const status = node('div','wa-alert');
  status.setAttribute('role','status');
  const note = node('p','wa-note');
  const meter = node('div');
  const panel = node('div','wa-panel');
  const share = node('div','wa-panel');
  const code = node('input');
  code.type = 'text';
  code.maxLength = 64;
  code.spellcheck = false;
  const label = t(['교환 코드','Exchange code']);
  code.setAttribute('aria-label',label);
  const actions = node('div','wa-tools');
  actions.append(button('export',t(['코드 만들기','Get code'])),button('import',t(['불러오기','Load'])));
  share.append(node('strong','',label),code,actions,node('span','wa-note',t([
    '풀 수 있는 배치만 교환해요. 시험광은 코드에 포함되지 않아요.',
    'Only solvable layouts can be exchanged. The probe stays out of the code.'
  ])));
  graphic.append(figure,status,note,meter);
  const side = node('div','wa-stack');
  side.append(panel,share);
  body.append(graphic,side);
  shell.append(node('p','wa-goal',t([
    '빛이 지날 고리와 진주를 놓으세요. 풀 때는 중앙에서 수직으로 시작해요. 시험광으로 해법을 먼저 그려도 좋아요.',
    'Place hoops and a pearl. Play begins with a vertical beam at the centre. You can sketch a solution first with the probe.'
  ])),controls,body);
  if (protect) {
    if (restore?.v > 1) window.dispatchEvent(new Event('koop:skew'));
    shell.prepend(node('p','wa-alert',t(['이전 설계 보호 중. 지금 편집은 저장하지 않아요.',
      'Protecting an unreadable design. Edits will stay unsaved.'])));
  }
  root.replaceChildren(node('style','',style),shell);

  function draw(focus) {
    const [design,beam] = states.at(-1);
    const board = fromDesign(design);
    const result = tankPath(board,beam);
    edit.setAttribute('aria-pressed',String(!probing));
    probe.setAttribute('aria-pressed',String(probing));
    undo.disabled = states.length < 2;
    figure.replaceChildren(aquarium(board,result,t(['시험광 미리보기','Probe preview']),true));
    meter.replaceChildren(metering(readings(board,result,t)));
    if (probing) {
      note.textContent = t(['시험광을 움직인 다음 맞추기를 누르면 켜진 감지기가 경로 위로 이동해요.',
        'Move the probe, then align the enabled sensors to its path.']);
      panel.replaceChildren(...knobs[0].map((pair,i)=>stepper(i,t(pair),bounds[i],beam[i],
        v=>setting(board,i,v,t),t)),button('trace',t(['시험광에 맞추기','Align to probe']),'primary'));
    } else {
      note.textContent = t(['그림을 누르면 가장 가까운 깊이의 감지기가 좌우로 이동해요. 고리는 0으로 끌 수 있어요.',
        'Tap the picture to move the nearest sensor sideways. Set a hoop to 0 to turn it off.']);
      panel.replaceChildren(...design.map((v,i)=>i===4 ?
        stepper(i,t(fields[i]),limits[i],v,n=>n ? t(['소금물 1.38','Brine 1.38']) : t(['물 1.33','Water 1.33']),t) :
        numeric(i,v,t)));
    }
    if (focus) {
      const next = shell.querySelector(focus);
      (next && !next.disabled ? next : undo).focus({preventScroll:true});
    }
  }
  function persist() {
    if (!protect) save({v:1,states:states.map(([a,b])=>[a.slice(),b.slice()])});
  }
  function commit(design,beam,focus) {
    if (!validDesign(design) || !beam) {
      status.textContent = t(messages.number);
    } else if (JSON.stringify([design,beam]) !== JSON.stringify(states.at(-1))) {
      states.push([design,beam]);
      if (states.length>48) states.shift();
      status.textContent = '';
      persist();
    }
    draw(focus);
  }
  function change(i,value,focus) {
    const [design,beam] = states.at(-1);
    if (probing) commit(design,revise({ranges:bounds},beam,i,value),focus);
    else {
      const next = design.slice();
      next[i] = value;
      commit(next,beam,focus);
    }
  }
  function step() {
    edit.click();
    const action = states.at(-1)[0][5] < 12 ? 'more-5' : 'less-5';
    panel.querySelector('[data-action="'+action+'"]').click();
    return true;
  }
  tools.step = step;
  function trial(board) {
    const container = node('div');
    const host = node('div');
    const back = button('editor',t(['수족관으로 돌아가기','Back to aquarium']));
    const status = node('p','wa-passed');
    status.setAttribute('role','status');
    container.append(back,status,host);
    shell.hidden = true;
    root.append(container);
    stopPlay = run({
      root:host, t, restore:null, save:()=>{}, tools,notify,
      finish:({moves})=>{ status.textContent = t(['시험 성공! 조작 횟수','Test passed! Moves'])+' '+moves; }
    },board);
    back.onclick = () => {
      stopPlay();
      stopPlay = null;
      container.remove();
      shell.hidden = false;
      tools.step = step;
      play.focus();
    };
    back.focus();
  }
  function handle(action) {
    const [design,beam] = states.at(-1);
    const next = action === 'import' ? parseCode(code.value.trim()) : design;
    const result = testDesign(next);
    if (result.error) {
      status.textContent = t(messages[result.error]);
      return;
    }
    if (action === 'import') commit(next,beam);
    status.textContent = t(['가능한 설정','Solutions'])+' '+result.total+' / '+
      t(['최소 버튼 이동','Fewest single steps'])+' '+result.distance;
    if (action === 'export') {
      code.value = toCode(design);
      code.focus();
      code.select();
    }
    if (action === 'play') trial(result.board);
  }
  figure.onclick = event => {
    if (probing) return;
    const box = figure.getBoundingClientRect();
    const x = Math.min(606,Math.max(34,Math.round(640*(event.clientX-box.left)/box.width)));
    const y = 420*(event.clientY-box.top)/box.height;
    change(y<226.5 ? 0 : y<324 ? 1 : 2,x);
  };
  panel.onchange = event => {
    const i = Number(event.target.dataset.index);
    const v = event.target.value;
    change(i,v === '' ? NaN : Number(v),'[data-index="'+i+'"]');
  };
  shell.onclick = event => {
    const key = event.target.closest('button')?.dataset.action;
    if (!key) return;
    const [design,beam] = states.at(-1);
    if (key === 'probe' || key === 'edit') {
      probing = key === 'probe';
      draw();
    } else if (key === 'sample') commit(seed,demo);
    else if (key === 'trace') {
      const next = stencil(design,beam);
      if (next) commit(next,beam,'[data-action=trace]');
      else status.textContent = t(messages.edge);
    } else if (key === 'undo' && states.length>1) {
      states.pop();
      status.textContent = '';
      persist();
      draw();
    } else if (/^(less|more)-[0-5]$/.test(key)) {
      const i = Number(key.at(-1));
      let value = (probing ? beam : design)[i]+(key.startsWith('more') ? 1 : -1);
      if (!probing && i<2 && value<34) value = value === 1 ? 34 : 0;
      change(i,value,'[data-action="'+key+'"]');
    } else if (['verify','play','export','import'].includes(key)) handle(key);
  };
  draw();
  return () => {
    stopPlay?.();
    if (tools.step === step) delete tools.step;
    shell.onclick = figure.onclick = panel.onchange = null;
  };
}
