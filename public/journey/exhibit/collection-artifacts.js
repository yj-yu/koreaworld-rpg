// Fictional touring exhibits. The last field is a curator's connecting
// mark, not an assertion about the holdings of a host venue.
export const materials = {
  paper: ['종이', 'Paper'], wood: ['나무', 'Wood'], metal: ['금속', 'Metal'],
  cloth: ['천', 'Fabric'], clay: ['흙', 'Clay'], glass: ['유리', 'Glass'],
};
export const marks = {
  wave: ['물결', 'Wave'], star: ['별', 'Star'], leaf: ['잎', 'Leaf'], ring: ['고리', 'Ring'],
};

function piece(ko, en, story, translation, material, mark) {
  return {title: [ko, en], story: [story, translation], material, mark};
}

// The position in each collection is part of the saved catalogue number.
// Append new pieces rather than reordering existing numbers.
const shelves = {
  art: [
    piece('빗방울 판화', 'Rain print', '빗방울이 먹을 밀어내자 하얀 강이 생겼다.', 'Rain pushed ink aside to draw a white river.', 'paper', 'wave'),
    piece('달을 깎는 손', 'Carving the moon', '조각가는 사과나무 옹이를 달의 분화구로 남겼다.', 'The sculptor kept an applewood knot as a lunar crater.', 'wood', 'star'),
    piece('봄을 꿰맨 자국', 'Spring in stitches', '찢어진 커튼을 기운 자리에 새싹이 줄지어 섰다.', 'Sprouts line the seam of a mended curtain.', 'cloth', 'leaf'),
    piece('겹치는 파랑', 'Blues in layers', '푸른 조각 두 장을 겹치면 깊은 바다가 된다.', 'Two blue panes overlap to make a deep sea.', 'glass', 'wave'),
    piece('그림자 악보', 'Shadow score', '철사를 구부려 벽에 음표 그림자를 띄웠다.', 'Bent wire casts musical notes on the wall.', 'metal', 'ring'),
    piece('빈 액자 안의 숲', 'Forest in an empty frame', '가지로 짠 틀 안에 관람객의 얼굴이 들어온다.', 'A frame of branches catches each visitor’s face.', 'wood', 'leaf'),
    piece('별자리 부채', 'Constellation fan', '부채를 펴면 흩어진 점들이 새 한 마리로 이어진다.', 'Opening the fan joins scattered dots into a bird.', 'paper', 'star'),
    piece('한 바퀴의 초상', 'A portrait in the round', '물레 위 그릇을 돌리면 표정이 조금씩 바뀐다.', 'Turn the pot on its wheel to see a changing face.', 'clay', 'ring'),
  ],
  history: [
    piece('나루터 통행패', 'Ferry token', '가상 마을의 뱃사공은 승객 수만큼 패를 걸었다.', 'A ferryman in an imagined village hung a token for each rider.', 'wood', 'wave'),
    piece('밤문 열쇠', 'Night gate key', '성문을 닫는 마지막 당번이 별표를 새겼다.', 'The last keeper to close the gate engraved a star.', 'metal', 'star'),
    piece('장터 품삯장', 'Market wage ledger', '돈 대신 배추를 받은 날에는 잎을 그려 넣었다.', 'A leaf marked each day paid in cabbages instead of coins.', 'paper', 'leaf'),
    piece('봉인한 약속', 'A sealed promise', '마을 둘이 물길을 나누기로 하고 젖은 흙에 도장을 찍었다.', 'Two villages sharing a canal pressed seals into wet clay.', 'clay', 'ring'),
    piece('사라진 포구 지도', 'Map of a lost port', '옛 포구를 기억하는 주민들이 물가를 번갈아 그렸다.', 'Residents took turns drawing the shoreline of a vanished port.', 'paper', 'wave'),
    piece('길잡이 깃발', 'Guide flag', '밤에 도착한 행렬을 위해 흰 별을 수놓았다.', 'A white star was sewn for a procession arriving at night.', 'cloth', 'star'),
    piece('씨앗 단지', 'Seed jar', '이사하던 해에도 다음 봄에 심을 씨앗을 챙겼다.', 'Even in a year of moving, seeds were saved for spring.', 'clay', 'leaf'),
    piece('장인 조합의 인장', 'Guild seal', '세 공방의 둥근 표식을 하나로 합쳤다.', 'One seal joins the circular marks of three workshops.', 'metal', 'ring'),
  ],
  science: [
    piece('물결 관찰통', 'Ripple tank', '두 곳에서 떨어진 물방울이 만든 무늬를 그려 두었다.', 'A drawing records the pattern made by drops at two points.', 'glass', 'wave'),
    piece('작은 별 투영기', 'Pocket star projector', '구멍 뚫린 원통 안에서 빛이 새어 나와 천장을 채운다.', 'Light through a pierced cylinder fills the ceiling.', 'metal', 'star'),
    piece('잎맥 탁본첩', 'Leaf vein rubbings', '잎을 뒤집어 문지르자 가느다란 갈림길이 드러났다.', 'Rubbing the underside of a leaf revealed tiny forks.', 'paper', 'leaf'),
    piece('진자의 발자국', 'Pendulum trails', '흔들리는 추 아래 종이에 겹친 고리가 남았다.', 'A swinging weight traced loops on a sheet below.', 'paper', 'ring'),
    piece('물레방아 모형', 'Model waterwheel', '날개 하나에만 색을 칠해 도는 횟수를 세었다.', 'A single painted blade helped count revolutions.', 'wood', 'wave'),
    piece('해 그림자판', 'Sun shadow board', '같은 막대의 그림자 끝을 매시간 표시했다.', 'An hourly dot marked the shadow tip of the same rod.', 'wood', 'star'),
    piece('뿌리 창', 'Root window', '투명한 벽을 따라 자라는 콩 뿌리를 관찰했다.', 'Bean roots grew along a transparent wall.', 'glass', 'leaf'),
    piece('자석 수레 바퀴', 'Magnet cart wheel', '바퀴 가장자리에 작은 자석이 일정한 간격으로 붙었다.', 'Small magnets sit at equal intervals around the rim.', 'metal', 'ring'),
  ],
  memory: [
    piece('첫 수영 모자', 'First swim cap', '동생 이름 아래 누나의 흐린 이름표가 남았다.', 'A sister’s faded name tag lies under her brother’s.', 'cloth', 'wave'),
    piece('옥상 별 수첩', 'Rooftop star diary', '할머니와 별을 세다가 잠든 날은 빈칸이다.', 'A blank page marks the night I fell asleep counting stars with Grandma.', 'paper', 'star'),
    piece('운동장 벤치 조각', 'Schoolyard bench slat', '은행잎 사이로 친구 둘의 이니셜이 보인다.', 'Two friends’ initials peek through the ginkgo leaves.', 'wood', 'leaf'),
    piece('돌아온 열쇠고리', 'The key ring that came back', '졸업한 지 한참 뒤에 분실물 상자에서 찾았다.', 'It turned up in lost property long after graduation.', 'metal', 'ring'),
    piece('바다 냄새 편지', 'Letter by the sea', '첫 여행 날 파도가 번지게 한 글씨를 그대로 보냈다.', 'The first trip’s letter was posted with its wave-smudged ink.', 'paper', 'wave'),
    piece('밤 버스 단추', 'Night bus button', '아버지의 마지막 근무복에서 별 모양 단추만 남겼다.', 'A star button survives from Dad’s last uniform.', 'metal', 'star'),
    piece('소풍 보자기', 'Picnic wrapping cloth', '봄마다 같은 자리에 풀물이 조금씩 짙어졌다.', 'Every spring the same grass stain grew darker.', 'cloth', 'leaf'),
    piece('돌잔치 그릇', 'First birthday bowl', '가족은 아이의 생일마다 테두리에 점을 찍었다.', 'The family dotted the rim on each birthday.', 'clay', 'ring'),
  ],
  literature: [
    piece('강물 시집', 'River poems', '장을 넘길수록 시의 행이 짧아져 개울이 된다.', 'With each page the lines shrink from river to brook.', 'paper', 'wave'),
    piece('새벽 책갈피', 'Dawn bookmark', '잠 못 드는 주인공이 별을 따라 걷던 쪽에 꽂혔다.', 'It marks the page where a sleepless hero follows the stars.', 'metal', 'star'),
    piece('숲속 활자', 'Woodland type', '나뭇결이 글자 사이로 비치는 목활자 한 벌이다.', 'The wood grain shows between carved letters.', 'wood', 'leaf'),
    piece('끝없는 두루마리', 'Endless scroll', '마지막 문장을 첫 문장에 꿰매 순환 소설을 만들었다.', 'The final sentence is stitched to the first in a circular novel.', 'cloth', 'ring'),
    piece('병 속의 결말', 'Ending in a bottle', '독자가 고른 결말을 담아 강 건너 독서회로 보냈다.', 'Readers sent their chosen ending to a club across the river.', 'glass', 'wave'),
    piece('별을 지운 원고', 'Manuscript without stars', '작가는 별이라는 낱말을 모두 빈칸으로 남겼다.', 'The writer left a gap wherever the word star appeared.', 'paper', 'star'),
    piece('초록 표지', 'Green cover', '이야기 속 정원이 표지 안쪽에도 자란다.', 'The story’s garden grows inside the cover too.', 'cloth', 'leaf'),
    piece('이야기 돌림판', 'Story wheel', '판을 돌려 서로 다른 인물의 독백을 이어 읽는다.', 'Spin the wheel to connect different characters’ monologues.', 'wood', 'ring'),
  ],
  children: [
    piece('빗물 배', 'Rain boat', '아이들은 물웅덩이에 학교 이름을 붙여 항구로 삼았다.', 'A puddle named after the school became a harbour.', 'paper', 'wave'),
    piece('별 사냥 망토', 'Star catcher cape', '꼬마 탐험가가 주머니 가득 별 모양 돌을 모았다.', 'A young explorer filled the pockets with star-shaped stones.', 'cloth', 'star'),
    piece('도토리 기차', 'Acorn train', '도토리 세 알이 빈 객차에 올라탔다.', 'Three acorns boarded an empty carriage.', 'wood', 'leaf'),
    piece('손가락 극장', 'Finger theatre', '둥근 구멍에 손가락을 끼우면 배우가 등장한다.', 'A finger through the round opening brings an actor on stage.', 'paper', 'ring'),
    piece('바다 소리 피리', 'Sea sound whistle', '아이들은 파도 소리를 흉내 내려고 피리를 빚었다.', 'Children shaped the whistle to imitate surf.', 'clay', 'wave'),
    piece('달나라 팽이', 'Moon top', '팽이가 돌 때마다 노란 점이 별처럼 반짝인다.', 'A yellow dot flashes like a star with each spin.', 'wood', 'star'),
    piece('콩잎 토끼', 'Bean leaf rabbit', '낡은 장갑 손가락에 잎사귀 귀를 달았다.', 'Leaf ears turn an old glove finger into a rabbit.', 'cloth', 'leaf'),
    piece('구슬 미로', 'Marble maze', '작은 구슬 하나가 고리 모양 길을 따라 굴러간다.', 'A marble rolls along a looping track.', 'clay', 'ring'),
  ],
  other: [
    piece('새벽 어시장 종', 'Dawn fish market bell', '가상 어시장에서 첫 배가 닿으면 울리는 종이다.', 'The bell rings for the first boat at a fictional fish market.', 'metal', 'wave'),
    piece('야간 우편 가방', 'Night mail bag', '덮개 안쪽의 별표는 밤에만 배달할 편지를 뜻한다.', 'A star inside the flap marks letters for night delivery.', 'cloth', 'star'),
    piece('골목 화분', 'Alley planter', '이웃이 돌아가며 돌보는 바질의 이름이 적혀 있다.', 'Its label names a basil plant tended by neighbours in turn.', 'clay', 'leaf'),
    piece('회전 간판', 'Turning shop sign', '바람이 불면 앞면의 컵과 뒷면의 접시가 겹쳐 보인다.', 'In a breeze the cup and saucer on opposite faces appear together.', 'wood', 'ring'),
    piece('세탁소 표', 'Laundry ticket', '작은 물결 그림 옆에 찾으러 올 날짜를 썼다.', 'A collection date sits next to a little wave.', 'paper', 'wave'),
    piece('극장 천장 조각', 'Cinema ceiling tile', '영화가 끝나면 별무늬 틈으로 불빛이 비쳤다.', 'After each film light shone through the star cutouts.', 'metal', 'star'),
    piece('채소 가게 상자', 'Greengrocer’s crate', '잎이 긴 무를 담으려고 한쪽 벽을 낮췄다.', 'One side was lowered to fit long radish leaves.', 'wood', 'leaf'),
    piece('고리 손잡이', 'Loop handle', '시장에서 산 무거운 짐을 둘이 함께 들던 끈이다.', 'Two shoppers shared a heavy load by holding the strap.', 'cloth', 'ring'),
  ],
};

export function catalogue(theme) {
  if (!Object.hasOwn(shelves, theme)) return [];
  return shelves[theme].map((item, i) => ({...item, code: theme + '-' + (i + 1)}));
}

const index = new Map(Object.keys(shelves).flatMap(catalogue).map(item => [item.code, item]));
export function validItems(ids, theme) {
  return Array.isArray(ids) && ids.length === 3 && new Set(ids).size === 3 &&
    [...ids].every(code => index.has(code) && code.startsWith(theme + '-'));
}

export function artifacts(ids, en) {
  if (!Array.isArray(ids) || ![...ids].every(code => index.has(code))) return [];
  return ids.map(code => index.get(code).title[en ? 1 : 0]);
}
