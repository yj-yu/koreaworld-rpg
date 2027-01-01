import { labels } from '../draft/labels.js';
import { portrait } from '../draft/porcelain.js';
import { element } from '../../directory-controls.js';
import { featured } from './exhibit.js';

export function auctionWords(t) {
  const { piece } = labels(t);
  const roles = {
    collector: t('주제 수집가', 'Theme collector'),
    saver: t('절약가', 'Saver'),
    anchor: t('대칭 수집가', 'Symmetry collector'),
    match: t('짝 수집가', 'Pair collector'),
  };
  const traits = {
    collector: t('주제에 맞으면 높은 가격을 씁니다.', 'Bids high for featured pieces.'),
    saver: t('뒤에 더 좋은 기회가 있다면 기다립니다.', 'Waits for a stronger lot later.'),
    anchor: t('같은 작품을 두 점 모아 양끝에 둡니다.', 'Seeks identical pieces to frame the display.'),
    match: t('가진 작품과 형태나 무늬가 같은 짝을 노립니다.', 'Looks for a form or pattern matching a piece in hand.'),
  };
  function curator(book, i) {
    if (i === null) return t('유찰', 'Unsold');
    return i ? roles[book.rules.curators[i - 1]] : t('나', 'You');
  }
  function name(book, id) {
    const lot = book.lots[id];
    return '#' + (id + 1) + (featured(book.rules, lot) ? ' ★ ' : ' ') + piece(lot.piece);
  }
  function tile(parent, book, id) {
    const lot = book.lots[id];
    const label = name(book, id);
    const art = element('div', parent, null, 'kc-lot');
    portrait(art, lot.piece, label);
    element('strong', art, '#' + (id + 1) + (featured(book.rules, lot) ? ' ★' : ''));
    element('small', art, piece(lot.piece));
    element('small', art, t('작품점 ', 'Value ') + lot.value);
    return art;
  }
  function pricing(book) {
    return book.rules.price === 'second' ?
      t('차순위 가격제 / 두 번째 가격을 내며 단독 응찰이면 시작가를 냅니다.',
        'Second price / Pay the second bid or the reserve if alone.') :
      t('자기 가격제 / 낙찰되면 내가 쓴 금액을 냅니다.', 'First price / Pay your own winning bid.');
  }
  function balance(value) { return t('잔여 예산 ', 'Budget left ') + value; }
  function total(value) { return t('전시 점수 ', 'Exhibit score ') + value; }
  function round(i) { return t('경매 회차 ', 'Auction round ') + (i + 1); }
  return { t, tile, curator, name, balance, total, pricing, round, traits };
}

export function instructions(parent, t) {
  const details = element('details', parent);
  element('summary', details, t('경매와 전시 채점 안내', 'Auction and exhibition rules'));
  for (const pair of [
    ['가상 전시 예산으로 두 기획자와 겨룹니다. 여섯 회차에 세 점씩 나오며 세 점 모두 낙찰될 수 있습니다.',
      'Compete against two curators using a fictional exhibition budget. Six rounds offer three pieces each. You can win all three.'],
    ['입찰은 동시에 공개합니다. 시작가보다 낮은 금액은 쓸 수 없으며 0은 포기입니다. 전원이 포기하면 유찰됩니다.',
      'Bids open simultaneously. Enter at least the reserve or zero to pass. A lot with no bids goes unsold.'],
    ['최고가가 같으면 작품에 표시된 우선 순서대로 낙찰됩니다. 낙찰받은 작품만 결제합니다.',
      'The highest bid wins. Ties follow the priority order on the lot. Pay only for lots you win.'],
    ['전반 세 회차와 후반 세 회차에 아홉 종류가 한 번씩 나옵니다. 아래 출품 목록에서 다음 작품을 살펴보세요.',
      'All nine types appear once in each half. Check upcoming works in the catalogue below.'],
    ['낙찰품 중 다섯 점을 골라 순서대로 놓습니다. 다섯 점 미만이면 모두 놓습니다. 작품점에 다음 보너스를 더합니다.',
      'Arrange five acquisitions, or all if fewer. Add the following bonuses to the values of the displayed works.'],
    ['★ 주제 작품은 4점, 세 번째 자리에 놓으면 8점입니다. 형태와 무늬 중 하나만 같은 이웃마다 4점입니다.',
      '★ Featured works score 4, or 8 in position three. Adjacent works sharing exactly one of form or pattern add 4.'],
    ['두 번째부터 네 번째까지 형태도 세 가지, 무늬도 세 가지면 11점입니다. 첫 번째와 다섯 번째가 같은 종류면 7점입니다.',
      'Positions two to four earn 11 for showing all three forms and all three patterns. Identical types in positions one and five earn 7.'],
    ['상대는 가장 높은 점수를 내는 배열을 씁니다. 동점이면 잔여 예산이 많은 사람이 앞서며 예산까지 같으면 공동 순위입니다.',
      'Rivals choose their highest scoring layout. Remaining budget breaks ties. Equal budgets share the rank.'],
    ['정규 전시는 한 점 이상 전시, 목표 점수 달성, 작품을 전시하고 1위 달성에 각각 별 하나를 줍니다.',
      'Tour stars reward displaying a work, reaching the target, and taking first with at least one work.'],
  ]) element('p', details, t(...pair));
}
