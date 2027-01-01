import {labs} from './catalog.js';
import {rooms} from './notebook.js';
import {el,button} from './dom.js';
import {benchName} from './panels.js';

// Players can revisit the thought behind each stamp without replaying
// a puzzle, even after they switch the language of the surrounding game.
const cards={
  water:[
    ['물에서 공기로 나온 광선은 법선에서 멀어집니다. 위에서 보면 물속 물체가 실제보다 얕게 보여요.',
      'Light bends away from the normal as it leaves water for air. Underwater objects appear shallower from above.'],
    ['굴절률이 더 작은 물질과의 경계에서 입사각이 임계각보다 크면 빛은 안으로 전반사됩니다.',
      'Above the critical angle at a boundary with a lower index, light reflects back inside.'],
    ['유리의 굴절률이 파장에 따라 달라지면 프리즘에서 색마다 다른 방향으로 빛이 나갑니다.',
      'When the index of glass depends on wavelength, colours leave a prism in different directions.']
  ],
  sun:[
    ['해시계 눈금은 태양의 위치를 따릅니다. 표준시와는 차이가 있어요.',
      'Sundials track the position of the Sun. Their readings can differ from standard time.'],
    ['해가 지평선 가까이 내려갈수록 평지에 선 기둥의 그림자는 길어집니다.',
      'A vertical post on level ground casts a longer shadow when the Sun is low.'],
    ['태양의 고도가 달라지면 같은 창을 지나도 바닥에서 빛이 닿는 자리가 달라집니다.',
      'As the Sun changes altitude, a patch of light from the same window moves across the floor.']
  ],
  waves:[
    ['두 파동이 같은 크기로 반대 위상에서 만나면 변위가 상쇄됩니다.',
      'Two equal waves in opposite phases cancel each other at their meeting point.'],
    ['두 틈 사이가 좁아지면 멀리 놓인 스크린의 간섭무늬 간격이 커집니다.',
      'Narrowing the separation of two slits spreads the fringes on a distant screen.'],
    ['선편광을 편광판에 비추면 두 방향이 수직일 때 투과하는 빛의 세기가 가장 작습니다.',
      'Linearly polarized light has minimum transmission when the filter axis is perpendicular to its polarization.']
  ],
  motion:[
    ['연속 사진에서 같은 시간 동안 떨어진 간격이 클수록 빠르게 움직인 순간입니다.',
      'A larger distance between equally timed photographs indicates faster motion.'],
    ['반복 무늬가 한 칸보다 조금 덜 돌 때마다 찍으면 바퀴가 뒤로 가는 것처럼 보입니다.',
      'Sampling just short of a whole pattern interval makes a rotating wheel appear to run backwards.'],
    ['한 장에 남는 궤적은 셔터가 열려 있는 동안 지나간 길입니다.',
      'A photograph traces the path taken while the shutter was open.']
  ],
  mirror:[
    ['거울을 따라 되돌아가면 출발점으로 돌아가요. 빛이 들어오는 각과 나가는 각은 법선을 기준으로 같습니다.',
      'Retrace a reflected path to its source. Both angles are equal when measured from the normal.'],
    ['빛을 두 갈래로 나누면 각각은 약해집니다. 두 갈래에 남은 빛을 합쳐도 처음의 빛보다 클 수 없어요.',
      'Splitting a beam divides its power. The two branches together cannot exceed the original.'],
    ['잠망경에서 두 거울을 나란히 두면 빛의 방향은 그대로이고 지나는 높이만 달라질 수 있어요.',
      'Two parallel mirrors in a periscope can shift the height of a ray without changing its direction.']
  ],
  shadow:[
    ['빛 가까이 가져간 물체는 더 넓은 각도를 가립니다. 막을 그대로 두면 그림자가 커져요.',
      'An object near a point lamp covers a wider angle and casts a larger shadow on a fixed screen.'],
    ['종이를 겹치면 같은 자리에 구멍이 모두 있어야 그 길로 빛이 통합니다.',
      'Light only passes straight through a stack of paper where every layer has an opening.'],
    ['한쪽 광원만 보이는 자리에서는 다른 쪽 빛이 빠진 색이 나타납니다.',
      'When just one lamp is visible, the colour from the hidden lamp is missing.']
  ],
  color:[
    ['서로 다른 빛을 같은 자리에 비추면 빛의 각 성분이 더해집니다.',
      'When light beams overlap, their contributions add channel by channel.'],
    ['필터는 특정 빛을 줄입니다. 이미 걸러진 빛은 두 번째 필터로 되살릴 수 없어요.',
      'A filter attenuates light. A second passive filter cannot bring a removed component back.'],
    ['세 무늬의 위치가 어긋나면 흰 가장자리가 여러 색으로 갈라질 수 있어요.',
      'Misaligned patterns can split a white edge into coloured fringes.']
  ],
  camera:[
    ['피사체와 구멍 사이 거리를 두 배로 늘리면 상의 길이가 절반이 됩니다.',
      'Doubling the distance to the pinhole halves the image size at a fixed box depth.'],
    ['빛이 실제로 모여야 스크린에 선명한 상이 맺힙니다. 허상은 스크린에 받지 못해요.',
      'A sharp image on a screen requires rays to meet. A virtual image cannot be caught there.'],
    ['셔터가 열리는 동안 피사체가 더 많이 움직일수록 긴 잔상이 남습니다.',
      'The farther the subject moves while the shutter is open, the longer the motion streak.']
  ]
};
export function observation(s,t) {
  return t(cards[s.room][s.mode]);
}

