import { node, button } from '../../mirror/view.js';
import { style } from '../../water/style.js';
import { metering } from '../../water/index.js';
import { deg, signed } from '../../water/language.js';
import { titles, descriptions } from './meta.js';
import { departures, motifs } from './script.js';
import { rail, upper, lower } from './passage.js';
import { watch } from './watch.js';
import { painting } from './painting.js';

const extra = `
#kw-light .wa-room .wn-line { display:flex; align-items:center; gap:8px; justify-content:space-between; }
#kw-light .wa-room .wn-line button { flex:0 0 44px; padding:0; font-size:22px; }
#kw-light .wa-room .wn-line strong { text-align:center; }
#kw-light .wa-room .wn-heading { display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; }
#kw-light .wa-room .wn-end { background:#153f44; padding:12px; border-radius:12px; }
#kw-light .wa-room .wn-story { color:#d9e7fc; margin:7px 0; }
#kw-light .wa-room .wn-label { font-variant-numeric:tabular-nums; }
#kw-light .wa-room .wn-tide { flex:1; }
`;

const knobs = [
  ['위 거울 위치','Upper rail'],
  ['A 위 거울 각도','A Upper tilt'],
  ['B 아래 거울 각도','B Lower tilt']
];
const tides = [['낮은 물','Low water'],['높은 물','High water']];
const feedback = {
  trapped:['빛이 수면에서 전반사했어요. 아래 거울 각도를 줄여 보세요.',
    'Total reflection at the surface. Try a lower angle for mirror B.'],
  edge:['빛이 수조 옆으로 샜어요. 출구가 등불 쪽을 향해야 해요.',
    'Light reached the tank wall. Aim the outgoing beam toward the lantern.'],
  miss:['빛이 아래 거울을 비껴갔어요. 위 거울의 위치나 각도를 바꾸세요.',
    'The beam missed the lower mirror. Move or tilt the upper mirror.'],
  return:['빛이 위 거울로 돌아왔어요. 아래 거울 각도를 높여 보세요.',
    'Light returned to the upper mirror. Try a higher angle for mirror B.'],
  post:['물에 잠긴 우체통 틈을 먼저 지나야 해요.',
    'Pass through the submerged mailbox slot first.'],
  lantern:['빛이 등불 아래의 짧은 선을 벗어났어요.',
    'The beam missed the short mark below the lantern.'],
  lit:['등불이 켜졌어요.','Lantern lit.']
};

function format(index,value) {
  if (!index) return String(rail(value));
  return index===1 ? upper(value)+'°' : signed(lower(value),0)+'°';
}

function labNote(t) {
  const guide = node('details','wa-note');
  guide.append(node('summary','',t(['수조 설치 안내','Tank installation notes'])));
  for (const pair of [
    ['위 거울 A에 수평으로 들어온 빛은 거울 각도의 두 배만큼 아래로 꺾여요. 두 거울의 각도는 오른쪽 수평선에서 시계 방향으로 재요.',
      'Mirror A sends horizontal light down by twice its tilt. Measure both tilts clockwise from the rightward horizontal.'],
    ['물의 굴절률은 1.33이에요. 수면에 수직인 선과 빛 사이의 각도가 물속에서는 더 작아져요. 나올 때는 반대예요.',
      'Water has index 1.33. The angle to the surface normal shrinks on entry, then grows on exit.'],
    ['수면 아래에서 약 48.75도를 넘겨 입사하면 빛이 물속으로 전부 반사돼요. 아래 거울 B에서 한 번만 반사한 경로를 찾으세요.',
      'Above about 48.75° from the normal, light reflects back into the water. Use just one reflection at B.'],
    ['수중 우체통은 센서여서 빛을 막지 않아요. 오차가 양수면 빛이 오른쪽에 있어요. ±는 허용 오차예요.',
      'The mailbox is a transparent sensor. Positive offset means right of centre. ± shows tolerance.'],
    ['빛의 밝기 변화와 물결은 무시해요. 배와 그림은 경로 앞에 놓인 장식이에요.',
      'The model neglects intensity changes and ripples. The boat and artwork are foreground decorations.']
  ]) guide.append(node('p','',t(pair)));
  return guide;
}

