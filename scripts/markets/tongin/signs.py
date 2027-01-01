"""The boards of Tongin Market as they hang there: read one by one from the road view inside the market (Kakao Map, 5 and 6 November 2013, looked at,
nothing stored). Names, small lines, colours, where the words stand on the sheet and how they are lettered follow the real board. Telephone numbers
carry the exchange 000, which nobody has. Portraits and company marks are left out. Everything is drawn here with open fonts."""
import os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
SKY, OCHRE, ORANGE, LIME, GREEN, GREY, CREAM, WHITE, NAVY, PINK, YELLOW, BLUE, RED, STRAW = (
    '#8cc4da', '#e2a936', '#e08a26', '#93bf3a', '#3d9a45', '#b4b2ae', '#e2ddcf', '#e9e9ea', '#22307a', '#cf7a72', '#efc22a', '#3f9fd0', '#b8151c', '#e2dc9e')
# One board: colour, then what stands on it. sq: the squares at the left end. rib: a sheet pressed in waves (the north row).
# words: (text, from, to, middle, height, lettering, colours). from, to: share of the length; middle, height: share of the height.
def B(bg, *words, sq=1, rib=0, bg2=None, **k): return dict(bg=bg, bg2=bg2, words=words, sq=sq, rib=rib, **k)
def N(bg, name, a, b, ink, top=None, ta=.26, tel=1, sq=1, h=.46, y=.53, **k):          # north: pressed sheet, straight letters shaded from one red (blue, green) to the next
    w = [(name, a, b, y, h, 'shade', ink)]; top and w.append((top, ta, 0, .12, .115, 'line', '#26303a')); tel and w.append(('000.' + str(1000 + sum(map(ord, name)) * 37 % 9000), -.97, 0, .89, .115, 'line', '#22262c')); return B(bg, *w, sq=sq, rib=1, **k)
def S(bg, name, a, b, top=None, ta=.22, tel=1, sq=1, h=.44, y=.52, ink='ink', **k):          # south: flat sheet, brush letters in dark grey with a pale edge
    w = [(name, a, b, y, h, 'brush', ink)]; top and w.append((top, ta, 0, .15, .125, 'line', '#4a3a26' if bg != BLUE else '#12324a')); tel and w.append(('000.' + str(1000 + sum(map(ord, name)) * 37 % 9000), -.975, 0, .88, .11, 'line', '#33302c')); return B(bg, *w, sq=sq, **k)
