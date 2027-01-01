"""Who can be built: the two reference bodies, how bodies and faces may differ, expressions, clothes and hair.

Every value is a design choice for an invented face or an estimate, never a measurement or a likeness of a real person.
"""
import costumes
from figure import both, spec

FACE_F = {
    'eyebrows/eyebrows-angle|down|up': .1, 'forehead/forehead-scale-vert|decr|incr': -.35, 'forehead/forehead-trans|backward|forward': .1,
    'head/head-oval': .55, 'head/head-fat|decr|incr': -.45, 'head/head-scale-horiz|decr|incr': -.25, 'head/head-age|decr|incr': -.5,
    'chin/chin-width|decr|incr': -.55, 'chin/chin-height|decr|incr': -.25, 'chin/chin-prominent|decr|incr': .15, 'chin/chin-triangle': .355, 'chin/chin-bones|decr|incr': -.5,
    'cheek/*cheek-bones|decr|incr': -.35, 'cheek/*cheek-volume|decr|incr': -.05,
    'eyes/*eye-scale|decr|incr': .55, 'eyes/*eye-height2|decr|incr': .15, 'eyes/*eye-height1|decr|incr': -.1, 'eyes/*eye-corner1|down|up': .45, 'eyes/*eye-corner2|down|up': -.25, 'eyes/*eye-trans|in|out': .1, 'eyes/*eye-push1|in|out': .5, 'eyes/*eye-push2|in|out': .4, 'eyes/*eye-epicanthus|in|out': .25, 'eyes/*eye-eyefold|down|up': .3, 'eyes/*eye-bag|decr|incr': -.4,
    'nose/nose-width1|decr|incr': -.4, 'nose/nose-width2|decr|incr': -.35, 'nose/nose-width3|decr|incr': -.45, 'nose/nose-flaring|decr|incr': -.4, 'nose/nose-point-width|decr|incr': -.4, 'nose/nose-hump|decr|incr': .1, 'nose/nose-scale-vert|decr|incr': -.12, 'nose/nose-point|down|up': .25, 'nose/nose-volume|decr|incr': -.25, 'nose/nose-greek|decr|incr': .3,
    'mouth/mouth-scale-horiz|decr|incr': -.28, 'mouth/mouth-lowerlip-volume|decr|incr': -.45, 'mouth/mouth-lowerlip-height|decr|incr': -.3, 'mouth/mouth-upperlip-height|decr|incr': -.25, 'mouth/mouth-scale-vert|decr|incr': -.6, 'mouth/mouth-upperlip-volume|decr|incr': -.1, 'mouth/mouth-cupidsbow|decr|incr': .3, 'mouth/mouth-angles|down|up': .18,
    'neck/neck-scale-horiz|decr|incr': -.25, 'torso/torso-scale-horiz|decr|incr': -.2}
FACE_M = {
    'eyebrows/eyebrows-angle|down|up': .25, 'eyebrows/eyebrows-trans|backward|forward': .4, 'eyebrows/eyebrows-trans|down|up': -.25, 'forehead/forehead-scale-vert|decr|incr': -.3, 'mouth/mouth-scale-vert|decr|incr': -.7,
    'head/head-oval': .3, 'head/head-fat|decr|incr': -.4, 'head/head-scale-horiz|decr|incr': -.35, 'head/head-age|decr|incr': -.35,
    'chin/chin-width|decr|incr': -.15, 'chin/chin-height|decr|incr': 0, 'chin/chin-prominent|decr|incr': .35, 'chin/chin-bones|decr|incr': .2, 'neck/neck-scale-horiz|decr|incr': .25,
    'cheek/*cheek-bones|decr|incr': -.2,
    'eyes/*eye-scale|decr|incr': .5, 'eyes/*eye-height3|decr|incr': .25, 'eyes/*eye-corner1|down|up': .55, 'eyes/*eye-corner2|down|up': -.15, 'eyes/*eye-push1|in|out': .5, 'eyes/*eye-push2|in|out': .5, 'eyes/*eye-epicanthus|in|out': .2, 'eyes/*eye-eyefold|down|up': .2, 'eyes/*eye-bag|decr|incr': -.3,
    'nose/nose-width1|decr|incr': -.5, 'nose/nose-width2|decr|incr': -.5, 'nose/nose-width3|decr|incr': -.55, 'nose/nose-flaring|decr|incr': -.35, 'nose/nose-point-width|decr|incr': -.3, 'nose/nose-hump|decr|incr': .15, 'nose/nose-scale-vert|decr|incr': -.1, 'mouth/mouth-trans|down|up': .45, 'mouth/mouth-trans|backward|forward': -.25, 'mouth/mouth-philtrum-volume|decr|incr': -.4, 'nose/nose-volume|decr|incr': -.15, 'nose/nose-greek|decr|incr': .35,
    'mouth/mouth-lowerlip-volume|decr|incr': -.3, 'mouth/mouth-lowerlip-height|decr|incr': -.35, 'mouth/mouth-upperlip-height|decr|incr': .1, 'mouth/mouth-upperlip-volume|decr|incr': -.2, 'mouth/mouth-cupidsbow|decr|incr': .3, 'mouth/mouth-angles|down|up': .2, 'mouth/mouth-scale-horiz|decr|incr': .2,
    'torso/torso-scale-horiz|decr|incr': -.3, 'torso/torso-vshape|decr|incr': -.2}
# about 1.62 m and 1.74 m tall (estimates close to the national averages of young adults)
REF = {'f': dict(sex='female', ages={'young': 1}, muscle=.42, weight=.36, height=.59, ideal=.6, detail=both(FACE_F)),
       'm': dict(sex='male', ages={'young': 1}, muscle=.5, weight=.42, height=.58, ideal=.5, detail=both(FACE_M))}