export function notes({root,t,book,go}) {
  const all=book.summary();
  const tabs=el(root,'div','row lw-actions');
  const count=el(root,'p','muted');
  count.setAttribute('role','status');
  const pages=el(root,'div','lw-notes');
  const filters=[
    [['전체 관찰','All benches'],()=>true],
    [['진행 중인 실험','In progress'],s=>s.started],
    [['마친 실험','Completed experiments'],s=>s.best!==null],
    [['아직 안 해 본 실험','Not tried'],s=>!s.started && s.best===null]
  ];
  function list(which) {
    [...tabs.children].forEach((b,i)=>{
      b.classList.toggle('primary',i===which);
      b.setAttribute('aria-pressed',String(i===which));
    });
    const matches=all.filter(filters[which][1]);
    count.textContent=t(filters[which][0])+' '+matches.length+' / '+all.length;
    pages.replaceChildren();
    if (!matches.length) {
      button(pages,t(['전시 입구로','Visit the entrance']),()=>go('hall'));
      return;
    }
    for(const room of rooms) {
      labs[room].titles.forEach((title,mode)=>{
        const same=s=>s.room===room&&s.mode===mode;
        const rows=matches.filter(same);
        if (!rows.length) return;
        const panel=el(pages,'section','panel');
        el(panel,'h3','',t(title));
        if(all.some(s=>same(s)&&s.best!==null)) el(panel,'p','lw-pass',observation(rows[0],t));
        else el(panel,'p','muted',t(labs[room].descriptions[mode]));
        const nav=el(panel,'div','row');
        for(const s of rows) {
          const label=s.level+1+(s.started?' ↻':'')+(s.best!==null?' ✓ '+s.best:'');
          const b=button(nav,label,()=>go('play',s));
          b.setAttribute('aria-label',benchName(s,t)+(s.started?' '+t(['이어 하기','Resume']):'')+
            (s.best!==null?' '+t(['최소 조작','Fewest moves'])+' '+s.best:''));
        }
      });
    }
  }
  filters.forEach(([name],i)=>button(tabs,t(name),()=>list(i)));
  el(root,'p','muted',t(['↻ 저장한 실험, ✓ 뒤 숫자는 최소 조작 횟수입니다.',
    '↻ saved draft, ✓ followed by your fewest moves.']));
  list(0);
}
