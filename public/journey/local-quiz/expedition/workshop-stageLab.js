import {workshop} from './workshop.js';

export const cue = workshop((draw, ask) => {
  const acts = draw(3, 7);
  const duration = draw(8, 15);
  const reset = draw(2, 5);
  const play = ask(acts, '*', duration, 'min',
    `${acts}팀이 ${duration}분씩 공연해요. 순수 공연 시간은?`,
    `${acts} acts of ${duration} minutes. Playing time?`);
  const gaps = ask(acts, '-', 1, '',
    `${acts}팀 사이에만 무대를 바꿔요. 전환 횟수는?`,
    `Change sets only between ${acts} acts. How many changes?`);
  const pause = ask(gaps, '*', reset, 'min',
    `전환 ${gaps}번에 각각 ${reset}분. 준비 시간 합계는?`,
    `${gaps} changes of ${reset} minutes. Total setup?`);
  const full = ask(play, '+', pause, 'min',
    `공연 ${play}분과 전환 ${pause}분을 합치면?`,
    `${play} min performing plus ${pause} min changing sets. Total?`);
  ask(150, '-', full, 'min',
    `대관 150분 중 ${full}분을 쓰면 남는 시간은?`,
    `Use ${full} minutes of a 150-minute booking. Time left?`);
});

export const seating = workshop((draw, ask) => {
  const rows = draw(9, 18);
  const chairs = draw(12, 22);
  const blocked = draw(3, 8);
  const group = draw(6, 12);
  const all = ask(rows, '*', chairs, '',
    `${rows}열에 한 열당 ${chairs}석. 전체 좌석은?`,
    `${rows} rows of ${chairs} seats. Capacity?`);
  const open = ask(all, '-', blocked, '',
    `${all}석 중 ${blocked}석은 촬영용이에요. 관객석은?`,
    `Reserve ${blocked} of ${all} seats for filming. Audience seats?`);
  const teams = ask(open, 'floor', group, '',
    `${open}석에 ${group}명씩 최대 몇 팀이 들어가나요?`,
    `Maximum full groups of ${group} in ${open} seats?`);
  const booked = ask(teams, '*', group, '',
    `${teams}팀이 ${group}석씩 예약했어요. 예약석은?`,
    `${teams} groups reserve ${group} each. Seats booked?`);
  ask(open, '-', booked, '',
    `관객석 ${open}석 중 ${booked}석 예약. 개인석은?`,
    `${booked} booked out of ${open}. Singles left?`);
});

export const tickets = workshop((draw, ask) => {
  const paid = draw(40, 80);
  const price = draw(4, 9) * 1000;
  const refunds = draw(3, 9);
  const free = draw(5, 12);
  const gross = ask(paid, '*', price, 'KRW',
    `장당 ${price}원에 ${paid}장 판매. 매출은?`,
    `${paid} sales at KRW ${price}. Gross?`);
  const refund = ask(refunds, '*', price, 'KRW',
    `${refunds}장에 장당 ${price}원 전액 환불. 환불액은?`,
    `Full refunds on ${refunds} tickets at KRW ${price}. Total refund?`);
  ask(gross, '-', refund, 'KRW',
    `매출 ${gross}원에서 ${refund}원을 돌려주면?`,
    `Refund KRW ${refund} from KRW ${gross}. Net?`);
  const valid = ask(paid, '-', refunds, '',
    `판매 ${paid}장 중 ${refunds}장 취소. 유효 유료권은?`,
    `Cancel ${refunds} of ${paid} paid tickets. Valid paid tickets?`);
  ask(valid, '+', free, '',
    `유료권 ${valid}장과 초대권 ${free}장. 입장 가능 인원은?`,
    `${valid} paid tickets and ${free} invites. Total admissions?`);
});