def kid(r, share):
    """Children: boys get the softer details of the girl's face, a grown man's nose and jaw make a child look old."""
    o = spec(r, ages={'child': share, 'young': 1 - share} if share < 1 else {'child': 1}); soft = both(FACE_F); w = .9 * share if r['sex'] == 'male' else 0
    o['detail'] = {k: (1 - w) * o['detail'].get(k, 0) + w * soft.get(k, 0) for k in {**o['detail'], **soft}}; return o


# whole body, one full step each. The game adds a share of them.
SHAPES = {'heavy': lambda r: spec(r, weight=.86), 'light': lambda r: spec(r, weight=.12), 'tall': lambda r: spec(r, height=r['height'] + .2), 'short': lambda r: spec(r, height=r['height'] - .2),
          'strong': lambda r: spec(r, muscle=.85), 'old': lambda r: spec(r, ages={'old': 1}), 'mid': lambda r: spec(r, ages={'old': .45, 'young': .55}), 'child': lambda r: kid(r, 1), 'teen': lambda r: kid(r, .4)}

# face features, one full step to each side ('+' and '-'), shared by both sexes
FEATURES = {
    'eyeSize': {'eyes/*eye-scale|decr|incr': .75}, 'eyeOpen': {'eyes/*eye-height2|decr|incr': .85, 'eyes/*eye-height1|decr|incr': .5, 'eyes/*eye-height3|decr|incr': .5}, 'eyeTilt': {'eyes/*eye-corner1|down|up': .85, 'eyes/*eye-corner2|down|up': -.45},
    'eyeFold': {'eyes/*eye-eyefold|down|up': .7}, 'eyeWide': {'eyes/*eye-push1|in|out': .6, 'eyes/*eye-push2|in|out': .5}, 'eyeApart': {'eyes/*eye-trans|in|out': .7}, 'eyeInner': {'eyes/*eye-epicanthus|in|out': .7}, 'eyeBag': {'eyes/*eye-bag|decr|incr': .8},
    'noseWidth': {'nose/nose-width1|decr|incr': .35, 'nose/nose-width2|decr|incr': .45, 'nose/nose-width3|decr|incr': .5, 'nose/nose-flaring|decr|incr': .3}, 'noseLength': {'nose/nose-scale-vert|decr|incr': .45}, 'noseBridge': {'nose/nose-greek|decr|incr': .5, 'nose/nose-hump|decr|incr': .35}, 'noseTip': {'nose/nose-point|down|up': .55}, 'noseVolume': {'nose/nose-volume|decr|incr': .5, 'nose/nose-point-width|decr|incr': .4},
    'mouthWidth': {'mouth/mouth-scale-horiz|decr|incr': .45}, 'lipUpper': {'mouth/mouth-upperlip-volume|decr|incr': .55, 'mouth/mouth-upperlip-height|decr|incr': .3}, 'lipLower': {'mouth/mouth-lowerlip-volume|decr|incr': .55, 'mouth/mouth-lowerlip-height|decr|incr': .3}, 'mouthTilt': {'mouth/mouth-angles|down|up': .45}, 'mouthHeight': {'mouth/mouth-trans|down|up': .4},
    'jawWidth': {'chin/chin-width|decr|incr': .5, 'chin/chin-bones|decr|incr': .5}, 'chinHeight': {'chin/chin-height|decr|incr': .45}, 'chinForward': {'chin/chin-prominent|decr|incr': .5}, 'cheekBone': {'cheek/*cheek-bones|decr|incr': .55}, 'cheekFull': {'cheek/*cheek-volume|decr|incr': .7, 'cheek/*cheek-inner|decr|incr': .3},
    'headWidth': {'head/head-scale-horiz|decr|incr': .45}, 'headLength': {'head/head-scale-vert|decr|incr': .4}, 'faceFull': {'head/head-fat|decr|incr': .55}, 'browHeight': {'eyebrows/eyebrows-trans|down|up': .15}, 'browTilt': {'eyebrows/eyebrows-angle|down|up': .5}, 'forehead': {'forehead/forehead-scale-vert|decr|incr': .5}, 'earSize': {'ears/*ear-scale|decr|incr': .5},
    'eyeHeight': {'eyes/*eye-trans|down|up': .4}, 'eyeSlant': {'eyes/*eye-eyefold-angle|down|up': .6}, 'browOut': {'eyebrows/eyebrows-trans|backward|forward': .6}, 'temple': {'forehead/forehead-temple|decr|incr': .6}, 'foreheadOut': {'forehead/forehead-trans|backward|forward': .4, 'forehead/forehead-nubian|decr|incr': .25},
    'noseCurve': {'nose/nose-curve|concave|convex': .5}, 'noseBase': {'nose/nose-base|down|up': .5}, 'nostrils': {'nose/nose-nostrils-width|decr|incr': .6}, 'noseOut': {'nose/nose-scale-depth|decr|incr': .4},
    'cupid': {'mouth/mouth-cupidsbow|decr|incr': .7, 'mouth/mouth-cupidsbow-width|decr|incr': .3}, 'mouthOut': {'mouth/mouth-trans|backward|forward': .4}, 'lipWide': {'mouth/mouth-upperlip-width|decr|incr': .5, 'mouth/mouth-lowerlip-width|decr|incr': .5}, 'philtrum': {'mouth/mouth-philtrum-volume|decr|incr': .6}, 'laughLines': {'mouth/mouth-laugh-lines|in|out': .5},
    'jawDrop': {'chin/chin-jaw-drop|decr|incr': .5}, 'chinCleft': {'chin/chin-cleft|decr|incr': .5}, 'headDepth': {'head/head-scale-depth|decr|incr': .4}, 'earOut': {'ears/*ear-wing|decr|incr': .6}, 'underChin': {'neck/neck-double|decr|incr': .7}}
FORMS = {'round': {'head/head-round': .8}, 'square': {'head/head-square': .7}, 'long': {'head/head-rectangular': .8}, 'heart': {'head/head-invertedtriangular': .7}, 'diamond': {'head/head-diamond': .7}, 'oval': {'head/head-oval': .6}, 'vline': {'slim': dict(cheek=.0006, jaw=.0035), 'neck': dict(slim=.03)}}

