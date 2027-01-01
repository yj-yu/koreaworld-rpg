// Original paper-theater props inspired by actual replies in readers.js.
// Each bit marks one beat on the eight-position stage drum. The target
// counts how many performers should be visible together on each beat.
export const playbill = [
  {
    id:'sky', title:['꽃을 문 별고양이','The Cat Who Carried a Flower'],
    target:[2,1,2,0,0,2,2,1],
    acts:[
      ['대전','circuit',0b00100101,'별고양이','Star cat','긴 꼬리가 다리 난간 위로 솟는다.','A long tail curls above the bridge rail.'],
      ['강원','collection',0b10001011,'감자꽃','Potato flower','접힌 보라색 꽃잎이 살짝 열린다.','A folded purple petal opens a little.'],
      ['제주','exchange',0b01000101,'돌담의 빛','Light through stone','돌 틈으로 불빛이 새어 나온다.','A pin of light slips through the wall.']
    ],
    ending:['꽃잎을 문 고양이가 돌담을 넘었다. 다음 날 아침 우편함에는 별 모양 발자국이 세 개 찍혀 있었다.',
      'The cat leapt over the wall with the flower. In the morning three star-shaped paw prints marked the mailbox.']
  },
  {
    id:'tide', title:['게가 지키는 등대','The Crab at the Lighthouse'],
    target:[2,1,0,2,1,1,2,1],
    acts:[
      ['부산','exchange',0b10010100,'첫배','First ferry','파란 배가 부두에서 멀어진다.','The blue ferry pulls away from the pier.'],
      ['인천','circuit',0b11001010,'게 발자국','Crab tracks','작은 발자국이 옆으로 늘어난다.','Little tracks stretch sideways.'],
      ['경남','festival',0b00100110,'대숲 등불','Bamboo lantern','종이 대숲 위에 노란 등이 뜬다.','A yellow lamp rises over paper bamboo.']
    ],
    ending:['배가 지나간 뒤 게가 마지막 발자국을 지웠다. 빈자리에 등불이 비치자 바닷길이 육지까지 이어졌다.',
      'After the ferry passed, the crab erased its last track. A lamp filled the gap and the sea road reached dry land.']
  },
  {
    id:'gate', title:['성문 앞의 반달 가게','The Half-Moon Stall'],
    target:[2,1,1,0,2,2,1,1],
    acts:[
      ['경기','exchange',0b00011101,'성문','City gate','접어 둔 문 한 짝이 펼쳐진다.','One folded gate swings open.'],
      ['대구','festival',0b10011000,'반달만두','Crescent dumpling','둥근 만두가 반으로 접힌다.','A round dumpling folds in half.'],
      ['경북','circuit',0b00011010,'종이탈','Paper mask','종이탈이 눈썹을 치켜든다.','The paper mask raises its eyebrows.']
    ],
    ending:['첫 손님은 웃는 탈이었다. 만두를 한입 베어 물자 방금까지 반달이던 입이 보름달처럼 커졌다.',
      'A smiling mask was first in line. One bite of dumpling turned its crescent mouth into a full moon.']
  },
  {
    id:'echo', title:['빈 객석의 메아리','Echo in the Empty Seats'],
    target:[1,2,2,2,0,1,2,2],
    acts:[
      ['전북','exchange',0b01000111,'부채','Folding fan','부채 끝이 객석을 가리킨다.','The fan points toward the audience.'],
      ['충북','festival',0b00101101,'메아리','Echo','뒷줄의 그림자가 한 번 더 인사한다.','A shadow in the back row bows again.'],
      ['충남','exchange',0b01001110,'콩 파도','Bean wave','상자 속 콩이 한쪽으로 쏠린다.','Beans slide to one side of the box.']
    ],
    ending:['커튼이 내려가도 맨 뒤에서 박수가 났다. 아이가 놓고 간 콩 한 알이 빈 의자를 톡톡 치고 있었다.',
      'Applause came from the back after the curtain fell. A single bean left by a child was tapping an empty chair.']
  },
  {
    id:'bus', title:['지붕 위로 가는 버스','A Bus to the Rooftop'],
    target:[2,2,2,1,2,2,0,2],
    acts:[
      ['세종시','festival',0b00010111,'물뿌리개','Watering can','작은 물줄기가 지붕에 떨어진다.','A thin stream falls on the roof.'],
      ['울산','circuit',0b11100101,'톱니바퀴','Gear','맞물린 바퀴가 한 칸 돌아간다.','The gears turn a notch.'],
      ['전남광주','collection',0b10001101,'창문 그림','Window painting','창문에 다음 정류장이 그려진다.','The next stop appears on the window.']
    ],
    ending:['마지막 정류장은 토마토 줄기 옆이었다. 버스가 돌아간 자리에는 바퀴 자국처럼 동그란 새싹이 났다.',
      'The last stop was beside a tomato vine. When the bus left, a round green sprout grew in its tire track.']
  }
];
