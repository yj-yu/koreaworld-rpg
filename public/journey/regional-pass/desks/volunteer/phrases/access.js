// Visitors choose how their own messages should be delivered. Nobody has
// to reveal a diagnosis, contact details or why they need an accommodation.
export function access(t) {
  return [
    {
      id: 'captions',
      title: t('화면에 남긴 부탁', 'A request on screen'),
      opening: t('동행에게 설명을 전달하고 싶어요. 소리만으로는 조금 어려워요.',
        'I want to pass this explanation to my companion. Audio alone is difficult.'),
      context: t('연습용 자료 / 글로 된 설명과 음성 설명이 준비돼 있습니다.',
        'Practice materials / Text and audio versions are available.'),
      questions: [
        [
          t('어떤 형식과 글자 크기가 편하세요?', 'What format and text size work best?'),
          t('크게 쓴 글을 한 줄씩 보여 주세요. 소리는 끄고요.',
            'Show one line of large print at a time, with the sound off.'),
        ],
        [
          t('소리를 더 키울까요?', 'Shall I turn up the volume?'),
          t('큰 소리도 듣기 어려워요. 다른 방식은 없나요?', 'Louder audio is difficult too. Is there another format?'),
        ],
        [
          t('동행이 어디에서 왔나요?', 'Where is your companion from?'),
          t('같은 동네에서 왔어요. 설명을 보여 주는 방식이 중요해요.',
            'From my neighbourhood. What matters is how we present the explanation.'),
        ],
      ],
      fields: [
        {
          label: t('화면 구성', 'Screen layout'),
          options: [t('큰 글씨로 한 줄씩', 'Large text one line at a time'), t('작은 글씨로 한꺼번에', 'All text at once in small type')],
          readback: [t('큰 글씨를 차례로 읽어요', 'We read large lines in sequence'), t('한 화면에 전부 읽어요', 'We read everything on one screen')],
          reason: t('여행자는 글을 한 줄씩 크게 보고 싶다고 했어요.', 'The visitor requested one large line at a time.'),
        },
        {
          label: t('음성 설정', 'Audio setting'),
          options: [t('무음으로 전달', 'Keep it silent'), t('음량을 높여 전달', 'Turn it up')],
          readback: [t('소리는 꺼 둘게요', 'We leave audio off'), t('큰 소리로 함께 들어요', 'We listen at high volume')],
          reason: t('소리를 끄고 싶다는 요청까지 함께 전해요.', 'Include the request for silence.'),
        },
      ],
      ending: t('동행이 첫 줄을 읽고 다음 줄로 넘겨 달라고 손짓해요.',
        'The companion reads the first line and signals for the next.'),
    },
    {
      id: 'photo',
      title: t('사진 한 장의 범위', 'One photo, one audience'),
      opening: t('행사 사진을 찍어 주실래요? 어디에 쓸지도 말씀드려야 할 것 같아요.',
        'Can you take a photo at the event? I should explain how it will be used.'),
      context: t('연습 상황 / 안내자는 여행자 기기나 행사 기록용 기기를 쓸 수 있습니다.',
        'Practice setting / There is a visitor device and an event camera.'),
      questions: [
        [
          t('어느 기기로 누구에게 보여 줄 사진인가요?', 'Which device should I use, and who may see it?'),
          t('제 휴대폰만 써 주세요. 가족끼리 볼 거라서 행사 소식지에는 싣지 말아 주세요.',
            'Only use my phone. This is for the family. Please keep it out of the event newsletter.'),
        ],
        [
          t('행사에 몇 번 오셨나요?', 'How many times have you visited the event?'),
          t('처음이에요. 사진이 어디로 가는지가 궁금해요.', 'This is my first visit. I care where the picture goes.'),
        ],
        [
          t('세로 사진이 좋으세요?', 'Would you like a portrait orientation?'),
          t('어느 방향이든 괜찮아요. 사용 범위를 먼저 정하고 싶어요.',
            'Either is fine. I would like to agree on the audience first.'),
        ],
      ],
      fields: [
        {
          label: t('촬영 기기', 'Device'),
          options: [t('여행자의 휴대폰만', 'Visitor phone only'), t('행사 카메라도 사용', 'Also use the event camera')],
          readback: [t('제 폰으로만 찍어요', 'Only on my phone'), t('행사 카메라로도 찍어요', 'Also on the event camera')],
          reason: t('요청받은 기기 하나만 사용해요.', 'Use only the requested device.'),
        },
        {
          label: t('사진을 볼 사람', 'Audience'),
          options: [t('가족만 보기', 'Family only'), t('행사 소식지에도 공개', 'Publish in the newsletter too')],
          readback: [t('행사 소식지에는 안 실려요', 'It stays out of the newsletter'), t('소식지 독자에게도 보여요', 'Newsletter readers see it too')],
          reason: t('사진을 찍어 달라는 부탁에 소식지 공개는 포함되지 않았어요.',
            'The request excluded publication in the newsletter.'),
        },
      ],
      ending: t('여행자가 자기 휴대폰으로 사진을 확인하고 가족에게 보여 줘요.',
        'The visitor checks the picture on their phone and shows the family.'),
    },
    {
      id: 'workshop',
      title: t('한 사람 앞에 두 장', 'Two sheets per person'),
      opening: t('체험 교실에서 종이를 나눌 거예요. 이 수량을 선생님께 전해 주시겠어요?',
        'We need paper in the workshop. Can you pass the quantities to the teacher?'),
      context: t('교실 메모 / 어린이 네 명과 보호자 두 명이 왔습니다.',
        'Room note / Four children and two adults have arrived.'),
      questions: [
        [
          t('누가 만들고, 각자 몇 장씩 쓰나요?', 'Who is making something, and how many sheets does each person need?'),
          t('어린이만 만들어요. 한 명에 색종이 두 장, 풀은 둘이 하나씩 나눠요.',
            'Only the children are making crafts. Two sheets each and one glue stick per pair.'),
        ],
        [
          t('종이 색은 정하셨나요?', 'Have you picked a colour?'),
          t('색깔은 상관없어요. 수량을 확인해 주세요.', 'Any colour is fine. Please check quantities.'),
        ],
        [
          t('만든 작품을 전시하나요?', 'Will the crafts go on display?'),
          t('집으로 가져갈 거예요. 준비물 개수부터 알려 주세요.', 'They go home. We need the supply count first.'),
        ],
      ],
      fields: [
        {
          label: t('색종이 수량', 'Paper count'),
          options: [t('색종이 여덟 장', 'Eight sheets'), t('색종이 열두 장', 'Twelve sheets')],
          readback: [t('두 장 묶음 네 개', 'Four packs of two'), t('두 장 묶음 여섯 개', 'Six packs of two')],
          reason: t('어린이 넷만 참여해요. 두 장씩 나누면 여덟 장이에요.',
            'Only four children participate. Two sheets each makes eight.'),
        },
        {
          label: t('풀 수량', 'Glue count'),
          options: [t('풀 두 개', 'Two glue sticks'), t('풀 네 개', 'Four glue sticks')],
          readback: [t('둘씩 나눠 쓸 풀', 'One stick per pair'), t('각자 쓸 풀', 'A stick for each child')],
          reason: t('네 명이 둘씩 짝을 지으면 두 쌍이에요.', 'Four children make two pairs.'),
        },
      ],
      ending: t('네 아이가 두 쌍으로 앉아 종이를 접기 시작해요.',
        'The children sit in two pairs and begin folding.'),
    },
    {
      id: 'quiet',
      title: t('쉬어 가는 산책', 'A walk with breaks'),
      opening: t('걷다가 두 번쯤 앉아야 해요. 우리 모임에 전할 일정을 정리하고 싶어요.',
        'I need to sit twice during the walk. I want to send a plan to the group.'),
      context: t('모임 메모 / 출발 13:00. 쉬는 시간을 빼고 총 45분 걷습니다.',
        'Group note / Start at 13:00. Walking takes 45 minutes excluding breaks.'),
      questions: [
        [
          t('한 번에 몇 분 걷고 얼마나 쉬면 될까요?', 'How long between rests, and how long is each break?'),
          t('15분씩 세 구간으로 걷고, 구간 사이 두 번은 10분씩 쉬어요.',
            'Three walks of 15 minutes each with two ten-minute breaks between them.'),
        ],
        [
          t('평소에 얼마나 자주 걸으세요?', 'How often do you usually walk?'),
          t('날마다 달라요. 이번 모임에서 쉴 시간을 정하고 싶어요.',
            'It varies. I want to plan the breaks for this outing.'),
        ],
        [
          t('산책길에 꽃이 있나요?', 'Are there flowers on the path?'),
          t('잘 모르겠어요. 걷고 쉬는 간격이 먼저예요.', 'I am not sure. The timing matters first.'),
        ],
      ],
      fields: [
        {
          label: t('처음 앉는 시각', 'First rest begins'),
          options: ['13:15', '13:10'],
          readback: [t('출발 15분 뒤 첫 휴식', 'First rest after 15 minutes'), t('출발 10분 뒤 첫 휴식', 'First rest after ten minutes')],
          reason: t('첫 구간을 15분 걷고 나서 쉬어요.', 'The first walk lasts 15 minutes.'),
        },
        {
          label: t('예상 도착 시각', 'Estimated finish'),
          options: ['14:05', '13:55'],
          readback: [t('총 65분 걸려요', '65 minutes in total'), t('총 55분 걸려요', '55 minutes in total')],
          reason: t('걷는 45분에 쉬는 20분을 더하면 총 65분이에요.',
            '45 minutes walking plus 20 minutes resting makes 65 minutes.'),
        },
      ],
      ending: t('모임에서 예상 일정을 받아 보고 앉을 곳을 찾아보기로 했어요.',
        'The group takes the proposed schedule and agrees to check for seats.'),
    },
  ];
}
