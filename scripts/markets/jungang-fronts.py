# Draws the signs over the shops of Seoul Jungang market into three picture sheets of the market kit (public/markets/sheets/jungang-front1..3), laid out in rows of 64 px.
#   Every sign was read one by one by eye: road view inside the market (March 2013, map.kakao.com), city photographs of 2023 and 2025 (mediahub.seoul.go.kr/archives/2008582
#   and 2013696) where a shop has changed since, and the game's own shop data for shops opened later (marked `data`: their name is real, the look of the sign is estimated, 추정).
#   Nothing of the pictures is copied: names, colours, order and layout are drawn anew with free typefaces. Telephone numbers and trade marks of large brands are left out.
#   python3 scripts/markets/jungang-fronts.py FONTDIR CJKFONT      (pip install pillow numpy)
import math, os, sys, zlib
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont
fonts, cjk = sys.argv[1:3]; here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/markets/sheets'); PX, ROW, K = 126, 80, 5; H = ROW * K; S = PX * K
F = {k: f'{fonts}/{v}.ttf' for k, v in dict(bh='BlackHanSans-Regular', dh='DoHyeon-Regular', jua='Jua-Regular', gugi='Gugi-Regular', nan='GothicA1-Bold', sans='GothicA1-Black', dok='EastSeaDokdo-Regular', pen='NanumPenScript-Regular', brush='NanumBrushScript-Regular', song='SongMyung-Regular', yeon='YeonSung-Regular', myo='NanumMyeongjo-ExtraBold', bagel='BagelFatOne-Regular').items()}; F['cjk'] = cjk
LIME, INK, WHITE, RED, NAVY, GOLD = (162, 182, 58), (28, 30, 44), (250, 248, 242), (196, 30, 36), (28, 44, 104), (246, 196, 40)
def glyphs(s, f, fat=0, gap=0):
    """a line as a mask, cut to its ink; fat: strokes made thicker, gap: between the letters, both in shares of the height"""
    q = ImageFont.truetype(F[f], 300); x = 80; m = Image.new('L', (int(sum(q.getlength(c) + gap * 300 for c in s)) + 200, 560), 0); d = ImageDraw.Draw(m)
    for c in s: d.text((x, 80), c, 255, q, stroke_width=int(fat * 300)); x += q.getlength(c) + gap * 300
    return m.crop(m.getbbox())
