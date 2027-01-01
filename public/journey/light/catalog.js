import * as motion from './motion/meta.js';
import * as waves from './waves/meta.js';
import * as sun from './sun/meta.js';
import * as water from './water/meta.js';
import * as mirror from './mirror/meta.js';
import * as shadow from './shadow/meta.js';
import * as color from './color/meta.js';
import * as camera from './camera/meta.js';

export const labs={
  water:{
    ...water,label:['물과 굴절','Refraction hall'],
    maker:['빛의 수족관','Light aquarium'],
    caption:['물과 유리를 통과해요','Cross water and glass'],
    open:()=>import('./water/index.js'),
    create:()=>import('./water/maker.js')
  },
  sun:{
    ...sun,label:['햇빛 정원','Sun garden'],
    maker:['햇살 마당 설계실','Sunlit courtyard designer'],
    caption:['해를 따라 그늘을 살펴요','Follow the moving shade'],
    open:()=>import('./sun/index.js'),
    create:()=>import('./sun/maker.js')
  },
  waves:{
    ...waves,label:['파동 실험실','Wave hall'],
    maker:['파동 수조','Ripple tank'],
    caption:['작은 파동이 겹쳐요','Combine ripples of light'],
    open:()=>import('./waves/index.js'),
    create:()=>import('./waves/maker.js')
  },
  motion:{
    ...motion,label:['움직이는 그림','Moving pictures'],
    maker:['회전 그림통','Drum animator'],
    caption:['정지 화면에 움직임을 줘요','Turn stills into motion'],
    open:()=>import('./motion/index.js'),
    create:()=>import('./motion/maker.js')
  },
  mirror:{
    ...mirror,label:['거울과 빛길','Mirror hall'],
    maker:['거울 설계소','Mirror studio'],
    caption:['빛의 방향을 바꿔요','Bend a path of light'],
    open:()=>import('./mirror/index.js'),
    create:()=>import('./mirror/maker.js')
  },
  shadow:{
    ...shadow,label:['그림자와 종이','Shadow hall'],
    maker:['밤빛 종이등 공방','Night lantern studio'],
    caption:['빛을 가려 모양을 만들어요','Shape the light with paper'],
    open:()=>import('./shadow/index.js'),
    create:()=>import('./shadow/maker.js')
  },
  color:{
    ...color,label:['색을 입히는 빛','Colour hall'],
    maker:['빛그림 작업실','Light picture studio'],
    caption:['빛을 더하고 걸러요','Mix and filter light'],
    open:()=>import('./color/index.js'),
    create:()=>import('./color/maker.js')
  },
  camera:{
    ...camera,label:['작은 사진관','Camera hall'],
    maker:['렌즈 설계대','Lens designer'],
    caption:['순간을 선명하게 담아요','Capture a sharp moment'],
    open:()=>import('./camera/index.js'),
    create:()=>import('./camera/maker.js')
  }
};

export const paths=[
  {
    title:['과학관 한 바퀴','Around the museum'],
    hook:['여덟 전시에서 한 번씩 도구를 써 봅니다.',
      'Use an instrument in every hall.'],
    stops:[0,24,48,72,96,120,144,168]
  },
  {
    title:['햇빛 아래에서','Out in the sun'],
    hook:['해의 높이를 읽고 나무 그늘과 창가에 빛이 드는 때를 찾아요.',
      'Read the height of the Sun and trace shadows in a garden and a window.'],
    stops:[120,128,28,125,138,133,143]
  },
  {
    title:['빛의 모험','Follow the light'],
    hook:['물 아래에서 시작해 유리와 파동의 세계를 지나세요.',
      'Start underwater and travel through glass into the world of waves.'],
    stops:[96,106,113,145,154,161,167]
  },
  {
    title:['동네 영화 촬영','A neighbourhood film'],
    hook:['카메라를 맞추고 연속 사진을 정리한 뒤 움직임을 분석해요.',
      'Set a camera, restore a strip of film and analyse the movement.'],
    stops:[81,92,169,180,185,191]
  },
  {
    title:['처음 만나는 빛','First light'],
    hook:['거울부터 사진기까지 네 전시에서 한 가지씩 체험해요.',
      'Try one instrument in four halls, from mirrors to cameras.'],
    stops:[0,24,48,72]
  },
  {
    title:['저녁 공연 준비','Before the evening show'],
    hook:['종이등을 밝히고 무대의 빛을 섞어 공연 사진을 남겨요.',
      'Light a lantern, mix the stage lights and take a photograph.'],
    stops:[33,50,26,43,90]
  },
  {
    title:['사라진 색의 행방','The missing colour'],
    hook:['빛이 갈라지고 흡수될 때 어떤 색이 남는지 따라가요.',
      'Track which colours survive a split, a mask and a filter.'],
    stops:[9,57,41,65,60,14]
  },
  {
    title:['빛으로 재는 거리','Measuring with light'],
    hook:['물체를 미끄러뜨리고 렌즈를 바꿔 상이 맺히는 곳을 찾아요.',
      'Move objects and swap lenses to find where the image forms.'],
    stops:[25,74,18,29,78,84,23]
  },
  {
    title:['마지막 전시 해설사','Closing tour'],
    hook:['앞쪽 네 전시의 가장 어려운 장면을 차례로 만나요.',
      'Take on the hardest scene in the first four halls.'],
    stops:[7,31,55,79,15,39,63,87,23,47,71,95]
  }
];
