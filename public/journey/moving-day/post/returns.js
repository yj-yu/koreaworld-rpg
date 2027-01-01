export const returns = [
  {
    sender:'pair',
    title:['첫 집 초대장', 'An invitation home'],
    request:['둘이 만든 집들이 초대장이 너무 커서 우편함에 안 들어가요.',
      'Our handmade invitation is too big for the mailbox.'],
    package:['커다란 초대장', 'Oversized invitation'],
    color:'#c7b8ff',
    stages:[
      {
        to:'silver',
        task:['사진가에게 작은 사진으로 줄여 달라고 해요.', 'Ask for a smaller photographic copy.'],
        reply:['사진으로 줄였더니 색연필 자국이 더 선명하네요. 여백은 조금 남겼어요.',
          'In the smaller print the pencil marks are even clearer. I left a border.'],
        item:['손바닥만 한 사진', 'Palm-sized photo']
      },
      {
        to:'flour',
        task:['빵집에서 여백에 찍을 도장을 받아요.', 'Get a bakery stamp on the border.'],
        reply:['장갑 도장을 모서리에 찍어 뒀어요. 들고 오면 따뜻한 빵을 나눠 줄게요.',
          'A mitt in the corner. Bring the card back for a warm roll.'],
        item:['장갑 도장이 찍힌 초대장', 'Invitation with a mitt stamp']
      },
      {
        to:'pair',
        task:['남매의 우편함에 넣어 주세요.', 'Slip the invitation into the siblings’ mailbox.'],
        reply:['드디어 쏙 들어가요. 저희 집 첫 우편물로 오래 간직할게요.',
          'A perfect fit. We will keep the very first mail we got here.'],
        item:['남매가 그린 집', 'The siblings’ drawing']
      }
    ]
  },
  {
    sender:'thread',
    title:['풀잎 무늬 보자기', 'A leaf-patterned wrapping cloth'],
    request:['이삿짐을 감쌌던 낡은 천을 다시 예쁘게 쓸 수 있을까요?',
      'Can the old cloth around my moving boxes be beautiful again?'],
    package:['빛바랜 보자기', 'Faded wrapping cloth'],
    color:'#ffadc2',
    stages:[
      {
        to:'sprout',
        task:['베란다에서 잎 모양을 골라요.', 'Choose a leaf shape on the balcony.'],
        reply:['떨어진 잎 중에 가장 큰 것을 골랐어요. 잎맥이 별처럼 뻗었어요.',
          'I picked the largest fallen leaf. The veins spread like a star.'],
        item:['별 모양 잎', 'Star-shaped leaf']
      },
      {
        to:'pair',
        task:['남매와 무늬를 그려요.', 'Design the pattern with the siblings.'],
        reply:['잎을 빙 둘러 그리니 꽃 같아요. 가운데에 작은 단추를 달아 주세요.',
          'A ring of leaves looks like a flower. Add a little button at the centre.'],
        item:['잎맥 도안', 'Leaf-vein design']
      },
      {
        to:'thread',
        task:['도안과 보자기를 재단사에게 돌려줘요.', 'Return the design and cloth to the tailor.'],
        reply:['다음에 이사하는 이웃에게 빌려줄게요. 쓸 때마다 꽃을 하나씩 늘려 가죠.',
          'I will lend it to the next mover. We can add a flower every time.'],
        item:['작은 자수 조각', 'A scrap of embroidery']
      }
    ]
  },
  {
    sender:'paper',
    title:['돌아오는 책', 'A book comes back'],
    request:['헌책 사이에서 이 동네를 그린 손지도를 찾았어요. 주인을 찾고 싶어요.',
      'I found a hand-drawn neighbourhood map in a book. I want to find its owner.'],
    package:['접힌 손지도', 'A folded hand-drawn map'],
    color:'#92d9cc',
    stages:[
      {
        to:'flour',
        task:['지도 속 빵집 간판을 확인해요.', 'Check the bakery sign on the map.'],
        reply:['이건 아버지가 처음 달았던 간판이에요. 자주 오던 가족이 그려 줬죠.',
          'That was Dad’s first sign. A family of regulars drew it.'],
        item:['간판 뒷면 메모', 'A note from behind the sign']
      },
      {
        to:'table',
        task:['메모를 세 식구 세대에게 보여 줘요.', 'Show the note to the three generations.'],
        reply:['할머니가 그린 지도네요. 지금은 사라진 나무와 우체통도 보여요.',
          'Grandma drew it. There is the old tree and the mailbox, both gone now.'],
        item:['할머니의 지도 이야기', 'Grandma’s map story']
      },
      {
        to:'paper',
        task:['책방에 지도 이야기를 들려줘요.', 'Tell the bookseller about the map.'],
        reply:['지도를 복사해서 책갈피로 만들었어요. 원본은 할머니께 보내 드렸죠.',
          'I made bookmarks from copies and sent the original to Grandma.'],
        item:['손지도 책갈피', 'Map bookmark']
      }
    ]
  },
  {
    sender:'table',
    title:['모두의 식탁보', 'A tablecloth for everyone'],
    request:['두 식탁을 붙였더니 식탁보가 짧아요. 긴 한 장을 함께 만들어 볼까요?',
      'Our cloth is too short for the two tables together. Can we make a longer one?'],
    package:['식탁보 두 장', 'Two tablecloths'],
    color:'#a3d4ff',
    stages:[
      {
        to:'thread',
        task:['재단사에게 두 장을 잇는 법을 물어요.', 'Ask the tailor to join the cloths.'],
        reply:['가운데를 넓게 이어서 주머니 여덟 개를 달았어요. 작은 선물이 들어가요.',
          'I joined the centre with a band of eight pockets for little gifts.'],
        item:['주머니 식탁보', 'Pocket tablecloth']
      },
      {
        to:'sprout',
        task:['정원에서 주머니에 넣을 꽃을 찾아요.', 'Find flowers for the pockets in the garden.'],
        reply:['각 집의 창가에서 핀 꽃을 말려 두었어요. 주머니에 하나씩 넣을게요.',
          'I saved dried flowers from every windowsill. One for each pocket.'],
        item:['꽃을 품은 식탁보', 'A cloth full of flowers']
      },
      {
        to:'table',
        task:['긴 식탁을 함께 차려요.', 'Set the long table together.'],
        reply:['누구나 자기 집에서 온 꽃을 알아보네요. 다음 이삿날에도 여기서 만나요.',
          'Everyone recognises their own flower. See you here on the next moving day.'],
        item:['말린 꽃 한 송이', 'One dried flower']
      }
    ]
  }
];
