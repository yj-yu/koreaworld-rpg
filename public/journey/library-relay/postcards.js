import { engraving } from './ink.js';

// The two impressions in each district are paired. The return card
// picks up an image or a question from the first letter.
function print(ko,en,message,reply,rows) {
  return {title:[ko,en],text:[message,reply],puzzle:engraving(rows)};
}
export const postcards = {
  강원:[
    print('눈밭의 토끼','Snow rabbit',
      '빈 역에 누가 먼저 왔을까요? 표 파는 창구 아래 기다란 귀가 보였어요.',
      'Who got to the empty station first? I saw long ears under the ticket window.',
      ['.#..#.','.#..#.','.####.','##.###','######','.####.']),
    print('탄광 열차','Mine train',
      '토끼 손님은 한 정거장만 갔어요. 발자국 옆에 석탄으로 그린 바퀴 두 개가 남았죠.',
      'Our rabbit rode just one stop. Two wheels drawn in charcoal lay beside the tracks.',
      ['.....##.','.##..##.','.##..##.','.######.','.####.#.','########','.##..##.','.##..##.'])
  ],
  경기:[
    print('종이 성문','Paper gate',
      '지도를 접으니 성문이 닫혔어요. 안쪽에 주머니만 한 정원을 숨겨 두었습니다.',
      'Folding the map shut the gate. I hid a pocket garden inside.',
      ['#.#..#','######','######','##..##','##..##','##..##']),
    print('정거장 새싹','Platform sprout',
      '아침마다 지도를 한 번씩 펴 주세요. 새싹이 어느 역에서 내릴지 햇빛을 보고 고른대요.',
      'Open the map each morning. The sprout will choose its stop by the sunlight.',
      ['.....###','##..####','###.###.','.#####..','...#....','...#....','..####..','.######.'])
  ],
  경남:[
    print('돛단배','Sailboat',
      '종이배에 이름을 적기 전에 바람이 불었어요. 강 건너에서 이름을 지어 주세요.',
      'The wind came before I could name my boat. Give it a name on the far bank.',
      ['..#...','..##..','..###.','..#...','######','.####.']),
    print('강 건너 등불','A lantern across the river',
      '등불 가까이 배를 묶었어요. 물결마다 조그만 불꽃이 생겨서 이름은 반딧불로 정했죠.',
      'We tied it by a lantern. A spark appeared on every ripple, so we named it Firefly.',
      ['...##...','..####..','.######.','.##..##.','.##..##.','.######.','..####..','...##...'])
  ],
  경북:[
    print('첫 사과','First apple',
      '새가 제일 빨간 사과를 골랐어요. 한 입만 먹고 지붕으로 올라갔습니다.',
      'A bird picked the reddest apple, took one bite and flew up to the roof.',
      ['...##.','..#...','.####.','######','######','.####.']),
    print('기와 위의 새','The bird on the tiles',
      '나머지 사과는 제가 먹었어요. 둘이 나눠 먹은 씨앗을 처마 밑 화분에 심었습니다.',
      'I ate the rest. We planted the seeds from our shared apple in a pot under the eaves.',
      ['....###.','....#.##','....###.','#..####.','#######.','.#####..','...#.#..','..##.##.'])
  ],
  대구:[
    print('조각 이불','Patchwork quilt',
      '남은 천을 이으니 네모난 그늘이 생겼습니다. 오늘 야구는 여기 앉아서 들을래요.',
      'I stitched the scraps into a square of shade. I’ll sit here and listen to the game.',
      ['######','##..##','#.##.#','#.##.#','##..##','######']),
    print('야구 모자','Ball cap',
      '환호성이 들리자 모자가 날아갔어요. 옆집 할머니가 같은 천으로 챙을 새로 달아 주셨죠.',
      'My cap flew off at the cheer. Our neighbor made it a new brim from the very same cloth.',
      ['........','..###...','.#####..','#######.','#######.','########','....####','........'])
  ],
  대전:[
    print('빗방울','Raindrop',
      '창문에 맺힌 빗방울 하나가 두 갈래 길 앞에 섰어요. 어느 쪽으로 갈지 적어 두세요.',
      'A drop on the window came to a fork. Write down which path you think it will take.',
      ['..##..','..##..','.####.','######','######','.####.']),
    print('종이 비행기','Paper plane',
      '오른쪽 길로 갔습니다. 실험 노트를 접어 날렸더니 같은 길로 미끄러져 갔어요.',
      'It went right. I folded my lab notes into a plane and it glided along the same path.',
      ['.......#','.....###','..#####.','.#####..','######..','..###...','..##....','..#.....'])
  ],
  부산:[
    print('항구 계단','Harbor steps',
      '꼭대기까지 계단을 세면서 올라왔습니다. 하나를 빼먹은 것 같은데 같이 내려가 볼까요?',
      'I counted every step to the top. I think I missed one. Walk back down with me?',
      ['.....#','....##','...###','..####','.#####','######']),
    print('부두의 갈매기','Gull at the pier',
      '마지막 계단에 갈매기가 앉아 있었어요. 일어서니 발밑에 그 숫자가 보였습니다.',
      'A gull sat on the last step. When it stood up, there was my missing number.',
      ['#......#','##....##','###..###','..#####.','..####..','...##...','...##...','..####..'])
  ],
  세종시:[
    print('회의 종','Meeting bell',
      '종을 한 번 울리면 지붕에 모이기로 했어요. 제일 먼저 온 사람은 누구였을까요?',
      'One ring means meet on the roof. Can you guess who got there first?',
      ['..##..','.####.','.####.','.####.','######','..##..']),
    print('옥상 당근','Rooftop carrot',
      '우리보다 먼저 올라온 건 당근 잎이었습니다. 오늘 회의 안건은 화분을 더 깊게 만드는 일이에요.',
      'The carrot leaves got there first. Today’s agenda is a deeper planter.',
      ['..#.#.#.','...###..','..#####.','..#####.','..####..','..###...','..##....','..#.....'])
  ],
  울산:[
    print('강변 물결','River wave',
      '누가 물속에 별을 빠뜨렸나 봐요. 동그란 물결이 둥지처럼 감싸고 있어요.',
      'Someone dropped a star into the river. A ring of ripples holds it like a nest.',
      ['....##','...###','..####','.###..','######','.####.']),
    print('접힌 고래','Folded whale',
      '종이 고래를 띄워 별을 건졌어요. 물이 마르자 고래 등에 은색 접힌 선만 남았습니다.',
      'A paper whale carried the star ashore. After it dried, a silver crease remained on its back.',
      ['......##','.....###','.####.#.','#######.','##.####.','#######.','.#####..','........'])
  ],
  인천:[
    print('안개 등대','Fog light',
      '우표만 한 등대가 보인다면 그곳이 제가 편지를 부친 섬이에요.',
      'If you spot a lighthouse the size of a stamp, that’s the island I mailed this from.',
      ['..#...','.###..','..#...','..#...','.###..','#####.']),
    print('섬의 우편함','Island postbox',
      '안개가 걷히자 빨간 우편함이 나타났습니다. 등대에 답장을 보내려면 여기에 넣으면 돼요.',
      'The fog lifted and a red postbox appeared. Leave your answer to the lighthouse here.',
      ['..####..','.######.','.#....#.','.######.','.######.','.######.','...##...','..####..'])
  ],
  전남광주:[
    print('차 한 잎','Tea leaf',
      '버스 창문 사이에 찻잎 한 장을 끼웠어요. 지나가는 산들이 모두 초록빛이었습니다.',
      'I held a tea leaf to the bus window. Every mountain we passed turned green.',
      ['..####','..####','.#####','.####.','.###..','#.....']),
    print('차를 담은 항아리','Tea jar',
      '종점에서 잎을 내려놓으니 항아리 안에 산이 가득했어요. 한 잔 따라 드릴까요?',
      'At the last stop I set down the leaf. My jar was full of mountains. Would you like a cup?',
      ['.######.','..####..','.######.','########','########','########','.######.','..####..'])
  ],
  전북:[
    print('한지 부채','Paper fan',
      '부채를 펼쳐 보리밭에 바람 한 줄을 보냈어요. 답장이 오려면 얼마나 걸릴까요?',
      'I sent a breeze over the barley with my fan. How long will the reply take?',
      ['.####.','######','######','.####.','..##..','..##..']),
    print('창호지 너머','Beyond the paper window',
      '저녁상을 차리자 창호지가 부풀었어요. 보리 내음이 밥그릇에 먼저 닿았습니다.',
      'At supper the paper window billowed. The smell of barley reached my bowl first.',
      ['########','#..##..#','#..##..#','########','########','#..##..#','#..##..#','########'])
  ],
  제주:[
    print('귤 한 알','One tangerine',
      '돌담 끝에서 귤을 하나 찾았어요. 껍질을 길게 벗기면 섬을 한 바퀴 돌 수 있을까요?',
      'I found a tangerine at the end of the wall. Could one long peel circle the island?',
      ['.##...','..###.','.####.','######','######','.####.']),
    print('오름 위의 해','Sun above the cone',
      '끊어진 껍질을 오름 위에 올렸더니 지는 해와 이어졌습니다. 이제 한 바퀴예요.',
      'I held the broken peel above the hill. The setting sun filled the gap and closed the circle.',
      ['...##...','..####..','..####..','...##...','........','..####..','.######.','########'])
  ],
  충남:[
    print('모래성','Sandcastle',
      '파도에게 하룻밤만 기다려 달라고 했습니다. 성 안에서 손님 한 분이 주무시거든요.',
      'I asked the tide to wait one night. A guest was asleep in the castle.',
      ['#.#.##','######','.####.','.####.','##..##','######']),
    print('밤송이 손님','Chestnut guest',
      '아침에 손님이 모자를 벗고 인사했어요. 반들반들한 알밤을 처음 본 파도가 조용히 물러났습니다.',
      'At dawn our guest took off its cap. The tide had never seen a polished chestnut and quietly drew back.',
      ['...#....','..###...','.#####..','#######.','#######.','#######.','.#####..','..###...'])
  ],
  충북:[
    print('호숫가 편지','Lakeside letter',
      '봉투에 제 이름을 두 번 찍었어요. 한 번은 제가, 한 번은 호수에 비친 제가요.',
      'My name is stamped twice. Once by me and once by my reflection in the lake.',
      ['######','##..##','#.##.#','#....#','######','......']),
    print('포도송이 활자','Grape type',
      '동굴에서 이름을 읽었더니 메아리가 글자마다 포도알을 하나씩 달아 주었습니다.',
      'I read my name in a cave. The echo hung a grape on every letter.',
      ['....##..','...##...','.######.','.######.','..####..','..####..','...##...','...##...'])
  ]
};