def blend(own, **features):
    """Targets of some features, each by a share of its step, on top of single targets."""
    o = dict(own)
    for k, x in features.items():
        for t, w in FEATURES[k].items(): o[t] = o.get(t, 0) + w * x
    return o


# What every woman and every man of the game starts from. The reference faces above stay as they are, because hair, collars and
# hats are fitted to them, so this step is added in the game like any other form (faces.js always asks for it).
# Size of the skull. Men: 16.1 cm wide and 19.2 long, mean of 289 Koreans of 18 to 35 (koreascience.or.kr CFKO200436036090484).
# Heads of Koreans are .84 to .89 as wide as long (Size Korea). The women's width and length are estimated from that share.
SKULL = {'f': dict(top=.107, wide=.152, back=.157), 'm': dict(top=.116, wide=.160, back=.168)}
FORMS['fair-f'], FORMS['fair-m'] = {'head': 'w1'}, {'head': 'm6'}          # finished heads that our points were fitted to, see heads.py
# More finished heads, each as the change from the first one of its sex. A face is one of them, or a mix of two.
HEADS = {'f': ['w1', 'w2', 'w4', 'w5', 'w6', 'w7', 'w8', 'ws'], 'm': ['m6', 'm8', 'm9', 'm7', 'm10', 'm11', 'ms']}
for first, *rest in HEADS.values(): FORMS.update({k: {'head': k, 'off': first} for k in rest})


U = 'expression/units/asian/'
EXPRESSIONS = {'blink': {'close': {k: FORMS['fair-' + k] for k in 'fm'}}, 'smile': {U + 'mouth-corner-puller': .44, U + 'mouth-retraction': .36, 'mouth/mouth-scale-horiz|decr|incr': .25, U + 'eye-left-slit': .4, U + 'eye-right-slit': .4, 'cheek/*cheek-trans|down|up': .6, 'cheek/*cheek-volume|decr|incr': .45, 'eyes/*eye-bag|decr|incr': .25}, 'open': {U + 'mouth-open': .5, U + 'mouth-elevation': .35}, 'round': {U + 'mouth-pursing': .7, U + 'mouth-open': .2},
               'brows': {U + 'eyebrows-left-up': .6, U + 'eyebrows-right-up': .6, U + 'eye-left-opened-up': .4, U + 'eye-right-opened-up': .4}, 'frown': {U + 'eyebrows-left-down': .8, U + 'eyebrows-right-down': .8, U + 'mouth-compression': .3}, 'sad': {U + 'eyebrows-left-inner-up': .9, U + 'eyebrows-right-inner-up': .9, U + 'mouth-depression': .6}}

