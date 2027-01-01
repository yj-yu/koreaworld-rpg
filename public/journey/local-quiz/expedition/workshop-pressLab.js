import {workshop} from './workshop.js';

export const layout = workshop((draw, ask) => {
  const pages = draw(4, 10);
  const columns = draw(3, 5);
  const ads = draw(2, 6);
  const lead = draw(2, 4);
  const grid = ask(pages, '*', columns, '',
    `${pages}면에 면마다 ${columns}단. 전체 단 수는?`,
    `${pages} pages of ${columns} columns. Total columns?`);
  const news = ask(grid, '-', ads, '',
    `${grid}단 중 광고 ${ads}단. 기사 공간은 몇 단인가요?`,
    `Ads take ${ads} of ${grid} columns. Editorial columns?`);
  const short = ask(news, '-', lead, '',
    `기사 ${news}단에서 머리기사 ${lead}단을 빼면?`,
    `Remove the ${lead}-column lead from ${news} editorial columns. Columns left?`);
  const briefs = ask(short, '*', 2, '',
    `${short}단에 단마다 단신 2개. 단신 수는?`,
    `Two briefs per column across ${short} columns. Briefs?`);
  ask(briefs, '*', 60, '',
    `단신 ${briefs}개가 각 60단어예요. 단어 합계는?`,
    `${briefs} briefs of 60 words. Total words?`);
});

export const printRun = workshop((draw, ask) => {
  const copies = draw(25, 80) * 10;
  const pages = draw(2, 6) * 4;
  const waste = draw(10, 45);
  const sheets = ask(pages, '/', 4, '',
    `한 장을 접어 4면을 만들어요. ${pages}면 한 부에 몇 장인가요?`,
    `Four pages per folded sheet. Sheets per ${pages}-page copy?`);
  const batch = ask(sheets, '*', copies, '',
    `부당 ${sheets}장씩 ${copies}부. 필요한 장수는?`,
    `${copies} copies at ${sheets} sheets each. Sheets required?`);
  const stock = ask(batch, '+', waste, '',
    `본 인쇄 ${batch}장에 시험용 ${waste}장을 더하면?`,
    `${batch} production sheets plus ${waste} test sheets. Total?`);
  const packs = ask(stock, 'ceil', 500, '',
    `${stock}장을 마련할 최소 500장 묶음 수는?`,
    `Minimum packs of 500 for ${stock} sheets?`);
  ask(packs, '*', 500, '',
    `500장짜리 ${packs}묶음에 든 장수는?`,
    `Sheets in ${packs} packs of 500?`);
});

export const delivery = workshop((draw, ask) => {
  const copies = draw(350, 720);
  const hold = draw(15, 30);
  const size = draw(15, 28);
  const send = ask(copies, '-', hold, '',
    `${copies}부 중 보관 ${hold}부. 발송량은?`,
    `Keep ${hold} of ${copies} copies. Dispatch how many?`);
  const bundles = ask(send, 'floor', size, '',
    `${send}부에서 ${size}부씩 완성되는 묶음 수는?`,
    `Full bundles of ${size} from ${send} copies?`);
  ask(send, 'remainder', size, '',
    `${send}부를 ${size}부씩 묶고 남는 낱부는?`,
    `Loose copies after bundling ${send} in groups of ${size}?`);
  const bike = ask(bundles, 'ceil', 4, '',
    `한 번에 최대 4묶음. ${bundles}묶음에 최소 몇 번 오가나요?`,
    `At most four bundles per trip. Minimum trips for ${bundles} bundles?`);
  ask(bike, '*', 12, 'min',
    `왕복 ${bike}회가 각각 12분이면?`,
    `${bike} round trips of 12 minutes. Total?`);
});
