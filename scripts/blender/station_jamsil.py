"""Lotte World Tower, Jamsil. Original procedural shell, local X east, Y up, Z south.
Run with Blender 4.3 + Pillow and installed Node dependencies.
Updates the same GLB and its farShapes entry. Reapply the repository watermark
after regenerating the mesh.
blender -b -t 1 --python-exit-code 1 -P scripts/blender/station_jamsil.py

At 37.5125, 127.1025 the existing game envelope and collision are retained.
The existing 555 m height is retained for near and far views. The Skyscraper
Center lists 555.7 m. The taper, cladding, lobby, crown framing, lights and seam
heading are visual estimates. The 120 upper glazing courses are a texture layout
and do not define the floor count.
The crossed upper lighting recalls one documented evening pattern. The
installation changes over time. Curtain-wall reflections, interior lighting
and the spacing of the cove grid are authored, not measured.
Glass that mirrors the sky, white fins at every pane, faint square plant grids
and long diagonal strips on the last glazing follow a daylight photograph from
across the lake (en.wikipedia.org File:Lotte_World_Tower_day_view_10.jpg). Fin
pitch, pane tilt, tenancy pattern and strip spacing are estimates.
The adjacent mall footprint is distinct from the tower. In particular the
unnamed polygon 63a5ee87 in data/gwanghwamun/overture-lotte-mall.json is not
treated as a verified floor plate or used to move the anchor.

Project and visual references (no external images embedded):
https://www.kpf.com/project/lotte-world-tower (seam, open wings and bridge,
photos 1769_1_000_N915, N803, N794, N237 and N273)
https://www.kpf.com/project/lotte-world-mall (canopy and lobby, lotte_world_mall_1x1)
https://www.skyscrapercenter.com/building/lotte-world-tower/88 (profile, glass)
https://commons.wikimedia.org/wiki/File:Seoul_Skyline_Night_2018.jpg
https://commons.wikimedia.org/wiki/File:Night_in_Songpagu.jpg
"""
import json
import math
import random
import subprocess
import sys
import tempfile
from pathlib import Path

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/blender'))
from facade_batch import Batch, beam, rgb, shade

OUT = ROOT / 'public/models/heroes/lotte-tower.glb'
SEAM = math.radians(23)
DECK = 498
BAYS = 64
PIERS = 32
LOBBY = 8.7
COURSE = 7
SILL = 1024 - 120*COURSE


def radius(y):
    # Fuller lower half and a quicker close toward the crown, fitted by eye
    # to a level photograph across Seokchon Lake (widths at 30, 55, 76, 90%).
    return 35.63 - 25.3*max(0, (y-LOBBY)/(555-LOBBY))**2.2


def silhouette():
    """Fit the skyline batch to the near shell, including the two open petals.

    A dodecagon averages the rounded square at street level. Fit the upper
    ellipses in the local axes of the split. The far assembler's yaw is the
    opposite of rotate(). Everything still goes into its one existing mesh.
    """
    y = [-4, 116, 244, 361, 444, DECK]
    r = [round(radius(h)*(1.016 + .104*(1-max(h,0)/555)**4), 2) for h in y]
    shapes = [['f', 0, a, 0, p, p, q, q, b-a, 12, 0, 0xacc1ce, 0, 0, b == DECK]
              for a,b,p,q in zip(y, y[1:], r, r[1:])]
    yaw = round(-SEAM, 6)
    shapes.append(['b', 0, 540.78, 0, 1.6, .35, 10.8, yaw, 0x718394])
    for w in (-1,1):
        x,_,z = rotate(0,0,8.55*w)
        shapes.append(['f', round(x,3), DECK, round(z,3), 15.7, 6.38, 10.2, 3.3,
                       555-DECK, 8, yaw, 0xc6d0dc])
    return shapes


def update_silhouette():
    path = ROOT / 'public/data/landmarks-meta.json'
    text = path.read_text(encoding='utf-8')
    old = json.loads(text)['farShapes']['lotte-tower']
    # This shared manifest is compact. Never reformat unrelated numbers or keys.
    def entry(values):
        return '"lotte-tower":' + json.dumps(values, separators=(',', ':'))
    if text.count(entry(old)) != 1:
        raise ValueError('Expected one existing farShapes entry for lotte-tower')
    path.write_text(text.replace(entry(old), entry(silhouette())), encoding='utf-8')


