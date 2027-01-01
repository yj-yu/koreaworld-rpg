// Each position is a completed exhibition. The player can replace exactly
// one number on one envelope. All other bids are committed, even after a loss.
export const cases = [
  {
    name: ['마지막 한 자리', 'One last place'],
    brief: ['마지막 회차입니다. 두 번째 작품에 한 번 더 힘을 실을 수 있을까요?',
      'It is the final round. Can you make a stronger offer for the second work?'],
    record: 'KAC1/5/1/8.0.0-0.0.8-0.0.7-7.0.0-6.0.0-0.12.0/0.5',
    turn: 5,
  },
  {
    name: ['두 장의 봉투', 'Two envelopes'],
    brief: ['이미 두 작품에 입찰했습니다. 어느 금액을 높이면 낙찰을 받을 수 있을까요?',
      'Two bids are in. Which offer should you raise to secure a purchase?'],
    record: 'KAC1/4/7/6.0.0-6.6.0-6.0.0-6.0.0-5.0.0-9.0.10/0.15.9',
    turn: 5,
  },
  {
    name: ['빈 찬장', 'Bare shelves'],
    brief: ['아직 들여놓지 못한 작품을 찾아보세요. 이미 쓴 숫자는 그대로 두어도 됩니다.',
      'Look for an acquisition you missed. The two written bids can stand.'],
    record: 'KAC1/5/3/7.0.7-5.0.0-0.9.0-0.8.0-0.5.0-10.0.7/17.13.7',
    turn: 5,
  },
  {
    name: ['쪽빛 한 방울', 'One drop of indigo'],
    brief: ['다음 차례에는 입찰할 계획이 없습니다. 남은 예산을 어디에 쓸지 정하세요.',
      'The final envelope is blank. Decide where to spend your remaining budget.'],
    record: 'KAC1/1/3/5.0.0-0.0.8-10.0.0-0.10.0-0.0.0-0.0.0/6.0.10.5',
    turn: 4,
  },
  {
    name: ['작은 항아리의 값', 'The little jar'],
    brief: ['마지막 회차에는 쉴 예정입니다. 남은 예산을 모두 쓸 필요는 없습니다.',
      'You plan to sit out the final round. You need not spend every last counter.'],
    record: 'KAC1/4/4/9.0.0-0.0.5-0.0.6-5.0.0-0.0.0-0.0.0/8.5.0.9',
    turn: 4,
  },
  {
    name: ['황토 고개', 'Ochre pass'],
    brief: ['상대가 가져갈 작품을 바꾸면 다음 두 차례에 어떤 금액을 부를지도 달라집니다.',
      'A different buyer today may change both rivals’ offers over the next two rounds.'],
    record: 'KAC1/3/0/0.0.3-0.0.6-0.0.0-0.5.0-0.8.0-0.5.0/2.5.10.16',
    turn: 2,
  },
  {
    name: ['꽃병 사이', 'Between vases'],
    brief: ['네 번째 봉투만 열 수 있습니다. 마지막 두 번의 입찰은 바꿀 수 없습니다.',
      'Only the fourth envelope can be opened. Both later offers are locked.'],
    record: 'KAC1/2/1/5.0.0-0.0.3-0.4.0-0.0.0-0.4.0-5.0.0/0.5.7',
    turn: 3,
  },
  {
    name: ['첫 단추', 'First move'],
    brief: ['첫 회차에서 출발해 다섯 번의 후속 경매를 견뎌야 합니다. 다음 회차의 상대도 살펴보세요.',
      'Your first purchase needs to survive five more sales. Watch the rival bids that follow.'],
    record: 'KAC1/2/1/0.0.0-0.0.3-0.4.0-0.9.0-0.4.0-5.0.0/7.5.13.15',
    turn: 0,
  },
];
