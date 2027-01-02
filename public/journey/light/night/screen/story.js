// Each commission assigns two bulbs to every panel, followed by
// quarter-diagonal (45°) turn counts. The audience sees only the light.
export const scenes = [
  {
    prologue:['강변 시연 30분 전. 양쪽 강변에서 온 가족들이 달과 별을 하나씩 골랐어요. 안경에는 0°와 90°가 적혀 있어요.',
      'Thirty minutes to the riverside preview. Families from both banks choose the moon and star. Their glasses are marked 0° and 90°.'],
    clue:['램프 두 개가 한 등 안에서 함께 돌아요. 먼저 A를 돌려 두 안경의 달빛이 어떻게 바뀌는지 보세요.',
      'Both bulbs in a panel turn together. Rotate A and compare the moon in both pairs of glasses.'],
    motifs:['moon','star'],views:[0,2],
    bulbs:[['R',0],['B',2],['Y',0],['G',2]],
    initial:[0,1,2,3, 0,2],
    briefs:[
      {
        name:['강북 가족','North bank family'],
        wish:['0°에서 달은 파랗게, 별은 노랗게 보여 주세요.',
          'We want a blue moon and a yellow star at 0°.'],
        plan:[0,1,2,3, 2,0],
        ending:['두 아이가 안경을 바꿔 쓰자 파란 달이 빨간 달이 됐어요.',
          'Two children swap their glasses. The blue moon turns red.']
      },
      {
        name:['강남 가족','South bank family'],
        wish:['안경을 바꿔도 달은 보랏빛이면 좋겠어요. 별은 0°에서 노랗게 해 주세요.',
          'Keep the moon purple in both pairs of glasses. Make the star yellow at 0°.'],
        plan:[0,1,2,3, 1,0],
        ending:['어느 안경을 써도 달은 같은 빛이에요. 아이들은 별을 보며 차이를 찾았어요.',
          'The moon holds its colour. The children spot the change in the star.']
      }
    ]
  },
  {
    prologue:['시연 20분 전. 철교 모형에 전기가 들어왔어요. 그런데 운반 중에 열차와 새의 램프가 섞였대요.',
      'Twenty minutes to the riverside preview. Power reaches the model railway. Bulbs for the train and bird got mixed up in transit.'],
    clue:['맨눈으로 보면 두 램프의 빛이 그대로 더해져요. 서로 다른 등의 램프를 하나씩 골라 바꾸세요.',
      'Without glasses the bulbs add in full. Pick a bulb in each of two panels to exchange them.'],
    motifs:['train','bridge','bird'],views:[0,2],
    bulbs:[['R',0],['G',2],['B',0],['Y',2],['C',0],['M',2]],
    initial:[0,3,1,5,4,2, 1,3,2],
    briefs:[
      {
        name:['기관사','Driver'],
        wish:['0°에서 빨간 열차가 노란 다리를 건너도록 해 주세요.',
          'Let the red train cross a yellow bridge at 0°.'],
        plan:[0,1,2,3,4,5, 0,2,0],
        ending:['첫 열차가 다리 위를 지나가자 새도 그 뒤를 따르는 것 같아요.',
          'The bird seems to follow as the first train rolls over the bridge.']
      },
      {
        name:['강변 산책객','Riverside walker'],
        wish:['안경을 바꾸면 새가 노랑에서 파랑으로 넘어가면 좋겠어요.',
          'Let the bird change from yellow to blue as I swap glasses.'],
        plan:[0,5,4,1,2,3, 2,0,2],
        ending:['산책객은 새를 따라 안경을 바꿔 쓰며 다리 끝까지 걸었어요.',
          'The walker follows the bird to the far end of the bridge, swapping glasses along the way.']
      }
    ]
  },
  {
    prologue:['시연 10분 전. 옥상 우체통에 도착한 엽서에는 45°로 들여다보라는 메모가 있어요.',
      'Ten minutes to the riverside preview. A postcard in the rooftop mailbox carries a note to look through a 45° lens.'],
    clue:['45°와 135°의 램프는 0°와 90° 안경에서 똑같이 절반만 보여요. 45° 안경으로 둘을 구분하세요.',
      'Bulbs at 45° and 135° both give half light through either 0° or 90°. The 45° lens tells them apart.'],
    motifs:['flower','roof','moon'],views:[0,2,1],
    bulbs:[['C',1],['M',3],['W',0],['B',1],['Y',2],['G',0]],
    initial:[1,5,0,4,2,3, 0,2,0],
    briefs:[
      {
        name:['꽃집의 엽서','Florist postcard'],
        wish:['45°에서 꽃잎을 자홍으로 바꾸고 보름달에는 초록을 더해 주세요.',
          'Reveal magenta petals at 45° and add green to the full moon.'],
        plan:[0,1,2,3,4,5, 2,1,1],
        ending:['엽서를 기울이자 꽃잎 사이로 작은 초대장이 나타났어요.',
          'Tilting the postcard reveals an invitation between its petals.']
      },
      {
        name:['지붕 위 엽서','Rooftop postcard'],
        wish:['45° 안경에서 지붕이 청록빛으로 물들게 해 주세요.',
          'Wash the roof in cyan through the 45° lens.'],
        plan:[3,4,0,1,2,5, 1,0,2],
        ending:['청록 지붕 아래 숨겨 둔 초대장이 달빛을 받아 반짝여요.',
          'An invitation under the cyan roof glints in the moonlight.']
      }
    ]
  },
  {
    prologue:['시연 1분 전. 강변 무대의 네 등이 켜졌어요. 마지막 공연 순서는 당신이 정해요.',
      'One minute to the riverside preview. Four panels light up above the river stage. Choose the closing image.'],
    clue:['맨눈으로 램프 쌍을 먼저 찾으세요. 그런 다음 0°와 45°를 비교하면 나머지 두 안경도 예측할 수 있어요.',
      'Find bulb pairs with the clear view first. Compare 0° and 45° to predict both remaining views.'],
    motifs:['fish','bridge','flower','star'],views:[0,2,1,3],
    bulbs:[['R',0],['G',1],['B',2],['C',3],['M',0],['Y',1],['W',2],['R',3]],
    initial:[4,3,7,0,6,1,5,2, 3,2,3,0],
    briefs:[
      {
        name:['물결 피날레','Ripple finale'],
        wish:['0°의 물고기에 빨간 빛을 가득 담고, 네 안경마다 꽃잎을 다르게 비춰 주세요.',
          'Give the fish full red at 0° and let each lens change the petals.'],
        plan:[0,1,2,3,4,5,6,7, 0,1,2,3],
        ending:['물고기에서 시작한 색이 다리를 건너 꽃과 별에 닿았어요. 첫 관객의 박수가 들려요.',
          'Light travels from fish to bridge, flower and star. The first applause rises from the riverbank.']
      },
      {
        name:['별빛 피날레','Starlight finale'],
        wish:['0°에서 별의 흰 램프를 전부 통과시키고 다리에는 노란 빛을 입혀 주세요.',
          'Show the full white star bulb at 0° and put yellow light on the bridge.'],
        plan:[1,4,0,5,2,7,3,6, 2,3,0,2],
        ending:['모두가 서로 다른 빛깔의 별을 가리켜요. 서울의 야간 전시 시연이 끝났어요.',
          'Visitors point to stars of different colours. The Seoul preview ends in starlight.']
      }
    ]
  }
];