def crossed_lights(im, span, bottom, top, day=False):
    """An evening diamond pattern across the last glazing and open fin strips."""
    width = im.width
    scale = (.36 if day else .58) if bottom == LOBBY else 1.19
    draw = ImageDraw.Draw(im)
    # Regular pitch along the taper, in continuous local wall UV. Never close
    # the physical gap between fins or draw a luminous plane across the roof.
    for j in range(span):
        height = top - (top-bottom)*(j+.5)/span
        if height < 454:
            break
        # Long diagonals, two crossings to a half shell. By day the strips
        # stay visible as pale lines on the last glazing.
        v = (height-454)/46
        for i in range(2):
            for x in (i+v%1, i+1-v%1):
                for distance, color in (((.03,'#eef3f4'),) if day else
                        ((.075,'#2f3240'),(.044,'#8f90a4'),(.026,'#f4f1ff'))):
                    c = round(width*x/2)
                    r = round(width*distance*scale/2)
                    draw.line((c-r,j,c+r,j), color)


def lobby(d, n):
    """Double height windows and paired doors. First 120 rows of the sill map."""
    # Interior views alternate between a bright colonnade and the warm return
    # behind the glass. The three projected planes share these texture slots.
    for i in range(16):
        door = i >= 12
        x, y = i*64, 1024-SILL
        for pen, evening in ((d,False),(n,True)):
            brass = '#b09272' if evening else '#afada3'
            ink = '#352e2c' if evening else '#304959'
            gold = '#ffdfa6' if evening else '#f3efe1'
            for j in range(120):
                k = .79 + .16*math.cos(i*2.43) + .07*math.cos(j*.14)
                if door:
                    base = (202,172,130) if evening else (112,135,149)
                    if j >= 58:
                        k *= .54 + (j-58)/158
                else:
                    base = (204,165,124) if evening else (109,146,162)
                    k *= .6 + .4*math.sin(math.pi*j/120)
                pen.line((x,y+j,x+63,y+j),rgb(base,k))
            # Receding ceiling coves and the piers behind the windows.
            soffit = 28 if door else 13
            for k in range(3):
                a = y+soffit-9*k
                if a < y:
                    break
                pen.line((x,a,x+63,a),ink)
                for j in range(2):
                    u = x+7+6*k+j*28
                    pen.rectangle((u,a+2,u+8-k*2,a+3),gold)
            for u in ((16,58) if i%3 else (7,39)):
                a,b = y+soffit,y+(79 if door else 102)
                pen.rectangle((x+u-3,a,x+u+2,b), ink)
                pen.line((x+u+2,a,x+u+2,b),brass)
                pen.line((x+u+3,a,x+u+3,b),gold)
            # A recessed wall and a row of seats beneath the mezzanine.
            if not door:
                pen.rectangle((x,y+46,x+63,y+52),ink)
                pen.line((x,y+45,x+63,y+45),brass,2)
                pen.line((x,y+53,x+63,y+53),gold,2)
                pen.line((x,y+55,x+63,y+55),'#ba874d' if evening else '#637c8d')
                for u in range(7,62,14):
                    pen.line((x+u,y+57,x+u,y+91),ink)
                if i%3:
                    pen.rectangle((x+5,y+86,x+33,y+91),ink)
                    pen.rectangle((x+38,y+84,x+56,y+91),ink)
                pen.rectangle((x,y+103,x+63,y+119),ink)
                for j in (0,21,43,63):
                    pen.line((x+j,y,x+j,y+119),ink,2)
                    if not evening and j < 63:
                        pen.line((x+j+1,y,x+j+1,y+119),'#ccd6d9')
                for j in (25,73):
                    pen.line((x,y+j,x+63,y+j),ink,2)
                    pen.line((x,y+j+1,x+63,y+j+1),brass)
            else:
                # Two narrow dark joints, kick plate, paired push rails and
                # floor reflection. One texture slot corresponds to one leaf.
                pen.rectangle((x,y+69,x+63,y+77),ink)
                pen.rectangle((x,y+77,x+63,y+79),brass)
                for k in (83,95,104):
                    pen.line((x,y+k,x+63,y+k),ink)
                pen.line((x+14,y+80,x+2,y+114),ink)
                pen.line((x+42,y+80,x+58,y+114),ink)
                for k in (0,62):
                    pen.rectangle((x+k,y,x+k+1,y+119),ink)
                pen.rectangle((x,y+112,x+63,y+119),ink)
                pen.line((x,y+1,x+63,y+1),gold)
                pen.line((x,y+112,x+63,y+112),brass,2)
    # Service glazing and intermittent intake slots between the two lobes.
    for j in range(64):
        intake = 23 <= j < 50
        pane = rgb((47,58,72) if intake else (115,150,173),.8+.18*math.cos(j*.16))
        d.line((64,960+j,127,960+j),pane)
        if not intake:
            n.line((64,960+j,127,960+j),'#212f42')
        for k in (64,84,106,127):
            d.point((k,960+j),'#344359')
            n.point((k,960+j),'#0c141d')
    for j in (1,16,24,31,38,45,57):
        d.line((64,960+j,127,960+j),'#233746')
        n.line((64,960+j,127,960+j),'#525565')
    # Cove grid under the curving entrance canopy. One 2 by 4 m tile. Dark
    # reveals and a soft falloff toward each frame without per-panel geometry.
    for y in range(64):
        for x in range(32):
            u,v = x%16,y%16
            k = min(u,v,15-u,15-v)
            s = (.145,.55,.74,.82,.88,.94,.98,1)[k]
            d.point((x,960+y),rgb((234,225,210),s))
            n.point((x,960+y),rgb((238,206,162),s))


