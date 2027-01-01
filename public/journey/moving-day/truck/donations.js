// On the return trip the truck carries donated furniture to community
// groups. Rows are written from roof to floor. Straps are indexed from
// zero in vehicle coordinates and must pass through the specified box.
const runs = [
  {
    name: ['나눔 부엌', 'Community kitchen'],
    note: ['첫 나눔 운행이에요. 고정띠가 지나갈 칸에 표시된 짐을 놓으세요.',
      'Your first donation run. The strapped items must cover their marked lanes.'],
    rooms: [['쉼터', 'Shelter'], ['공동 부엌', 'Kitchen'], ['목공소', 'Workshop']],
    rows: ['IJKLL', 'FGGHH', 'CDDEE', '#AAB#'],
    list: 'desk3 books3 bolts3 trunk3 table3 flour2 rack2 crates2 cups1 lamp1 shoes1 linen1',
    straps: { A: 1, H: 4 }, tolerance: 0.32, ballast: 24
  },
  {
    name: ['마을 사진전', 'Community photo show'],
    note: ['나눔터에 들를 때마다 남은 무게가 달라져요. 출발 전 평형추를 조정하세요.',
      'The load changes after each stop. Adjust the counterweight before each departure.'],
    rooms: [['사진관', 'Photo lab'], ['학교', 'School'], ['공방', 'Studio']],
    rows: ['JKLLF', 'GGHII', 'CDDEE', 'CAABB'],
    list: 'drawers3 desk3 cabinet3 shelves3 chest3 lamp1 roll2 records2 board2 slides1 camera1 bedding1',
    straps: { C: 0, D: 2, K: 1 }, tolerance: 0.25, ballast: 26
  },
  {
    name: ['골목 정원', 'Pocket garden'],
    note: ['두 번째 정류장 상자가 장난감을 덮고 있어요. 임시 자리도 차에 실려 갑니다.',
      'A later parcel covers the toys. Staged items travel in the centre rack.'],
    rooms: [['온실', 'Greenhouse'], ['경로당', 'Senior club'], ['수리점', 'Repair shop']],
    rows: ['KKLLM', 'HHIJJ', 'EFFGG', 'CCDD#', 'AABB#'],
    list: 'desk3 trunk3 frame3 drawers3 flour2 crates2 table2 roll2 toys1 coats2 cushions1 mat2 sprouts1',
    straps: { A: 0, D: 3, I: 2 }, tolerance: 0.23, ballast: 28
  },
  {
    name: ['작은 도예 교실', 'Pottery class'],
    note: ['긴 선반을 돌려 빈칸을 메우고 깨지기 쉬운 그릇은 맨 위에 두세요.',
      'Rotate the shelf to fill a gap. Keep the fragile ceramics at the top.'],
    rooms: [['문화관', 'Arts hall'], ['교실', 'Classroom'], ['수리점', 'Repair shop']],
    rows: ['KKLMJ', 'GHHIJ', 'DDEFF', 'AABCC'],
    list: 'desk3 bolts3 drawers3 shelves3 books2 table3 paints2 board2 cloth2 cabinet2 ceramics1 cups1 lamp1',
    straps: { B: 2, D: 0, J: 4, L: 2 }, tolerance: 0.22, ballast: 24
  },
  {
    name: ['놀이터 옆 작은 도서관', 'Playground library'],
    note: ['책을 받을 곳이 두 군데예요. 뒤에 내릴 상자가 먼저 실리도록 배치하세요.',
      'Two groups need books. Plan the stacks so later deliveries go in first.'],
    rooms: [['어린이집', 'Day care'], ['도서관', 'Library'], ['독서실', 'Study hall']],
    rows: ['MNNOP', 'JJKKL', 'GGHII', 'DDEFF', 'AABC#'],
    list: 'desk3 press3 bolts3 drawers3 books3 trunk3 frame2 notebooks2 crates2 mat2 roll2 toys1 yarn1 canvas1 lamp1 shoes1',
    straps: { B: 2, F: 4, H: 2, J: 0 }, tolerance: 0.2, ballast: 28
  },
  {
    name: ['새 옷 나눔터', 'Clothing drive'],
    note: ['높은 옷걸이 옆에 상자를 쌓아 보세요. 마지막 구간에는 왼쪽 짐만 남을 수 있어요.',
      'Stack beside the tall stand. Watch for a left-heavy load on the last leg.'],
    rooms: [['쉼터', 'Shelter'], ['수선실', 'Sewing room'], ['공방', 'Workshop']],
    rows: ['KLLMM', 'KIIJJ', 'FFGHH', 'DDECC', 'AAB##'],
    list: 'desk3 books3 trunk3 drawers3 bolts3 crates2 cloth2 chest2 coats2 roll2 stand1 cushions1 linen1',
    straps: { C: 4, E: 2, I: 1, K: 0 }, tolerance: 0.19, ballast: 26
  },
  {
    name: ['골목 책방의 교환 장터', 'Book exchange'],
    note: ['둘째 정류장의 상자를 옆에 두고 아래의 수첩부터 꺼내세요.',
      'Stage a second-stop item to reach the notebooks underneath.'],
    rooms: [['공부방', 'Study club'], ['서점', 'Bookshop'], ['인쇄소', 'Printer']],
    rows: ['NNOPP', 'KLLMM', 'EHIJJ', 'DFFGG', '#ABCC'],
    list: 'press3 books3 desk3 bolts2 notebooks1 drawers3 trunk3 records2 paints2 crates2 shoes2 board2 roll2 canvas1 yarn1 bedding1',
    straps: { A: 1, G: 4, H: 1, L: 1, P: 3 }, tolerance: 0.17, ballast: 26
  },
  {
    name: ['세대를 잇는 물건들', 'Shared keepsakes'],
    note: ['다섯 고정띠와 세 구간의 균형을 모두 맞춰 마지막 나눔 운행을 마치세요.',
      'Fit all five straps and balance all three legs of your last donation run.'],
    rooms: [['마을 회관', 'Village hall'], ['전시관', 'Gallery'], ['공방', 'Workshop']],
    rows: ['MNNOP', 'JJKKL', 'GGHHI', 'DDEFF', 'CAABB'],
    list: 'trunk3 desk3 books2 drawers3 bolts3 frame3 crates2 shelves2 records2 roll2 mat2 album1 slides1 canvas1 lamp1 camera1',
    straps: { A: 1, E: 2, F: 4, H: 3, O: 3 }, tolerance: 0.16, ballast: 24
  }
];

export function donation(level) {
  const run = runs[level];
  const floor = [...run.rows[0]].map((_, x) => run.rows.filter(row => row[x] === '#').length);
  return { ...run, floor, height: run.rows.length, bays: 1 };
}
