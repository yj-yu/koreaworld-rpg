import { floor } from './floor.js';

// Fictional apartments on a coarse grid. W and S mark the floor beside a
// window or outlet. E, D, B mark the entrance, interior door and balcony.
function piece(name, w, h, memory) {
  return { name, w, h, memory };
}

function apartment(name, intro, ending, rows, items, wishes) {
  return { name, intro, ending, plan: floor(rows), items, wishes };
}

export const rooms = [
  apartment(
    ['빵 굽는 아침', 'Bread at dawn'],
    ['반죽이 부푸는 동안 창가에서 아침을 먹고 싶어요.',
      'I want to eat by the window while the dough rises.'],
    ['창가에 식빵 두 조각과 아직 따뜻한 우유가 놓였어요.',
      'Two slices of bread and a cup of warm milk wait at the window.'],
    [
      'WW..S',
      '.....',
      '..#..',
      '.....',
      '..E..'
    ],
    [
      piece(['식탁', 'Table'], 2, 1,
        ['식탁 밑에 밀가루 묻은 손자국이 남아 있어요.',
          'There are floury handprints under the table.']),
      piece(['오븐', 'Oven'], 1, 1,
        ['오븐 안에서 첫 주문서가 나왔어요. 소금빵 한 개였어요.',
          'The very first order slip was in the oven. One salt roll.']),
      piece(['빵장', 'Bread cabinet'], 2, 1,
        ['빵장 손잡이에 동생이 짠 작은 덮개가 씌워져 있어요.',
          'A little cover knitted by a younger sibling wraps the handle.']),
      piece(['침대', 'Bed'], 2, 1,
        ['베개 밑 손목시계의 알람이 새벽 네 시에 맞춰져 있어요.',
          'The watch under the pillow has an alarm set for four in the morning.'])
    ],
    [['sun', 0], ['power', 1], ['wall', 3]]
  ),
  apartment(
    ['마지막 한 장', 'One frame left'],
    ['낮에는 초상 사진을 고르고 밤에는 마주 앉아 인화물을 봐요.',
      'By day I pick portraits. At night we sit facing each other to review prints.'],
    ['두 의자 사이에 새집에서 찍은 첫 가족사진을 펼쳤어요.',
      'The first family portrait taken here lies between the chairs.'],
    [
      'W..#S.',
      '...#..',
      '...D..',
      '...#..',
      'E..#..'
    ],
    [
      piece(['작업대', 'Work desk'], 2, 1,
        ['작업대에 사진의 수평을 맞추던 테이프가 붙어 있어요.',
          'Strips of tape on the desk once kept the prints level.']),
      piece(['인화기', 'Printer'], 1, 1,
        ['출력함에 옛집 창밖 풍경이 한 장 남아 있어요.',
          'A picture of the old window view is still in the tray.']),
      piece(['나무 의자', 'Wood chair'], 1, 1,
        ['의자 등에 카메라 가방을 걸던 자국이 났어요.',
          'A camera bag has left a mark on the back of the chair.']),
      piece(['접이 의자', 'Folding chair'], 1, 1,
        ['야외 촬영에서 손님이 쉬던 의자예요.',
          'This was a seat for clients to rest on during outdoor shoots.']),
      piece(['필름장', 'Film shelf'], 2, 1,
        ['서랍마다 가족의 생일이 적혀 있어요.',
          'Each drawer is labeled with a family birthday.'])
    ],
    [['sun', 0], ['power', 1], ['across', 2, 3], ['touch', 1, 4], ['shade', 4]]
  ),
  apartment(
    ['베란다의 작은 숲', 'Balcony garden'],
    ['모종을 나란히 두고 물뿌리개를 들고도 베란다로 갈 수 있게 해 주세요.',
      'Keep the seedlings together and leave a path to the balcony for watering.'],
    ['햇살에 잎사귀 그림자가 겹쳐 작은 숲이 생겼어요.',
      'Leaf shadows overlap in the sunlight like a tiny forest.'],
    [
      '.WWBWW',
      '......',
      '.##...',
      '..D...',
      '..#..S',
      'E.#...'
    ],
    [
      piece(['모종대', 'Seed tray'], 2, 1,
        ['화분마다 싹이 튼 날짜를 적은 나무 막대가 꽂혀 있어요.',
          'Wooden markers record the day each seed sprouted.']),
      piece(['허브 선반', 'Herb rack'], 1, 1,
        ['허브 잎을 스치니 차가운 민트 향이 나요.',
          'Brushing a leaf releases the cool scent of mint.']),
      piece(['가습기', 'Humidifier'], 1, 1,
        ['물통에 계절마다 물을 채우던 높이가 표시돼 있어요.',
          'Marks on the tank show the fill level for each season.']),
      piece(['흙 상자', 'Soil chest'], 2, 1,
        ['뚜껑 안쪽에 분갈이 순서를 그려 두었어요.',
          'A drawing inside the lid shows how to repot a plant.']),
      piece(['낮잠 소파', 'Daybed'], 2, 1,
        ['쿠션 아래에서 네 잎 클로버 책갈피가 나왔어요.',
          'A four-leaf clover bookmark slipped out from under the cushion.'])
    ],
    [['sun', 0], ['sun', 1], ['touch', 0, 1], ['power', 2], ['door', 3], ['apart', 3, 4]]
  ),
  apartment(
    ['흙 묻은 손', 'Clay on my hands'],
    ['작업할 때는 손을 뻗으면 흙이 닿고 쉴 때는 물레 소리가 멀면 좋겠어요.',
      'Keep clay close at hand while I work and the sound of the wheel away from my bed.'],
    ['이삿짐을 담던 상자에서 꺼낸 작은 찻잔으로 첫 차를 나눠 마셨어요.',
      'We shared tea in little cups rescued from the packing boxes.'],
    [
      'S...#W',
      '....#.',
      '....D.',
      '....#.',
      '##D##.',
      'E.....'
    ],
    [
      piece(['물레', 'Wheel'], 2, 2,
        ['물레 옆에 손가락 자국이 선명한 첫 그릇이 있어요.',
          'The first bowl beside the wheel still bears fingerprints.']),
      piece(['흙통', 'Clay bin'], 1, 1,
        ['옹기 뚜껑 아래에 흙이 마르지 않도록 젖은 천을 덮었어요.',
          'A damp cloth under the lid keeps the clay soft.']),
      piece(['건조대', 'Drying rack'], 2, 1,
        ['선반에 작은 그릇을 올려 두던 동그란 자국들이 있어요.',
          'Little rings on the shelves show where the bowls used to dry.']),
      piece(['평상', 'Sleeping platform'], 2, 1,
        ['평상 끝에 쉬는 날 가고 싶은 산 이름이 새겨져 있어요.',
          'The name of a mountain to visit on a day off is carved on the edge.']),
      piece(['유약장', 'Glaze cabinet'], 1, 1,
        ['문짝에 빛깔을 비교하던 작은 도자기 조각이 달렸어요.',
          'Small fired samples hang on the door for comparing colors.'])
    ],
    [['power', 0], ['touch', 0, 1], ['wall', 2], ['apart', 0, 3], ['sun', 4], ['apart', 2, 4]]
  ),
  apartment(
    ['둘만의 공부방', 'A study for two'],
    ['공부할 땐 책상을 멀리 두고 간식을 먹을 땐 식탁에 모일래요.',
      'We study at separate desks, but share a table for snacks.'],
    ['두 책상에서 동시에 종이비행기가 날아올랐어요.',
      'Two paper planes took off from the desks at the same moment.'],
    [
      '.WW#..W',
      '...#...',
      '...D...',
      '...#...',
      '..##.D.',
      'B.....E'
    ],
    [
      piece(['파란 책상', 'Blue desk'], 2, 1,
        ['연필로 쓴 구구단이 서랍 안에 남아 있어요.',
          'A multiplication table in pencil is still inside the drawer.']),
      piece(['초록 책상', 'Green desk'], 2, 1,
        ['학교에서 받은 종이 별들이 유리판 아래에 있어요.',
          'Paper stars from school lie under the glass.']),
      piece(['이층 침대', 'Bunk bed'], 2, 2,
        ['사다리에는 두 사람이 번갈아 위층을 쓰는 시간표가 붙었어요.',
          'A schedule on the ladder assigns turns in the top bunk.']),
      piece(['보물 상자', 'Treasure box'], 1, 1,
        ['같은 날 주운 조약돌 두 개가 나란히 들어 있어요.',
          'Two pebbles found on the same day sit side by side.']),
      piece(['간식 식탁', 'Snack table'], 2, 1,
        ['식탁 위에 각자 고른 간식이 한 봉지씩 놓였어요.',
          'Each sibling picked a bag of snacks to share.']),
      piece(['신발장', 'Shoe rack'], 1, 1,
        ['똑같은 운동화 두 켤레에 서로 다른 색 끈이 달렸어요.',
          'Two matching pairs of trainers have different colored laces.'])
    ],
    [['apart', 0, 1], ['sun', 0], ['sun', 1], ['wall', 2], ['touch', 2, 3], ['apart', 0, 2], ['door', 5]]
  ),
  apartment(
    ['수선집의 저녁', 'After the last stitch'],
    ['재봉틀과 실을 붙여 주세요. 창가에서는 옷감을 넓게 펼쳐 보고 싶어요.',
      'Keep the thread beside the sewing machine. I need room by the window to spread out fabric.'],
    ['자투리 천으로 새집에 꼭 맞는 작은 커튼을 만들었어요.',
      'Fabric scraps became a little curtain made to measure.'],
    [
      '..S#WWW',
      '...#...',
      '...D...',
      '.D##.D#',
      '...#...',
      'E..D..B'
    ],
    [
      piece(['재봉틀', 'Sewing machine'], 2, 1,
        ['발판 아래에서 수선비를 적던 수첩을 찾았어요.',
          'A notebook of repair charges was tucked beneath the pedal.']),
      piece(['실 서랍', 'Thread drawers'], 1, 1,
        ['서랍 속 실타래가 밝은 색부터 차례로 놓였어요.',
          'Spools of thread run from light to dark inside.']),
      piece(['재단대', 'Cutting table'], 2, 2,
        ['옷감을 재던 줄자의 숫자가 손때로 희미해졌어요.',
          'The measuring tape has faded where it was held most often.']),
      piece(['옷걸이', 'Clothes rail'], 2, 1,
        ['고쳐 입은 첫 외투가 아직도 걸려 있어요.',
          'The first coat ever mended is still hanging here.']),
      piece(['거울', 'Mirror'], 1, 1,
        ['거울 테두리에 시침핀 자석이 붙어 있어요.',
          'A magnet for pins clings to the frame.']),
      piece(['의자', 'Stool'], 1, 1,
        ['방석은 안 입는 청바지로 다시 만들었어요.',
          'The cushion was remade from old jeans.'])
    ],
    [['power', 0], ['touch', 0, 1], ['sun', 2], ['wall', 3], ['across', 4, 5], ['apart', 0, 4]]
  ),
  apartment(
    ['책방의 두 번째 자리', 'A second reading room'],
    ['책방 문을 닫고 나면 집에서도 마주 앉아 읽을 자리가 필요해요.',
      'When the bookshop closes we need a place to sit opposite one another and read.'],
    ['새 책갈피에 이 집에서 읽은 첫 책의 제목을 적었어요.',
      'A new bookmark records the title of the first book read here.'],
    [
      'W..#..S',
      '...D...',
      '...#...',
      '##D#D##',
      '...#...',
      '...D...',
      '.B.#..E'
    ],
    [
      piece(['독서대', 'Reading desk'], 2, 1,
        ['책 사이에서 동네 아이가 쓴 서평이 나왔어요.',
          'A review by a neighborhood child slipped from between the pages.']),
      piece(['검색대', 'Catalog terminal'], 1, 1,
        ['키보드에서 가장 많이 닳은 키는 검색을 시작하는 키예요.',
          'The most worn key on the keyboard starts the search.']),
      piece(['긴 책장', 'Long shelf'], 3, 1,
        ['매달 손님들이 고른 시집을 모았던 칸이에요.',
          'This shelf held the poetry books picked by visitors each month.']),
      piece(['흰 의자', 'White chair'], 1, 1,
        ['앉은 자리마다 책 제목이 적힌 작은 쪽지가 붙어 있어요.',
          'Tiny slips on the seat carry the names of books.']),
      piece(['검정 의자', 'Black chair'], 1, 1,
        ['의자를 기증한 손님의 이름 대신 좋아하는 문장이 새겨졌어요.',
          'The donor carved a favorite sentence in place of a name.']),
      piece(['반납함', 'Returns bin'], 1, 1,
        ['마지막으로 돌아온 책 안에 감사 편지가 있어요.',
          'A thank-you note waits inside the last returned book.']),
      piece(['낮은 책장', 'Low shelf'], 2, 1,
        ['낮은 칸은 아이가 혼자 꺼낼 수 있는 책들로 채웠어요.',
          'The shelf holds books children can reach on their own.'])
    ],
    [['sun', 0], ['power', 1], ['wall', 2], ['across', 3, 4], ['door', 5], ['apart', 2, 6], ['apart', 0, 5]]
  ),
  apartment(
    ['세 세대의 저녁상', 'Three generations at dinner'],
    ['할머니가 안방에서 식탁으로 오실 때 돌아가지 않아도 되면 좋겠어요.',
      'We want Grandma to reach the dinner table without a long detour.'],
    ['바닥에 둘러앉아 짜장면을 비볐어요. 가장 어린 아이가 빈 그릇을 포개요.',
      'We sat on the floor for jajangmyeon. The youngest stacked the empty bowls.'],
    [
      'WW..#S.',
      '....D..',
      '....#..',
      '#D###D#',
      '...D...',
      '...#...',
      '.B.#..E'
    ],
    [
      piece(['안방 침대', 'Main bed'], 2, 2,
        ['머리맡에서 세 사람이 함께 그린 새집 그림을 발견했어요.',
          'A drawing of the new home by three hands lay under the pillow.']),
      piece(['가족 식탁', 'Family table'], 2, 1,
        ['식탁 아래에서 해마다 아이의 키를 적던 종이를 찾았어요.',
          'A strip of paper beneath the table tracks a child growing taller.']),
      piece(['냉장고', 'Fridge'], 1, 1,
        ['냉장고 자석이 세 가족의 옛 동네를 보여 줘요.',
          'The magnets show the neighborhoods the family once called home.']),
      piece(['차 선반', 'Tea shelf'], 1, 1,
        ['서로 다른 크기의 찻잔 세 개가 함께 묶여 있었어요.',
          'Three cups of different sizes were wrapped together.']),
      piece(['낮은 소파', 'Low sofa'], 2, 1,
        ['쿠션 안쪽에 손바느질로 고친 자국이 있어요.',
          'A row of hand stitches holds the cushion together.']),
      piece(['앨범장', 'Album shelf'], 2, 1,
        ['앨범의 첫 장과 마지막 장에 같은 골목 사진이 있어요.',
          'The same alley appears on the first and last pages.']),
      piece(['신발 의자', 'Entry bench'], 1, 1,
        ['앉아서 신발을 신을 수 있도록 높이를 맞춘 의자예요.',
          'The bench was cut to just the right height for putting on shoes.'])
    ],
    [['sun', 0], ['across', 0, 1], ['power', 2], ['touch', 1, 3], ['apart', 0, 4], ['wall', 5], ['door', 6]]
  )
];
