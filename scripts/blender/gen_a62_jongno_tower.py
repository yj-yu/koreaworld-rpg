"""Jongno Tower at Jonggak. MIT License.
blender -b -t 1 --python-exit-code 1 -P scripts/blender/gen_a62_jongno_tower.py
Requires Blender 4.3, Pillow and the repository's Node packages.

Local +Z faces the intersection. The existing 37.570759,126.983619 anchor,
-0.785 rad yaw, collision and distant proxy are applied by the game.
The 133.5 m height and upper storey dimensions (64 by 40 by 11.5 m) follow
https://ko.wikipedia.org/wiki/종로타워 . The podium follows the curved site
outline in world-static.json. Core placements, glazing, roof aperture, entry
and lighting are approximations. The former restaurant is not an active venue.

Photographs for visual reference only, no third-party texture or geometry:
https://commons.wikimedia.org/wiki/File:Jongno_Tower_Seoul_-_panoramio.jpg
https://commons.wikimedia.org/wiki/File:Incidental_view_of_Jongno_Tower_in_August_2024.jpg
https://commons.wikimedia.org/wiki/File:Jong-no_1-ga_2018.jpg
https://commons.wikimedia.org/wiki/File:Seoul_Nightscape.jpeg
"""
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
from facade_batch import Batch, beam, rgb, shade, spline

OUT = ROOT / 'public/models/heroes/jongno-tower.glb'
TAU = math.tau
UP = Vector((0, 1, 0))
WHITE = (.782, .808, .816)
SILVER = (.491, .55, .57)
STEEL = (.246, .278, .298)
DARK = (.075, .089, .091)
LIMESTONE = (.483, .473, .431)
CORES = [(-29.3, 2.54), (29.54, 4.42), (.64, -15.22)]


