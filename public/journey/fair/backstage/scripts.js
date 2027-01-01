// Original plays. Each missing object, discovery and ending belongs to
// the neighbourhood fiction, independently of the actual venue records.
const scripts = [
  {
    title:['벚꽃역의 마지막 표','Last Ticket at Cherry Station'],
    item:['막차표','last ticket'],
    opening:['마을의 마지막 열차가 떠납니다. 차장이 손을 내미는데, 매표창구에 있어야 할 표 한 장이 보이지 않아요.',
      'The last train is leaving. The conductor holds out a hand, but one ticket has vanished from the counter.'],
    motive:['평생 자기 표를 끊어 본 적 없는 역무원에게 첫 여행을 선물했어요.',
      'The ticket gave a station clerk a chance to take his first trip.'],
    options:[['열차에 태운다','Put him on the train'],['마지막 승객을 기다린다','Wait for one more passenger']],
    ends:[
      ['차창 너머로 역무원이 모자를 흔듭니다. 남은 사람들도 저마다 다른 여행을 약속해요.',
        'The clerk waves from a window. The people on the platform make travel plans of their own.'],
      ['한 걸음 늦은 손녀가 달려옵니다. 두 사람은 매표소를 닫고 나란히 철길 옆을 걸어요.',
        'His granddaughter arrives a moment late. They close the booth and walk beside the rails together.'],
    ],
    props:[['역 시계','Clock'],['표 뽑는 통','Ticket box'],['긴 의자','Bench'],['나무 가방','Trunk'],['신호 깃발','Signal flag'],['노선도','Route map']],
  },
  {
    title:['빨래터의 연분홍 편지','The Pink Letter'],
    item:['분홍 편지','pink letter'],
    opening:['개울에 담근 편지지가 하얗게 바랬어요. 두 자매가 기억으로 답장을 쓰는 동안 원래 편지를 누군가 가져갑니다.',
      'A letter has faded in the stream. Two sisters try to write back from memory while someone takes the original.'],
    motive:['물이 마르면 종이 위에 남은 눌린 자국을 따라 글자를 읽을 수 있다는 걸 알아냈어요.',
      'The letters could be read from the dents after the paper dried.'],
    options:[['편지를 소리 내어 읽는다','Read it aloud'],['답장을 먼저 띄운다','Send the reply first']],
    ends:[
      ['첫 줄은 둘이 지어낸 비밀 인사였어요. 자매는 그 말을 객석에도 가르쳐 줍니다.',
        'The first line is a private greeting the sisters invented. They teach it to the audience.'],
      ['답장을 접은 작은 배가 떠납니다. 반대편에서 똑같은 빛깔의 배가 다가와요.',
        'The folded reply sails down the stream. A boat in the same shade approaches from the other side.'],
    ],
    props:[['대야','Wash bowl'],['빨랫방망이','Laundry bat'],['빨랫줄','Clothesline'],['조약돌','Pebbles'],['우체통','Postbox'],['여울판','Stream flat']],
  },
  {
    title:['보름달 빵집','Full Moon Bakery'],
    item:['달 모양 틀','moon mould'],
    opening:['둥근 빵을 구울 때마다 달이 차오르는 골목입니다. 오늘은 틀이 사라져서 반달 아래 긴 줄이 생겼어요.',
      'Every round loaf makes the moon grow. The mould is gone and a long line forms under a half-moon.'],
    motive:['옆 골목의 작은 빵집도 달을 구워 보고 싶어 해서 틀을 빌려줬어요.',
      'The little bakery next door had borrowed the mould to bake its own moon.'],
    options:[['두 빵집을 잇는다','Join the bakeries'],['손으로 빵을 빚는다','Shape loaves by hand']],
    ends:[
      ['양쪽 오븐이 한꺼번에 열리자 무대 위에 두 개의 달이 떠오릅니다.',
        'Both ovens open and two moons rise over the stage.'],
      ['길쭉한 달, 납작한 달, 손바닥만 한 달이 창가마다 떠올라요.',
        'Long moons, flat moons and tiny moons appear in every window.'],
    ],
    props:[['빵판','Bread tray'],['밀가루 포대','Flour sack'],['새벽 간판','Shop sign'],['장갑 걸이','Mitts'],['밀대','Rolling pin'],['빵 바구니','Bread basket']],
  },
  {
    title:['물때를 잊은 배','The Boat That Forgot the Tide'],
    item:['밀물 수첩','tide notebook'],
    opening:['무대 바닥의 푸른 천이 발끝에 닿아요. 배를 밀어야 할지 더 기다려야 할지 알려 주던 수첩이 사라졌습니다.',
      'Blue fabric laps at the crew’s feet. Their notebook said when to push the boat out, but it is missing.'],
    motive:['수첩의 마지막 장을 뒤집으면 오랫동안 닫혀 있던 나루터로 이어지는 할아버지의 약도가 나옵니다.',
      'On the back of the last page is a grandfather’s sketch of a long-closed ferry landing.'],
    options:[['옛 나루터를 찾아간다','Visit the old landing'],['나루터를 무대에 그린다','Draw the landing on stage']],
    ends:[
      ['푸른 천을 걷자 조각배 한 척과 누군가 두고 간 작은 신발이 보입니다.',
        'The cloth lifts to reveal a skiff and a pair of tiny shoes.'],
      ['아이들이 분필로 뱃길을 잇자 객석까지 강물이 흘러요.',
        'Children join the channels in chalk and the river reaches the audience.'],
    ],
    props:[['노 한 쌍','Oars'],['닻 모형','Anchor'],['갈대 묶음','Reeds'],['부표','Buoy'],['돛대','Mast'],['밧줄 꾸러미','Rope coil']],
  },
  {
    title:['지붕 아래 작은 정원','A Garden Under the Roof'],
    item:['씨앗 봉투','seed pouch'],
    opening:['가족들이 이사 가는 날, 화분에 심기로 한 씨앗이 없어졌습니다. 빈 화분만 마루에 늘어서 있어요.',
      'On moving day, a family lines up empty pots. The seeds meant for their new home have disappeared.'],
    motive:['이웃들이 씨앗을 나눠 가져 골목 어디서든 같은 꽃을 볼 수 있게 했어요.',
      'Neighbours shared the seeds so the same flowers would grow along the street.'],
    options:[['새집에 화분을 보낸다','Send the pots ahead'],['이웃과 정원을 남긴다','Leave a garden behind']],
    ends:[
      ['먼저 도착한 화분 속에서 이웃이 보낸 새싹이 고개를 들어요.',
        'The pots arrive first. A neighbour’s seedlings peek out of the soil.'],
      ['계절이 바뀌고 꽃길을 따라 옛집과 새집 사이를 오가는 사람이 많아져요.',
        'A season later people walk the flower trail between the two homes.'],
    ],
    props:[['흙자루','Soil bag'],['모종판','Seed tray'],['빗물통','Water butt'],['돌담 모형','Stone wall'],['화분 받침','Saucer'],['나무 주걱','Wooden scoop']],
  },
  {
    title:['초침 없는 시계방','The Clock Without Seconds'],
    item:['회중시계','pocket watch'],
    opening:['아주 조용한 골목에서 딱 한 번 종이 울리면 문을 여는 시계방. 진열대 한가운데의 회중시계가 사라졌습니다.',
      'A clock shop opens with a single chime. The pocket watch at the centre of its display is gone.'],
    motive:['시계를 맡긴 손님이 시곗바늘을 몇 분 앞으로 옮겨 달라고 부탁했어요. 이번에는 약속에 늦지 않으려고요.',
      'The customer had asked to set the watch ahead a few minutes, determined to be on time for once.'],
    options:[['두 시계를 맞춘다','Synchronise both watches'],['잠시 시간을 멈춘다','Freeze time briefly']],
    ends:[
      ['두 사람이 골목 양쪽에서 같은 걸음으로 등장해 가게 문을 함께 엽니다.',
        'Two friends enter from opposite ends of the lane and open the shop together.'],
      ['사람들이 멈춰 선 사이에 기다리던 친구가 조용히 손을 잡아요.',
        'While everyone stands still, the waiting friend quietly takes a hand.'],
    ],
    props:[['추시계','Pendulum'],['태엽 통','Spring box'],['작업대','Workbench'],['진열장','Showcase'],['괘종','Bell'],['확대경','Lens']],
  },
  {
    title:['겨울밤의 마당 영화관','Courtyard Cinema'],
    item:['마지막 필름','final reel'],
    opening:['하얀 천을 걸고 이웃들의 영화를 틀었어요. 가장 추운 날을 찍은 마지막 필름만 찾을 수가 없어요.',
      'A neighbourhood screens its film on a white sheet. The final reel, shot on the coldest day, is missing.'],
    motive:['필름 끝에는 촬영만 하느라 한 번도 화면에 못 나온 감독의 모습이 담겨 있었어요.',
      'The reel ends with the only shot of the director, who spent the year behind the camera.'],
    options:[['감독을 무대로 부른다','Invite the director onstage'],['영화를 거꾸로 돌린다','Run the film in reverse']],
    ends:[
      ['감독이 스크린 속 자신과 동시에 목도리를 풀자 웃음이 터집니다.',
        'The director and the figure on screen unwrap their scarves together. The audience laughs.'],
      ['눈발이 하늘로 올라가고, 마당에 모인 사람들은 다시 여름으로 돌아갑니다.',
        'Snow rises into the sky and the courtyard returns to summer.'],
    ],
    props:[['영사기','Projector'],['털모자','Wool hat'],['접는 의자','Folding chair'],['눈꽃 가루','Snowflakes'],['필름 통','Reel tin'],['온수병','Hot flask']],
  },
  {
    title:['언덕길의 연','The Hillside Kite'],
    item:['방패연 꼬리','kite tail'],
    opening:['마지막 연이 떠오르기 직전, 온 마을의 소원을 적은 꼬리가 감쪽같이 사라져요.',
      'Just before the final kite goes up, its tail disappears with a whole village of wishes.'],
    motive:['꼬리 끝에 아직 이름을 못 적은 아이가 있어 연을 잠시 내려놓았어요.',
      'A child needed to add a name to the end of the tail, so the kite came back down.'],
    options:[['소원을 함께 읽는다','Read the wishes together'],['바람에 답을 맡긴다','Let the wind answer']],
    ends:[
      ['같은 소원을 쓴 두 사람이 서로의 이름을 찾아 객석에서 일어섭니다.',
        'Two people with the same wish find each other in the audience and stand up.'],
      ['긴 꼬리가 뒤집히며 소원이 하나씩 풀어져 객석 위로 날아옵니다.',
        'The tail turns, freeing wishes one by one to drift over the audience.'],
    ],
    props:[['얼레','Winder'],['대나무 살','Bamboo rib'],['창호지','Thin paper'],['풀 그릇','Paste bowl'],['바람개비','Pinwheel'],['언덕 그림','Hill flat']],
  },
];

export const repertory = scripts.map((script,id) => ({...script,id}));

export function playbill(seed, en) {
  const script = repertory[(seed>>>0)%repertory.length];
  const read = pair => pair[Number(en)];
  return {
    id:script.id,title:read(script.title),item:read(script.item),
    opening:read(script.opening),motive:read(script.motive),
    options:script.options.map(read),ends:script.ends.map(read),props:script.props.map(read),
  };
}
