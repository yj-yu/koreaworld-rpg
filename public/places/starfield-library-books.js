// Books of the library: the spine atlas every shelf is cut from, and the texts one can read.
//   Texts: poems and prose whose authors died before 1946 (public domain in Korea), the preface of Hunminjeongeum, and short
//   pieces written for this game. Titles on spines are invented or are those of the texts here.
import { SPINES } from './starfield-library-art.js';
const { random, floor, min, max, PI } = Math;

/** Subjects of the shelves, in the order of their signs */
export const FIELDS = ['시집', '소설', '과학', '여행', '요리', '어린이'];
/** t title, a author, f field (index of FIELDS), c cover, p pages: arrays of lines. Two pages lie open at a time */
export const BOOKS = [
  { t: '하늘과 바람과 별과 시', a: '윤동주', f: 0, c: '#27425e', p: [
    ['서시', '', '죽는 날까지 하늘을 우러러', '한 점 부끄럼이 없기를,', '잎새에 이는 바람에도', '나는 괴로워했다.'],
    ['별을 노래하는 마음으로', '모든 죽어가는 것을 사랑해야지', '그리고 나한테 주어진 길을', '걸어가야겠다.', '', '오늘 밤에도 별이 바람에 스치운다.'],
    ['별 헤는 밤', '', '계절이 지나가는 하늘에는', '가을로 가득 차 있습니다.', '나는 아무 걱정도 없이', '가을 속의 별들을 다 헤일 듯합니다.'],
    ['별 하나에 추억과', '별 하나에 사랑과', '별 하나에 쓸쓸함과', '별 하나에 동경과', '별 하나에 시와', '별 하나에 어머니, 어머니'],
  ] },
  { t: '진달래꽃', a: '김소월', f: 0, c: '#a4566a', p: [
    ['진달래꽃', '', '나 보기가 역겨워', '가실 때에는', '말없이 고이 보내 드리우리다'],
    ['영변에 약산', '진달래꽃', '아름 따다 가실 길에 뿌리우리다', '', '가시는 걸음 걸음', '놓인 그 꽃을', '사뿐히 즈려밟고 가시옵소서'],
    ['엄마야 누나야', '', '엄마야 누나야 강변 살자,', '뜰에는 반짝이는 금모래 빛,'],
    ['뒷문 밖에는 갈잎의 노래,', '엄마야 누나야 강변 살자.'],
  ] },
  { t: '메밀꽃 필 무렵', a: '이효석', f: 1, c: '#5d6b4c', p: [
    ['메밀꽃 필 무렵', '', '산허리는 온통 메밀밭이어서', '피기 시작한 꽃이'],
    ['소금을 뿌린 듯이', '흐붓한 달빛에', '숨이 막힐 지경이다.'],
    ['책갈피에 누가 적어 두었다.', '', '"봉평에 가면 밤에 걸으세요.', '낮에는 그냥 밭이에요."'],
    ['그 아래 다른 글씨.', '', '"다녀왔어요. 정말이네요."'],
  ] },
  { t: '막차를 놓친 사람들', a: '한여름', f: 1, c: '#3b3f56', p: [
    ['막차를 놓친 사람들', '', '막차가 떠난 승강장에', '네 사람이 남았다.', '아무도 서두르지 않았다.'],
    ['"다들 어디까지 가세요?"', '가장 나이 많은 사람이 물었다.', '', '같은 동네였다.', '십 년을 살면서 처음 본 얼굴들이었다.'],
    ['걸어가기로 했다.', '두 시간쯤 걸린다고 했다.', '', '다리 위에서 누가 귤을 꺼냈다.', '네 개였다.'],
    ['그 뒤로 네 사람은', '한 달에 한 번', '일부러 막차를 놓친다.', '', '끝'],
  ] },
  { t: '별빛은 늦게 온다', a: '서은하', f: 2, c: '#1d2b46', p: [
    ['별빛은 늦게 온다', '', '빛은 1초에 약 30만 km를 간다.', '달빛은 1초 남짓,', '햇빛은 8분 20초 걸려 닿는다.'],
    ['가장 가까운 별 프록시마의 빛은', '4년 넘게 걸린다.', '', '지금 보는 그 빛은', '4년 전에 떠났다.'],
    ['북극성의 빛은 400년쯤 걸린다.', '', '조선 사람이 등잔을 켜던 밤에', '떠난 빛이다.'],
    ['그래서 밤하늘은', '지금의 하늘이 아니다.', '', '서로 다른 옛날이', '한꺼번에 떠 있는 것이다.'],
  ] },
  { t: '눈송이는 왜 여섯 모일까', a: '도하린', f: 2, c: '#7d9aa8', p: [
    ['눈송이는 왜 여섯 모일까', '', '물 분자는 얼면서', '육각형으로 손을 잡는다.', '눈송이의 여섯 가지는 거기서 자란다.'],
    ['영하 15도쯤에서는', '별 모양 가지가 잘 자라고', '영하 5도쯤에서는', '바늘처럼 길어진다.'],
    ['같은 구름에서 나와도', '떨어지는 길이 다르다.', '길이 다르니 모양도 다르다.'],
    ['검은 장갑에 눈을 받아 보자.', '녹기 전까지', '3초쯤 시간이 있다.'],
  ] },
  { t: '두 정거장 먼저 내리기', a: '민걸음', f: 3, c: '#b98a4e', p: [
    ['두 정거장 먼저 내리기', '', '여행은 멀리 가는 일이 아니다.', '집에서 두 정거장 먼저', '내리는 일이다.'],
    ['첫째 날.', '모르는 골목에서', '문 닫은 이발소를 보았다.', '간판의 전화번호가 여섯 자리였다.'],
    ['둘째 날.', '같은 골목에 고양이가 있었다.', '고양이는 나를', '이미 아는 눈치였다.'],
    ['일주일 뒤.', '두부 가게 주인이 물었다.', '"이사 오셨어요?"', '', '여행이 끝났다는 뜻이었다.'],
  ] },
  { t: '섬으로 가는 첫 배', a: '오바다', f: 3, c: '#3f7480', p: [
    ['섬으로 가는 첫 배', '', '새벽 배에는', '파와 신문과 택배가 먼저 탄다.', '사람은 그다음이다.'],
    ['갑판에서는 말을 아낀다.', '엔진 소리가 크고', '해가 곧 뜨기 때문이다.'],
    ['섬에 내리면', '먼저 마지막 배 시간을 적는다.', '그다음에는', '시계를 주머니에 넣는다.'],
    ['돌아올 때 가방에는', '조개껍데기 하나.', '무게는 5그램,', '값은 하루.'],
  ] },
  { t: '떡국 한 그릇', a: '정부엌', f: 4, c: '#a2482f', p: [
    ['떡국 한 그릇', '', '떡 두 줌은 찬물에 30분 담근다.', '양지머리는 한 시간 끓인다.', '거품은 자주 걷는다.'],
    ['고기는 결대로 찢고', '국간장과 마늘로 무친다.', '국물은 소금으로 맞춘다.', '간장만 쓰면 빛이 어둡다.'],
    ['떡이 떠오르면 2분만 더.', '달걀은 풀어서', '가장자리부터 두른다.', '젓지 않는다.'],
    ['김 가루와 대파를 올린다.', '', '한 그릇에 한 살이라면', '두 그릇은 천천히 먹자.'],
  ] },
  { t: '혼자 먹는 저녁', a: '하나봄', f: 4, c: '#7a6a4a', p: [
    ['혼자 먹는 저녁', '', '그릇은 제일 좋은 것을 꺼낸다.', '손님이 나니까.'],
    ['달걀 하나, 밥 한 공기,', '간장 한 숟갈, 참기름 조금.', '', '설거지는 하나.'],
    ['감기에는 콩나물국.', '콩나물 한 줌, 물 세 컵,', '뚜껑은 처음부터 끝까지 열거나', '처음부터 끝까지 닫는다.'],
    ['다 먹으면 창문을 연다.', '저녁 냄새가 나가고', '밤이 들어온다.'],
  ] },
  { t: '달을 빌린 토끼', a: '윤도토리', f: 5, c: '#d0a24a', p: [
    ['달을 빌린 토끼', '', '토끼는 밤길이 무서워서', '달에게 말했어요.', '"조금만 빌려줘."'],
    ['달은 귀퉁이를', '조금 떼어 주었어요.', '토끼는 그걸 등에 메고', '집까지 뛰었어요.'],
    ['다음 날 밤에도 빌리고', '그다음 날 밤에도 빌렸어요.', '달은 점점 가늘어졌어요.'],
    ['미안해진 토끼는', '매일 밤 한 조각씩 돌려주었어요.', '', '그래서 달은 지금도', '줄었다 커졌다 한답니다.'],
  ] },
  { t: '훈민정음 이야기', a: '세종 외', f: 5, c: '#6b4a35', p: [
    ['훈민정음 이야기', '', '나랏말싸미 듕귁에 달아', '문자와로 서르 사맛디 아니할쎄'],
    ['"우리말이 중국말과 달라', '글자로는 서로 통하지 않으니', '하고 싶은 말이 있어도', '뜻을 펴지 못하는 사람이 많다."'],
    ['"내가 이를 가엾게 여겨', '새로 스물여덟 글자를 만드니', '쉽게 익혀 날마다 쓰며', '편안하게 하고자 할 따름이다."'],
    ['스물여덟 가운데', '넷은 이제 쓰지 않는다.', '', '남은 스물네 글자로', '지금 이 책을 읽고 있다.'],
  ] },
];