R_, B_, G_ = 'red', 'blue', 'green'
TILES, MOSAIC = 'tiles', 'mosaic'
# shop (by its first x and side): the boards over it from its left end to its right end as one looks at them, each with its share of the length
SIGNS = {
    ('N', -631): [(1, N(SKY, '효자지하생선', .30, .88, B_, '생선.활어회전문', .22))],
    ('N', -636.2): [(1, B('#d9806a', ('코끼리 순두부', .60, .95, .52, .34, 'pen', '#5a231c'), sq=0))],
    ('N', -641.2): [(1, N(PINK, '김치마을', .34, .88, R_))],
    ('N', -645.2): [(1, N(ORANGE, '효자생선', .36, .95, R_))],
    ('N', -647.8): [(1, N(GREY, '그릇혼수용품도소매', .19, .93, R_))],
    ('N', -652): [(.37, B(GREY, sq=0, rib=1)), (.63, N(LIME, '우리상회', .24, .87, G_, '계란.밤.1회용기.잡화'))],
    ('N', -656.9): [(1, N(LIME, '시골반찬', .28, .85, G_, '정성이담긴 별미의집', .23))],
    ('N', -662): [(1, N(GREY, '우리신발상회', .33, .88, R_, '운동화.숙녀화.아동화', .23))],
    ('N', -667.6): [(1, N(GREY, '이조식당', .37, .80, R_, '가정식백반', .24))],
    ('N', -672.4): [(1, N(OCHRE, '효자김밥', .30, .86, R_, '단체주문환영', .28))],
    ('N', -676.4): [(1, N(SKY, '소문난김구이집', .28, .92, B_))],
    ('N', -680.4): [(1, N(GREY, '신일참기름', .28, .90, R_))],
    ('N', -683.2): [(1, N(OCHRE, '특산물웰빙', .22, .87, R_, '양봉꿀.인삼', .20))],
    ('N', -686.2): [(1, B('#27307c', ('알', .04, .11, .30, .30, 'plain', '#e8e8ec'), ('뜰', .04, .11, .70, .30, 'plain', '#e8e8ec'), ('옷수선 전문점', .155, .91, .53, .52, 'plain', '#efeff2'), ('양장.양복.명품수선', .155, 0, .13, .14, 'plain', '#dcdce6'), ('000.5435', -.93, 0, .90, .115, 'line', '#c8c8d8'), sq=0))],
    ('N', -690): [(1, B('#1d4f7e', ('현대식품', .04, .95, .40, .60, 'plain', '#ececee'), ('000-9291  000-0000-9291', .04, .97, .86, .19, 'plain', '#ececee'), sq=0))],
    ('N', -694): [(.36, B('#eceae6', sq=0, edge='#b8382e')), (.64, B(GREY, rib=1))],
    ('N', -713.2): [(1, N(GREY, '아저씨네 옷수선', .23, .97, R_, tel=1, h=.52, y=.5))],
    ('N', -717): [(1, N(GREY, '도궁미용실', .36, .96, R_))],
    ('N', -719.4): [(1, B(GREY, ('손맛김밥', .39, .74, .42, .38, 'pen', '#b8262a'), ('000-8389', .51, .73, .80, .17, 'pen', '#22262c'), rib=1))],
    ('N', -723.6): [(1, B(RED, ('샬롬백양', .06, .94, .5, .62, 'plain', '#efe6c4'), sq=0, ends='#e4dccb'))],
    ('N', -729.2): [(1, B('#f3b820', ('이레', .055, .13, .78, .20, 'pen', '#2a1d14'), ('해물', .20, .40, .50, .62, 'fat', ('#4a8ed8', '#ffffff')), ('칼국수', .42, .77, .52, .80, 'fat', ('#cf2a1c', '#3a1410')), sq=0, bands='#f7d765', plate=('glass-noodle', .92, .52, .62)))],
    ('N', -734.6): [(1, N(SKY, '도영이네 생선집', .27, .89, B_, '회전문', .24))],
    ('N', -738): [(1, N(SKY, '효자해물집', .30, .89, B_, '각종해물', .28))],
    ('N', -740.8): [(1, N(LIME, '하나마트', .30, .86, G_))],
    ('N', -745.6): [(1, B('#173a26', ('윤경양품', .30, .72, .52, .36, 'serif', '#c9b26a'), sq=0))],
    ('N', -758): [(1, N('#ee8a28', '옥인정육점', .23, .93, R_, '한우암소전문', .15, tel=0, h=.56, y=.55))],
    ('N', -762.4): [(1, B('#f0efee', ('서촌국수', .25, .66, .50, .74, 'dry', ('#a81f1c', '#ffffff')), sq=0, waves=1, plate=('glass-noodle', .78, .5, .42), plate2=('dumpling', .925, .5, .42)))],
    ('N', -767.4): [(1, N(SKY, '서울수산물회센타', .22, .93, B_, h=.5))],
    ('N', -770.6): [(1, N(LIME, '우리농산물유통', .27, .84, G_, '야채.청과.주문배달', .16))],
    ('N', -775): [(1, N(LIME, '우리농산물', .34, .94, G_, '야채.청과.주문배달', .36))],
    ('N', -778): [(1, B(MOSAIC, ('아름드리 가게', .10, .70, .52, .66, 'dry', ('#f1ede2', '#2c2a30')), sq=0))],
    ('N', -783.4): [(1, B(TILES, sq=0))],
    ('N', -789): [(1, N(SKY, '정금이네김밥', .24, .82, B_))],
    ('N', -797.4): [(1, N(ORANGE, '엄마손반찬집', .30, .95, R_))],
    ('N', -801.4): [(1, N(LIME, '야채세상', .28, .87, G_))],
    ('N', -804.9): [(1, N(BLUE, '피노키오옷수선', .26, .95, 'dark', '옷수선일체', .26))],
    ('N', -808.2): [(1, N(OCHRE, '송림사우나', .12, .84, R_, sq=0, h=.58))],
    ('N', -812): [(1, N(LIME, '푸른마트', .28, .80, G_, '야채.청과 신속배달/도소매', .20))],
    ('N', -816.2): [(.62, N(SKY, '푸른마트', .10, .56, B_, '한우.돼지고기전문', .08, sq=0, more=[('정육코너', .66, .93, .53, .42, 'shade', 'blue')])), (.38, N(LIME, '청과코너', .38, .80, G_, tel=0))],

    ('S', -626.4): [(.70, S(OCHRE, '개성상회', .22, .88)), (.30, B(BLUE))],
    ('S', -631.4): [(1, S('#e6b030', '호남상회', .38, .92, '오뎅.계란', .34))],
    ('S', -634.2): [(1, S('#2f5a55', '여주상회', .28, .87, worn=1))],
    ('S', -637.5): [(1, S(OCHRE, '연화화장품', .34, .90))],
    ('S', -640.8): [(1, B('#ef8412', ('육곳간', .20, .66, .50, .76, 'square', ('#d3200f', '#5a1206')), ('축산물', .70, .93, .52, .56, 'square', ('#2a140c', '#ef8412')), ('000-3320', -.985, 0, .88, .16, 'line', '#4a1a0c'), bg2='#e4571c'))],
    ('S', -645.8): [(1, S('#2f7fa8', '가방수선전문점', .25, .90, '가방.우산.우의', .20, h=.52, ink='pale'))],
    ('S', -650.8): [(1, B(CREAM, *[(c, x, x, .5, .40, 'flower', '#1f2f7a') for c, x in zip('다듬이', (.37, .56, .75))], ('000-7506', -.98, 0, .87, .12, 'line', '#22262c')))],
    ('S', -655.4): [(1, S(CREAM, '효자떡집', .27, .97, '떡맞춤전문', .20, tel=0, h=.5))],
    ('S', -661): [(1, B('#eca01e', ('요기요~', .12, .30, .60, .24, 'pen', '#22262c'), ('김밥', .54, .90, .54, .66, 'square', ('#22201e', '#f7f2e4')), ('000.7144', .02, .22, .14, .15, 'pen', '#8a3a10'), sq=0, bubble=(.21, .60), flowers=1, roll=.43))],
    ('S', -665.2): [(.52, B('#eceded', ('전통식품', .30, .97, .52, .58, 'clerk', '#1f5a3c'), sq=0)), (.48, B('#e6e7e8', ('깊은산', .06, .22, .34, .30, 'pen', '#1f5a3c'), ('000-3347', .05, .24, .76, .20, 'plain', '#1f5a3c'), ('명품관', .42, .92, .50, .56, 'clerk', '#1f5a3c'), sq=0))],
    ('S', -674.4): [(1, S(OCHRE, '원조할머니떡볶이', .25, .93, '맛대맛 출연한집', .22, h=.42, y=.55))],
    ('S', -680.2): [(1, B('#e4e0d6', ('영임이네', .25, .49, .52, .46, 'brush', 'violet'), ('반찬집', .52, .765, .52, .50, 'brush', 'crimson'), sq=0, plate=('namul-spinach', .11, .5, .44), plate2=('kimchi', .905, .5, .40)))],
    ('S', -684.6): [(1, B('#eccf57', ('반찬', .23, .46, .42, .52, 'brush', 'crimson'), ('하우스', .48, .78, .44, .50, 'brush', 'violet'), ('000-5771', .40, .64, .86, .18, 'plain', '#22262c'), sq=0, plate=('kimchi', .10, .5, .56), plate2=('namul-spinach', .925, .5, .40)))],
    ('S', -688.8): [(1, S('#dcd8cc', '신진떡방앗간', .22, .88, '맞춤떡전문.쌀', .13))],
    ('S', -696): [(.38, S('#e6b030', '옛날통인감자탕', .34, .97, '감자탕.소머리탕 전문', .34, h=.40)), (.62, S(OCHRE, '효자동옛날떡볶이', .24, .92, '돼지머리.빈대떡.모듬전전문', .20, h=.42, y=.55))],
    ('S', -705.4): [(.46, S(ORANGE, '반찬나라', .38, .93, '족발', .34)), (.54, S('#e39628', '반찬나라', .27, .85, '각종반찬 주문전문', .20))],
    ('S', -713): [(.62, S('#79b13e', '인왕산 건강원', .24, .94, '보양식품 전문가공업소', .22, h=.46)), (.38, S(BLUE, '숙이네건어물', .32, .95, h=.42))],
    ('S', -718): [(1, B('#c5161c', ('수제돈가스', .045, .29, .20, .19, 'clerk', '#f3efe8'), ('생선가스', .045, .29, .48, .19, 'clerk', '#f3efe8'), ('즉석김구이', .045, .29, .76, .19, 'clerk', '#f3efe8'), ('설야', .36, .69, .42, .74, 'dry', ('#ffffff', '#5a0c10')), ('000-0000-6768', .58, .93, .74, .17, 'pen', '#f3efe8'), sq=0))],
    ('S', -721.8): [(1, S('#e3d6b8', '풍산참기름', .27, .93, '들깨.차.미숫가루', .22, h=.46))],
    ('S', -724.6): [(1, S(ORANGE, '중앙전주반찬', .35, .93, '반찬.김밥전문', .15, h=.42, bg2='#ecc030'))],
    ('S', -731): [(1, S(GREEN, '슬빛이불집', .30, .80, h=.5, bg2='#8dbb3c'))],
    ('S', -735.2): [(1, B('#f0dc28', ('각종나물류 소금 얼음 각종국수류', .07, .95, .15, .17, 'plain', '#1f6a34'), ('광주상회', .07, .95, .50, .50, 'plain', '#27318a'), ('000-0000-6324', .19, .83, .86, .18, 'plain', '#c0281c'), sq=0))],
    ('S', -739.4): [(.46, S('#e88a35', '광주상회', .34, .92, '식혜.김치전문', .30)), (.54, S('#e9ac38', '광주상회(분점)', .29, .97, '김치.젓갈.반찬', .28))],
    ('S', -746.2): [(1, S(GREEN, '싱싱과일나라', .27, .93, h=.42, bg2='#8dbb3c'))],
    ('S', -757.6): [(1, B('#a31c28', ('신앙촌상회', .08, .92, .5, .54, 'plain', '#f3eee2'), sq=0))],
    ('S', -760.4): [(1, B('#eceaf0', ('(주)', .16, .25, .54, .44, 'clerk', '#c0264a'), ('소원웰니스', .28, .74, .50, .54, 'clerk', '#c0264a'), ('종로지사 000-6168', .77, .97, .74, .15, 'plain', '#22262c'), sq=0))],
    ('S', -765): [(1, S(STRAW, '부여 떡 방앗간', .33, .80, '각종잔치 행사떡.고춧가루', .20, h=.44))],
    ('S', -771.4): [(1, B('#a01a20', ('왕만두', .05, .20, .22, .22, 'clerk', '#f3efe8'), ('자장', .05, .20, .50, .22, 'clerk', '#f3efe8'), ('탕수육', .05, .20, .78, .22, 'clerk', '#f3efe8'), ('만두 족발', .30, .90, .42, .54, 'dry', ('#f6f0e4', '#4a0c10')), ('000-9488', .52, .90, .84, .17, 'plain', '#f3efe8'), sq=0))],
    ('S', -775.4): [(.5, B('#e6e8ea', ('곽가네 수라간', .24, .97, .40, .56, 'dry', ('#23221f', '#e6e8ea')), ('사찰음식전문점', .42, .82, .82, .16, 'serif', '#3a3a3a'), sq=0, temple=1)), (.5, B('#e6e8ea', ('곽가네 수라간', .24, .97, .40, .56, 'dry', ('#23221f', '#e6e8ea')), ('사찰음식전문점', .42, .82, .82, .16, 'serif', '#3a3a3a'), sq=0, temple=1))],
    ('S', -783.4): [(1, B('#e6e8ea', ('곽가네 음식', .16, .80, .40, .62, 'dry', ('#23221f', '#e6e8ea')), ('사찰음식전문점', .40, .66, .82, .17, 'serif', '#3a3a3a'), sq=0, sweep=1, plate=('kimchi', .07, .55, .40), plate2=('ricecake-rolls', .93, .5, .38)))],
    ('S', -791): [(.46, B(BLUE)), (.54, S(GREEN, '우리야채', .32, .90, bg2='#97bf3c'))],
    ('S', -796.2): [(1, S(BLUE, '천수건강원', .25, .82, '각종중탕', .16, h=.46))],
    ('S', -802.4): [(1, B('#ecebe8', ('삼화식당', .28, .97, .42, .56, 'clerk', '#22348c'), ('000-3967', .63, .94, .86, .19, 'plain', '#b8252a'), sq=2))],
    ('S', -806): [(1, S(GREEN, '용인야채가게', .28, .93, '두부간장', .26, h=.46, bg2='#8dbb3c'))],
    ('S', -809.4): [(1, S('#e39a2c', '백과과일', .32, .82, bg2='#eec23c'))],
    ('S', -813): [(1, S('#dda02a', '고기백화점', .30, .85, '한우암소전문', .26, h=.5))],
    ('S', -816.6): [(1, S(OCHRE, '원조 기름떡볶이', .28, .94, '정할머니', .26, h=.42, y=.55))],
}
# boards over the ways out at the sides, in the order of ALLEYS
def way(*w, a='#e2b52c'): return [(.12, B(a, sq=3)), (.76, B('#2b86ae', *w, sq=0, meander=1)), (.12, B(a, sq=3))]
WAYS = [[(.22, B('#f0c65a', sq=0, slats='#e08a3c')), (.78, B('#2a2f7a', sq=0))],
        way(('통인시장을 이용해주셔서', .05, .46, .34, .22, 'round', '#eef4f6'), ('감사합니다', .14, .38, .68, .22, 'round', '#eef4f6'), ('↑', .50, .55, .5, .6, 'arrow', '#ffffff'), ('경복궁역 방향', .60, .84, .34, .20, 'round', '#eef4f6'), ('효자동새마을금고 방향', .60, .97, .68, .20, 'round', '#eef4f6')),
        way(('찾아주셔서', .06, .36, .34, .24, 'round', '#eef4f6'), ('감사합니다', .06, .36, .68, .24, 'round', '#eef4f6'), ('↑', .43, .49, .5, .6, 'arrow', '#ffffff'), ('효자동사무소 방향', .54, .97, .34, .21, 'round', '#eef4f6'), ('종로구보건소 방향', .54, .97, .68, .21, 'round', '#eef4f6')),
        [(1, B(BLUE))],
        [(.5, B('#f0c51c', ('증평 인삼', .08, .88, .32, .40, 'shade', 'red'), ('수삼.홍삼', .22, .76, .67, .22, 'plain', '#27318a'), ('000-0000-5360', .28, .70, .89, .13, 'plain', '#b8252a'), sq=0, vine='#e39a1c')), (.5, B('#8ab8e0', ('한씨네 구포국수', .06, .97, .38, .42, 'brush', 'crimson'), ('통인동점', .66, .97, .78, .20, 'plain', '#1c3f7c'), sq=0, vine='#79a6d2'))]]