def facade():
    """A single paired atlas. Each range has a different facade treatment:
    0..80 entry, 80..240 green fins, 240..400 blue offices, 400..464 sky
    floor, 464..512 recessed core glazing. Rows run from bottom to top.
    """
    rng = random.Random(621999)
    day = Image.new('RGB', (512, 512), '#496579')
    night = Image.new('RGB', day.size, '#19222c')
    d, n = ImageDraw.Draw(day), ImageDraw.Draw(night)

    def rect(brush, x, y, w, h, color):
        brush.rectangle((x,512-y-h,x+w-1,511-y), color)

    for i in range(32):
        x = i*16
        # Gentle skyline reflection. Wider groups of neighbouring lit panes
        # break up the horizontal spandrels without a row of identical lamps.
        edge = .94 + .073*math.sin(i*.83) + .112*math.sin(i*.36)
        horizon = rng.randrange(263,315)
        for j in range(20):
            y = 80+j*16
            lower = j < 10
            sky = .75 + j*.023 + .081*math.sin(j*.78)
            tint = (.772 if not lower and y < horizon else 1)*edge
            k = sky*tint*rng.uniform(.945,1.032)
            glass = rgb((88,147,145) if lower else (102,158,186), k)
            rect(d,x,y,16,16,glass)
            if lower:
                rect(d,x,y,16,4,rgb((154,180,165),edge))
                rect(d,x,y+4,16,1,'#274246')
                rect(d,x,y+12,16,1,'#b2c6bf')
            else:
                rect(d,x,y+2,16,2,rgb((131,177,193),k))
                rect(d,x,y+5,16,1,rgb(glass,.74))
            if rng.random() < (.37 if lower else .24) or j in (3,10,17):
                light = rng.choice(((253,225,183),(220,232,245),(159,198,218)))
                f = rng.uniform(.58,1)
                rect(n,x+1,y+5,14,9,rgb(light,f))
                rect(n,x+1,y+13,14,1,rgb(light,1.04))
                rect(n,x+5,y+5,1,9,rgb(light,.45))
                if rng.random() < .63:
                    rect(n,x+1,y+5,14,rng.randint(2,5),'#384553')
            rect(d,x,y,1,16,'#2a3c49')
            rect(d,x+1,y,1,16,'#97b2b5')
            rect(d,x,y+15,16,1,'#36495c')
        for j in range(64):
            # Suspended glass and the pale diffused band at its base.
            k = (.64+.39*j/64+.106*math.cos(j*.23))*edge
            rect(d,x,400+j,16,1,rgb((99,157,187),k))
            rect(n,x,400+j,16,1,rgb((38,61,84),k))
        if rng.random() < .68:
            rect(n,x+2,414,12,25,rgb((255,214,161),rng.uniform(.52,.88)))
            rect(n,x+2,437,12,2,'#ffe9c8')
        for j in (402,411,440,458):
            rect(d,x,j,16,2,'#a7b4bc')
            rect(n,x,j,16,2,'#354555')
        rect(d,x,400,1,64,'#475965')
        rect(d,x,464,16,48,rgb((47,79,93),edge))
        rect(d,x,464,2,48,'#9bacae')
        for j in range(4):
            rect(d,x,464+12*j,16,1,'#253c45')
            if rng.random() < .24:
                rect(n,x+1,466+12*j,12,8,'#7e9188')
    for i in range(16):
        x = i*32
        shade_k = rng.uniform(.66,1)
        for j in range(80):
            k = .78+.16*math.sin(j*.2)+.05*math.cos(j*.83)
            rect(d,x,j,32,1,rgb((75,121,127),k*shade_k))
            rect(n,x,j,32,1,rgb((231,174,99),k*shade_k))
        for j in (0,17,40,68):
            rect(d,x,j,32,2,'#93b9ba')
            rect(n,x,j,32,2,'#503f3a')
        for col in (0,15):
            rect(d,x+col,0,2,80,'#1c393f')
            rect(n,x+col,0,2,80,'#202425')
        for j in (33,64):
            rect(n,x+4,j,24,2,'#ffe6bd')
        rect(d,x,17,32,5,'#90a9a9')
        rect(n,x,17,32,5,'#978d72')
    # The last quarter of the service shaft strip is reserved for the
    # two vestibule leaves and their sandblasted safety bands.
    for x in (384,448):
        rect(d,x,464,64,48,'#324853')
        rect(n,x,464,64,48,'#634830')
        for j in (1,31,61):
            rect(d,x+j,464,2,48,'#6e858c')
            rect(n,x+j,464,2,48,'#1a2831')
        for j in (476,494,496,508):
            rect(d,x,j,64,1,'#546367')
            rect(n,x,j,64,1,'#ce955c')
        rect(n,x+8,501,48,2,'#ffdaa5')
        rect(d,x,483,64,4,'#95aba6')
        rect(n,x,483,64,4,'#a78d6a')
    return day.quantize(128), night.quantize(128)


def curtain(glass, path, y0, y1, start, end, repeats=1):
    """Share curved-wall normals across all the glazed bays."""
    rows = []
    for y,v,k in ((y0,start+.5,.8), (y0+.36,end-(end-start)*.966,1),
                  (y1-.5,end-(end-start)*.045,1), (y1,end-.5,.68)):
        rows.append((v/512, [(Vector((x,y,z)),shade(k)) for x,z in path]))
    glass.grid(rows, repeats, True)


def point(p, y):
    return Vector((p[0], y, p[1]))


def band(metal, path, y, thickness, color, scale=1):
    pts = [point(p*scale,y) for p in path]
    for a,b in zip(pts,pts[1:]+pts[:1]):
        metal.quad([a,b,b+UP*thickness,a+UP*thickness],color)


def cap(metal, path, y, color):
    # Convex plan, triangulated fan with a single centre vertex.
    ring = [metal.vertex(point(p,y),color) for p in path]
    centre = metal.vertex((0,y,0),color)
    for a,b in zip(ring,ring[1:]+ring[:1]):
        metal.faces.append((a,b,centre))


