import { ray } from './physics.js';

// Each reference is a calibrated setting. The objective is the measured
// output, so equivalent settings count as successful experiments too.
export const interference = [
  {
    title:['같은 높이의 마루','Crests together'],
    clue:['두 파동의 위상이 같으면 마루와 마루가 만나요. B의 진폭을 키워 보세요.',
      'In-phase crests add together. Try raising the amplitude of B.'],
    initial:[2,0,1,0], reference:[2,0,3,0], movable:[2]
  },
  {
    title:['고요한 줄','A silent line'],
    clue:['진폭이 같고 위상이 180° 차이 나면 마루와 골이 만나 사라져요.',
      'Equal amplitudes with a phase difference of 180° cancel crest against trough.'],
    initial:[3,0,3,1], reference:[3,0,3,4], movable:[3]
  },
  {
    title:['사분의 일 바퀴','A quarter turn'],
    clue:['가로축 X에는 오른쪽 화살표가, 세로축 Y에는 위쪽 화살표가 더해져요.',
      'A rightward arrow adds to X. An upward arrow adds to Y.'],
    initial:[2,0,1,7], reference:[2,0,3,2], movable:[2,3]
  },
  {
    title:['거꾸로 선 마루','An inverted crest'],
    clue:['고정된 B가 너무 커 보여도 A를 반대 방향으로 돌리면 합이 작아져요.',
      'If fixed B is too large, turn A against it to reduce the sum.'],
    initial:[1,3,4,3], reference:[3,7,4,3], movable:[0,1]
  },
  {
    title:['두 개의 시곗바늘','Two hands of a clock'],
    clue:['두 화살표의 끝을 이어 목표점에 도달하세요. 길이는 바꿀 수 없어요.',
      'Place the arrows tip to tail to reach the goal. Both lengths are fixed.'],
    initial:[2,1,3,5], reference:[2,6,3,2], movable:[1,3]
  },
  {
    title:['음의 방향','Facing negative'],
    clue:['X와 Y가 둘 다 음수라면 합성 화살표는 왼쪽 아래로 향해요.',
      'Negative X and Y place the resultant arrow in the lower left.'],
    initial:[2,1,2,7], reference:[2,4,4,5], movable:[1,2,3]
  },
  {
    title:['기울어진 두 빛','Two tilted beams'],
    clue:['대각선 화살표는 두 축에 동시에 영향을 줘요. X와 Y의 차이를 먼저 보세요.',
      'A diagonal arrow affects both axes. Start with the difference between X and Y.'],
    initial:[4,7,1,4], reference:[2,1,3,3], movable:[0,1,2,3]
  },
  {
    title:['어둠의 가장자리','Edge of darkness'],
    clue:['밝기가 같아도 파형은 다를 수 있어요. 합성파의 방향과 길이를 모두 맞추세요.',
      'Different waveforms can have equal intensity. Match both direction and length.'],
    initial:[1,1,1,2], reference:[4,5,3,0], movable:[0,1,2,3]
  }
];

export const slits = [
  {
    title:['한 줄의 문','One opening'],
    clue:['슬릿 하나로 시작해요. 폭을 넓히면 중앙의 밝은 띠는 좁아져요.',
      'Begin with one slit. A wider opening narrows the bright central band.'],
    initial:[1,6,1,5,0], reference:[3,6,1,5,0], movable:[0]
  },
  {
    title:['두 줄의 문','Two openings'],
    clue:['두 슬릿의 중심 간격을 늘리면 스크린의 밝은 줄이 촘촘해져요.',
      'Spread two slits farther apart to pack the bright fringes closer together.'],
    initial:[1,3,2,6,0], reference:[1,7,2,6,0], movable:[1]
  },
  {
    title:['가느다란 바늘','Needle points'],
    clue:['간격이 같을 때 슬릿이 많아지면 큰 봉우리는 더 날카로워져요.',
      'At the same spacing, more slits make each main peak sharper.'],
    initial:[1,5,2,5,0], reference:[1,5,5,5,0], movable:[2]
  },
  {
    title:['푸른 쪽으로','Towards blue'],
    clue:['파장이 짧아질수록 무늬가 중앙에 모여요. 먼저 파장을 줄여 보세요.',
      'Shorter wavelengths concentrate the pattern. First shorten the wavelength.'],
    initial:[2,6,3,7,0], reference:[2,6,3,4,0], movable:[3]
  },
  {
    title:['가운데가 어두운 밤','A dark centre'],
    clue:['이웃 슬릿에 위상 차이를 주면 중앙이 어두워질 수 있어요. 간격도 조절하세요.',
      'A phase step between neighbours can darken the centre. Adjust spacing too.'],
    initial:[1,4,2,6,0], reference:[1,8,2,6,2], movable:[1,4]
  },
  {
    title:['큰 물결 속 잔물결','Ripples in a swell'],
    clue:['점선의 넓은 윤곽은 폭, 가는 줄의 간격은 슬릿 간격과 관련 있어요.',
      'Width controls the dotted envelope. Pitch sets the separation of the fine fringes.'],
    initial:[4,6,5,5,0], reference:[1,3,3,5,0], movable:[0,1,2]
  },
  {
    title:['비껴간 봉우리','Off-centre peaks'],
    clue:['가장 밝은 지점이 한쪽에 치우쳤다면 위상 차이의 방향부터 살펴보세요.',
      'When the brightest peak sits off centre, inspect the direction of the phase step first.'],
    initial:[1,6,2,4,1], reference:[3,6,4,7,3], movable:[0,2,3,4]
  },
  {
    title:['빛의 바코드','Barcode of light'],
    clue:['폭과 간격을 파장으로 나눈 비율이 중요해요. 서로 다른 설정이 같은 무늬를 만들 수도 있어요.',
      'Width and pitch relative to wavelength matter. Different settings can produce the same pattern.'],
    initial:[3,4,2,7,1], reference:[2,9,5,4,3], movable:[0,1,2,3,4]
  }
];

