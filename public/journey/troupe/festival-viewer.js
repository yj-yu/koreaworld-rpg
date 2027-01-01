import { element, button, select } from '../directory-controls.js';
import { filmTimeline, projector } from './festival-film.js';
import { lookup } from './venues.js';
import { label } from './ledger.js';
import { roles } from './festival-stories.js';
import { souvenirSheet } from './festival-poster.js';

export function festivalViewer(parent, t, signal) {
  const root = element('div', parent, null, 'st-record st-viewing');
  root.hidden = true;
  const title = element('strong', root);
  element('small', root, t('순회 기록으로 다시 만든 장면입니다. 행렬의 박자와 전시 동선은 기록대로 따르고, 일반 공연은 인형의 인사로 표현합니다.',
    'A retelling of your tour. Parade beats and gallery walks replay recorded moves. Stage shows are represented by a puppet bow.'));
  const canvas = element('canvas', root);
  canvas.width = 1200;
  canvas.height = 675;
  const caption = element('p', root);
  const slider = element('input', root);
  slider.type = 'range';
  slider.min = 0;
  slider.step = 1;
  slider.setAttribute('aria-label', t('상영 위치', 'Film position'));
  const controls = element('div', root, null, 'st-tools');
  const back = button(controls, t('앞 장면', 'Previous scene'), () => seek(index - 1));
  const play = button(controls, t('상영 시작', 'Play film'), () => {
    if (request !== null) stop();
    else start();
  });
  const next = button(controls, t('뒤 장면', 'Next scene'), () => seek(index + 1));
  const speed = select(controls, [[.5,'0.5×'], [1,'1×'], [1.5,'1.5×'], [2,'2×']]);
  speed.value = '1';
  speed.setAttribute('aria-label', t('상영 속도', 'Film speed'));
  const clock = element('span', controls);
  const list = element('div', root, null, 'st-tools st-shot-list');
  const message = element('p', root);
  const proof = element('textarea', root);
  proof.readOnly = true;
  proof.setAttribute('aria-label', t('초청작 관람 코드', 'Festival screening code'));
  proof.onfocus = () => proof.select();
  element('small', root, t('이 코드는 마지막 선택 장면까지의 순회 경로와 제작 기록을 포함합니다. 관람만으로 진행 상황이 바뀌지 않습니다.',
    'Includes your route and work through the last selected day. Watching does not alter tour progress.'));
  const poster = element('details', root);
  element('summary', poster, t('기념 상영표 만들기', 'Create a screening poster'));
  const preview = element('div', poster, null, 'st-record');
  let work, timeline, paint, time = 0, index = -1, request = null, last;
  function draw(tick) {
    const frame = timeline.sample(tick);
    time = frame.tick;
    paint(frame);
    slider.value = Math.round(time);
    clock.textContent = (time / 1000).toFixed(1) + ' / ' + (timeline.duration / 1000).toFixed(1) + ' s';
    if (index === frame.index) return;
    index = frame.index;
    back.disabled = index === 0;
    next.disabled = index === timeline.shots.length - 1;
    [...list.children].forEach((b, n) => b.setAttribute('aria-pressed', String(n === index)));
    const clip = frame.clip;
    if (clip) {
      caption.textContent = t('순회일 ', 'Day ') + clip.row.day + ' / ' + t(...lookup.get(clip.town).city) +
        ' / ' + label(t, clip.row) + ' / ' + t(...roles[work.call.parts[index - 1]]);
    } else caption.textContent = index === 0 ? t(...work.call.note) : t(...work.call.endings[work.review.stars - 1]);
    canvas.setAttribute('aria-label', caption.textContent);
  }
  function seek(i) {
    const shot = timeline.shots[i];
    if (!shot) return;
    stop();
    draw(shot.start + shot.length * .5);
  }
  function tick(now) {
    if (signal.aborted || !root.isConnected || !root.getClientRects().length || document.hidden) {
      stop();
      return;
    }
    const delta = Math.max(0, now - last);
    if (delta >= 1000 / 30) {
      draw(time + Math.min(delta, 180) * Number(speed.value));
      last = now;
    }
    if (time >= timeline.duration) stop();
    else request = requestAnimationFrame(tick);
  }
  function stop() {
    if (request !== null) cancelAnimationFrame(request);
    request = null;
    play.textContent = t('상영 시작', 'Play film');
  }
  function start() {
    if (time === timeline.duration) draw(0);
    last = performance.now();
    play.textContent = t('상영 멈춤', 'Pause film');
    request = requestAnimationFrame(tick);
  }
  signal.addEventListener('abort', stop, { once: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); }, { signal });
  slider.oninput = () => { stop(); draw(Number(slider.value)); };
  poster.ontoggle = () => {
    if (!poster.open || preview.childElementCount || !work) return;
    stop();
    const page = souvenirSheet(work, timeline, t);
    preview.append(page);
    const save = element('a', preview, t('상영표 이미지 저장', 'Save poster image'));
    save.href = page.toDataURL('image/png');
    save.download = 'shadow-' + work.call.id + '.png';
  };
  return {
    stop,
    load(entry, code) {
      stop();
      work = entry;
      root.hidden = false;
      timeline = filmTimeline(work);
      index = -1;
      paint = projector(canvas, work, t);
      title.textContent = t(...work.call.title) + ' ' + '★'.repeat(work.review.stars);
      message.textContent = t('선택 장면의 관객 합계 ', 'Guests in selected scenes ') + work.review.guests +
        t(' / 촬영 기간 ', ' / Days covered ') + work.review.span;
      proof.value = code;
      slider.max = timeline.duration;
      list.replaceChildren();
      timeline.shots.forEach((s, i) => {
        const name = s.clip ? t(...lookup.get(s.clip.town).city) : i ? t('끝 장면', 'Finale') : t('표제', 'Title card');
        button(list, (i + 1) + ' ' + name, () => seek(i));
      });
      poster.open = false;
      preview.replaceChildren();
      draw(900);
      root.scrollIntoView({ block: 'nearest' });
    },
  };
}
