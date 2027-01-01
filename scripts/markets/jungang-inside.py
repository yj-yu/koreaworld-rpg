# Packs what stands below the signs of Seoul Jungang market into public/markets/sheets/jungang-inside: five shop insides (renders of jungang-goods.py: store, kitchen, diner,
#   butcher, grocer), four stacks of goods (piles), and small things drawn here: rolled shutters with a stripe, an outdoor unit, house number plates, cloth strips with the goods, a calendar, a clock.
#   Seen by eye in the road view inside the market (March 2013); nothing of a photograph is in it. Numbers of the houses other than 32, 34 and 42 are estimated (추정).
#   python3 scripts/markets/jungang-inside.py RENDERS FONTDIR      (pip install pillow numpy)
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
src, fonts = sys.argv[1:3]; here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/markets/sheets'); G = np.random.default_rng(8); K = 4
sheet = Image.new('RGB', (1024, 1024), (120, 120, 118)); out = {}
font = lambda n, s: ImageFont.truetype(f'{fonts}/{n}.ttf', s)
def put(name, im, x, y, w, h, W, D): sheet.paste(im.convert('RGB').resize((w, h), Image.LANCZOS), (x, y)); out[name] = (x, y, w, h, W, D)
def text(d, x, y, s, f, size, col, wide=None):
    q = font(f, size)
    while wide and d.textlength(s, q) > wide: size -= 2; q = font(f, size)
    d.text((x, y), s, col, q, anchor='mm')