export const polarization = [
  {
    title:['평행한 창','Parallel window'],
    clue:['첫 빛의 선과 편광판의 선을 나란히 놓으면 빛이 모두 지나가요.',
      'Align the sheet with the input line to let all the light through.'],
    initial:[3], reference:[0], beams:[ray(0,[0])]
  },
  {
    title:['어둠을 만드는 각','Angle of darkness'],
    clue:['두 선이 직각이면 빛이 막혀요. 마지막 고정판과 직각을 만들어 보세요.',
      'Perpendicular lines stop light. Try a right angle to the fixed exit sheet.'],
    initial:[4], reference:[10], beams:[ray(2,[0],4)]
  },
  {
    title:['가운데의 다리','A bridge between'],
    clue:['입구와 출구가 직각이어도 중간 편광판이 빛의 방향을 바꿀 수 있어요.',
      'Even between crossed axes, a middle sheet can change the transmitted direction.'],
    initial:[0], reference:[3], beams:[ray(0,[0],6)]
  },
  {
    title:['절반의 절반','Half of half'],
    clue:['첫 센서로 A의 각도를 찾으세요. 이어서 B와 A가 이루는 각을 살펴보세요.',
      'Use the first sensor to find A. Then inspect the angle from A to B.'],
    initial:[1,9], reference:[3,6], beams:[ray(0,[0]),ray(0,[0,1])]
  },
  {
    title:['두 출구의 몫','Two exits'],
    clue:['마지막 두 고정판은 서로 직각이에요. 두 센서 값의 합은 B를 지난 빛의 양이에요.',
      'The two fixed exit sheets are perpendicular. Their readings sum to the light leaving B.'],
    initial:[7,0], reference:[2,4], beams:[ray(1,[0,1],0),ray(1,[0,1],6)]
  },
  {
    title:['엇갈린 창','Interleaved windows'],
    clue:['A는 두 줄에 걸쳐 있고 B와 C는 한 줄씩 맡아요. 공통으로 통과할 수 있는 A를 찾으세요.',
      'A spans both beams. B and C act separately. Find an A that lets both beams through.'],
    initial:[0,5,1], reference:[3,2,7], beams:[ray(0,[0,1]),ray(6,[0,2])]
  },
  {
    title:['연결된 세 장','Three linked sheets'],
    clue:['같은 글자는 같은 각도로 움직여요. 센서 한 줄을 맞춘 뒤 다른 줄과 함께 비교하세요.',
      'Matching letters turn together. After matching one sensor, compare it with the other paths.'],
    initial:[8,2,10], reference:[1,4,6], beams:[ray(0,[0,1]),ray(2,[1,2],5),ray(4,[0,2])]
  },
  {
    title:['네 축의 합주','Four axes together'],
    clue:['각 줄은 독립된 빛으로 시작해요. 네 줄을 모두 만족하는 A, B, C, D를 찾아보세요.',
      'Each path starts with its own beam. Find A, B, C and D that satisfy all four sensors.'],
    initial:[10,0,1,9], reference:[2,3,6,4],
    beams:[ray(0,[0,1]),ray(3,[1,2],8),ray(4,[2,3]),ray(1,[0,3],6)]
  }
];
