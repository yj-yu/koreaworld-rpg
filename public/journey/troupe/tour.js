import { screeningRoom } from './festival-room.js';
import { textileCounter } from './textile-counter.js';
import { residenceOffice } from './residence-office.js';
import { greenRoom } from './green-room.js';
import { galleryRoom } from './gallery-room.js';
import { mailbag } from './post-office.js';
import { element, button, select } from '../directory-controls.js';
import { advance, departure, kit, maxWear, preview, boxOffice, favourites } from './circuit.js';
import { forecasts, weather, days, connections, opens, nextOpening, lookup, nearestHouse } from './venues.js';
import { plays } from './repertoire.js';
import { restorePerformance } from './season.js';
import { atlas } from './atlas.js';
import { logbook, storageDesk, label } from './ledger.js';

const errors = {
  clothMissing: ['직물을 먼저 짜세요.', 'Weave the local fabric first.'],
  quiltMissing: ['조각보를 먼저 완성하세요.', 'Finish the local patchwork first.'],
  wrongTown: ['도시가 맞지 않습니다.', 'Different town.'],
  clothDone: ['행사를 이미 열었습니다.', 'Already held.'],
  fullTeam: ['정원 도달', 'Company full'],
  tired: ['휴식 필요', 'Rest needed'],
  master: ['최고 단계', 'At maximum skill'],
  exhibited: ['이미 전시한 도시', 'Already exhibited here'],
  rest: ['이곳에서 수선 필요', 'Mend here first'], street: ['이곳에서 거리 공연 필요', 'Busk here first'],
  audience: ['이곳에서 공연 필요', 'Perform here first'],
  funds: ['잔액 부족', 'Short of coins'], wear: ['수선 필요', 'Repairs needed'],
  late: ['기간 부족', 'Too late'], dark: ['휴관', 'Closed tonight'], owned: ['보유 중', 'Owned'],
  closed: ['순회 종료', 'Tour over'], unfinished: ['미완성', 'Incomplete'],
};

