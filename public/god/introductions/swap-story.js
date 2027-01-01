// Staged shifts for two members of the Seoul cast. The market app and
// the events on this page are fiction, not changes to their biographies.
export const workers = [
  { id: '027f473ceac34a25a5efcfb4b7ebb89c', name: ['전재근', 'Jeon Jaegeun'],
    job: ['웹 프로그래머', 'Web programmer'], shift: ['시장 가게', 'Market stall'] },
  { id: '06fe354a19ba46e2a32a743962f79a5c', name: ['정상형', 'Jeong Sanghyeong'],
    job: ['소규모 상점 경영자', 'Shop owner'], shift: ['예약 사이트', 'Booking desk'] },
];

export const times = ['05:20', '10:40', '16:10', '21:50'];

// For each beat, both people face the same incident from opposite ends.
// The second line of each note is what the recipient can actually use.
export const shifts = [
  [
    {
      place: ['셔터 앞', 'At the shutters'],
      scene: ['젖은 상자에 분필 글씨가 번졌다. 오늘 첫 손님은 노란 바구니에 담긴 배를 찾는다.',
        'Chalk has run on the wet crates. The first customer wants the pears in a yellow basket.'],
      moves: [
        ['상자를 하나씩 열어 배를 고른다', 'Open every crate and grade the pears'],
        ['바구니 색을 찍어 예약팀에 보낸다', 'Send the desk a picture of the basket colours'],
        ['처마 아래서 따뜻한 차를 마신다', 'Warm up with tea under the awning'],
      ],
      note: ['노랑은 배, 초록은 사과예요. 주문 화면에 색도 적어 주세요.',
        'Yellow means pears, green means apples. Put the colours on the order screen.'],
      diary: ['색 하나가 손님과 가게 사이의 약속이었다.', 'A colour can be a promise between a shop and a regular.'],
    },
    {
      place: ['새벽 당직실', 'Early support shift'],
      scene: ['가게에서 보낸 입고 수량과 예약 수량이 다르다. 밤새 들어온 예약 세 건은 아직 미확인이다.',
        'The stock count disagrees with the bookings. Three overnight requests still need confirmation.'],
      moves: [
        ['예약을 열어 입고표와 대조한다', 'Check every booking against the stock sheet'],
        ['먼저 올 손님 순으로 쪽지를 보낸다', 'Send the stall a list in pickup order'],
        ['주전자를 올리고 눈을 쉬게 한다', 'Put the kettle on and rest your eyes'],
      ],
      note: ['첫 세 분은 모두 낱개로 사세요. 묶음은 나중에 풀어도 돼요.',
        'The first three customers want singles. Leave the bundles tied for now.'],
      diary: ['화면의 빈칸에는 기다리는 사람이 있었다.', 'Each blank field was someone still waiting.'],
    },
  ],
  [
    {
      place: ['시식대', 'Tasting table'],
      scene: ['비가 그치자 줄이 길어졌다. 반 상자를 나눠 사려는 두 손님이 같은 번호표를 내민다.',
        'The rain stops and the queue grows. Two people splitting a box present the same ticket.'],
      moves: [
        ['저울을 꺼내 두 봉지에 나눈다', 'Weigh out two bags yourself'],
        ['반 상자용 표를 그려 공유한다', 'Sketch a ticket for split boxes and share it'],
        ['옆 가게에 잠시 맡기고 아침을 먹는다', 'Ask a neighbour to cover while you eat'],
      ],
      note: ['상자 번호는 그대로 두고 봉지에 가, 나만 붙였어요.',
        'Keep the box number. We only need an A or B on each bag.'],
      diary: ['줄을 줄이는 일과 서두르게 하는 일은 달랐다.', 'Shortening a queue need not mean rushing people.'],
    },
    {
      place: ['문의 게시판', 'Help desk'],
      scene: ['한 주문에 수령인이 둘이면 두 번째 사람은 완료 문자를 못 받는다. 단골이 이유를 묻는다.',
        'On shared orders only the first person gets the pickup message. A regular asks why.'],
      moves: [
        ['누락된 안내를 하나씩 다시 보낸다', 'Resend each missing notice'],
        ['수령인 둘을 함께 표시한 목록을 보낸다', 'Send a pickup list showing both recipients'],
        ['동료에게 전화를 넘기고 산책한다', 'Hand off the phone and take a walk'],
      ],
      note: ['번호가 두 번 보여도 한 상자예요. 이름 두 칸을 확인해 주세요.',
        'A repeated ticket still means one box. Check both names.'],
      diary: ['같은 주문을 보고도 둘은 다른 답을 기다렸다.', 'Two people on one order needed different answers.'],
    },
  ],
  [
    {
      place: ['시장 뒷문', 'Back gate'],
      scene: ['골목 공사로 손수레가 돌아가야 한다. 하교 시간 전에 공동 주문을 보내야 한다.',
        'Roadworks force the cart to detour. The group order needs to go out before school lets out.'],
      moves: [
        ['작은 수레 두 번으로 나눠 나른다', 'Take two trips with a narrow cart'],
        ['통과 가능한 골목을 그려 보낸다', 'Send a sketch of the open alley'],
        ['비 그친 평상에서 다리를 쉰다', 'Sit on the dry bench and rest your legs'],
      ],
      note: ['뒷문은 막혔어요. 파란 간판 앞에서 만나면 빨라요.',
        'The back gate is closed. Meet at the blue sign instead.'],
      diary: ['지도에서 한 줄인 길도 수레 폭에 따라 달라졌다.', 'The width of a cart changed the meaning of a street.'],
    },
    {
      place: ['배달 현황판', 'Delivery board'],
      scene: ['지도에는 막힌 길이 그대로다. 기사 세 명이 같은 뒷문으로 향한다.',
        'The map still shows the blocked lane. Three drivers are heading for the same gate.'],
      moves: [
        ['기사에게 한 명씩 전화한다', 'Call the drivers one by one'],
        ['도착 예정 시각표를 가게에 보낸다', 'Send the stall the arrival board'],
        ['화면에서 물러나 어깨를 푼다', 'Step away and stretch your shoulders'],
      ],
      note: ['마지막 차가 늦어요. 무거운 상자는 안쪽에 두세요.',
        'The last van is delayed. Keep the heavy crates inside.'],
      diary: ['도착 예정 시각은 누군가가 밖에서 기다릴 시간이었다.', 'An arrival estimate meant time someone spent outside.'],
    },
  ],
  [
    {
      place: ['마감 장부', 'Closing ledger'],
      scene: ['가게 불을 끄려는데 찾아가지 않은 사과 한 봉지가 보인다. 내일 첫차가 오기 전까지 맡아야 한다.',
        'One bag of apples is still here at closing. Someone needs to hold it until the first bus tomorrow.'],
      moves: [
        ['남은 상품을 전부 세고 보관한다', 'Count and store everything left'],
        ['맡아 줄 이웃과 보관 장소를 알린다', 'Tell the desk which neighbour will keep the bag'],
        ['마감 종을 듣고 마지막 버스에 오른다', 'Catch the last bus when the bell rings'],
      ],
      note: ['파란 간판 옆 빵집이 아침 여섯 시에 열어요.', 'The bakery by the blue sign opens at six.'],
      diary: ['문을 닫아도 가게의 약속은 남았다.', 'The shop kept its promises even with the shutters down.'],
    },
    {
      place: ['야간 인수인계', 'Night handover'],
      scene: ['마지막 주문이 수령 대기로 남아 있다. 새벽 근무자가 같은 전화를 반복하지 않게 해야 한다.',
        'One order is still waiting. The morning shift needs to know which calls have already been made.'],
      moves: [
        ['당일 문의 기록을 끝까지 정리한다', 'Reconcile the entire support log'],
        ['내일 첫 수령 시간을 가게와 맞춘다', 'Agree on the first pickup with the stall'],
        ['알림을 당직자에게 넘기고 불을 끈다', 'Pass alerts to the night desk and turn off the lights'],
      ],
      note: ['손님이 여섯 시 십 분에 오신대요. 먼저 퇴근하세요.', 'Pickup is at 6:10. You can go home.'],
      diary: ['한 줄 남긴 기록 덕분에 두 사람이 잠을 잘 수 있었다.', 'One line in the log let two people sleep.'],
    },
  ],
];

export const endings = {
  together: [['불이 꺼진 두 창', 'Two dark windows'], ['두 장부가 맞았다. 두 사람은 나란히 첫차 정류장에 설 힘도 남겼다.',
    'Both books balance, and both neighbours have energy left to meet at the bus stop.']],
  tired: [['막차를 놓친 밤', 'Missed the last bus'], ['일은 끝났지만 한쪽이 녹초가 됐다. 내일은 쉴 시간부터 정하기로 했다.',
    'All work is done, but someone is exhausted. Tomorrow they will schedule breaks first.']],
  apart: [['각자의 장부', 'Separate ledgers'], ['각자 마감을 해냈다. 상대가 뭘 기다렸는지는 아직 모른다.',
    'Both shifts finished. Neither quite knows what the other was waiting for.']],
  uneven: [['한 곳만 켜진 불', 'One light still on'], ['먼저 마친 사람이 남은 쪽으로 의자를 끌어왔다.',
    'The first to finish pulled up a chair at the other desk.']],
  unfinished: [['내일로 넘긴 쪽지', 'A note for tomorrow'], ['두 사람 모두 일을 남겼다. 내일 첫 순서를 쪽지에 적었다.',
    'Both have work left. They write down what must happen first tomorrow.']],
};
