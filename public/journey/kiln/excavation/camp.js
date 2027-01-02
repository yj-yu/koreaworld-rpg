import { bench } from './rim-board.js';
import { button, element, select } from '../../directory-controls.js';
import { archive } from './archive.js';
import { coordinate, grounds, tools, footprint, count } from './sites.js';
import { available, complete, summary } from './field.js';
import { surface, logScans } from './map.js';
import { notebook } from './notebook.js';

function baseCamp(root, t, session, restart) {
  const box = element('details', root, null, 'kc-dig-camp');
  const label = element('summary', box);
  const options = select(box, grounds.map((item, i) => [i, t(...item.title)]));
  options.setAttribute('aria-label', t('가마터 선택', 'Choose a kiln ground'));
  const number = element('input', element('label', box, t('구역 번호 0~9999', 'Area number 0 to 9999')));
  number.type = 'number';
  number.min = 0;
  number.max = 9999;
  number.value = session.game.state.place.variant;
  options.selectedIndex = session.game.state.place.index;
  const start = button(box, t('새 구역 조사 시작', 'Start a new survey'), () => {
    if (!session.start(options.selectedIndex, number.valueAsNumber)) {
      message.textContent = t('0부터 9999 사이의 정수를 입력하세요.', 'Choose an integer from 0 to 9999.');
      return;
    }
    enter();
  });
  start.className = 'kc-dig-start';
  element('p', box, t('0번 구역이 정규 조사입니다. 다른 번호는 연습용입니다. 시작하기 전에 현재 기록을 복사해 두세요.',
    'Area zero is the main survey. Other numbers are for practice. Copy your log before starting another site.'));
  const records = element('div', box, null, 'kc-scan-results');
  const message = element('output', box);
  function enter() {
    box.open = false;
    message.textContent = '';
    restart();
  }
  return () => {
    label.textContent = t('발굴지 선택과 기록 ', 'Sites and records ') + '★ ' + session.stars + ' / ' + grounds.length * 3;
    records.replaceChildren();
    session.records.forEach((record, i) => {
      const name = t(...grounds[i].title);
      if (!record) {
        element('small', records, name + t(' / 조사 전', ' / No record'));
        return;
      }
      button(records, name + ' / ' + '★'.repeat(record.stars) + t(' / 사용 시간 ', ' / Time spent ') + record.spent, () => {
        if (session.recall(i)) enter();
      });
    });
  };
}

function transfer(root, t, session, restart) {
  const box = element('details', root, null, 'kc-shipping kc-dig-transfer');
  const label = element('summary', box);
  const output = element('textarea', box);
  output.readOnly = true;
  output.setAttribute('aria-label', t('현재 발굴 일지', 'Current field log'));
  const entry = element('textarea', box);
  entry.maxLength = 1216;
  entry.setAttribute('aria-label', t('받은 발굴 일지', 'Incoming field log'));
  const message = element('output', box);
  button(box, t('일지 이어 하기', 'Resume field log'), () => {
    if (!session.load(entry.value.trim())) {
      message.textContent = t('일지 번호와 조사 순서를 확인하세요.', 'Check the site number and sequence of actions.');
      return;
    }
    entry.value = message.textContent = '';
    box.open = false;
    restart();
  });
  return () => {
    output.value = session.game.code;
    label.textContent = session.saved ? t('발굴 일지 교환', 'Exchange field logs') :
      t('기기에 저장하지 못했습니다. 일지를 복사하세요.', 'Could not save locally. Copy your log.');
  };
}

