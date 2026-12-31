// Fictional requests. The directory identifies buildings, never book holdings
// or real borrowers. Keep each pair together when editing either language.
function letter(koTitle, enTitle, koReader, enReader, koRequest, enRequest, koThanks, enThanks) {
  return Object.freeze({
    title: Object.freeze([koTitle, enTitle]),
    reader: Object.freeze([koReader, enReader]),
    request: Object.freeze([koRequest, enRequest]),
    thanks: Object.freeze([koThanks, enThanks])
  });
}

// One local letter in each shift. Preserve the order for resumed runs.
const local = {
  강원: [
    letter('눈밭에 남은 쉼표', 'Commas in the Snow', '산장집 은호', 'Eunho at the lodge',
      '장작더미 옆에 작은 발자국이 두 줄이에요. 그림이랑 맞춰 볼래요.', 'Two rows of tiny tracks by the woodpile. I want to compare them with the drawings.',
      '발자국 노트를 시작했어요. 첫 장은 밤새 다녀간 토끼예요.', 'I started a track journal. The rabbit that came last night gets page one.'),
    letter('감자꽃 우체국', 'Potato Blossom Post', '밭일 돕는 나리', 'Nari on the farm',
      '친구가 감자꽃을 못 봤대요. 꽃잎 접는 법이 실린 책을 찾고 있어요.', 'My friend has never seen a potato flower. I want to fold one out of paper.',
      '보라색 꽃을 편지에 넣었어요. 봉투가 좀 뚱뚱해졌네요.', 'I tucked a purple flower into my letter. The envelope got a little plump.'),
    letter('바람 부는 능선 그리기', 'Drawing a Windy Ridge', '화실 막내 윤슬', 'Yunseul at the studio',
      '산을 그리면 자꾸 초록 삼각형만 나와요. 겹치는 산은 어떻게 그리죠?', 'My mountains always look like green triangles. How do I paint one behind another?',
      '먼 산에 파랑을 한 방울 넣었더니 고개가 세 개나 보여요.', 'A drop of blue on the far hills made three separate passes appear.'),
    letter('빈 탄차의 저녁', 'The Last Empty Coal Car', '낭독회 총무 건우', 'Geonu at the reading circle',
      '할아버지가 일하던 탄광 이야기를 낭독할 거예요. 두 사람이 읽는 대본이 필요해요.', 'We need a two-person play for a reading about the mines where Grandpa worked.',
      '제가 기관사예요. 할아버지는 기적 소리까지 맡으셨죠.', 'I play the driver. Grandpa even volunteered to do the whistle.')
  ],
  경기: [
    letter('성벽 한 바퀴, 선 하나', 'A Wall in One Line', '골목 화가 유정', 'Yujeong the street artist',
      '성곽을 긴 종이 한 장에 담고 싶어요. 어디서 접어야 할까요?', 'I want the whole fortress wall on one sheet. Where should I fold it?',
      '성문마다 접었더니 펼칠 때마다 문이 열려요!', 'I folded at each gate. Now the gates open as I unfold it!'),
    letter('숟가락으로 빚은 달', 'A Moon Made with a Spoon', '도예반 준서', 'Junseo in ceramics',
      '물레 없이 둥근 그릇을 만들 수 있는지 궁금해요.', 'Can I make a round bowl without a wheel?',
      '흙을 말아 쌓았어요. 엄지 자국은 달의 분화구로 남겨 뒀고요.', 'I stacked coils of clay. My thumbprints stayed as moon craters.'),
    letter('환승역의 작은 정원', 'A Transfer Station Garden', '통근객 희수', 'Huisu the commuter',
      '출근길에 보는 화단 이름표가 다 지워졌어요. 잎으로 꽃을 찾을 수 있을까요?', 'The flower labels on my commute have faded. Could I identify the plants by leaf?',
      '잎 모양을 그려 놨어요. 다음 달에 꽃이 피면 채점할 거예요.', 'I drew the leaves. Next month the flowers will grade my guesses.'),
    letter('논두렁 녹음실', 'Field Recordings from the Rice Paddies', '방송반 소민', 'Somin from school radio',
      '개구리 소리로 학교 방송을 시작하려는데 바람 소리만 들려요.', 'I want frogs to open our school show, but all I hear is wind.',
      '바람이 잦아들 때까지 기다렸더니 개구리 합창이 담겼어요.', 'I waited for a lull and caught a frog chorus.')
  ],
  경남: [
    letter('나무배의 첫 항해', 'A Wooden Boat Sets Out', '조선소 실습생 동하', 'Dongha at the shipyard',
      '조카한테 배가 뜨는 원리를 보여 줄 그림책을 찾습니다.', 'I need a picture book to show my niece why ships float.',
      '조카가 대야에 종이배를 띄우고 저를 선장으로 임명했어요.', 'She launched a paper boat in a basin and appointed me captain.'),
    letter('동백을 수놓는 밤', 'Stitching Camellias at Night', '자수 모임 보미', 'Bomi from the embroidery group',
      '동백꽃 가운데 노란 점들을 촘촘하게 놓고 싶어요.', 'How do I stitch the little yellow dots in the middle of a camellia?',
      '매듭을 열두 개 놓았더니 수건 귀퉁이에 꽃이 폈어요.', 'Twelve knots later, a flower bloomed on the corner of my towel.'),
    letter('섬 사이에 놓인 쉼표', 'Pauses Between Islands', '시 쓰는 민규', 'Mingyu the poet',
      '섬 이름을 쭉 읽으면 시가 될까요? 낭독할 때 숨 쉴 곳을 배우고 싶어요.', 'Can a list of island names be a poem? I need help finding places to breathe.',
      '한 섬 읽고 한 번 쉬어요. 듣는 분들이 파도 같대요.', 'One island, one pause. People say it sounds like waves.'),
    letter('대숲의 종이 등불', 'Paper Lanterns in the Bamboo', '등 만들기 반 해인', 'Haein in lantern class',
      '빛이 비치면 대나무 그림자가 생기는 등을 만들고 싶어요.', 'I want a lantern that casts bamboo shadows.',
      '종이를 오려 붙였더니 방 한쪽에 작은 대숲이 생겼어요.', 'The paper cutouts turned a corner of my room into a bamboo grove.')
  ],
  경북: [
    letter('사과밭 색연필', 'Orchard Pencils', '과수원집 혜린', 'Hyerin from the orchard',
      '빨간색 하나로는 우리 집 사과를 못 그리겠어요.', 'One red pencil cannot capture our apples.',
      '껍질에 비친 하늘을 파랗게 칠했어요. 이제 좀 닮았어요.', 'I added the blue sky reflected in the skin. Now it looks right.'),
    letter('기와 끝에 앉은 새', 'A Bird on the Eaves', '답사반 우진', 'Ujin from the history club',
      '기와 무늬를 본떠 도장을 만들려 해요. 좌우가 자꾸 바뀌어요.', 'My roof tile stamp prints the pattern backwards every time.',
      '거울에 비춰 그렸더니 새가 드디어 오른쪽을 봐요.', 'I copied the mirror image and the bird finally faces right.'),
    letter('종이탈의 표정', 'Faces of a Paper Mask', '연극반 채원', 'Chaewon from drama club',
      '탈 하나로 웃는 얼굴과 화난 얼굴을 다 보여 주고 싶어요.', 'I want one mask to look happy and angry.',
      '고개를 조금 숙이니까 눈썹 그림자가 달라졌어요. 관객이 깜짝 놀랐죠.', 'A slight bow changed the brow shadows. The audience gasped.'),
    letter('돌탑 아래 숫자들', 'Numbers Under a Stone Pagoda', '퍼즐 작가 지안', 'Jian the puzzle maker',
      '탑을 쌓을수록 돌이 몇 개 더 필요한지 문제로 만들고 있어요.', 'My puzzle asks how many more stones each tier of a tower needs.',
      '바둑돌로 풀어 보니 답이 두 개였어요. 조건을 하나 더 썼죠.', 'Go stones revealed two answers. I added one more clue.')
  ],
  대구: [
    letter('골목마다 다른 그늘', 'A Shade Map of the Alleys', '산책 모임 영선', 'Yeongseon from the walking group',
      '여름 산책 지도에 나무 그늘을 표시하려고요. 시간도 써야겠죠?', 'I am mapping shady walks for summer. Should I include the time?',
      '아침용과 오후용 지도를 따로 만들었어요. 같은 길이 참 달라요.', 'I made morning and afternoon maps. The same street looks so different.'),
    letter('천 조각의 두 번째 이름', 'New Names for Fabric Scraps', '재봉사 미경', 'Migyeong the tailor',
      '옷감 자투리로 신입생들 필통을 만들어 주고 싶어요.', 'I want to turn fabric scraps into pencil cases for new students.',
      '안감까지 색이 다 달라요. 아이들이 자기 걸 단번에 찾네요.', 'Even the linings differ. The kids find theirs at a glance.'),
    letter('야구장 밖의 야구', 'Baseball Beyond the Ballpark', '기록원 수혁', 'Suhyeok the scorekeeper',
      '동네 야구 경기를 할머니도 읽을 수 있게 기록하려 해요.', 'I want to keep a neighborhood scorecard Grandma can read.',
      '기호 옆에 작은 그림을 넣었더니 할머니가 제 실책을 찾아내셨어요.', 'I drew pictures beside the symbols. Grandma spotted my error.'),
    letter('반달 납작만두', 'Half-Moon Dumplings', '만화 동아리 예나', 'Yena from the comics club',
      '납작만두를 먹는 장면에 바삭한 소리를 그리고 싶어요.', 'How can I draw the crunch of a flat dumpling?',
      '말풍선 밖으로 글자를 튀겼어요. 친구가 배고파진대요.', 'I sent the letters flying past the speech bubble. My friend got hungry.')
  ],
  대전: [
    letter('빗방울 연구 노트', 'A Notebook of Raindrops', '과학반 다인', 'Dain from science club',
      '버스 창문에서 빗방울끼리 경주하는 걸 봤어요. 합쳐지면 누가 이긴 걸까요?', 'Raindrops raced down the bus window. If two merge, which one wins?',
      '우승자 대신 합쳐지는 횟수를 셌어요. 집까지 열일곱 번이에요.', 'I counted mergers instead of winners. Seventeen on the way home.'),
    letter('온천길의 새벽빵', 'Dawn Bread on Spa Street', '빵집 견습생 세진', 'Sejin the apprentice baker',
      '첫 출근 날 부푼 반죽을 그렸어요. 그림일기 쓰는 법도 배워 볼래요.', 'I sketched rising dough on my first shift. I want to keep an illustrated diary.',
      '반죽 높이만큼 날짜 글씨도 커져요. 한 달 뒤가 궁금해요.', 'The dates grow taller with the dough. I wonder how next month will look.'),
    letter('다리 위의 별자리', 'Constellations on the Bridge', '별 모임 재윤', 'Jaeyun from the stargazing group',
      '다리 조명을 별처럼 이어서 우리만의 별자리를 만들려고요.', 'We want to connect the bridge lights into our own constellations.',
      '친구는 로켓을, 저는 긴 꼬리 고양이를 찾았어요.', 'My friend saw a rocket. I found a long-tailed cat.'),
    letter('종이 날개의 하루', 'A Day on Paper Wings', '비행반 서준', 'Seojun from flight club',
      '같은 종이인데 한쪽 비행기만 왼쪽으로 돌아요. 접은 선을 비교하고 싶어요.', 'Only one of my paper planes turns left. I want to compare the folds.',
      '날개 끝을 똑같이 접으니 두 대가 나란히 책상 밑으로 갔어요.', 'I matched the wingtips. Both planes glided under the desk side by side.')
  ],
  부산: [
    letter('항구의 색깔 사전', 'Colors of the Harbor', '간판장이 봉수', 'Bongsu the sign painter',
      '새벽 항구의 파랑에 이름을 붙이고 싶어요. 남색보다 조금 밝거든요.', 'I need a name for the harbor blue at dawn. It is just lighter than navy.',
      '우리끼리 첫배 파랑이라고 부르기로 했어요.', 'We decided to call it first-ferry blue.'),
    letter('언덕길 세는 법', 'Counting the Hillside Steps', '지도 그리는 아람', 'Aram the mapmaker',
      '계단 많은 길을 그리는데 선이 다 붙어 버려요.', 'All the lines run together when I draw our hillside stairs.',
      '열 계단마다 점을 찍으니 종이 한 장에 다 들어갔어요.', 'A dot every ten steps made the whole climb fit on one page.'),
    letter('갈매기 관찰석', 'A Seat for Watching Gulls', '탐조반 시후', 'Sihu from the birding club',
      '갈매기를 멀리서 볼 때 날개 끝 무늬가 궁금해요.', 'I want to compare gull wingtip patterns from a distance.',
      '망원경으로 본 무늬를 도감 옆에 그려 봤어요. 두 종류나 돼요.', 'I sketched what I saw through binoculars. Two different patterns!'),
    letter('어묵집 라디오극', 'A Fish Cake Radio Play', '성우 지망생 루리', 'Ruri the voice student',
      '어묵집 손님 네 명을 혼자 연기해야 해요. 다 제 목소리 같아요.', 'I play four customers at a fish cake stall. They all sound like me.',
      '말 빠르기를 바꿨더니 단골이랑 여행객이 구별된대요.', 'Changing my pace finally set the regular apart from the tourist.')
  ],
  세종시: [
    letter('호숫가 두 바퀴', 'Twice Around the Lake', '자전거 모임 선재', 'Seonjae from the cycling group',
      '호수 한 바퀴 돈 거리를 바퀴 회전수로 재 보고 싶어요.', 'Can I measure a lap of the lake by counting wheel turns?',
      '바퀴에 분필로 선을 그었어요. 계산보다 세는 게 어렵네요!', 'I drew a chalk line on the tire. Counting is harder than the math!'),
    letter('새 동네 첫 안내문', 'Our First Welcome Note', '이웃 모임 다솜', 'Dasom from the neighborhood group',
      '새로 이사 온 분께 길을 알려 드리는데 자꾸 건물 번호만 쓰게 돼요.', 'I keep giving new neighbors building numbers instead of useful directions.',
      '빨간 벤치에서 돌아오라고 썼더니 첫 손님이 바로 찾았어요.', 'I wrote “turn at the red bench” and our first visitor found us.'),
    letter('회의실의 작은 종', 'The Meeting Bell', '학급 대표 지호', 'Jiho the class rep',
      '학급 회의에서 조용한 친구 이야기도 듣고 싶어요.', 'I want our quieter classmates to get a turn at meetings.',
      '발언 대신 쪽지도 받기로 했어요. 제일 좋은 의견이 거기 있었죠.', 'We took written notes too. The best idea came on one.'),
    letter('지붕 위 채소 일기', 'Rooftop Garden Diary', '텃밭지기 은채', 'Eunchae the gardener',
      '옥상 텃밭 당번표를 그림으로 만들 수 있을까요?', 'Can I draw a duty roster for our rooftop garden?',
      '물뿌리개 그림을 자석으로 만들었어요. 내일은 옆집 차례예요.', 'I made a watering can magnet. Our neighbors get it tomorrow.')
  ],
  울산: [
    letter('강가에 찍힌 작은 별', 'Little Stars by the River', '강변 기록단 현서', 'Hyeonseo from the river group',
      '강가 모래에 별 모양 자국이 있어요. 새 발일까요?', 'There are star shapes in the sand. Could they be bird tracks?',
      '자국 옆에 자를 놓고 그려 왔어요. 크기를 재니 후보가 줄었어요.', 'I sketched them beside a ruler. Knowing the size narrowed the list.'),
    letter('고래가 접히는 순간', 'Folding a Whale', '종이접기 강사 지민', 'Jimin the origami teacher',
      '종이 한 장으로 꼬리를 움직이는 고래를 접고 싶어요.', 'I want a whale with a moving tail from one sheet of paper.',
      '배를 살짝 누르면 꼬리가 올라와요. 아이들이 바다까지 접었어요.', 'Press the belly and the tail rises. The kids even folded an ocean.'),
    letter('톱니 둘의 약속', 'Two Gears in Step', '모형반 태호', 'Taeho from the model club',
      '작은 모형 자동차가 뒤로만 굴러가요. 톱니가 몇 개 필요할까요?', 'My model car only runs backwards. How many gears do I need?',
      '가운데 톱니를 하나 넣었더니 앞으로 가요. 주차장도 만들었죠.', 'An extra gear in the middle fixed it. I built a parking lot too.'),
    letter('저녁 교대 풍경', 'Changing Shifts at Dusk', '사진반 주연', 'Juyeon from the camera club',
      '공장 출근길과 퇴근길을 같은 자리에서 찍어 보려고요.', 'I want to photograph both shifts from the same spot.',
      '나란히 놓으니 자전거들이 서로 마주 오는 것 같아요.', 'Side by side, the two streams of bikes seem to meet.')
  ],
  인천: [
    letter('안개 속 뱃고동', 'A Horn in the Fog', '항구 해설사 민지', 'Minji the harbor guide',
      '아이들에게 소리로만 항구를 소개하려고 해요.', 'I want to introduce the harbor to children using only sounds.',
      '발소리와 기적만 듣고도 선착장을 맞혔어요.', 'They guessed the pier just from footsteps and a horn.'),
    letter('섬에서 온 소인', 'Postmarked on an Island', '우표 모으는 상우', 'Sangwoo the stamp collector',
      '할머니 편지 봉투에 찍힌 글씨가 반쯤 지워졌어요.', 'Half the postmark on Grandma’s envelope has faded.',
      '섬 이름 끝 두 글자가 보여요. 다음 편지에 맞는지 물어볼게요.', 'I found the last two syllables of the island name. I’ll check with her.'),
    letter('갯벌에 쓴 악보', 'Mudflat Notation', '타악반 슬기', 'Seulgi from percussion class',
      '갯벌 구멍 사이 간격을 북소리로 바꿔 보고 싶어요.', 'I want to play the spacing of mudflat burrows on a drum.',
      '빈칸을 쉼표로 썼더니 게가 걸어가는 박자가 나왔어요.', 'I made the gaps rests. Now it sounds like a crab walking.'),
    letter('공항 창가 수첩', 'The Airport Window Notebook', '여행 작가 지수', 'Jisu the travel writer',
      '떠나는 비행기를 그릴 때 날개가 너무 짧아 보여요.', 'The wings look too short when I draw departing planes.',
      '멀어지는 쪽 선을 줄였더니 종이에서도 날아오르네요.', 'I shortened the far edge and the plane lifted off the page.')
  ],
  전남광주: [
    letter('차밭의 초록 열두 가지', 'Twelve Tea Field Greens', '찻집 주인 정미', 'Jeongmi at the tea house',
      '새 찻잔 그림에 햇잎 색을 담고 싶어요.', 'I want the color of new tea leaves on our cups.',
      '연두색을 두 번 얇게 칠하니 빛이 비쳐요.', 'Two thin coats of pale green let the light through.'),
    letter('버스 창문 전시회', 'A Bus Window Gallery', '전시 기획자 도하', 'Doha the curator',
      '동네 버스에서 본 장면으로 작은 전시를 꾸밀 거예요.', 'I am planning a tiny show of scenes from the local bus.',
      '정류장 순서대로 걸었어요. 어르신들이 다음 그림을 맞히세요.', 'I hung them in bus stop order. Older visitors guess the next painting.'),
    letter('소금꽃 돋보기', 'Salt Flowers Up Close', '실험반 보람', 'Boram from the lab club',
      '소금 알갱이가 가까이서 보면 무슨 모양인지 그려 볼래요.', 'I want to sketch the shape of a grain of salt up close.',
      '돋보기로 보니 작은 모서리까지 보여요. 네모 칸에 잘 맞네요.', 'The magnifier showed every corner. They fit my graph paper.'),
    letter('항아리에 담긴 말', 'Words in a Jar', '사투리 수집가 선우', 'Seonu the dialect collector',
      '집집마다 같은 반찬을 다르게 불러요. 작은 사전을 만들고 싶어요.', 'Every family calls this side dish something different. I want a little dictionary.',
      '같은 항아리 그림 아래 이름이 벌써 다섯 개예요.', 'One drawing of a jar already has five names beneath it.')
  ],
  전북: [
    letter('부채가 펴지는 소리', 'When a Fan Opens', '소리 배우는 하늘', 'Haneul the singing student',
      '부채 펴는 소리까지 공연에 넣고 싶어요.', 'I want the snap of my fan to be part of the performance.',
      '첫마디 직전에 펼쳤어요. 맨 뒷줄에서도 들렸대요.', 'I opened it just before my first line. Even the back row heard.'),
    letter('창호지 너머로', 'Through a Paper Window', '한지 공방 연우', 'Yeonu at the paper workshop',
      '종이 두께에 따라 달빛이 어떻게 달라질지 궁금해요.', 'How does the thickness of paper change the moonlight coming through?',
      '얇은 종이 두 장 사이에 잎을 넣었어요. 밤이 되니 잎맥이 보여요.', 'I slipped a leaf between two sheets. Its veins show at night.'),
    letter('보리밭 바둑판', 'A Checkerboard of Barley', '들판 옆 지훈', 'Jihun by the fields',
      '들판에 난 길로 두 사람이 겨루는 놀이를 만들고 있어요.', 'I am making a game for two on paths through the fields.',
      '막다른 길에 지름길 하나를 냈어요. 이제 동생도 이겨요.', 'I added a shortcut at a dead end. Now my little brother wins too.'),
    letter('한 그릇의 색종이', 'A Bowl of Colored Paper', '미술 교실 인솔자 소라', 'Sora from art class',
      '아이들이 종이를 찢어 비빔밥을 꾸미고 싶대요.', 'The children want to make bibimbap out of torn paper.',
      '고명마다 찢는 방향이 달라요. 계란은 동그랗게 오렸어요.', 'Each topping has a different grain. We cut the egg in a circle.')
  ],
  제주: [
    letter('바람이 지나는 돌담', 'A Wall the Wind Can Cross', '모형 마을 작가 유나', 'Yuna the miniature artist',
      '모형 돌담을 쌓으면 돌 사이 틈이 다 사라져요.', 'I keep losing the gaps between stones in my model wall.',
      '불빛을 뒤에서 비추니 벽에 별이 잔뜩 생겼어요.', 'I lit it from behind. Stars appeared all over the wall.'),
    letter('귤 껍질 지도', 'A Tangerine Peel Map', '지리반 승민', 'Seungmin from geography club',
      '귤 껍질을 안 찢고 평평하게 펼칠 수 있나요?', 'Can I flatten a tangerine peel without tearing it?',
      '껍질을 여덟 쪽으로 나눴어요. 지구본 만들기도 해 볼래요.', 'I split the peel into eight strips. Next I want to make a globe.'),
    letter('물질 마친 오후', 'After the Dive', '구술 기록자 혜원', 'Hyewon the oral historian',
      '할머니의 첫 물질 이야기를 글로 옮기려는데 웃음은 어떻게 적죠?', 'How do I write down Grandma’s laughter as she tells me about her first dive?',
      '웃으신 자리를 괄호로 남겼어요. 읽어 드리니 또 웃으셨어요.', 'I marked each laugh in brackets. She laughed again when I read it back.'),
    letter('오름 그림자 시계', 'A Hill Shadow Clock', '일출 모임 가온', 'Gaon from the sunrise group',
      '매일 같은 창으로 보이는 오름의 그림자를 비교하고 싶어요.', 'I want to compare the hill shadows from my window each day.',
      '투명 종이에 겹쳐 그리니 일주일이 한 장에 담겼어요.', 'Tracing paper let me fit a whole week on a page.')
  ],
  충남: [
    letter('해변의 소리 상자', 'A Box of Beach Sounds', '공연 소품 담당 현우', 'Hyeonu from the props crew',
      '무대에서 상자 하나로 밀려오는 파도 소리를 내야 해요.', 'We need the sound of waves on stage with just one box.',
      '말린 콩을 굴렸더니 첫 줄 아이가 발을 들었어요!', 'I rolled dry beans across the box. A child in front lifted both feet!'),
    letter('옛 성터 숨은그림', 'Hidden in the Old Fortress', '그림책 작가 초롱', 'Chorong the illustrator',
      '성터 그림에 숨은 동물을 열 마리나 넣어야 해요.', 'I need to hide ten animals in a drawing of the fortress ruins.',
      '구름 사이 토끼는 저도 한참 찾았어요.', 'Even I had trouble finding the rabbit in the clouds.'),
    letter('밤 한 톨의 모험', 'One Chestnut’s Adventure', '인형극반 정우', 'Jeongu from puppet club',
      '알밤이 주인공인 인형극인데 얼굴 표정을 어떻게 바꾸죠?', 'Our puppet hero is a chestnut. How do I change its expression?',
      '뒤집으면 웃는 얼굴이 나와요. 커튼콜 때도 웃겼어요.', 'Flip it over and it grins. The audience laughed at the curtain call.'),
    letter('모래에 남긴 날짜', 'A Date in the Sand', '해변 관찰단 정아', 'Jeonga from the beach watch',
      '같은 시간에 찍은 모래 사진이 날마다 달라요. 달력을 만들어 볼래요.', 'Our beach photos change every day, even at the same hour. I want to make a calendar.',
      '날짜 밑에 달 모양도 그렸어요. 이제 한 달이 한눈에 보여요.', 'I drew the moon under each date. Now I can see the month at a glance.')
  ],
  충북: [
    letter('호숫가 느린 편지', 'A Slow Letter by the Lake', '펜팔 모임 진아', 'Jina from the pen pal group',
      '호수 끝 산을 편지지 아래에 한 줄로 그리고 싶어요.', 'I want one line of distant hills at the foot of my letter.',
      '봉투를 닫아도 산봉우리 하나가 보여요.', 'One peak still shows when I close the envelope.'),
    letter('활자 한 칸의 여행', 'One Piece of Type', '인쇄반 도윤', 'Doyun from print club',
      '손으로 글자를 늘어놓을 때 띄어쓰기는 어떻게 만드나요?', 'How do I put spaces between words when setting type by hand?',
      '빈칸에도 자리가 필요하네요. 제 이름 석 자를 찍었어요.', 'Even blank space takes up room. I printed my name.'),
    letter('포도송이 셈법', 'Counting a Bunch of Grapes', '수학 교실 나은', 'Naeun from math class',
      '송이마다 다른 포도알 수를 한눈에 비교하려고요.', 'How can I compare the number of grapes in different bunches at a glance?',
      '동그라미로 그래프를 그렸어요. 제일 작은 송이가 의외로 알이 많네요.', 'I drew a dot chart. The smallest bunch had a surprising number of grapes.'),
    letter('동굴 속 메아리 극장', 'The Echo Theater', '합창단 성호', 'Seongho from the choir',
      '동굴 메아리처럼 노랫말을 주고받을 방법이 궁금해요.', 'How can our choir trade lines like echoes in a cave?',
      '두 줄로 나누고 한 박자 늦게 시작했어요. 강당이 동굴이 됐죠.', 'The second row came in one beat late. Our hall turned into a cave.')
  ]
};

