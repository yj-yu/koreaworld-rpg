import { node, button } from '../mirror/view.js';
import { challenge, attempt } from './engine.js';
import { aquarium } from './aquarium-art.js';
import { waveguide } from './fibre-art.js';
import { harbourPrism } from './harbour-art.js';
import { knobs, manuals, objective, readings, setting, symptom } from './language.js';
import { style } from './style.js';

export function stepper(key,label,range,value,format,t,highlight) {
  const [lo,hi] = range;
  const title = node('strong','',label);
  if (lo === hi) {
    const locked = node('div','wa-locked wa-note');
    locked.append(title,node('span','',format(value)+' ('+t(['고정','Fixed'])+')'));
    return locked;
  }
  const field = node('div','wa-cell');
  const row = node('div','wa-line');
  const select = node('select');
  select.setAttribute('aria-label',label);
  select.dataset.index = key;
  for (let i=lo;i<=hi;i++) select.add(new Option(format(i),String(i)));
  select.value = String(value);
  const minus = button('less-'+key,'−',highlight < value ? 'wa-hint' : '');
  const plus = button('more-'+key,'+',highlight > value ? 'wa-hint' : '');
  minus.disabled = value <=lo;
  plus.disabled = value >=hi;
  minus.setAttribute('aria-label',label+' '+t(['줄이기','Decrease']));
  plus.setAttribute('aria-label',label+' '+t(['늘리기','Increase']));
  row.append(minus,select,plus);
  field.append(title,row);
  return field;
}

export function metering(rows) {
  const panel = node('div','wa-meters');
  for (const [key,value,met] of rows) {
    const line = node('div','wa-meter');
    line.append(node('span','',key),node('strong',met ? 'wa-passed' : '',(met ? '✓ ' : '')+value));
    panel.append(line);
  }
  return panel;
}

function guide(board,t) {
  const item = node('details','wa-note');
  item.append(node('summary','',t(['빛의 경로 읽기','Reading the light path'])));
  item.append(node('p','',t(['조절 버튼은 한 칸씩 움직여요. 가운데 메뉴에서 값을 바로 선택해도 조작 한 번이에요.',
    'Use the buttons for single steps. Choosing a value from the middle menu also counts as one move.'])));
  item.append(node('p','',t(['경계면에서 n₁ sin θ₁ = n₂ sin θ₂가 성립해요. 부분 반사와 흡수에 따른 밝기 변화는 생략해요.',
    'At a refracting boundary, n₁ sin θ₁ = n₂ sin θ₂. We omit brightness changes from partial reflection and absorption.'])));
  for (const pair of manuals[board.mode]) item.append(node('p','',t(pair)));
  item.append(node('p','',t(['오차가 양수면 오른쪽 또는 아래쪽이에요. 표의 ±는 허용 오차예요. 판정에는 반올림 전 값을 써요.',
    'Positive offset means right or below. ± marks tolerance. Tests use unrounded values.'])));
  return item;
}

export function mount(options) {
  return run(options,challenge(options.mode,options.level));
}