export function company(parent, t, district, month, season, visit, shelf, festivals, supplies) {
  const root = element('div', parent, null, 'st-company');
  const banner = element('div', root, null, 'st-head');
  const stats = element('div', root, null, 'st-balance');
  const receipt = element('output', root);
  receipt.setAttribute('aria-live', 'polite');
  const help = element('details', root);
  element('summary', help, t('24일 순회 안내', 'The 24-day tour'));
  element('p', help, t('문화 달력에서 고른 달에 출발합니다. 가상 공연장과 요금, 날씨를 이용합니다. 날짜는 행동할 때만 흐릅니다.',
    'Start in the month selected on the calendar. Venues, fares and weather are fictional. Only actions advance time.'));
  element('p', help, t('지역 공연의 네 장면을 마치면 그 작품을 순회 무대에 올릴 수 있습니다. 휴관일에는 거리 공연으로 경비를 마련하세요.',
    'Finish all four scenes of a regional play to bring it on tour. Busk to fund travel on closed nights.'));
  element('p', help, t('다섯 도시 공연, 네 작품 상연, 세 도시의 선호작 공연, 매진 세 번과 관객 260명에 각각 훈장이 있습니다.',
    'Earn medals for five cities, four productions, three local favourites, three sellouts and 260 guests.'));
  const show = element('div', root, null, 'st-record st-box-office');
  const guests = element('details', root, null, 'st-guests');
  const daily = element('div', root, null, 'st-tools st-daily');
  const letters = mailbag(root, t, change, action);
  const staff = greenRoom(root, t, action);
  const residency = residenceOffice(root, t, supplies.rack, action);
  const counter = textileCounter(root, t, supplies, action);
  const galleries = galleryRoom(root, t, supplies, action);
  const map = atlas(root, t, change);
  const direct = element('details', root);
  element('summary', direct, t('바로 가는 교통편', 'Direct connections'));
  const links = element('div', direct, null, 'st-deck');
  const wardrobe = element('details', root);
  element('summary', wardrobe, t('장비 제작소 / 하루 소요', 'Equipment shop / One day per item'));
  const shop = element('div', wardrobe, null, 'st-deck');
  const ledger = logbook(root, t, change);
  const screenings = screeningRoom(root, t, supplies.screenings, supplies.signal);
  const desk = storageDesk(root, t, () => departure(nearestHouse(district).id, month), change);
  let state = desk.initial;
  let choice;
  function change(next) {
    if (!next) return;
    state = next;
    desk.save(next);
    render();
    banner.scrollIntoView({ block: 'nearest' });
  }
  function action(node, title, command) {
    const step = preview(state, command);
    let text = title;
    if (step.error) text += ' / ' + t(...errors[step.error]);
    else {
      if (step.income) text += ' / ' + (step.income > 0 ? '+' : '') + step.income;
      if (step.wear) text += t(' / 마모 ', ' / Wear ') + (step.wear > 0 ? '+' : '') + step.wear;
    }
    const key = button(node, text, () => change(advance(state, command)));
    key.disabled = !!step.error;
  }
  function venue(house) {
    show.replaceChildren();
    const next = nextOpening(house, state.day);
    const when = opens(house, state.day) ? t('오늘 개관', 'Open tonight') :
      next ? t('다음 공연일 ', 'Next show day ') + next : t('이번 순회 휴관', 'Closed for this tour');
    element('strong', show, when + ' / ' + house.seats + t('석', ' seats'));
    element('span', show, t('선호작 ', 'Favourite ') + favourites(house).map(i => t(...plays[i].title)).join(' / '), 'st-audience');
    element('small', show, t(...house.welcome));
    const archive = season.archive;
    if (!archive.length) {
      element('p', show, t('먼저 지역 공연 한 편을 끝내세요. 지금은 거리 공연도 가능합니다.',
        'Complete a regional play first. You can already busk.'));
      button(show, t('지역 공연 열기', 'Open regional plays'), visit);
      return;
    }
    const options = archive.map(row => [row.code, t(...plays[row.index].title) + ' / ' +
      t(...plays[row.index].scenes[row.ending + 4].title) + ' ★' + row.stars]);
    const picker = select(show, options);
    picker.setAttribute('aria-label', t('오늘의 극본', 'Tonight’s script'));
    if (archive.some(row => row.code === choice)) picker.value = choice;
    else picker.value = (archive.find(row => favourites(house).includes(row.index)) || archive[0]).code;
    const estimate = element('div', show, null, 'st-record');
    function quote() {
      choice = picker.value;
      estimate.replaceChildren();
      const info = boxOffice(state, restorePerformance(choice));
      const f = info.factors;
      element('strong', estimate, t('오늘 예상 관객 ', 'Projected guests today ') + info.guests + ' / ' + house.seats);
      element('small', estimate, t('기본 ', 'Base ') + f.base + t(' / 연출 ', ' / Direction ') + f.quality +
        t(' / 명성 ', ' / Fame ') + f.fans + t(' / 선호 ', ' / Favourite ') + f.favourite +
        t(' / 단골 ', ' / Regulars ') + f.regulars + t(' / 겹등 ', ' / Lantern ') + f.lamp +
        t(' / 재공연 ', ' / Repeat ') + f.repeat + t(' / 날씨 ', ' / Weather ') + f.sky);
      element('small', estimate, t('입장료 1 / 대관료 6', 'Ticket 1 / Rental 6'));
      action(estimate, t('공연하기', 'Perform'), 'play:' + choice);
    }
    picker.onchange = quote;
    quote();
  }
  function render() {
    const house = lookup.get(state.at);
    const done = state.day > days;
    const sky = weather(house, state.month, state.day);
    banner.replaceChildren();
    element('strong', banner, t(...house.city) + ' / ' + t(...house.title));
    element('span', banner, done ? t('순회 종료', 'Tour over') : t('출발 월 ', 'Month ') + state.month +
      t(' / 순회일 ', ' / Day ') + state.day + ' / ' + days + ' / ' + t(...forecasts[sky]));
    stats.replaceChildren();
    for (const [name, value] of [
      [t('잔액', 'Coins'), state.coins], [t('마모', 'Wear'), state.wear + '/' + maxWear],
      [t('명성', 'Fame'), state.fame], [t('관객', 'Guests'), state.guests],
    ]) {
      const block = element('div', stats);
      element('small', block, name);
      element('strong', block, String(value));
    }
    const last = state.log.at(-1);
    receipt.textContent = last ? label(t, last) + ' / ' + (last.income > 0 ? '+' : '') + last.income : '';
    letters(state);
    galleries(state);
    counter.refresh(state);
    staff(state);
    residency(state);
    map(state);
    ledger(state);
    screenings.refresh(state);
    show.hidden = guests.hidden = daily.hidden = direct.hidden = wardrobe.hidden = done;
    if (done) return;
    venue(house);
    guests.replaceChildren();
    const winners = shelf.awards;
    const invited = festivals.winners;
    guests.hidden = !winners.length && !invited.length;
    element('summary', guests, t('수상작 초청 공연 ', 'Guest productions ') + (winners.length + invited.length));
    if (winners.length) element('small', guests, t('의뢰한 도시에서 공연하면 최대 15명이 더 옵니다. 대관료는 6입니다.',
      'The commissioning city draws up to 15 extra guests. Rental costs 6.'));
    for (const work of winners) {
      const card = element('div', guests, null, 'st-record');
      const actionCode = 'guest:' + work.call.id + '~' + work.code;
      const result = preview(state, actionCode);
      element('strong', card, t(...work.call.title) + ' ★' + work.stars);
      element('small', card, t(...lookup.get(work.call.house).city) +
        (result.error ? '' : t(' / 예상 관객 ', ' / Expected guests ') + result.guests));
      action(card, t('초청 공연', 'Guest show'), actionCode);
    }
    if (invited.length) {
      element('small', guests, t('조명 공연 대관료는 8입니다. 구름이나 서리가 낀 날에는 관객이 늘고 완충 상자가 있으면 마모가 절반으로 줄어듭니다.',
        'Light shows cost 8 to stage. Clouds or frost draw more guests. A padded case halves wear.'));
    }
    for (const work of invited) {
      const card = element('div', guests, null, 'st-record');
      const actionCode = 'gala:' + work.code;
      const result = preview(state, actionCode);
      element('strong', card, t(...work.call.title) + ' ★' + work.stars);
      element('small', card, t(...lookup.get(work.call.home).city) +
        (result.error ? '' : t(' / 예상 관객 ', ' / Expected guests ') + result.guests));
      action(card, t('조명 공연', 'Light show'), actionCode);
    }
    daily.replaceChildren();
    action(daily, t('거리 공연', 'Busk'), 'street');
    action(daily, t('휴식과 수선', 'Rest and mend'), 'mend');
    links.replaceChildren();
    for (const edge of connections(state.at)) {
      const row = element('div', links, null, 'st-record');
      const trip = preview(state, 'go:' + edge.to);
      element('span', row, t(...edge.title) + ' / ' + (trip.days || edge.days) + t('일', ' days'));
      if (trip.delay) element('small', row, t('강풍으로 하루 지연', 'One day wind delay'));
      action(row, t(...lookup.get(edge.to).city), 'go:' + edge.to);
    }
    shop.replaceChildren();
    for (const item of kit) {
      const row = element('div', shop, null, 'st-record');
      element('span', row, t(...item.note));
      action(row, t(...item.name), 'kit:' + item.id);
    }
  }
  root.hidden = true;
  return {
    counter,
    open() { root.hidden = false; render(); },
    hide() { screenings.stop(); root.hidden = true; },
  };
}
