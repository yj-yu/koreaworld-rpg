import { rad } from './optics.js';
import { fluids, railX, beamTilt } from './tank.js';
import { coreIndex, launchAngle } from './fibre.js';
import { glasses, launchY, rotation } from './prism.js';

export const knobs = [
  [['광원 위치','Lamp position'],['입사각','Incidence'],['위층 액체','Upper fluid']],
  [['입구 높이','Entry position'],['입사각','Incidence'],['중심 유리','Core glass']],
  [['광원 높이','Source height'],['프리즘 회전','Prism rotation'],['재질','Glass']]
];

export const goals = [
  ['빛을 모든 고리에 차례로 통과시켜 진주를 밝히세요.','Light the pearl after passing the hoops in order.'],
  ['빛이 흠집을 피해 정해진 횟수만큼 전반사하고 수신기에 닿게 하세요.',
    'Avoid the scratches and reach the receiver after the required number of total reflections.'],
  ['빨강과 파랑 계기에서 동그란 점을 같은 색의 가는 목표선에 맞추세요.',
    'Align the dots with the thin target marks on the red and blue gauges.']
];

const signals = {
  scratch:['빨간 흠집에 흡수됐어요. 입구 위치나 각도를 바꾸세요.',
    'A scratch absorbed the beam. Move the entry or change the launch angle.'],
  leak:['빛이 새고 있어요. 벽 입사각이 임계각을 넘어야 해요.',
    'Light leaked. Wall incidence must exceed the critical angle.'],
  count:['반사 횟수를 맞추세요. 입사각의 절댓값이 클수록 자주 부딪혀요.',
    'Match the reflection count. Larger launch angles usually give more bounces.'],
  outlet:['반사 횟수는 맞아요. 수신기의 가는 틈을 조준하세요.',
    'Count matched. Aim for the thin opening of the receiver.'],
  vertex:['꼭짓점에서는 굴절 방향을 정할 수 없어요.','There is no unique surface normal at a vertex.'],
  miss:['프리즘을 벗어났어요. 광원을 옮기세요.','The beam missed the prism. Move the source.'],
  escape:['빛이 화면 위아래로 벗어났어요.','The beam left the frame before reaching the docks.'],
  trapped:['경계면을 열두 번 만났어요. 다른 방향으로 시도하세요.',
    'Stopped after twelve face encounters. Try a different orientation.']
};

export const manuals = [
  [
    ['빛은 굴절률 n이 큰 쪽으로 들어갈 때 경계에 수직인 법선 쪽으로 꺾여요. 점선은 법선과 굴절하지 않았을 때의 경로예요.',
      'Entering a higher index n bends light toward the normal, perpendicular to the surface. Dashes show normals and the unrefracted route.'],
    ['입사각은 아래를 향한 수직선에서 재요. 양수는 오른쪽이에요. 위치와 깊이는 그림 단위예요.',
      'Incidence is measured from straight down, positive to the right. Positions and depths use drawing units.'],
    ['고리는 빛을 막지 않는 감지기예요. 순서가 끊기면 다음 고리는 쉬어요. 투명 칸막이의 두께와 용액의 섞임은 무시해요.',
      'Hoops sense without blocking. A miss deactivates later sensors. Partition thickness and fluid mixing are ignored.']
  ],
  [
    ['수평선에서 아래로 기울면 입사각이 양수예요. 입구 위치는 위에서 아래로 읽어요. 작은 각도일수록 벽을 스치듯 지나가요.',
      'Positive launch angles slope down. Entry position runs top to bottom. Small launch angles graze the wall.'],
    ['바깥층보다 중심 유리의 굴절률이 높아야 전반사가 가능해요. 임계각은 두 물질의 굴절률로 정해져요.',
      'Total reflection requires a higher index in the core than outside. The two indices determine the critical angle.'],
    ['직선 유리관의 단면이에요. 흠집은 빛을 흡수해요. 전반사가 깨지면 굴절한 빛만 그려요. 수신기는 끝면에 붙어 있어요.',
      'A straight guide in cross section. Scratches absorb light. If total reflection fails, only the refracted ray is shown. The receiver touches the end face.']
  ],
  [
    ['두 파장은 한 점에서 수평으로 출발해요. 파랑은 파장이 짧아 이 모형의 유리에서 더 많이 꺾여요.',
      'Two wavelengths leave one point horizontally. Shorter blue waves bend more strongly in these glasses.'],
    ['광원 위치는 위에서 아래로, 회전은 시계 방향으로 재요. 점선은 빨강이 만나는 면의 법선이에요. 흰 점은 전반사를 나타내요.',
      'Lamp position runs downward and rotation runs clockwise. Dashes show face normals for red. White dots mark total reflection.'],
    ['두 색은 오른쪽의 같은 스크린에 닿아요. 눈금은 읽기 쉽게 따로 그렸어요. n = A + B/λ² 식으로 굴절률을 근사해요. λ는 마이크로미터 단위예요.',
      'Both colours hit one screen. Separate scales improve legibility. We approximate the index with n = A + B/λ², using micrometres.']
  ]
];