const CLOTH = ['#f0ebdf', '#e8e0cd', '#ded6c6', '#f5f3ee', '#efe9e2', '#dfe3e2', '#c9cfcf', '#33506b', '#203349', '#54718a', '#87a2ae', '#aebfc2', '#7c2f2a', '#a24a3c', '#c0705a', '#d9a48c', '#33524a', '#5d7a62', '#93a585', '#c79a45', '#dcbf7c', '#8a6b48', '#51392b', '#2b2826', '#3d3d42', '#6f6a72', '#5f4766', '#a37f95', '#cbb7a5', '#b3a48c'];
const INKS = ['#2a2622', '#f3ecd8', '#caa65a', '#46627a', '#8d3f33'];
const WORDS = SPINES.split('|');
const pick = a => a[random() * a.length | 0];
/** Rows of the atlas and what one row stands for in metres */
export const ROWS = 10, STRIP = 3.6, CELL = .36;

/** Paints the atlas. Returns { canvas, strips } where strips[row] = [{ u0, u1, v (height 0..1), c, face }] from left to right */
export function paintAtlas(size = 2048) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), H = size / ROWS, M = size / STRIP, strips = [];
  const shade = (x, y, w, h) => { const k = g.createLinearGradient(x, 0, x + w, 0); k.addColorStop(0, 'rgba(0,0,0,.42)'); k.addColorStop(.18, 'rgba(255,255,255,.10)'); k.addColorStop(.55, 'rgba(0,0,0,0)'); k.addColorStop(1, 'rgba(0,0,0,.38)'); g.fillStyle = k; g.fillRect(x, y, w, h); };
  const spine = (x, foot, w, h, col, ink, word, kind) => {
    const y = foot - h; g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = ink;
    if (kind === 1) { g.globalAlpha = .8; g.fillRect(x, y + h * .08, w, 2); g.fillRect(x, y + h * .9, w, 2); g.globalAlpha = 1; } else if (kind === 2) { g.globalAlpha = .75; g.fillRect(x, y + h * .74, w, h * .26); g.globalAlpha = 1; } else if (kind === 3) { g.globalAlpha = .55; g.fillRect(x, y, w, h * .16); g.globalAlpha = 1; }
    const s = min(w * .72, h / (word.length + 3.2)); if (s >= 5) { g.font = `600 ${s}px "Noto Sans KR",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = .88; for (let i = 0; i < word.length; i++) g.fillText(word[i], x + w / 2, y + h * .2 + s * .55 + i * s * 1.08); g.globalAlpha = 1; }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + w * .3, foot - h * .07, w * .4, h * .025); shade(x, y, w, h);
  };
  const cover = (x, foot, w, h, col) => {
    const y = foot - h, k = random() * 5 | 0, ink = pick(INKS), hue = pick(CLOTH); g.fillStyle = col; g.fillRect(x, y, w, h); g.globalAlpha = .85;
    if (k === 0) { g.fillStyle = hue; g.beginPath(); g.arc(x + w * .5, y + h * .6, w * .27, 0, 7); g.fill(); } else if (k === 1) { g.fillStyle = hue; g.fillRect(x, y + h * .42, w, h * .58); g.fillStyle = ink; g.globalAlpha = .35; g.beginPath(); g.moveTo(x, y + h * .8); g.lineTo(x + w * .4, y + h * .5); g.lineTo(x + w, y + h * .85); g.lineTo(x + w, foot); g.lineTo(x, foot); g.fill(); } else if (k === 2) { g.fillStyle = hue; for (let i = 0; i < 4; i++) g.fillRect(x + w * .14, y + h * (.45 + i * .11), w * (.72 - i * .13), h * .05); } else if (k === 3) { g.strokeStyle = hue; g.lineWidth = w * .05; g.strokeRect(x + w * .1, y + h * .07, w * .8, h * .86); } else { g.fillStyle = hue; g.fillRect(x + w * .5, y, w * .5, h); }
    g.globalAlpha = .92; g.fillStyle = ink; const t = pick(WORDS); g.font = `700 ${w * .15}px "Noto Sans KR",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + w / 2, y + h * .22, w * .84); g.globalAlpha = .5; g.fillRect(x + w * .32, y + h * .32, w * .36, 2); g.globalAlpha = 1;
    const s = g.createLinearGradient(x, y, x + w, y + h); s.addColorStop(0, 'rgba(255,255,255,.16)'); s.addColorStop(.5, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(0,0,0,.22)'); g.fillStyle = s; g.fillRect(x, y, w, h);
  };
  for (let r = 0; r < ROWS; r++) {
    const top = r * H, foot = top + H - 1, list = strips[r] = [];
    g.save(); g.beginPath(); g.rect(0, top, size, H); g.clip();
    const b = g.createLinearGradient(0, top, 0, foot); b.addColorStop(0, '#8a5a2e'); b.addColorStop(.25, '#5e3b1f'); b.addColorStop(1, '#2c1b10'); g.fillStyle = b; g.fillRect(0, top, size, H);
    const add = (x, w, h, col, face) => list.push({ u0: x / size, u1: (x + w) / size, v: h / H, c: col, face });
    let x = 0;
    if (r > 6 && r < 9) while (x < size - .13 * M) { // covers facing out
      const w = (.135 + random() * .035) * M, h = min(H * .86, w * (1.36 + random() * .1)), col = pick(CLOTH), n = random() < .3 ? 2 : 1; x += (.02 + random() * .03) * M;
      for (let i = 0; i < n && x + w < size; i++) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x + 5, foot - h + 4, w, h); cover(x, foot, w, h, col); add(x, w, h, col, 1); x += w + (.012 + random() * .02) * M; }
    } else while (x < size - 5) {
      if (random() < (r === 9 ? .12 : .035)) { // some lie flat
        const w = (.2 + random() * .05) * M, n = 2 + random() * 4 | 0; let y = foot; if (x + w > size) break; const x0 = x + 3;
        for (let i = 0; i < n; i++) { const t = (.018 + random() * .022) * M, w1 = w * (.86 + random() * .14), col = pick(CLOTH); y -= t; g.fillStyle = col; g.fillRect(x0, y, w1, t - 1); g.fillStyle = pick(INKS); g.globalAlpha = .6; g.fillRect(x0 + w1 * .25, y + t * .4, w1 * .4, t * .2); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x0, y + t - 2, w1, 2); }
        add(x0, w * .86, foot - y, '#cfc6b4', 0); x += w + 6; continue;
      }
      if (random() < (r === 9 ? .13 : .03)) { x += (.03 + random() * .09) * M; continue; } // a gap where a book is out
      const set = random() < (r > 4 && r < 7 ? .75 : .3), n = set ? 3 + random() * 7 | 0 : 1, col = pick(CLOTH), ink = pick(INKS), kind = random() * 4 | 0, w0 = (.013 + random() ** 1.7 * .034) * M, h0 = H * (.56 + random() * .32), word = pick(WORDS);
      for (let i = 0; i < n && x < size; i++) { const w = min(size - x, set ? w0 : w0), h = h0 * (set ? 1 : .97 + random() * .05); if (w < 4) { x = size; break; } spine(x, foot, w, h, col, ink === col ? '#2a2622' : ink, set ? word : pick(WORDS), kind); add(x, w, h, col, 0); x += w + (random() < .1 ? 2 : 0); }
    }
    // the strip light sits under the board above: bright heads, darker feet
    const l = g.createLinearGradient(0, top, 0, foot); l.addColorStop(0, 'rgba(255,205,130,.42)'); l.addColorStop(.3, 'rgba(255,205,140,.14)'); l.addColorStop(.6, 'rgba(0,0,0,0)'); l.addColorStop(1, 'rgba(18,8,0,.42)'); g.fillStyle = l; g.fillRect(0, top, size, H); g.restore();
  }
  g.fillStyle = '#fff'; g.fillRect(0, size - 6, 6, 6);
  return { canvas: c, strips };
}

