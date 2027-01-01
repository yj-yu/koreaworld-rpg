// A parcel occupies one or two slots. Release and deadline are minutes
// after midnight on the same sampled day as the coach board.
function shift(from, open, max, capacity, budget, ko, en, rows) {
  return {
    from, open, max, capacity, budget, title: [ko, en],
    parcels: rows.map(([from, to, release, due, name, label, size = 1]) =>
      ({ from, to, release, due, name: [name, label], size })),
  };
}
export const manifests = [
  shift('central', 350, 4, 2, 44000, '카메라와 필름', 'Camera and film', [
    ['central', 'gwangju', 350, 785, '수리용 렌즈', 'Lens for repair'],
    ['central', 'haenam', 350, 1020, '사진기', 'Camera'],
    ['gwangju', 'haenam', 510, 1015, '마지막 필름', 'Final roll'],
  ]),
  shift('gwangju', 350, 5, 2, 38000, '첫돌 한복', 'First birthday', [
    ['gwangju', 'mokpo', 350, 620, '색동 저고리', 'Striped jacket'],
    ['gwangju', 'haenam', 365, 840, '복주머니', 'Silk pouch'],
    ['mokpo', 'haenam', 550, 825, '꽃신', 'Embroidered shoes'],
    ['haenam', 'gwangju', 710, 1050, '반납할 옷 상자', 'Empty garment box', 2],
  ]),
  shift('mokpo', 360, 5, 2, 60000, '섬을 도는 악기', 'Island instruments', [
    ['mokpo', 'jindo', 360, 610, '북채', 'Drumsticks'],
    ['jindo', 'gwangju', 485, 850, '소고', 'Hand drum', 2],
    ['gwangju', 'haenam', 700, 1100, '단소', 'Bamboo flute'],
    ['haenam', 'mokpo', 840, 1260, '악기 가방', 'Instrument case', 2],
  ]),
  shift('yeosu', 380, 5, 2, 28000, '정원 식물 표찰', 'Garden labels', [
    ['yeosu', 'suncheon', 380, 620, '종자 봉투', 'Seed packet'],
    ['yeosu', 'mokpo', 390, 1090, '정원사 모자', 'Garden hat'],
    ['suncheon', 'gwangju', 435, 805, '수목 이름표', 'Tree labels'],
    ['gwangju', 'mokpo', 615, 1090, '그림 도감', 'Field guide'],
  ]),
  shift('daejeon', 350, 5, 2, 56000, '동서울의 졸업식', 'Graduation in Seoul', [
    ['daejeon', 'jeonju', 355, 690, '사진 봉투', 'Print envelope'],
    ['daejeon', 'east', 355, 1060, '학사모', 'Mortarboard'],
    ['jeonju', 'east', 490, 1040, '축하 편지', 'Letters'],
    ['east', 'daejeon', 750, 1240, '반납 가운', 'Rental gowns', 2],
  ]),
  shift('gwangju', 355, 5, 2, 28000, '나주에서 갈아타기', 'The Naju connection', [
    ['gwangju', 'naju', 460, 680, '분실한 우산', 'Umbrella'],
    ['gwangju', 'mokpo', 530, 960, '여객선 표', 'Ferry ticket'],
    ['naju', 'haenam', 710, 1120, '지갑', 'Wallet'],
    ['mokpo', 'haenam', 850, 1120, '여행 일기', 'Diary'],
  ]),
  shift('haenam', 390, 5, 2, 53500, '인화지 두 묶음', 'Two packets of prints', [
    ['haenam', 'mokpo', 400, 725, '빈 앨범', 'Empty album'],
    ['haenam', 'gwangju', 400, 975, '해안 사진', 'Coast prints'],
    ['mokpo', 'gwangju', 515, 970, '항구 사진', 'Harbour prints'],
    ['gwangju', 'central', 725, 1200, '완성한 앨범', 'Bound album', 2],
  ]),
  shift('express', 350, 5, 2, 52500, '진도로 가는 소품', 'Props for Jindo', [
    ['express', 'daejeon', 355, 755, '공연 표', 'Show tickets'],
    ['express', 'gwangju', 355, 1060, '무대 열쇠', 'Stage key'],
    ['daejeon', 'gwangju', 515, 1090, '배역표', 'Cast list'],
    ['gwangju', 'jindo', 660, 1360, '종이 탈', 'Paper masks', 2],
  ]),
  shift('jindo', 415, 5, 2, 60000, '섬 학교 과학전', 'Island science fair', [
    ['jindo', 'mokpo', 425, 660, '관찰 일지', 'Field notes'],
    ['mokpo', 'wando', 535, 1010, '현미경 상자', 'Microscope case', 2],
    ['wando', 'gwangju', 915, 1200, '발표 자료', 'Presentation'],
    ['gwangju', 'yeonggwang', 1100, 1300, '참가 기념패', 'Plaque'],
  ]),
  shift('central', 310, 5, 2, 72000, '네 도시의 도장', 'Four city seals', [
    ['central', 'jeonju', 310, 725, '한지', 'Mulberry paper'],
    ['jeonju', 'daejeon', 485, 890, '인주', 'Ink paste'],
    ['daejeon', 'gwangju', 630, 1100, '낙관', 'Artist seal'],
    ['gwangju', 'haenam', 805, 1390, '족자', 'Hanging scroll', 2],
  ]),
  shift('gwangju', 340, 5, 2, 39000, '여수 항해 교실', 'Sailing class', [
    ['gwangju', 'suncheon', 340, 555, '나침반', 'Compass'],
    ['gwangju', 'yeosu', 340, 795, '방풍 재킷', 'Windbreaker'],
    ['suncheon', 'yeosu', 465, 785, '항해 노트', 'Sailing notes'],
    ['yeosu', 'gwangju', 590, 990, '접은 돛', 'Folded sail', 2],
  ]),
  shift('mokpo', 330, 5, 2, 50000, '장날에 잃어버린 것들', 'Market day finds', [
    ['mokpo', 'haenam', 370, 530, '동전 지갑', 'Coin purse'],
    ['mokpo', 'gwangju', 400, 810, '장바구니', 'Market bag'],
    ['haenam', 'gwangju', 500, 800, '저울추', 'Scale weights'],
    ['gwangju', 'yeonggwang', 655, 1100, '시장 깃발', 'Market banner', 2],
    ['yeonggwang', 'mokpo', 840, 1210, '수기 장부', 'Paper ledger'],
  ]),
  shift('gwangju', 310, 6, 2, 54000, '세 곳으로 나누는 소포', 'Three parcels, two slots', [
    ['gwangju', 'haenam', 310, 1350, '필통', 'Pencil case'],
    ['gwangju', 'jindo', 330, 945, '크레용', 'Crayons'],
    ['gwangju', 'mokpo', 310, 780, '붓', 'Brushes'],
    ['mokpo', 'gwangju', 460, 1090, '밑그림', 'Sketch'],
    ['jindo', 'gwangju', 600, 1120, '색종이', 'Coloured paper'],
  ]),
  shift('central', 320, 6, 2, 104000, '다시 서울을 지나', 'Back through Seoul', [
    ['central', 'jeonju', 675, 1030, '인쇄 원고', 'Printer copy', 2],
    ['central', 'gunsan', 320, 595, '교정지', 'Proof sheets'],
    ['gunsan', 'central', 530, 875, '활자 상자', 'Type case', 2],
    ['jeonju', 'daejeon', 810, 1190, '여행책', 'Guidebook'],
    ['daejeon', 'east', 975, 1410, '책갈피', 'Bookmark'],
  ]),
  shift('gwangju', 345, 6, 2, 70000, '세 학생의 수학여행', 'Class trip', [
    ['gwangju', 'yeonggwang', 345, 1060, '단체 티셔츠', 'Class shirts'],
    ['gwangju', 'haenam', 345, 830, '보조 가방', 'Day pack'],
    ['gwangju', 'yeosu', 830, 1400, '모둠 사진', 'Group photo', 2],
    ['yeonggwang', 'gwangju', 670, 1210, '학생증', 'Student card'],
    ['haenam', 'gwangju', 515, 1010, '교통카드', 'Transit pass'],
  ]),
  shift('gwangju', 350, 6, 2, 71000, '마감 전 마지막 순환', 'Final round', [
    ['gwangju', 'mokpo', 355, 895, '연필 상자', 'Pencil box'],
    ['gwangju', 'yeosu', 360, 1180, '유리 공예품', 'Glasswork', 2],
    ['gwangju', 'haenam', 370, 925, '손뜨개 목도리', 'Handmade scarf'],
    ['yeosu', 'gwangju', 860, 1400, '포장 상자', 'Packing box', 2],
    ['mokpo', 'gwangju', 460, 980, '연필깎이', 'Sharpener'],
    ['haenam', 'gwangju', 610, 1020, '털실', 'Knitting yarn'],
  ]),
];