function meters(tide,result,t) {
  const rows = [[t(['수면 입사와 굴절','Entry and refraction']),deg(Math.abs(result.wet.theta))+' → '+deg(Math.abs(result.wet.next))]];
  if (tide.post!=null) rows.push([t(['우체통 오차','Mailbox offset']),
    signed(result.mailbox.x-tide.post)+' / ±'+tide.gap,result.mailed]);
  if (result.dry) rows.push([t(['출구 입사각','Exit incidence']),deg(Math.abs(result.dry.theta))]);
  rows.push([t(['등불 오차','Lantern offset']),result.offset==null ? '∅' :
    signed(result.offset)+' / ±'+tide.width,result.offset!=null && Math.abs(result.offset)<=tide.width]);
  return metering(rows);
}

export function mount({root,level,t,save,restore,finish,tools}) {
  const game = watch(level,restore,save);
  const shell = node('section','wa-room');
  const heading = node('div','wn-heading');
  const counter = node('span','wa-note');
  heading.append(node('h3','',t(titles[level])),counter);
  const toolbar = node('div','wa-tools');
  const undo = button('undo',t(['되돌리기','Undo']));
  const reset = button('reset',t(['처음부터','Restart']));
  const guide = button('guides',t(['보조선','Guides']));
  const tip = button('hint',t(['한 수 힌트','Hint']));
  toolbar.append(undo,reset,tip,guide);
  const body = node('div','wa-body');
  const graphic = node('div','wa-stack');
  const diagram = node('div');
  const note = node('div','wa-note');
  note.setAttribute('role','status');
  const conditions = node('div','wa-tools');
  const summary = node('div');
  if (level===3) graphic.append(conditions);
  graphic.append(diagram,note,summary);
  const panel = node('div','wa-panel');
  const art = node('div','wa-tools');
  const label = node('strong','',t(['등불 무늬 선택','Choose a lantern']));
  const advice = node('div','wa-note',t(['무늬마다 다른 위치에서 불이 켜져요. 한 무늬를 완성해 배를 보내세요.',
    'Each design has its own target. Light either design and launch the boat.']));
  const dials = node('div','wa-stack');
  const launch = button('act-7',t(['종이배 보내기','Launch boat']),'primary');
  const warning = node('div','wa-alert');
  warning.setAttribute('role','status');
  panel.append(label,art,advice,dials,warning,launch);
  body.append(graphic,panel);
  shell.append(heading,node('p','wn-story',t(descriptions[level])),toolbar,body,labNote(t));
  if (game.protect) {
    if (restore?.v>1) window.dispatchEvent(new Event('koop:skew'));
    heading.after(node('p','wa-alert',t(['이전 기록을 보호하려고 지금은 저장하지 않아요.',
      'Saving paused to protect an unreadable record.'])));
  }
  root.replaceChildren(node('style','',style+extra),shell);

  let active = true;
  let tide = 0;
  let hint = null;
  let guides = true;
  const action = key => shell.querySelector('[data-action="'+key+'"]');

  function render(focus) {
    const {board,values,report,sent} = game;
    const current = report.reports[tide];
    counter.textContent = t(['조작','Moves'])+' '+game.moves;
    undo.disabled = !game.canUndo;
    reset.disabled = !game.moves || sent;
    tip.disabled = sent;
    tip.textContent = hint===null ? t(['한 수 힌트','Hint']) : t(['힌트 실행','Apply hint']);
    tip.className = hint===null ? '' : 'primary';
    guide.setAttribute('aria-pressed',String(guides));
    art.replaceChildren(...motifs.map((name,i)=>{
      const btn = button('choose-'+i,t(name));
      btn.setAttribute('aria-pressed',String(i===board.motif));
      btn.disabled = sent;
      return btn;
    }));
    if (level===3) {
      conditions.replaceChildren(...tides.map((pair,i)=>{
        const ok = report.reports[i].complete;
        const btn = button('tide-'+i,t(pair)+(ok ? ' ✓' : ' ○'),'wn-tide');
        btn.setAttribute('aria-pressed',String(i===tide));
        return btn;
      }));
    }
    diagram.replaceChildren(painting(game,tide,t(titles[level])+' / '+t(feedback[current.reason]),guides));
    note.className = sent ? 'wn-end' : current.complete ? 'wa-passed' : 'wa-alert';
    note.textContent = sent ? t(departures[level][board.motif]) : t(feedback[current.reason]);
    summary.replaceChildren(meters(board.tides[tide],current,t));
    dials.replaceChildren(...knobs.map((pair,i)=>{
      const row = node('div','wa-cell');
      const [min,max] = board.ranges[i];
      if (min===max) {
        row.append(node('span','wa-note',t(pair)+' / '+format(i,values[i])+' ('+t(['고정','Fixed'])+')'));
        return row;
      }
      const line = node('div','wn-line');
      const left = 1+i*2;
      const minus = button('act-'+left,'−',hint===left ? 'wa-hint' : '');
      const plus = button('act-'+(left+1),'+',hint===left+1 ? 'wa-hint' : '');
      minus.disabled = sent || values[i]===min;
      plus.disabled = sent || values[i]===max;
      minus.setAttribute('aria-label',t(pair)+' '+t(['줄이기','Decrease']));
      plus.setAttribute('aria-label',t(pair)+' '+t(['늘리기','Increase']));
      line.append(minus,node('strong','wn-label',format(i,values[i])),plus);
      row.append(node('span','wa-note',t(pair)),line);
      return row;
    }));
    launch.disabled = sent || !report.complete;
    launch.textContent = sent ? t(['출발했어요','Launched']) : t(['종이배 보내기','Launch boat']);
    if (sent) warning.textContent = '';
    else if (report.complete) warning.textContent = t(['준비됐어요! 배를 보내세요.','Ready! Launch the boat.']);
    else if (hint!==null) {
      const i = Math.floor((hint-1)/2);
      warning.textContent = t(knobs[i])+' → '+format(i,values[i]+(hint%2 ? -1 : 1));
    } else if (current.complete) warning.textContent = t(['다른 수위도 동시에 맞춰 주세요.','Match the other water level at the same time.']);
    else warning.textContent = '';
    if (focus && !sent) {
      const target = action(focus);
      (target && !target.disabled ? target : tip).focus({preventScroll:true});
    }
  }

  function move(cmd,key) {
    if (!game.act(cmd)) return;
    hint = null;
    render(key);
    if (game.sent && !game.protect) finish({moves:game.moves});
  }

  function click(event) {
    const btn = event.target.closest('button');
    if (!active || !btn || btn.disabled) return;
    const key = btn.dataset.action;
    if (key==='guides') guides = !guides;
    else if (key.startsWith('tide-')) tide = Number(key.at(-1));
    else if (key.startsWith('choose-')) {
      if (game.board.motif!==Number(key.at(-1))) move(0,key);
      return;
    } else if (key.startsWith('act-')) return move(Number(key.at(-1)),key);
    else if (key==='hint') {
      if (hint!==null) return move(hint,key);
      hint = game.hint();
    } else if (key==='undo' || key==='reset') {
      if (key==='undo') game.undo();
      else {
        game.restart();
        tide = 0;
      }
      hint = null;
    }
    render(key);
  }

  function step() {
    if (!active || game.sent) return false;
    const next = action('act-'+game.hint());
    if (!next || next.disabled) return false;
    next.click();
    return true;
  }
  tools.step = step;
  shell.addEventListener('click',click);
  render();
  return () => {
    active = false;
    shell.removeEventListener('click',click);
    if (tools.step===step) delete tools.step;
  };
}
