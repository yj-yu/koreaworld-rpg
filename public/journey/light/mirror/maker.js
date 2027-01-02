import { compileScene, decode, edit, encode, restoreStudio, revise, template, verify } from './studio.js';
import { gridArt, center } from './grid-art.js';
import { trace } from './trace.js';
import { path, amber } from './art.js';
import { button, node } from './view.js';
import { mountBoard } from './index.js';
import { style } from './style.js';

const messages = {
  invalid: ['MP1 형식과 69자 길이를 확인하세요.', 'Check the MP1 format and length of 69 characters.'],
  many: ['거울 자리는 열 곳까지 놓을 수 있어요.', 'Place up to ten sockets.'],
  close: ['거울 자리 사이를 한 칸 이상 띄우세요. 대각선도 확인하세요.', 'Leave a gap between sockets, including diagonally.'],
  quota: ['시작 거울이 보유량을 넘어요. 수량을 늘리거나 거울을 빼세요.', 'Too many starting mirrors. Increase supply or remove one.'],
  missing: ['광원, 별, 거울 자리가 모두 필요해요.', 'Include a source, a star and a socket.'],
  order: ['번호를 1부터 빠짐없이 놓으세요.', 'Number stamps from 1 without gaps.'],
  ready: ['이미 성공한 배치예요. 시작 거울을 바꿔 보세요.', 'Already solved. Change a starting mirror.'],
  blocked: ['경로가 없어요. 벽과 번호 순서를 살펴보세요.', 'No route. Check walls and stamp order.'],
  short: ['필요한 최소 거울 수', 'Minimum mirror supply']
};
const tiles = [
  ['.', ['지우개', 'Erase']], ['#', ['벽', 'Wall']], ['o', ['빈 자리', 'Socket']],
  ['x', ['╱ 시작', '╱ Start']], ['y', ['╲ 시작', '╲ Start']], ['*', ['별', 'Star']],
  ['>', ['광원 →', 'Lamp →']], ['v', ['광원 ↓', 'Lamp ↓']],
  ['<', ['광원 ←', 'Lamp ←']], ['^', ['광원 ↑', 'Lamp ↑']]
];
const extra = `
#kw-light .lm-room .lm-code, #kw-light .lm-room select {
  font: inherit; color: inherit; background: #101828; padding: 7px;
  min-height: 44px; border-radius: 9px; border: 1px solid #8096b4;
}
#kw-light .lm-room .lm-code { width:100%; font: 15px/1.4 monospace; resize:vertical; }
#kw-light .lm-room .lm-brush { cursor:crosshair; }
#kw-light .lm-room select { max-width:100%; }
`;

function dropdown(pair, choices, t, key) {
  const field = node('select');
  field.setAttribute('aria-label',t(pair));
  field.dataset.field = key;
  for (const [value,label] of choices) field.add(new Option(label,value));
  return field;
}

