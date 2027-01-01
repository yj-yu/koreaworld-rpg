import { checkAbort } from '../abort.js';
import { read } from '../lookup.js';
import { appendStop, MAX_STOPS } from './plan.js';
import { button, direction, itinerary } from './view.js';
import { bucket, decodeBoard, stop } from './bus-page.js';
export { decodeBoard };

const SIZE = 6;
const LINES = 12;
const nav = html => '<nav class=kr>' + html + '</nav>';

function index(value, limit) {
  if (!/^(0|[1-9]\d*)$/.test(value) || +value >= limit) throw Error('Unknown bus choice');
  return +value;
}

async function board(anchor, { signal, assetUrl }) {
  checkAbort(signal);
  // Only a verified continuation may omit the ordinary shelter read.
  if (!anchor[6]?.bus || anchor[6].roadOnly !== true) {
    const file = 'korea/bus-links/' + bucket(anchor[3], anchor[4]) + '.json';
    const url = assetUrl ? assetUrl(file) : new URL('../../../' + file, import.meta.url);
    const rows = await read(url, signal, 32768);
    checkAbort(signal);
    const links = decodeBoard(rows, anchor);
    if (links.length || !anchor[6]?.bus) return links;
  }
  const { roadBoard } = await import('./local-board.js');
  return roadBoard(anchor, { signal, assetUrl });
}

function pageNav(action, n, size, length) {
  if (length <= size) return '';
  return (n ? button(action + ':' + (n - 1), '이전') : '') +
    '<b>' + (n + 1) + ' / ' + Math.ceil(length / size) + '</b>' +
    ((n + 1) * size < length ? button(action + ':' + (n + 1), '다음') : '');
}

// Only matching directions survive a page read. Changing direction or
// viewing more line numbers is local, adding a stop releases the board.
export async function busGuide(command, value, state, context) {
  const { base, stops } = state;
  const { enN, signal } = context;
  const anchor = stops.at(-1);
  if (anchor[1].split(',')[0] !== stop) throw Error('Expected a bus stop');
  const title = button('back', '뒤로') + '<b>' + enN(anchor[0]) + '</b>';
  let { links, page = 0, target, linePage = 0 } = state;
  if (command === 'bus') {
    try {
      links = await board(anchor, context);
    } catch {
      checkAbort(signal);
      const head = nav(title + '<b role=alert>노선을 불러오지 못했습니다.</b>' + button('bus', '다시 시도'));
      return { head, rows: [], access: { base, stops } };
    }
    page = 0;
    target = undefined;
  } else if (!links) throw Error('No open bus board');
  else if (command === 'buspage') {
    page = index(value, Math.ceil(links.length / SIZE));
    target = undefined;
  } else if (command === 'busnext') {
    target = index(value, links.length);
    linePage = 0;
  } else if (command === 'buslines' && target !== undefined) {
    linePage = index(value, Math.ceil(links[target].lines.length / LINES));
  } else if (command === 'busadd' && target !== undefined) {
    return itinerary({ base, stops: appendStop(stops, links[target].row) }, context);
  } else throw Error('Invalid bus action');

  let html = title;
  if (!links.length) html += '<b>연결된 다음 정류장 자료가 없습니다.</b>';
  else if (target === undefined) {
    html += '<b>다음 정류장별 노선입니다. 양쪽 정류장이 함께 표시될 수 있습니다.</b>';
    html += pageNav('buspage', page, SIZE, links.length);
    for (let i = page * SIZE; i < Math.min((page + 1) * SIZE, links.length); i++) {
      const { row, lines } = links[i];
      const detail = direction(anchor, row) + '(' + lines.length + ')';
      html += button('busnext:' + i, '<span>' + enN(row[0]) + '<small>' + detail + '</small></span>');
    }
  } else {
    const { row, lines, confirmed } = links[target];
    html += button('buspage:' + page, '다음 정류장 선택') + '<b>→ ' + enN(row[0]) + '</b>';
    if (stops.length < MAX_STOPS && !stops.some(s => s[3] === row[3] && s[4] === row[4])) {
      html += button('busadd', '다음 정류장을 일정에 추가');
    }
    html += '<b>게임 노선 자료이며 실시간 운행 정보가 아닙니다.</b>';
    if (confirmed < lines.length) html += '<b>* 정류장 순서가 추정된 노선입니다.</b>';
    html += pageNav('buslines', linePage, LINES, lines.length);
    for (let i = linePage * LINES; i < Math.min(lines.length, (linePage + 1) * LINES); i++) {
      html += '<b>' + enN(lines[i]) + (i >= confirmed ? ' *' : '') + '</b>';
    }
  }
  return { head: nav(html), rows: [], access: { base, stops, links, page, target, linePage } };
}
