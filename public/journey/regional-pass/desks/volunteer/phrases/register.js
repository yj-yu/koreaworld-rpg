// These conversations test what the directory actually says. Never infer
// current staff, seasonal dates, holiday closures or live service availability.
function languageField(t, code) {
  const yes = t('안내 가능으로 등록', 'Listed as supported');
  const no = t('안내 불가로 등록', 'Listed as unsupported');
  const unknown = t('지원 여부 미기재', 'Support not recorded');
  const listed = t('가능하다고 적혀 있어요', 'The entry says yes');
  const unavailable = t('불가하다고 적혀 있어요', 'The entry says no');
  const blank = t('이 자료만으로는 몰라요', 'The entry leaves it open');
  const label = t('자료에 실린 답', 'Answer in the directory');
  if (code === 'Y') return {
    label, options: [yes, unknown], readback: [listed, blank],
    reason: t('Y는 해당 언어로 안내한다고 등록했다는 뜻이에요.',
      'Y means this language is listed for guidance.'),
  };
  if (code === 'N') return {
    label, options: [no, unknown], readback: [unavailable, blank],
    reason: t('N은 안내 불가로 등록했다는 뜻이에요. 빈칸과 구분해요.',
      'N explicitly says unsupported. It differs from an empty entry.'),
  };
  return {
    label, options: [unknown, no], readback: [blank, unavailable],
    reason: t('물음표는 미기재예요. 불가로 단정할 수 없어요.',
      'A question mark is missing information. It does not mean no.'),
  };
}

export function languageCase(t, desk, i) {
  const languages = [t('영어', 'English'), t('일본어', 'Japanese'), t('중국어', 'Chinese')];
  const code = desk.languages[i];
  const request = [
    t('영어로 코스 설명을 듣고 싶어요. 지금 바로 들을 수 있을까요?',
      'We need a route explanation in English. Can we get one right now?'),
    t('일본어로 코스 설명을 듣고 싶어요. 지금 바로 들을 수 있을까요?',
      'We need a route explanation in Japanese. Can we get one right now?'),
    t('중국어로 코스 설명을 듣고 싶어요. 지금 바로 들을 수 있을까요?',
      'We need a route explanation in Chinese. Can we get one right now?'),
  ];
  return {
    id: 'language',
    title: t('한 줄에 담긴 세 언어', 'Three languages on one line'),
    opening: t('일행이 자기 언어로 길 안내를 받고 싶대요. 가능하다고 전해도 될까요?',
      'My friends want directions in their language. Can I tell them it is available?'),
    context: [
      languages.map((name, k) => name + ' ' + desk.languages[k]).join(' / '),
      t('Y 가능, N 불가, ? 미기재. 기준일 ', 'Y supported, N unsupported, ? unknown. As of ') + desk.day,
    ].join('. '),
    questions: [
      [
        t('어떤 언어로 언제 안내받고 싶으세요?', 'Which language do they need, and when?'),
        request[i],
      ],
      [
        t('어느 나라에서 오셨나요?', 'Which country are they from?'),
        t('각자 출발한 나라가 달라요. 원하는 언어를 따로 물어봐 주세요.',
          'They came from different countries. Please ask which language they prefer.'),
      ],
      [
        t('일행 중에 길을 아는 분이 있나요?', 'Does anyone in the group know the way?'),
        t('다들 처음 왔어요. 설명을 들을 언어를 정하고 싶어요.',
          'It is a first visit for everyone. We need to choose a language.'),
      ],
    ],
    fields: [
      languageField(t, code),
      {
        label: t('바로 안내할 사람이 있는지', 'Who can help right now'),
        options: [t('현장에 따로 확인', 'Check with staff'), t('등록 정보만으로 확답', 'Promise based on the entry')],
        readback: [t('지금 가능한지는 다시 확인해요', 'We still need to check current staffing'), t('현재 인력까지 확인됐어요', 'Current staffing is confirmed')],
        reason: t('자료에 안내 언어가 있어도 지금 근무 중인 사람은 알 수 없어요.',
          'The language entry does not identify the people on duty now.'),
      },
    ],
    ending: t('일행이 원하는 언어에 표시하고 현장에 물을 내용을 정리했어요.',
      'The group marks its preferred language and prepares a question for the staff.'),
  };
}

export const clock = n => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');

