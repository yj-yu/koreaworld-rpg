import { blue } from '../cloth/dye.js';
import { panel } from './panel.js';
import { craftTrip } from './trip.js';
import {
  dipOrAir, foldedIndex, keepSample, mark, marked, maskOf, matches, maxDips,
  patternFor, patternsByPlace, sampleAt, startFold, traceSample,
} from './folds.js';

function shade(count) {
  return 'rgb(' + blue(count).map(c => Math.round(255 * Math.sqrt(c))).join(',') + ')';
}

function paint(canvas, s, work) {
  const c = canvas.getContext('2d');
  const paper = s.kind === 'paper';
  const base = paper ? '#ede2c5' : work.wet ? '#627a65' : shade(work.dips);
  c.fillStyle = base;
  c.fillRect(0, 0, 240, 240);
  c.fillStyle = paper ? '#935033' : '#f6efcf';
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      if (!marked(work.mask, foldedIndex(x, y))) continue;
      const cx = 15 + 30 * x;
      const cy = 15 + 30 * y;
      c.beginPath();
      if (paper) {
        c.moveTo(cx, cy - 13);
        c.lineTo(cx + 12, cy);
        c.lineTo(cx, cy + 13);
        c.lineTo(cx - 12, cy);
        c.closePath();
      } else {
        c.arc(cx, cy, 12, 0, Math.PI * 2);
        c.arc(cx, cy, 5, 0, Math.PI * 2, true);
      }
      c.fill();
    }
  }
  c.strokeStyle = '#553c2730';
  c.strokeRect(2, 2, 236, 236);
}

export function startStudio(K, place, valid, words, context) {
  const s = patternFor(place);
  if (!s || !valid()) return;
  const { L, kept } = K;
  const paper = s.kind === 'paper';
  const ui = panel(K, s, valid, paper ? '한지 오리기' : '쪽빛 무늬 염색');
  const { el, row, body, button, note, reset, handle } = ui;
  function preview(parent, studio, work, size) {
    const c = el(parent, 'canvas', '', 'display:block;width:min(100%,' + size + 'px);height:auto');
    c.width = c.height = size === 70 ? 144 : 240;
    if (size === 70) c.getContext('2d').scale(.6, .6);
    c.setAttribute('aria-label', L(studio.title));
    paint(c, studio, work);
    return c;
  }
  const model = { mask: maskOf(s.marks), dips: s.dips || 0 };
  function home() {
    reset(L(s.title));
    preview(body, s, sampleAt(kept, s) || model, 164).style.margin = 'auto';
    note(L(words));
    note(L('두 번 접은 모양으로 연습해요. 실제 공방의 수업과 다를 수 있어요.'));
    button(body, L('본보기 따라 만들기'), () => make(false), true);
    if (sampleAt(kept, s)) button(body, L('내 무늬 만들기'), () => make(true), true);
    button(body, L('한지와 쪽빛 모음'), collection, true);
    button(body, L('공예 여행'), () => craftTrip(K, place, context, ui, home), true);
  }

  function collection() {
    const n = patternsByPlace.filter(h => sampleAt(kept, h)).length;
    reset(L('한지와 쪽빛 모음') + '  ' + n + '/' + patternsByPlace.length);
    const unlocked = sampleAt(kept, s);
    if (unlocked) note(L('보관한 무늬를 이 공방에서 다시 만들 수 있어요. 색은 새로 입혀요.'));
    for (const studio of patternsByPlace) {
      const line = row(body);
      line.style.cssText += ';min-height:80px;border-bottom:1px solid #ddcfb6';
      const info = el(line, 'div', '', 'flex:1');
      el(info, 'strong', L(studio.title));
      el(info, 'div', L(studio.name));
      const sample = sampleAt(kept, studio);
      if (sample) {
        preview(line, studio, sample, 70);
        if (unlocked) button(info, L('무늬 가져오기'), () => {
          const traced = traceSample(kept, studio, s);
          if (traced) make(true, traced);
        }).setAttribute('aria-label', L('무늬 가져오기') + ' ' + L(studio.name));
      } else el(line, 'small', L('미완성'));
    }
    button(body, L('공방으로'), home, true);
  }

  function make(free, initial = startFold()) {
    let work = initial;
    reset(L(s.title));
    const pair = row(body);
    const picture = (label, value) => {
      const side = el(pair, 'div', '', 'min-width:0;text-align:center;flex:1');
      el(side, 'small', L(label));
      const c = preview(side, s, value, 122);
      c.style.margin = 'auto';
      return c;
    };
    if (!free) picture('본보기', model);
    const result = picture('펼친 모습', work);
    const hint = note('');
    hint.setAttribute('aria-live', 'polite');
    const grid = el(body, 'div', '', 'display:grid;grid-template-columns:repeat(4,1fr);gap:4px;max-width:230px;margin:auto');
    const cells = Array.from({ length: 16 }, (_, i) => {
      const b = button(grid, '', () => {
        work = mark(work, i);
        update();
      });
      b.setAttribute('aria-label', L(paper ? '오릴 자리' : '묶을 자리') + ' ' + (i + 1));
      return b;
    });
    const action = paper ? null : button(body, '', () => {
      work = dipOrAir(work);
      update();
    }, true);
    const save = button(body, L(sampleAt(kept, s) ? '이전 작품 교체' : '작품장에 보관'), () => {
      if (keepSample(kept, s, work)) {
        K.save();
        collection();
      }
    }, true);
    const footer = row(body);
    button(footer, L('처음부터'), () => { work = startFold(); update(); });
    button(footer, L('공방으로'), home);

    function update() {
      const locked = work.wet || work.dips > 0;
      const ready = free ? !!work.mask && (paper || work.dips > 0 && !work.wet) : matches(s, work);
      paint(result, s, work);
      cells.forEach((b, i) => {
        const selected = marked(work.mask, i);
        const target = !free && marked(model.mask, i);
        b.disabled = locked;
        b.textContent = selected ? (paper ? '◆' : '◎') : target ? '＋' : '';
        b.setAttribute('aria-pressed', String(selected));
        b.style.background = selected ? paper ? '#844125' : '#164868' : '#e5dbc5';
        b.style.color = selected ? 'white' : '#62402e';
        b.style.boxShadow = target ? 'inset 0 0 0 2px #d79734' : '';
      });
      const aligned = free ? !!work.mask : work.mask === model.mask;
      const canDip = aligned && work.dips < (free ? maxDips : s.dips);
      if (action) {
        action.textContent = L(work.wet ? '바람에 말리기' : '쪽물에 담그기');
        action.disabled = !canDip;
        action.style.opacity = canDip ? 1 : .45;
      }
      hint.textContent = !aligned
        ? L(free ? '원하는 자리를 골라 보세요.' : '테두리가 있는 칸만 골라 보세요.')
        : paper ? L('펼쳐진 무늬를 확인하세요.')
          : L('물들이고 말린 횟수') + ' ' + work.dips + '/' + (free ? maxDips : s.dips);
      save.style.display = ready ? 'block' : 'none';
      grid.style.display = locked ? 'none' : 'grid';
    }
    update();
  }

  home();
  return handle;
}
