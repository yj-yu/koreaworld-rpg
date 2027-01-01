// Each reply carries a change in trust and a number of details recovered.
// Action order is always listen, draw with ink, mend with thread.
const line = (ko, en, trust, detail) => ({ text: [ko, en], trust, detail });
const scene = (title, choices) => ({ title, choices });

export const stories = [
  {
    name: ['둑길의 우편배달부 은솔', 'Eunsol, the levee post carrier'],
    title: ['반송된 여름', 'A summer returned'],
    opening: ['그릇을 받으러 온 은솔이 방수 가방에서 젖은 봉투를 꺼낸다. 받는 이의 주소가 번졌다.',
      'Eunsol collects the pottery and pulls a wet envelope out of a waterproof bag. The address has run.'],
    scenes: [
      scene(['봉투에 버들잎 한 장이 붙어 있다.', 'A willow leaf clings to the envelope.'], [
        line('은솔은 장마 때마다 이곳에서 아버지와 비를 피했다.', 'Eunsol and her father used to shelter here every monsoon.', 2, 0),
        line('잎맥을 따라 그리자 밑에 눌린 다리 이름이 나타났다.', 'Tracing the veins reveals a bridge name pressed into the paper.', 0, 3),
        line('잎을 책갈피에 꿰매자 은솔이 옛 나루를 가리켰다.', 'You sew the leaf into a bookmark. Eunsol points out the old ferry.', 1, 1),
      ]),
      scene(['다리 아래 그물에 작은 열쇠가 걸려 있다.', 'A small key is caught in a net under the bridge.'], [
        line('건넛마을 어부가 우편함 열쇠를 찾던 아이 이야기를 들려준다.', 'A fisher remembers a child looking for a mailbox key.', 1, 1),
        line('열쇠의 홈을 본뜨니 세 번째 우편함과 맞는다.', 'A rubbing of the notches matches the third mailbox.', 0, 2),
        line('끊어진 그물을 잇자 열쇠와 이름표가 함께 올라왔다.', 'The repaired net brings up both a key and a name tag.', 2, 2),
      ]),
      scene(['빈집 대문에서 종이 풍경이 울린다.', 'A paper chime rings at an empty house.'], [
        line('은솔이 종소리에 맞춰 동생이 부르던 노래를 흥얼거린다.', 'Eunsol hums the song her little brother sang to the chimes.', 3, 0),
        line('풍경에 비친 이삿짐 차의 글자를 옮겨 적었다.', 'You copy the lettering of a moving van reflected in the chime.', 1, 2),
        line('매듭을 죄자 종이 안쪽에 새 주소 한 줄이 펼쳐졌다.', 'Tightening a knot unfolds a new address inside the paper.', 0, 3),
      ]),
      scene(['마지막 배가 물살을 가른다.', 'The last ferry cuts through the current.'], [
        line('뱃사공이 편지를 전해 주겠다며 행선지를 묻는다.', 'The ferryman asks where he should take the letter.', 1, 1),
        line('은솔과 새 약도를 그려 배에 남겼다.', 'You and Eunsol leave a fresh map aboard.', 2, 1),
        line('뱃머리에 흰 끈을 묶자 건너편에서 같은 끈이 흔들린다.', 'You tie a white string at the bow. Another waves from the far bank.', 3, 1),
      ]),
    ],
    endings: [
      ['은솔은 편지를 말려 다음 배를 기다린다. 그릇에는 봉투에서 떨어진 버들잎이 담겼다.',
        'Eunsol dries the letter for the next boat. A fallen willow leaf rests in the new vessel.'],
      ['은솔의 동생이 답장을 보냈다. 편지 대신 함께 부르던 노래 한 소절이다.',
        'Her brother sends a reply. It is a line from the song they used to sing together.'],
      ['우편함 세 곳에 새 주소가 붙었다. 내일부터 되돌아올 편지가 세 통 줄어든다.',
        'Three mailboxes now bear new addresses. Tomorrow three fewer letters will come back.'],
      ['다음 여름, 남매가 나루에서 다시 만났다. 두 사람이 함께 그린 첫 배 시간표가 공방에 도착했다.',
        'The siblings meet at the ferry next summer. A timetable they drew together arrives at the studio.'],
    ],
    keepsake: ['버들잎 책갈피', 'Willow bookmark'],
  },
  {
    name: ['고갯길 제본사 다온', 'Daon, the bookbinder on the hill'],
    title: ['사라진 마지막 장', 'The missing last page'],
    opening: ['다온이 새 그릇으로 말린 종이를 눌렀다. 동네 요리책의 마지막 장이 있어야 할 자리에 바늘구멍만 남았다.',
      'Daon uses the new pottery as a paperweight. Only needle holes remain where the last page of the neighborhood cookbook should be.'],
    scenes: [
      scene(['접힌 모서리에 밀가루가 하얗다.', 'Flour whitens a folded corner.'], [
        line('다온은 첫 반죽을 망친 날을 웃으며 이야기한다.', 'Daon laughs about the first batch of ruined dough.', 2, 0),
        line('손가락 자국을 그려 보니 세 사람이 함께 빚던 모양이다.', 'The flour prints show three people shaping the dough together.', 1, 2),
        line('풀린 등실을 고치자 접힌 계량표가 빠져나온다.', 'A folded measure chart slips out of the repaired spine.', 0, 3),
      ]),
      scene(['인쇄소 앞에 뒤집힌 활자가 흩어졌다.', 'Loose type lies face down by the print shop.'], [
        line('인쇄공이 책에 이름을 올리지 못한 조리사를 기억한다.', 'The printer remembers a cook whose name was left out.', 1, 1),
        line('활자에 먹을 묻혀 조리사의 서명을 되살렸다.', 'An ink impression restores the missing signature.', 2, 2),
        line('활자를 순서대로 묶어 다음 조판을 준비했다.', 'You tie the type in order for the next printing.', 1, 1),
      ]),
      scene(['주방에서 세 가지 냄새가 섞여 나온다.', 'Three aromas drift out of the kitchen.'], [
        line('조리사는 마지막 장을 각자 쓰기로 했던 약속을 들려준다.', 'The cook recalls a promise that every reader would write their own final page.', 2, 1),
        line('세 냄비의 불 조절 순서를 그림으로 남겼다.', 'You draw the heat sequence for the three pots.', 0, 3),
        line('찢어진 앞치마를 기우며 조리사와 늦은 점심을 나눈다.', 'You share a late lunch while patching the apron.', 3, 0),
      ]),
      scene(['다온이 빈 종이와 바늘을 내민다.', 'Daon offers a blank sheet and a needle.'], [
        line('손님마다 좋아하는 한 숟갈을 물어본다.', 'You ask each diner about a favorite spoonful.', 1, 1),
        line('책 뒤에 동네 사람들의 얼굴을 그렸다.', 'You sketch the neighbors on the endpaper.', 3, 1),
        line('낱장을 갈아 끼울 수 있도록 매듭을 바꿨다.', 'A removable binding lets readers swap their pages.', 1, 2),
      ]),
    ],
    endings: [
      ['다온은 빈 장을 남겨 둔다. 첫 얼룩은 내일 아침 국물이 만들 것이다.',
        'Daon leaves the page blank. Tomorrow morning’s soup will make the first mark.'],
      ['새 책을 돌려 읽는 저녁 모임이 생겼다. 첫 낭독자는 이름이 빠졌던 조리사다.',
        'An evening reading circle begins. The first reader is the once uncredited cook.'],
      ['다온이 계량표를 새로 찍었다. 이제 불 옆에서도 한눈에 읽힌다.',
        'Daon prints a measure chart that can be read at a glance beside the stove.'],
      ['각 집의 마지막 장이 모여 두 번째 책이 됐다. 첫 장에는 공방에서 빌려 준 그릇이 그려져 있다.',
        'The last pages make a second book. On its first page is the pottery from your studio.'],
    ],
    keepsake: ['손제본 요리책', 'Handbound cookbook'],
  },
  {
    name: ['밤장터 그림자극 배우 여울', 'Yeoul, the night market puppeteer'],
    title: ['등 뒤의 관객', 'The audience behind the screen'],
    opening: ['여울이 그릇에 등불을 비춘다. 막 뒤에서 보던 아이들이 오늘은 무대에 서고 싶다고 한다.',
      'Yeoul shines a lantern onto the pottery. The children who watched from backstage want to perform tonight.'],
    scenes: [
      scene(['그림자 새가 한쪽 날개만 편다.', 'A shadow bird spreads only one wing.'], [
        line('아이들은 날지 못하는 새가 길을 찾는 이야기를 지었다.', 'The children invent a tale about a flightless bird finding its way.', 2, 1),
        line('접힌 날개를 종이에 대고 반대편 윤곽을 그렸다.', 'You trace a matching wing on paper.', 0, 2),
        line('날개에 실을 걸자 작은 손으로도 새를 날릴 수 있다.', 'A loop of thread lets even the smallest hand fly the bird.', 2, 2),
      ]),
      scene(['무대 아래에서 두 그림자가 겹친다.', 'Two shadows overlap below the stage.'], [
        line('여울은 첫 공연 때 대사를 잊었던 일을 털어놓는다.', 'Yeoul admits to forgetting every line on opening night.', 2, 0),
        line('바닥에 발자국을 그려 두 배우의 동선을 나눴다.', 'Ink footprints mark separate paths for the actors.', 1, 3),
        line('손목 끈을 짝지어 두 배우가 함께 걷는다.', 'Matching wrist ribbons help the actors walk together.', 2, 0),
      ]),
      scene(['뒷줄에서는 등불이 보이지 않는다.', 'The back row cannot see the lantern.'], [
        line('아이 하나가 관객 사이로 새를 날리자고 한다.', 'A child suggests flying the bird over the audience.', 1, 1),
        line('흰 천에 밝은 달을 남기고 가장자리를 먹으로 채웠다.', 'Ink around an untouched circle leaves a bright moon on the cloth.', 1, 2),
        line('시장 기둥 사이에 막을 높게 걸어 뒷줄을 열었다.', 'A high line between the stalls clears the view from the back.', 0, 3),
      ]),
      scene(['막을 내릴 때가 됐는데 새는 돌아오지 않는다.', 'The curtain is due down. The bird has not returned.'], [
        line('아이들이 객석에서 새를 부르는 소리에 귀를 기울인다.', 'The children listen for bird calls from the crowd.', 2, 1),
        line('여울이 관객 손등에 작은 날개를 그려 준다.', 'Yeoul draws tiny wings on the backs of hands.', 3, 0),
        line('뒤편까지 실을 이어 새가 돌아올 길을 만들었다.', 'A thread runs backstage to guide the bird home.', 1, 2),
      ]),
    ],
    endings: [
      ['공연은 끝났다. 아이 하나가 그릇 안에 잠든 종이 새를 발견한다.',
        'The play is over. A child finds the paper bird asleep inside the new vessel.'],
      ['관객이 한 사람씩 막 뒤로 들어왔다. 오늘은 무대 밖에 남은 사람이 없다.',
        'One by one the spectators step behind the screen. Nobody stays outside the play tonight.'],
      ['시장 바닥에 그린 동선이 다음 공연의 지도가 됐다. 새가 더 멀리 날아간다.',
        'The marks on the market floor become a map for the next show. The bird flies farther.'],
      ['마지막 장면에서 아이들과 관객이 서로의 그림자를 연기했다. 여울은 처음으로 객석에 앉았다.',
        'In the finale, children and spectators play each other’s shadows. Yeoul takes a seat in the audience for the first time.'],
    ],
    keepsake: ['종이 새 한 쌍', 'Pair of paper birds'],
  },
];
