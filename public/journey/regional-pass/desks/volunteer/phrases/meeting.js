// Only the stop names come from the chosen route. Meeting times, gates
// and events below are the visitors' plans in the exercise.
export function meeting(t, route) {
  const stops = [...new Set(route.filter(name => typeof name === 'string' && name.trim()))];
  const first = stops.length > 1 ? stops[0] : t('종이 지도 첫 지점', 'First map pin');
  const last = stops.length > 1 ? stops.at(-1) : t('종이 지도 끝 지점', 'Last map pin');
  return [
    {
      id: 'reverse',
      title: t('거꾸로 걷는 친구들', 'Walking in reverse'),
      opening: t('저희가 다 걷고 나면 친구를 만나기로 했어요. 만날 곳과 시간을 적어 주시겠어요?',
        'I am meeting a friend after our walk. Can you write down where and when?'),
      context: t('지도에 인쇄된 순서 / ', 'Printed order / ') +
        [first, last].join(stops.length > 2 ? ' → ... → ' : ' → '),
      questions: [
        [
          t('어디서 출발해 언제 걷기를 마치세요?', 'Where will you start and when will you finish?'),
          t('끝에서 출발해 거꾸로 걸어요. 오후 세 시에 걷기를 마치고 20분 뒤에 그 자리에서 만나요.',
            'We start at the last pin and walk in reverse. We finish at three in the afternoon and meet there twenty minutes later.'),
        ],
        [
          t('친구가 몇 분 오시나요?', 'How many friends are coming?'),
          t('한 명이에요. 도착 지점을 알아야 찾아올 텐데요.',
            'One. My friend needs to know which end to come to.'),
        ],
        [
          t('걷는 날은 언제예요?', 'Which day is the walk?'),
          t('오늘이에요. 그런데 어느 방향으로 가는지 말씀드렸나요?',
            'Today. Did I mention which direction we are going?'),
        ],
      ],
      fields: [
        {
          label: t('약속 장소', 'Meeting place'),
          options: [first, last],
          readback: [t('지도 첫 지점에서', 'At the first printed stop'), t('지도 끝 지점에서', 'At the last printed stop')],
          reason: t('거꾸로 걸으면 지도 첫 지점이 도착지예요.',
            'Walking in reverse makes the first printed stop the finish.'),
        },
        {
          label: t('약속 시각', 'Meeting time'),
          options: ['15:20', '14:40'],
          readback: [t('오후 세 시 이십 분에', 'At twenty past three in the afternoon'), t('오후 세 시 이십 분 전에', 'At twenty to three in the afternoon')],
          reason: t('걷기를 마친 뒤 만나요. 15시에 20분을 더해요.',
            'They meet after the walk. Add twenty minutes to 15:00.'),
        },
      ],
      ending: t('친구가 지도 첫 지점에 동그라미를 치고 약속 시각을 적었어요.',
        'The friend circles the first stop on the map and adds the meeting time.'),
    },
    {
      id: 'gate',
      title: t('두 개의 동문', 'Two east gates'),
      opening: t('동문에서 기다리라고 들었는데 지도를 보니 두 곳이네요.',
        'They told me to wait at the east gate, but I see two of them on this map.'),
      context: t('행사 지도 / 전시장 동문은 분수 옆, 공원 동문은 연못 옆입니다.',
        'Event map / The hall east gate is by a fountain. The park east gate is by a pond.'),
      questions: [
        [
          t('초대장에 주변 풍경이나 기다릴 방향이 적혀 있나요?', 'Does the invitation mention a landmark or which way to face?'),
          t('물이 솟는 곳이래요. 바깥에서 문을 바라볼 때 오른쪽에 서라고 했어요.',
            'It says water shoots up there. Stand on the right when looking at the gate from outside.'),
        ],
        [
          t('동쪽으로 걸어오셨나요?', 'Did you walk east to get here?'),
          t('네. 그런데 두 문이 다 동쪽이에요.', 'Yes. But both gates are on the east side.'),
        ],
        [
          t('행사장까지 얼마나 걸리나요?', 'How long is the walk to the event?'),
          t('어느 쪽이든 비슷해요. 문 옆에 뭔가 있다고 했어요.',
            'About the same either way. They mentioned something by the gate.'),
        ],
      ],
      fields: [
        {
          label: t('문 찾기', 'Locate the gate'),
          options: [t('전시장 동문', 'Hall east gate'), t('공원 동문', 'Park east gate')],
          readback: [t('분수 옆에서', 'By the fountain'), t('연못 옆에서', 'By the pond')],
          reason: t('물이 솟는다는 말은 행사 지도 속 분수를 가리켜요.',
            'Water shooting up identifies the fountain on this event map.'),
        },
        {
          label: t('문 안에서 밖을 볼 때의 위치', 'Position when looking out from inside'),
          options: [t('왼쪽에 서기', 'Stand on the left'), t('오른쪽에 서기', 'Stand on the right')],
          readback: [t('밖에서 문을 보면 오른쪽', 'Right when facing the gate from outside'), t('밖에서 문을 보면 왼쪽', 'Left when facing the gate from outside')],
          reason: t('문 안에서 밖을 보면 초대장과 보는 방향이 반대가 돼요.',
            'Looking out from inside reverses the viewpoint in the invitation.'),
        },
      ],
      ending: t('일행이 분수 쪽에서 손을 흔들어요. 서로 같은 문을 보고 있어요.',
        'Someone waves from the fountain. Both parties are at the same gate.'),
    },
    {
      id: 'midnight',
      title: t('자정을 넘기는 약속', 'A midnight meeting'),
      opening: t('오늘 밤 버스가 떠나기 전에 친구와 만나려고요. 날짜를 헷갈리지 않게 써 주세요.',
        'I want to meet a friend before the night bus leaves. Please make the date clear.'),
      context: t('여행자의 표 / 토요일 00:15 출발. 지금은 금요일 저녁입니다.',
        'Visitor ticket / Departure Saturday 00:15. It is Friday evening in the story.'),
      questions: [
        [
          t('출발 몇 분 전에 만나기로 했나요?', 'How long before departure will you meet?'),
          t('25분 전에요. 먼저 도착한 사람이 기다리기로 했어요.',
            'Twenty-five minutes before. Whoever gets there first will wait.'),
        ],
        [
          t('표에 적힌 날짜가 토요일인가요?', 'Does the ticket say Saturday?'),
          t('네. 표에 적힌 건 만나는 시간이 아니라 버스가 떠나는 시간이죠.',
            'Yes. The ticket shows when the bus leaves. Our meeting is earlier.'),
        ],
        [
          t('두 분이 같은 버스를 타시나요?', 'Are you both taking the same bus?'),
          t('친구는 배웅만 해 줘요. 만나기로 한 시각을 전해야 해요.',
            'My friend is just seeing me off. I need to pass on the meeting time.'),
        ],
      ],
      fields: [
        {
          label: t('만나는 요일', 'Meeting day'),
          options: [t('금요일 밤', 'Friday night'), t('토요일 밤', 'Saturday night')],
          readback: [t('오늘 밤에', 'Tonight'), t('내일 밤에', 'Tomorrow night')],
          reason: t('자정 15분 뒤에서 25분을 빼면 전날 밤이에요.',
            'Subtracting 25 minutes from 15 past midnight takes you to the previous day.'),
        },
        {
          label: t('만나는 시각', 'Time to meet'),
          options: ['23:50', '23:40'],
          readback: [t('자정 10분 전에', 'Ten minutes before midnight'), t('자정 20분 전에', 'Twenty minutes before midnight')],
          reason: t('출발까지 남은 25분 중 15분은 자정 뒤, 10분은 자정 전이에요.',
            'Of the 25 minutes, 15 fall after midnight and ten before.'),
        },
      ],
      ending: t('친구가 금요일 일정에 알림을 등록했어요.', 'The friend sets a Friday reminder.'),
    },
    {
      id: 'walkers',
      title: t('먼저 도착한 일행', 'The early arrivals'),
      opening: t('걷기 모임에 늦은 일행이 있어요. 몇 명을 어디서 더 기다리면 될까요?',
        'Some of our walking group are late. How many are we waiting for, and where?'),
      context: t('참가 명단 / 신청 여덟 명, 불참 한 명. 안내자는 명단에 따로 있습니다.',
        'Roster / Eight signed up. One cancelled. The guide has a separate entry.'),
      questions: [
        [
          t('이미 온 사람과 늦은 분들의 약속 장소를 알려 주세요.', 'Who is here already, and what is the meeting point for late arrivals?'),
          t('저를 포함한 참가자 넷과 안내자가 있어요. 늦은 분들은 출발점 대신 두 번째 쉼터로 곧장 온대요.',
            'Four participants including me, plus the guide. Latecomers will skip the start and go straight to the second rest stop.'),
        ],
        [
          t('신청 인원은 모두 여덟 명인가요?', 'Were there eight sign-ups?'),
          t('네. 이미 와 있는 사람은 따로 세야겠어요.', 'Yes. We still need to count those already here.'),
        ],
        [
          t('지난 모임에는 몇 명 오셨나요?', 'How many came last time?'),
          t('지난번에는 결석한 사람이 없었어요. 오늘 명단을 볼까요?',
            'Nobody missed the last walk. Shall we look at this list?'),
        ],
      ],
      fields: [
        {
          label: t('남은 참가자', 'Participants still due'),
          options: [t('세 명 더', 'Three more'), t('두 명 더', 'Two more')],
          readback: [t('넷에 셋을 더해 일곱 명', 'Four plus three makes seven'), t('넷에 둘을 더해 여섯 명', 'Four plus two makes six')],
          reason: t('안내자는 참가자가 아니에요. 여덟 명에서 한 명과 네 명을 빼요.',
            'Exclude the guide. Subtract one cancellation and four arrivals from eight.'),
        },
        {
          label: t('다시 모일 곳', 'Regroup at'),
          options: [t('두 번째 쉼터', 'Second rest stop'), t('출발점', 'Starting point')],
          readback: [t('첫 쉼터를 지난 다음 쉼터에서', 'At the rest stop after the first'), t('처음 출발한 곳에서', 'Where the walk started')],
          reason: t('늦는 세 명은 두 번째 쉼터로 곧장 옵니다.', 'The three late arrivals are coming directly to the second rest stop.'),
        },
      ],
      ending: t('두 번째 쉼터에서 일곱 명이 모였어요. 안내자가 새로 인원을 확인해요.',
        'Seven participants gather at the second stop. The guide checks the count.'),
    },
  ];
}