def truss(batch, start, end, width, color):
    # The ends intersect a girder at each joint. No hidden end caps.
    v = (end-start).normalized()
    side = v.cross(UP if abs(v.y)<.98 else Vector((0,0,1))).normalized()*width/2
    out = v.cross(side)*.89
    ring = [side+out,-side+out,-side-out,side-out]
    for a,b in zip(ring,ring[1:]+ring[:1]):
        batch.quad([start+a,start+b,end+b,end+a],color)


def shafts(metal, glass, lamps):
    # Three exposed lift cores. Six planes of intersecting steel diagonals
    # wrap the dark service shafts. The triangular section is open above 23F.
    for x,z in CORES:
        def frame(j, y, r=4.98):
            a = TAU*j/6
            return Vector((x + r*math.cos(a),y,z + r*math.sin(a)))
        core = [frame(-j,0,4.09).xz for j in range(6)]
        for j in range(6):
            a,b = frame(j,.0),frame(j+1,.0)
            truss(metal,a-4*UP,a+133.32*UP,.482,WHITE)
            for i in range(16):
                y0,y1 = 8.3*i,8.3*(i+1)
                truss(metal,a+UP*y0,b+UP*y1,.269,WHITE)
                truss(metal,b+UP*y0,a+UP*y1,.269,WHITE)
                if i%2 == 0:
                    truss(metal,a+UP*y1,b+UP*y1,.219,SILVER)
            if j in (0,1,3):
                aa,bb = frame(j,0,4.24),frame(j+1,0,4.24)
                lamps.quad([aa+UP*87,aa+UP*121,aa.lerp(bb,.057)+UP*121,
                            aa.lerp(bb,.057)+UP*87],WHITE)
        band(metal,core,-4,5,DARK)
        # Flat sides with inset vision strips.
        for i in range(6):
            a,b = core[i-1],core[i]
            for j in range(8):
                h = 1+j*16.45
                glass.panel([point(a,h),point(b,h),point(b,h+16.45),point(a,h+16.45)],
                            i*.125,(i+1)*.125,464.5/512,511.5/512)
            p,q = point(a,132.6),point(b,132.6)
            metal.quad([p,q,frame(-i,133.2,4.86),frame(1-i,133.2,4.86)],STEEL)
        ring = [metal.vertex(frame(i,133.2),SILVER) for i in range(6)]
        metal.faces.append(tuple(reversed(ring)))


def sky_floor(metal, glass, lamps):
    # A shallow triangular outside edge around a real opening. The centre is
    # empty, right through the roof, so its projection changes with the camera.
    knots = [(-30,4), (-22,13.6), (-10,18.64), (0,20), (10,18.64),
             (22,13.6), (30,4), (31.2,-1.2), (23,-10.1), (12,-16.5),
             (0,-20), (-12,-16.5), (-23,-10.1), (-31.2,-1.2)]
    n = 56
    outer = [spline(knots, i/4) for i in range(n)]
    def ellipse(i):
        t = TAU*(i+2)/n
        return Vector((-13.14*math.cos(t),8.92*math.sin(t)))
    inner = [ellipse(i) for i in range(n)]
    curtain(glass,outer,122,133.5,400,464,2)
    curtain(glass,list(reversed(inner)),122,133.5,400,464)
    for i in range(n):
        j = (i+1)%n
        for y,color in ((122,STEEL),(133.5,SILVER)):
            a,b = point(outer[i],y),point(outer[j],y)
            c,d = point(inner[j],y),point(inner[i],y)
            metal.quad([a,b,c,d],color)
        if i%2==0:
            a,b = point(outer[i],121.97),point(inner[i],121.97)
            truss(metal,a,b,.292,SILVER)
        if i%4 == 0:
            a = point(outer[i]*1.012,122.21)
            truss(metal,a,a+11.07*UP,.54,WHITE)
            # A faceted V follows the wrap of the glazing. Split at the
            # panel joints so it never disappears into the convex facade.
            for k in range(4):
                def diag(q):
                    t = q/4 if i%8==0 else 1-q/4
                    return point(outer[(i+q)%n]*1.026,122.33+10.83*t)
                truss(lamps,diag(k),diag(k+1),.668,WHITE)
            truss(lamps,point(outer[i],121.78),point(inner[i],121.78),.201,SILVER)
        truss(metal,point(inner[i],122),point(inner[i],133.5),.122,SILVER)
        # Coping, radial panel joints and a dark inner roof reveal.
        p,q = point(outer[i],133.46),point(inner[i],133.46)
        if i%2 == 0:
            truss(metal,p,q,.178,STEEL)
        truss(metal,q,point(inner[j],133.46),.18,DARK)
    for outline,s in ((outer,1.021),(inner,.971)):
        band(metal,outline,121.88,.793,WHITE,s)
        band(metal,outline,132.72,.78,WHITE,s)
        band(lamps,outline,121.82,.271,WHITE,s*1.003)
        band(lamps,outline,133.13,.32,WHITE,s*1.003)