export function mount({ root, t, save, restore, notify, tools }) {
  const loaded = restoreStudio(restore);
  const protect = restore != null && !loaded;
  let { scene, undo } = loaded || { scene: template, undo: [] };
  const shell = node('section','lm-room');
  const layout = node('div','lm-layout');
  const figure = node('div','lm-figure');
  const brush = node('div','lm-brush');
  const side = node('div','lm-side');
  const status = node('div','lm-status');
  status.setAttribute('role','status');
  const actions = node('div','lm-tools');
  const history = button('undo',t(['되돌리기','Undo']));
  const play = button('play',t(['직접 풀기','Play']),'primary');
  actions.append(history,button('clear',t(['비우기','Clear'])),
    button('sample',t(['예제','Sample'])),button('check',t(['검증','Test'])),play);

  const choices = tiles.map(([token,pair]) => [token,t(pair)]);
  for (let i = 1; i <= 6; i++) choices.push([String(i), t(['번호','Stamp']) + ' ' + i]);
  const tile = dropdown(['도구','Tool'],choices,t,'tile');
  tile.value = '#';
  const numbers = (count,pair,key) => dropdown(pair,Array.from({ length: count },(_,i) =>
    [i + 1, t(pair) + ' ' + (i + 1)]),t,key);
  const col = numbers(9,['열','Col'],'col');
  const row = numbers(7,['행','Row'],'row');
  const quota = numbers(10,['거울 수','Mirrors'],'quota');
  const readout = node('span','lm-muted');
  const place = node('div','lm-tools');
  place.append(col,row,button('place',t(['놓기','Place'])),readout);
  const palette = node('div','lm-tools');
  palette.append(tile,quota);
  const share = node('div','lm-card');
  const code = node('textarea','lm-code');
  const label = t(['교환 코드','Exchange code']);
  code.rows = 4;
  code.maxLength = 128;
  code.spellcheck = false;
  code.setAttribute('aria-label',label);
  const exchange = node('div','lm-tools');
  exchange.append(button('export',t(['코드 만들기','Get code'])),button('import',t(['불러오기','Load'])));
  share.append(node('strong','',label),node('span','lm-muted',t([
    '검증한 코드만 불러올 수 있어요. 코드를 복사해서 친구와 나누세요.',
    'Copy a verified code to share with friends. Only solvable codes can load.'
  ])),code,exchange);
  side.append(node('strong','',t(['설계 규칙','Design rules'])),node('div','lm-muted',t([
    '광원과 별은 하나씩, 번호는 1부터 6까지 선택할 수 있어요. 다시 놓으면 이동해요. 거울 자리는 한 칸씩 띄워 최대 열 곳까지 놓으세요.',
    'Use one lamp and one star. Stamps 1 to 6 are optional. Place these pieces again to move them. Leave a gap between sockets, up to ten in total.'
  ])),share);
  figure.append(palette,brush,place);
  layout.append(figure,side);
  shell.append(node('div','lm-goal',t(['도구를 고르고 판을 누르거나 좌표로 놓으세요. 빛이 번호를 차례로 지나 별에 닿는 퍼즐을 만들어 보세요.',
    'Pick a tool and tap the board or place it by coordinates. Make a path through the stamps in order to the star.'])),actions,status,layout);
  if (protect) {
    if (restore?.v > 1) window.dispatchEvent(new Event('koop:skew'));
    shell.prepend(node('p','lm-alert',t(['이전 설계 보호 중. 지금 편집은 저장하지 않아요.',
      'Protecting an unreadable design. Edits will stay unsaved.'])));
  }
  root.replaceChildren(node('style','',style + extra),shell);
  const cursor = () => (Number(row.value) - 1) * 9 + Number(col.value) - 1;
  function report(check) {
    status.textContent = check.error ? t(messages[check.error]) + (check.need ? ' ' + check.need : '') :
      t(['가능한 경로','Routes']) + ' ' + check.routes + ' / ' + t(['최소 조작','Fewest moves']) + ' ' + check.clicks;
  }
  function draw() {
    history.disabled = !undo.length;
    quota.value = String(scene.limit);
    const id = cursor();
    const board = compileScene(scene);
    const image = gridArt(board,board.start,trace(board,board.start),t(['설계 미리보기','Design preview']));
    const { x, y } = center(id);
    image.append(path('M' + (x-31) + ' ' + (y-31) + 'h62v62h-62Z',amber,4,'none',{'stroke-dasharray':'10 6'}));
    brush.replaceChildren(image);
    readout.textContent = scene.cells[id] === '.' ? t(['빈칸','Empty']) :
      choices.find(([v]) => v === scene.cells[id])[1];
  }
  function commit(change,remember = true) {
    if (change.error) report(change);
    else if (encode(change.scene) !== encode(scene)) {
      if (remember) undo = [...undo.slice(-39),scene];
      scene = change.scene;
      status.textContent = '';
      if (!protect) save({ v:1, current:encode(scene), undo:undo.map(encode) });
    }
    draw();
  }
  col.onchange = row.onchange = draw;
  quota.onchange = () => commit(revise({ ...scene, limit:Number(quota.value) }));
  brush.onclick = e => {
    const box = brush.getBoundingClientRect();
    col.value = String(Math.min(9,1 + Math.floor((e.clientX - box.left) * 9 / box.width)));
    row.value = String(Math.min(7,1 + Math.floor((e.clientY - box.top) * 7 / box.height)));
    commit(edit(scene,cursor(),tile.value));
  };
  let stopPlay = null;
  const step = () => {
    tile.value = scene.cells[cursor()] === '#' ? '.' : '#';
    place.querySelector('button').click();
    return true;
  };
  tools.step = step;
  function tryPlay(board) {
    const container = node('div');
    const host = node('div');
    const back = button('editor',t(['설계로 돌아가기','Back to design']));
    const result = node('div','lm-status');
    result.setAttribute('role','status');
    container.append(back,result,host);
    shell.hidden = true;
    root.append(container);
    stopPlay = mountBoard({
      root:host, t, restore:null, save:() => {}, notify, tools,
      finish:({ moves }) => { result.textContent = t(['시험 성공! 조작 횟수','Test passed! Moves']) + ' ' + moves; }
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
  shell.onclick = e => {
    const key = e.target.closest('button')?.dataset.action;
    if (key === 'place') commit(edit(scene,cursor(),tile.value));
    if (key === 'undo' && undo.length) commit({scene:undo.pop()},false);
    if (key === 'sample') commit({scene:template});
    if (key === 'clear') commit({scene:{ cells:'.'.repeat(63), limit:scene.limit }});
    if (['check','play','export','import'].includes(key)) {
      const next = key === 'import' ? decode(code.value.trim()) : scene;
      const check = verify(next);
      if (!check.error && key === 'import') commit({scene:next});
      report(check);
      if (check.error) return;
      if (key === 'export') {
        code.value = encode(scene);
        code.focus();
        code.select();
      }
      if (key === 'play') tryPlay(check.board);
    }
  };
  draw();
  return () => {
    stopPlay?.();
    if (tools.step === step) delete tools.step;
    shell.onclick = brush.onclick = col.onchange = row.onchange = quota.onchange = null;
  };
}
