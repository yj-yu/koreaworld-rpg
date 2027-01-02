import { puzzle } from './lines.js';

// Cut paper sketches for a slip-painted wall. A row is read left to
// right with the high bit on the left. Keep their names for the reveal.
export const motifs = [
  {
    name: ['찻잔', 'Teacup'], width: 5,
    rows: [0b01010, 0b00000, 0b11111, 0b10001, 0b01110],
    text: ['두 줄기 김이 먼저 아침을 맞습니다.', 'Two wisps of steam greet the morning.'],
  },
  {
    name: ['새싹', 'Sprout'], width: 5,
    rows: [0b00011, 0b11010, 0b01100, 0b00100, 0b01110],
    text: ['흙을 밀고 나온 잎이 두 장입니다.', 'A pair of leaves breaks through the soil.'],
  },
  {
    name: ['문살', 'Lattice'], width: 5,
    rows: [0b11111, 0b10101, 0b11111, 0b10101, 0b11111],
    text: ['창 너머 뜰이 네 조각으로 나뉩니다.', 'One garden becomes four through the window.'],
  },
  {
    name: ['작은 배', 'Skiff'], width: 5,
    rows: [0b00100, 0b00110, 0b00111, 0b11111, 0b01110],
    text: ['강 건너 가마에 쓸 장작을 실었어요.', 'Firewood for the kiln travels across the river.'],
  },
  {
    name: ['기와집', 'Tiled roof'], width: 7,
    rows: [0b0001000, 0b0011100, 0b0111110, 0b1111111, 0b0100010, 0b0101010, 0b0111010],
    text: ['처마 끝에서 물방울이 똑똑 떨어집니다.', 'Raindrops fall from the tips of the eaves.'],
  },
  {
    name: ['물고기', 'Fish'], width: 7,
    rows: [0b0010000, 0b0111001, 0b1011111, 0b1111110, 0b1111111, 0b0111001, 0b0010000],
    text: ['물결 사이로 꼬리가 반짝입니다.', 'A tail glints between the ripples.'],
  },
  {
    name: ['연꽃', 'Lotus'], width: 7,
    rows: [0b0001000, 0b0101010, 0b0111110, 0b1011101, 0b0111110, 0b0001000, 0b1111111],
    text: ['꽃잎 아래 고요한 물 한 줄을 남겼습니다.', 'Below the petals, one line of still water.'],
  },
  {
    name: ['달항아리', 'Moon jar'], width: 7,
    rows: [0b0011100, 0b0100010, 0b1000001, 0b1000001, 0b1000001, 0b0100010, 0b0011100],
    text: ['빈 곳까지 항아리의 일부입니다.', 'The hollow centre is part of the jar.'],
  },
  {
    name: ['대나무', 'Bamboo'], width: 9,
    rows: [0b000010001, 0b000010011, 0b110010110, 0b011111000, 0b000010000,
      0b000010111, 0b001111100, 0b010010000, 0b100010000],
    text: ['마디마다 새 가지가 옆으로 뻗습니다.', 'A new branch reaches out at each joint.'],
  },
  {
    name: ['나비 무늬', 'Butterfly pattern'], width: 9,
    rows: [0b000101000, 0b110010011, 0b111010111, 0b101111101, 0b011111110,
      0b001111100, 0b011010110, 0b010010010, 0b001000100],
    text: ['날개 양쪽에 작은 창을 뚫었습니다.', 'Two tiny windows shine through the wings.'],
  },
  {
    name: ['삼층탑', 'Three tiers'], width: 9,
    rows: [0b000010000, 0b000111000, 0b000010000, 0b001111100, 0b000101000,
      0b011111110, 0b000101000, 0b001111100, 0b111111111],
    text: ['아래로 갈수록 지붕이 넓어집니다.', 'Each roof is wider than the one above it.'],
  },
  {
    name: ['매화 가지', 'Plum branch'], width: 9,
    rows: [0b000000100, 0b000001110, 0b001000100, 0b011101000, 0b001110011,
      0b000111100, 0b001000000, 0b010000000, 0b100000000],
    text: ['마른 가지 끝에서 꽃이 먼저 피었습니다.', 'The first blossoms appear on a bare branch.'],
  },
];

export function sketch(motif) {
  return motif.rows.flatMap(row => Array.from({ length: motif.width },
    (_, x) => row & (1 << (motif.width - 1 - x)) ? 1 : -1));
}

// All 12 designs can be played in any workshop. Start with a different
// sketch in each size depending on that workshop's local commissions.
export function collection(book) {
  const seed = book.orders[0].seed;
  return motifs.map((_, i) => {
    const tier = Math.floor(i / 4);
    const index = tier * 4 + ((i + (seed >> (tier * 2))) % 4);
    return { motif: motifs[index], order: book.orders[tier] };
  });
}

export function etched(motif) {
  return puzzle(sketch(motif));
}