# what hangs lower, under the board: (side, x of its middle, metres long, high, ground, words as above, extras)
UNDER = [('S', -628.4, 1.0, .20, '#eceae2', [('개성상회', .06, .94, .5, .62, 'plain', '#22262c')]), ('S', -643.3, 4.2, .30, '#f2c22a', [('유황 암퇘지와 토종한우 1+ 1++ 등급 판매점', .03, .97, .5, .52, 'round', '#d8571c')]),
         ('S', -648.3, 3.2, .30, '#f0b81e', [('우산', .16, .36, .5, .66, 'square', ('#27318a', '#f0b81e')), ('가방', .40, .60, .5, .66, 'square', ('#c0281c', '#f0b81e')), ('000-6378', .66, .95, .52, .42, 'plain', '#7a2a1c')]),
         ('S', -658.2, 4.6, .30, '#e58a35', [(t, .05 + k * .098, .09 + k * .098, .5, .30, 'tall', c) for k, (t, c) in enumerate([('편육', '#b8252a'), ('고사떡', '#174a2c'), ('개업떡', '#b8252a'), ('잔치떡', '#174a2c'), ('케이크', '#b8252a'), ('돌떡', '#174a2c'), ('건강떡', '#b8252a'), ('영양떡', '#174a2c'), ('이바지', '#b8252a')])]),
         ('S', -663.0, 3.4, .32, '#efd21e', [('요기요', .05, .34, .5, .56, 'square', ('#2a2420', '#efd21e')), ('김밥', .42, .72, .5, .80, 'square', ('#2a2420', '#ffffff'))], 'kimbap'),
         ('N', -659.4, 3.4, .30, '#b8252a', [('정성이담긴', .22, .36, .5, .34, 'plain', '#f6e8d0'), ('시골반찬', .40, .74, .5, .74, 'clerk', '#fbf5ea')], 'namul-spinach'), ('N', -664.6, 3.6, .30, '#e8e4da', [('신발', .05, .22, .5, .62, 'square', ('#c0281c', '#e8e4da'))], 'shoesT'),
         ('N', -669.8, 3.9, .34, '#efc425', [('식사 및 안주일절', .34, .66, .16, .20, 'plain', '#2a2420')] + [(t, .04 + k * .088, .085 + k * .088, .62, .19, 'tall', '#9a201c') for k, t in enumerate(['삼겹살', '김치찜', '돼지갈비', '칼국수', '잔치국수', '콩국수', '오징어', '갈치조림', '순대국', '동태찌개', '제육볶음'])]),
         ('N', -674.4, 3.0, .28, '#e8862c', [('소문난', .05, .20, .34, .30, 'pen', '#7a1c14'), ('효자김밥', .24, .76, .5, .70, 'brush', 'forest')], 'kimbap'), ('N', -695.2, 1.0, .20, '#eae6da', [('장인구두방', .06, .94, .5, .62, 'clerk', '#22262c')]),
         ('S', -714.8, 2.0, .34, '#a83a2a', [('인왕산건강원', .06, .94, .36, .46, 'clerk', '#f0dcb8'), ('보양식품 전문', .10, .62, .80, .20, 'plain', '#f0c84a')]), ('N', -726.4, 1.8, .30, '#c5161c', [('메리야스 직매장', .06, .94, .5, .52, 'plain', '#f6f0e4')]),
         ('N', -760.2, 2.0, .34, '#8fc0b4', [('한우전문', .08, .92, .5, .70, 'plain', '#d8571c')]), ('S', -767.8, 1.9, .30, '#3a2416', [('SINCE 1961', .06, .74, .5, .56, 'plain', '#e6dcc0')], 'bean'), ('N', -786.4, 1.9, .34, '#f2f0ea', [('동네방네닭집', .05, .95, .5, .60, 'clerk', '#22262c')]),
         ('N', -791.0, 1.7, .32, '#b9cf3a', [('모시잎호떡', .06, .94, .42, .60, 'brush', 'forest'), ('국내산 모시잎', .3, .7, .86, .16, 'plain', '#22262c')]), ('S', -799.2, 3.4, .28, '#b5762e', [('DIY', .34, .50, .5, .52, 'plain', '#8a1f1a'), ('공방', .60, .78, .5, .66, 'brush', 'forest')]), ('S', -815, 2.6, .34, '#f0ece2', [('고기백화점', .24, .76, .54, .66, 'square', ('#d8a01c', '#5a2a10'))], 'beef')]