export function camp(root, t, storage) {
  const session = archive(storage);
  const title = element('strong', root);
  const story = element('p', root);
  const sites = baseCamp(root, t, session, restart);
  const help = element('details', root);
  element('summary', help, t('조사 방법과 별 조건', 'Field guide and stars'));
  element('p', help, t('가상의 가마터입니다. 각 줄과 열의 남은 수를 보고 파편이 있을 칸을 고르세요. 칸을 선택해도 시간을 쓰지 않습니다.',
    'These are fictional kiln grounds. Read the remaining totals in each row and column. Selecting a cell costs no time.'));
  element('p', help, t('솔질은 시간 2, 탐색은 1입니다. 탐색은 이미 찾은 파편까지 셉니다. 지도 밖은 조사하지 않습니다.',
    'Brushing costs two time units and a scan costs one. Scans include recovered fragments and ignore cells outside the map.'));
  element('p', help, t('모두 찾으면 별 하나, 시간 안에 마치면 둘, 도움과 헛솔질 없이 시간 안에 마치면 셋입니다. 시간이 지나도 이어 할 수 있습니다.',
    'Finish for one star, stay within time for two, and avoid both help and empty digs within time for three. You may play past the limit.'));
  const tally = element('div', root, null, 'kc-sale-header kc-dig-tally');
  const actions = element('div', root, null, 'kc-tools kc-dig-tools');
  const tip = element('small', root);
  const map = surface(root, t, choose);
  const detail = element('output', root);
  const commands = element('div', root, null, 'kc-tools kc-dig-commands');
  const apply = button(commands, '', () => act(tool, cell));
  const next = button(commands, '', () => act('next', 0));
  const undo = button(commands, t('조사 무르기', 'Undo survey action'), () => move(-1));
  const redo = button(commands, t('조사 되살리기', 'Redo survey action'), () => move(1));
  const notice = element('output', root, null, 'kc-dig-notice');
  const noteArea = element("div", root);
  const notes = notebook(noteArea, t, label, jump, () => act('hint', 0), draw);
  const logs = logScans(root, t, label, scan => jump(scan.cell, scan.tool));
  const rims = bench(root, t, storage);
  const transferLog = transfer(root, t, session, restart);
  let cell = 0, tool = 'brush', keys = [];
  function label(name) {
    if (name === 'brush') return t('솔질', 'Brush');
    if (name === 'mark') return t('추정 표시', 'Mark');
    return t(...tools[name].title);
  }
  function restart() {
    cell = 0;
    tool = 'brush';
    notice.textContent = '';
    notes.reset();
    const { ground, variant } = session.game.state.place;
    title.textContent = t(...ground.title) + ' #' + variant;
    story.textContent = t(...ground.story);
    actions.replaceChildren();
    keys = ['brush', 'mark', ...ground.tools].map(name => ({
      key: button(actions, label(name), () => choose(cell, name)), name,
    }));
    sites();
    transferLog();
    draw();
  }
  function choose(index, name = tool) {
    cell = index;
    tool = name;
    notice.textContent = '';
    draw();
  }
  function jump(index, name) {
    choose(index, name);
    map.focus();
  }
  function move(delta) {
    const game = session.game;
    const { depth } = game.state;
    if (!game.seek(game.cursor + delta)) return;
    if (game.state.depth !== depth) notes.reset();
    notice.textContent = '';
    sync();
  }
  function sync() {
    session.persist();
    sites();
    transferLog();
    draw();
  }
  function act(name, index) {
    const game = session.game;
    if (!game.act(name, index)) return;
    const { depth, layers, place } = game.state;
    const track = layers[depth];
    if (name === 'next') {
      notes.reset();
      cell = 0;
      tool = 'brush';
      notice.textContent = game.state.finished ? t('모든 층을 기록했습니다.', 'All layers documented.') :
        t('다음 층을 열었습니다.', 'Next layer opened.');
    } else if (name === 'brush') {
      notice.textContent = coordinate(place.ground.size, index) + ' / ' +
        (track.recovered & (1 << index) ? t('파편 출토', 'Fragment found') : t('빈 흙', 'Soil'));
    } else if (tools[name]) {
      notice.textContent = label(name) + t(' / 범위 안의 파편 ', ' / Fragments in range ') + track.scans.at(-1).total;
    } else notice.textContent = '';
    sync();
  }
  function draw() {
    const { state, canUndo, canRedo } = session.game;
    const { place, depth, layers, finished } = state;
    const { ground } = place;
    const track = layers[depth];
    const layer = place.layers[depth];
    const done = complete(state);
    const stats = summary(state);
    tally.replaceChildren();
    element('strong', tally, t('조사 층 ', 'Layer ') + (depth + 1) + ' / ' + layers.length +
      ' / ' + t(...ground.finds[depth]) + ' ' + count(track.recovered) + ' / ' + layer.pieces);
    element('span', tally, t('사용 시간 ', 'Time spent ') + stats.spent + ' / ' + place.limit +
      t(' / 헛솔질 ', ' / Empty digs ') + stats.empty + t(' / 도움 ', ' / Help ') + stats.hints);
    if (finished) element('strong', tally, '★'.repeat(stats.stars) + '☆'.repeat(3 - stats.stars) +
      t(' / 전체 파편 ', ' / All fragments ') + stats.found);
    for (const item of keys) {
      item.key.setAttribute('aria-pressed', String(tool === item.name));
      item.key.disabled = done;
    }
    tip.textContent = tools[tool] ? t(...tools[tool].help) : tool === 'brush' ?
      t('칸을 고른 뒤 솔질로 흙을 걷어 내세요.', 'Select a cell and brush away the soil.') :
      t('추정, 제외, 지우기 순으로 바뀝니다. 시간은 들지 않습니다.', 'Cycle through suspected, excluded and clear at no cost.');
    const area = footprint(layer.size, tool, cell);
    const text = area.length ? area.map(i => coordinate(layer.size, i)).join(' ') : coordinate(layer.size, cell);
    detail.textContent = label(tool) + ' / ' + text;
    apply.hidden = done;
    apply.textContent = label(tool) + (tool === 'mark' ? '' : tool === 'brush' ? ' −2' : ' −1');
    apply.disabled = !available(state, { tool, cell });
    next.hidden = !done || finished;
    next.textContent = depth + 1 === layers.length ? t('조사 마치기', 'Finish survey') : t('아래층 열기', 'Open next layer');
    undo.disabled = !canUndo;
    redo.disabled = !canRedo;
    noteArea.hidden = done;
    const view = notes.draw(layer, track, ground.tools, cell, tool);
    map.refresh(layer, track, cell, tool, view);
    logs(layer, track);
    rims(state);
  }
  restart();
  return draw;
}
