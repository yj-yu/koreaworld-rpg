// Each parcel has a single recipient. The hand-off takes four minutes and
// must finish within the promise even if the player is already at the stop.
export const neighbors = {
  bread: {
    from: 'hongdae', to: 'hapjeong', opens: 0, due: 105,
    title: ['제빵사의 식빵', 'The baker’s loaf'],
    ask: ['첫 반죽을 올려야 해서요. 합정 매표소에 야식을 전해 줄래요?',
      'I have dough to knead. Can you take supper to the Hapjeong ticket booth?'],
    reply: ['매표소 창이 열려요. 빵을 반으로 잘라 옆 동료에게도 건네요.',
      'The window slides open. The clerk breaks the loaf in two to share.'],
    gift: 'snack'
  },
  reel: {
    from: 'yeonnam', to: 'sangsu', opens: 0, due: 145,
    title: ['영사 기사의 필름', 'The projectionist’s reel'],
    ask: ['동네 극장 마지막 상영이 끝났어요. 상수 편집실에 이 필름을 돌려주세요.',
      'The last screening is over. Please take this reel to the Sangsu editing room.'],
    reply: ['편집 기사가 필름 끝에서 오늘 찍은 골목을 찾아 보여 줘요.',
      'The editor holds the last frame up to the light. It shows the alley you just left.'],
    gift: 'umbrella'
  },
  flowers: {
    from: 'market', to: 'dangsan', opens: 30, due: 200,
    title: ['꽃집의 안개꽃', 'The florist’s bouquet'],
    ask: ['오늘 당산에서 야간 근무를 마치는 언니에게 꽃을 건네고 싶어요.',
      'My sister finishes her night shift in Dangsan today. Will you take her these flowers?'],
    reply: ['꽃을 받은 언니가 작업복 주머니에 한 송이를 꽂아요.',
      'She tucks one flower into the pocket of her work jacket.'],
    gift: 'tea'
  },
  types: {
    from: 'hapjeong', to: 'dangsan', opens: 20, due: 159,
    title: ['인쇄공의 활자', 'The printer’s type'],
    ask: ['당산 작업장에서 마지막 글자 한 자를 기다려요. 작은 상자를 부탁해요.',
      'The Dangsan workshop needs one last piece of type. Could you take this little box?'],
    reply: ['활자가 딱 맞아요. 인쇄기에서 첫 장이 미끄러져 나와요.',
      'A perfect fit. The first sheet slides out of the press.'],
    gift: 'tea'
  },
  notes: {
    from: 'sangsu', to: 'mapo', opens: 15, due: 185,
    title: ['연주자의 악보', 'The musician’s score'],
    ask: ['마포 연습실에 두고 온 악보가 제 것이 아니네요. 바꿔 올 수 있게 도와주세요.',
      'I took the wrong score. Please return this one to the Mapo rehearsal room.'],
    reply: ['악보를 확인한 연주자가 창문 너머로 손을 흔들어요.',
      'A musician checks the score and waves through the window.'],
    gift: 'umbrella'
  },
  mitts: {
    from: 'mapo', to: 'park', opens: 60, due: 265,
    title: ['환경미화원의 장갑', 'The sweeper’s gloves'],
    ask: ['공원에서 낙엽을 모으는 동료가 장갑을 두고 갔어요.',
      'My friend left these gloves behind. She is gathering leaves in the park.'],
    reply: ['따뜻해진 손으로 빗자루를 쥐고 다시 길을 쓸어요.',
      'Warm fingers curl around the broom handle and the sweeping resumes.'],
    gift: 'snack'
  },
  badge: {
    from: 'hall', to: 'station', opens: 60, due: 330,
    title: ['안내원의 이름표', 'The guide’s name tag'],
    ask: ['영등포역 안내소에 내일 첫 근무인 신입이 기다려요. 이 이름표를 전해 주세요.',
      'A new guide starts at Yeongdeungpo Station tomorrow. Please take this name tag.'],
    reply: ['새 이름표를 단 안내원이 첫인사를 연습해요.',
      'The new guide pins it on and practices a greeting.'],
    gift: 'tea'
  },
  thermos: {
    from: 'dangsan', to: 'station', opens: 75, due: 350,
    title: ['기관사의 보온병', 'The driver’s flask'],
    ask: ['대합실에 있는 동료에게 이 보온병을 돌려주고 싶어요.',
      'Please return this flask to my colleague in the station waiting room.'],
    reply: ['보온병 뚜껑에 따뜻한 보리차를 한 잔 따라 줘요.',
      'The driver pours you a capful of warm barley tea.'],
    gift: 'tea'
  },
  stencil: {
    from: 'sinchon', to: 'hongdae', opens: 0, due: 260,
    title: ['간판공의 글자판', 'The sign painter’s stencil'],
    ask: ['홍대입구에서 새 간판을 그리는 제자에게 글자판을 가져다줄래요?',
      'My apprentice is painting a sign in Hongdae. Can you take this stencil over?'],
    reply: ['가게 이름에 마지막 획이 그어져요. 주인이 불을 켜 봐요.',
      'One last stroke completes the shop name. The owner tries the lights.'],
    gift: 'snack'
  },
  lunch: {
    from: 'park', to: 'hall', opens: 120, due: 345,
    title: ['경비원의 도시락', 'The guard’s lunchbox'],
    ask: ['국회의사당 쪽 초소에서 교대할 친구가 끼니를 놓쳤대요.',
      'My relief at the Assembly gate missed a meal. Could you help?'],
    reply: ['도시락에서 김이 올라요. 경비원이 빈 의자를 내줘요.',
      'Steam rises from the lunchbox. The guard offers you a seat.'],
    gift: 'tea'
  }
};

export function available(s) {
  if (s.carry) return [];
  return Object.entries(neighbors).filter(([id, item]) =>
    item.from === s.at && item.opens <= s.minute && item.due > s.minute + 6 &&
    !s.done.includes(id) && !s.missed.includes(id));
}