# round signs on their arms: words in one to three lines, the colour of the ring, ground
ROUND = {('N', -641.2): ('김치 마을', R_), ('N', -645.2): ('효자생선', R_), ('N', -647.8): ('그릇 도소매', B_), ('N', -652): ('우리 상회', G_), ('N', -656.9): ('시골 반찬', G_), ('N', -662): ('우리신발 상회', B_), ('N', -667.6): ('이조 식당', B_), ('N', -672.4): ('효자김밥', 'gold'), ('N', -676.4): ('소문난 김구이', B_), ('N', -680.4): ('신일 참기름', B_),
         ('N', -683.2): ('특산물 웰빙', R_), ('N', -686.2): ('알뜰 옷수선', B_), ('N', -690): ('현대 식품', B_), ('N', -713.2): ('아저씨네 옷수선', B_), ('N', -717): ('도궁 미용실', B_), ('N', -729.2): ('이레 해물 칼국수', 'gold'), ('N', -734.6): ('도영이네 생선집', B_), ('N', -738): ('효자 해물집', B_), ('N', -740.8): ('하나 마트', G_), ('N', -758): ('옥인 정육점', R_),
         ('N', -762.4): ('서촌 국수', R_), ('N', -770.6): ('우리 농산물', G_), ('N', -789): ('정금이네 김밥', B_), ('N', -797.4): ('생선구이 전문', 'gold'), ('N', -801.4): ('야채 세상', G_), ('N', -804.9): ('피노키오 옷수선', B_), ('N', -812): ('푸른 마트', G_), ('S', -631.4): ('호남 상회', 'gold'), ('S', -634.2): ('여주상회', 'gold'), ('S', -637.5): ('연화 화장품', R_), ('S', -640.8): ('육곳간', 'fire'),
         ('S', -645.8): ('가방 수선', B_), ('S', -655.4): ('효자 떡집', B_), ('S', -661): ('요기요~ 김밥', 'yellow'), ('S', -674.4): ('원조할머니 떡볶이', 'gold'), ('S', -680.2): ('영임이네 반찬', G_), ('S', -684.6): ('반찬 하우스', 'orange'), ('S', -688.8): ('신진떡 방앗간', B_), ('S', -696): ('효자동 옛날 떡볶이', 'gold'), ('S', -705.4): ('반찬나라', 'gold'), ('S', -713): ('인왕산 건강원', G_),
         ('S', -718): ('수제돈가스 생선가스 즉석김구이', 'redface'), ('S', -721.8): ('풍산 참기름', B_), ('S', -724.6): ('중앙 전주반찬', 'gold'), ('S', -731): ('슬빛 이불집', G_), ('S', -735.2): ('광주 상회', 'gold'), ('S', -739.4): ('광주상회 분점', 'gold'), ('S', -746.2): ('싱싱 과일나라', G_), ('S', -760.4): ('소원', 'rose'), ('S', -765): ('부여 떡방아간', B_), ('S', -775.4): ('곽가네 수라간', 'blueink'),
         ('S', -791): ('우리야채', G_), ('S', -796.2): ('천수 건강원', B_), ('S', -802.4): ('삼화 식당', B_), ('S', -806): ('용인 야채가게', G_), ('S', -809.4): ('백과 과일', 'gold'), ('S', -813): ('고기 백화점', R_)}