def office(metal, glass, lamps):
    profile = [(-27,6.2),(-20,12.7),(-11,16.4),(0,17.82),(11,16.4),
               (20,12.7),(27,7.4),(27.8,-1),(20,-10),(10,-14.7),
               (0,-16),(-10,-14.7),(-20,-10),(-27.8,-1)]
    lower = [spline(profile,i/4) for i in range(56)]
    band(metal,lower,-4,3.1,DARK)
    # The non-emitting backing casts a continuous shadow in the runtime,
    # where lit window meshes do not participate in shadow maps.
    band(metal,lower,-1,46.2,DARK,.959)
    curtain(glass, lower, -.9, 8.2, 0,80,4)
    curtain(glass, lower, 8.2, 45.4, 80,240,3)
    # Front fritted horizontal blades protect the green-glass facade.
    for level in range(11):
        y = 8.2+3.72*level
        band(metal,lower,y,.203,SILVER,1.008)
        for i in range(24):
            a,b = lower[i],lower[i+1]
            metal.quad([point(a,y),point(b,y),point(b*1.041,y),point(a*1.041,y)],(.274,.435,.393))
    for i,p in enumerate(lower):
        if i<=24:
            truss(metal,point(p*1.009,-1),point(p*1.009,46),.088,STEEL)
        if i%2==0:
            truss(metal,point(p*1.006,-1),point(p*1.006,8.17),.17,SILVER)
    # Suspended brackets and the torsion beam make the transition to the
    # flatter, blue curtain wall upstairs.
    band(metal,lower,45.22,1.42,SILVER,1.006)
    cap(metal,lower,46.64,SILVER)
    core = [p*.921 for p in lower]
    band(metal,core,46.54,5.48,DARK)
    for i in range(7):
        band(metal,core,47.37+i*.586,.136,STEEL,1.007)
    for i in range(0,25,3):
        p = lower[i]
        stem = point(p*1.007,43.68)
        elbow = point(p*1.026,46.15)
        truss(metal,stem,elbow,.576,WHITE)
        for k in (-1,1):
            tip = point(lower[i+k]*1.063,47.1)
            truss(metal,elbow,tip,.277,WHITE)
    for i in range(24):
        a,b = lower[i],lower[i+1]
        p,q = point(a*1.081,47.16), point(b*1.081,47.16)
        metal.quad([p,q,point(b*.909,47.16),point(a*.909,47.16)],SILVER)
        truss(metal,p,q,.308,WHITE)
        truss(lamps,p-.143*UP,q-.143*UP,.128,SILVER)
    upper = [Vector((x, z*.744 if z>0 else z*.96)) for x,z in lower]
    band(metal,upper,51.8,35.1,DARK,.97)
    curtain(glass,upper,51.8,86.92,240,400,3)
    for y in (51.64,86.69):
        cap(metal,upper,y,STEEL)
        band(metal,upper,y,.44,SILVER,1.006)
    for i,p in enumerate(upper):
        if i<=24:
            truss(metal,point(p*1.011,51.92),point(p*1.011,87.14),.134,STEEL)
    for j in range(2):
        # Recessed rooftop plant screens, kept below the opening.
        for w in (-1,1):
            beam(metal,(w*6,87.18,-2+j*5),(w*17,87.18,-2+j*5),3.8,.92,STEEL)