# clothes: how the piece is sewn, what it is worn over while it is draped, how it is painted, and the colours it comes in (tints of the painted cloth)
FINE = dict(gap=.007, folds=dict(arm=.9, body=.35), broad=dict(bend=9., stiff=((.045, 12.), (.09, 50.)), steps=500), small=dict(bend=6., stiff=((.022, 9.), (.045, 30.)), steps=200))          # wool cloth: fewer, rounder folds
DENIM = dict(gap=.004, folds=1.15, broad=dict(bend=8., stiff=((.040, 12.), (.08, 50.)), steps=600))
COTTON = dict(gap=.004, folds=dict(arm=1.15, body=.9), more=.004)
FLEECE = dict(gap=.005, folds=dict(arm=1.2, body=1.1), broad=dict(bend=7., stiff=((.040, 10.), (.08, 45.)), steps=600))
FIT = dict(chestEase=.16, hipsEase=.12, bicepsEase=.22, lengthBonus=.08)
WARDROBE = {
    'jeans': dict(kind='trousers', layer=1, paint='jeans', sew={'f': dict(lengthBonus=-.045, narrow=(.9, .86)), 'm': dict(lengthBonus=-.045)}, look=dict(wash=(.14, .21, .33), pale=(.36, .46, .6))),
    'jeans-dark': dict(like='jeans', paint='jeans', look=dict(wash=(.045, .047, .055), pale=(.10, .10, .11), thread=(.05, .05, .055), fade=.2)),
    'sweater': dict(kind='sweater', layer=2, over=['jeans'], paint='knit', sew={'f': {**FIT, 'sleeveLengthBonus': -.06}, 'm': {**FIT, 'sleeveLengthBonus': -.03}}, look=dict(colour=(.62, .60, .57))),
    'sweater-v': dict(kind='pullover', layer=2, over=['jeans', 'shirt'], paint='knit', sew={}, look=dict(colour=(.62, .60, .57))),          # room for a shirt below
    'shirt': dict(kind='shirt', layer=1.5, over=['jeans'], paint='shirting', sew={}, look=dict()),
    'tee': dict(kind='tee', layer=2, over=['jeans'], paint='tshirt', sew={}, look=dict()),
    'blouse': dict(kind='blouse', layer=1.5, over=['jeans'], paint='shirting', sew={}, look=dict()),
    'hoodie': dict(kind='hoodie', layer=2, over=['jeans'], paint='sweat', sew={}, look=dict()),
    'cardigan': dict(kind='cardigan', layer=3, over=['jeans', 'shirt'], paint='cardigan', sew={}, look=dict()),
    'fleece': dict(kind='fleece', layer=4, over=['jeans', 'sweater'], paint='pile', sew={}, look=dict()),
    'vest': dict(kind='vest', layer=4, over=['jeans', 'sweater'], paint='quilted', sew={}, look=dict(colour=(.58, .57, .55), zip_=(.42, .41, .40))),
    'blazer': dict(kind='blazer', layer=3, over=['jeans', 'shirt'], paint='tailoring', sew={'m': dict(sleeveLengthBonus=-.020)}, look=dict()),
    'coat-long': dict(kind='coat', layer=4, over=['jeans', 'sweater'], paint='tailoring', sew={}, look=dict(rows=4, pitch=.13, r=.0135, wide=.092, flap=-.52, pocket=(.040, .190), fh=.060, welt=False, amt=.8, fuzz=.5, fleck=.07, pad=.006)),
    'puffer-long': dict(kind='coat', layer=4, over=['jeans', 'sweater'], paint='quilted', sew={'any': dict(padded=True)}, look=dict(colour=(.60, .59, .57), zip_=(.42, .41, .40))),
    'puffer': dict(kind='puffer', layer=4, over=['jeans', 'sweater'], paint='quilted', sew={'m': dict(chestEase=.25, hipsEase=.27, bicepsEase=.42, shoulderEase=-.01)}, look=dict(colour=(.62, .61, .59), zip_=(.5, .49, .47))),
    'coat': dict(kind='coat', layer=4, over=['jeans', 'sweater'], paint='tailoring', sew={'any': dict(v=.25, low=.65, draft=dict(cutaway=0., longer=.20, flare=.024), hipsEase=.27)}, look=dict(rows=4, pitch=.125, r=.0125, wide=.086, flap=-.50, pocket=(.042, .182), fh=.058, welt=False, amt=.8, fuzz=.5, fleck=.07, pad=.006)),
    'knit-fit': dict(kind='knit-top', layer=2, over=['slacks-high'], paint='knit', sew={'f': dict(low=-.085, fine=dict(spots={'sleeve': [(.12, .10, .05)], 'front': [(.12, .10, .04)], 'back': [(.12, .12, .05)]})),
        'm': dict(low=-.135, chest=.09, waist=.15, hips=.07, bust=.01, neck=(.010, .075, .016), bicep=.06, wrist=.055, rib=.055, cuff=.055, collar=.022, fine=dict(spots={'sleeve': [(.12, .10, .05)], 'front': [(.12, .10, .04)], 'back': [(.12, .12, .05)]}))}, look={}),
    'knit-easy': dict(kind='knit-top', layer=2, over=['slacks-high'], paint='knit', sew={'f': dict(low=-.135, chest=.09, waist=.16, hips=.07, bicep=.06, wrist=.055, bust=.05, longer=.010, rib=.050, cuff=.050, fine=COTTON), 'm': dict(low=-.155, chest=.13, waist=.20, hips=.10, bust=.01, neck=(.010, .075, .016), bicep=.08, wrist=.065, out=.006, rib=.055, cuff=.055, collar=.022, fine=COTTON)}, look={}),
    'slacks-full': dict(kind='trousers', layer=1, paint='slacks', sew={'f': dict(lengthBonus=-.136, narrow=(1.12, 1.20), seatEase=.04, fine=DENIM), 'm': dict(lengthBonus=-.136, narrow=(1.10, 1.12), seatEase=.04, fine=DENIM)}, look={}),
    'coat-mid': dict(kind='coat', layer=4, over=['slacks-high', 'knit-fit'], paint='tailoring', sew={'any': dict(own=True, low=-.42, v=.13, flare=.012, fine=FINE)}, look={}),
    'puffer-hip': dict(kind='puffer', layer=4, over=['slacks-high', 'knit-fit'], paint='quilted', sew={'f': dict(own=True, low=-.20, longer=.026, bust=.07, chest=.26, waist=.36, hips=.24, bicep=.19), 'm': dict(own=True, low=-.235, chest=.26, waist=.36, hips=.26, bicep=.19)}, look={}),
    'jeans-straight': dict(kind='trousers', layer=1, paint='jeans', sew={'f': dict(lengthBonus=-.112, narrow=(.94, .88), fine=DENIM), 'm': dict(lengthBonus=-.146, narrow=(.93, .82), fine=DENIM)}, look=dict(wash=(.14, .21, .33), pale=(.36, .46, .6))),
    'jeans-full': dict(like='jeans-straight', sew={'f': dict(lengthBonus=-.136, narrow=(1.12, 1.20), seatEase=.04, fine=DENIM), 'm': dict(lengthBonus=-.136, narrow=(1.12, 1.14), seatEase=.04, fine=DENIM)}),
    'shirt-oxford': dict(kind='shirt', layer=1.5, over=['slacks-high'], paint='shirting', sew={'f': dict(own=True, low=-.165, bust=.05, longer=.018, waist=.19, hips=.11, fine=COTTON), 'm': dict(own=True, low=-.185, chest=.13, waist=.15, hips=.09, bust=.02, bicep=.09, fine=COTTON)}, look=dict()),
    'hoodie-boxy': dict(kind='hoodie', layer=2, over=['slacks-high'], paint='sweat', sew={'f': dict(own=True, fine=FLEECE), 'm': dict(own=True, low=-.165, fine=FLEECE)}, look=dict()),
    'jacket-crop': dict(kind='jacket', layer=4, over=['slacks-high', 'knit-fit'], paint='shell', sew={'f': dict(own=True, low=-.115, longer=.028, bust=.07, fine=FINE), 'm': dict(own=True, low=-.165, fine=FINE)}, look=dict(rib=False, weave='twill', rough=.88)),
    'puffer-crop': dict(kind='puffer', layer=4, over=['slacks-high', 'knit-fit'], paint='quilted', sew={'f': dict(own=True, low=-.135, longer=.030, bust=.07), 'm': dict(own=True, low=-.185)}, look=dict(puff=.016, pitch=.078, colour=(.62, .61, .59), zip_=(.5, .49, .47))),
    'skirt-slim': dict(kind='skirt', layer=1, knees=-.05, paint='skirt', sew={'f': dict(shape='straight', length=.74, flare=.045, room=.004)}, look={}),
    'dress-shirt': dict(kind='dress', layer=1, knees=-.05, paint='shirting', sew={'f': dict(own=True, collar_of='shirt', fine={**COTTON, 'gap': .007})}, look={}),
    'blazer-sharp': dict(kind='blazer', layer=3, over=['slacks-high', 'knit-fit'], paint='tailoring', sew={'f': dict(own=True, fine=FINE), 'm': dict(own=True, low=-.235, waist=.20, bust=.02, longer=.008, fine=FINE)}, look=dict()),
    'coat-wool': dict(kind='coat', layer=4, over=['slacks-high', 'knit-fit'], paint='tailoring', sew={'any': dict(own=True, v=.13, fine=FINE)}, look=dict(rows=3, pitch=.13, r=.0125, wide=.092, flap=-.56, pocket=(.050, .195), fh=.055, welt=False, amt=.8, fuzz=.5, fleck=.05, pad=.006)),
    'coat-mac': dict(kind='coat', layer=4, over=['slacks-high', 'knit-fit'], paint='mac', sew={'f': dict(own=True, closed=True, collar_of='mac', low=-.555, longer=.022, bust=.07, chest=.22, waist=.34, hips=.24, bicep=.14, wrist=.115, scye=.032, out=.014, drop=.004, sleeve=.012, flare=.012, neck=(.006, .075, .012), fine=FINE),
        'm': dict(own=True, closed=True, collar_of='mac', low=-.560, longer=.014, chest=.22, waist=.32, hips=.23, bicep=.14, wrist=.115, scye=.032, out=.014, drop=.004, sleeve=.012, flare=.010, neck=(.006, .075, .012), fine=FINE)}, look={}),
    'coat-lab': dict(like='coat-wool', sew={'any': dict(own=True, fine=FINE)}),          # a lab coat opens lower
    'slacks-high': dict(kind='trousers', layer=1, paint='slacks', sew={'f': dict(lengthBonus=-.108, narrow=(1.0, .98), fine=dict(spots={k: [(.10, .06, .02)] for k in 'FB'})),
        'm': dict(lengthBonus=-.134, narrow=(.94, .80), fine=dict(spots={k: [(.06, .04, .02)] for k in 'FB'}))}, look={}),
    'slacks': dict(kind='trousers', layer=1, paint='slacks', sew={'f': dict(lengthBonus=-.062, narrow=(.90, .80)), 'm': dict(lengthBonus=-.090, narrow=(.94, .84))}, look={}),
    'slacks-wide': dict(like='slacks', sew={'f': dict(lengthBonus=-.066, narrow=(1.14, 1.28), seatEase=.05), 'm': dict(lengthBonus=-.070, narrow=(1.12, 1.20), seatEase=.05)}),
    'chinos': dict(kind='trousers', layer=1, paint='cotton', sew={'f': dict(lengthBonus=-.075, narrow=(.92, .84)), 'm': dict(lengthBonus=-.065, narrow=(.95, .86))}, look={}),
    'cargo': dict(kind='trousers', layer=1, paint='cotton', sew={'any': dict(lengthBonus=-.060, narrow=(1.10, 1.04), seatEase=.06)}, look=dict(cargo=True)),
    'joggers': dict(kind='trousers', layer=1, paint='track', sew={'any': dict(lengthBonus=-.055, narrow=(1.04, .92), seatEase=.07, crotchDrop=.04, rib=.055)}, look={}),
    'shorts': dict(kind='trousers', layer=1, paint='cotton', sew={'f': dict(narrow=(1.12, 1.1), seatEase=.05, crop=.60), 'm': dict(narrow=(1.08, 1.05), seatEase=.05, crop=.55)}, look={}),
    'skirt-long': dict(kind='skirt', layer=1, paint='skirt', sew={'f': dict(shape='flared', length=.74, ratio=.25)}, look={}),
    'skirt-pleats': dict(like='skirt-long', sew={'f': dict(shape='flared', length=.70, ratio=.29)}, look=dict(pleats=64)),
    'skirt-knee': dict(kind='skirt', layer=1, knees=-.11, paint='skirt', sew={'f': dict(shape='straight', length=.54, flare=.035, room=.004)}, look={}),
    'dress-knit': dict(kind='dress', layer=1, knees=-.10, paint='knit', sew={'f': dict(chestEase=.12, hipsEase=.16, bicepsEase=.20, sleeveLengthBonus=-.05)}, look=dict(colour=(.62, .60, .57))),
    # work
    'work-vest': dict(kind='work-vest', layer=5, over=['jeans', 'jacket-work'], paint='safety', sew={'any': dict(chestEase=.36, hipsEase=.38, shoulderEase=.02)}, look={}),
    'police-shirt': dict(kind='shirt', layer=1.5, over=['jeans'], paint='shirt_paint', sew={}, look=dict(pockets=2, tabs=True, badge=(.10, .14, .26))),
    'police-shirt-short': dict(kind='shirt-short', layer=1.5, over=['jeans'], paint='shirt_paint', sew={}, look=dict(pockets=2, tabs=True, badge=(.10, .14, .26))),
    'jacket-leather': dict(kind='jacket', layer=4, over=['jeans', 'sweater'], paint='hide', sew={'any': dict(lengthBonus=.23)}, look={}),
    'jacket-work': dict(kind='jacket', layer=4, over=['jeans', 'sweater'], paint='shell', sew={'any': dict(collar=.055, chestEase=.28, hipsEase=.28, bicepsEase=.42, lengthBonus=.20, cuff=.050, cuffEase=.7)}, look=dict(pockets=2, rib=False, weave='twill', rough=.88)),
    'jacket-rider': dict(kind='jacket', layer=4, over=['jeans', 'sweater'], paint='shell', sew={'any': dict(collar=.060, chestEase=.28, hipsEase=.26, bicepsEase=.44, lengthBonus=.17, cuff=.030, cuffEase=.7)}, look=dict(bands=(.10,), yoke=(.16, .17, .18), rib=False)),
    'overalls': dict(kind='trousers', layer=2.5, paint='bib_cloth', sew={'f': dict(lengthBonus=-.055, narrow=(1.04, 1.02), seatEase=.07, waistEase=.05, bib=.225), 'm': dict(lengthBonus=-.055, narrow=(1.04, 1.02), seatEase=.07, waistEase=.05, bib=.25)}, look=dict(paint='jeans', wash=(.14, .21, .33), pale=(.36, .46, .6), fade=.25)),
    'apron': dict(kind='apron', layer=4, over=['jeans', 'tee'], paint='bib_cloth', sew={}, look=dict(paint='apron')),
    'scrubs': dict(kind='scrubs', layer=2, over=['jeans'], paint='jersey_top', sew={}, look=dict(pocket_=True, ribs=False, weave='twill')),
    'scrubs-pants': dict(kind='trousers', layer=1, paint='track', sew={'any': dict(lengthBonus=-.060, narrow=(1.12, 1.12), seatEase=.08)}, look={}),
    # sport and summer
    'track-top': dict(kind='jacket', layer=3, over=['jeans', 'sweater'], paint='shell', sew={'any': dict(rib=.050, cuff=.050, collar=.055, snug=(.88, .96, 1.18), bicepsEase=.40, chestEase=.25, hipsEase=.25, shoulderEase=.03, cuffEase=.55, lengthBonus=.17, sleeveLengthBonus=-.02)}, look=dict(side=(.86, .86, .84), weave='knit', rough=.8)),
    'track-pants': dict(kind='trousers', layer=1, paint='track', sew={'any': dict(lengthBonus=-.060, narrow=(1.02, .95), seatEase=.06, rib=.040)}, look=dict(side=(.86, .86, .84))),
    'tee-stripe': dict(like='tee', paint='jersey_top', look=dict(stripes=((.07, .09, .16), .011, .024))),
    'tank': dict(kind='tank', layer=2, over=['jeans'], paint='jersey_top', sew={}, look={}),
    'shirt-short': dict(kind='shirt-short', layer=2, over=['jeans'], paint='shirt_paint', sew={}, look=dict(pockets=1)),
    'shirt-beach': dict(like='shirt-short', sew={'any': dict(chestEase=.27, hipsEase=.27, bicepsEase=.42)}, look=dict(colour=(.10, .27, .33), prints=((.62, .60, .50), (.20, .42, .22), (.70, .30, .16)))),
    # school
    'vest-knit': dict(kind='tank', layer=2, over=['jeans', 'shirt'], paint='knit', sew={'any': dict(v=.185, depth=0, wide=.008, inn=.010, down=.020, rib=.055, collar=.022, band=.020, snug=(.95, .97, 1), chestEase=.20, hipsEase=.19, lengthBonus=.17)}, look=dict(colour=(.62, .60, .57))),
    'shirt-tie': dict(like='shirt', paint='shirt_paint', look=dict(tie=(.09, .11, .22))),
    'blouse-ribbon': dict(like='shirt', paint='shirt_paint', look=dict(bow=(.34, .05, .07))),
    'skirt-school': dict(like='skirt-long', knees=-.09, sew={'f': dict(shape='flared', length=.47, ratio=.215)}, look=dict(pleats=36)),
    # dresses and short skirts
    'skirt-short': dict(kind='skirt', layer=1, knees=-.11, paint='skirt', sew={'f': dict(shape='straight', length=.455, flare=.12)}, look=dict(weave='twill')),
    'dress-long': dict(kind='dress', layer=1, paint='jersey_top', sew={'f': dict(length=.92, flare=.80, chestEase=.10, hipsEase=.18, bicepsEase=.24, rib=0, cuff=0, collar=.018, sleeves=.36)}, look={}),
    'dress-summer': dict(kind='dress', layer=1, knees=-.08, paint='jersey_top', sew={'f': dict(length=.62, flare=.44, chestEase=.08, hipsEase=.18, rib=0, cuff=0, collar=.012, sleeves=0, neck=dict(depth=.045, wide=.030, back=.03))}, look={}),
    'tunic': dict(kind='dress', layer=2, over=['jeans'], paint='jersey_top', sew={'any': dict(length=.42, flare=.14, chestEase=.20, hipsEase=.26, bicepsEase=.36, cuffEase=.6, rib=0, cuff=0, collar=.018)}, look=dict(weave='twill')),
    'lab-coat': dict(like='coat-long', over=['jeans', 'shirt'], look=dict(colour=(.80, .80, .79), button=(.62, .62, .60), rows=3, pitch=.13, r=.0095, wide=.080, flap=-.52, pocket=(.040, .190), fh=.030, welt=True, weave='twill', amt=.3, fuzz=.02, fleck=.01, pad=.002)),
    # street
    'jeans-wide': dict(like='jeans', sew={'any': dict(lengthBonus=-.095, narrow=(1.16, 1.30), seatEase=.05)}, look=dict(wash=(.22, .30, .43), pale=(.44, .54, .66), fade=.5)),
    'jeans-barrel': dict(like='jeans', sew={'f': dict(lengthBonus=-.115, narrow=(1.34, 1.02), seatEase=.06), 'm': dict(lengthBonus=-.140, narrow=(1.32, 1.04), seatEase=.07, fine=DENIM)}, look=dict(wash=(.10, .13, .20), pale=(.26, .33, .44))),
    'sweatpants': dict(kind='trousers', layer=1, paint='track', sew={'any': dict(lengthBonus=-.095, narrow=(1.16, 1.18), seatEase=.07, crotchDrop=.02)}, look={}),
    'sweatshirt': dict(kind='sweater', layer=2, over=['jeans'], paint='jersey_top', sew={'any': dict(rib=.060, cuff=.060, collar=.024, snug=(.88, .88, 1.15), chestEase=.27, hipsEase=.26, bicepsEase=.42, cuffEase=.55, shoulderEase=.03, lengthBonus=.08, sleeveLengthBonus=-.03)}, look={}),
    'hoodie-zip': dict(kind='zip-hoodie', layer=3, over=['jeans', 'shirt'], paint='shell', sew={}, look=dict(weave='knit', rough=.95)),
    'windbreaker': dict(kind='zip-hoodie', layer=4, over=['jeans', 'sweater'], paint='shell', sew={'any': dict(rib=.028, cuff=.028, chestEase=.34, hipsEase=.32, bicepsEase=.52, lengthBonus=.16)}, look=dict(yoke=(.20, .21, .23))),
    'jacket-varsity': dict(kind='jacket', layer=4, over=['jeans', 'sweater'], paint='shell', sew={'any': dict(rib=.060, cuff=.055, collar=.034, snug=(.90, .94, 1.25), chestEase=.30, hipsEase=.28, bicepsEase=.46, shoulderEase=.04, lengthBonus=.13)}, look=dict(colour=(.055, .070, .130), sleeves=(.66, .63, .55), snaps=(.60, .58, .52), weave='wool', rough=.86)),
    'jacket-varsity-green': dict(like='jacket-varsity', look=dict(colour=(.040, .095, .065), sleeves=(.66, .63, .55), snaps=(.60, .58, .52), weave='wool', rough=.86)),
    'puffer-short': dict(like='puffer', sew={'any': dict(lengthBonus=.10, chestEase=.36, hipsEase=.34, bicepsEase=.64, shoulderEase=.04)}, look=dict(puff=.016, pitch=.078, colour=(.62, .61, .59), zip_=(.5, .49, .47))),
    'puffer-light': dict(kind='cardigan', layer=3, over=['jeans', 'sweater'], paint='quilted', sew={'any': dict(rib=0, cuff=0, collar=.014, v=.17, chestEase=.26, hipsEase=.24, bicepsEase=.42, lengthBonus=.24)}, look=dict(puff=.006, pitch=.046, colour=(.60, .59, .57), zip_=(.42, .41, .40))),
    'cardigan-crop': dict(like='cardigan', sew={'f': dict(lengthBonus=.09, chestEase=.14, hipsEase=.14, bicepsEase=.28)}),
    'skirt-denim': dict(kind='skirt', layer=1, knees=-.05, paint='skirt', sew={'f': dict(shape='straight', length=.80, flare=.16)}, look=dict(weave='twill', colour=(.22, .30, .43))),
    # what teens and people in their twenties wear now, see now_paint.py
    'jacket-field': dict(kind='jacket', layer=4, over=['slacks-high', 'knit-fit'], paint='field', sew={'f': dict(own=True, rib=0, cuff=0, collar=.060, low=-.285, longer=.036, bust=.07, chest=.22, waist=.24, hips=.18, bicep=.15, wrist=.12, fine=FINE), 'm': dict(own=True, rib=0, cuff=0, collar=.060, low=-.300, longer=.016, chest=.23, waist=.24, hips=.20, bicep=.15, wrist=.12, fine=FINE)}, look={}),
    'jacket-shearling': dict(kind='jacket', layer=4, over=['slacks-high', 'knit-fit'], paint='shearling', sew={'f': dict(own=True, rib=0, cuff=0, collar=0, collar_of='fold', low=-.150, longer=.040, bust=.07, chest=.24, waist=.28, hips=.20, bicep=.18, wrist=.15, fine=FINE), 'm': dict(own=True, rib=0, cuff=0, collar=0, collar_of='fold', low=-.200, longer=.022, chest=.25, waist=.27, hips=.21, bicep=.18, wrist=.15, fine=FINE)}, look=dict(colour=(.098, .054, .031))),
    'jacket-fur': dict(kind='jacket', layer=4, over=['slacks-high', 'knit-fit'], paint='fur', sew={'f': dict(own=True, rib=0, cuff=0, collar=0, collar_of='fold', low=-.135, longer=.040, bust=.07, chest=.24, waist=.28, hips=.20, bicep=.19, wrist=.16, fine=FINE)}, look={}),
    'jacket-suede': dict(kind='jacket', layer=4, over=['slacks-high', 'knit-fit'], paint='suede', sew={'f': dict(own=True, rib=.055, cuff=.050, collar=.050, low=-.110, longer=.028, bust=.07, fine=FINE), 'm': dict(own=True, rib=.060, cuff=.055, collar=.050, low=-.150, fine=FINE)}, look={}),
    'sweatshirt-number': dict(like='sweatshirt', paint='numbered', look={}),
    # ready-made, see ready.py
    'jacket-denim': dict(kind='jacket', ready='web/Denim_Jacket/denim_jacket', layer=4, over=['jeans', 'tee'], paint='ready', fit=dict(gap=.012, loose=.006), look=dict(level=1.5)),
    'skirt-plaid': dict(kind='skirt', ready='web/Elvs_Pleated_Plaid_Miniskirt1/pleated_skirtelv1', cage='skirt-short', layer=1, knees=-.11, paint='ready', fit=dict(split=0, longer=.07, thin=.6), look=dict(plain=.46, even=False)),
    'skirt-tiered': dict(kind='skirt', ready='skirts01_cc0/toigo_tiered_mini_skirt', cage='skirt-short', layer=1, knees=-.11, paint='ready', fit=dict(split=0), look=dict(plain=.62)),
    'sweater-cable': dict(kind='sweater', ready='shirts02_ccby/mindfront_knitted_sweater_01', layer=2, over=['jeans', 'tee'], paint='ready', fit=dict(gap=.008, loose=.008), look=dict(weave='knit', fuzz=.4, amt=.5)),
    'cardigan-nordic': dict(kind='cardigan', ready='shirts02_ccby/mindfront_lusekofta', layer=3, over=['jeans', 'tee'], paint='ready', fit=dict(gap=.010, loose=.007), look=dict(weave='knit', fuzz=.4, amt=.5)),
    'sweater-aran': dict(kind='sweater', ready='shirts02_ccby/mindfront_knitted_sweater_02', layer=2, over=['jeans', 'tee'], paint='ready', fit=dict(gap=.008, loose=.008), look=dict(plain=.6, weave='knit', fuzz=.4, amt=.5)),
    'top-shoulder': dict(kind='sweater', ready='shirts02_ccby/punkduck_off-shoulder_long-sleeve_top', bare=True, layer=2, paint='ready', fit=dict(gap=.005), look=dict(weave='knit')),
    'top-crop': dict(kind='sweater', ready='shirts03_ccby/punkduck_high_neck_crop_top', layer=2, paint='ready', fit=dict(gap=.004), look=dict(plain=.6, drawing=0, relief=0, weave='knit', amt=.6)),
    'top-strap': dict(kind='sweater', ready='shirts03_ccby/punkduck_v_neck_top', layer=2, paint='ready', fit=dict(gap=.004), look=dict()),
    'blouse-tied': dict(kind='sweater', ready='shirts03_ccby/punkduck_sleeveless_shirt', layer=2, paint='ready', fit=dict(gap=.005), look=dict()),
    'polo': dict(kind='sweater', ready='shirts01_cc0/namuhekam_male_polo_shirt', layer=2, over=['jeans'], paint='ready', fit=dict(gap=.007, loose=.004), look=dict(plain=.7, weave='knit')),
    'shorts-denim': dict(kind='trousers', ready='pants03_ccby/punkduck_female_short_jeans', layer=1, paint='ready', fit=dict(gap=.004), look=dict(level=1.3)),
    'jeans-skinny': dict(kind='trousers', ready='pants02_ccby/punkduck_female_tight_jeans', layer=1, paint='ready', fit=dict(gap=.003), look=dict(level=1.2)),
    # hanbok
    'jeogori': dict(kind='jeogori', layer=2, over=dict(f=['chima'], m=['baji']), paint='silk', sew={'f': {}, 'm': dict(lengthBonus=.12, chestEase=.22, hipsEase=.24, sleeves=(.040, .125))}, look={}),
    'chima': dict(kind='chima', layer=1, paint='silk_skirt', sew={'f': {}}, look={}),
    'baji': dict(kind='trousers', layer=1, loose=True, paint='silk_trousers', sew={'any': dict(lengthBonus=-.050, narrow=(1.36, 1.55), seatEase=.12, crotchDrop=.05, rib=.050, grip=.50)}, look={}),
    'durumagi': dict(kind='robe', layer=4, over=['baji', 'sweater'], paint='silk', sew={'any': dict(longer=.64, flare=.085, lengthBonus=.12, chestEase=.28, hipsEase=.32, bicepsEase=.50, v=.17, sleeves=(.045, .130))}, look={}),
    'leggings': dict(kind='skin', layer=.3, paint='jersey', sew={}, look={}),
}
# Pieces drawn again for the bodies as they are now (block.py, fine.py). They keep the name, the colours and the prints under which
# everybody's wardrobe knows them. What was draped over the older cut still is, until it is drawn again itself.
RECUT = {'sweater': 'knit-easy', 'shirt': 'shirt-oxford', 'shirt-tie': 'shirt-oxford', 'blouse-ribbon': 'shirt-oxford', 'police-shirt': 'shirt-oxford', 'hoodie': 'hoodie-boxy', 'blazer': 'blazer-sharp', 'coat-long': 'coat-wool', 'coat': 'coat-mid', 'lab-coat': 'coat-lab', 'puffer': 'puffer-hip', 'puffer-short': 'puffer-crop',
         'jeans': 'jeans-straight', 'jeans-dark': 'jeans-straight', 'jeans-wide': 'jeans-full', 'slacks': 'slacks-high', 'slacks-wide': 'slacks-full', 'chinos': 'jeans-straight'}