# ---- drawing. K: how many times larger than it lies on the sheet
K = 3
def make(tools):          # tools: mask, put, grow, rgb, age of art.py
    mask, put, grow, rgb, age = tools; HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../public/markets/sheets'); import re, json
    cells = {}
    for s in ('tongin1', 'tongin2'):
        im = Image.open(f'{HERE}/{s}.webp').convert('RGB')
        for m in re.finditer(r'"([\w-]+)": \{"at": (\d+)', open(f'{HERE}/{s}.js').read()): a = int(m[2]); cells[m[1]] = im.crop((a % 4 * 256 + 6, a // 4 * 192 + 6, a % 4 * 256 + 250, a // 4 * 192 + 186))
    FACES = {'shade': 'gothic', 'brush': 'brush', 'line': 'plain', 'plain': 'gothic', 'pen': 'pen', 'fat': 'brushfat', 'dry': 'dry', 'square': 'black', 'clerk': 'clerk', 'serif': 'serif', 'round': 'round', 'flower': 'gothic', 'tall': 'gothic'}
    INK = {'red': ((222, 92, 44), (176, 26, 32)), 'blue': ((44, 112, 168), (24, 44, 104)), 'green': ((50, 134, 78), (22, 76, 58)), 'dark': ((58, 60, 74), (18, 18, 28)), 'ink': ((70, 72, 80), (28, 30, 38)), 'pale': ((58, 62, 70), (20, 24, 32)), 'violet': ((84, 82, 176), (52, 46, 132)), 'crimson': ((226, 74, 58), (182, 34, 40)), 'forest': ((44, 98, 50), (18, 60, 32))}
    def ramp(size, a, b): w, h = size; t = np.linspace(0, 1, h)[:, None, None]; return Image.fromarray(np.broadcast_to(np.array(a, float) * (1 - t) + np.array(b, float) * t, (h, w, 3)).astype('uint8').copy())
    def spaced(text, face, w, h):          # letters set so that they fill w, or pressed together when they would not fit
        m = mask(text, face, h * 1.12); n = len(text) - 1
        if n > 0 and m.width < w: m = mask(text, face, h * 1.12, (w - m.width) / n)
        k = h / max(1, m.height) if len(text) > 1 or m.height > h else min(1, h / m.height); return m.resize((max(1, int(min(w, m.width * (1 if m.width <= w * 1.06 else w / m.width)))), max(1, int(m.height * min(1.12, max(.8, k))))), Image.LANCZOS)
    def word(im, W, H, text, a, b, y, h, style, ink):
        if style == 'arrow': d = ImageDraw.Draw(im); x = (a + b) / 2 * W; q = H * h; c = rgb(ink); d.rectangle([x - q * .09, H * y - q * .3, x + q * .09, H * y + q * .5], fill=c); d.polygon([(x - q * .24, H * y - q * .2), (x + q * .24, H * y - q * .2), (x, H * y - q * .52)], fill=c); return
        face = FACES[style]; hh = H * h
        if style == 'flower':          # a letter on a green flower with a red edge
            d = ImageDraw.Draw(im); x, r = a * W, H * .36
            for c, q in (((196, 34, 84), 1.10), ((140, 196, 40), 1)):
                for k in range(6): t = k * 1.047 + .5; d.ellipse([x + np.cos(t) * r * .56 - r * .42 * q, H * .5 + np.sin(t) * r * .56 - r * .42 * q, x + np.cos(t) * r * .56 + r * .42 * q, H * .5 + np.sin(t) * r * .56 + r * .42 * q], fill=c)
            d.ellipse([x - r * .6, H * .5 - r * .6, x + r * .6, H * .5 + r * .6], fill=(140, 196, 40)); m = mask(text, face, hh); e = grow(m, int(H * .02)); put(im, e, x - e.width / 2, H * .5 - e.height / 2, (250, 250, 246)); put(im, m, x - m.width / 2, H * .5 - m.height / 2, rgb(ink)); return
        if style == 'tall':          # one letter under the other
            n = len(text); q = min(H * .86 / n, hh * 1.25) if n < 4 else H * .74 / n
            for k, c in enumerate(text): m = mask(c, face, q * .86); put(im, m, (a + b) / 2 * W - m.width / 2, H * y + (k - (n - 1) / 2) * q - m.height / 2, rgb(ink))
            return
        if b: m = spaced(text, face, (b - a) * W, hh); x = a * W + ((b - a) * W - m.width) / 2
        else: m = mask(text, face, hh * 1.25); x = -a * W - m.width if a < 0 else a * W
        Y = H * y - m.height / 2; o = max(1, int(H * (.036 if style == 'brush' else .026))); m = m.filter(ImageFilter.MaxFilter(5)) if style == 'clerk' and H > 200 else m
        if style in ('shade', 'brush'):
            c0, c1 = INK[ink]; e = grow(m, o); g = (e.width - m.width) / 2
            if style == 'shade': [put(im, e, x - g + H * .012 * k, Y - g + H * .012 * k, (74, 74, 76), .45) for k in (3, 2)]
            put(im, e, x - g, Y - g, (240, 238, 230) if ink != 'pale' else (206, 200, 190)); m2 = m.filter(ImageFilter.MaxFilter(5)) if style == 'brush' else m; im.paste(ramp(m.size, c0, c1), (int(x), int(Y)), m2); return
        if isinstance(ink, tuple): e = grow(m, int(o * (1.3 if style == 'fat' else 1))); g = (e.width - m.width) / 2; put(im, e, x - g + (H * .02 if style in ('dry', 'square') else 0), Y - g + (H * .025 if style in ('dry', 'square') else 0), rgb(ink[1]), 1 if style != 'dry' else .8); ink = ink[0]
        put(im, m, x, Y, rgb(ink))
    def squares(im, H, bg, form=1, x0=0):
        d = ImageDraw.Draw(im); q = np.array(rgb(bg), float); navy = bg in (SKY, BLUE); dark, black = tuple(int(v) for v in q * .22 + np.array([34, 30, 30])), (22, 30, 66) if navy else (26, 26, 30); dark = (44, 62, 118) if navy else dark; light = tuple(int(v) for v in np.clip(q * .62 + np.array([250, 240, 200]) * .38, 0, 255)); line = (236, 234, 226)
        if form == 2: d.rectangle([x0, 0, x0 + H * .98, H], fill=(206, 78, 30)); light = (236, 164, 48)
        P = [(.24, .22, .25, dark), (.24, .78, .25, black), (-.04, .5, .24, light), (.66, .5, .37, light)] if form != 3 else [(.5, .5, .40, light), (.02, .06, .3, dark), (.98, .96, .3, dark)]
        for cx, cy, r, c in P:
            a, b, r = x0 + cx * H, cy * H, r * H; d.polygon([(a - r, b), (a, b - r), (a + r, b), (a, b + r)], fill=c)
            p = lambda u, v: (a + (u - v) * r * .5, b + (u + v) * r * .5); w = max(2, int(r * .085))
            for sx, sy in ((-1, -1), (1, 1), (-1, 1), (1, -1)):
                s = [(.10, .10), (.10, .80), (.80, .80), (.80, .28), (.30, .28), (.30, .58), (.56, .58), (.56, .46)]
                if sx * sy < 0: s = [(v, u) for u, v in s]
                d.line([p(sx * u, sy * v) for u, v in s], fill=line, width=w, joint='curve')
    def dish(im, W, H, name, x, y, r):          # a photograph of food in a round dish: our own rendered goods
        r = r * H; c = cells[name]; k = 2.3 * r / c.height; c = c.resize((int(c.width * k), int(c.height * k)), Image.LANCZOS); m = Image.new('L', c.size); d = ImageDraw.Draw(m); d.ellipse([c.width / 2 - r * 1.05, c.height / 2 - r, c.width / 2 + r * 1.05, c.height / 2 + r], fill=255); e = m.filter(ImageFilter.GaussianBlur(H * .01))
        d = ImageDraw.Draw(im); d.ellipse([x * W - r * 1.2, y * H - r * 1.12, x * W + r * 1.2, y * H + r * 1.14], fill=(222, 226, 226)); d.ellipse([x * W - r * 1.12, y * H - r * 1.06, x * W + r * 1.12, y * H + r * 1.06], fill=(150, 160, 164)); im.paste(c, (int(x * W - c.width / 2), int(y * H - c.height / 2)), e)
    def one(spec, W, H, seed):
        r = random.Random(seed); bg = spec['bg']; g = rgb(bg) if bg[0] == '#' else (40, 40, 42); im = Image.new('RGB', (W, H), g); d = ImageDraw.Draw(im); k = spec
        if k.get('bg2'): t = np.linspace(0, 1, W)[None, :, None]; im = Image.fromarray(np.broadcast_to(np.array(g, float) * (1 - t) + np.array(rgb(k['bg2']), float) * t, (H, W, 3)).astype('uint8').copy()); d = ImageDraw.Draw(im)
        if bg == MOSAIC:
            q = H / 7
            for i in range(int(W / q) + 1):
                for j in range(8): d.rectangle([i * q, j * q, i * q + q - 3, j * q + q - 3], fill=r.choice([(48, 60, 120), (150, 26, 70), (36, 122, 116), (222, 158, 40), (196, 52, 120), (60, 110, 190), (188, 96, 50), (112, 146, 56), (44, 46, 66), (156, 152, 160), (206, 200, 160), (88, 30, 60)]))
        if bg == TILES:          # a strip printed with an old tiled eave
            a = np.asarray(im).astype(float); n = np.asarray(Image.fromarray((np.random.RandomState(4).rand(9, W // 60) * 255).astype('uint8')).resize((W, H), Image.BICUBIC)) / 255.; a = a * (.7 + .9 * n[..., None]); im = Image.fromarray(np.clip(a, 0, 255).astype('uint8')); d = ImageDraw.Draw(im); q = H * .62
            for j in range(4): y = H * (.06 + j * .10); [d.rectangle([x, y, x + q * .9 * r.uniform(.8, 1.1), y + H * .065], fill=(c := r.randint(48, 96), c + 3, c - r.randint(0, 8))) for x in np.arange(-q, W, q * .95)]
            for x in np.arange(0, W + q, q):
                d.pieslice([x - q * .5, H * .45, x + q * .5, H * .95], 0, 180, fill=(30, 30, 30)); d.arc([x - q * .52, H * .42, x + q * .52, H * .96], 10, 170, fill=(120, 122, 112), width=int(H * .05)); x2 = x + q * .5
                for z in range(9): c = 60 + z * 8; d.ellipse([x2 - q * .17, H * (.44 + z * .022), x2 + q * .17, H * (.66 + z * .022)], fill=(c, c + 4, c - 4))
                d.ellipse([x2 - q * .15, H * .63, x2 + q * .15, H * .83], fill=(148, 152, 144)); d.ellipse([x2 - q * .09, H * .67, x2 + q * .09, H * .79], fill=(98, 100, 94))
        if k.get('bands'): [d.line([(-W * .02, H * (.1 + j * .2)), (W * .3, H * (.06 + j * .2)), (W * .7, H * (.13 + j * .2)), (W * 1.02, H * (.08 + j * .2))], fill=rgb(k['bands']), width=int(H * .07)) for j in range(5)]
        if k.get('slats'): [d.rectangle([0, H * j / 9, W, H * (j + .5) / 9], fill=rgb(k['slats'])) for j in range(9)]
        if k.get('waves'):
            [d.line([(x, H * (j / 8) + np.sin(x / H * .9) * H * .05) for x in range(int(W * .62), W + 20, 14)], fill=(214, 214, 218), width=int(H * .045)) for j in range(9)]
            for cx, cy in ((.0, .05), (.055, .32), (.0, .62), (.05, .9), (.095, .08), (.1, .66)): [d.ellipse([cx * W - H * z, cy * H - H * z, cx * W + H * z, cy * H + H * z], outline=(186, 40, 44), width=int(H * .014)) for z in np.arange(.03, .21, .034)]
        if k.get('vine'): [d.arc([W * x - H * z, H * y - H * z, W * x + H * z, H * y + H * z], r.randint(0, 200), r.randint(220, 420), fill=rgb(k['vine']), width=int(H * .05)) for x, y in ((.05, .2), (.12, .75), (.03, .6), (.9, .15), (.96, .8), (.17, .3)) for z in (.10, .17, .24)]
        if k.get('meander'):
            q = H * .30; c = tuple(int(v * 1.13) for v in g)
            for i in range(int(W / q) + 1):
                for j in range(5): x, y = i * q * 1.4 + (j % 2) * q * .7, j * q * .7; [d.line([(x - s, y), (x, y - s), (x + s, y), (x, y + s), (x - s, y)], fill=c, width=int(H * .025)) for s in (q * .55, q * .3)]
        if k.get('temple') or k.get('sweep'):
            for x in ((.62,) if k.get('temple') else (.3, .75)): d.arc([W * x - H * 1.6, -H * .9, W * x + H * 1.6, H * .86], 20, 160, fill=(208, 222, 176), width=int(H * .10))
        if k.get('temple'):
            d.rectangle([0, 0, H * .84, H], fill=(92, 82, 74)); dish(im, W, H, 'namul-spinach', H * .42 / W, .25, .19)
            for n, x, y in (('bean', .22, .60), ('anchovy', .60, .60), ('spinach', .14, .85), ('beef', .42, .85), ('ricecake-rolls', .70, .85)): dish(im, W, H, n, H * x / W, y, .105)
            d = ImageDraw.Draw(im)
        if k.get('ends'): d.rectangle([0, 0, W * .035, H], fill=rgb(k['ends'])); d.rectangle([W * .965, 0, W, H], fill=rgb(k['ends']))
        if k.get('flowers'):
            for x, y in ((.02, .35), (.36, .1), (.50, .3), (.49, .62), (.52, .9), (.93, .2), (.92, .8), (.72, .08), (.3, .9), (.04, .9)): [d.ellipse([x * W + np.cos(t) * H * .045 - H * .03, y * H + np.sin(t) * H * .045 - H * .03, x * W + np.cos(t) * H * .045 + H * .03, y * H + np.sin(t) * H * .045 + H * .03], fill=(248, 226, 190)) for t in np.arange(5) * 1.2566]
        if k.get('bubble'): x, y = k['bubble']; d.ellipse([W * x - H * .44, H * y - H * .30, W * x + H * .44, H * y + H * .30], fill=(158, 200, 226), outline=(34, 32, 30), width=int(H * .02)); d.polygon([(W * x + H * .38, H * y - H * .12), (W * x + H * .60, H * y - H * .02), (W * x + H * .40, H * y + H * .08)], fill=(158, 200, 226))
        if k.get('roll'):          # a roll of rice in seaweed with eyes and arms
            x = k['roll'] * W; d.line([(x - H * .1, H * .5), (x - H * .3, H * .22)], fill=(34, 32, 30), width=int(H * .025)); d.line([(x + H * .15, H * .6), (x + H * .32, H * .78)], fill=(34, 32, 30), width=int(H * .025)); d.rounded_rectangle([x - H * .15, H * .16, x + H * .17, H], int(H * .05), fill=(26, 28, 26)); d.rectangle([x - H * .10, H * .06, x, H * .2], fill=(226, 90, 130)); d.rectangle([x, H * .08, x + H * .1, H * .2], fill=(70, 170, 180))
            for e in (-.07, .08): d.ellipse([x + e * H - H * .06, H * .34, x + e * H + H * .06, H * .48], fill=(248, 246, 236)); d.ellipse([x + e * H - H * .02, H * .39, x + e * H + H * .035, H * .46], fill=(20, 20, 20))
            d.polygon([(x - H * .05, H * .58), (x + H * .08, H * .56), (x + H * .02, H * .7)], fill=(240, 236, 200))
        if k['sq']: squares(im, H, bg, k['sq'])
        for q in ('plate', 'plate2'):
            if k.get(q): dish(im, W, H, *k[q])
        for w in list(k['words']) + list(k.get('more', ())): word(im, W, H, *w)
        # the light of the lane on the sheet, then its years
        u = np.linspace(-1, 1, W)[None, :]; v = np.linspace(0, 1, H)[:, None]; a = np.asarray(im).astype(float) * (1.03 - .07 * v - .05 * u ** 2)[..., None]
        if k.get('worn'):          # the torn, blackened board
            rs = np.random.RandomState(9); n = np.asarray(Image.fromarray((rs.rand(7, 26) * 255).astype('uint8')).resize((W, H), Image.BICUBIC)) / 255.; a = a * (.45 + .6 * n)[..., None] + np.array([26, 24, 20]) * (1 - n)[..., None]
            im = Image.fromarray(np.clip(a, 0, 255).astype('uint8')); d = ImageDraw.Draw(im); [d.polygon([(W * x + r.uniform(-1, 1) * H * .1, H * y + r.uniform(-1, 1) * H * .12) for _ in range(7)], fill=c) for x, y, c in ((.90, .2, (122, 176, 178)), (.94, .28, (24, 24, 24)), (.87, .32, (150, 190, 188)), (.17, .4, (120, 116, 108)), (.2, .7, (66, 60, 54)))]
        else: im = Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
        im = age(im, .07 + .10 * r.random() + (.2 if k.get('worn') else 0), seed); d = ImageDraw.Draw(im); c = rgb(k['edge']) if k.get('edge') else (214, 210, 200); d.rectangle([0, 0, W - 1, H - 1], outline=c, width=max(3, int(H * (.022 if k.get('edge') else .012)))); return im
    def row(parts, w, h, seed):          # several boards in one frame
        W, H = w * K, h * K; im = Image.new('RGB', (W, H), (60, 58, 56)); x = 0
        for j, (share, spec) in enumerate(parts): x1 = W if j == len(parts) - 1 else x + int(W * share); im.paste(one(spec, x1 - x - (0 if j == len(parts) - 1 else 5), H, seed + j * 31), (x, 0)); x = x1
        return im.resize((w, h), Image.LANCZOS)
    def strip(w, h, ground, words, name=None, seed=1):
        W, H = w * K, h * K; im = Image.new('RGB', (W, H), rgb(ground))
        if name:
            c = cells[name]
            if name == 'shoesT': c = c.resize((int(W * .74), int(W * .74 * c.height / c.width))); im.paste(c.crop((0, 0, c.width, H)), (int(W * .26), 0))
            else: k = W * .22 / c.width; c = c.resize((int(W * .22), int(c.height * k))); c = c.crop((0, max(0, (c.height - H) // 2), c.width, max(0, (c.height - H) // 2) + H)); im.paste(c, (int(W * .78), 0)); name in ('namul-spinach', 'beef') and im.paste(c, (0, 0))
        for q in words: word(im, W, H, *q)
        return age(im, .12, seed).resize((w, h), Image.LANCZOS)
    RING = {'red': '#b8322c', 'blue': '#2f78b0', 'green': '#5a9a3c', 'gold': '#d8a42c', 'rose': '#d8c8d0', 'blueink': '#d4d8dc'}
    def roundel(text, kind, n=112):
        N_ = n * K; im = Image.new('RGB', (N_, N_), (206, 200, 186)); d = ImageDraw.Draw(im); face, ink = {'fire': ('#ee7a1c', '#c81c10'), 'yellow': ('#f0cc22', '#22201e'), 'orange': ('#e98228', '#c02a24'), 'redface': ('#b8181e', '#f4eee6'), 'rose': ('#efedf0', '#c0264a'), 'blueink': ('#e6e8ec', '#2f3f86')}.get(kind, ('#f1efe6', '#24262c')); c = N_ / 2
        if kind in RING:          # the ring runs in waves
            d.ellipse([N_ * .03, N_ * .03, N_ * .97, N_ * .97], fill=rgb(RING[kind])); d.polygon([(c + np.cos(t) * N_ * (.415 + .02 * np.cos(t * 8)), c + np.sin(t) * N_ * (.415 + .02 * np.cos(t * 8))) for t in np.linspace(0, 6.283, 120)], fill=rgb(face))
        else: d.ellipse([N_ * .02, N_ * .02, N_ * .98, N_ * .98], fill=rgb(face))
        L = text.split(); big = kind in ('fire', 'yellow'); q = {1: .24 if len(text) > 3 else .30, 2: .235, 3: .17}[len(L)]
        for j, t in enumerate(L):
            y = .46 + (j - (len(L) - 1) / 2) * q * 1.12; lim = N_ * (.72 if abs(y - .46) < .2 else .62); m = mask(t, 'black' if big else 'brush' if kind not in ('redface',) else 'clerk', N_ * q * 1.05, wob=.02); k = min(1, lim / m.width); m = m.resize((int(m.width * k), int(m.height * max(k, .8)))); off = (-.05, .05, 0)[j] * N_ * .5 if len(L) == 2 else 0
            put(im, m.filter(ImageFilter.MaxFilter(3)), c - m.width / 2 + off, y * N_ - m.height / 2, rgb(ink if not (kind == 'orange' and j) else '#34349a'))
        if kind != 'redface': m = mask('000.' + str(1000 + sum(map(ord, text)) * 37 % 9000), 'plain', N_ * .085); put(im, m, c - m.width / 2, N_ * .76, rgb(ink))
        return age(im, .10, len(text) * 7).resize((n, n), Image.LANCZOS)
    return row, strip, roundel, cells
