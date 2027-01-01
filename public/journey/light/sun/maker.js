import { el, button } from '../dom.js';
import { cells, pressed } from '../shadow/ui.js';
import { surface, box, line, circle, cellName, text, gold, mint, ink } from '../shadow/draw.js';
import { journal } from '../shadow/journal.js';
import { plant } from './charts.js';
import { clock, seasons, times, unit } from './solar.js';
import { crops, heights, courtyards, start, pack, unpack, setTile, daylight } from './courtyard.js';
import { css } from './style.js';

const studio = `
#kw-light .sun-yard { position:relative; width:min(100%,460px); margin:auto; }
#kw-light .sun-yard .kw-sh-glass {
  position:absolute; inset:6.25%; display:grid; grid-template-columns:repeat(7,minmax(0,1fr));
  grid-template-rows:repeat(7,minmax(0,1fr));
}
#kw-light .sun-yard .kw-sh-window { background:none; border:none; padding:0; min-height:0; min-width:0; }
#kw-light .sun-yard .kw-sh-window:is(:hover,:focus-visible) { outline:3px solid white; outline-offset:-4px; }
#kw-light .sun-hours { display:grid; grid-template-columns:repeat(9,minmax(0,1fr)); gap:3px; }
#kw-light .sun-hours button { min-width:0; padding:0; font-size:.94em; }
#kw-light .sun-hours button.day { color:#192e41; background:#ffd58b; }
#kw-light .sun-hours button[aria-pressed=true] { outline:2px solid #83f0dc; outline-offset:0; }
#kw-light .sun-hours button span { display:block; }
#kw-light .sun-layer { display:grid; grid-template-columns:1fr 1fr; gap:6px; }
#kw-light .sun-layer .sun-row { display:grid; grid-template-columns:minmax(0,1fr); }
#kw-light .sun-layer button { font-size:.93em; }
`;

function yard(parent, design, result, frame, selected, totals, description) {
  const art = surface(parent, 480, 480, description);
  box(art, 0, 0, 480, 480, '#163343', 18);
  for (let i = 0; i < 7; i++) {
    text(art, 60 + i * 60, 22, String.fromCharCode(65 + i), 17);
    text(art, 14, 65 + i * 60, i + 1, 17);
  }
  const xy = i => [60 + i % 7 * 60, 60 + Math.floor(i / 7) * 60];
  result.report.forEach(({ count, need }, i) => {
    const [x, y] = xy(i);
    const shade = frame.blocked[i].length;
    const light = totals ? count / 9 : Number(!shade);
    box(art, x - 28, y - 28, 56, 56, '#385674', 7);
    box(art, x - 28, y - 28, 56, 56, '#ffe2a2', 7).setAttribute('opacity', light);
    const crop = design.plants[i];
    if (totals) text(art, x, y + 6, count, 23, light > .5 ? ink : '#fff');
    else if (crop) {
      circle(art, x, y, 19, '#234551');
      plant(art, x, y, 15, crops[crop].color);
    } else circle(art, x, y, 3, shade ? '#a4cbec' : '#ab7144');
    if (need) {
      circle(art, x + 16, y + 15, 11, '#972d50');
      text(art, x + 16, y + 21, need > 0 ? '+' : '−', 18);
    }
    if (design.roofs[i]) {
      const frame = box(art, x - 24, y - 24, 48, 48, 'none', 6);
      frame.setAttribute('stroke', '#c07542');
      frame.setAttribute('stroke-width', 3);
      box(art, x - 27, y - 27, 19, 20, '#843b26', 4);
      text(art, x - 17.5, y - 12, design.roofs[i], 15);
    }
  });
  const [x, y] = xy(selected);
  if (!totals) {
    for (const blocker of frame.blocked[selected]) {
      line(art, ...xy(blocker), x, y, ink, 5);
      line(art, ...xy(blocker), x, y, gold, 2, '4 4');
    }
    const shadow = frame.shadows.find(r => r.i === selected);
    if (shadow) {
      const u = shadow.x * 60 + 30, v = shadow.y * 60 + 30;
      line(art, x, y, u, v, ink, 5);
      line(art, x, y, u, v, mint, 2);
      circle(art, u, v, 7, mint, ink, 2);
    }
  }
  for (const [width, color] of [[7, ink], [4, mint]]) {
    const rim = box(art, x - 28, y - 28, 56, 56, 'none', 8);
    rim.setAttribute('stroke', color);
    rim.setAttribute('stroke-width', width);
  }
}