pic = lambda n: Image.open(f'{src}/{n}.png').convert('RGB').filter(ImageFilter.UnsharpMask(1, 60, 2))
for i, n in enumerate(('store', 'kitchen')): put('in_' + n, pic(n), i * 512, 0, 512, 384, 3.2, 2.4)
for i, n in enumerate(('diner', 'butcher', 'grocer')): put('in_' + n, pic(n), i * 341, 384, 341, 256, 3.2, 2.4)
for n in [k for k in out]: x, y, w, h, W, D = out[n]; out[n + '_m'] = (x + w - 3, y, 6 - w, h, W, D)   # the same seen in a mirror, so that two neighbours differ
sheet.paste(pic('piles').resize((1024, 128), Image.LANCZOS), (0, 640)); out.update({n: (i * 256, 640, 256, 128, 1.2, .6) for i, n in enumerate(('boxes', 'eggs', 'packs', 'cartons'))})
# roll-down shutters: cream slats of 7 cm, a stripe at a third from above, rain marks, dents and a rusty foot
def shutter(col, seed):
    g = np.random.default_rng(seed); w, h = 1024, 640; y = np.arange(h) / h * 2.4; s = (y % .072) / .072; a = np.where(s < .16, .55, .84 + .2 * np.sin(s * np.pi)); im = np.ones((h, w, 3)) * a[:, None, None] * np.array([206, 204, 192.])
    band = (y > .62) & (y < .86); im[band] = a[band][:, None, None] * np.array(col, float); fine = (y > .92) & (y < .97); im[fine] = a[fine][:, None, None] * np.array(col, float)
    k = Image.fromarray((g.random((10, 90)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC); im *= (.86 + .2 * np.asarray(k)[..., None] / 255); low = np.clip((y - 1.9) / .5, 0, 1)[:, None, None]; im = im * (1 - low * .35) + np.array([112, 88, 62.]) * low * .3
    q = Image.fromarray(np.clip(im, 0, 255).astype('uint8')); d = ImageDraw.Draw(q); d.rectangle((0, h - 26, w, h), fill=(96, 98, 98)); d.rectangle((w * .46, h - 60, w * .54, h - 40), fill=(60, 60, 60)); [d.rectangle((x, 0, x + 6, h), fill=(120, 122, 120)) for x in (0, w - 6)]
    return q.filter(ImageFilter.GaussianBlur(.8))
put('shutR', shutter((178, 40, 44), 1), 0, 768, 256, 160, 3.2, 2.4); put('shutB', shutter((44, 74, 138), 2), 256, 768, 256, 160, 3.2, 2.4)
# outdoor unit of an air conditioner
a = Image.new('RGB', (512, 400), (214, 212, 200)); d = ImageDraw.Draw(a); d.rectangle((6, 6, 505, 393), outline=(150, 148, 138), width=6); d.ellipse((40, 40, 360, 360), fill=(44, 46, 46)); [d.ellipse((200 - r, 200 - r, 200 + r, 200 + r), outline=(168, 168, 160), width=4) for r in range(24, 160, 17)]; [d.line((200, 200, 200 + 158 * np.cos(t), 200 + 158 * np.sin(t)), fill=(168, 168, 160), width=5) for t in np.arange(0, 6.28, .785)]
[d.line((390, 50 + i * 16, 490, 50 + i * 16), fill=(150, 148, 138), width=5) for i in range(12)]; d.rectangle((390, 300, 480, 350), fill=(238, 236, 228)); put('ac', a, 512, 768, 128, 100, .8, .6)
# house number plates: dark blue, a small line with the street, the number
for i, n in enumerate((42, 38, 34, 32, 26, 41, 37, 33, 29, 23)):
    a = Image.new('RGB', (48 * K, 52 * K), (24, 40, 92)); d = ImageDraw.Draw(a); d.rectangle((4, 4, 48 * K - 5, 52 * K - 5), outline=(210, 214, 224), width=5); text(d, 24 * K, 14 * K, '퇴계로83길', 'GothicA1-Bold', 9 * K, (240, 242, 248), 40 * K); text(d, 24 * K, 34 * K, str(n), 'GothicA1-Black', 24 * K, (250, 250, 250)); put(f'no{i}', a, 640 + i % 8 * 48, 768 + i // 8 * 52, 48, 52, .3, .33)
# a calendar, a clock, a poster with prices
a = Image.new('RGB', (48 * K, 64 * K), (246, 244, 236)); d = ImageDraw.Draw(a); text(d, 24 * K, 10 * K, '12', 'GothicA1-Black', 16 * K, (180, 34, 34)); [text(d, (6 + c * 6) * K, (24 + r * 8) * K, str(r * 7 + c + 1), 'GothicA1-Black', 6 * K, (190, 40, 40) if c == 5 else (40, 42, 50)) for r in range(5) for c in range(7) if r * 7 + c < 31]; put('cal', a, 736, 820, 48, 64, .4, .54)
a = Image.new('RGB', (48 * K, 48 * K), (222, 220, 210)); d = ImageDraw.Draw(a); d.ellipse((6, 6, 48 * K - 7, 48 * K - 7), fill=(250, 250, 246), outline=(40, 42, 44), width=14); [d.line((96 + 66 * np.cos(t), 96 + 66 * np.sin(t), 96 + 76 * np.cos(t), 96 + 76 * np.sin(t)), fill=(30, 30, 30), width=5) for t in np.arange(0, 6.28, .5236)]; d.line((96, 96, 96, 40), fill=(20, 20, 20), width=7); d.line((96, 96, 132, 116), fill=(20, 20, 20), width=9); put('clock', a, 784, 820, 48, 48, .32, .32)
for i, (bg, L) in enumerate((((238, 234, 220), ('배달', '환영')), ((244, 206, 52), ('도매', '소매')), ((196, 40, 40), ('택배', '됩니다')), ((240, 238, 230), ('신용카드', '받습니다')))):
    a = Image.new('RGB', (48 * K, 64 * K), bg); d = ImageDraw.Draw(a); c = (250, 246, 232) if i == 2 else [(190, 34, 34), (28, 44, 104), 0, (30, 60, 120)][i]; [text(d, 24 * K, (20 + k * 24) * K, t, 'DoHyeon-Regular' if i % 2 else 'NanumBrushScript-Regular', 24 * K, c, 42 * K) for k, t in enumerate(L)]; put(f'po{i}', a, 832 + i * 48, 820, 48, 64, .4, .53)
# cloth strips under the band: the yellow one hangs at 충남수산 in the road view; the goods on the blue and the white one are estimated
def strip(name, x, y, bg, col, line, small, sc, foot):
    a = Image.new('RGB', (512 * K, 48 * K), bg); d = ImageDraw.Draw(a); d.rectangle((0, 42 * K, 512 * K, 48 * K), fill=foot); text(d, 256 * K, 16 * K, line, 'DoHyeon-Regular', 25 * K, col, 480 * K); text(d, 256 * K, 34 * K, small, 'GothicA1-Bold', 12 * K, sc, 470 * K)
    k = np.asarray(Image.fromarray((G.random((3, 40)) * 255).astype('uint8')).resize(a.size, Image.BICUBIC))[..., None] / 255; put(name, Image.fromarray((np.asarray(a) * (.84 + .16 * k)).astype('uint8')), x, y, 512, 48, 3.4, .42)
strip('clothY', 0, 928, (238, 206, 60), (176, 34, 30), '꽃게(절단꽃게) 냉동실에 있습니다', '모든 냉동 수산물 도매 소매', (40, 40, 60), (238, 206, 60)); strip('clothB', 0, 976, (112, 178, 214), (24, 44, 104), '멸치  김  미역  다시마  북어  참깨  고춧가루', '식당 재료 도매 소매   시내 배달', (24, 44, 104), (238, 210, 60))
strip('clothW', 512, 928, (238, 236, 228), (28, 96, 52), '배추  무  대파  양파  마늘  생강  고추', '산지 직송   매일 새벽 들어옵니다', (170, 40, 36), (52, 128, 66)); strip('clothR', 512, 976, (196, 44, 40), (252, 244, 220), '생닭  오리  닭발  계란  도매 소매', '식당 단체 주문 받습니다', (252, 226, 110), (240, 200, 60))
sheet.save(f'{here}/jungang-inside.webp', quality=88, method=6)
open(f'{here}/jungang-inside.js', 'w').write('// Shop insides, shutters, number plates and cloth strips of Seoul Jungang market. Written by scripts/markets/jungang-inside.py; no photograph is in them.\nexport default {\n' + ''.join("  %s: { px: [%d, %d, %d, %d], w: %g, d: %g, view: 'front' },\n" % ((n,) + v) for n, v in out.items()) + '};\n')