export function signed(value,digits=1) {
  const s = Number(value.toFixed(digits));
  return (s > 0 ? '+' : '') + s;
}

export function deg(value) {
  return (value/rad).toFixed(1)+'°';
}

export function setting(board,index,value,t) {
  if (board.mode === 0) {
    if (index === 0) return String(railX(value));
    if (index === 1) return signed(beamTilt(value),0)+'°';
    return t(fluids[value].name)+' '+fluids[value].n.toFixed(2);
  }
  if (board.mode === 1) {
    if (index === 0) return (50+value*10)+'%';
    if (index === 1) return signed(launchAngle(value),0)+'°';
    return 'n '+coreIndex[value].toFixed(2);
  }
  if (index === 0) return String(launchY(value));
  if (index === 1) return rotation(value)+'°';
  return t(glasses[value].name);
}

export const colours = [['빨강 656 nm','Red 656 nm'],['파랑 436 nm','Blue 436 nm']];

export function objective(board,t) {
  if (!board.mode && board.targets.length === 1) {
    return t(['진주에 빛을 비추세요. 각도를 바꾸면 물속에서 경로가 꺾여요.',
      'Aim for the pearl. Watch the beam bend as you change the angle.']);
  }
  if (board.mode === 1) return t(goals[1])+' '+t(['목표 횟수','Target count'])+' '+board.count;
  if (board.mode === 2) {
    if (board.targets.includes(null)) {
      const colour = board.targets[0] == null ? 1 : 0;
      return t(colours[colour])+' / '+t(['동그란 점을 가는 목표선에 맞추세요. 다른 색은 자유예요.',
        'Align the dot with the thin target mark. The other colour is free.']);
    }
    if (board.internal) return t(goals[2])+' '+t(['두 색 모두 전반사가 필요해요.','Both colours must reflect internally.']);
  }
  return t(goals[board.mode]);
}

export function symptom(board,result,t) {
  if (result.complete) return t(['정확히 도착했어요. 실험 성공!', 'Right on target. Experiment complete!']);
  if (!board.mode) {
    const hit = result.error;
    const offset = hit.offset;
    const goal = hit === result.hits.at(-1) ? t(['진주','Pearl']) : t(['고리','Hoop'])+' '+(result.hits.indexOf(hit)+1);
    return goal+' / '+(offset < 0 ? t(['빛이 중심보다 왼쪽에 있어요.','The beam is left of centre.']) :
      t(['빛이 중심보다 오른쪽에 있어요.','The beam is right of centre.']))+' '+signed(offset);
  }
  if (board.mode === 1) return t(signals[result.reason]);
  const i = result.rays.findIndex(r => r.enabled && !r.met);
  const item = result.rays[i];
  if (item.reason !== 'screen') return t(colours[i])+' / '+t(signals[item.reason]);
  if (board.internal && !item.events.some(e => e.reflected)) return t(colours[i])+' / '+
    t(['전반사가 없어요. 다른 면으로 빛을 보내세요.','No total reflection. Aim for another face.']);
  return t(colours[i])+' / '+(item.offset < 0 ? t(['목표선보다 위','Above target']) :
    t(['목표선보다 아래','Below target']))+' '+signed(item.offset,2);
}

export function readings(board,result,t) {
  if (board.mode === 0) {
    return [
      [t(['층별 각도','Layer angles']),[result.alpha,result.beta,result.gamma].map(deg).join(' → ')],
      ...result.hits.map((h,i) => [
        h === result.hits.at(-1) ? t(['진주','Pearl']) : t(['고리','Hoop'])+' '+(i+1),
        (h.blocked ? t(['대기','Waiting']) : signed(h.offset))+' / ±'+h.half,h.met
      ])
    ];
  }
  if (board.mode === 1) {
    return [
      [t(['바깥층 굴절률','Cladding index']),board.clad.toFixed(2)],
      [t(['벽 입사각','Wall incidence']),result.beta ? deg(result.strike) : '∅'],
      [t(['임계각','Critical angle']),result.threshold == null ? t(['없음','None']) : deg(result.threshold)],
      [t(['전반사 횟수','Total reflections']),result.reflections.length+' / '+board.count,result.reflections.length === board.count],
      [t(['수신기 오차','Receiver offset']),result.offsetY == null ? '∅' : signed(result.offsetY)+' / ±'+board.half,
        result.offsetY != null && Math.abs(result.offsetY)<=board.half]
    ];
  }
  return result.rays.flatMap((item,i) => [
    [t(colours[i]),'n '+item.n.toFixed(3)],
    [t(['전반사 횟수','Total reflections']),String(item.events.filter(e=>e.reflected).length)],
    [t(['도착 오차','Dock offset']),!item.enabled ? t(['자유','Free']) :
      item.offset == null ? '∅' : signed(item.offset,2)+' / ±'+board.half,item.met]
  ]);
}