export function mount({ root, t, tools, restore, save, notify }) {
  const book = journal({ pack, unpack, initial: start(0), restore, save });
  let season = 1, tick = 4, selected = 24, brush = null, totals = false, closed = false;
  const page = el(root, 'section', 'sun-lab');
  el(page, 'style', '', css + studio);
  el(page, 'p', 'sun-intro', t(['식물이나 차양을 골라 칸에 놓으세요. 관찰로 바꾸면 한 칸의 하루를 살펴볼 수 있어요.',
    'Pick a plant or canopy and place it on a square. Switch to Inspect to explore the day at one spot.']));
  if (book.readOnly) notify(t(['이전 마당을 보존하기 위해 저장을 쉬어요.', 'Saving paused to preserve an unreadable garden.']));
  const grid = el(page, 'div', 'sun-layout');
  const display = el(grid, 'div', 'sun-stack');
  const panel = el(grid, 'div', 'sun-stack sun-tools');
  const seasonRow = el(display, 'div', 'sun-row');
  const seasonKeys = seasons.map((name, i) => button(seasonRow, t(name), () => { season = i; draw(); }));
  const scene = el(display, 'div', 'sun-yard');
  const art = el(scene, 'div');
  const update = cells(scene, 7, t(['마당 편집', 'Edit courtyard']), i => {
    selected = i;
    if (brush) book.add(setTile(book.state, brush.layer, i, brush.value));
    draw();
  });
  const strip = el(display, 'div', 'sun-hours');
  const hours = times.map((hour, i) => {
    const key = button(strip, String(hour), () => { tick = i; totals = false; draw(); });
    return { key, icon: el(key, 'span') };
  });
  const now = el(display, 'strong');
  const info = el(display, 'p');
  info.setAttribute('role', 'status');
  const summary = el(panel, 'strong');
  const top = el(panel, 'div', 'sun-row');
  const inspect = button(top, t(['관찰', 'Inspect']), () => { brush = null; draw(); }, 'sun-inspect');
  const heat = button(top, t(['하루 합계', 'Day totals']), () => { totals = !totals; draw(); }, 'sun-total');
  const columns = el(panel, 'div', 'sun-layer');
  const plants = el(columns, 'div', 'sun-row');
  const roofs = el(columns, 'div', 'sun-row');
  el(plants, 'small', '', t(['식물 / 햇빛 목표', 'Plant / sun goal']));
  el(roofs, 'small', '', t(['차양 / 높이', 'Canopy / height']));
  const brushes = [];
  function tool(parent, layer, value, name) {
    const item = { layer, value };
    item.key = button(parent, name, () => { brush = item; draw(); }, 'sun-brush');
    brushes.push(item);
  }
  crops.forEach((crop, i) => tool(plants, 'plants', i, t(crop.name) + (i ? ' ' + crop.min + '~' + crop.max : '')));
  heights.forEach((height, i) => tool(roofs, 'roofs', i, i ? i + ' / ' + unit(height) : t(['차양 제거', 'Remove canopy'])));
  el(panel, 'small', '', t(['식물과 차양은 한 칸에 함께 둘 수 있어요. 빨간 +는 빛 부족, −는 빛 과다예요. 차양 왼쪽 위 숫자는 높이 단계예요.',
    'A spot can hold a plant and a canopy. Red + needs more sun, − needs less. The top-left number marks canopy height level.']));
  const history = el(panel, 'div', 'sun-row');
  const undo = button(history, t(['무르기', 'Undo']), () => { book.undo(); draw(); });
  const redo = button(history, t(['다시 실행', 'Redo']), () => { book.redo(); draw(); });
  el(panel, 'small', '', t(['다른 마당으로 바꾸기', 'Load a courtyard']));
  const presets = el(panel, 'div', 'sun-row');
  courtyards.forEach((preset, i) => button(presets, t(preset.name), () => {
    book.add(start(i));
    brush = null;
    draw();
  }));
  const notes = el(page, 'details');
  el(notes, 'summary', '', t(['하루를 읽는 방법', 'Reading a day']));
  el(notes, 'p', '', t(['가상의 북위 38도 마당에서 오전 8시부터 오후 4시까지 한 시간마다 칸 중심에 직사광이 닿는지 아홉 번 확인해요. 식물과 햇빛 목표는 게임용 설정이에요.',
    'In a fictional 38° N courtyard we sample direct sun at each tile center nine times from 08:00 to 16:00. Plants and exposure goals are fictional.']));
  el(notes, 'p', '', t(['하루 합계는 햇빛을 받은 횟수예요. 시간 버튼은 선택한 칸의 기록이에요. 노란 점선은 이 칸을 가린 차양, 민트색 선은 이 칸 차양의 그늘 중심을 가리켜요.',
    'Totals count sunny samples. Time buttons show the selected spot. Gold dashes point to canopies blocking it. A mint line leads to the shadow center cast from here.']));

  function draw() {
    if (closed) return;
    const design = book.state;
    const result = daylight(design, season);
    const frame = result.day[tick];
    const name = i => cellName(7, i);
    const sunny = t(['햇빛', 'Sun']);
    const shade = t(['그늘', 'Shade']);
    const describe = i => {
      const roof = design.roofs[i];
      return t(crops[design.plants[i]].name) + ' / ' + (roof ? unit(heights[roof]) + ' / ' : '') +
        (frame.blocked[i].length ? shade : sunny) + ' / ' + result.report[i].count + '/9';
    };
    const blocked = frame.blocked[selected];
    info.textContent = name(selected) + ' / ' + describe(selected) +
      (blocked.length ? ' / ' + t(['가린 차양', 'Blocked by']) + ' ' + blocked.map(name).join(', ') : '');
    now.textContent = t(seasons[season]) + ' / ' + clock(frame.hour) + ' / ' +
      t(['태양 고도', 'Sun elevation']) + ' ' + Math.round(frame.sky.altitude) + '°';
    summary.textContent = t(['햇빛 목표 달성', 'Sun goals met']) + ' ' + result.happy + '/' + result.planted;
    art.replaceChildren();
    yard(art, design, result, frame, selected, totals, now.textContent + ' / ' + info.textContent);
    update(describe, i => i === selected);
    hours.forEach(({ key, icon }, i) => {
      const sun = !result.day[i].blocked[selected].length;
      icon.textContent = sun ? '☀' : '☾';
      key.classList.toggle('day', sun);
      key.setAttribute('aria-label', clock(times[i]) + ' ' + (sun ? sunny : shade));
      pressed(key, i === tick);
    });
    seasonKeys.forEach((key, i) => pressed(key, i === season));
    brushes.forEach(item => pressed(item.key, brush === item));
    pressed(inspect, !brush);
    pressed(heat, totals);
    undo.disabled = !book.undoable;
    redo.disabled = !book.redoable;
  }
  draw();
  tools.step = () => {
    if (closed) return false;
    brushes[book.state.plants[selected] === 3 ? 2 : 3].key.click();
    scene.querySelectorAll('button')[selected].click();
    return true;
  };
  return () => {
    closed = true;
    delete tools.step;
    book.close();
    page.remove();
  };
}