def reflections(day, night):
    """Broken reflections in adjacent lobby panes, drawn from scratch."""
    rng = random.Random(678)
    floor = 1024-SILL
    for image,evening in ((day,False),(night,True)):
        p = ImageDraw.Draw(image, 'RGBA')
        # Low neighbouring roofs and dark vertical fins partially mask the
        # mezzanine. Reflections continue across several panes at a time.
        for x in range(0,1024,128):
            y = floor + rng.randint(27,49)
            cap = floor + 77 if x >= 768 else floor + 101
            x1 = x + rng.randint(83,126)
            wall = (25,38,49,88) if evening else (31,59,76,107)
            trim = (131,165,183,49) if evening else (192,218,233,64)
            p.polygon([(x,y+9),(x1,y),(x1,cap),(x,cap)],wall)
            for j in range(y+9,cap,9):
                p.line((x,j,x1,j-8),trim)
            for u in range(x,x1,9):
                p.line((u,y+9-(u-x)//12,u,cap),wall,2)
            for u in range(x+13,x+128,43):
                h = rng.randint(12,36)
                p.line((u,cap-h-4,u,cap),wall,2)
                for _ in range(21):
                    v = rng.randint(-9,9)
                    w = cap-h + rng.randint(-13,8)
                    p.ellipse((u+v-3,w-4,u+v+3,w+4), (18,34,32,44))
        # Wide pale stone springers receive a little bounced light.
        for j in range(64):
            k = .61 + .28*j/63 + .07*math.cos(j*.12) if evening else .95
            color = (235,208,172) if evening else (219,216,210)
            p.line((136,960+j,199,960+j),rgb(color,k))


def atlas():
    """Same two 1024 px maps as before. Reserve more pixels for eye level."""
    # A 130 m wide half-shell and 490 m of glazing want taller, narrower
    # texels. Fold the stack once to share the 1K lobby map. This preserves
    # individual floor lines on a mobile screen across Seokchon Lake.
    day = Image.new('RGB',(512,240*COURSE),'#8095a3')
    night = Image.new('RGB',day.size,'#05070b')
    d,n = ImageDraw.Draw(day),ImageDraw.Draw(night)
    rng = random.Random(123555)
    plant = {12,13,26,27,42,57,58,79,92,93,104}
    # Base colour is the mirror tint of a metallic pane, so the sky supplies
    # the picture. Only the small differences between panes are painted.
    for level in range(120):
        y = (119-level)*2*COURSE
        high = level/119
        office = level < 39
        # Whole tenancies share one switch. Floors in between stay dark apart
        # from a cleaner's bay or a corridor. An estimate, not a schedule.
        busy = rng.choice((.0,.05,.12,.3,.62,.9)) if office else rng.choice((.0,.05,.09,.16,.24))
        full = level in (1,15,38,74,107,116)
        run,on = 0,False
        for pane in range(64):
            x = pane*8
            t = (pane+.5)/64
            if not run:
                on = rng.random() < busy
                run = rng.randint(2,9) if office else rng.randint(1,3)
                lamp = rng.choice(((255,222,176),(255,240,218),(226,238,255)) if office
                                  else ((255,196,128),(255,214,160),(240,232,222)))
                scale = rng.choice((.34,.5,.7,.95))
            run -= 1
            grille = level in plant and (abs(t-.5) < .11 or abs(t-.16) < .045)
            k = .97 + .05*high + rng.choice((-.055,-.02,0,.015,.05))
            if level < 7+(pane//2*5)%11:
                k *= .84+.05*math.cos(pane//2)
            tint = rgb((205,219,225),round(40*k)/40)
            d.rectangle((x,y,x+7,y+13),tint)
            if grille:
                # Small square intakes behind the fins, close in tone to glass.
                for i in (2,5):
                    d.rectangle((x+i,y+3,x+i+1,y+8),'#717d84')
            # Insulated spandrel, slab edge and transom.
            d.rectangle((x,y+10,x+7,y+12),rgb(tint,.90))
            d.line((x,y+13,x+7,y+13),'#dfe6e8')
            d.line((x,y+9,x+7,y+9),rgb(tint,.74))
            d.line((x,y,x,y+13),'#e9eef0')
            d.line((x+4,y,x+4,y+13),rgb(tint,.84))
            n.rectangle((x+1,y+2,x+7,y+8),'#070a10')
            if (on or full) and not grille:
                glow = scale*rng.choice((.8,1,1,1.1)) if on else .42
                n.rectangle((x+1,y+2,x+7,y+8),rgb(lamp,glow*.62))
                n.line((x+1,y+2,x+7,y+2),rgb(lamp,min(1,glow*1.3)))
                n.line((x+1,y+3,x+7,y+3),rgb(lamp,glow*.9))
                n.line((x+1,y+8,x+7,y+8),rgb(lamp,glow*.36))
                if rng.random() < .3:
                    # A blind half way down.
                    n.rectangle((x+1,y+2,x+7,y+2+rng.randint(1,3)),rgb(lamp,glow*.4))
                n.line((x+4,y+2,x+4,y+8),rgb(lamp,glow*.2))
            if level in (57,107,119):
                n.line((x,y+12,x+7,y+12),'#75818a')
    crossed_lights(day,240*COURSE,LOBBY,DECK,True)
    crossed_lights(night,240*COURSE,LOBBY,DECK)
    def fold(src):
        out = Image.new('RGB',(1024,1024))
        mid = 120*COURSE
        out.paste(src.crop((0,mid,512,mid*2)),(0,0))
        out.paste(src.crop((0,0,512,mid)),(512,0))
        return out
    day,night = fold(day),fold(night)
    d,n = ImageDraw.Draw(day),ImageDraw.Draw(night)
    lobby(d,n)
    reflections(day,night)
    return day.quantize(96),night.quantize(128)


def coating():
    """Pane tilt and the split between coated glass, stone and soffits.

    Every 1.8 m pane sits about half a degree off its neighbours and bows a
    little, so clouds break from sheet to sheet. The amounts are estimates,
    raised to survive the game's 128 px sky probe. Both maps follow the atlas.
    """
    rng = random.Random(4711)
    size,sill = 512,(1024-SILL)//2
    bend = Image.new('RGB',(size,size),(128,128,255))
    p = bend.load()
    def write(x,y,a,b):
        p[x,y] = (round(128+127*a),round(128+127*b),round(255*math.sqrt(1-a*a-b*b)*.5+127.5))
    for half in (0,256):
        for row in range(sill//COURSE):
            for col in range(64):
                a,b = rng.gauss(0,.013),rng.gauss(0,.015)
                for j in range(COURSE):
                    for i in range(4):
                        write(half+col*4+i,row*COURSE+j,a+(i-1.5)*.006,b-(j-3)*.0035)
    # Two lobby panes to a 64 px slot, much flatter.
    for slot in range(32):
        a,b = rng.gauss(0,.006),rng.gauss(0,.006)
        for y in range(sill,sill+60):
            for x in range(slot*16,slot*16+16):
                write(x,y,a,b)
    # Red is unused, green is roughness, blue is metalness.
    side = 128
    finish = Image.new('RGB',(side,side),(0,30,218))
    pen = ImageDraw.Draw(finish)
    top = (1024-SILL)//8
    pen.rectangle((0,top,side,top+14),(0,26,92))
    pen.rectangle((0,120,side,side),(0,140,0))
    pen.rectangle((8,120,15,side),(0,46,170))
    return bend,finish


def coat(name, folder):
    """Wire both maps into a material that Batch.emit has already made."""
    mat = bpy.data.materials[name]
    nodes,links = mat.node_tree.nodes,mat.node_tree.links
    shader = nodes.get('Principled BSDF')
    images = []
    for key,image in zip(('tilt','finish'),coating()):
        path = folder/(name+'-'+key+'.png')
        image.save(path,optimize=True)
        tex = nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(str(path))
        tex.image.colorspace_settings.name = 'Non-Color'
        images.append(tex)
    bump = nodes.new('ShaderNodeNormalMap')
    links.new(images[0].outputs['Color'],bump.inputs['Color'])
    links.new(bump.outputs['Normal'],shader.inputs['Normal'])
    split = nodes.new('ShaderNodeSeparateColor')
    links.new(images[1].outputs['Color'],split.inputs['Color'])
    links.new(split.outputs['Green'],shader.inputs['Roughness'])
    links.new(split.outputs['Blue'],shader.inputs['Metallic'])


def rotate(x, y, z):
    c, s = math.cos(SEAM), math.sin(SEAM)
    return Vector((x*c-z*s,y,x*s+z*c))


def surface(u, y, wing, offset=0):
    """One half of a continuous convex glass envelope, seam to seam.

    A rounded square at the pavement flows into a circular upper floor.
    The angle parameter follows the same seam all the way up the tower.
    """
    h = max(0, (y-LOBBY)/(555-LOBBY))
    width = radius(y)
    power = 2 + 7.6*(1-h)**3.9
    half_slot = 1.42 + 1.97*h*h + 1.44*max(0, (y-DECK)/(555-DECK))
    angle = math.asin(half_slot/width)
    a = angle + u*(math.pi-2*angle)
    # Start at the eastern notch and follow the south elevation clockwise.
    dx = math.cos(a + SEAM)
    dz = math.sin(a + SEAM)
    r = width / (abs(dx)**power + abs(dz)**power)**(1/power)
    return Vector((wing*dx*(r+offset), y, wing*dz*(r+offset)))


WHITE = (.83,.86,.875)
SILVER = (.60,.65,.68)
DARK = (.079,.103,.147)
STEEL = (.214,.266,.314)


def channel(batch, a, b, width, depth, color):
    """Extruded sections that end inside a frame or join another section."""
    axis = (b-a).normalized()
    ref = Vector((0,1,0)) if abs(axis.y) < .96 else Vector((0,0,1))
    s = axis.cross(ref).normalized()*width/2
    t = axis.cross(s).normalized()*depth/2
    ring = [s+t,-s+t,-s-t,s-t]
    for i in range(4):
        u,v = ring[i-1],ring[i]
        batch.quad((a+u,a+v,b+v,b+u),color)


def strip(batch, rows, color):
    # Continuous fins. Share normals toward the next course, keep the hard
    # fold between front and side. No intermediate seams at each floor.
    left,right = [batch.vertex(p,color) for p in rows[0]]
    for a,b in rows[1:]:
        x,z = batch.vertex(a,color),batch.vertex(b,color)
        batch.faces.append((left,right,z,x))
        left,right = x,z


def shaft(shell, metal, lights):
    # Coarser tessellation on near-straight sections, denser on the shoulder.
    levels = [0, 3, 8, 14, 21, 29, 37, 45, 53, 60, 69, 76, 83, 90, 97, 104, 110, 115, 120]
    heights = [LOBBY + (DECK-LOBBY)*f/120 for f in levels]
    for w in (1,-1):
        rows = []
        for h, level in zip(heights,levels):
            row = []
            for i in range(BAYS+1):
                u = 1 - i/BAYS
                k = (.67 if i in (0,BAYS) else 1) * (.78 if not level else 1)
                row.append((surface(u,h,w), shade(k)))
            rows.append(((SILL+level*COURSE)/1024, row))
        start = len(shell.uvs)
        shell.grid(rows, 1, False)
        # Both halves share the crease normals. Only the UVs split at
        # floor 60, so the vertical fin strips have no visible join.
        cut = start + levels.index(60)*BAYS*4
        for i in range(start,len(shell.uvs)):
            u,v = shell.uvs[i]
            half = int(i >= cut)
            uv = ((u+half)*.5,2*v-(1 if half else SILL/1024))
            shell.uvs[i] = uv
        # Projecting paired white lacquer fins stand out at grazing angles.
        # Fine mullions and louvres between them stay in the maps.
        for i in range(BAYS+1):
            u = i/BAYS
            edge = i in (0,BAYS)
            pair = i in (1, BAYS-1)
            width = .43 if edge else .24 if pair else .15
            layers = [[],[],[]]
            for y in heights:
                h = y/555
                du = width/(111-61*h)
                tip = .52 if edge else .387 if pair else .34
                a = surface(u-du,y,w,tip)
                b = surface(u+du,y,w,tip)
                layers[0].append((surface(u-du,y,w,-.04),a))
                layers[1].append((a,b))
                layers[2].append((b,surface(u+du,y,w,-.04)))
            strip(metal,layers[0],SILVER)
            strip(lights if edge else metal, layers[1], WHITE)
            strip(metal,layers[2],STEEL)
        # Real transoms and slab edges on the first ten floors, where the
        # map's 0.4 m texels would blur within arm's reach of the street.
        for level in range(1,21):
            y = LOBBY + (DECK-LOBBY)*level/240
            slab = level%2 == 0
            for i in range(BAYS//2):
                a,b = [surface(k*2/BAYS,y,w,.14) for k in (i,i+1)]
                up = Vector((0,.36 if slab else .1,0))
                metal.quad([b,a,a+up,b+up],SILVER if slab and level < 14 else STEEL)
                if slab:
                    back = [surface(k*2/BAYS,y,w,-.03) for k in (i,i+1)]
                    metal.quad([a+up,back[0]+up,back[1]+up,b+up],SILVER)
        # A sparse opaque core inside the tower casts its shadow. The runtime
        # excludes all luminous meshes (including the glass) from shadow maps.
        for i in range(0,BAYS,4):
            u,v = i/BAYS,(i+4)/BAYS
            for a,b in zip(heights[::3], heights[3::3]):
                metal.quad([surface(u,a,w,-1.6), surface(v,a,w,-1.6),
                            surface(v,b,w,-1.6), surface(u,b,w,-1.6)],DARK)
        # Recessed service joint. The dark glass and returns are distinct
        # surfaces so that the seam remains legible from the river.
        def notch(y, inset):
            a,b = surface(0,y,w),surface(1,y,-w)
            return (a.lerp(b,inset), b.lerp(a,inset))
        for y0,y1 in zip(heights,heights[1:]):
            a,b = notch(y0,0)
            d,c = notch(y1,0)
            def recess(p):
                return p - rotate(w*1.1,0,0)
            l,r,q,t = [recess(v) for v in (a,b,c,d)]
            shell.panel([l,r,q,t],65/1024,127/1024,1/1024,63/1024)
            metal.quad((a,l,t,d),STEEL)
            metal.quad((b,r,q,c),STEEL)
        for y in range(12,497,8):
            a,b = notch(y,.012)
            offset = rotate(-.6*w,0,0)
            up = Vector((0,.483,0))
            metal.quad([a+offset,b+offset,b+offset+up,a+offset+up],SILVER)
    # Close the occupied floor under the open crown.
    for i in range(BAYS//2):
        a,b = i/BAYS,(i+1)/BAYS
        for w in (1,-1):
            metal.quad([surface(a,DECK,w),surface(b,DECK,w),
                        surface(1-b,DECK,-w),surface(1-a,DECK,-w)],STEEL)


def crown(metal, lights):
    led_uv = {}
    # Two open crescents. The fins do not meet over the bridge. The glazing
    # stops at the roof deck, so the gaps are visible against the real sky.
    count = 32
    for w in (1,-1):
        def petal(i,y,depth=0):
            return surface(i/count,y,w,depth)
        for i in range(count+1):
            edge = i in (0,count)
            top = 554.72 - 2.09*math.sin(math.pi*i/count)**2
            levels = [DECK, 516, 534, top]
            for a,b in zip(levels,levels[1:]):
                p,q = petal(i,a),petal(i,b)
                thickness = .75 if edge else .421
                beam(metal,p,q,thickness,thickness,WHITE)
                # The illuminated leading edge is an inset strip, leaving
                # the sides of each fin dark when viewed across the skyline.
                du = .317 if edge else .308
                depth = .586 if edge else .297
                lights.quad([petal(i-du,a,depth),petal(i+du,a,depth),
                             petal(i+du,b,depth),petal(i-du,b,depth)], WHITE)
                if not edge:
                    for vertex,col,h in zip(lights.faces[-1],(-du,du,du,-du),(a,a,b,b)):
                        v = (33 + 94*(h-DECK)/(555-DECK))/128
                        led_uv[vertex] = ((i+col)/count,v)
            if edge:
                beam(metal,petal(i,DECK,-1.71),petal(i,top,-1.71),.524,.602,SILVER)
                beam(lights,petal(i,554.73),petal(i,555),.4,.4,(1,.014,.009))
        for j, y in enumerate((500,508,516,525,534,543,551)):
            # Horizontal girts behind the outer fins. Trussed sides and two
            # open maintenance decks, all sharing the metal mesh.
            for i in range(count):
                a,b = petal(i,y,-.28),petal(i+1,y,-.28)
                if j in (2,5):
                    metal.quad([a,b,petal(i+1,y,-2.1),petal(i,y,-2.1)],STEEL)
                metal.quad([a,b,b+Vector((0,.37,0)),a+Vector((0,.37,0))],SILVER)
            for i in range(0,count,4):
                p,q = petal(i,y,-1.2),petal(i+4,y,-1.2)
                if j < 6:
                    if (i//4 + j)%2:
                        p = petal(i,y+8,-1.2)
                    else:
                        q = petal(i+4,y+8,-1.2)
                    channel(metal,p,q,.23,.225,SILVER)
            a,b = petal(0,y,-1.78),petal(count,y,-1.78)
            channel(metal,a,b,.39,.34,STEEL)
        # A pair of rectangular lift frames and diagonal braces below the
        # footbridge. Narrow at the top to respect the taper of the crown.
        for i in (4,11,21,28):
            beam(metal,petal(i,DECK,-2.17),petal(i,551,-2.17),.38,.53,STEEL)
        for y in (501,516,530,541.2,550):
            def corner(x, z):
                return rotate(x*w, y, z*w)
            metal.quad([corner(-5,4),corner(5,4),corner(5,7),corner(-5,7)],STEEL)
            beam(metal,corner(-5,4),corner(5,4),.36,.36,SILVER)
    # Shallow catenary and two handrails. No solid luminous core.
    def walk(x,t,h):
        return rotate(x,540.78 + .42*t*t + h, 4.19*t)
    for i in range(10):
        u,v = i/5-1,(i+1)/5-1
        metal.quad([walk(-.79,u,0),walk(.79,u,0),walk(.79,v,0),walk(-.79,v,0)],DARK)
        for d in (-.76,.76):
            channel(metal,walk(d,u,0),walk(d,u,1.26),.053,.053,SILVER)
            channel(metal,walk(d,u,1.26),walk(d,v,1.26),.056,.056,WHITE)
            channel(lights,walk(d,u,0),walk(d,v,0),.103,.103,(.89,.76,.59))
    return led_uv


def springer(glass, lights, point, x):
    """Quadrant return from a recessed pier to the luminous canopy."""
    # The curve starts within the existing collision edge and extends into
    # the cantilever only at full overhead clearance.
    rows = []
    for z,h in ((35.853,-1.58),(35.853,3.55),(35.87,4.01),(36.01,4.4),
                (36.35,4.77),(36.81,5.02),(37.32,5.11)):
        span = .385 + .063*(z-35.83)
        y = h-.0026*x*x
        rows.append([point(x+dx,y,z) for dx in (-span,span)])
    for i,(a,b) in enumerate(zip(rows,rows[1:])):
        lo = 63 if i == 0 else 36-6*i
        hi = 30 if i == 0 else lo-6
        glass.panel([a[0],a[1],b[1],b[0]],138/1024,198/1024,lo/1024,(hi+1)/1024)
        for side in (0,1):
            u = x+(.385 if side else -.385)
            p,q = point(u,a[side].y,35.72),point(u,b[side].y,35.72)
            glass.panel([p,a[side],b[side],q],138/1024,198/1024,lo/1024,(hi+1)/1024)
            if i:
                channel(lights,a[side],b[side],.047,.058,(1,.82,.58))


def podium(glass, metal, lights):
    # Low sill reaches below the DEM on all four tiles, including the interval
    # before live terrain replaces the coarser landmark height.
    for w in (1,-1):
        for i in range(PIERS):
            u,v = i/PIERS,(i+1)/PIERS
            p,q = surface(u,LOBBY,w),surface(v,LOBBY,w)
            a,b = surface(u,LOBBY,w,-.19),surface(v,LOBBY,w,-.19)
            def low(p,y):
                return Vector((p.x,y,p.z))
            metal.quad([low(a,-9), low(b,-9),low(b,-1.34),low(a,-1.34)],SILVER)
            left = (i%12)*64
            glass.panel([low(b,-1.34),low(a,-1.34),a,b],
                        (left+1)/1024,(left+63)/1024,65/1024,(SILL-1)/1024)
            metal.quad([a,b,q,p],DARK)
            channel(metal,p,q,.295,.33,WHITE)
            base = 5.12 if abs(p.x)<12 and abs(p.z)>33 else -1.36
            channel(metal,low(p,base),p,.156,.23,SILVER)
            if base < 0:
                channel(metal,low(p,3.99),low(q,3.99),.106,.14,STEEL)
            channel(lights,low(p,8.39),low(q,8.39),.096,.127,(.99,.805,.572))
        a,b = surface(0,LOBBY,w),surface(1,LOBBY,-w)
        metal.quad([a,b,low(b,-9),low(a,-9)],STEEL)
    # Facing Seokchon Lake and the station. Vertical supports remain behind
    # the collision edge. Only the cantilever and its soffit extend past it.
    for w in (1,-1):
        def point(x,y,z):
            return Vector((x*w, y, z*w))
        # The plaza falls toward the lake. Take door hardware down with it.
        step = -.91 if w == 1 else -.12
        for i in range(-4,4):
            a,b = 1.54*i,1.54*(i+1)
            p,q = point(a,step,35.72),point(b,step,35.72)
            vertical = Vector((0,3.31,0))
            left = 768+(i%4)*64
            glass.panel([p,q,q+vertical,p+vertical],
                        (left+1)/1024,(left+63)/1024,65/1024,(SILL-1)/1024)
            metal.quad([point(a,-1.58,35.72),point(b,-1.58,35.72),q,p],STEEL)
            channel(metal,p,p+vertical,.064,.136,STEEL)
            channel(metal,p+vertical,q+vertical,.12,.21,STEEL)
            # Each pair of pulls faces the meeting stile. Recess the ends
            # into the glass instead of suspending the handles in space.
            pos = b-.172 if i%2 == 0 else a+.172
            for h in (.81,1.52):
                channel(metal,point(pos,step+h,35.72),point(pos,step+h,35.91),.063,.062,SILVER)
            beam(metal,point(pos,step+.73,35.92),point(pos,step+1.60,35.92),.057,.054,WHITE)
            channel(lights,point(a,step+3.39,35.84),point(b,step+3.39,35.84),
                    .051,.078,(.94,.77,.45))
        channel(metal,q,q+vertical,.064,.136,STEEL)
        for i in (-5,-2.5,0,2.5,5):
            beam(metal,point(i,step+3.34,35.74),point(i,5.26,35.74),.122,.174,DARK)
        for side in (-1,1):
            for x in (6.58,11.25):
                foot = point(side*x,-1.58,35.58)
                channel(metal,foot,point(side*x,5.4,35.58),.768,.35,WHITE)
                springer(glass,lights,point,side*x)
            a,b = sorted((side*6.62,side*11.21))
            glass.panel([point(a,step,35.63),point(b,step,35.63),
                         point(b,5.3,35.63),point(a,5.3,35.63)],.002,.062,65/1024,173/1024)
            # Bronze reveals around the two vestibules.
            for i in range(8,11):
                x = side*i
                channel(metal,point(x,step,35.78),point(x,5,35.78),.097,.163,(.42,.337,.228))
        def soffit(i,z,h):
            return point(i, h + 5.12 - .0026*i*i, z - .0045*i*i)
        for i in range(-14,14,2):
            a,b,c,d = [soffit(x,z,h) for x,z,h in ((i,35,0),(i+2,35,0),(i+2,39,0),(i,39,0))]
            glass.panel([a,b,c,d],.5/1024,31.5/1024,.5/1024,63.5/1024)
            up = Vector((0,.407,0))
            metal.quad([a+up,b+up,c+up,d+up],SILVER)
            metal.quad([d,c,c+up,d+up],WHITE)
            channel(metal,a,d,.081,.069,STEEL)
            channel(metal,soffit(i,37,0),soffit(i+2,37,0),.065,.067,STEEL)
            channel(metal,d,c,.216,.138,DARK)
            channel(lights,soffit(i,39.08,.029),soffit(i+2,39.08,.029),
                    .074,.097,(1,.846,.596))
            if i == -14:
                metal.quad([a,d,d+up,a+up],SILVER)
            if i == 12:
                metal.quad([b,c,c+up,b+up],SILVER)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # The engine treats any material called glass as a dielectric with 4%
    # reflection. This coated pane is a tinted mirror, hence the name.
    shell = Batch('Jamsil_Curtain', .12, .8)
    metal = Batch('Jamsil_Structure', .42, .12)
    lights = Batch('Jamsil_Crown', .32, .305)
    shaft(shell,metal,lights)
    led_uv = crown(metal,lights)
    podium(shell,metal,lights)
    with tempfile.TemporaryDirectory() as folder:
        temp = Path(folder)
        shell.emit(temp,atlas(),1.45)
        coat(shell.name,temp)
        metal.emit(temp)
        # glTF does not multiply emissiveFactor by vertex color. Different
        # UV swatches keep the red warning lights and warm lobby distinct
        # from the cool strips on the crown without an extra draw call.
        daylight = Image.new('RGB', (256,128), 'white')
        emission = Image.new('RGB', daylight.size, '#36445e')
        crossed_lights(emission,96,DECK,555)
        colors = ((178,203,228), (221,215,255), (255,218,165), (255,19,10))
        for i, color in enumerate(colors):
            emission.paste(color, (i*64,96,(i+1)*64,128))
        for face in lights.faces:
            r,g,b,_ = lights.colors[face[0]]
            k = 3 if g < .1 else 2 if r > b else 1 if lights.vertices[face[0]][2] >= DECK else 0
            for v in face:
                lights.uvs.append(led_uv.get(v,((k+.5)/4,.125)))
        lights.emit(temp,(daylight,emission),1.46)
        raw = temp / 'lotte-tower.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_yup=True,
                                  export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                                  export_animations=False, export_cameras=False, export_lights=False)
        subprocess.run(['node','scripts/compress-heroes.mjs',raw],cwd=ROOT,check=True)
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_bytes(raw.read_bytes())
        update_silhouette()
        print('Lotte World Tower',OUT.stat().st_size,'bytes')


if __name__ == '__main__':
    main()