/** One opened page: lines as they are to be read (already translated) */
export function paintSpread(canvas, left, right, no, book) {
  const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height; g.fillStyle = '#f4edda'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(120,90,40,${random() * .045})`; g.fillRect(random() * W, random() * H, 2, 1); }
  for (const s of [0, 1]) {
    const x0 = s * W / 2, k = g.createLinearGradient(x0, 0, x0 + W / 2, 0); k.addColorStop(s ? 0 : 1, 'rgba(70,45,15,.38)'); k.addColorStop(s ? .16 : .84, 'rgba(70,45,15,.05)'); k.addColorStop(s ? 1 : 0, 'rgba(70,45,15,.08)'); g.fillStyle = k; g.fillRect(x0, 0, W / 2, H);
    const lines = s ? right : left; if (!lines) continue; const mx = x0 + W * (s ? .07 : .05), mw = W * .385, head = lines[1] === '';
    let size = H * .062; const rows = []; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    for (;;) { rows.length = 0; for (let i = 0; i < lines.length; i++) { const big = head && !i, f = `${big ? 700 : 400} ${big ? size * 1.28 : size}px "Noto Serif KR","Nanum Myeongjo",Georgia,serif`; g.font = f; let row = ''; if (!lines[i]) { rows.push(['', f, .7]); continue; } for (const w of lines[i].split(' ')) { const t = row ? row + ' ' + w : w; if (g.measureText(t).width > mw && row) { rows.push([row, f, big ? 1.5 : 1.25]); row = w; } else row = t; } rows.push([row, f, big ? 1.5 : 1.55]); } if (rows.reduce((a, r) => a + r[2], 0) * size < H * .74 || size < 14) break; size *= .92; }
    let y = H * .17; for (const [t, f, h] of rows) { g.font = f; g.fillStyle = '#2b231a'; g.fillText(t, mx, y); y += size * h; }
    g.font = `400 ${H * .03}px Georgia,serif`; g.fillStyle = '#8a7a60'; g.textAlign = 'center'; g.fillText(String(no * 2 + s + 1), x0 + W / 4, H * .94); if (!s) { g.textAlign = 'left'; g.fillText(book, mx, H * .075, mw); }
  }
}
