import {element} from '../../directory-controls.js';
import {visible} from './bands.js';
import {follows} from './lineup.js';
import {ink, seals, stringLights} from './paper.js';

function rowName(t, index) {
  return t('종이띠', 'Band') + ' ' + (index + 1);
}

export function repairPage(view, design, offset) {
  const {root, t, press, names} = view;
  const seal = design.mark;
  element('p', root, t('줄마다 아래쪽 색종이를 돌려 위의 작은 무늬와 맞추세요.',
    'Turn the bright paper on each band to match the small pattern above it.'));
  if (design.links.some(Boolean)) {
    element('p', root, t('화살표 옆의 +는 아래 띠도 같은 방향으로, −는 반대로 돌려요. 위에서부터 맞추세요.',
      'A + also turns the next band the same way. A − turns it back. Start at the top.'));
  }
  const board = element('div', root, null, 'lp-bands');
  const left = t('왼쪽으로 한 칸', 'One place left');
  const right = t('오른쪽으로 한 칸', 'One place right');
  const label = ids => ids.map(id => names[id]).join(', ');
  for (let row = 0; row < offset.length; row++) {
    const strip = element('div', board, null, 'lp-band');
    const current = visible(design, offset, row);
    const target = design.design[row];
    const link = design.links[row];
    const coupling = link === 1 ? '+' : link === -1 ? '−' : '';
    const title = rowName(t, row);
    const notice = link === 1 ? t('아래 띠 같은 방향', 'Next band follows') :
      link === -1 ? t('아래 띠 반대 방향', 'Next band reverses') : '';
    function arrow(turn) {
      const text = turn === 1 ? coupling + '›' : '‹' + coupling;
      const name = turn === 1 ? right : left;
      const btn = press(strip, text, {type:'turn', row, turn}, 'shift-' + row + '-' + turn);
      btn.setAttribute('aria-label', [title, name, notice].filter(Boolean).join(', '));
      if (!offset[row]) btn.className = 'lp-glow';
    }
    arrow(-1);
    const face = element('div', strip, null, 'lp-cross');
    const matched = !offset[row] ? t('완성된 띠', 'Matched band') : t('맞출 띠', 'Unmatched band');
    const messages = [title, matched, t('도안', 'Pattern'), label(target), t('현재 무늬', 'Current pattern'), label(current)];
    face.setAttribute('role', 'img');
    face.setAttribute('aria-label', messages.join(' / '));
    for (const id of [...target, ...current]) ink(element('span', face, seals[id]), id);
    arrow(1);
  }
  const total = offset.filter(x => !x).length;
  const mark = seals[seal] + ' ' + names[seal];
  const progress = [mark, t('맞춘 띠', 'Matched bands') + ' ' + total + '/' + offset.length];
  element('p', root, progress.join(' / '), 'lp-ok').setAttribute('role','status');
  if (total === offset.length) {
    element('p', root, t('등에 불이 들어왔어요. 이 무늬를 행렬에 보냅니다.',
      'The lantern is lit. Send its motif to the procession.'));
  }
}

export function repairGuide(t, move, design) {
  const action = move.turn === 1 ? t('오른쪽으로 한 칸', 'One place right') :
    t('왼쪽으로 한 칸', 'One place left');
  return [rowName(t, move.row), action, t('큰 표시와 작은 표시의 위치를 맞추세요.',
    'Line up the large seal and its small twin.'), seals[design.mark]].join(' / ');
}

function describe(t, clue, names) {
  const a = names[clue.a], b = names[clue.b];
  switch (clue.kind) {
    case 'first': return a + ' / ' + t('맨 앞에서 행렬을 이끕니다.', 'Leads the entire line.');
    case 'last': return a + ' / ' + t('맨 뒤에서 행렬을 닫습니다.', 'Closes the line.');
    case 'centre': return a + ' / ' + t('양옆에 등이 하나씩 있어요.', 'Has a neighbour on each side.');
    case 'before': return a + ' → ' + b + ' / ' + t('앞서 출발해요. 사이에 다른 등이 있어도 돼요.',
      'First precedes second, with room for others in between.');
    case 'leads': return a + ' → ' + b + ' / ' + t('바로 앞에 서요.', 'First is immediately ahead of second.');
    case 'neighbours': return a + ', ' + b + ' / ' + t('서로 붙어 가요.', 'Stand together.');
    case 'apart': return a + ', ' + b + ' / ' + t('사이에 다른 등 하나만 둬요.', 'Leave exactly one lantern between them.');
    case 'separate': return a + ', ' + b + ' / ' + t('서로 붙을 수 없어요.', 'Keep apart.');
  }
}

export function fleetPage(view, train, line) {
  const {root, names, t, press} = view;
  element('p', root, t('대기 중인 등을 눌러 빈자리를 앞에서부터 채우세요. 줄에 선 등은 누르면 빠집니다.',
    'Choose a waiting lantern for the first gap. Press one in the line to remove it.'));
  const board = element('div', root, null, 'lp-ledger');
  let remaining = 0;
  let conflicts = 0;
  for (const clue of train.clues) {
    const flag = follows(line, clue);
    const verdict = flag === true ? '✓ ' : flag === false ? '× ' : '? ';
    const tone = flag === true ? 'lp-ok' : flag === false ? 'lp-error' : '';
    if (flag === null) remaining++;
    if (flag === false) conflicts++;
    element('p', board, verdict + describe(t, clue, names), tone);
  }
  const vacant = line.indexOf(null);
  const lineLabel = t('출발 순서', 'Marching order');
  const name = id => seals[id] + ' ' + names[id];
  element('p', root, lineLabel);
  const row = element('div', root, null, 'lp-tokens');
  for (const [i, id] of line.entries()) {
    const empty = id === null;
    const title = empty ? (i === vacant ? t('다음 자리', 'Next') : '...') : name(id);
    const slot = press(row, (i + 1) + ' ' + title, {type:'move', id}, 'slot-' + i);
    if (empty) {
      slot.disabled = true;
      slot.className = i === vacant ? 'lp-empty lp-next-slot' : 'lp-empty';
    } else {
      slot.className = 'lp-full';
      slot.setAttribute('aria-label', [i + 1, names[id], t('줄에서 빼기', 'Remove from line')].join(' / '));
      ink(slot, id);
    }
  }
  if (vacant !== -1) {
    element('p', root, t('출발 대기', 'Waiting lanterns'));
    const pool = element('div', root, null, 'lp-tokens');
    for (const id of train.tray) {
      if (line.includes(id)) continue;
      const token = press(pool, name(id), {type:'move', id}, 'pick-' + id);
      ink(token, id);
      token.className = 'lp-full';
    }
  } else if (!conflicts) stringLights(root, line, line.map(id => names[id]).join(', '));
  const status = conflicts ? t('어긋난 단서', 'Conflicting clues') + ' ' + conflicts :
    vacant === -1 ? t('출발 순서가 정해졌어요.', 'The line is ready.') :
    t('남은 단서', 'Clues still open') + ' ' + remaining;
  element('p', root, status, conflicts ? 'lp-error' : 'lp-ok').setAttribute('role','status');
}

export function fleetGuide(t, move, names) {
  const option = move.remove ? t('줄에서 빼기', 'Remove from line') : t('줄에 넣기', 'Add to line');
  return [move.slot + 1, names[move.id], option].join(' / ');
}