class Sign:
    def __init__(s, w, bg=LIME, lime=True):
        s.w = w; s.W = round(w * PX) * K; s.im = Image.new('RGB', (s.W, H), bg); s.d = ImageDraw.Draw(s.im); s.lime = lime; s.over = []
        if lime:   # the lime green panel every shop here has: a rail above and below, a sunk field between, the joint to the neighbour
            for y, c in ((.03, .72), (.05, 1.16), (.12, .66), (.135, 1.14), (.86, .66), (.875, 1.14), (.95, .7), (.965, 1.12)): s.d.rectangle((0, y * H, s.W, (y + .014) * H), fill=tuple(min(255, int(v * c)) for v in bg))
            for x in (0, s.W - 10): s.d.rectangle((x, 0, x + 10, H), fill=tuple(int(v * .7) for v in bg))
    def t(s, txt, f, col, x, y, h, w=9, edge=None, e=.05, raise_=None, fat=0, gap=0, turn=0, skew=0):
        """raised or printed letters around x, y; h, w: their height and greatest width; x and w in shares of the width, y and h in shares of the height"""
        big = s.lime and len(txt) > 2 and h > .33 and w > .5
        if big: gap, h, y = max(gap, .22), min(h * 1.08, .47), max(y, .53)   # the single letters over a shop stand wide apart
        m = glyphs(txt, f, fat, gap); k = min(h * H / m.height, w * s.W / m.width); m = m.resize((max(2, int(min(m.width * k * (1.2 if big else 1), w * s.W))), max(2, int(m.height * k))), Image.LANCZOS)
        p = int(H * .09); q = Image.new('L', (m.width + p * 2, m.height + p * 2)); q.paste(m, (p, p)); m = q
        if skew: m = m.transform(m.size, Image.AFFINE, (1, skew, -skew * m.height / 2, 0, 1, 0), Image.BICUBIC)
        if turn: m = m.rotate(turn, expand=True, resample=Image.BICUBIC)
        X, Y = int(x * s.W - m.width / 2), int(y * H - m.height / 2); r = max(1, int(e * h * H)) if edge else 0; body = m.filter(ImageFilter.MaxFilter(r // 2 * 2 + 1)) if r else m
        raise_ = s.lime if raise_ is None else raise_
        if raise_:  # five centimetres of depth: the side below, and a soft shadow on the panel
            sh = Image.new('L', (s.W, H)); sh.paste(body, (X + 5, Y + 17)); sh = sh.filter(ImageFilter.GaussianBlur(7)).point(lambda v: int(v * .55)); s.im.paste((34, 42, 10), (0, 0), sh)
            side = tuple(int(v * .5) for v in (edge or col))
            for i in range(9, 0, -1): s.im.paste(side, (X + i // 3, Y + i), body)
        if r: s.im.paste(edge, (X, Y), body)
        s.im.paste(col, (X, Y), m); return s
    def r(s, x, y, w, h, fill, lines=(), col=WHITE, f='nan', rim=None, round_=0, raise_=None):
        """a small plate with lines of print"""
        if y > .7: s.low = max(getattr(s, 'low', 0), x + w / 2 - .06)
        b = [(x - w / 2) * s.W, (y - h / 2) * H, (x + w / 2) * s.W, (y + h / 2) * H]
        if raise_ if raise_ is not None else s.lime: s.d.rounded_rectangle([b[0] + 4, b[1] + 9, b[2] + 4, b[3] + 9], round_ * H, fill=(70, 84, 22))
        s.d.rounded_rectangle(b, round_ * H, fill=fill, outline=rim, width=5 if rim else 0); n = len(lines)
        for i, l in enumerate(lines): s.t(l, f, col, x, y + ((i + .5) / n - .5) * h * .92, h / n * .68, w * .88, raise_=False)
        return s
    def o(s, x, y, d, fill, txt='', col=WHITE, f='sans', rim=None, h=.62, lines=None):
        R = d * H / 2; X, Y = x * s.W, y * H; s.d.ellipse((X - R + 3, Y - R + 9, X + R + 3, Y + R + 9), fill=(70, 84, 22)) if s.lime else 0; s.d.ellipse((X - R, Y - R, X + R, Y + R), fill=fill, outline=rim, width=9 if rim else 0)
        for i, l in enumerate(lines or [txt]): n = len(lines or [1]); s.t(l, f, col, x, y + ((i + .5) / n - .5) * d * .74, d * h / n, d * H * .8 / s.W, raise_=False)
        return s
    def board(s, x0, x1, bg, y0=.02, y1=.98, rim=(188, 190, 188), to=None):
        """a printed or lit board fixed over the panel"""
        b = [x0 * s.W, y0 * H, x1 * s.W - 1, y1 * H]; s.d.rectangle([b[0] + 6, b[1] + 12, b[2] + 6, b[3] + 12], fill=(60, 72, 20)); w, h = int(b[2] - b[0]), int(b[3] - b[1]); a = np.linspace(0, 1, h)[:, None, None]; a = np.broadcast_to(np.array(bg) * (1 - a) + np.array(to or bg) * a, (h, w, 3)); s.im.paste(Image.fromarray(a.astype('uint8')), (int(b[0]), int(b[1]))); s.d.rectangle(b, outline=rim, width=9); s.lime = False; return s
    def dots(s, x0, x1, y0=.05, y1=.95, col=(255, 255, 250)):
        n = int((x1 - x0) * s.w / .075)
        for i in range(n + 1):
            for y in (y0, y1): X = (x0 + (x1 - x0) * i / n) * s.W; s.d.ellipse((X - 8, y * H - 8, X + 8, y * H + 8), fill=col)
        for i in range(1, 8):
            for x in (x0, x1): Y = (y0 + (y1 - y0) * i / 8) * H; s.d.ellipse((x * s.W - 8, Y - 8, x * s.W + 8, Y + 8), fill=col)
        return s
def worn(im, seed, dirt=.5):
    """sun, dust under the rail, runs of rain, a little noise"""
    W, h = im.size; g = np.random.default_rng(seed); up = lambda n, m: np.asarray(Image.fromarray((g.random((n, m)) * 255).astype('uint8')).resize((W, h), Image.BICUBIC)) / 255; a = np.asarray(im).astype(float); y = np.linspace(0, 1, h)[:, None]
    runs = up(2, max(4, W // 34)) ** 4 * (1 - y * .4); blot = up(4, max(2, W // 160)) * .5 + up(14, max(4, W // 44)) * .3 + up(60, W // 10) * .2; a *= (1.05 - .10 * y - .12 * dirt * blot)[..., None]; m = (dirt * (.20 * runs + .12 * np.exp(-y * 16) + .10 * np.exp(-(1 - y) * 14)))[..., None]
    a = a * (1 - m) + np.array([84, 78, 56]) * m; return Image.fromarray(np.clip(a + g.normal(0, 2, a.shape), 0, 255).astype('uint8'))
out, order = {}, []
def add(name, s, lit=0, data=False):
    # the small print every sign here has: a number nobody can own (exchange 000), where the sign leaves room below its name
    if s.lime and not name.startswith('bare'): n = '000-%04d' % (zlib.crc32(name.encode()) % 9000 + 1000); low = getattr(s, 'low', None); s.t(n, 'sans', WHITE, .5 if low is None else min(.86, low + .2), .815, .08, .3, INK, .09, False)
    out[name] = (s, lit); order.append(name)
CREAM, MAROON, FOREST, OR = (255, 246, 226), (120, 28, 34), (30, 74, 44), (226, 74, 30)
# ---- the east side, from Majang-ro to Toegye-ro
s = Sign(3.0); s.t('대영가구', 'dh', NAVY, .5, .47, .40, .74, gap=.06); s.r(.5, .79, .3, .11, RED, ['사무 가구 업소용']); add('daeyoung', s)
s = Sign(6.4); s.board(0, 1, (238, 98, 28), to=(226, 76, 24)); [s.d.ellipse((x - H * q, H * (.5 - q), x + H * q, H * (.5 + q)), fill=c) for x in (0, s.W) for q, c in ((.86, (90, 190, 236)), (.76, (40, 110, 196)), (.66, (36, 42, 134)))]
[s.t(t, 'sans', (252, 232, 80), x, y, .19, .12) for x, l in ((.045, ('방석', '이불', '한복')), (.955, ('주방복', '써빙복', '앞치마'))) for t, y in zip(l, (.24, .5, .76))]; s.t('덕성유니폼', 'sans', (40, 44, 140), .5, .48, .62, .6, WHITE, .05, True, gap=.12); add('deokseong', s, .1)
s = Sign(7.2); s.board(0, 1, (34, 108, 186), to=(28, 92, 168)); s.t('무진장상회', 'sans', (200, 214, 226), .345, .46, .54, .54, (120, 140, 164), .03, True, gap=.12)
for i, l in enumerate(('어패류 낙지 쭈꾸미 새우', '대구 홍어 아귀 복어 게', '각종생선 해물 도소매', '일식 중식 한식')): s.t(l, 'nan', [(236, 70, 40), WHITE, (250, 214, 60), WHITE][i], .775, .19 + i * .205, .14, .2)
s.t('산지직송', 'sans', RED, .665, .5, .11, .05, turn=90); s.r(.94, .5, .085, .74, WHITE, ['전문점'], NAVY, 'sans'); add('mujinjang', s)
s = Sign(3.4); s.o(.13, .47, .34, (90, 160, 40), '魚', (252, 232, 90), 'cjk', (40, 100, 30)); s.t('중앙상회', 'dh', INK, .58, .47, .40, .66, gap=.05); s.r(.58, .2, .36, .1, FOREST, ['북어 대구 아귀']); add('jungang_a', s)
s = Sign(4.6); s.board(.02, .98, (44, 40, 118), .0, 1); s.t('국제 냉동 중고 알뜰매장', 'sans', (232, 230, 240), .5, .40, .46, .9, gap=.02); s.t('업소용 냉장고 진열장 삽니다 팝니다', 'nan', (220, 220, 236), .5, .80, .16, .7); add('gukje', s)
s = Sign(2.5); s.d.ellipse((.2 * s.W, .36 * H, .82 * s.W, .7 * H), fill=(206, 100, 40)); s.t('오늘도', 'jua', INK, .26, .50, .24, .3); s.t('빵', 'bagel', RED, .53, .48, .40, .3); s.t('굽네', 'jua', INK, .78, .50, .24, .3); s.r(.34, .2, .52, .11, MAROON, ['즉석빵 주문빵 전문']); add('bbang', s)
s = Sign(3.0); s.r(.14, .47, .13, .42, INK, ['새우젓', '멸치젓', '액젓']); s.t('매일', 'song', INK, .43, .47, .42, .26, fat=.012); s.t('상회', 'song', (206, 84, 24), .74, .47, .42, .26, fat=.012); s.r(.55, .2, .46, .1, INK, ['고추 참기름 도매 젓갈 식품']); add('maeil', s)
s = Sign(3.1); s.t('지원이네', 'yeon', (150, 30, 40), .5, .47, .44, .62, WHITE, .05, gap=.04); add('jiwon', s, 0, True)
s = Sign(3.2); s.board(.01, .99, (238, 160, 28), .0, 1); s.t('부산어묵', 'brush', INK, .5, .42, .62, .78, fat=.01); s.t('어묵 맛살 유부', 'nan', (110, 50, 16), .5, .84, .14, .5); add('busan', s)
s = Sign(3.2); s.t('중앙상회', 'myo', (24, 66, 120), .5, .50, .40, .66, (150, 176, 70), .03, fat=.012, gap=.16); s.r(.5, .21, .6, .1, RED, ['참깨 참기름 고추 들깨 들기름 계피']); s.r(.36, .80, .3, .1, INK, ['비닐 종이봉투']); add('jungang_b', s)
s = Sign(3.0); s.t('수원상회', 'myo', (30, 84, 150), .5, .52, .40, .66, (150, 176, 70), .03, fat=.012, gap=.14); s.r(.5, .22, .5, .11, RED, ['부산어묵 김치 식자재일절'], round_=.04); add('suwon', s)
s = Sign(2.6); s.board(.0, 1, (232, 230, 220), .06, .94); [s.t(t, 'nan', RED if i == 2 else NAVY, .04 + .075 * (i + .5), y, .15, .07) for y, l in ((.32, '한중일분'), (.66, '식식식식')) for i, t in enumerate(l)]; s.t('하나유통', 'sans', (206, 28, 32), .67, .5, .5, .6, gap=.03); add('hana', s)
s = Sign(3.0)
for i in range(12): a = i * math.pi / 6; s.d.ellipse((.2 * s.W + math.cos(a) * 92 - 40, .47 * H + math.sin(a) * 92 - 40, .2 * s.W + math.cos(a) * 92 + 40, .47 * H + math.sin(a) * 92 + 40), fill=(186, 28, 30))
s.o(.2, .47, .56, (186, 28, 30)); s.t('원', 'brush', GOLD, .2, .46, .40, .2, raise_=False, fat=.02); s.t('수산', 'yeon', RED, .5, .47, .36, .26); s.r(.8, .36, .3, .18, LIME, ['냉동수산물'], INK); s.r(.8, .60, .3, .18, LIME, ['제수용생선'], INK); add('won', s)
s = Sign(6.4)
for x, c in ((.15, '한'), (.35, '강'), (.72, '닭'), (.9, '집')): s.t(c, 'dh', WHITE, x, .5, .48, .2, (178, 30, 36), .1)
s.o(.54, .5, .66, WHITE, rim=(178, 30, 36), lines=['오리', '오리훈제', '계란'], col=(178, 30, 36), f='nan', h=.8); add('hangang', s)
s = Sign(3.3); s.t('형제상회', 'yeon', (206, 72, 26), .5, .45, .42, .66, (120, 34, 18), .02, gap=.08); s.r(.36, .78, .26, .12, NAVY, ['식자재 총판']); s.r(.64, .78, .28, .12, RED, ['식당재료 도매']); add('hyeongje_n', s)
s = Sign(5.2); s.o(.17, .5, .48, (206, 170, 70), '魚', (120, 80, 20), 'cjk', (236, 214, 130)); [s.t(c, 'sans', q, x, .5, .46, .2) for c, x, q in (('충', .31, OR), ('남', .45, OR), ('수', .60, NAVY), ('산', .74, NAVY))]; s.o(.90, .5, .44, (150, 186, 206), '蟹', RED, 'cjk', (230, 236, 236)); add('chungnam_s', s)
s = Sign(3.2); s.t('황해야채', 'sans', (24, 66, 28), .5, .50, .44, .72, (170, 196, 90), .03, gap=.05); s.r(.5, .20, .6, .1, (228, 130, 30), ['고급야채 수입야채 야채일절']); add('hwanghae', s)
s = Sign(3.6); [s.d.polygon([((.08 + .02 * i) * s.W, (.62 - .05 * i) * H), ((.11 + .025 * i) * s.W, (.28 + .03 * i) * H), ((.12 + .025 * i) * s.W, (.60 - .03 * i) * H)], fill=(200, 26, 28)) for i in range(4)]; s.t('충북', 'jua', (90, 58, 30), .29, .48, .30, .2, WHITE, .06); s.t('고추', 'dok', (206, 26, 28), .55, .46, .60, .34, WHITE, .035, fat=.03); s.r(.85, .38, .24, .16, OR, ['식당납품전문']); s.r(.16, .80, .24, .12, LIME, ['마늘 도소매'], MAROON); s.r(.53, .84, .18, .13, RED, ['고추가루전문']); add('chungbuk', s, .1)
s = Sign(3.5); s.r(.09, .34, .14, .17, RED, ['건어물']); s.r(.09, .60, .14, .20, RED, ['업소재료', '납품전문']); s.t('서울상회', 'myo', (70, 44, 24), .5, .48, .42, .56, WHITE, .05, fat=.012, gap=.16); s.r(.90, .48, .15, .18, RED, ['도소매']); s.r(.5, .17, .42, .1, RED, ['한식 양식 분식 김치 건어물 도소매']); s.d.line((.22 * s.W, .74 * H, .8 * s.W, .74 * H), fill=INK, width=7); add('seoul', s, .1)
s = Sign(3.5); s.r(.11, .5, .16, .26, FOREST, ['한일양식', '중식 분식']); s.t('충남상회', 'jua', (224, 92, 26), .50, .48, .42, .52, (90, 34, 16), .05); s.r(.87, .48, .17, .22, FOREST, ['도소매']); s.r(.48, .18, .3, .1, INK, ['식당재료 도소매']); s.r(.48, .80, .24, .1, INK, ['업소납품전문']); add('chungnam_m', s, .1)
s = Sign(3.5); [s.t(c, 'yeon', q, x, .48, .36, .2, (120, 144, 60), .02) for c, x, q in (('삼', .12, (40, 60, 44)), ('성', .32, NAVY), ('상', .52, RED), ('회', .70, RED))]; s.r(.89, .46, .18, .34, (214, 206, 196), ['마늘', '생강 양념', '각종 야채'], (120, 40, 40)); add('samseong', s)
s = Sign(3.5); s.board(0, 1, (246, 250, 240), .0, 1, to=(214, 236, 206)); [s.t(c, 'dh', (24, 104, 184), x, .40, .50, .2) for c, x in (('부', .14), ('흥', .35), ('집', .86))]; s.r(.61, .40, .22, .62, (250, 204, 40), round_=.12, rim=(232, 120, 40)); s.t('떡', 'dh', (206, 30, 30), .61, .40, .5, .2); s.t('맞춤떡전문  식당 돌뷔페 폐백 잔치떡', 'nan', (140, 60, 30), .5, .84, .15, .86); add('buheung', s, .8)
s = Sign(3.4); s.t('건원', 'brush', INK, .13, .46, .28, .16, turn=10); s.t('중앙물산', 'bagel', (176, 40, 34), .59, .46, .44, .66, (228, 170, 140), .03); s.r(.44, .79, .32, .12, NAVY, ['김치 중부지사']); add('mulsan', s)
s = Sign(2.9); s.t('다성상사', 'dh', INK, .40, .47, .38, .60, gap=.08); s.r(.86, .47, .22, .38, (40, 52, 128), ['종합주방기기', '주방가구', '주방기물전문']); add('daseong', s)
s = Sign(2.8); s.t('임실상회', 'dh', INK, .41, .47, .42, .64, gap=.02); s.r(.87, .34, .2, .17, RED, ['야채일절'], round_=.08); s.r(.87, .60, .2, .17, RED, ['중도매'], round_=.08); add('imsil', s)
s = Sign(2.9); s.t('창덕주방', 'myo', WHITE, .5, .48, .42, .76, (30, 72, 36), .09, fat=.01, gap=.22); add('changdeok', s)
s = Sign(5.4); s.t('충남정육점', 'dh', WHITE, .25, .47, .40, .44, (186, 44, 30), .09, gap=.12); s.t('직화손맛보쌈', 'dh', WHITE, .74, .47, .40, .46, (186, 44, 30), .09, gap=.06); s.r(.76, .80, .2, .1, NAVY, ['중구청 모범업소 선정']); s.dots(.006, .994); add('bossam', s, .25)
s = Sign(4.2, (150, 88, 44), False); [s.d.rectangle((x, 0, x + 9, H), fill=(104, 56, 26)) for x in range(0, s.W, 26)]; s.r(.5, .02, 1, .06, (52, 34, 24)); s.d.ellipse((.09 * s.W, .22 * H, .23 * s.W, .74 * H), fill=(62, 98, 138)); s.d.ellipse((.105 * s.W, .28 * H, .215 * s.W, .60 * H), fill=(236, 240, 240)); [s.d.ellipse((x * s.W - 14, .38 * H - 14, x * s.W + 14, .38 * H + 14), fill=INK) for x in (.14, .18)]; s.t('심야식당', 'jua', WHITE, .42, .50, .32, .3, raise_=True); s.t('하마', 'bagel', WHITE, .74, .46, .54, .28, raise_=True); add('hama', s, .5)
s = Sign(3.2); s.board(0, 1, (246, 244, 236)); s.t('원조', 'pen', RED, .09, .22, .2, .12, turn=12); s.t('장충동', 'dh', INK, .22, .54, .30, .28); s.o(.44, .5, .42, (244, 190, 60)); s.t('한방족발', 'brush', INK, .74, .48, .52, .46, fat=.012); s.t('도소매합니다', 'nan', RED, .24, .86, .12, .3); add('hanbang', s, .6)
s = Sign(3.0); s.board(0, 1, (32, 122, 74)); s.r(.06, .5, .08, .7, (32, 122, 74), ['도', '소', '매'], (240, 90, 60), 'sans'); s.t('중앙해물', 'bh', WHITE, .5, .5, .56, .72, INK, .05, gap=.05); s.r(.94, .5, .08, .7, (32, 122, 74), ['배', '달', '전'], (240, 90, 60), 'sans'); add('haemul', s, .2)
s = Sign(3.3); s.board(0, 1, (252, 248, 214), to=(250, 240, 170)); s.o(.09, .44, .52, (220, 120, 60), rim=(240, 236, 220)); s.t('신당동 토종왕족발', 'jua', (118, 92, 190), .58, .40, .42, .76); s.t('도소매 전문', 'nan', (120, 110, 150), .5, .82, .13, .3); add('tojong', s, .75)
s = Sign(2.4); s.board(0, 1, (222, 30, 34)); [s.t(c, 'cjk', (252, 224, 70), x, .42, .5, .2, fat=.02) for c, x in (('东', .12), ('方', .32), ('食', .70), ('品', .89))]; s.r(.51, .43, .15, .72, (252, 224, 70), ['中', '国'], (222, 30, 34), 'cjk'); s.t('동방식품  중국식품판매', 'nan', WHITE, .5, .86, .13, .7); add('dongbang', s, .85)
s = Sign(2.4); s.r(.11, .47, .16, .34, (240, 150, 34), ['건어물', '도매'], INK); s.t('이천상회', 'dh', INK, .58, .47, .44, .72, gap=.02); add('icheon', s)
s = Sign(2.3); s.t('낙원', 'yeon', (120, 40, 26), .24, .48, .36, .34); s.o(.55, .48, .56, (196, 40, 34), '닭', WHITE, 'dh'); s.t('집', 'yeon', (120, 40, 26), .80, .48, .36, .2); add('nakwon', s)
s = Sign(3.0); s.board(0, 1, (248, 190, 30), .04, .98); s.t('생선 상담소', 'nan', (60, 40, 20), .5, .16, .13, .4); s.t('제일상회', 'dh', (28, 92, 52), .5, .50, .46, .82, gap=.08); add('jeil', s, .1)
s = Sign(4.8); s.board(0, 1, (252, 226, 70), to=(248, 180, 30)); [s.t(t, 'sans', q, x, .32, .36, .3) for t, q, x in (('제일상회', NAVY, .2), ('모듬회', (30, 116, 60), .5), ('횟집', RED, .76))]; s.t('확장 내부', 'sans', (206, 50, 30), .42, .74, .34, .4); s.o(.92, .58, .56, (70, 160, 200), '鯛', WHITE, 'cjk'); add('jeil2', s, .3)
s = Sign(2.9); [s.r(.13, y, .16, .15, c, [t], round_=.03) for y, c, t in ((.30, RED, '고추장'), (.48, INK, '젓갈류'), (.66, RED, '된장'))]; s.t('신영상회', 'myo', INK, .60, .48, .42, .66, fat=.02, gap=.02); add('sinyeong', s)
s = Sign(3.2); s.r(.15, .48, .11, .48, RED, ['마늘', '고추', '참기름'], CREAM); s.t('경북상회', 'myo', (34, 62, 62), .58, .49, .43, .62, fat=.02, gap=.06); add('gyeongbuk', s)
s = Sign(3.4); s.t('대천상회', 'myo', NAVY, .5, .52, .46, .72, fat=.02, gap=.12); s.r(.5, .20, .52, .1, INK, ['중일한식전문 오뎅 건어물 일회용전문']); add('daecheon', s)
s = Sign(3.4); [s.r(.14, y, .14, .15, c, [t], round_=.03) for y, c, t in ((.30, RED, '고추'), (.48, INK, '풋고추'), (.66, OR, '마늘'))]; s.t('강원', 'myo', INK, .36, .48, .40, .22, fat=.02); s.t('고추', 'song', (196, 30, 34), .57, .48, .44, .2, fat=.02); s.t('상회', 'myo', INK, .78, .48, .40, .22, fat=.02); add('gangwon', s)
s = Sign(2.9); s.t('동해수산', 'dh', INK, .51, .48, .40, .66, gap=.03); s.r(.5, .20, .56, .1, FOREST, ['냉동수산물 문어 한치 각종해산물일절']); s.t('鱼', 'cjk', OR, .10, .48, .3, .12, fat=.02); s.t('虾', 'cjk', RED, .92, .48, .3, .12, fat=.02); add('donghae', s)
s = Sign(2.9); s.t('남품전문'.replace('남품', '납품'), 'nan', (30, 54, 34), .05, .5, .10, .3, turn=90, raise_=False); s.t('충남', 'dh', WHITE, .29, .47, .42, .36, (130, 34, 26), .1); s.t('닭', 'dh', (206, 40, 30), .58, .45, .52, .24, WHITE, .08); s.t('집', 'dh', WHITE, .81, .47, .42, .2, (130, 34, 26), .1); s.t('배달전문', 'nan', (30, 54, 34), .96, .5, .10, .3, turn=90, raise_=False); add('chungnam_d', s, .1)
s = Sign(2.7); s.board(0, 1, (244, 244, 242)); s.t('선주네', 'pen', INK, .36, .48, .66, .56, fat=.03); [s.t(t, 'nan', (60, 60, 64), .83, y, .11, .24) for t, y in (('냉면', .24), ('김치찌개', .5), ('순두부찌개', .74))]; add('seonju', s, .5)
s = Sign(3.0); s.r(.14, .47, .15, .50, (190, 36, 34), ['참기름', '마늘', '고추'], CREAM); s.t('우리상회', 'dok', (140, 34, 40), .60, .47, .54, .6, fat=.035); add('uri', s)
s = Sign(3.2); s.t('선풍상회', 'myo', NAVY, .5, .54, .46, .74, fat=.02, gap=.2); s.r(.24, .19, .24, .11, RED, ['식자재 전문'], round_=.02); s.r(.67, .19, .5, .11, RED, ['한식 일식 분식 김치 전문'], round_=.02); add('seonpung', s)
s = Sign(3.4); s.r(.09, .46, .12, .36, INK, ['외식창업', '주방컨설팅']); s.t('신흥주방', 'dh', WHITE, .5, .47, .44, .64, (170, 60, 30), .09, gap=.12); s.r(.91, .46, .12, .36, INK, ['메뉴개발', '공장직영']); add('sinheung', s, .1)
s = Sign(3.3); s.o(.12, .47, .44, (206, 40, 34), lines=['식자재'], f='nan'); s.t('형제상회', 'myo', INK, .5, .48, .46, .6, fat=.02, gap=.06); s.o(.88, .47, .44, (206, 40, 34), lines=['건어물', '도소매'], f='nan', h=.7); add('hyeongje_s', s)
s = Sign(3.3); s.t('종각', 'dh', WHITE, .30, .48, .46, .32, (180, 60, 40), .08, gap=.04); s.t('기름집', 'dh', INK, .70, .55, .34, .36); s.r(.70, .24, .34, .13, RED, ['고추 참기름 마늘']); add('jonggak', s)
s = Sign(3.4); s.r(.12, .47, .13, .44, (240, 160, 40), ['안주류', '건어물', '도매'], INK); s.t('삼광상회', 'jua', (196, 40, 36), .59, .48, .44, .68, WHITE, .06, gap=.10); add('samgwang', s)
s = Sign(3.5); s.o(.09, .47, .40, (196, 32, 36), lines=['산지직송', '활어전문'], f='nan', h=.7); s.t('부산', 'yeon', INK, .34, .48, .38, .24); s.t('회', 'yeon', RED, .52, .48, .38, .12); s.t('센터', 'yeon', INK, .69, .48, .38, .24); s.o(.91, .47, .44, (196, 32, 36), lines=['전어잔치'], f='nan'); add('hoe', s)
# ---- the west side
s = Sign(3.2); s.t('강남종합주방', 'yeon', WHITE, .5, .46, .42, .8, (36, 30, 38), .08, gap=.04); s.r(.5, .80, .3, .1, INK, ['업소용 주방기구']); add('gangnam', s)
s = Sign(3.3); s.t('중구축산', 'dh', WHITE, .5, .44, .44, .74, (150, 40, 34), .09, gap=.18); s.r(.5, .79, .62, .11, (170, 34, 30), ['국내산 암돼지 생고기 수입쇠고기 전문점']); add('junggu', s)
s = Sign(3.0); s.r(.12, .48, .18, .84, (60, 180, 160)); s.o(.12, .36, .30, (224, 170, 130)); s.d.pieslice((.06 * s.W, .52 * H, .18 * s.W, 1.1 * H), 180, 360, fill=(40, 120, 100)); s.t('호남상회', 'dh', INK, .52, .47, .40, .54, gap=.03); s.r(.90, .46, .15, .40, (36, 42, 110), ['어패류', '낙지', '새우']); add('honam', s)
s = Sign(3.2); s.t('건우토탈키친', 'myo', WHITE, .5, .48, .40, .84, (44, 36, 30), .09, fat=.012, gap=.06); add('geonu', s)
s = Sign(3.3); s.r(.16, .46, .05, .44, (170, 34, 30), ['참', '기', '름']); s.t('신용상회', 'myo', (30, 60, 46), .5, .47, .42, .52, fat=.02, gap=.1); s.r(.84, .46, .05, .44, (170, 34, 30), ['고', '추', '깨']); s.r(.5, .80, .16, .11, (170, 34, 30), ['도소매']); add('sinyong', s)
s = Sign(3.3); s.t('광진상회', 'song', (236, 230, 206), .5, .48, .42, .72, (54, 48, 36), .08, fat=.014, gap=.18); s.r(.36, .82, .3, .1, INK, ['식육배달']); add('gwangjin', s)
s = Sign(3.3); s.t('쌀\n잡곡'.split('\n')[0], 'nan', INK, .08, .38, .16, .1); s.t('김치', 'nan', INK, .08, .62, .16, .1); s.t('해인유통', 'jua', (200, 40, 34), .5, .47, .44, .64, (246, 220, 170), .05, gap=.06); s.t('냉동', 'nan', INK, .92, .38, .16, .1); s.t('계란', 'nan', INK, .92, .62, .16, .1); s.r(.5, .19, .34, .1, INK, ['도매 소매 배달']); s.r(.4, .82, .2, .1, INK, ['식자재전문']); add('haein_u', s)
s = Sign(3.4); s.t('해인상회', 'jua', (190, 44, 36), .44, .47, .44, .58, (120, 30, 24), .02, gap=.04); s.r(.86, .47, .2, .34, LIME, ['식당납품', '도소매'], INK); s.r(.42, .82, .4, .1, MAROON, ['태백고추 김치 반찬류']); add('haein', s)
s = Sign(5.2); s.board(0, 1, (126, 196, 40), to=(150, 206, 50)); s.o(.09, .46, .66, (236, 196, 160)); s.t('기호네', 'brush', INK, .29, .52, .56, .26, fat=.02); s.t('곱창', 'dok', (206, 26, 30), .30, .2, .24, .2, WHITE, .06, fat=.02); s.o(.49, .5, .6, (206, 30, 34)); [s.o(.49 + math.cos(i) * .022, .5 + math.sin(i) * .17, .1, (250, 246, 240)) for i in range(6)]; s.t('연탄구이전문', 'sans', INK, .76, .40, .40, .42, (246, 226, 60), .06); s.t('야채곱창 구이곱창 본점', 'nan', WHITE, .76, .80, .16, .36); s.dots(.004, .996); add('giho', s, .85)
s = Sign(3.3); s.t('미성상회', 'jua', (206, 48, 36), .5, .49, .44, .74, (246, 214, 160), .05, gap=.12); s.r(.5, .20, .72, .1, (190, 40, 34), ['순대부속 고추가루 마늘 참기름 전문점']); s.r(.38, .80, .24, .1, INK, ['신속배달']); add('miseong', s)
s = Sign(3.2); s.t('우리농수산', 'dh', (34, 62, 34), .5, .48, .42, .76, WHITE, .05); add('nongsusan', s, 0, True)
s = Sign(3.3); s.board(0, 1, (240, 238, 226), .0, 1); s.r(.5, .90, 1, .16, (28, 78, 52), ['황제파닭  포장 배달']); [s.t(c, 'cjk', INK, x, .42, .50, .2, fat=.02) for c, x in (('皇', .11), ('帝', .28))]; s.o(.49, .42, .62, (150, 90, 40), '鷄', GOLD, 'cjk', (110, 60, 26)); s.t('파', 'brush', (30, 96, 60), .70, .42, .50, .2, fat=.02); s.t('닭', 'brush', RED, .87, .42, .54, .2, fat=.02); add('hwangje', s, .3)
s = Sign(3.4); s.t('계림', 'yeon', (44, 40, 40), .22, .48, .38, .28); s.o(.50, .48, .62, (190, 36, 36), '닭', WHITE, 'dh', (236, 214, 200)); s.t('상회', 'yeon', (44, 40, 40), .78, .48, .38, .28); s.r(.4, .84, .18, .1, MAROON, ['도소매']); add('gyerim', s)
s = Sign(3.4); s.t('현대유통', 'dh', (36, 44, 100), .5, .48, .48, .74, gap=.04); s.r(.3, .19, .3, .1, RED, ['식자재 납품전문'], round_=.02); add('hyeondae', s)
s = Sign(3.4); s.t('상민수산', 'song', (52, 60, 30), .5, .46, .44, .8, fat=.02, gap=.32); s.r(.5, .80, .26, .11, MAROON, ['생선도소매']); add('sangmin', s)
s = Sign(3.6); s.r(.11, .5, .17, .72, (24, 96, 190), ['수제화', '전문'], WHITE, 'sans', round_=.06); s.t('중앙신발', 'dh', (252, 252, 250), .53, .5, .60, .62, (60, 70, 80), .03, gap=.08); s.r(.93, .5, .12, .72, (24, 96, 190), ['주방용', '장화', '안전화'], WHITE, 'sans', round_=.06); add('sinbal', s, .8)
s = Sign(3.4); s.r(.11, .47, .16, .34, (240, 160, 40), ['식당재료', '분식 중식'], INK); s.t('대성상회', 'jua', (196, 56, 26), .5, .47, .46, .54, (54, 24, 18), .06, gap=.03); s.r(.88, .47, .16, .34, (240, 160, 40), ['김치전문'], INK); add('daeseong', s)
s = Sign(3.4); s.board(0, 1, (240, 158, 22), .0, 1); [s.t(c, 'cjk', (176, 30, 24), x, .44, .58, .2, fat=.03) for c, x in (('金', .2), ('百', .5), ('萬', .8))]; add('geumbaekman', s, .1)
s = Sign(3.2); s.t('일광상회', 'myo', (150, 36, 36), .5, .48, .42, .7, WHITE, .05, fat=.014, gap=.08); add('ilgwang', s, 0, True)
s = Sign(4.4); s.r(.07, .45, .12, .50, INK, ['김'], WHITE, 'sans'); s.t('건어물', 'sans', NAVY, .38, .45, .46, .40, (222, 210, 60), .05, gap=.03); s.t('마산', 'sans', OR, .74, .45, .46, .26, (222, 210, 60), .05, gap=.03); s.r(.42, .82, .5, .14, INK, ['즉석 구이김 전문']); add('masan', s)
s = Sign(3.6); s.board(0, 1, (218, 26, 32)); s.o(.09, .42, .5, (252, 240, 200), '鸭', (230, 140, 30), 'cjk'); [s.t(c, 'cjk', WHITE, .27 + i * .205, .42, .54, .2, fat=.02) for i, c in enumerate('香溢鸭脖')]; s.t('향이음식점', 'nan', WHITE, .5, .86, .14, .4); s.dots(.008, .992); add('hyangi', s, .85)
s = Sign(3.4); s.r(.10, .47, .08, .28, (220, 214, 200), ['쌀'], MAROON); s.r(.22, .47, .11, .36, (228, 140, 40), ['쌀', '당면', '소금'], INK); s.t('금성유통', 'myo', WHITE, .54, .47, .44, .50, (150, 40, 34), .09, fat=.012, gap=.03); s.r(.86, .47, .11, .36, (228, 140, 40), ['밀가루', '설탕', '식용유'], INK); add('geumseong', s)
s = Sign(3.5); s.t('舞', 'cjk', INK, .15, .44, .5, .16); s.r(.15, .80, .2, .11, INK, ['여성의류전문점']); s.t('누네띠네', 'pen', (56, 40, 60), .60, .48, .56, .6, (206, 196, 200), .04, fat=.04, gap=.04); add('nune', s)
s = Sign(3.4); s.t('순희네야채', 'jua', (36, 92, 40), .5, .48, .44, .76, WHITE, .05); add('sunhui', s, 0, True)
s = Sign(3.6); s.board(0, 1, (222, 34, 28)); [s.o(x, .5, 1.3, (246, 226, 206)) for x in (-.03, 1.03)]; s.t('중국식품판매', 'nan', WHITE, .4, .14, .12, .3); [s.t(c, 'cjk', WHITE, .2 + i * .2, .52, .50, .2, fat=.025, skew=.12) for i, c in enumerate('故鄕食品')]; s.t('고향식품', 'nan', WHITE, .62, .87, .12, .3); add('gohyang', s, .85)
s = Sign(4.4); s.board(0, 1, (58, 78, 46), .06, .96, (90, 106, 60)); s.r(.09, .5, .16, .82, (104, 92, 70)); [s.o(.045 + i * .045, .4 + .2 * (i % 2), .26, (236, 224, 200)) for i in range(3)]; s.t('제일농수산', 'myo', (232, 232, 214), .50, .5, .40, .52, fat=.014, gap=.06); s.t('유통', 'myo', (232, 96, 70), .87, .5, .40, .2, fat=.014); add('jeilnong', s)
s = Sign(3.4); s.o(.12, .47, .46, LIME, '五', (190, 44, 30), 'cjk', (190, 44, 30)); s.t('오성유통', 'dh', (52, 34, 26), .60, .48, .50, .68, gap=.01); s.r(.55, .19, .46, .1, INK, ['식당 가든 매점 도소매']); add('oseong', s)
s = Sign(2.8); [s.t(c, 'sans', q, x, .46, .50, .3, WHITE, .05) for c, x, q in (('빵', .22, RED), ('고', .50, (36, 60, 150)), ('을', .78, (90, 124, 160)))]; s.r(.5, .82, .5, .12, INK, ['즉석빵 도소매']); add('bbanggo', s)
s = Sign(3.4); s.board(0, 1, (246, 248, 250), .0, 1); s.r(.5, .06, 1, .16, (30, 150, 90), ['우리집 꽃돼지 한근 전문점']); s.r(.5, .90, 1, .2, (24, 64, 170), ['수입소고기 도소매']); s.t('충남', 'sans', (24, 64, 180), .24, .47, .46, .34, gap=.06); s.t('정육점', 'sans', (214, 30, 34), .68, .47, .46, .5, gap=.06); add('chungnam_j', s, .85)
s = Sign(2.7); s.t('공주상회', 'song', (30, 58, 36), .36, .47, .40, .6, fat=.02); s.r(.82, .46, .30, .30, (44, 34, 30), ['호두 잣 건과 오징어', '아몬드 땅콩 북어'], CREAM); add('gongju', s)
s = Sign(2.6); s.board(0, 1, (206, 52, 84)); s.t('샤방샤방', 'dok', (176, 226, 90), .5, .44, .56, .86, (30, 90, 50), .06, fat=.02, gap=.06); add('syabang', s)
s = Sign(2.3); s.o(.24, .48, .84, (150, 70, 140), '꽃', (246, 200, 226), 'pen', (236, 230, 236)); s.t('닭', 'jua', (196, 40, 40), .56, .48, .38, .2, WHITE, .06); s.t('집', 'jua', (196, 40, 40), .78, .48, .38, .2, WHITE, .06); add('dakjip', s)
s = Sign(2.6); s.board(0, 1, (30, 116, 66), .02, .98); s.o(.44, .48, .66, (206, 36, 40), '꽃', WHITE, 'dh'); s.t('플라워', 'jua', (246, 150, 40), .78, .5, .44, .38); s.t('전국 꽃배달', 'nan', WHITE, .16, .26, .12, .28); s.t('화환 화분', 'nan', WHITE, .16, .66, .12, .26); add('flower', s, .1)
s = Sign(2.7); s.o(.16, .46, .40, (60, 90, 120), '', rim=(200, 206, 210)); s.t('차돌상회', 'yeon', INK, .62, .47, .42, .66, fat=.012); add('chadol', s)
s = Sign(3.6); s.t('대성수입의류', 'jua', (44, 24, 36), .5, .46, .44, .84, WHITE, .1, gap=.05); s.r(.5, .82, .4, .1, OR, ['각종 수입의류 도소매']); add('daeseong_u', s, .1)
s = Sign(3.6); s.d.polygon([(.13 * s.W + a * 92, .47 * H + b * 92) for a, b in ((0, -1), (1, 0), (0, 1), (-1, 0))], fill=(240, 236, 220), outline=(110, 90, 50)); s.t('건어물', 'nan', MAROON, .13, .47, .12, .09, raise_=False); s.t('대창상회', 'dh', INK, .56, .48, .46, .66, gap=.03); add('daechang', s)
s = Sign(5.6); s.board(0, 1, (240, 178, 28), .0, 1); [s.t(t, 'sans', (190, 40, 26), x, y, .30, .16) for t, x, y in (('반찬', .10, .30), ('젓갈', .10, .64), ('절임', .90, .30), ('김치', .90, .64))]; s.t('중앙시장 직영점', 'nan', INK, .5, .13, .12, .3); s.t('텃골푸드', 'song', (34, 88, 56), .5, .50, .54, .56, WHITE, .05, True, .02, .06); s.r(.5, .92, 1, .13, (150, 30, 26), ['즉석반찬 김치일절 반찬 전문점 중도매인 상담환영'], CREAM); add('teotgol', s, .2)
s = Sign(3.6); s.t('서리네', 'jua', (240, 234, 220), .19, .48, .26, .3, (70, 40, 26), .1); s.t('야', 'bagel', INK, .45, .47, .46, .2); s.t('채', 'bagel', INK, .65, .47, .46, .2); s.t('고급야채', 'nan', (40, 60, 34), .87, .44, .14, .2); add('seori', s)
s = Sign(3.2); s.board(0, 1, (250, 206, 40), .0, 1); s.t('함평집', 'sans', (176, 30, 34), .5, .38, .46, .6, gap=.1); s.t('광어 도다리 우럭 전어무침 포장판매', 'nan', INK, .5, .80, .16, .86); add('hampyeong', s, .1, True)
s = Sign(2.8); s.t('해남식당', 'yeon', (34, 40, 90), .5, .47, .44, .76, WHITE, .05, gap=.04); add('haenam', s, 0, True)
s = Sign(3.7); [s.t(t, 'yeon', q, x, .45, .34, .3, (54, 40, 34), .03) for t, x, q in (('부산', .20, (228, 70, 50)), ('오륙도', .47, (60, 100, 220)), ('어묵', .75, (250, 206, 50)))]; s.r(.5, .78, .64, .1, (170, 40, 34), ['어묵 식자재 도소매 신당영업소']); add('oryukdo', s, .5)
s = Sign(3.7); [s.t(c, 'dh', q, x, .44, .46, .2, (30, 34, 40), .04) for c, x, q in (('이', .20, (60, 110, 240)), ('가', .39, (60, 110, 240)), ('유', .60, (40, 200, 110)), ('통', .79, (40, 200, 110)))]; s.r(.5, .80, .5, .1, (170, 40, 34), ['식자재 야채 도소매']); add('iga', s, .5)
s = Sign(3.5); s.t('삼영정육식당', 'jua', WHITE, .5, .47, .42, .78, (170, 60, 40), .09); add('samyeong_s', s, .1)
s = Sign(3.6); s.o(.12, .44, .36, (170, 34, 30)); [s.o(x, .30, .13, (170, 34, 30)) for x in (.09, .15)]; s.t('삼영정육점', 'jua', WHITE, .57, .47, .44, .72, (170, 60, 40), .09, gap=.03); add('samyeong', s, .1)
s = Sign(4.2); s.board(0, 1, (246, 242, 236)); [s.d.polygon([(0, .66 * H), (.25 * s.W, .60 * H), (.6 * s.W, .74 * H), (s.W, .80 * H), (s.W, H), (0, H)], fill=(200, 34, 52)) for _ in '1']; s.r(.13, .36, .13, .60, (246, 242, 236), ['庚林', '人屋'], (200, 34, 52), 'cjk', (200, 34, 52), .06); s.t('옥경이네건생선', 'brush', INK, .56, .42, .50, .66, fat=.02); s.t('100% 국산 생선만을 취급합니다', 'nan', INK, .5, .12, .12, .5); s.t('원산지 목포', 'nan', WHITE, .12, .86, .15, .2); s.t('민어 장대 서대 간재미 우럭 조기 갑오징어', 'nan', WHITE, .62, .88, .14, .62); add('okgyeong', s, .75)
s = Sign(3.0); s.o(.14, .50, .34, (244, 226, 190)); s.o(.14, .30, .16, (70, 140, 50)); s.t('푸른', 'jua', (246, 240, 220), .38, .47, .32, .26, (40, 60, 30), .08); s.t('야채', 'jua', (240, 150, 40), .70, .47, .44, .3, (54, 40, 20), .06); add('pureun', s)
s = Sign(4.0); s.board(0, 1, (240, 246, 250), .0, 1); s.t('홍두깨', 'brush', INK, .19, .34, .42, .28, fat=.02); s.o(.45, .52, .78, (196, 30, 34), '손', WHITE, 'brush'); s.t('칼국수', 'brush', INK, .77, .50, .62, .40, fat=.02); s.o(.18, .78, .26, (70, 90, 120), rim=(230, 230, 220)); add('hongdukkae', s, .85)
s = Sign(3.0); s.t('즉석', 'jua', (140, 40, 30), .30, .47, .38, .26, (222, 200, 150), .04); s.t('두부', 'jua', (110, 50, 30), .62, .47, .38, .26, (222, 200, 150), .04); s.r(.88, .47, .16, .30, (170, 34, 30), ['순두부', '콩비지']); add('dubu', s)
s = Sign(3.6); s.r(.11, .47, .13, .40, (196, 44, 34), ['진'], CREAM, 'brush'); s.t('진흥상회', 'song', (44, 34, 30), .50, .47, .42, .52, fat=.02, gap=.05); s.o(.88, .47, .40, (196, 44, 34), rim=(220, 210, 190)); add('jinheung', s)
s = Sign(5.6); s.board(0, 1, (178, 34, 38)); s.t('일등', 'song', (90, 190, 90), .08, .46, .36, .1, INK, .05, True, fat=.02); s.t('중앙곱창', 'myo', (246, 238, 214), .55, .48, .58, .78, (60, 20, 14), .04, True, .02, .16); add('gopchang', s, .1)
s = Sign(4.0); s.board(0, 1, (170, 40, 46)); s.t('부부', 'jua', WHITE, .20, .42, .46, .28); s.o(.45, .44, .66, (244, 170, 40), '떡', (150, 30, 30), 'dh'); s.t('방앗간', 'jua', WHITE, .76, .42, .42, .4); s.t('떡 전문  맞춤떡 고추 참기름', 'nan', (250, 220, 190), .5, .85, .15, .6); add('bubu', s, .2)
s = Sign(3.0); s.board(0, 1, (190, 44, 54)); [s.t(c, 'cjk', (246, 226, 214), .17 + i * .22, .48, .50, .2, fat=.01) for i, c in enumerate('中华小菜')]; add('zhonghua', s, .1)
s = Sign(4.4); s.t('제일정육점', 'dh', WHITE, .5, .45, .48, .74, (90, 44, 26), .09, gap=.04); s.r(.5, .82, .24, .11, (170, 34, 30), ['한우전문']); add('jeiljeong', s, .1)
s = Sign(3.6); s.board(0, 1, (30, 98, 186)); s.t('SINCE 1987', 'nan', WHITE, .5, .16, .15, .4); s.t('황금막국수', 'sans', (250, 220, 50), .5, .48, .36, .84); s.t('황금왕족발', 'sans', WHITE, .5, .82, .24, .7); add('makguksu', s, .85)
s = Sign(3.6); s.board(0, 1, (206, 26, 30), rim=(250, 210, 60)); s.t('황금', 'sans', WHITE, .15, .5, .40, .24); s.o(.45, .5, .84, (252, 200, 30), '왕', (206, 26, 30), 'sans'); s.t('족발', 'sans', (252, 232, 100), .78, .5, .54, .36); add('wangjok', s, .85)
# ---- bare panels, and the plates over the side streets: a red field with a raised number, a white board with what is sold there (as in 2025)
add('bare1', Sign(3.3))
for n, a, b in (('01', '의류전문', ''), ('02', '미곡부', ''), ('03', '닭부산물', '해산물'), ('04', '가구부', ''), ('05', '축산 닭', '순대 곱창'), ('06', '', ''), ('07', '돼지부산물', '순대 곱창'), ('08', '', ''), ('09', '곱창', ''), ('10', '', ''), ('11', '청과도매시장', ''), ('12', '', ''), ('13', '', ''), ('14', '', ''), ('15', '식자재', '야채'), ('16', '', '')):
    w = 3.2 if a else 1.6; s = Sign(w, (232, 228, 214), False); q = .36 if a else 1; s.r(q / 2, .5, q, 1, (186, 34, 38) if int(n) % 2 else (112, 26, 36)); s.t(n, 'sans', (244, 240, 230), q / 2, .5, .62, q * .7, raise_=True)
    for i, l in enumerate([l for l in (a, b) if l]): s.t(l, 'dh', (40, 44, 66), .68, (.29, .71)[i] if b else .5, .32 if b else .46, .58)
    add('a' + n, s)

# sixteen rows of 64 px a sheet: the longest first, each into the emptiest row, then every row is drawn as wide as the sheet allows
OUT = 64; place, rows = {}, [[0, []] for _ in range(48)]
for n in sorted(order, key=lambda n: -out[n][0].w): r = min(rows, key=lambda r: r[0]); r[0] += out[n][0].w; r[1].append(n)
for k, (w, l) in enumerate(rows):
    q = min(170, 1024 / w); x = 0
    for n in l: v = int(out[n][0].w * q); place[n] = (k // 16, x, k % 16 * OUT, v); x += v
print('pixels a metre', round(min(1024 / w for w, _ in rows)), 'to', round(min(170, max(1024 / w for w, _ in rows))))
sheets = [Image.new('RGB', (1024, 1024), (128, 128, 126)) for _ in range(3)]
for n, (i, x, y, w) in place.items(): sheets[i].paste(worn(out[n][0].im, zlib.crc32(n.encode()), .3 if out[n][1] > .4 else .65).resize((w, OUT), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 45, 2)), (x, y))
for i, im in enumerate(sheets):
    im.save(f'{here}/jungang-front{i + 1}.webp', quality=84, method=6)
    open(f'{here}/jungang-front{i + 1}.js', 'w').write('// Signs over the shops of Seoul Jungang market, drawn by scripts/markets/jungang-fronts.py (read it for the sources). px: left, top, width, height in the picture; lit: how much of a light box it is.\nexport default {\n' + ''.join(f"  f_{n}: {{ px: [{x}, {y}, {w}, {OUT}], w: {out[n][0].w:g}, d: .66, lit: {out[n][1]:g}, view: 'front' }},\n" for n, (k, x, y, w) in place.items() if k == i) + '};\n')
print(len(order), 'signs')