def entry(metal, glass, lamps):
    # The paired portals stand just inside the existing collision edge.
    # Only the suspended blade extends over the plaza.
    def door(x,y,depth=0):
        return Vector((x,y,18.071 - .0116*x*x + depth))
    for i in range(-6,6):
        x = i*1.54
        a,b = door(x,-1.4),door(x+1.54,-1.4)
        c,d = door(x+1.54,3.54),door(x,3.54)
        leaf = .751+(i%2)*.125
        glass.panel([a,b,c,d],leaf,leaf+.123,464.5/512,511.5/512)
        truss(metal,door(x,-.23,.038),door(x+1.54,-.23,.038),.16,DARK)
        beam(metal,a,d,.114,.146,WHITE)
        beam(metal,d,c,.232,.265,DARK)
        handle = x+.18 if i%2==0 else x+1.36
        beam(metal,door(handle,.33,.093),door(handle,1.44,.093),.055,.067,SILVER)
        truss(lamps,c-.126*UP,d-.126*UP,.083,WHITE)
        p,q = door(x,5.42,2.12),door(x+1.54,5.42,2.12)
        metal.quad([p,q,door(x+1.54,5.42,-2),door(x,5.42,-2)],LIMESTONE)
        truss(metal,p,q,.227,SILVER)
        truss(lamps,door(x+.26,5.36,1),door(x+1.28,5.36,1),.109,SILVER)
        truss(lamps,p-.1*UP,q-.1*UP,.087,WHITE)
        if i%2==0:
            beam(metal,p,door(x,7.39,-.62),.097,.085,SILVER)
            truss(metal,p,door(x,5.42,-2),.175,STEEL)
    for side in (-1,1):
        for x in (3.08,6.16,9.24,16.42):
            p = door(side*x,-1.61,-.153)
            beam(metal,p,p+9.85*UP,.426,.472,LIMESTONE)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    glass = Batch('Jonggak_Glazing', .25, .237)
    metal = Batch('Jonggak_Structure', .33, .301)
    lamps = Batch('Jonggak_SkyFrame', .31, .285)
    office(metal,glass,lamps)
    entry(metal,glass,lamps)
    shafts(metal,glass,lamps)
    sky_floor(metal,glass,lamps)
    with tempfile.TemporaryDirectory() as folder:
        temp = Path(folder)
        glass.emit(temp,facade(),1.17)
        metal.emit(temp)
        lamps.emit(temp)
        shader = bpy.data.materials[lamps.name].node_tree.nodes.get('Principled BSDF')
        shader.inputs['Emission Color'].default_value = (1,.697,.387,1)
        shader.inputs['Emission Strength'].default_value = 1.72
        raw = temp / 'jongno-tower.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw),export_format='GLB',export_yup=True,
                                  export_vertex_color='ACTIVE',export_all_vertex_colors=False,
                                  export_animations=False,export_cameras=False,export_lights=False)
        subprocess.run(['node','scripts/compress-heroes.mjs',raw],cwd=ROOT,check=True)
        OUT.parent.mkdir(parents=True,exist_ok=True)
        OUT.write_bytes(raw.read_bytes())
        print('Jongno Tower',OUT.stat().st_size,'bytes')


if __name__ == '__main__':
    main()
