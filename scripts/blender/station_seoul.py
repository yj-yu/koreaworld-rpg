"""Bake Culture Station Seoul 284 and Seoul Station. Coordinates are local metres.
East faces glTF +X. See station_seoul.md for photo sources and inferred features.
Run Blender from the repository root. The output is a single static near asset.
"""
from math import cos, sin, pi, sqrt
from pathlib import Path
from random import Random
from tempfile import TemporaryDirectory
import json
import sys
import subprocess
import bpy
import numpy as np
from mathutils import Vector

ROOT = Path.cwd()
sys.path.insert(0, str(ROOT / 'scripts/blender'))
from gen_seoul_city_hall import Batch, TILES, UP, EAST, FRONT, UV
import station_seoul_relief as relief

shell = Batch('Backing', .76, .06, False)
steel = Batch('Trusses', .39, .54, False)
wall = Batch('BrickAndGranite', .8, .05, True)
glass = Batch('StationGlass', .27, .47, True)
lights = Batch('Wayfinding', .41, .22, True)
DOWN = (0, -1, 0)
SHADED, FROSTED = 6, 7  # small pane variants above and beside the entrance


def textures(path):
    """Matched albedo and evening tiles, built offline. One UV set for all surfaces."""
    color = np.zeros((512, 512, 4), dtype=np.float32)
    night = np.zeros_like(color)
    y, x = np.mgrid[0:64, 0:64]
    u, v = np.clip((x-3)/57, 0, 1), np.clip((y-3)/57, 0, 1)
    edge = np.minimum.reduce((u, 1-u, v, 1-v))
    grain = np.random.default_rng(1925).normal(0, .009, (64, 64))
    spill = .25 + .75*np.exp(-((u-.5)**2 / (.13+.27*v) + (v/.83)**2))

    def rgb(r, g, b, field=1):
        return np.asarray([r, g, b]) * np.asarray(field)[..., None]

    def tile(key, albedo, lamp=0):
        i = len(TILES)
        assert i < 64 and key not in TILES
        a, b = 64*(i % 8), 64*(i // 8)
        TILES[key] = a+3.5, b+3.5
        for target, col in [(color, albedo), (night, lamp)]:
            target[b:b+64, a:a+64, :3] = np.clip(col, 0, 255)/255
            target[b:b+64, a:a+64, 3] = 1

    for name, rows, width, base, warmth in [
        ('brick', 18, 8, (197, 129, 104), (120, 69, 39)),
        ('ashlar', 5, 3, (195, 184, 171), (210, 151, 81)),
        ('rock', 3, 2, (223, 213, 198), (155, 112, 77)),
        ('stone', 1, 1, (210, 203, 190), (133, 98, 62)),
        ('shade', 4, 2, (103, 96, 89), (64, 45, 33)),
    ]:
        row = v*rows+.05
        col = u*width + .5*np.floor(row)
        joint = (row % 1 < .091) | (col % 1 < .05)
        f = 1 + grain + .044*np.sin(19*np.floor(row)+7*np.floor(col))
        f *= np.where(joint, 1.13 if name == 'brick' else .76, 1)
        f *= 1-.33*np.exp(-17*(1-v))-.08*np.exp(-12*edge)
        # Soft floodlights graze the stone base, leaving the brick above dark.
        light = spill*f
        if name == 'ashlar':
            light = np.where(joint,.74,1)*(.39 + .8*np.exp(-((u-.5)**2/(.068+.13*v) + 2.05*v*v)))
        tile(name, rgb(*base, f), rgb(*warmth, light))
    # Projecting quoins change sides on alternate courses.
    f = (v*7 % 1 < .43) & (u < .73)
    tile('quoin', np.where(f[...,None], rgb(220,207,191,1+grain), rgb(192,125,101,1+grain)),
         np.where(f[...,None], rgb(155,113,77,spill), rgb(117,59,36,spill)))
    # The entrance posts catch cool soffit light and a warmer reflection
    # from the concourse. The other frames are non-emissive steel.
    glint = .39 + .35*v + .39*np.exp(-((u-.28)/.13)**2) - .19*(u>.76)
    metal = rgb(105,117,130,glint) + rgb(55,42,25,np.exp(-((v-.34)/.1)**2))
    for name, albedo, glow in [
        ('reveals', (55,48,43), (32,24,16)), ('iron', (57,68,71), 0),
        ('verdigris', (83,166,145), (49,104,94)), ('rib', (46,106,91), (39,74,63)),
        ('trim', (122,155,139), (64,85,73)), ('soffit', (113,119,121), 0),
        ('frame', (136,161,172), metal), ('alloy', (200,211,211), 0),
        ('dark', (37,48,54), 0), ('gold', (216,173,94), (208,146,68)),
        ('amber', (247,236,197), (255,194,103)), ('white', (247,250,242), (223,238,255)),
        ('cream', (231,225,209), (112,93,65)), ('steel', (91,115,124), 0),
    ]:
        tile(name, albedo, glow)
    # Paired upward washes on the stone lanterns at either side of the arch.
    # Keep the center dark behind the cutouts. Reuse the existing dark trim
    # across both wings to make room in the atlas for this one tile.
    seam = np.minimum(u,1-u)
    beam = np.exp(-((seam-.158)/(.094+.24*v))**2)
    ledge = .17 + .42*np.exp(-v*5.5)
    rise = ledge + beam*(.48 + .52*np.exp(-v*2.1))
    tile('uplight',rgb(210,203,190,(1-.22*np.exp(-16*edge))*np.where(abs(v-.5)<.014,.82,1)),
         rgb(249,197,132,np.minimum(1.21,rise)*(1-.13*np.exp(-20*edge))))
    # A continuous dial. The source has a cream face, dark 12 hour numerals,
    # and a much smaller inside scale. Draw the legible scale at atlas resolution.
    dx, dy = 57*(u-.5), 57*(v-.5)
    radius = np.hypot(dx, dy)
    ticks = np.cos(60*np.arctan2(dx, dy)) > .3
    ink = ((radius > 25) & ticks) | (radius > 27.5)
    font = ('75557', '26227', '71747', '71717', '55711', '74717', '74757', '71122', '75757', '75717')
    for hour in range(1, 13):
        a = pi*hour/6
        text = str(hour)
        left = int(round(28.5 + 20.3*sin(a) - 2*len(text) + 1.5))
        bottom = int(round(28.5 + 20.3*cos(a) - 2))
        for j, ch in enumerate(text):
            for k, mask in enumerate(font[int(ch)]):
                for bit in range(3):
                    if int(mask) & (4 >> bit):
                        ink[bottom+7-k, left+3+4*j+bit] = True
    def paint(mask, yes, no):
        return np.where(mask[..., None], yes, no)
    tile('clock', paint(ink, rgb(26,28,29), rgb(251,243,218,1-.14*(radius/29)**4)),
         paint(ink, rgb(12,11,8), rgb(255,232,182)))
    # Copper, slate returns and framing. The darker edges under the rolled
    # courses are baked into the tiles rather than applied in a fragment shader.
    patina = .94+.08*np.cos(5*u)+.04*np.sin(29*u+v)+.025*np.cos(55*u)
    patina *= np.where(seam<.022,.65,1)*np.where(v<.022,.81,1)
    tile('copper', rgb(104,183,152,patina), rgb(85,200,168,patina*(1-.44*v)))
    slate = (1-.15*v)*np.where(x%14<2,.55,1)
    tile('slate', rgb(104,113,111,slate))
    tile('vault', rgb(188,200,208,np.where(x%9==0,.72,.97)))
    tile('louvers', rgb(104,117,123,.58+.42*np.sin(y*.71)**2))
    # Color bands within the old sash suggest curtains and reflected sky.
    for i in range(4):
        bars = (edge<.063) | (abs(v-.72)<.018) | (abs(u-.5)<.022)
        transom = (abs(v-.91)<.016) | (abs(u*4%1-.5)>.46)
        sky = (.8+.22*v+.31*(v>.73)+.17*np.sin(6*u+i))*(.65+.35*np.clip(edge*9,0,1))
        frame = rgb(100,132,114,np.where(bars,1,.84))
        tile('old'+str(i),paint(bars|transom,frame,rgb(60,79,86,sky)),
             rgb(251,190,117,np.where(bars|transom,.09,(.58+.42*v)*[.16,.64,.45,.24][i])))
    # The radial fanlight and the big east arch each use one continuous image.
    rr = np.hypot(2*u-1,v)
    glazing = .93+.25*v+.14*np.cos(8*u)+.16*(u>.62)
    # An illuminated stone rim around the glazing is brighter than its center.
    rim = np.exp(-9*np.abs(rr-1))
    tile('fan',rgb(155,145,125,glazing),rgb(255,205,122,(.43+.66*rim)*glazing))
    tile('arch',rgb(74,86,102,glazing),rgb(107,77,44,.7-.44*v+.3*seam))
    inset = np.hypot((u-.5)*2,(v-.5)*1.86)
    ring = (abs(inset-.84)<.093)|(v<.094)|(v>.94)
    tile('ring',paint(ring,rgb(34,39,41),rgb(87,103,122)),
         rgb(34,28,19,np.where(ring,.13,1)))
    # Cast metal grille below the old clock, stone arch and timber door head.
    diamond = abs(abs(2*u-1)-abs(2*v-1))<.106
    lattice = diamond | (edge < .077) | (abs(u-.5)<.032) | (abs(v-.5)<.03)
    tile('grille',paint(lattice,rgb(95,139,122),rgb(188,206,186)),
         rgb(220,170,95,np.where(lattice,.34,.64)))
    curve = np.hypot(2*u-1,np.maximum(0,v-.38)*2)
    arch = (curve>1) | (v>.9)
    mullion = (abs(v-.35)<.046)|(abs(u*6%1-.5)>.413)
    tile('doorhead', paint(arch,rgb(187,175,159),paint(mullion,rgb(59,48,40),rgb(42,48,54))),
         paint(arch,rgb(189,126,73,spill),rgb(234,164,76,np.where(mullion,.12,.42+.36*v))))
    rail = (abs(u-.5)<.02)|(seam<.058)|(abs(v-.167)<.02)
    inset = (v>.03)&(v<.16)&(abs((u*2)%1-.5)<.36)
    walnut = 1-.41*rail-.27*inset+.04*np.sin(73*u)
    tile('wood',rgb(75,53,41,walnut),rgb(139,82,37,walnut*(.55+.43*v)))
    glazing = (.62+.29*v+.25*(u>.51)+.16*(v>.79))*(.58+.42*np.clip(11*edge,0,1))
    bars = (edge<.063)|(abs(u-.5)<.039)|(abs(v-.74)<.034)
    tile('leaf',paint(bars,rgb(55,42,35),rgb(53,66,75,glazing)),
         paint(bars,rgb(66,40,21),rgb(229,162,76,glazing*(.54+.24*v))))
    tile('flute',rgb(220,211,194,.75+.21*np.cos((u-.56)*4)-.08*np.cos(14*pi*u)),
         rgb(179,143,104,.76+.18*np.cos((u-.53)*4)))
    shade = (.88+.12*np.cos((v-.66)*5)) * np.where(seam<.034,.57,1)
    tile('vaultstone',rgb(216,204,188,shade),rgb(223,162,105,shade*(1-.61*v)))
    tile('dentil',rgb(178,166,150,np.where((seam<.33)&(v>.35),.46,.94)),
         rgb(171,129,87,np.where((seam<.33)&(v>.35),.18,.83)))
    lead = abs(abs((u+v*.5)*4%1-.5)-abs((u-v*.5)*4%1-.5))<.14
    lancet = (np.hypot(2*u-1,np.maximum(v-.69,0)*3.35)>.89)
    tile('spire',paint(lancet,rgb(139,127,116),rgb(52,58,60,np.where(lead,1.8,.73))),
         paint(lancet,rgb(237,190,119,.97-.41*v),rgb(233,178,98,np.where(lead,.24,.16))))
    # The two stepped gables have a stone surround and narrow, inset lights.
    outline = np.hypot((u-.5)*2.27,np.maximum(0,v-.27)*1.49)
    sash = (seam<.22)|(abs(u-.5)<.048)
    pane = paint(sash,rgb(166,104,81),rgb(88,126,103,.87+.14*v))
    tile('gable',paint(outline>.97,rgb(196,186,173),pane),
         paint(outline>.97,rgb(255,192,102,.38+.62*spill),
               rgb(238,166,79,.18+.73*spill+.19*np.exp(-18*abs(outline-.93)))))
    course = 1-.39*np.exp(-28*v)-.26*np.exp(-17*(1-v))
    teeth = (v<.42)&(v>.16)&((u*18)%1<.61)
    tile('cornice',rgb(204,192,178,course*np.where(teeth,.61,1)),
         rgb(255,208,132,np.where(teeth,.37,.48-.28*v+.89*np.exp(-6*v))))
    # Casement pairs in the high side windows.
    trim = (seam<.094)|(v>.91)|(v<.118)
    frame = (abs(u-.5)<.058)|(abs(v-.68)<.035)|(u*4%1<.072)
    pane = paint(frame,rgb(97,126,112),rgb(53,77,78,.81+.22*v))
    tile('flank',paint(trim,rgb(186,121,97),pane),
         paint(trim,rgb(85,43,23),rgb(191,137,78,np.where(frame,.11,.46))))

    # The plaza looks into one lofty hall. Each half of the curtain wall
    # spans six tiles. Project the rafters and ceiling lights once here so
    # they continue across panes, even behind the two rows of lettering.
    def hall(s, h):
        depth = (h+2)/31.21
        across = s/depth
        run = .44+(1/depth-1)*3.48
        # Layered blue beams. The silver web reads against the dark flange.
        span = (across/12) % 1
        pitch = run % 1
        flange = (pitch < .088) | (pitch > .956)
        web = abs(abs(2*span-1)-pitch) < .083
        conduit = abs(span-.5) < .04
        rib = np.where(conduit,.58,np.where(span<.086,1.16,.95))
        rib *= .93 + .13*np.sin(2*pi*pitch) + .05*np.cos(6*pi*pitch)
        inside = rgb(139,142,146,rib)
        inside = paint(web,rgb(176,179,184),inside)
        inside = paint(flange,rgb(28,60,111,.72+.53*(pitch<.08)),inside)
        inside = paint((pitch>.88)&(pitch<=.956),rgb(104,130,154),inside)
        # Side aisles, overhead lamps and a reflection of the square.
        aisle = np.clip((across-35)/8,0,1)
        inside *= (1-.75*aisle)[...,None]
        lamp = np.exp(-((span-.38)/.044)**2-((pitch-.21)/.037)**2)
        inside += rgb(254,248,220,(lamp**.78+.12*lamp**.073)*(1.35-1.1*aisle))
        reflection = .15*np.cos(s*1.82)+.15*((s*9/20)%1<.29)+.66*aisle
        inside += rgb(50,77,98,reflection)
        # Braced stanchions catch a colder light running down the returns.
        column = np.minimum(abs(s-13.33),abs(s-31.11))
        brace = abs(column/1.05-abs((h/1.32)%2-1))<.18
        lattice = paint(brace | (column>.76),rgb(136,180,199),rgb(45,81,109))
        inside = paint(column<1.04,lattice,inside)
        inside += rgb(50,89,128,np.exp(-column*column/4.3)*(.31+.53*np.cos(h*2.38)))
        # Ease off the light behind the letters without a solid signboard.
        name = np.exp(-(s/10.6)**4-((h-24.4)/6.9)**4)
        sheen = .78+.17*np.sin(.43*s)+.16*((s*9/40)%1<.52)
        pane = rgb(34,80,99,sheen) + inside*.42
        return (pane*(1-.43*name[...,None]),
                inside*(1-.76*name[...,None])+rgb(9,20,32,name))

    # Area sampling keeps the distant rafters and recessed lamps legible.
    for i in range(6):
        samples = [hall((i%3+u+du/57)*40/3,(i//3+v+dv/57)*9.305+10.6)
                   for du in [-.25,.25] for dv in [-.25,.25]]
        tile('hall'+str(i), *np.mean(samples,axis=0))

    # Keep the original five west-hall light levels in small panes. Each
    # 32-pixel quadrant has three pixels of padding on all sides. The last
    # two variants are the shaded and frosted sides of the entrance.
    a,b = np.clip((x%32-3)/25,0,1),np.clip((y%32-3)/25,0,1)
    frame = (np.minimum.reduce((a,1-a,b,1-b))<.023)|(abs(b-.57)<.02)|(abs(a-.5)<.021)
    for i in range(2):
        layer = x//32 + 2*(y//32) + 4*i
        bright = np.take([0,.13,.26,.46,.63,.84,0,0],layer)
        ref = .66+.21*b+.09*(a<.5)+.12*(b>.57)+.18*np.cos(1.53*layer)
        ref += .16*(a>.81)+.11*(b>.87)-.21*(b<.17)
        pane = rgb(63,115,127,ref)+rgb(34,34,27,.09*(a>.7))
        strip = ((abs(b-.84)<.034)&(a>.24)&(a<.8))|(abs(b-.35)<.027)
        ceiling = (b>.49)&(layer>=3)
        lit = rgb(43,71,89,.58+.33*b)+rgb(203,177,142,bright*(.5+.27*b+.49*strip+.18*ceiling))
        if i:
            frost = layer==FROSTED
            wash = .69+.10*(a<.5)+.06*(b>.57)+.16*np.sin(a*pi)
            wash += (.14+.52*frost)*np.exp(-((a-.5)/.19)**2-((b-.87)/.22)**2)
            pane = paint(layer>=SHADED,rgb(63,104,125,wash),pane)
            lit = paint(layer>=SHADED,rgb(108,127,139,wash*(.61+.39*frost)) +
                        rgb(28,21,14,(b>.57)&frost),lit)
        tile('upper'+str(i),paint(frame,rgb(36,55,62),pane),paint(frame,rgb(36,51,57),lit))

    # Use the lower quarter of this tile for the two entrance colours. The
    # sliding doors sample the upper area, with a lit foyer behind the glass.
    t = np.clip((v-.29)/.71,0,1)
    stile = (seam<.038)|(abs(u-.5)<.014)
    floor = t < .43
    foyer = .54 + .11*t + .17*np.sin(14*u+4*t) + .12*(t>.81)
    foyer += .63*(abs(t-.88)<.024) + .21*(abs(t-.65)<.034)
    rail = ((t<.63)&((u*4)%1<.17))|((t>.69)&(t<.72))
    shutter = ((u>.09)&(u<.34)&(t<.61)) | ((u>.82)&(t<.56))
    foyer *= 1-.57*shutter-.23*(abs(t-.51)<.025)
    foyer *= np.where(rail,.46,1) * np.where(floor,.55,1)
    pane = paint(stile,rgb(47,69,77),rgb(71,114,129,.82+.35*t)+rgb(77,62,43,foyer))
    lit = paint(stile,rgb(42,51,58),rgb(235,204,164,foyer)+rgb(17,28,53,(u>.5)&(t<.7)))
    trim = .94-.21*np.abs(v-.129)/.129-.19*(seam<.06)
    stripe = paint(u<.5,rgb(255,193,46,trim),rgb(37,94,178,trim))
    tile('entrance',paint(v<.25,stripe,pane),paint(v<.25,stripe*1.18,lit))

    for i in range(3):
        bars = (edge<.021)|(u*4%1<.048)
        ceiling = ((3*v)%1>.88)
        ref = np.where((u*4+.28*i)%1<.34,.91,1)*(.77+.35*v+.32*np.sin(2*i+3*u))
        ref *= np.where(ceiling,.56,1)
        base = rgb(64,92,114,ref) + rgb(50,47,36,(v>.77)*(u>.33)*.6)
        shop = ((v>.062)&(v<.307))|((v>.705)&(v<.958))
        light = (.76+.17*np.sin(6*i+21*u))*(1-.52*ceiling)
        rails = ((v*3%1)<.37) & (np.floor(u*7+i)%4<3)
        light *= 1-.52*rails
        light += .43*((abs(v-.885)<.023)|(abs(v-.223)<.017))
        warm = paint(shop,rgb(249,189,123,light),rgb(32,51,67,ref))
        tile('store'+str(i),paint(bars,rgb(28,38,49),base),paint(bars,rgb(26,39,44),warm))
    plate = np.where((u*4%1<.062)|(v*2%1<.03),.73,1)*(.92+.07*v)
    tile('panel',rgb(190,196,197,plate),rgb(80,85,97,plate))
    shade = np.where((u*4%1<.12)|(v*3%1<.1),.45,.8)
    tile('under',rgb(131,139,143,shade),rgb(175,162,134,shade))
    # One tile for both sides of the eaves. Only the underside emits.
    rib = np.where((u*8%1<.11)|(v*3%1<.074),.66,1)
    fill = .5 + .56*np.exp(-((v-.5)/.27)**2)*np.exp(-((u-.74)/.33)**2)
    tile('roof',rgb(170,182,189,rib*(.9+.07*v)),rgb(161,171,185,fill*rib))
    # Paired arched sash and shadowed reveals on the non-plaza elevations.
    arch = ((u-.5)/.31)**2 + ((v-.62)/.31)**2 < 1
    opening = arch | ((abs(u-.5)<.31)&(v>.13)&(v<=.62))
    bars = (abs(u-.5)<.02)|(abs(v-.62)<.02)
    tile('arc', np.where(opening[...,None],np.where(bars[...,None],rgb(92,126,108),rgb(55,76,79)),
                         rgb(189,122,98,1+grain)),
         np.where(opening[...,None],rgb(143,116,76,np.where(bars,.21,.76)),rgb(94,47,28,spill)))
    for i in range(4):
        r,c = v*4,u*4
        bars = (edge<.02)|(c%1<.056)|(r%1<.073)
        row = (np.floor(r)+i)%4
        lit = (.53+.16*(row==2)+.04*np.cos(u*6+i))*(.64+.36*(r%1))
        windows = rgb(64,99,121,lit)+rgb(145,101,57,lit*(row==1))
        strip = (r%1>.78)&(r%1<.89)&(abs(u-.56)<.39)
        windows += rgb(176,153,103,strip*lit)
        tile('wing'+str(i),rgb(58,89,103,np.where(bars,.47,.74+v*.22+.06*row)),
             paint(bars,rgb(17,28,38),windows))
    def save(name, data):
        img = bpy.data.images.new(name,width=512,height=512,alpha=False)
        # Small quantization steps keep the two embedded PNGs compressible.
        levels = 47 if data is night else 63
        data[:,:,:3] = np.round(data[:,:,:3]*levels)/levels
        img.pixels.foreach_set(data.ravel())
        img.filepath_raw = str(path/(name+'.png'))
        img.file_format = 'PNG'
        img.save()
        return img
    return save('StationFacade',color), save('StationEvening',night)


def panel(batch, x, y, z, w, h, key, east=1):
    batch.face([(x, y+v*h, z-east*(u-.5)*w) for u,v in UV], key, (east,0,0))


def bar(batch, a, b, width, tile, facing=EAST):
    a,b = Vector(a), Vector(b)
    tangent = (b-a).normalized()
    d = tangent.cross(Vector(facing)).normalized() * width/2
    batch.face([a-d,b-d,b+d,a+d], tile, facing)


LETTERS = json.loads((ROOT/'scripts/blender/station_seoul_letters.json').read_text())


def letters(label, x, y, z, out=(1, 0), scale=1):
    """Lettering kept as outlines (Noto Sans CJK Bold, OFL 1.1), as [y, z] metres
    around the middle of the sign, so a rebuild needs no system font."""
    points, faces = LETTERS[label]['points'], LETTERS[label]['faces']
    for i in range(0, len(faces), 3):
        lights.face([(x, y+scale*points[k][0], z+out[0]*scale*points[k][1]) for k in faces[i:i+3]],
                    'white', (out[0], 0, 0))


def turn(x, z, profile, count=16):
    """Revolve the dome, standing seams, lantern, spire and cornices."""
    for i in range(count):
        a, b = 2*pi*i/count, 2*pi*(i+1)/count
        def p(r,y,t):
            return x+r*cos(t),y,z+r*sin(t)
        for (r,y,_),(s,h,tile) in zip(profile, profile[1:]):
            n = ((h-y)*cos(a), r-s, (h-y)*sin(a))
            points = [p(r,y,a),p(r,y,b),p(s,h,b),p(s,h,a)]
            uv = UV
            if tile == 'copper':
                # Share one vertical lighting gradient over the entire dome.
                base = profile[0][1]
                height = profile[-1][1]-base
                uv = [(u,((h if v else y)-base)/height) for u,v in UV]
            wall.face(points if s else points[:3],tile,n,uv)
            if tile == 'copper' and i%2 == 0:
                wall.face([p(r+.046,y+.015,a-.011),p(r+.046,y+.015,a+.011),
                           p(s+.046,h+.015,a+.011),p(s+.046,h+.015,a-.011)],'rib',n)


def fanlight(nx,nz):
    """Large radial fanlights rise above the drum in four directions."""
    def point(u,y,d):
        return 24+nx*d-nz*u,y,nz*d+nx*u
    def arc(r,a,d):
        return point(r*sin(a),20.5+r*cos(a),d)
    normal = (nx,0,nz)
    for i in range(16):
        a,b = (i-8)*pi/16,(i-7)*pi/16
        glass.face([point(0,20.5,9.11),arc(5,a,9.11),arc(5,b,9.11)],'fan',normal,fan_uv(a,b))
        wall.face([arc(4.92,a,9.37), arc(5.54,a,9.37),arc(5.54,b,9.37),arc(4.92,b,9.37)],'vaultstone',normal)
        wall.face([arc(4.92,a,9.37),arc(4.92,b,9.37),arc(4.92,b,9.1),arc(4.92,a,9.1)],
                  'shade',(nz*sin(a),-cos(a),-nx*sin(a)))
        steel.face([arc(5.54,a,9.37),arc(5.54,b,9.37),arc(5.54,b,4.66),arc(5.54,a,4.66)],
                   'slate',(-nz*sin(a),cos(a),nx*sin(a)))
        if i:
            bar(steel,arc(.54,a,9.23),arc(5,a,9.23),.105,'iron',normal)
        if i%2 == 0:
            steel.face([point(0,20.5,9.28),arc(.57,a,9.28),arc(.57,a+pi/8,9.28)],
                       'iron',normal)
        for r in [2.13,3.59]:
            bar(steel,arc(r,a,9.19),arc(r,b,9.19),.082,'iron',normal)
    bar(steel,point(-5.52,20.49,9.4),point(5.52,20.49,9.4),.24,'iron',normal)


def tab(batch,x,y,z,w,h,d,key):
    """Three faces of a pilaster against a wall. Cornices hide both ends."""
    panel(batch,x,y,z,w,h,key)
    for side in [-1,1]:
        batch.face([(x-d*u,y+h*v,z+side*w*.5) for u,v in UV],key,(0,0,side))


def fan_uv(a,b):
    def uv(t):
        return (.5-.5*sin(t),cos(t))
    return ((.5,0),uv(a),uv(b))


def clock():
    def p(r,t,d):
        return d, 9.15+r*cos(t), r*sin(t)
    def uv(t):
        return (.5-.5*sin(t),.5+.5*cos(t))
    for i in range(24):
        a,b = i*pi/12,(i+1)*pi/12
        lights.face([p(0,0,38.56),p(.82,a,38.56),p(.82,b,38.56)],'clock',EAST,
                    ((.5,.5),uv(a),uv(b)))
        steel.face([p(.8,a,38.58),p(.94,a,38.58),p(.94,b,38.58),p(.8,b,38.58)],'dark',EAST)
        steel.face([p(.94,a,38.58),p(.94,b,38.58),p(.94,b,38.37),p(.94,a,38.37)],'iron',(0,cos(a),sin(a)))
        if i%2 == 0:
            bar(steel,p(.705,a,38.6),p(.77,a,38.6),.044,'dark')
    for t,r in [(-.86,.63),(1.05,.49)]:
        bar(steel,p(-.1,t,38.64),p(r,t,38.64),.066,'dark')
    panel(lights,38.66,9.1,0,.103,.103,'gold')


def entry():
    def arc(r,t,x):
        return x,8.15+r*cos(t),r*sin(t)
    for i in range(24):
        a,b = (i-12)*pi/24,(i-11)*pi/24
        glass.face([(37.31,8.15,0),arc(6,a,37.31),arc(6,b,37.31)],'arch',EAST,fan_uv(a,b))
        glass.face([arc(5.32,a,37.4),arc(5.32,b,37.4),
                    arc(5.99,b,37.4),arc(5.99,a,37.4)],'ring',EAST)
        wall.face([arc(6,a,38),arc(6,b,38),arc(7.9,b,38),arc(7.9,a,38)],'vaultstone',EAST)
        wall.face([arc(6,a,38),arc(6,b,38),arc(6,b,37.28),arc(6,a,37.28)],'shade',(0,-cos(a),-sin(a)))
        steel.face([arc(7.9,a,38.06),arc(7.9,b,38.06),arc(7.9,b,32),arc(7.9,a,32)],'slate',(0,cos(a),sin(a)))
        wall.face([arc(7.27,a,38.08),arc(7.27,b,38.08),
                   arc(7.87,b,38.08),arc(7.87,a,38.08)],'dentil',EAST)
        for r in [6.02,7.86]:
            bar(wall,arc(r,a,38.12),arc(r,b,38.12),.14,'cream')
    for z in [-5,-4,-3,-2,-1,0,1,2,3,4,5]:
        thick = abs(z)==2
        h = sqrt(36-z*z)
        panel(wall if thick else steel, 37.89 if thick else 37.51, 8.15,z,.3 if thick else .083,h,'cream' if thick else 'iron')
    for y,width in [(10.84,10.65),(12.18,8.08)]:
        panel(steel,37.47,y,0,width,.088,'iron')
    wall.block(37.93,7.72,0,.97,2.75,2.62,'rock')
    wall.face([(38.41,10.47,-1.56),(38.41,10.47,1.56),(38.41,11.31,0)],'stone',EAST)
    for side in [-1,1]:
        for j in range(3):
            panel(wall,37.99,8.14,side*(2.04+1.52*j),1.52,1.1,'grille')
        for y in [8.13,9.23]:
            panel(wall,38.05,y,side*3.65,4.87,.13,'stone')
        tab(wall,38.5,8.11,side*1.24,.36,2.24,.34,'flute')
        panel(wall,38.55,10.23,side*1.24,.55,.23,'cream')
        for y,k in [(10.16,'shade'),(10.405,'cream')]:
            wall.face([(38.58,y+.86*u+.245*v,side*1.67*(1-u)) for u,v in UV],k,EAST)
    clock()
    # The plaza rises by about 1.8 m from the landmark origin. Keep all
    # risers within the existing footprint, at their original world levels.
    wall.block(38.2,1.1,0,2.5,1.05,17,'ashlar')
    for i in range(2):
        wall.block(39.65+i*.42,1.1,0,.44,.86-i*.19,17,'stone')
    wall.block(35.6,1.2,0,4.4,6.95,18.31,'ashlar')
    for z in [-5.2,0,5.2]:
        tab(wall,37.99,2.1,z,3.22,4.58,.21,'wood')
        panel(glass,38.03,5.08,z,3.25,1.59,'doorhead')
        for side in [-1,1]:
            panel(glass,38.06,2.97,z+side*.77,1.31,1.98,'leaf')
            tab(lights,38.13,3.1,z+side*.23,.085,.63,.13,'gold')
        turn(40.23,z,[(.055,6.28,None),(.143,6.41,'amber'),(.105,6.56,'amber'),
                      (.04,6.62,'iron'),(.03,6.87,'iron')],6)
    for z in [-8,-2.7,2.7,8]:
        wall.block(38,1.4,z,1.05,5.4,.94,'uplight')
        wall.block(38,6.42,z,1.36,.31,1.18,'cream')
    steel.block(39.8,6.8,0,4.2,.18,14.6,'iron')
    wall.face([(38+3.82*u,6.78,(v-.5)*14.4) for u,v in UV],'under',DOWN)
    for z in [-7.03,-2.7,2.7,7.03]:
        for n in [FRONT,(0,0,-1)]:
            edge = z+n[2]*.04
            bar(steel,(37.73,8,edge),(41.74,6.95,edge),.096,'iron',n)
            bar(steel,(37.77,5.65,edge),(41.74,6.86,edge),.11,'iron',n)
            bar(steel,(39.15,6.09,edge),(39.15,6.83,edge),.08,'iron',n)
    for y in [6.66,7.38]:
        panel(steel,41.95,y,0,6.38,.12,'dark')
    tab(lights,41.93,6.72,0,5.72,.64,.12,'reveals')
    letters('문화역서울284',41.99,7.02,0)


def drum():
    # A circular drum leaves the corners of the four flat fanlights hanging
    # over space. Chamfered returns carry their sills back to the dome.
    sections = [(8.93,14.72,None),(8.93,19.69,'brick'),(9.43,19.92,'stone'),
                (9.43,20.48,'cornice'),(9.25,20.58,'stone'),(7.45,20.76,'rib')]
    for nx,nz in [(1,0),(0,1),(-1,0),(0,-1)]:
        def p(r,h,u):
            return 24+r*nx-u*nz,h,r*nz+u*nx
        def at(r,h):
            t = .6*r
            return p(r,h,-t),p(r,h,t),p(t,h,r)
        for (r,y,_),(s,h,tile) in zip(sections,sections[1:]):
            a,b,c = at(r,y)
            d,e,f = at(s,h)
            wall.face([a,b,e,d],tile,(nx,r-s,nz))
            wall.face([b,c,f,e],tile,(nx-nz,r-s,nz+nx))
        for sign in [-1,1]:
            wall.face([p(9.01,14.78+v*4.93,sign*(4.04+u*1.27)) for u,v in UV],
                      'quoin',(nx,0,nz))
        x,_,z = p(7.12,0,7.12)
        turn(x,z,[(.71,20.53,None),(.66,20.95,'stone'),(.27,21.22,'cream'),
                  (.34,21.57,'stone'),(0,21.99,'cream')],5)
        fanlight(nx,nz)


def historic():
    # Main masonry mass with southern and northern returns. A solid casting
    # behind the lit cladding keeps the station's shadow at night and by day.
    shell.block(24,-6,0,34,7.2,62,'shade')
    shell.block(24,1.2,0,21.86,12.82,55.93,'brick')
    wall.block(24,1.2,0,22.8,2.2,56.8,'ashlar')
    wall.block(24,7.8,0,22.6,.75,56.6,'stone')
    wall.block(24,13.6,0,23.4,1.1,57.4,'stone')
    steel.block(24,14.7,0,22.8,.24,56.9,'slate')
    for side in [-1,1]:
        for j in range(14):
            z = -26+4*j
            for k, y in enumerate([3.4,8.55]):
                panel(wall,24+side*11,y,z,4,4.4 if k==0 else 5.05,
                      'ashlar' if side>0 and not k else 'brick',side)
                if side < 0:
                    panel(glass,12.92,y,z,3.74,4.23,'flank' if k else 'arc',-1)
        for j in range(5):
            x = 24+4.4*(j-2)
            for y in (3.4,8.55):
                wall.face([(x+(u-.5)*4.4,y+5.02*v,side*28) for u,v in UV],
                          'flank' if y>8 else 'arc',(0,0,side))
        for x in [13.2,34.8]:
            wall.block(x,3.38,side*27.61,1.4,10.22,1.6,'brick')
        center = side*22.7
        tab(wall,36.425,6.43,center,9.12,7.54,1.64,'brick')
        wall.block(35.62,1.3,center,1.6,5.13,9.52,'ashlar')
        wall.block(35.6,7.91,center,1.8,.5,9.55,'stone')
        wall.block(35.63,13.62,center,1.78,1.21,9.67,'cornice')
        for z in [10.5,15.5,21,24.35]:
            x = 36.45 if z>18 else 35
            t = side*z
            for y in [3.8,9]:
                panel(glass,x+.058,y,t,2.4,3.31,'old'+str((int(z)+int(y))%4))
                panel(wall,x+.17,y,t,.15,3.3,'trim')
                panel(wall,x+.145,y+2.42,t,2.4,.14,'trim')
                for s in [-1,1]:
                    panel(wall,x+.21,y,t+s*1.32,.28,3.3,'rock')
                wall.block(x+.11,y-.18,t,.42,.2,3.13,'stone')
                wall.block(x+.11,y+3.3,t,.48,.28,3.13,'cream')
        panel(wall,35.76,13.7,side*13.3,9.7,.96,'cornice')
        # Small arches and an awning in the recess beside each end pavilion.
        for y in [3.8,9]:
            panel(glass,35.061,y,13*side,1.7,3.3,'old3')
            panel(wall,35.173,y,13*side,.15,3.3,'trim')
        for z in [10.5,13,15.5]:
            panel(glass,35.42,6.57,side*z,2.33,1.2,'doorhead')
        steel.block(35.61,6.42,13*side,1.32,.19,8.18,'iron')
        panel(lights,36.3,6.36,13*side,8.1,.082,'amber')
        # Twin green-capped arch turrets flank the entrance.
        z = side*8
        wall.block(35.94,7.81,z,2.72,6.59,2.47,'brick')
        wall.block(35.94,14.32,z,3.12,.55,2.94,'cornice')
        wall.block(35.94,14.86,z,2.06,2.98,2.06,'uplight')
        panel(glass,37.01,15.01,z,.86,2.65,'spire')
        panel(glass,37.38,9.24,z,1.14,4.31,'old3')
        for flank in [-1,1]:
            panel(wall,37.37,8.09,z+flank*1.04,.8,6.17,'quoin')
            wall.face([(35.43+u,15.01+v*2.65,z+flank*1.08) for u,v in UV],
                      'spire',(0,0,flank))
        turn(35.94,z,[(1.54,17.78,None),(1.52,18.09,'rib'),(.66,18.7,'verdigris'),
                      (.21,18.85,'copper'),(0,19.69,'rib')],8)
        # Stepped gables on the two projecting ends of the wings.
        for x in [12.84,36.67]:
            normal = (1 if x>24 else -1,0,0)
            panel(wall,x,14.79,center,8.96,2.03,'uplight',normal[0])
            wall.face([(x,16.8,center-4.48),(x,16.8,center+4.48),(x,19.82,center)],
                      'rock',normal)
            if x>24:
                panel(glass,x+.08,14.85,center,5.79,3.22,'gable')
                wall.block(x,14.88,center,.46,4.88,.3,'cream')
                wall.face([(x+.27,17.98,center-.12),(x+.27,17.98,center+.12),
                           (x+.27,19.98,center+.53),(x+.27,19.98,center-.53)],'flute',EAST)
            for flank in [-1,1]:
                edge = center+flank*4.48
                bar(wall,(x+normal[0]*.14,16.75,edge),(x+normal[0]*.14,19.89,center),
                    .24,'amber',normal)
                wall.block(x,14.82,edge,.56,2.3,.6,'stone')
        for flank in [-1,1]:
            edge = center+4.48*flank
            for j in range(8):
                l,r = 12.84+j*23.83/8, 12.84+(j+1)*23.83/8
                steel.face([(l,16.8,edge),(r,16.8,edge),(r,19.82,center),(l,19.82,center)],'slate',UP)
            # Close both eaves down to the flat deck. The curved return only
            # reaches the middle of the inner side and leaves its corners exposed.
            for j in range(6):
                wall.face([(12.84+(j+u)*23.83/6,14.79+v*2.01,edge) for u,v in UV],
                          'ashlar',(0,0,flank))
            panel(wall,36.63,3.43,edge,1.17,10.15,'brick')
            wall.block(36.29,1.23,edge,.86,5.34,1.24,'ashlar')
        # Vaulted dark returns meet the entrance turrets and the gables.
        for i in range(6):
            a,b = i*pi/6,(i+1)*pi/6
            def roof(t,z):
                return 24+10.2*cos(t),14.93+2.45*sin(t),side*z
            steel.face([roof(a,4),roof(b,4),roof(b,18.35),roof(a,18.35)],'slate',UP)
            for z,n in [(4,-side),(18.35,side)]:
                steel.face([(24,14.93,side*z),roof(a,z),roof(b,z)],'slate',(0,0,n))
    entry()
    drum()
    turn(24,0,[(8.87,20.7,None)] + [(8.87*cos(t),20.7+8.47*sin(t),'copper')
          for t in [i*pi/14 for i in range(1,7)]],24)
    turn(24,0,[(2.01,28.91,None),(1.81,29.27,'rib'),(1.23,29.51,'verdigris'),
               (1.29,31.01,'rib'),(1.77,31.13,'copper'),(1.11,31.83,'verdigris'),
               (.14,32.23,'rib'),(0,33.8,'iron')],12)


def station_link():
    # No structural piers below the south link, including at the seam z=210.
    shell.block(-61,9.1,217,15,1,28,'steel')
    glass.block(-61,10.1,217,14,4.3,28,'wing2')
    steel.block(-61,14.4,217,15.5,.6,28,'alloy')
    for side in [-1,1]:
        x = -61+side*7.1
        lights.block(x,14.1,217,.22,.15,27,'amber')
        for i in range(-4,4):
            z = 217+3.5*i
            panel(steel,x,10,z,.21,4.4,'frame',side)
            bar(steel,(x,14.4 if i%2 else 10,z),(x,10 if i%2 else 14.4,z+3.5),
                .17,'alloy',(side,0,0))


def retail_corner():
    """The northeast corner turns towards the old station above the rail deck."""
    outline = [(-5,80-i*8.5) for i in range(4)]
    outline += [(-15+10*cos(t),46-10*sin(t)) for t in [i*pi/12 for i in range(6)]]
    outline += [(-15-i*8.5,36) for i in range(12)]
    outline += [(-117,36+i*8.8) for i in range(5)]
    outline += [(-117,80)]
    for i, ((x,z),(a,b)) in enumerate(zip(outline,outline[1:]+outline[:1])):
        n = (z-b,0,a-x)
        def strip(batch,y,h,key):
            batch.face([(x,y,z),(a,y,b),(a,y+h,b),(x,y+h,z)],key,n)
        strip(glass,10.6,12.11,'store'+str(i%3))
        strip(wall,22.85,2.81,'panel')
        strip(lights,22.71,.14,'white')
        shell.face([(x,25.66,z),(a,25.66,b),(-61,25.66,58)],'soffit',UP)
        if i<22:
            # Thin return mullions break the reflection into upright lights.
            nx,nz = n[0],n[2]
            l = sqrt(nx*nx+nz*nz)
            bar(steel,(x+.05*nx/l,10.6,z+.05*nz/l),(x+.05*nx/l,22.78,z+.05*nz/l),.146,'frame',n)
    for side in [-1,1]:
        for j in range(5):
            panel(wall,-61+side*51.5,25.63,43.2+j*7.4,7.4,6.84,'panel',side)
        for j in range(13):
            wall.face([(-112.5+(j+u)*103/13,25.63+v*6.84,58+side*18.5)
                       for u,v in UV],'panel',(0,0,side))
    for j in range(8):
        steel.face([(-112.5+103*(j+u)/8,32.47,39.5+37*v) for u,v in UV],'roof',UP)


def crescent():
    """The arched-in-plan roof of the 2004 hall, south of the parking decks.

    Esri World Imagery (viewed December 2026) shows one smooth grey crescent,
    concave to the north, about 45 m deep. Heights, struts and the glazed band
    are estimates. The arc is shortened so it stays over the modelled blocks.
    """
    cx, cz, inner, outer, half, n = -61, 58, 118, 162, .44, 18

    def at(t, radius, y):
        return (cx+radius*sin(t), y, cz+radius*cos(t))

    def rise(k):
        return 33.5+3.4*sin(pi*(.06+.94*k)*.93)

    def out(t, sign=1):
        return (sign*sin(t),0,sign*cos(t))
    rows = [0,.17,.36,.56,.78,1]
    for i in range(n):
        a,b = -half+2*half*i/n, -half+2*half*(i+1)/n
        m = (a+b)/2
        for k,l in zip(rows,rows[1:]):
            p,q = inner+(outer-inner)*k, inner+(outer-inner)*l
            steel.face([at(a,p,rise(k)),at(a,q,rise(l)),at(b,q,rise(l)),at(b,p,rise(k))],'alloy',UP)
        wall.face([at(a,inner,32.7),at(a,outer,32.7),at(b,outer,32.7),at(b,inner,32.7)],'panel',DOWN)
        for radius,k,sign in [(inner,0,-1),(outer,1,1)]:
            steel.face([at(a,radius,32.7),at(b,radius,32.7),at(b,radius,rise(k)),at(a,radius,rise(k))],
                       'alloy',out(m,sign))
        # Raised seam from the inner edge to the outer one.
        for k,l in zip(rows,rows[1:]) if i%2 else []:
            bar(steel,at(b,inner+(outer-inner)*k,rise(k)+.06),
                at(b,inner+(outer-inner)*l,rise(l)+.06),.2,'frame',UP)
    # Glazed clerestory set back under the overhang, with raking struts.
    span = .37
    for i in range(n):
        a,b = -span+2*span*i/n, -span+2*span*(i+1)/n
        m = (a+b)/2
        for radius,sign in [(124,-1),(150,1)]:
            for y,h in [(26.7,3.0),(29.7,3.0)] if sign > 0 else [(26.7,6)]:
                small_window([at(a,radius,y),at(b,radius,y),at(b,radius,y+h),at(a,radius,y+h)],
                             out(m,sign),1+(i*5+int(y))%4)
            bar(steel,at(b,radius+sign*.12,26.7),at(b,radius+sign*.12,32.7),.2,'alloy',out(b,sign))
        if i%2:
            for side in [-1,1]:
                c = b+side*.0009
                bar(steel,at(c,150.2,27.4),at(c,160.6,32.7),.34,'alloy',(side*cos(b),0,-side*sin(b)))
    for side in [-1,1]:
        for k,l in zip(rows,rows[1:]):
            p,q = inner+(outer-inner)*k, inner+(outer-inner)*l
            steel.face([at(side*half,p,32.7),at(side*half,q,32.7),at(side*half,q,rise(l)),at(side*half,p,rise(k))],
                       'alloy',(side*cos(half),0,-side*sin(half)))
        for j in range(3):
            p,q = 124+26*j/3, 124+26*(j+1)/3
            small_window([at(side*span,p,26.7),at(side*span,q,26.7),at(side*span,q,32.7),at(side*span,p,32.7)],
                         (side*cos(span),0,-side*sin(span)),2+j)


def parking(y, z0, z1, x0, x1, seed):
    """Marked roof parking with a scatter of cars, as in the satellite photograph."""
    rows = [z0+3, z0+(z1-z0)*.5-2.6, z0+(z1-z0)*.5+2.6, z1-3]
    count = int((x1-x0)/2.75)
    taken = Random(seed)
    for r,z in enumerate(rows):
        left = False
        for i in range(count+1):
            x = x0+2.75*i
            if i%2 == 0:
                wall.face([(x-.07,y+.03,z-2.4),(x+.07,y+.03,z-2.4),(x+.07,y+.03,z+2.4),(x-.07,y+.03,z+2.4)],
                          'alloy',UP)
            # About two bays in three are taken in the photograph.
            full,left = left,i < count and taken.random() < .68
            if not left:
                continue
            tone = ['alloy','iron','steel','alloy','dark','alloy'][(i*3+r+seed)%6]
            # Body and cabin. The undersides and backs of panes are never seen.
            for w,d,low,high,back,key in [(1.8,4.3,.25,.98,0,tone),(1.5,2.2,.98,1.48,.2,'iron')]:
                cx, cz = x+1.375, z+back
                p = [(cx-w/2,cz-d/2),(cx+w/2,cz-d/2),(cx+w/2,cz+d/2),(cx-w/2,cz+d/2)]
                for (a,b),(c,e),normal in zip(p,p[1:]+p[:1],[(0,0,-1),EAST,(0,0,1),(-1,0,0)]):
                    # The gap between two parked cars hides the lower flank.
                    if normal == (-1,0,0) and full and low < .5:
                        continue
                    wall.face([(a,y+low,b),(c,y+low,e),(c,y+high,e),(a,y+high,b)],key,normal)
                wall.face([(a,y+high,b) for a,b in p],tone if low>.5 else key,UP)


def canopy(x,y,w,d):
    # Panelled soffit visible from the square from below.
    for side in [-1,1]:
        panel(steel,x+side*w/2,y-.04,120,d,.59,'alloy',side)
        steel.face([(x+(u-.5)*w,y-.04+.59*v,120+side*d/2) for u,v in UV],
                   'alloy',(0,0,side))
    for i in range(8):
        wall.face([(x+(u-.5)*w,y-.04,120+((i+v)/8-.5)*d) for u,v in UV],'roof',DOWN)
        steel.face([(x+(u-.5)*w,y+.55,120+((i+v)/8-.5)*d) for u,v in UV],'roof',UP)


def small_window(points, normal, layer):
    # Match the four 25-pixel UV spans inside each padded atlas tile.
    uv = [((32*(layer%2)+25*u)/57,(32*(layer//2%2)+25*v)/57) for u,v in UV]
    glass.face(points,'upper'+str(layer//4),normal,uv)


def window_panel(x, y, z, width, height, layer, east=1):
    small_window([(x, y+v*height, z-east*(u-.5)*width) for u,v in UV],(east,0,0),layer)


def modern():
    # Through-running tracks stay open between the two concrete side supports.
    for x,w in [(-112,12),(-10,10)]:
        shell.block(x,-6,123,w,15,174,'dark')
        for side in [-1,1]:
            for i in range(18):
                z = 36+(i+.5)*174/18
                panel(glass,x+side*(w/2+.07),-6,z,174/18,15,'wing'+str(i%4),side)
                panel(steel,x+side*(w/2+.18),-6,z-4.54,.58,15,'frame',side)
    shell.block(-61,9,123,115,1.6,174,'steel')
    for z in range(40,210,12):
        steel.block(-60,8.4,z,94,.6,.75,'frame')
        lights.face([(-60+(u-.5)*90,8.26,z+(v-.5)*.32) for u,v in UV],'amber',DOWN)
    retail_corner()
    for x,z,w,d,top in [(-92,185,50,50,26),(-31,185,52,50,26)]:
        shell.block(x,10.6,z,w,top-10.6,d,'soffit')
        for dx,dz in [(-1,0),(1,0),(0,-1),(0,1)]:
            length = d if dx else w
            count = round(length/9)
            for j in range(count):
                points = [(x+dx*(w/2+.09)+dz*length*((j+u)/count-.5),
                           10.6+v*(top-10.6),
                           z+dz*(d/2+.09)-dx*length*((j+u)/count-.5)) for u,v in UV]
                glass.face(points, 'wing'+str(j%4), (dx,0,dz))
        for level in range(11,top-1,4):
            steel.block(x,level,z,w+1,.62,d+.52,'alloy')
        steel.block(x,top,z,w+1.6,.72,d+.8,'alloy')
        lights.block(x,top-.1,z,w+1.2,.21,d+.6,'amber')
        for side in [-1,1]:
            for j in range(1,d,5):
                panel(steel,x+side*(w/2+.48),10.6,z-d/2+j,.38,top-10.6,'frame',side)
            steel.block(x,top+.72,z+side*(d/2-.5),w,.86,.42,'alloy')
    glass.block(-61,10.6,182,12,8,44,'wing0')
    steel.block(-61,18.6,182,12,.4,44,'alloy')
    crescent()
    # Flat parking deck behind the entrance hall. Esri World Imagery (viewed
    # December 2026) shows marked bays here, not a vault. Its level is estimated.
    segments = 18
    for i in range(segments):
        z0,z1 = 80+i*80/segments, 80+(i+1)*80/segments
        a = b = 25.5
        for j in range(5):
            x = -121+j*20
            if i%3 == 0:
                wall.face([(x,26.9,z0),(x+20,26.9,z0),(x+20,26.9,z0+40/3),(x,26.9,z0+40/3)],'soffit',UP)
        shell.face([(-121,a,z0),(-21,a,z0),(-21,b,z1),(-121,b,z1)],'soffit',DOWN)
        for side in [-1,1]:
            x, rim = -61+side*57, -71+side*50
            n = (side,0,0)
            steel.face([(rim,a,z0),(rim,b,z1),(rim,b+1.4,z1),(rim,a+1.4,z0)],'alloy',n)
            # Cover the clerestory where the two roof forms meet.
            end = rim if side>0 else x
            small_window([(end,22.28,z0),(end,22.28,z1),(end,b,z1),(end,a,z0)],n,2+i%2)
            if side < 0:
                bays = [10.6,14.54,18.6,22.28]
                for floor,(y,h) in enumerate(zip(bays,bays[1:])):
                    layer = [1,3,2][floor] + ((i*5+floor*7)%3)
                    window_panel(x,y,(z0+z1)/2,z1-z0,h-y,layer,side)
            panel(steel,x+side*.16,10.6,z0,.18,18.61 if side>0 else 11.68,'frame',side)
        # Recessed upper strip, with dark trusses behind the canopy.
        window_panel(-7.24,29.21,(z0+z1)/2,z1-z0,3.69,2)
        panel(steel,-7.02,29.2,z0,.24,3.69,'alloy')
        bar(steel,(-7.04,29.21,z0),(-7.04,32.9,z1),.18,'frame')
        bar(lights,(-121.03,a+.44,z0),(-121.03,b+.44,z1),.2,'amber',(-1,0,0))
    parking(26.9,82,118,-112,-24,1)
    parking(26.9,122,158,-112,-24,4)
    parking(32.47,40.5,75.5,-109,-14,2)
    # Parapets, and the open ramp slot between the two decks.
    for x,z,w,d in [(-120.8,120,.4,80),(-71,80.2,100,.4),(-71,159.8,100,.4)]:
        wall.block(x,26.9,z,w,1.15,d,'panel')
    steel.block(-68,26.9,120,72,.95,.3,'panel')
    for x in [-106,-28]:
        wall.block(x,26.9,120,8,3.3,6.4,'panel')
        steel.block(x,30.2,120,8.5,.2,6.9,'frame')
    for side in [-1,1]:
        z = 120+40*side
        steel.block(-71,22.47,z,100,1.44,.29,'alloy')
        wall.face([(-21+17*u,22.28+6.93*v,z) for u,v in UV],'panel',(0,0,side))
        wall.face([(-21+13.76*u,29.21+3.69*v,z) for u,v in UV],'panel',(0,0,side))
        x = -61+side*57
        for y in [10.7,14.54,18.6,22.28]:
            panel(steel,x+side*.26,y,120,80,.21,'steel',side)
        for i in range(6):
            points = [(-4,10.6+(i//3+v)*9.305,120+side*(i%3+u)*40/3) for u,v in UV]
            glass.face(points,'hall'+str(i),EAST)
    # Narrow face caps, with a highlighted return to catch an oblique view.
    panel(steel,-3.74,25.82,120,80,.18,'steel')
    for i in range(segments+1):
        z = 80+i*80/segments
        panel(steel,-3.68,10.6,z,.12,18.61,'dark')
        for side in [-1,1]:
            steel.face([(-3.99+.31*u,10.6+v*18.61,z+side*.06) for u,v in UV],
                       'frame',(0,0,side))
    panel(steel,-20.96,22.28,120,80,10.62,'soffit',-1)
    steel.block(-5.61,29.21,120,3.62,.22,80.3,'frame')
    # Entrance facing the east plaza, below the cantilevered roof.
    canopy(-1.3,7,8,54)
    panel(lights,2.72,6.96,120,53,.11,'white')
    # A continuous spandrel joins the entrance to the glazed hall.
    for i in range(8):
        panel(wall,-3.44,9.0,85+10*i,10,1.6,'panel')
    panel(steel,-3.36,9.02,120,80,.19,'dark')
    # Above the lower eave, carry the transom over all five doors.
    for i in range(10):
        window_panel(-4.66,7.5,97.5+5*i,5,1.5,SHADED)
    for z in [95,105,115,125,135,145]:
        window_panel(-4.78,-2.84,z,2,4.78,SHADED)
        window_panel(-4.78,1.94,z,2,5.06,SHADED)
        panel(steel,-4.57,1.94,z,1.98,.17,'frame')
    # Recessed downlights line up with the pairs of sliding doors.
    for slot in range(10):
        z = 97.5+slot*5
        for x in [-2.55,.81]:
            lights.face([(x+.32*cos(i*pi/4),6.91,z+.32*sin(i*pi/4)) for i in range(8)],
                        'white',DOWN,[(.5,.5)]*8)
    # One continuous landing at 30.0 m, 1.2 m below the station datum.
    # scripts/fit-seoul-station.mjs keeps the adjacent DEM on the same grade.
    level, top = -1.2, 1.94
    for bay in [100,110,120,130,140]:
        for off in [-2,2]:
            glass.face([(-4.71,level-1.64+4.78*v,bay+off+4*(.5-u)) for u,v in UV],
                       'entrance',EAST,[(u if off<0 else 1-u,.29+.71*v) for u,v in UV])
            window_panel(-4.71,top,bay+off,4,7-top,FROSTED)
        # Illuminated transoms mark the doors without adding route labels.
        panel(steel,-4.43,top+.06,bay,7.8,.72,'dark')
        shift = .02 if bay>120 else .54
        lights.face([(-4.4,top+.14+.56*v,bay+7.54*(.5-u)) for u,v in UV],
                    'entrance',EAST,[(shift+.44*u,.035+.20*v) for u,v in UV])
        for off in [-4,0,4]:
            tab(wall,-4.55,-4,bay+off,.22,11,.47,'frame')
        for side in [-1,1]:
            edge = bay+4+side*.06
            bar(steel,(-4.8,5.1,edge),(2,7,edge),.17,'alloy',(0,0,side))
            steel.block(-4.55,-2.75,bay+side*3.96,.64,2.11,.54,'frame')
            wall.face([(-4.29, -.68+v*7.72, bay+side*(3.96-2.06*v)+(.5-u)*.302)
                       for u,v in UV], 'frame', EAST)
            for edge in [-1,1]:
                z = bay+side*3.96+edge*.151
                q = bay+side*1.90+edge*.151
                steel.face([(-4.29,-.68,z),(-4.29,7.04,q),(-4.65,7.04,q),(-4.65,-.68,z)],
                           'frame',(0,0,edge))
        # Keep the handles and safety stripe level across the five doorways.
        panel(steel,-4.50,top,bay,7.97,.18,'alloy')
        panel(lights,-4.48,level+1.22,bay,7.92,.11,'white')
        for off in [-2,2]:
            panel(steel,-4.51,level-.67,bay+off,.1,3.82,'frame')
        panel(steel,-4.39,6.43,bay,7.56,.19,'dark')
        panel(lights,-4.36,6.45,bay,7.45,.052,'white')
        panel(steel,-4.45,level+.032,bay,7.92,.167,'alloy')
        # Paired pull handles with short brackets on each leaf.
        for off in [-2,2]:
            for side in [-1,1]:
                z = bay+off+side*.165
                tab(wall,-4.42,level+.93,z,.072,.74,.075,'frame')
                for y in [level+.99,level+1.53]:
                    tab(steel,-4.49,y,z,.11,.085,.22,'frame')
    # Broad cantilever with steel struts over the glass outer face.
    canopy(-7.1,32.9,27.8,86)
    lights.block(6.8,32.86,120,.1,.12,85.98,'white')
    for z in range(80,161,10):
        for side in [-1,1]:
            edge = z+side*.12
            bar(steel,(-7.18,29.43,edge),(6.51,32.9,edge),.25,'alloy',(0,0,side))
        bar(steel,(-7.14,32.89,z),(6.51,32.89,z),.27,'dark',DOWN)
    # Free-standing lettering in front of the continuous glazing.
    letters('서울역',-3.49,25.56,120)
    letters('Seoul Station',-3.49,20.98,120)
    station_link()


def export():
    out = ROOT / 'public/models/heroes/seoul-station.glb'
    if '--' in sys.argv:
        out = Path(sys.argv[sys.argv.index('--')+1])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with TemporaryDirectory() as temp:
        path = Path(temp)
        images = textures(path)
        historic()
        modern()
        relief.old(shell, steel, wall, glass, lights)
        relief.ktx(shell, steel, wall, glass, lights, letters)
        for group in (shell,steel,wall,glass,lights):
            print(group.label,sum(len(poly)-2 for poly in group.polygons))
            group.finish(images)
            if bpy.data.meshes[group.label].validate():
                raise ValueError('Invalid station geometry in ' + group.label)
        raw = path/'station.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False)
        subprocess.run([ROOT/'node_modules/.bin/gltfpack','-i',raw,'-o',out,
                        '-km','-vpf','-vt','14','-vn','8'],check=True)


if __name__ == '__main__':
    export()
