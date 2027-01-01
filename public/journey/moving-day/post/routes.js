// Each resident has one circulating parcel. All stops are district-level,
// never private addresses. The people involved are fictional.
export const mail = [
  {
    sender: 'flour',
    title: ['빵 봉투에 난 창', 'The bakery bag window'],
    request: ['안뜰에서 파는 첫 빵을 위한 종이 봉투를 만들고 싶어요. 이웃에게 손을 빌릴까요?',
      'I want a paper bag for my first courtyard loaf. Could our neighbours help?'],
    package: ['접은 종이 견본', 'Folded paper sample'],
    color: '#ffcf84',
    stages: [
      {
        to: 'paper',
        task: ['책방에 접는 법을 물어보세요.', 'Ask the bookseller for a fold.'],
        reply: ['책 표지에 쓰던 종이를 대고 접어 봤어요. 창을 내면 모양이 보일 거예요.',
          'I folded it against an old book jacket. A window will show the shape.'],
        item: ['창을 낸 봉투', 'Bag with a window']
      },
      {
        to: 'silver',
        task: ['사진가에게 창의 구도를 맡기세요.', 'Ask the photographer to frame the window.'],
        reply: ['빵이 가장 둥글어 보이는 높이에 창을 맞췄어요. 여기 찍어 둔 사진도 가져가세요.',
          'I moved the window to where the loaf looks roundest. Take the photo too.'],
        item: ['빵 봉투와 사진', 'Bag and print']
      },
      {
        to: 'flour',
        task: ['빵집으로 견본을 돌려주세요.', 'Return the sample to the baker.'],
        reply: ['사람들이 봉투 창을 통해 빵을 들여다봐요. 첫 손님은 두 분 몫을 사 갔어요.',
          'People peer through the little window. Our first customer bought enough for two.'],
        item: ['첫 봉투 한 장', 'The first bag']
      }
    ]
  },
  {
    sender: 'silver',
    title: ['햇빛을 가린 천', 'A cloth against the light'],
    request: ['이사 날 찍은 필름을 인화할 방에 햇빛이 들어와요. 가림막을 달고 싶어요.',
      'Light leaks into the room where I print our moving photos. I need a curtain.'],
    package: ['창문 치수', 'Window measurements'],
    color: '#91d5fc',
    stages: [
      {
        to:'thread',
        task:['재단사에게 두꺼운 천을 부탁해요.', 'Have the tailor cut a heavy cloth.'],
        reply:['남은 천을 두 겹으로 겹쳤어요. 바람에 들리지 않게 아래에 주머니도 달았죠.',
          'I doubled the fabric and added pockets at the hem so it can be weighted.'],
        item:['주머니 달린 천', 'Cloth with pockets']
      },
      {
        to:'kiln',
        task:['도예가에게 주머니에 넣을 추를 받아요.', 'Collect pocket weights from the potter.'],
        reply:['구운 흙을 둥글게 다듬었어요. 천이 상하지 않을 거예요.',
          'I rounded the fired clay. No sharp edges to catch the cloth.'],
        item:['도자기 추와 가림막', 'Ceramic weights and curtain']
      },
      {
        to:'silver',
        task:['가림막을 사진가에게 전해요.', 'Bring the curtain to the photographer.'],
        reply:['빛이 새지 않아요. 드디어 그날의 사진을 한 장씩 나눌 수 있겠어요.',
          'No more leaks. Finally I can give everyone a print from that day.'],
        item:['첫 단체 사진', 'The group portrait']
      }
    ]
  },
  {
    sender:'sprout',
    title:['창가의 작은 숲', 'A little window forest'],
    request:['화분을 나눠 주고 싶은데 물받침도 이름표도 부족해요.',
      'I have plants to give away, but not enough saucers or labels.'],
    package:['작은 화분 본', 'Small pot template'],
    color:'#9de6a6',
    stages:[
      {
        to:'kiln',
        task:['공방에서 둥근 물받침을 받아요.', 'Pick up round saucers at the studio.'],
        reply:['가장 작은 접시 여덟 개를 골랐어요. 유약 색은 조금씩 달라요.',
          'Eight of my smallest dishes. The glazes are all slightly different.'],
        item:['물받침 여덟 개', 'Eight little saucers']
      },
      {
        to:'pair',
        task:['남매에게 화분 이름표를 맡겨요.', 'Ask the siblings to draw plant labels.'],
        reply:['한 명은 잎을, 한 명은 꽃을 그렸어요. 물 주는 날도 적어 놨어요.',
          'One drew leaves and one drew flowers. We added the watering days too.'],
        item:['물받침과 손글씨 팻말', 'Saucers and handwritten labels']
      },
      {
        to:'sprout',
        task:['동쪽 베란다로 돌아가세요.', 'Return to the east balcony.'],
        reply:['이제 집마다 작은 숲이 생겼네요. 다음 봄엔 서로 씨앗을 바꿔요.',
          'A tiny forest for every home. Next spring we can trade seeds.'],
        item:['씨앗 한 봉지', 'An envelope of seeds']
      }
    ]
  },
  {
    sender:'kiln',
    title:['소리가 다른 그릇', 'Bowls with different voices'],
    request:['이번 가마에서 나온 그릇을 두드리면 소리가 조금씩 달라요. 전시할 방법이 없을까요?',
      'Each bowl from this firing has a different ring. How should I display them?'],
    package:['그릇 밑그림', 'Sketches of the bowls'],
    color:'#f2ae93',
    stages:[
      {
        to:'table',
        task:['가족과 전시 순서를 정해요.', 'Plan the display order with the family.'],
        reply:['막내는 낮은 소리부터 놓자고 했어요. 할아버지는 색깔별로 줄을 그어 주셨죠.',
          'The youngest wanted low notes first. Grandpa drew lines by colour.'],
        item:['전시 배치도', 'Display plan']
      },
      {
        to:'paper',
        task:['책방에 작은 설명 카드를 부탁해요.', 'Ask the shop for caption cards.'],
        reply:['오래된 목록 카드 뒷면에 소리를 글자로 적었어요. 다 읽으면 한 편의 시예요.',
          'I wrote sounds on old catalogue cards. Read together they form a poem.'],
        item:['그릇마다 한 줄', 'A line for every bowl']
      },
      {
        to:'kiln',
        task:['배치도와 카드를 돌려주세요.', 'Return the plan and caption cards.'],
        reply:['관람객들이 카드를 소리 내어 읽어요. 조용하던 공방에 웃음이 가득해요.',
          'Visitors read the cards aloud. The quiet studio is full of laughter.'],
        item:['작은 전시 초대장', 'An exhibition invitation']
      }
    ]
  }
];