function hoursField(t, hours, which) {
  const label = which ? t('등록 종료 시각', 'Listed closing time') : t('등록 시작 시각', 'Listed opening time');
  if (!hours) return {
    label,
    options: [t('시간 미기재', 'No time given'), t('온종일 운영', 'Open all day')],
    readback: [t('운영 시간이 비어 있어요', 'The hours are missing'), t('24시간 열려 있어요', 'It stays open 24 hours')],
    reason: t('시각이 비어 있어요. 24시간 운영으로 해석하지 않아요.',
      'A missing time cannot establish 24-hour service.'),
  };
  const minutes = hours[which];
  const other = hours[1 - which];
  const say = n => Math.floor(n / 60) + t('시 ', ' h ') + (n % 60) + t('분', ' min');
  return {
    label,
    options: [clock(minutes), clock(other)],
    readback: [say(minutes), say(other)],
    reason: which
      ? t('등록 범위에서 두 번째 시각이 종료 시각이에요.', 'Closing is the second time in the listed range.')
      : t('등록 범위에서 첫 번째 시각이 시작 시각이에요.', 'Opening is the first time in the listed range.'),
  };
}

function seasonalCase(t, desk) {
  const range = hours => hours ? hours.map(clock).join(' ~ ') : t('미기재', 'Not given');
  return {
    id: 'winter',
    title: t('눈 오는 날의 방문', 'A winter visit'),
    opening: t('겨울에 일찍 왔다가 문 앞에서 기다렸어요. 이번에는 등록된 시간을 메모할래요.',
      'We came early one winter and had to wait outside. I want to make a note of the listed hours.'),
    context: [
      t('여름 ', 'Summer ') + range(desk.summer),
      t('겨울 ', 'Winter ') + range(desk.winter),
      desk.day,
    ].join(' / '),
    questions: [
      [
        t('이번에 확인할 계절과 시각은 무엇인가요?', 'Which season and which end of the day should I check?'),
        t('이번에도 겨울이에요. 문 여는 시각과 막판에 들어갈 수 있는지를 알고 싶어요.',
          'Winter again. I need the opening time, and I wonder if I can walk in just before closing.'),
      ],
      [
        t('지난겨울엔 몇 시에 도착하셨어요?', 'When did you arrive last winter?'),
        t('그때는 기억이 잘 안 나요. 등록된 시간표를 보여 주세요.',
          'I cannot remember that trip. Could you show me the registered hours?'),
      ],
      [
        t('눈이 많이 왔나요?', 'Was there much snow?'),
        t('많이 왔지만 날씨보다 운영 시간이 궁금해요.',
          'Yes, but I am asking about the hours, not the weather.'),
      ],
    ],
    fields: [
      hoursField(t, desk.winter, 0),
      {
        label: t('종료 직전 접수', 'Last-minute admission'),
        options: [t('마지막 접수는 별도 확인', 'Check the intake cutoff'), t('종료 직전 접수 보장', 'Guarantee last-minute entry')],
        readback: [t('접수 마감은 따로 물을게요', 'I will ask about the cutoff'), t('마지막 순간에도 접수돼요', 'I can arrive at the last moment')],
        reason: t('안내소 운영 시간과 마지막 접수 시각은 다를 수 있어요.',
          'Service intake may stop before the desk closes.'),
      },
    ],
    ending: t('여행자가 겨울 시간표 옆에 접수 마감 확인이라고 적었어요.',
      'The visitor writes a reminder to check the cutoff beside the winter listing.'),
  };
}

