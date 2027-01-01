// Each case gives a pace and a witness observation. Players infer the
// maximal consecutive interval containing that observation. The assignment
// never depends on which ending the player chose in the narrative.
export const cases = [
  [
    {
      pace:100, sample:17, fields:['met'],
      brief:['세 사람 모두 약속을 놓친 저녁의 범위를 찾으세요.',
        'Find the stretch when all three miss their meetings.'],
      question:['극장 쪽문으로 갈 승객은 왜 다음 차를 타야 할까요?',
        'Why must the theatre visitor take a later connection?'],
      note:['환승 승강장에 도착한 시각을 보세요. 환승차가 떠난 다음부터 빵 봉투가 버스에 오르기 전까지의 간격입니다.',
        'Check the time at the transfer platform. The gap begins after the connection leaves and ends just before Paper bag can board.']
    },
    {
      pace:115, sample:22, fields:['met'],
      brief:['발걸음이 빨라졌어요. 세 약속이 모두 이어지는 구간을 찾으세요.',
        'Walking is faster. Find the window when all three meetings work.'],
      question:['먼저 달라진 것은 승차 시각일까요, 환승 시각일까요?',
        'Which changes first, boarding or the connection?'],
      note:['첫 승객의 승차 준비가 빨라지는 동시에 두 번째 승객의 환승 거리도 짧은 시간에 지나갑니다.',
        'The runner boards sooner and the second rider also needs less time to reach the connection.']
    }
  ],
  [
    {
      pace:100, sample:12, fields:['red','met'],
      brief:['두 사람이 약속에 닿고 먼저 탄 두 사람은 신호를 기다립니다.',
        'Two meetings work while both riders already on board wait for a light.'],
      question:['출발이 늦어지는데 왜 같은 시각에 내릴까요?',
        'How can a later departure give the same arrival at the stop?'],
      note:['빨간불이 끝날 때까지는 먼저 출발한 이득만큼 교차로에서 더 기다려요.',
        'Until the light changes, any head start is spent waiting at the junction.']
    },
    {
      pace:100, sample:26, fields:['met'],
      brief:['마지막 승객만 약속을 지키는 짧은 틈을 찾으세요.',
        'Only the last rider makes it. Find the narrow gap.'],
      question:['바로 앞뒤 1초에 누구의 일정이 바뀔까요?',
        'Whose plans change one second on either side?'],
      note:['환승차가 떠난 뒤 달려오는 사람이 탑승 준비를 마치기 직전입니다. 시작과 끝이 같은 구간도 있어요.',
        'The connection has gone and the runner is almost ready. A window can start and end on the same second.']
    }
  ],
  [
    {
      pace:100, sample:25, fields:['met','red'],
      brief:['교차로에서 기다리지 않고 마지막 승객만 만남에 성공합니다.',
        'No signal wait and only the last rider meets their contact.'],
      question:['신호가 바뀌는 순간 어느 환승이 끊길까요?',
        'Which connection breaks when the light changes?'],
      note:['승객마다 환승할 버스가 달라요. 내리는 시각과 승강장까지 걷는 시간을 따로 대조해 보세요.',
        'The riders change to different services. Compare alighting and the walk to each platform separately.']
    },
    {
      pace:85, sample:28, fields:['board','red'],
      brief:['달려오는 승객은 다음 차로, 나머지 두 사람은 빨간불 앞으로 갑니다.',
        'The runner waits for the following bus while the other two hit a red light.'],
      question:['다음 버스도 같은 신호를 만날까요?',
        'Does the following bus see the same light?'],
      note:['신호 주기와 배차 간격이 다릅니다. 다음 차를 탄 승객은 별도의 출발 시각으로 계산해요.',
        'Signal and bus intervals differ. The following service has its own departure clock.']
    }
  ],
  [
    {
      pace:100, sample:32, fields:['met','red'],
      brief:['세 사람이 모두 만나지만 버스는 빨간불에 멈춥니다.',
        'All three meet their contacts, but the bus stops at a red light.'],
      question:['신호 대기가 끝나면 곧바로 약속이 깨질까요?',
        'Does anyone miss a meeting as soon as the light turns green?'],
      note:['같은 만남 결과 안에서도 신호만 달라질 수 있습니다. 이번에는 두 조건을 모두 확인하세요.',
        'The light can change without affecting a meeting. Check both observations.']
    },
    {
      pace:100, sample:44, fields:['met','red'],
      brief:['세 사람이 모두 만나고 버스가 교차로를 바로 통과합니다.',
        'All three meetings work and the bus clears the junction immediately.'],
      question:['초록불 뒤에도 환승 시간이 얼마나 남을까요?',
        'How much connection time is left after the light turns green?'],
      note:['환승 시간표는 신호와 따로 움직입니다. 환승 승강장에 정각에 도착하면 탈 수 있어요.',
        'The transfer timetable is independent of the light. Arriving exactly at departure still counts.']
    }
  ],
  [
    {
      pace:100, sample:18, fields:['met'],
      brief:['달려오는 사람과 환승객은 늦고 한 사람은 만납니다.',
        'The runner and the transferring rider are late. One meeting works.'],
      question:['환승이 없는 사람도 늦는 경계는 어디일까요?',
        'When does the rider without a transfer miss the window too?'],
      note:['환승은 한 번에 긴 지연을 만들지만 마지막 도보만으로도 마감 시각을 넘길 수 있어요.',
        'Missing a connection causes a jump, while the last walk alone can still push someone past closing.']
    },
    {
      pace:115, sample:26, fields:['met'],
      brief:['빠른 걸음으로 세 약속을 모두 지키는 순간을 찾으세요.',
        'Find when a faster walk allows all three meetings.'],
      question:['두 번째 승객에게 1초가 더 필요하다면 어떻게 될까요?',
        'What if the second rider needed one more second?'],
      note:['승차 준비가 끝나자마자 문을 닫아야 환승객도 시간을 맞춥니다.',
        'The doors have to close just as the runner is ready for the other rider to make the connection.']
    }
  ],
  [
    {
      pace:100, sample:15, fields:['met'],
      brief:['한 사람만 만나는 두 구간 중 먼저 나타나는 구간입니다.',
        'Of two windows with just one meeting, find the earlier one.'],
      question:['같은 결과가 떨어져 나타나는 이유는 무엇일까요?',
        'Why can the same outcome occur twice?'],
      note:['처음에는 첫 버스를 놓치고 나중에는 환승을 놓칩니다. 두 구간 사이에는 약속이 두 개 이어져요.',
        'First the runner misses the bus. Later a transfer fails. In between, two meetings work.']
    },
    {
      pace:100, sample:48, fields:['met'],
      brief:['한 사람만 만나는 두 구간 중 나중 구간을 찾으세요.',
        'Find the later of the two windows with just one meeting.'],
      question:['이미 버스를 탄 승객이 다시 늦게 되는 이유는 무엇일까요?',
        'Why is the runner late again even after boarding?'],
      note:['신호가 바뀌자 환승 승강장에 늦습니다. 범위의 끝인 60초도 탐색에 포함하세요.',
        'The light changes and the transfer is lost. Include the final second of the experiment.']
    }
  ],
  [
    {
      pace:100, sample:23, fields:['board','red'],
      brief:['다음 차를 기다리는 한 사람과 신호를 기다리는 두 사람이 있습니다.',
        'One waits for another bus, two wait at the junction.'],
      question:['신호 대기와 승차 준비 중 어느 것이 먼저 끝날까요?',
        'Which ends first, the signal wait or boarding preparation?'],
      note:['달려오는 사람이 버스를 타면 세 사람이 같은 신호를 만납니다.',
        'Once the runner boards, all three see the same signal.']
    },
    {
      pace:85, sample:42, fields:['board','met'],
      brief:['세 사람이 같은 버스에 타지만 두 사람만 만납니다.',
        'All three board the same bus, but only two meetings work.'],
      question:['느린 걸음이 승차 준비에 몇 초를 더했나요?',
        'How many seconds does the slower pace add before boarding?'],
      note:['걷는 데 걸린 시간은 올림하고 승차 준비 3초를 더합니다. 그 순간부터 첫 차에 탈 수 있어요.',
        'Round walking time up, then add three seconds for boarding. The first bus is available from that second.']
    }
  ],
  [
    {
      pace:85, sample:1, fields:['met'],
      brief:['늦은 밤의 두 번째 승객만 약속을 지킵니다.',
        'Only the second rider makes a late-night appointment.'],
      question:['날짜가 바뀐 뒤의 시각은 어떻게 읽을까요?',
        'How should you read times after midnight?'],
      note:['다음 날 시각에는 +1이 붙습니다. 자정이 지나도 두 시간표의 간격은 그대로 이어집니다.',
        'Times on the following day carry +1. Midnight does not break the interval between services.']
    },
    {
      pace:115, sample:25, fields:['board','met'],
      brief:['첫 승객이 아직 도착하지 않았고 마지막 승객만 만납니다.',
        'The runner is still approaching and only the last meeting works.'],
      question:['누가 버스에 오르는 순간 이 구간이 끝날까요?',
        'Whose boarding ends this window?'],
      note:['마지막 승객의 여유가 늘었어도 환승객과 달려오는 사람의 경계는 서로 다릅니다.',
        'The last rider gains time, but the connection and the runner still have different cutoffs.']
    }
  ]
];
