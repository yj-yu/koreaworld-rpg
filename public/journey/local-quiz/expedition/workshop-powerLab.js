import {workshop} from './workshop.js';

export const solar = workshop((draw, ask) => {
  const panels = draw(6, 15);
  const watts = draw(30, 45) * 10;
  const hours = draw(3, 6);
  const peak = ask(panels, '*', watts, 'W',
    `${watts} W 패널 ${panels}장의 정격 합계는?`,
    `Combined rating of ${panels} panels at ${watts} W each?`);
  const gross = ask(peak, '*', hours, 'Wh',
    `${peak} W로 ${hours}시간 발전한 전력량은?`,
    `Energy at ${peak} W for ${hours} hours?`);
  const loss = ask(gross, '/', 10, 'Wh',
    `발전량 ${gross} Wh의 10%가 손실돼요. 손실량은?`,
    `Lose 10% of ${gross} Wh. Energy lost?`);
  const net = ask(gross, '-', loss, 'Wh',
    `${gross} Wh에서 ${loss} Wh를 잃었어요. 남은 양은?`,
    `Subtract losses of ${loss} Wh from ${gross} Wh. Net?`);
  ask(net, '*', 7, 'Wh',
    `하루 ${net} Wh씩 일주일간 모으면?`,
    `Seven identical days at ${net} Wh/day. Total?`);
});

export const battery = workshop((draw, ask) => {
  const size = draw(12, 30) * 100;
  const initial = draw(2, 5) * 100;
  const charge = draw(9, 28) * 100;
  const head = ask(size, '-', initial, 'Wh',
    `용량 ${size} Wh 중 ${initial} Wh가 있어요. 더 담을 양은?`,
    `${initial} Wh in a ${size} Wh battery. Free capacity?`);
  const added = ask(head, 'min', charge, 'Wh',
    `빈 용량 ${head} Wh, 공급 ${charge} Wh. 손실 없이 실제로 저장할 양은?`,
    `${head} Wh free, ${charge} Wh supplied. How much fits without losses?`);
  const total = ask(initial, '+', added, 'Wh',
    `기존 ${initial} Wh에 ${added} Wh를 더했어요. 현재 잔량은?`,
    `Add ${added} Wh to ${initial} Wh. New charge?`);
  const reserve = ask(total, '/', 5, 'Wh',
    `${total} Wh 중 20%를 예비로 둬요. 예비량은?`,
    `Reserve 20% of ${total} Wh. Reserve size?`);
  ask(total, '-', reserve, 'Wh',
    `총 ${total} Wh, 예비 ${reserve} Wh. 사용 가능한 양은?`,
    `${total} Wh including ${reserve} Wh reserved. Available?`);
});

export const cinema = workshop((draw, ask) => {
  const projector = draw(16, 30) * 10;
  const speakers = draw(4, 8) * 10;
  const energy = draw(9, 22) * 100;
  const load = ask(projector, '+', speakers, 'W',
    `영사기 ${projector} W와 스피커 ${speakers} W를 함께 켜면?`,
    `Projector ${projector} W plus speakers ${speakers} W. Total load?`);
  const show = ask(load, '*', 2, 'Wh',
    `${load} W로 두 시간 상영하면 소비량은?`,
    `Two hours at ${load} W. Energy consumed?`);
  const shows = ask(energy, 'floor', show, '',
    `${energy} Wh로 회당 ${show} Wh인 영화를 온전히 몇 회 틀 수 있나요?`,
    `With ${energy} Wh at ${show} Wh per show, maximum complete shows?`);
  const used = ask(shows, '*', show, 'Wh',
    `회당 ${show} Wh로 ${shows}회 상영한 소비량은?`,
    `Energy for ${shows} shows using ${show} Wh each?`);
  ask(energy, '-', used, 'Wh',
    `${energy} Wh 중 ${used} Wh를 썼어요. 남은 양은?`,
    `Spend ${used} Wh from ${energy} Wh. Remaining?`);
});