function calendarCase(t, desk) {
  const label = t('등록된 운영일', 'Days on the record');
  const every = t('연중무휴로 표시', 'Marked open every day');
  const unmarked = t('연중무휴 표시 없음', 'No daily flag');
  const holiday = t('모든 공휴일 휴무', 'Closed every holiday');
  return {
    id: 'calendar',
    title: t('연휴에 만날 가족', 'A family holiday'),
    opening: t('연휴에 여기를 들를까 해요. 휴일 운영에 대해 뭐라고 적어야 할까요?',
      'Our family may visit during a holiday. What should our note say about holiday hours?'),
    context: [desk.name, desk.daily ? every : unmarked, desk.day].join(' / '),
    questions: [
      [
        t('자료의 표시와 이번 연휴 공지를 구분해 드릴까요?', 'Should I separate the register entry from this holiday notice?'),
        t('네. 자료에 어떻게 표시됐는지와 이번 연휴의 확정 여부를 나눠 적어 주세요.',
          'Yes. Write down what is listed and whether this particular holiday is confirmed.'),
      ],
      [
        t('가족이 근처에 사나요?', 'Does your family live nearby?'),
        t('모두 다른 동네에 살아요. 휴일 정보만 알면 돼요.',
          'We live in different towns. We just need the holiday details.'),
      ],
      [
        t('다른 여행지도 추천할까요?', 'Would you like other destinations?'),
        t('먼저 이곳의 휴일 운영부터 알고 싶어요.', 'First I need to understand this listing.'),
      ],
    ],
    fields: [
      desk.daily ? {
        label, options: [every, unmarked],
        readback: [t('매일 운영으로 등록됐어요', 'The register says daily'), t('매일 운영 표시는 없어요', 'The daily flag is absent')],
        reason: t('이 안내소에는 연중무휴 표시가 있어요.', 'This centre has the daily flag.'),
      } : {
        label, options: [unmarked, holiday],
        readback: [t('매일 운영인지는 불명확해요', 'Daily opening is unclear'), t('공휴일마다 쉬어요', 'It closes on all holidays')],
        reason: t('연중무휴 표시가 없다고 모든 공휴일에 쉬는 것은 아니에요.',
          'An absent daily flag does not establish a holiday closure.'),
      },
      {
        label: t('이번 연휴 공지', 'Notice for this holiday'),
        options: [t('최신 공지 확인 필요', 'Check the latest notice'), t('이미 연휴 일정 확정', 'Holiday confirmed')],
        readback: [t('이번 일정은 아직 확인 전이에요', 'This holiday still needs checking'), t('이번 일정도 확인됐어요', 'This holiday is confirmed too')],
        reason: t('등록 기준일의 표시만으로 특별 일정을 알 수 없어요.',
          'A dated directory entry cannot confirm special arrangements.'),
      },
    ],
    ending: t('가족이 휴일 공지 확인을 일정표에 추가했어요.', 'The family adds a holiday notice check to the plan.'),
  };
}

function summerCase(t, desk) {
  return {
    id: 'summer',
    title: t('달력에 옮긴 두 숫자', 'Two entries in a planner'),
    opening: t('시간과 날짜를 함께 옮겨 쓰다가 무엇이 무엇인지 헷갈렸어요.',
      'I copied a time and date into my planner and mixed up their meanings.'),
    context: [
      t('자료 기준일 ', 'Record date ') + desk.day,
      t('여름 운영 ', 'Summer hours ') + (desk.summer?.map(clock).join(' ~ ') ?? t('미기재', 'Not given')),
    ].join(' / '),
    questions: [
      [
        t('적으려던 시간과 날짜의 용도를 알려 주세요.', 'What do you need the time and date for?'),
        t('여름에 언제 문을 닫는지와 자료가 언제 기준인지 적으려고요.',
          'I want the summer closing time and the date of the information.'),
      ],
      [
        t('달력을 어디서 받으셨나요?', 'Where did you get the planner?'),
        t('선물이에요. 안에 적힌 숫자가 문제네요.', 'A gift. The problem is the numbers inside.'),
      ],
      [
        t('숫자를 크게 인쇄할까요?', 'Should I print the numbers larger?'),
        t('잘 보이지만 각 숫자의 의미를 알고 싶어요.', 'I can see them. I need to know what each one means.'),
      ],
    ],
    fields: [
      hoursField(t, desk.summer, 1),
      {
        label: desk.day,
        options: [t('자료의 기준일', 'Date of the information'), t('여름 운영 시작일', 'Start of summer service')],
        readback: [t('기록이 가리키는 날짜', 'The date of the record'), t('여름 운영 첫날', 'First day of summer hours')],
        reason: t('기준일은 자료의 날짜예요. 계절별 시간표가 바뀌는 날은 따로 알아봐야 해요.',
          'The date refers to the record. Seasonal changeover dates need a separate check.'),
      },
    ],
    ending: t('여행자가 달력 여백에 날짜의 뜻까지 써 두었어요.',
      'The visitor adds the meaning of the date in the margin.'),
  };
}

export function records(t, desk) {
  const i = Number(desk.day.slice(-2)) % 3;
  return [languageCase(t, desk, i), seasonalCase(t, desk), calendarCase(t, desk), summerCase(t, desk)];
}
