import { apertures,speeds,gains } from './bench.js';

export const names={
  distance:['물체 거리','Object distance'],
  depth:['상자 깊이','Box depth'],
  offset:['카드 중심 높이','Card elevation'],
  screen:['스크린 거리','Screen distance'],
  focal:['초점 거리','Focal length'],
  iris:['조리개','Aperture'],
  time:['셔터 시간','Shutter time'],
  iso:['감도','Sensitivity']
};
export const format=(key,v)=>{
  if(key==='iris') return 'f/'+apertures[v];
  if(key==='time') return speeds[v]+' s';
  if(key==='iso') return 'ISO '+gains[v];
  return +v.toFixed(2)+' cm';
};
const cm=n=>format('length',n);

export function targetText(b,t) {
  if (b.mode===0) return [
    t(['분홍색 눈금에 카드의 위아래 끝을 맞추세요. 중심은 광축 위가 양수입니다.',
      'Fit both ends of the card between the pink marks. Positive values are above the axis.']),
    t(['상의 높이','Image height'])+' '+cm(Math.abs(b.target.height)),
    t(['상의 중심','Image centre'])+' '+cm(b.target.center)
  ];
  if (b.mode===1) return [
    t(['두 광선이 스크린에서 만나게 하세요. 아래쪽 분홍 화살표가 목표입니다.',
      'Meet both rays on the screen. Match the downward pink arrow.']),
    t(['물체 높이','Object height'])+' '+cm(b.height),
    t(['상의 높이','Image height'])+' '+cm(Math.abs(b.target.height))
  ];
  return [
    t(['밝기 차이는 0단, 자전거의 흔들림은 1픽셀 이내로 맞추세요.',
      'Aim for zero stops of difference and at most one pixel of bicycle blur.']),
    t(['조리개 값 하한','Minimum f-number'])+' '+format('iris',b.near),
    t(['감도 상한','Maximum gain'])+' '+format('iso',b.grain),
    t(['사진 속 이동 속도','Image speed'])+' '+b.motion+' px/s'
  ];
}

export function readings(b,r,t) {
  if (b.mode===0) return [
    [t(['지금 높이','Height now'])+' '+cm(Math.abs(r.height)),r.sized],
    [t(['지금 중심','Centre now'])+' '+cm(r.center),r.centered],
    [t(r.fits?['화면 안에 들어와요','In frame']:['화면 밖으로 잘려요','Clipped']),r.fits]
  ];
  if (b.mode===1) {
    const location=r.virtual?t(['렌즈 앞의 허상','Virtual image in front']):
      r.parallel?t(['평행한 두 광선','Parallel rays']):
      t(['렌즈 뒤','Behind lens'])+' '+cm(r.image);
    return [
      [location,r.focused],
      [t(['두 광선 사이','Ray separation'])+' '+cm(r.split),r.focused],
      [t(['결상 높이','Image size'])+' '+(r.height===null?'…':cm(Math.abs(r.height))),r.sized]
    ];
  }
  return [
    [t(['밝기 차이','Difference'])+' '+(r.stops>0?'+':'')+r.stops+' EV',r.stops===0],
    [t(['잔상 길이','Blur'])+' '+r.smear.toFixed(2)+' px',r.fast],
    [t(r.depth?['뒷배경도 선명해요','Enough depth']:['조리개를 더 조이세요','Stop down further']),r.depth]
  ];
}
export const lessons=[
  [
    ['빛은 구멍을 지나면서 서로 교차합니다. 카드가 올라가면 상은 내려갑니다.',
     'Light rays cross at the hole. Raising the card lowers its image.'],
    ['상자 깊이를 물체 거리로 나눈 값이 배율의 크기입니다. 높이와 중심을 같은 비율로 바꿔 보세요.',
     'Box depth divided by object distance gives the magnification magnitude. It scales height and offset together.'],
    ['구멍 크기와 회절은 생략한 광선 그림입니다. 그림의 가로와 세로 축척은 다릅니다.',
     'The diagram ignores hole size and diffraction. Horizontal and vertical scales differ.']
  ],
  [
    ['중심을 지나는 광선은 직진하고 광축과 평행했던 빛은 초점 F를 지납니다.',
     'A central ray continues straight. A ray parallel to the axis goes through the focus F.'],
    ['물체가 초점보다 멀어야 스크린에 실상이 생깁니다. 거리의 역수를 더하면 초점 거리의 역수입니다.',
     'Place the object beyond F for a real image. The reciprocals of the two distances sum to the reciprocal focal length.'],
    ['얇은 렌즈의 근축 근사입니다. 화면을 벗어난 빛은 스크린 끝에 표시합니다.',
     'Thin-lens approximation near the axis. Off-screen rays are marked at the screen edge.']
  ],
  [
    ['더 빠른 셔터는 움직임을 멈추지만 센서가 빛을 모을 시간도 줄입니다.',
     'A faster shutter freezes motion but shortens the time available to collect light.'],
    ['조리개 값이나 셔터 속도를 한 칸 높이면 빛이 절반이 됩니다. 감도를 두 배로 올리면 표시 밝기가 돌아옵니다.',
     'Each higher f-number or faster shutter halves the light here. Doubling gain restores displayed brightness.'],
    ['시장 풍경은 예시입니다. 밝기는 한 단 단위로, 선명도는 조리개 하한으로 단순화했습니다.',
     'Illustrative market scene. Brightness uses whole stops and depth of field uses a minimum f-number.']
  ]
];