PATTERNS = {*RECUT.values()}          # never sold under these names


def garment(name):
    whole = lambda k: {**WARDROBE[WARDROBE[k]['like']], **WARDROBE[k]} if 'like' in WARDROBE[k] else WARDROBE[k]
    g = whole(name); return g | {k: whole(RECUT[name])[k] for k in ('kind', 'sew', 'over') if k in whole(RECUT[name])} if name in RECUT else g


WARDROBE |= costumes.WARDROBE          # king, spacesuit and the other reward outfits
SHOES = {k: dict(paint='leather', layer=.5, look={}) for k in ('sneakers', 'runners', 'derby', 'ankle-boots', 'winter-boots', 'flats', 'pumps', 'slides', 'loafers', 'work-boots', 'gomusin', 'fur-boots', 'long-boots')}          # below trousers, above tights
SHOES |= {k: dict(paint='leather', ready=r if isinstance(r, dict) else dict(f=r, m=r), layer=.5, look=l) for k, r, l in (          # ready-made, see ready.py
    ('biker-boots', dict(f='shoes03_ccby/mindfront_shoes_biker_boots_female', m='shoes03_ccby/mindfront_shoes_biker_boots_male'), dict(weave='pores', fuzz=0, rough=.5)),
    ('slip-ons', 'shoes02_ccby/punkduck_comfortable_sneakers', dict()),
    ('mary-janes', 'shoes01_cc0/toigo_mj_cloth_shoes', dict()))}
HAIR = {'f': ['bob', 'bangs', 'long', 's-wave', 'mid', 'wave', 'bob-open', 'pony', 'pony-bangs', 'pony-low', 'tied-soft', 'tied-loose', 'bun', 'sleek', 'perm', 'girl-bob', 'pigtails', 'bun-top', 'braid', 'braids', 'half-up', 'hush', 'layered', 'layered-bob', 'layered-bangs', 'c-curl', 'short', 'silver', 'tassel', 'tassel-bangs', 'wolf', 'pigtails-low'], 'm': ['dandy', 'part', 'comma', 'down', 'crop', 'slick', 'swept', 'curls', 'thin', 'boy', 'leaf', 'side-part', 'up', 'buzz', 'thin-top', 'boy-short', 'shag', 'part-perm', 'ivy']}
