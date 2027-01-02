import {workshop} from './workshop.js';

export const fixtures = workshop((draw, ask) => {
  const teams = draw(5, 12);
  const courts = draw(2, 4);
  const minutes = draw(10, 18);
  const each = ask(teams, '-', 1, '',
    `${teams}팀이 서로 한 번씩 만나요. 한 팀의 경기 수는?`,
    `${teams} teams meet each other once. Games per team?`);
  const entries = ask(teams, '*', each, '',
    `${teams}팀이 각각 ${each}회 출전해요. 팀별 출전 횟수의 합은?`,
    `${teams} teams play ${each} times each. Total team appearances?`);
  const matches = ask(entries, '/', 2, '',
    `경기당 두 팀, 총 ${entries}팀 출전. 경기 수는?`,
    `Two teams per match, ${entries} appearances. Matches?`);
  const rounds = ask(matches, 'ceil', courts, '',
    `팀 중복은 무시하고 코트 ${courts}개로 ${matches}경기를 치를 최소 시간대 수는?`,
    `Ignoring team conflicts, fewest slots for ${matches} matches on ${courts} courts?`);
  ask(rounds, '*', minutes, 'min',
    `시간대 ${rounds}개가 각각 ${minutes}분이면 총 소요 시간은?`,
    `${rounds} slots of ${minutes} minutes. Duration?`);
});

export const relayClock = workshop((draw, ask) => {
  const a = draw(13, 19);
  const b = draw(14, 21);
  const c = draw(13, 18);
  const d = draw(12, 17);
  const first = ask(a, '+', b, 's',
    `1구간 ${a}초, 2구간 ${b}초. 누적 시간은?`,
    `Legs one and two took ${a} and ${b} seconds. Cumulative time?`);
  const last = ask(c, '+', d, 's',
    `3구간 ${c}초, 4구간 ${d}초. 후반 합계는?`,
    `Final legs took ${c} and ${d} seconds. Second half?`);
  const total = ask(first, '+', last, 's',
    `전반 ${first}초, 후반 ${last}초. 완주 기록은?`,
    `Halves of ${first} and ${last} seconds. Finish time?`);
  ask(first, 'min', last, 's',
    `두 구간 기록 ${first}초와 ${last}초 중 더 빠른 기록은? 같으면 공통 기록을 골라요.`,
    `Best time of ${first} and ${last} seconds? If tied use that time.`);
  ask(90, '-', total, 's',
    `제한 90초에서 ${total}초에 완주했어요. 남은 시간은?`,
    `Finish in ${total} seconds against a 90-second limit. Time to spare?`);
});

export const podium = workshop((draw, ask) => {
  const events = draw(4, 10);
  const team = draw(2, 5);
  const extras = draw(3, 8);
  const winners = ask(events, '*', 3, '',
    `${events}종목에서 종목당 세 팀씩 시상해요. 수상 팀 수는?`,
    `Three teams win per event across ${events} events. Team awards?`);
  const medals = ask(winners, '*', team, '',
    `${winners}팀에 팀당 ${team}개씩 메달을 줘요. 필요량은?`,
    `${winners} teams receive ${team} medals each. Required?`);
  const order = ask(medals, '+', extras, '',
    `메달 ${medals}개에 여분 ${extras}개를 더하면?`,
    `${medals} medals plus ${extras} spares. Order size?`);
  const boxes = ask(order, 'ceil', 12, '',
    `${order}개를 12개씩 담을 최소 상자 수는?`,
    `Minimum boxes of 12 for ${order} medals?`);
  ask(boxes, '*', 12, '',
    `상자 ${boxes}개에 12개씩 들어가요. 최대 수량은?`,
    `Capacity of ${boxes} boxes holding 12 each?`);
});
