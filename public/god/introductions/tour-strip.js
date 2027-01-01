import { bounds, pack, setup } from './tour-coach.js';
import { transfer } from './dispatch-route.js';
import { players } from './band-walk.js';

export function memberName(job, i, tr) {
  const person = players[job.crew[i].part];
  return tr(...person.name) + ' / ' + tr(...person.part);
}

export function duty(role, tr) {
  return role === setup ? tr('설치', 'Setup') : role === pack ? tr('철수', 'Packing') : tr('연주만', 'Player');
}

export function risks(job, pass) {
  const { check, close } = bounds(job, pass.i, pass.role);
  const stops = [];
  for (const [trip, deadline, end] of [[pass.go, check, 'check'], [pass.ret, close, 'close']]) {
    for (const [k, leg] of trip.legs.entries()) {
      const next = trip.legs[k + 1];
      const cutoff = next ? next.depart - transfer : deadline;
      stops.push({ leg, cutoff, margin: cutoff - leg.arrive, type: next ? 'connect' : end });
    }
  }
  return stops;
}

export function details(parent, ui, helpers, job, pass, delay) {
  const { add, tr } = ui;
  const { time, city, money } = helpers;
  const { open, check, leave, close } = bounds(job, pass.i, pass.role);
  const wrap = add(parent, 'details');
  add(wrap, 'summary', memberName(job, pass.i, tr) + ' / ' + duty(pass.role, tr) + ' / ' + money(pass.cost));
  add(wrap, 'small', tr('출발 가능 ', 'Free at ') + time(open) + tr(' / 현장 도착 한도 ', ' / Due by ') + time(check));
  add(wrap, 'small', tr('귀가 출발 가능 ', 'Free to leave ') + time(leave) + tr(' / 귀가 한도 ', ' / Home by ') + time(close));
  const type = {
    connect: tr('환승', 'Transfer'), check: tr('공연 준비', 'Soundcheck'), close: tr('귀가', 'Curfew'),
  };
  for (const { leg, margin, type: key } of risks(job, pass)) {
    add(wrap, 'p', time(leg.depart) + ' ' + city(leg.from) + ' → ' + time(leg.arrive) + ' ' + city(leg.to));
    add(wrap, 'small', money(leg.fare) + ' / ' + type[key] + tr(' 여유 ', ' slack ') + margin + tr('분', ' min'),
      margin < delay ? 'warn' : 'ok');
  }
}

export function timeline(parent, ui, helpers, job, group, delay) {
  if (!group.members.length) return;
  const { add, tr } = ui;
  const { city, time } = helpers;
  const box = add(parent, 'article');
  add(box, 'strong', tr('한눈에 보는 이동', 'Tour timeline'));
  add(box, 'small', tr('파랑은 가는 차, 노랑은 공연, 초록은 오는 차입니다. 빨간 선은 지연 시 실패하는 구간입니다.',
    'Blue rides go out, gold marks the show and green rides return. Red marks legs that would fail with the selected delay.'));
  const grid = add(box, 'div');
  grid.style.cssText = 'margin:8px 0;display:grid;gap:5px';
  const min = 360, span = 1080;
  const pct = n => 100 * (n - min) / span + '%';
  const axis = add(grid, 'div');
  axis.style.cssText = 'display:flex;justify-content:space-between;font-size:12px;color:#d0eaea';
  for (const h of [6, 9, 12, 15, 18, 21, 24]) add(axis, 'span', String(h).padStart(2, '0'));
  let weakest;
  for (const pass of group.members) {
    const title = add(grid, 'small', memberName(job, pass.i, tr) + ' / ' + duty(pass.role, tr) +
      ' / ' + time(pass.go.start) + ' ~ ' + time(pass.ret.end));
    title.style.fontVariantNumeric = 'tabular-nums';
    const row = add(grid, 'div');
    row.setAttribute('aria-hidden', 'true');
    row.style.cssText = 'position:relative;height:24px;border-radius:4px;background:repeating-linear-gradient(to right,#31505a 0 1px,#0b202c 1px 16.66667%)';
    function bar(a, b, color, y, h) {
      const patch = add(row, 'span');
      patch.style.cssText = 'position:absolute;left:' + pct(a) + ';right:calc(100% - ' + pct(b) +
        ');background:' + color + ';top:' + y + 'px;height:' + h + 'px;border-radius:2px';
    }
    const limits = bounds(job, pass.i, pass.role);
    bar(limits.check, limits.leave, '#65543a', 6, 12);
    bar(job.curtain, job.curtain + job.duration, '#ffd581', 2, 20);
    for (const risk of risks(job, pass)) {
      const { leg, margin } = risk;
      if (!weakest || weakest.margin > margin) weakest = { ...risk, i: pass.i };
      bar(leg.depart, leg.arrive, leg.arrive <= limits.check ? '#8ddcff' : '#75e3b2', 5, 14);
      if (margin < delay) bar(leg.depart, leg.arrive, '#ff7c73', 18, 5);
    }
  }
  const { leg, margin, i, cutoff } = weakest;
  add(box, 'p', tr('가장 빠듯한 구간 ', 'Tightest leg ') + memberName(job, i, tr), margin < delay ? 'warn' : 'ok');
  add(box, 'small', time(leg.depart) + ' ' + city(leg.from) + ' → ' + city(leg.to) +
    ' / ' + time(leg.arrive) + tr(' 도착, 한도 ', ' due by ') + time(cutoff) + ' (+' + margin + tr('분)', ' min)'));
  for (const pass of group.members) details(box, ui, helpers, job, pass, delay);
}