// These letters travel between regions. A reader's request never depends on
// having received another delivery first, even on routes with a return leg.
const travelling = [
  letter('양말 한 짝의 변신', 'The Odd Sock', '바느질 초보 여진', 'Yeojin the novice sewer',
    '짝 잃은 양말로 손인형을 만들고 싶어요.', 'I want to make a puppet from an odd sock.',
    '단추 눈을 달았더니 동생이 바로 이름을 지어 줬어요.', 'As soon as I added button eyes, my sister gave it a name.'),
  letter('창가의 작은 우주', 'A Universe on the Sill', '관찰 일기 쓰는 이안', 'Ian the journal keeper',
    '콩나물이 자라는 걸 매일 같은 크기로 그릴 방법이 있을까요?', 'How do I sketch bean sprouts to the same scale every day?',
    '눈금 종이를 뒤에 댔어요. 오늘은 두 칸이나 자랐어요.', 'I put graph paper behind them. Two squares taller today!'),
  letter('노을 배달부', 'The Sunset Courier', '야간 근무자 경수', 'Gyeongsu on the night shift',
    '아이 잠들기 전에 읽어 줄 짧은 이야기를 녹음하려고요.', 'I want to record a short bedtime story for my child.',
    '마지막 장에서 제 목소리랑 같이 하품한대요.', 'They say my child yawns right along with me on the last page.'),
  letter('온 가족 장기판', 'A Family Game of Janggi', '명절 놀이 담당 해솔', 'Haesol the holiday host',
    '처음 두는 사람한테 장기 말 움직임을 그림으로 설명하고 싶어요.', 'I need pictures to explain how each janggi piece moves.',
    '말마다 화살표 카드를 만들었어요. 첫판은 제가 졌네요.', 'I drew arrow cards for each piece and lost the first game.'),
  letter('계단 아래 음악당', 'A Concert Under the Stairs', '악기 수리공 태경', 'Taegyeong the instrument repairer',
    '빈 상자로 소리가 커지는 걸 아이들에게 보여 주려고요.', 'I want to show children how an empty box can amplify sound.',
    '고무줄 하나와 상자 하나로 첫 공연을 했어요.', 'One rubber band and a box were enough for our first show.'),
  letter('나만의 한 줄 신문', 'The One-Line Gazette', '동네 기자 하진', 'Hajin the local reporter',
    '한 줄짜리 기사에 꼭 들어갈 말을 배우고 싶어요.', 'What belongs in a news story if I have only one line?',
    '세탁소 앞 잃어버린 장갑 소식을 실었더니 주인이 찾아갔어요.', 'I ran a line about a glove outside the laundry. Its owner came back.'),
  letter('쉬운 글씨의 식탁', 'A Menu in Large Print', '식당 일손 지율', 'Jiyul at the diner',
    '작은 차림표에 큰 글씨로 메뉴를 다 넣을 수 있을까요?', 'Can I fit large print on our small menu?',
    '앞뒤로 나눠 썼더니 단골손님이 안경을 도로 넣으셨어요.', 'I used both sides. A regular put his glasses back in his pocket.'),
  letter('풀잎으로 만드는 색', 'Leaf Colors on Paper', '미술반 효진', 'Hyojin from art club',
    '낙엽으로 찍은 그림에 잎맥이 잘 보이면 좋겠어요.', 'I want the veins to show in my leaf prints.',
    '물감을 조금만 썼더니 가느다란 선까지 찍혔어요.', 'Less paint did it. Even the thinnest lines came through.'),
  letter('장난감 병원의 하루', 'A Day at the Toy Hospital', '수리 모임 진호', 'Jinho from the repair circle',
    '고친 장난감을 돌려줄 때 작은 진료 카드를 적어 주려고요.', 'I want to send each repaired toy home with a little medical chart.',
    '곰 인형 첫 기록은 팔꿈치 세 땀이에요.', 'The first chart reads “Teddy bear, three stitches in one elbow.”'),
  letter('천천히 읽는 구름', 'Reading Clouds Slowly', '하늘 관찰반 예림', 'Yerim the sky watcher',
    '구름 모양이 너무 빨리 변해서 그림을 끝내기 어려워요.', 'Clouds change shape before I can finish sketching them.',
    '일 분에 한 장씩 그렸더니 작은 애니메이션이 됐어요.', 'One sketch a minute turned into a flipbook.'),
  letter('아침마다 다른 길', 'Another Way to School', '새내기 교사 명진', 'Myeongjin the new teacher',
    '아이들이 그린 등굣길을 모아서 한 장으로 만들고 싶어요.', 'I want to combine the class drawings of their walks to school.',
    '학교 정문을 맞춰 붙이니 꽃잎처럼 길이 펼쳐져요.', 'I lined up the school gates. The roads fan out like petals.'),
  letter('소리 없는 응원', 'The Quiet Cheering Section', '응원단 은재', 'Eunjae from the cheering squad',
    '목소리 없이도 멀리서 보이는 응원 그림을 찾고 있어요.', 'Our cheer needs to be visible from far away without making a sound.',
    '색판 네 장으로 큰 하트를 만들었어요. 선수들이 손을 흔들었어요.', 'Four colored cards made a giant heart. The players waved back.'),
  letter('책등을 살리는 손', 'A Second Life for a Spine', '헌책방 일꾼 시온', 'Sion at the used bookshop',
    '망가진 제 수첩을 다시 묶는 법을 배우고 싶어요.', 'I want to rebind my old notebook.',
    '연습 종이에 먼저 구멍을 냈더니 수첩이 반듯하게 묶였어요.', 'I tried the holes on scrap paper first. My notebook came out straight.'),
  letter('네모난 밥상 달력', 'Our Kitchen Calendar', '공동 부엌 모임 단아', 'Dana at the shared kitchen',
    '같이 밥 먹는 날을 한눈에 표시할 달력을 만들려고요.', 'I need a calendar that shows our shared meals at a glance.',
    '국자 그림이 있는 날은 다 같이 먹어요. 이번 달은 다섯 번이에요.', 'A ladle means we eat together. Five ladles this month.')
];

// Each mode owns a disjoint slice of the same home rotation. Returning to
// a saved delivery must not depend on the clock, translated name or row order.
const slices = {
  exchange: [0, 0],
  collection: [1, 1],
  circuit: [2, 4],
  festival: [3, 8]
};

export function requests(route, region) {
  if (!Object.hasOwn(local, region) || !Object.hasOwn(slices, route.mode))
    throw new RangeError('Unknown reading district or shift');
  const [chapter, offset] = slices[route.mode];
  const { x, z } = route.stops[0];
  const seed = (Math.imul(x, 31) ^ Math.imul(z, 17)) >>> 0;
  const featured = seed % route.orders.length;
  return route.orders.map(({ index }) => {
    if (index === featured) return local[region][chapter];
    const slot = offset + index - Number(index > featured);
    return travelling[(seed + slot) % travelling.length];
  });
}

// The local reader for a given shift is the same at all starting branches.
export function localReader(region, mode) {
  if (!Object.hasOwn(local,region) || !Object.hasOwn(slices,mode)) return null;
  return local[region][slices[mode][0]];
}
