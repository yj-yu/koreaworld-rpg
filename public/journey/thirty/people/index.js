import { session } from './session.js';
import { clock, duration, walking } from './journey.js';
import { add, button, pressed, group, nowLabel, holdLabel } from './elements.js';
import { street } from './art.js';
import { results } from './results.js';
import { styles } from './style.js';

function routeNote(parent, game, t) {
  const { scene, state } = game;
  const rider = scene.people[state.focus];
  const box = add(parent, 'section', 'route');
  add(box, 'h4', '', t(['오늘의 약속', 'The plan']) + ' / ' + t(rider.destination));
  add(box, 'p', '', t(['만날 수 있는 시간', 'Meeting window']) + ' ' +
    clock(scene, rider.open) + ' ~ ' + clock(scene, rider.close));
  const line = add(box, 'ol', 'stops');
  if (rider.approach) {
    const ready = walking(rider.approach, rider.speed) + 3;
    add(line, 'li', '', t(['정류장까지', 'To the stop']) + ' ' + rider.approach + ' m / ' +
      t(['승차 준비까지', 'Ready in']) + ' ' + duration(ready));
  }
  add(line, 'li', '', t(scene.stops[rider.stop].name) + ' / ' + t(['하차', 'Get off']));
  if (rider.transfer) {
    const link = rider.transfer;
    add(line, 'li', '', t(['환승 도보', 'Walk to transfer']) + ' ' + link.meters + ' m / ' +
      t(['목표 출발', 'Aiming for']) + ' ' + clock(scene, link.reference));
    add(line, 'li', '', t(link.name) + ' / ' + t(['두 번째 하차', 'Second stop']));
  }
  add(line, 'li', '', t(['마지막 도보', 'Final walk']) + ' ' + rider.walk + ' m');
}

function observe(page, game, t, repaint) {
  const { scene, state } = game;
  const active = scene.people[state.focus];
  const heard = state.heard[state.focus];
  const panorama = add(page, 'div', 'panorama');
  street(panorama, scene, state.level)(state.focus);
  add(page, 'p', 'scene', t(scene.scene));
  const picks = group(page, 'people', t(['세 사람 중 시점 고르기', 'Choose a viewpoint']));
  scene.people.forEach((person, i) => {
    const key = button(picks, 'person', '', () => {
      if (game.focus(i)) repaint('person');
    });
    pressed(key, i === state.focus);
    add(key, 'b', '', i + 1);
    const title = add(key, 'span', '', t(person.label));
    const position = i === 0 ? t(['정류장 밖', 'Approaching']) : t(['버스 안', 'On board']);
    add(title, 'small', '', position + (state.heard[i] ? ' ✓' : ''));
  });

  const content = add(page, 'div', 'talk');
  const speech = add(content, 'section', 'speech');
  const current = add(speech, 'h3', '', t(active.label) + ' / ' + t(['지금 내 눈에는', 'What I see']));
  current.tabIndex = -1;
  add(speech, 'p', 'observation', t(active.sight));
  if (heard) {
    add(speech, 'p', 'question', t(active.question));
    add(speech, 'blockquote', '', t(active.reply));
  }
  if (heard === 2) add(speech, 'blockquote', '', t(active.aside));
  if (heard < 2) {
    button(speech, 'ask', heard ? t(['조금 더 들려주세요.', 'Tell me a little more.']) : t(active.question), () => {
      if (game.ask()) repaint('reply');
    });
  }

  const info = add(content, 'div', 'info');
  if (heard) routeNote(info, game, t);
  else {
    add(info, 'h4', '', t(['잠시 멈춘 시간', 'Time is paused']));
    add(info, 'p', 'muted', t(['사람을 골라 한마디 물어보세요. 다른 사람과 더 이야기해도 시간은 흐르지 않아요.',
      'Choose someone and ask a question. You can talk to all three while the clock is paused.']));
    add(info, 'p', 'muted', t(['다음 버스 출발', 'Following bus']) + ' ' + clock(scene, scene.interval));
  }
  const decision = add(page, 'section', 'decision');
  add(decision, 'h3', '', t(['앞문을 닫을까요?', 'Close the front door?']));
  add(decision, 'p', 'muted', game.canChoose ?
    t(['어느 쪽을 골라도 두 저녁을 나란히 살펴볼 수 있어요.',
      'Either choice opens both evenings for comparison.']) :
    t(['한 사람의 대답을 들으면 선택할 수 있어요.', 'Listen to one answer to unlock the choice.']));
  const buttons = add(decision, 'div', 'actions');
  for (const hold of [false, true]) {
    const key = button(buttons, hold ? 'hold' : 'now', t(hold ? holdLabel : nowLabel), () => {
      if (game.decide(hold)) repaint('results');
    });
    add(key, 'small', '', clock(scene, hold ? 30 : 0));
    key.disabled = !game.canChoose;
  }
  return current;
}

export function mount({ root, level, en, data, save, finish, exit }) {
  const t = pair => pair[en ? 1 : 0];
  const game = session(level, data, save);
  const wrapper = add(root, 'div');
  wrapper.className = 'ts-people';
  wrapper.lang = en ? 'en' : 'ko';
  add(wrapper, 'style', '', styles);
  const header = add(wrapper, 'header', 'top');
  add(header, 'strong', '', t(game.scene.origin));
  add(header, 'span', 'clock', clock(game.scene));
  add(wrapper, 'p', 'fiction', t(['서울을 배경으로 한 가상 이야기예요. 장소와 시각, 이동 결과는 추정이에요.',
    'A fictional Seoul story. Places, times and journeys are estimates.']));
  if (game.readOnly) {
    add(wrapper, 'p', 'warning', t(['이 초안을 읽을 수 없어 임시로 진행해요. 기존 초안을 덮어쓰지 않아요.',
      'This draft format is unsupported. You can explore without overwriting it.']));
  }
  const page = add(wrapper, 'div', 'page');
  const footer = add(wrapper, 'footer', 'back');
  let closed = false;
  button(footer, 'exit', t(['목록으로', 'Back to stories']), () => {
    if (closed) return;
    closed = true;
    exit();
  });
  function complete() {
    if (closed || !game.completion || game.readOnly) return;
    closed = true;
    finish(game.completion);
  }
  function paint(destination) {
    if (closed) return;
    page.replaceChildren();
    const primary = game.completion ? results(page, game, t, paint, complete) :
      observe(page, game, t, paint);
    if (game.readOnly && game.completion && !game.diary.open) page.querySelector('.ts-people-finish').disabled = true;
    if (!destination) return;
    let target = primary;
    if (['person', 'traveler', 'pace'].includes(destination)) {
      target = page.querySelector('.ts-people-' + destination + '[aria-pressed="true"]');
    } else if (destination === 'reply') {
      target = page.querySelector('blockquote:last-of-type');
      target.tabIndex = -1;
    }
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  paint();
  return () => {
    closed = true;
    wrapper.remove();
  };
}
