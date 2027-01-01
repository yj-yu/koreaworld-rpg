// The desk sends one of two bulletins after a fixed number of introductions.
// Both schedules must work from the exact same place, time and remaining passes.
export const bulletins = [
  {
    title: ['첫 야외 합창', 'First outdoor chorus'], fork: 1, passes: 0,
    outcomes: [
      { story: ['맑으면 악보를 합창단에 가져가세요.', 'Clear skies: take the score to the choir.'], target: 7, errands: [], deadline: 20 },
      { story: ['소나기가 오면 실내 무대를 준비합니다.', 'Rain: arrange the indoor stage.'], target: 8, errands: [], deadline: 24 },
    ],
  },
  {
    title: ['의상 교환소', 'Costume exchange'], fork: 1, passes: 1,
    outcomes: [
      { story: ['소매가 뜯어졌어요. 수선을 마치고 조명 시험장으로 가세요.', 'A torn sleeve needs repair before the lighting test.'], target: 9, errands: [6], deadline: 36 },
      { story: ['여벌이 있으면 간식 포장을 도와 무대로 갑니다.', 'With a spare outfit, pack snacks for the stage.'], target: 8, errands: [5], deadline: 30 },
    ],
  },
  {
    title: ['두 가지 초대장', 'Two invitations'], fork: 2, passes: 1,
    outcomes: [
      { story: ['인원이 늘면 사진을 골라 초대장을 더 찍으세요.', 'More guests: choose a photo for another print run.'], target: 10, errands: [4], deadline: 32 },
      { story: ['자리가 남으면 무대 준비를 돕고 방송으로 알려주세요.', 'Seats left: help the stage crew and announce on air.'], target: 11, errands: [8], deadline: 33, noBike: [11] },
    ],
  },
  {
    title: ['정원 음악회', 'Garden concert'], fork: 2, passes: 0,
    outcomes: [
      { story: ['앙코르가 열리면 악보를 챙기고 꽃을 찾으세요.', 'Encore: bind the scores and collect flowers.'], target: 12, errands: [7], deadline: 39, breaks: { 7: [19, 24] } },
      { story: ['막을 내리면 조명을 정리한 뒤 작가를 만나세요.', 'Final curtain: sort the lights and meet the writer.'], target: 11, errands: [9], deadline: 51 },
    ],
  },
  {
    title: ['표지 투표', 'Cover vote'], fork: 3, passes: 1,
    outcomes: [
      { story: ['활자가 뽑히면 인쇄를 돕고 도서관으로 가세요.', 'Typography wins: help at the press and visit the library.'], target: 13, errands: [10], deadline: 37 },
      { story: ['꽃 그림이 뽑히면 꽃집을 돕고 해설사를 찾으세요.', 'Floral art wins: help at the florist and find the guide.'], target: 15, errands: [12], deadline: 41, noBike: [15] },
    ],
  },
  {
    title: ['오픈 마이크', 'Open microphone'], fork: 3, passes: 2,
    outcomes: [
      { story: ['시 낭송이면 원고를 맞추고 통역사와 합류하세요.', 'Poetry: rehearse with the writer and join the interpreter.'], target: 14, errands: [11], deadline: 39, breaks: { 11: [22, 27] } },
      { story: ['청중 토론이면 무대와 인쇄소를 도와 사서를 찾으세요.', 'Audience debate: help the stage crew and printer before meeting the librarian.'], target: 13, errands: [8, 10], deadline: 42 },
    ],
  },
  {
    title: ['저녁 산책', 'Evening walk'], fork: 3, passes: 1,
    outcomes: [
      { story: ['작은 모임은 조명을 정리하고 꽃집을 거쳐 산책로로 갑니다.', 'Small group: pack the lights and help the florist on the way to the trail.'], target: 15, errands: [9, 12], deadline: 47 },
      { story: ['단체 손님은 방송 원고를 맞추고 통역사를 모셔 옵니다.', 'Large group: check the script and fetch the interpreter.'], target: 14, errands: [11], deadline: 51, noBike: [14] },
    ],
  },
  {
    title: ['자막 최종본', 'Final subtitles'], fork: 4, passes: 1,
    outcomes: [
      { story: ['수정이 없으면 반납을 돕고 상영실로 가세요.', 'No edits: help shelve books and head to the booth.'], target: 16, errands: [13], deadline: 46, noBike: [16] },
      { story: ['수정이 있으면 안내판을 고치고 진행자에게 전하세요.', 'Edits: fix the signs and notify the host.'], target: 17, errands: [14], deadline: 55 },
    ],
  },
  {
    title: ['현장 생중계', 'Live broadcast'], fork: 4, passes: 2,
    outcomes: [
      { story: ['연결되면 작가와 통역사를 돕고 영상 송출을 시작하세요.', 'Connected: assist the writer and interpreter before projection.'], target: 16, errands: [11, 14], deadline: 51, breaks: { 14: [31, 37] } },
      { story: ['끊기면 표식을 놓고 진행자에게 현장 소식을 전하세요.', 'Offline: set trail signs and take the news to the host.'], target: 17, errands: [15], deadline: 53, noBike: [17] },
    ],
  },
  {
    title: ['마지막 꽃차', 'Last flower float'], fork: 4, passes: 1,
    outcomes: [
      { story: ['수레가 도착하면 꽃집과 산책로를 돕고 진행자를 만나요.', 'Float arrives: help at the florist and trail, then meet the host.'], target: 17, errands: [12, 15], deadline: 52, breaks: { 12: [21, 27] } },
      { story: ['수레가 늦으면 도서관을 돕고 대체 영상을 틀어요.', 'Float delayed: help at the library and run a substitute film.'], target: 16, errands: [13], deadline: 49, noBike: [13, 16] },
    ],
  },
];