export function run({root,restore,save,t,tools,finish},board) {
  const game = attempt(board,restore,save);
  const shell = node('section','wa-room');
  const head = node('div','wa-head');
  const count = node('span','wa-note');
  head.append(node('h3','',t(board.name)),count);
  const controls = node('div','wa-tools');
  const undo = button('undo',t(['되돌리기','Undo']));
  const reset = button('reset',t(['처음부터','Restart']));
  const help = button('hint',t(['한 수 힌트','Hint']));
  const normals = button('lines',t(['보조선','Guides']));
  const pin = button('pin',t(['측정 보관','Pin reading']));
  controls.append(undo,reset,help,normals,pin);
  const body = node('div','wa-body');
  const graphic = node('div','wa-stack');
  const diagram = node('div');
  const status = node('div','wa-alert');
  status.setAttribute('role','status');
  status.setAttribute('aria-atomic','true');
  const stored = node('div');
  graphic.append(diagram,status,stored);
  const settings = node('div','wa-panel');
  body.append(graphic,settings);
  shell.append(head,node('p','wa-goal',objective(board,t)),controls,body,guide(board,t));
  if (game.protectedDraft) {
    if (restore?.v > 1) window.dispatchEvent(new Event('koop:skew'));
    head.after(node('p','wa-alert',t(['이전 기록을 보호하기 위해 이번 실험은 저장하지 않아요.',
      'This session is unsaved to protect an unreadable record.'])));
  }
  root.replaceChildren(node('style','',style),shell);
  let showNormals = true;
  let hint = null;
  let pinned = null;
  let active = true;
  const fields = knobs[board.mode];
  const format = (i,v) => setting(board,i,v,t);
  function view(focus) {
    const { values, reading } = game;
    count.textContent = t(['조작','Moves'])+' '+game.moves;
    undo.disabled = !game.canUndo;
    reset.disabled = !game.moves || reading.complete;
    help.disabled = reading.complete;
    help.textContent = hint ? t(['힌트 실행','Apply hint']) : t(['한 수 힌트','Hint']);
    help.className = hint ? 'primary' : '';
    normals.setAttribute('aria-pressed',String(showNormals));
    pin.setAttribute('aria-pressed',String(!!pinned));
    pin.textContent = pinned ? t(['보관 해제','Unpin']) : t(['측정 보관','Pin reading']);
    const feedback = symptom(board,reading,t);
    const illustration = [aquarium,waveguide,harbourPrism][board.mode];
    diagram.replaceChildren(illustration(board,reading,t(board.name)+' / '+feedback,showNormals));
    status.className = reading.complete ? 'wa-passed' : 'wa-alert';
    status.textContent = hint ? t(fields[hint.index])+' → '+format(hint.index,hint.value)+' / '+feedback : feedback;
    stored.replaceChildren();
    if (pinned) {
      const card = node('div','wa-panel');
      card.append(node('strong','',t(['보관한 측정값','Pinned reading'])),
        node('div','wa-note',pinned.values.map((v,i)=>t(fields[i])+' '+format(i,v)).join(' / ')),
        metering(readings(board,pinned.reading,t)));
      stored.append(card);
    }
    const rows = fields.map((label,i) => stepper(i,t(label),board.ranges[i],values[i],
      v=>format(i,v),t,hint?.index === i ? hint.value : undefined));
    settings.replaceChildren(...rows,metering(readings(board,reading,t)));
    if (reading.complete) {
      for (const item of settings.querySelectorAll('button,select')) item.disabled = true;
    }
    if (focus && !reading.complete) {
      const field = shell.querySelector(focus);
      (field && !field.disabled ? field : help).focus({preventScroll:true});
    }
  }

  function modify(index,value,focus) {
    if (!active || !game.set(index,value)) return;
    hint = null;
    view(focus);
    if (game.reading.complete && !game.protectedDraft) finish({moves:game.moves});
  }

  function click(e) {
    const b = e.target.closest('button');
    if (!active || !b || b.disabled) return;
    const key = b.dataset.action;
    const focus = '[data-action="'+key+'"]';
    if (key === 'hint') {
      if (hint) return modify(hint.index,hint.value,focus);
      hint = game.hint();
    } else if (key === 'lines') showNormals = !showNormals;
    else if (key === 'pin') pinned = pinned ? null : {values:game.values,reading:game.reading};
    else if (key === 'undo' || key === 'reset') {
      game[key]();
      hint = null;
    } else if (/^(more|less)-[012]$/.test(key)) {
      const index = Number(key.at(-1));
      return modify(index,game.values[index]+(key.startsWith('more') ? 1 : -1),focus);
    } else return;
    view(focus);
  }
  function change(e) {
    const index = Number(e.target.dataset.index);
    if (Number.isInteger(index)) modify(index,Number(e.target.value),'select[data-index="'+index+'"]');
  }
  function step() {
    if (!active) return false;
    const plan = game.hint();
    if (!plan) return false;
    const direction = plan.value > game.values[plan.index] ? 'more-' : 'less-';
    const target = shell.querySelector('[data-action="'+direction+plan.index+'"]');
    if (!target || target.disabled) return false;
    target.click();
    return true;
  }
  shell.addEventListener('click',click);
  shell.addEventListener('change',change);
  tools.step = step;
  view();
  return () => {
    active = false;
    shell.removeEventListener('click',click);
    shell.removeEventListener('change',change);
    if (tools.step === step) delete tools.step;
  };
}
