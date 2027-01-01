import { passage } from './passage.js';

export const motifs = [
  ['초승달','Crescent'],['제비','Swallow']
];

export const departures = [
  [
    ['달빛이 종이배 앞머리까지 흘러요. 새가 지붕을 떠났습니다.',
      'Moonlight reaches the bow. The little bird has left the roof.'],
    ['등에 그린 제비가 펄럭여요. 작은 배가 그 그림자를 따라갑니다.',
      'The painted swallow stirs. A tiny boat follows its shadow.']
  ],
  [
    ['우체통에 달 모양 소인이 찍혔어요. 편지는 물길을 따라 계속 갑니다.',
      'A crescent postmark lands on the letter. It continues along the canal.'],
    ['제비 우표에 빛이 닿았어요. 다리 건너에서 누군가 손을 흔듭니다.',
      'Light catches the swallow stamp. Someone waves from across the bridge.']
  ],
  [
    ['“다음 봄에도 같이 오자.” 물결 위로 손글씨가 떠올랐어요.',
      '“Let’s come back together next spring.” Handwriting surfaces in the ripples.'],
    ['“첫 제비를 보면 소식을 전할게.” 편지 한 줄이 떠올랐어요.',
      '“I’ll write when I spot the first swallow.” A line of the letter appears.']
  ],
  [
    ['펌프가 돌아가도 달빛은 꺼지지 않아요. 배가 빛의 문을 향해 떠납니다.',
      'The pump starts. Moonlight holds steady as the boat leaves for the gate of light.'],
    ['물이 오르내리는 동안 제비 등이 배를 빛의 문까지 배웅해요.',
      'The water rises and falls. A swallow lantern sees the boat to the gate of light.']
  ]
];

const scenes = [
  {
    ranges:[[4,4],[0,9],[0,0]], start:[4,8,0],
    tides:[[164,null,481]], alternate:[[164,null,401]], gap:0,width:7
  },
  {
    ranges:[[0,9],[0,9],[0,0]], start:[4,4,0],
    tides:[[192,234,496]], alternate:[[192,255,401]], gap:5,width:6
  },
  {
    ranges:[[0,9],[0,9],[-5,5]], start:[3,0,5],
    tides:[[148,235,387]], alternate:[[148,224,422]], gap:4,width:5
  },
  {
    ranges:[[0,10],[0,9],[-5,5]], start:[5,3,-1],
    tides:[[212,258,447],[148,235,418]], alternate:[[212,248,401],[148,244,386]], gap:6,width:6
  }
];

export function arrangement(level,motif) {
  if (!Number.isInteger(level) || level<0 || level>3 || ![0,1].includes(motif)) throw new RangeError('Unknown scene');
  const scene = scenes[level];
  const conditions = motif === 0 ? scene.tides : scene.alternate;
  return {
    motif,level,start:scene.start,ranges:scene.ranges,index:1.33,
    tides:conditions.map(([y,post,goal])=>({y,post,goal,gap:scene.gap,width:scene.width}))
  };
}

export function observe(board,settings) {
  const reports = board.tides.map(tide=>passage(settings,tide,board.index));
  return {reports,complete:reports.every(report=>report.complete)};
}

export function solutions(board) {
  const answers = [];
  const [[a,b],[c,d],[e,f]] = board.ranges;
  for (let mount=a;mount<=b;mount++) {
    for (let tilt=c;tilt<=d;tilt++) {
      for (let pitch=e;pitch<=f;pitch++) {
        const values = [mount,tilt,pitch];
        if (observe(board,values).complete) answers.push(values);
      }
    }
  }
  return answers;
}
