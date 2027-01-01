// Each adjacent pair of stalls shares a shuttle team. Times in rounds,
// one round is three festival minutes. Parcel positions refer to stalls.
export const relays = [
  {
    title: ['한 대로 두 구간', 'One bike, two blocks'],
    story: ['악보와 자전거를 함께 넘기면 합창 연습에 맞출 수 있어요.',
      'Pass the music and the bike together to make the rehearsal.'],
    stops: [0, 4, 7], starts: [0, 1], bikes: [0],
    cargo: [
      { item: ['악보', 'Sheet music'], from: 0, to: 2, due: 2 },
    ],
  },
  {
    title: ['빈 바구니', 'Empty basket'],
    story: ['빵이 나올 때까지 빈손으로 자전거를 가져오세요.',
      'Fetch the bike empty before the bread comes out.'],
    stops: [5, 1, 8], starts: [1, 1], bikes: [1],
    cargo: [
      { item: ['갓 구운 빵', 'Fresh bread'], from: 0, to: 2, ready: 1, due: 3 },
    ],
  },
  {
    title: ['서로 다른 방향', 'Crossing paths'],
    story: ['옷과 수선용 핀을 맞바꿉니다. 가운데서 만나면 다음 구간을 정하세요.',
      'Swap costumes for pins. Meet in the middle and decide who rides next.'],
    stops: [6, 3, 9], starts: [0, 2], bikes: [0],
    cargo: [
      { item: ['무대 의상', 'Stage outfit'], from: 0, to: 2, due: 4 },
      { item: ['수선용 핀', 'Dress pins'], from: 2, to: 0, due: 3 },
    ],
  },
  {
    title: ['두 번째 인쇄', 'Second printing'],
    story: ['먼저 출입증을 보내고 자전거를 돌려받아 포스터를 보내세요.',
      'Send the badges first. Bring the bike back for the posters.'],
    stops: [10, 4, 8], starts: [0, 1], bikes: [0],
    cargo: [
      { item: ['출입증', 'Badges'], from: 0, to: 2, due: 3 },
      { item: ['포스터', 'Posters'], from: 0, to: 2, ready: 2, due: 6 },
    ],
  },
  {
    title: ['계단 위 상영관', 'Cinema upstairs'],
    story: ['마지막 계단은 걸어서 오릅니다. 필름을 보낸 뒤 영사 일지를 회수하세요.',
      'Walk up the final stairs. Send the film and collect the screening log.'],
    stops: [0, 10, 13, 16], starts: [0, 1, 2], bikes: [0], stairs: [2],
    cargo: [
      { item: ['단편 필름', 'Short film'], from: 0, to: 3, due: 4 },
      { item: ['영사 일지', 'Screening log'], from: 3, to: 1, ready: 3, due: 7 },
    ],
  },
  {
    title: ['장미와 리본', 'Roses and ribbons'],
    story: ['리본이 도착한 직후 장미가 출발해요. 자전거를 꽃집에 남겨 두세요.',
      'Roses leave just after the ribbons arrive. Leave a bike at the florist.'],
    stops: [6, 3, 12, 15], starts: [0, 1, 3], bikes: [0, 3],
    cargo: [
      { item: ['붉은 리본', 'Red ribbon'], from: 0, to: 2, due: 2 },
      { item: ['장미 화환', 'Rose wreath'], from: 2, to: 0, ready: 2, due: 4 },
      { item: ['초대 명단', 'Guest list'], from: 3, to: 1, due: 6 },
    ],
  },
  {
    title: ['접이식 무대', 'Folding stage'],
    story: ['중간 구간은 보행 전용입니다. 돌아오는 팀이 테이프도 실어야 합니다.',
      'The middle block is pedestrian only. Bring the tape on the return trip.'],
    stops: [8, 5, 11, 14], starts: [0, 1, 3], bikes: [0, 3], stairs: [1],
    cargo: [
      { item: ['접이식 발판', 'Folding step'], from: 0, to: 3, due: 4 },
      { item: ['표시 테이프', 'Marking tape'], from: 3, to: 0, due: 6 },
    ],
  },
  {
    title: ['수어 방송', 'Signed broadcast'],
    story: ['원고와 자막이 서로 어긋났어요. 수정본 두 개를 중계소 너머로 전달하세요.',
      'The script and captions disagree. Relay two corrections past the broadcast desk.'],
    stops: [14, 11, 1, 10], starts: [1, 1, 3], bikes: [1],
    cargo: [
      { item: ['수정 원고', 'Script edits'], from: 3, to: 0, due: 5 },
      { item: ['자막 교정지', 'Caption proof'], from: 0, to: 3, ready: 1, due: 7 },
      { item: ['호외', 'Extra edition'], from: 3, to: 2, ready: 3, due: 6 },
    ],
  },
  {
    title: ['네 구간의 불빛', 'Four blocks of light'],
    story: ['전구를 건네는 동안 반대편에서는 필터가 옵니다. 계단 앞쪽에 표식을 두세요.',
      'Bulbs travel against the filters. Leave the marker before the stairs.'],
    stops: [9, 6, 4, 10, 16], starts: [0, 1, 3, 4], bikes: [0, 4], stairs: [2],
    cargo: [
      { item: ['전구', 'Bulbs'], from: 0, to: 4, due: 6 },
      { item: ['필터', 'Filters'], from: 4, to: 0, due: 7 },
      { item: ['바닥 표식', 'Floor marker'], from: 1, to: 2, ready: 3, due: 6 },
    ],
  },
  {
    title: ['폐막식 종소리', 'Closing bells'],
    story: ['개막 종을 돌려주고 폐막 종과 꽃을 보냅니다. 마지막 구간의 빈 이동을 줄여 보세요.',
      'Return the opening bell and send the closing bell and flowers. Plan empty crossings carefully.'],
    stops: [7, 12, 15, 13, 17], starts: [0, 2, 2, 4], bikes: [0, 2],
    cargo: [
      { item: ['폐막 종', 'Closing bell'], from: 0, to: 4, due: 6 },
      { item: ['개막 종', 'Opening bell'], from: 4, to: 0, due: 7 },
      { item: ['꽃바구니', 'Flower basket'], from: 1, to: 4, ready: 3, due: 8 },
    ],
  },
];
