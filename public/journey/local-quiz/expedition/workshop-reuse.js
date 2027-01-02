import {workshop} from './workshop.js';

export const cups = workshop((draw, ask) => {
  const stock = draw(20, 35) * 10;
  const kept = draw(10, 40);
  const chipped = draw(3, 8);
  const rack = draw(12, 24);
  const back = ask(stock, '-', kept, '',
    `대여 ${stock}개 중 미반납 ${kept}개. 회수 수는?`,
    `${stock} lent, ${kept} outstanding. Returned?`);
  const clean = ask(back, '-', chipped, '',
    `회수 ${back}개 중 파손 ${chipped}개를 뺀 세척 대상은?`,
    `Discard ${chipped} broken cups from ${back} returns. Wash how many?`);
  const runs = ask(clean, 'ceil', rack, '',
    `한 번에 ${rack}개까지 씻어요. ${clean}개에 필요한 최소 횟수는?`,
    `Wash ${clean} cups up to ${rack} at once. Minimum cycles?`);
  const slots = ask(runs, '*', rack, '',
    `${runs}회에 회당 ${rack}칸. 전체 칸 수는?`,
    `${runs} cycles of ${rack} slots. Total slots?`);
  ask(slots, '-', clean, '',
    `${slots}칸에 컵 ${clean}개. 빈칸은?`,
    `${clean} cups in ${slots} slots. Empty slots?`);
});

export const pulp = workshop((draw, ask) => {
  const bundles = draw(6, 14);
  const weight = draw(3, 8);
  const dirt = draw(2, 7);
  const gross = ask(bundles, '*', weight, 'kg',
    `한 묶음 ${weight} kg씩 ${bundles}묶음. 총 무게는?`,
    `${bundles} bundles of ${weight} kg. Total mass?`);
  const paper = ask(gross, '-', dirt, 'kg',
    `${gross} kg에서 이물질 ${dirt} kg을 빼면?`,
    `Remove ${dirt} kg of debris from ${gross} kg. Paper left?`);
  const grams = ask(paper, '*', 1000, 'g',
    `종이 ${paper} kg을 g으로 바꾸면?`,
    `Convert ${paper} kg to grams.`);
  const fibre = ask(grams, '/', 2, 'g',
    `종이 ${grams} g 중 절반만 섬유로 회수해요. 회수량은?`,
    `Recover half of ${grams} g as fibre. Yield?`);
  ask(fibre, '/', 5, '',
    `섬유 ${fibre} g으로 장당 5 g인 종이를 몇 장 만드나요?`,
    `${fibre} g of fibre at 5 g per sheet. How many sheets?`);
});

export const cloth = workshop((draw, ask) => {
  const length = draw(95, 170);
  const width = draw(60, 90);
  const side = draw(13, 24);
  const across = ask(width, 'floor', side, '',
    `폭 ${width} cm에 ${side} cm 정사각형을 나란히 최대 몇 장 놓나요?`,
    `How many whole ${side} cm squares fit across ${width} cm?`);
  const down = ask(length, 'floor', side, '',
    `길이 ${length} cm에서 ${side} cm씩 온전히 몇 줄 나오나요?`,
    `How many whole ${side} cm rows fit along ${length} cm?`);
  const pieces = ask(across, '*', down, '',
    `줄마다 ${across}장씩 ${down}줄. 조각 수는?`,
    `${down} rows of ${across} patches. Total?`);
  ask(pieces, 'floor', 2, '',
    `조각 ${pieces}장으로 두 장씩 짝지으면 최대 몇 쌍인가요?`,
    `How many complete pairs from ${pieces} patches?`);
  ask(pieces, 'remainder', 2, '',
    `조각 ${pieces}장을 둘씩 묶고 남는 낱장은?`,
    `Unpaired patches after pairing ${pieces} pieces?`);
});
