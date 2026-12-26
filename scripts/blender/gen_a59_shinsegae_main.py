"""Shinsegae Main Store heritage building in Hoehyeon. MIT License.

Author in local glTF metres. See shinsegae_main.md for references and estimates.
The upper facade has one continuous set of evening UVs around the curve. The
original game clock fades this material in without an extra plane or render pass.
"""

from math import cos, hypot, pi, sin
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector
import numpy as np

ROOT = Path.cwd()
sys.path.insert(0, str(ROOT / 'scripts/blender'))
from gen_seoul_city_hall import Batch, TILES, UP

# Retain the local footprint of c_0_1 #363 before the existing -0.066 rad yaw.
MAIN_POLY = [
    (-26.5, -21.0),
    (6.4, -21.2),
    (8.5, -20.8),
    (10.2, -19.9),
    (11.6, -18.6),
    (12.9, -16.8),
    (32.0, 13.6),
    (32.1, 23.4),
    (-23.6, 23.4),
    (-26.5, 20.0),
]
DOWN = (0,-1,0)


def stage():
    """Original festive projection. Gold proscenium, hanging stars and velvet folds."""
    rows, cols = 256,1024
    v,u = np.mgrid[0:rows,0:cols]
    y,x = np.clip((v-4)/247,0,1), np.clip((u-4)/1015,0,1)
    # Align the central proscenium with the entrance instead of centering by width.
    s = (x-.480)*3.65
    t = abs(s)
    rng = np.random.default_rng(1930)
    grain = rng.uniform(-1,1,(rows,cols))

    def color(r,g,b,value=1):
        return np.asarray([r,g,b])*np.asarray(value)[...,None]

    def filament(d,w=.003):
        return np.exp(-abs(d)/w) + .24*np.exp(-abs(d)/(w*5))

    def bulb(dx,dy,r):
        d = np.hypot(dx,dy)
        return filament(d,r) + .71*filament(np.minimum(abs(dx),abs(dy)),r*.31)*np.exp(-d/(r*4))

    def gold(value):
        return color(255,156,39,value)+color(130,153,130,np.maximum(0,value-.46))

    cloth = .54+.23*np.sin(37*s+.3*np.sin(8*y))+.17*np.cos(107*s)
    base = color(101,17,13,cloth*(.61+.47*y))
    # Repeated illuminated arches in perspective, with radial gold fanwork.
    for center,w,h in [(0,.60,.82),(-1.19,.54,.66),(1.19,.54,.66)]:
        d = abs(s-center)
        q = np.maximum(0,y-h+w)
        radius = np.hypot(d,q)
        inside = radius<w
        angle = np.arctan2(d,y+.08)
        rays = .5+.5*np.cos(76*angle)
        f = (.14+.54*rays**5+.13*np.sin(94*angle))*(1-y)*.9
        base = np.where(inside[...,None], color(82,19,14,.42+.58*cloth)+gold(f), base)
        for k in [0,.027,.069]:
            base += gold(filament(radius-w+k,.005 if k else .009))
        steps = np.where(q>0,w*np.arctan2(q,d),y-h+w)
        base += gold(1.65*bulb(radius-w+.048,(steps+.02)%.040-.020,.0065))

    # Mirrored strings of lights and starbursts, concentrated under the arches.
    for ax in np.linspace(.056,.56,10):
        ay = .67-.67*ax + rng.uniform(-.08,.07)
        base += gold(.49*filament(t-ax,.0025)*((y>ay)&(y<.77)))
        base += gold(2.4*bulb(t-ax,y-ay,.0085))
    for cx,cy,r in [(0,.44,.026),(-1.2,.45,.024),(1.2,.45,.024)]:
        dx,dy = s-cx,y-cy
        base += gold(3*bulb(dx,dy,r))
        for k in [12,18,36]:
            theta = np.arctan2(dx,dy)
            star = (3.3+.6*np.cos(theta*k))*r
            base += gold(.82*filament(np.hypot(dx,dy)-star,.003))
    # Curtains part diagonally, gathering into tiebacks at stage left and right.
    d = np.minimum(t,3.65-t)
    edge = .16+.92*(1-y)**.66
    drape = d-edge
    wave = d + (y-.26)**2*(.24+d*.36)
    velvet = (.54+.21*np.cos(wave*48)+.18*np.sin(wave*94)+.08*np.cos(wave*227))
    velvet *= .55+.45*y
    base = np.where((drape>0)[...,None],color(235,18,27,velvet),base)
    for dy in [0,.026]:
        base += gold(1.1*filament(drape-dy,.006))
    # Repeating valance and fringe, lit borders and a central scalloped crest.
    curve = .865+.07*(np.cos(8.7*s)+1)/2
    edge = y-curve
    velvet = .58+.31*np.cos(91*s+2*np.sin(y*12))+.07*np.sin(202*s)
    base = np.where((edge>0)[...,None], color(190,13,29,velvet), base)
    base += gold(filament(edge,.006)+.63*filament(edge+.022,.004))
    base += gold(1.45*bulb((s+.02)%.046-.023,edge+.038,.007))
    for h in [.015,.055,.985]:
        base += gold(filament(y-h,.006))
    for _ in range(175):
        i,j = rng.integers(8,cols-8),rng.integers(8,rows-8)
        ys,xs = slice(j-7,j+8),slice(i-7,i+8)
        base[ys,xs] += gold(1.8*bulb((u[ys,xs]-i)/270,(v[ys,xs]-j)/256,rng.uniform(.002,.0045)))
    # The marquee leaves a pocket of darkness around the mounted lettering.
    plaque = np.maximum(t-.258,abs(y-.920)-.055)
    base *= np.clip(.055+np.maximum(plaque,0)*55,.055,1)[...,None]
    base += gold(.67*filament(plaque,.003))
    base += color(4,2,1,grain)
    return base


def maps(folder):
    """Edge-extended albedo and emission tiles, plus a single curved projection."""
    color = np.zeros((512,512,3),np.float32)
    night = np.zeros_like(color)
    y,x = np.mgrid[0:64,0:64]
    u,v = np.clip((x-3)/57,0,1), np.clip((y-3)/57,0,1)
    rng = np.random.default_rng(1930)
    grain = rng.normal(0,.038,(64,64))
    spill = .24+.76*np.exp(-((u-.5)**2/(.09+.33*v)+(v/.69)**2))

    def rgb(r,g,b,value=1):
        return np.asarray([r,g,b])*np.asarray(value)[...,None]

    def tile(key,base,emission=0):
        i = len(TILES)
        assert i<64 and key not in TILES
        a,b = i%8*64,i//8*64
        TILES[key] = a+3.5,b+3.5
        color[b:b+64,a:a+64] = base
        night[b:b+64,a:a+64] = emission

    for key,n,m,c,f in [('plinth',3,5,(95,89,80),.25),('granite',2,6,(184,174,162),.8),
                          ('wall',4,3,(195,185,174),.7),('ashlar',2,1,(211,199,184),.88),
                          ('cornice',1,1,(218,210,201),.94),('pilaster',1,6,(202,192,178),.8),
                          ('gable',3,2,(180,173,164),.5)]:
        row,col = v*m,u*n
        seam = (row%1<.046)|(col%1<.041)
        flecks = np.where(grain<-.06,.86,1+grain)
        pattern = flecks+.039*np.cos(15*np.floor(row)+37*np.floor(col))
        pattern *= np.where(seam,.71,1)
        if key=='pilaster':
            pattern *= .8+.2*np.sin(17*u)**2
        tile(key,rgb(*c,pattern),rgb(164,118,71,f*spill*pattern))
    for name,body,lit in [
        ('name',(102,72,36),(255,240,200)),('bronze',(64,52,45),(40,27,13)),('iron',(55,52,47),0),
        ('gold',(205,166,97),(251,186,95)),('white',(227,214,178),(255,239,203)),
        ('shadow',(105,95,86),(47,34,26)),('stone',(194,184,170),(160,111,67)),
        ('green',(70,86,62),0),('slate',(79,81,81),0),('dark',(39,38,37),(21,19,16)),
        ('deck',(151,147,137),0),('clock',(54,57,53),(48,49,45)),
        ('coping',(196,191,180),0),
        ('rose',(121,56,46),(143,59,29)),('lamp',(255,213,130),(255,198,111))
    ]:
        tile(name,body,lit)
    tile('teeth',rgb(199,188,165,np.where((u*8%1<.44)&(v<.89),.43,1)),
         rgb(179,130,72,np.where((u*8%1<.44)&(v<.89),.34,.86)))
    tile('grille',rgb(100,93,86,np.where(y%6==0,.36,.91)))
    seam = (u*2%1<.03)|(v*2%1<.03)
    tile('membrane',rgb(224,217,202,np.where(seam,.86,1+grain*.8)))
    tile('render',rgb(205,190,168,1+grain))
    tile('slats',rgb(133,110,87,np.where(x%8<2,.7,1+grain)))
    tile('leaf',rgb(62,92,49,1+grain*4))
    bars = (u*3%1<.076)|(v<.035)|(v>.96)
    for i in range(4):
        slats = np.where(y%3==0,.67,.98)
        warmth = (1-.26*v)*(1-.31*np.cos(9*u+i*.69))
        raw = rgb(91,91,89,slats*(.83+.22*v)+grain)
        tile('shutter'+str(i),np.where(bars[...,None],rgb(148,138,123),raw),
             rgb(240,179,111,np.where(bars,.12,slats*warmth*[.5,.82,.65,.85][i])))
    # The tinted entrance panes look into a warmly lit vestibule.
    stripe = (v<.08)|(v>.966)|(abs(u-.5)>.48)
    sheen = .56+.21*np.sin(4*u-9*v)+.26*v
    base = rgb(78,93,101,sheen)
    lamp = rgb(219,157,96,(.43+.23*v)*sheen)
    base[stripe] = [70,63,54]
    lamp[stripe] = [31,25,19]
    lamp[(v>.79)&(v<.87)&(abs(u-.5)<.29)] = [232,185,112]
    tile('door',base,lamp)
    # Display cases with backlit plinths and brass rails behind the glass.
    for i in range(4):
        f = np.exp(-((u-.5)**2/.25+(v-.45)**2/.36))
        light = (v>.87)&(abs(u-.5)<.36)
        plinth = (v<.19+.19*i/4)&(abs(u-.5)<.33)
        stripe = (v<.09)|(v>.96)|(abs(u-.5)>.48)
        base = rgb(66,78,84,.63+.28*v+.25*np.sin(u*5-v*3+i))
        glow = rgb(244,177,116,f*(.48+.088*i))
        base[plinth] = [129,115,96]
        glow[plinth] = [161,107,52]
        # Four different silhouettes in the cases. Local highlights stay behind the mullions.
        for offset in [-.165,.165]:
            t = u-.5-offset
            h = v-(.19+.19*i/4)
            if i%2==0:
                figure = (abs(t)<(.079-.17*h))&(h>0)&(h<.15)
                rim = (abs(np.hypot(t,(h-.15)*.71)-.04)<.009)&(h>.14)
                rim |= (abs(t)<.02)&(abs(h-.10)<.014)
            else:
                figure = (abs(t)<.04+.045*np.cos(h*16)**2)&(h>0)&(h<.25)
                rim = (abs(t)<.066)&(abs(h-.20)<.012)
            base[figure] = [137,51,37] if offset>0 else [197,167,112]
            glow[figure] = [125,46,32] if offset>0 else [209,128,68]
            base[rim] = [232,197,131]
            glow[rim] = [255,208,146]
        base[light] = [207,190,151]
        glow[light] = [255,239,188]
        base[stripe] = [52,48,44]
        glow[stripe] = [31,25,19]
        tile('case'+str(i),base,glow)

    def save(name,data):
        h,w,c = data.shape
        image = bpy.data.images.new(name,width=w,height=h,alpha=False)
        buf = np.ones((h,w,4),np.float32)
        buf[:,:,:3] = np.clip(data,0,255)/255
        image.pixels.foreach_set(buf.ravel())
        photo = name=='OpeningNight'
        image.filepath_raw = str(folder/(name+('.jpg' if photo else '.png')))
        image.file_format = 'JPEG' if photo else 'PNG'
        image.save(quality=93)
        return image
    return save('Masonry',color),save('WarmedWindows',night),save('OpeningNight',stage())


class Projected(Batch):
    """A second, continuous UV unwrap on the exact same architectural surfaces."""
    def __init__(self,name,rough,metal):
        super().__init__(name,rough,metal,True)
        self.screen_uv = []

    def surface(self,points,key,normal,screen):
        a,b,c = map(Vector,points[:3])
        if (b-a).cross(c-a).dot(Vector(normal))<0:
            screen = screen[::-1]
        self.face(points,key,normal)
        for s,y in screen:
            u = np.clip(s/FRONT_LENGTH,0,1)
            v = np.clip((y-5.84)/(26.21-5.84),0,1)
            self.screen_uv.append(((4.5+1015*u)/1024,(4.5+247*v)/256))

    def finish(self,images):
        super().finish(images)
        mesh = bpy.data.meshes[self.label]
        uv = mesh.uv_layers.new(name='Square')
        assert len(uv.data) == len(self.screen_uv)
        uv.data.foreach_set('uv',np.asarray(self.screen_uv,np.float32).ravel())
        tree = mesh.materials[0].node_tree
        source = tree.nodes.new('ShaderNodeUVMap')
        source.uv_map = 'Square'
        emission = tree.nodes.get('Principled BSDF').inputs['Emission Color']
        tree.links.new(source.outputs['UV'],emission.links[0].from_node.inputs['Vector'])


shell = Batch('Structure',.7,.14,False)
stone = Batch('Granite',.83,.05,True)
glass = Batch('Glazing',.24,.52,True)
metal = Batch('Brass',.36,.57,True)
facade = Projected('SquareStone',.77,.06)
louver = Projected('SquareGlass',.33,.39)


class Edge:
    """A measured straight section, including the short chords of the corner."""
    def __init__(self,i,start):
        self.i,self.start = i,start
        self.x,self.z = MAIN_POLY[i]
        xa,za = MAIN_POLY[(i+1)%len(MAIN_POLY)]
        self.length = hypot(xa-self.x,za-self.z)
        self.dx,self.dz = (xa-self.x)/self.length,(za-self.z)/self.length
        self.n = self.dz,0,-self.dx
        self.t = self.dx,0,self.dz
        self.front = i<=5

    def miter(self,other):
        return (self.dx*other.dz-self.dz*other.dx)/(1+self.dx*other.dx+self.dz*other.dz)

    def at(self,s,y,d):
        # Shift the ends of offset ledges to meet their neighbours exactly.
        t = s/self.length
        along = s+d*(self.left*(1-t)+self.right*t)
        return self.x+self.dx*along+self.dz*d, y, self.z+self.dz*along-self.dx*d

    def plane(self,batch,coords,key,n=None):
        pts = [self.at(*c) for c in coords]
        if isinstance(batch,Projected):
            batch.surface(pts,key,n or self.n,[(self.start+s,y) for s,y,d in coords])
        else:
            batch.face(pts,key,n or self.n)

    def face(self,batch,a,b,y,h,d,key):
        self.plane(batch,[(a,y,d),(b,y,d),(b,y+h,d),(a,y+h,d)],key)

    def box(self,batch,a,b,y,h,back,d,key,ends=True):
        self.face(batch,a,b,y,h,d,key)
        for level,n in [(y,DOWN),(y+h,UP)]:
            self.plane(batch,[(a,level,back),(b,level,back),(b,level,d),(a,level,d)],key,n)
        if ends:
            for s,n in [(a,tuple(-v for v in self.t)),(b,self.t)]:
                if ends=='balcony' and 0<=self.i<=5 and ((s==a and self.i) or (s==b and self.i<5)):
                    continue
                self.plane(batch,[(s,y,back),(s,y,d),(s,y+h,d),(s,y+h,back)],key,n)


edges = []
for i in range(len(MAIN_POLY)):
    edges.append(Edge(i,sum(e.length for e in edges)))
for i,e in enumerate(edges):
    e.left,e.right = e.miter(edges[i-1]),e.miter(edges[(i+1)%len(edges)])
FRONT_LENGTH = sum(e.length for e in edges[:6])
CENTER = edges[3].start


def around(s,y,d):
    for e in edges[:6]:
        if s <= e.start+e.length:
            return e.at(s-e.start,y,d)
    raise ValueError('outside facade')


def body():
    # Skirt and continuous opaque shadow caster, set behind the recessed windows.
    for e in edges:
        e.face(shell,0,e.length,-4,29.11,-.56,'shadow')
        e.face(stone,0,e.length,-4,3.92,-.03,'plinth')
        e.face(stone,0,e.length,-.08,5.93,-.29,'granite')
        e.box(stone,0,e.length,4.47,1.36,-.36,.06,'wall',False)
        e.box(stone,0,e.length,5.55,.29,-.18,.25,'cornice',False)
        e.box(stone,0,e.length,25.71,.56,-.68,.36,'cornice',False)
        e.face(stone,0,e.length,26.27,.42,-.12,'gable')
        e.box(stone,0,e.length,26.69,.19,-.24,.19,'teeth',False)
        e.box(stone,0,e.length,26.88,.19,-.42,.41,'cornice',False)
        if not e.front or e.i not in [0,5]:
            e.face(facade if e.front else stone,0,e.length,5.84,19.96,-.27,'granite')
        p,q = e.at(0,26.83,-.25),e.at(e.length,26.83,-.25)
        shell.face([p,q,(0,26.83,0)],'deck',UP)
        p,q = e.at(0,-4,-.56),e.at(e.length,-4,-.56)
        shell.face([p,q,(0,-4,0)],'shadow',DOWN)
    roof()


def roof():
    """Stepped core, sunken south court and planted north strips, within the 30.2 m cap.

    Places east of x = 0 are read off an aerial view, the shaded west is estimated.
    """
    for e in edges:
        e.box(shell,0,e.length,26.83,.42,-2.9,-.62,'coping',False)
    for x,z,w,d,top in [(-9,2.3,23,24.6,29.2),(6.5,-2.8,10,12.4,29.2),(9.5,9.4,22,11.4,29.2)]:
        shell.block(x,26.83,z,w,top-26.83,d,'render')
        shell.block(x,top,z,w,.06,d,'membrane')
    # Lift housing with a recessed top, then the plant on the core.
    shell.block(14.1,26.83,.7,5.6,3.05,6.2,'render')
    shell.block(14.1,29.88,.7,4.3,.05,4.9,'slats')
    for x,z,w,d in [(14.1,-2.25,5.6,.3),(14.1,3.65,5.6,.3),(11.45,.7,.3,6.2),(16.75,.7,.3,6.2)]:
        shell.block(x,29.88,z,w,.32,d,'render')
    for x,z in [(-16.4,-5),(-12.2,-5),(-8,-5),(-16.4,1),(-12.2,1)]:
        shell.block(x,29.26,z,3.2,.74,4.4,'coping')
        shell.block(x,30,z,2.1,.08,2.1,'grille')
    shell.block(18.1,29.26,9.4,.5,.62,6.4,'slats')
    # Sunken timber court behind a warm parapet on the south side.
    for j in range(9):
        shell.block(-14+4.5*j,26.83,18.2,4.5,.12,5.6,'slats')
    for x,z,w,d in [(4,20.8,40,.7),(23.8,18.2,.7,5.9),(-15.8,18.2,.7,5.9)]:
        shell.block(x,26.83,z,w,1.35,d,'render')
    # Planted strips between low walls along the north edge.
    for z,x,w in [(-17.5,-5.5,33),(-14.9,0,25),(-12.3,1.5,25)]:
        shell.block(x,26.83,z,w,.62,.55,'coping')
        n = round(w/2.6)
        for j in range(n):
            shell.block(x-w/2+(j+.5)*w/n,26.83,z+1.25,w/n-.3,.55+.13*(j*7%4),.95,'leaf')
    # Ducts and small plant on the lower east strip.
    for x,z,w,h,d in [(16.6,-7.6,1.9,1.5,1.7),(23.5,8.6,1.7,1.2,1.7),(25.3,11,1.6,.9,2.2),(24.6,15.2,2.4,.7,1.3)]:
        shell.block(x,26.83,z,w,h,d,'coping')


def shop(e,a,b,i):
    """Bronze-framed display windows on the straight wings."""
    mid = (a+b)/2
    e.face(glass,a+.39,b-.39,.44,3.46,-.21,'case'+str(i%4))
    e.box(stone,a+.32,b-.32,.18,.29,-.33,.12,'ashlar')
    e.box(stone,a+.34,b-.34,3.89,.64,-.30,.04,'grille')
    e.box(stone,max(0,a-.4),a+.4,-.38,4.9,-.35,.13,'granite')
    if abs(b-e.length)<1e-5:
        e.box(stone,b-.4,b,-.38,4.9,-.35,.13,'granite')
    for u in [a+.43,mid,b-.43]:
        e.face(metal,u-.043,u+.043,.46,3.47,-.12,'bronze')
    e.face(metal,a+.5,b-.5,3.72,.054,-.14,'lamp')
    if i%2==0:
        e.box(metal,a+.11,a+.28,2.67,.63,.12,.27,'gold')
        e.face(metal,a+.14,a+.25,2.75,.49,.30,'white')


def bays(e):
    """Triplets of recessed shutters, granite spandrels and fluted pilasters."""
    bcount = {0:7,5:7,6:2,7:11,8:1,9:8}[e.i]
    width = e.length/bcount
    structure,pane = (facade,louver) if e.front else (stone,glass)
    for i in range(bcount):
        a,b = i*width,(i+1)*width
        if e.front or e.i==6:
            shop(e,a,b,i)
        else:
            e.face(stone,a,b,-3.5,7.98,-.14,'granite')
            e.face(glass,a+.64,b-.64,.37,3.54,-.09,'case'+str(i%4))
        e.face(structure,a,b,5.84,19.94,-.23,'wall')
        for level in range(4):
            y,h = (6.25+level*4.52,3.07) if level<3 else (20.6,1.93)
            inset = .64 if level<3 else .52
            u,v = a+inset,b-inset
            e.face(pane,u,v,y,h,-.18,'shutter'+str((i+level)%4))
            for j in [1,2]:
                s = u+j*(v-u)/3
                e.face(structure,s-.065,s+.065,y,h,-.069,'cornice')
            if e.front:
                e.box(structure,u-.16,u,y-.04,h+.1,-.24,.019,'pilaster')
                e.box(structure,v,v+.16,y-.04,h+.1,-.24,.019,'pilaster')
                e.box(structure,u-.22,v+.22,y+h,.12,-.24,.11,'cornice')
            else:
                e.face(structure,u-.12,v+.12,y+h,.15,-.16,'cornice')
            if level<3:
                e.face(structure,u,v,y+h+.20,.65,-.15,'ashlar')
        if e.front:
            e.box(structure,a,a+.36,5.84,13.85,-.28,.18,'pilaster')
            e.box(structure,a,a+.48,19.26,.43,-.23,.28,'ashlar')
        else:
            e.face(structure,a,a+.36,5.84,13.85,-.09,'pilaster')
        e.face(structure,a,b,23.1,2.58,-.13,'wall')
        e.box(structure,a,b,22.68,.42,-.25,.13,'ashlar',False)
        e.face(metal,(a+b)/2-.088,(a+b)/2+.088,23.31,.14,.146,'lamp')
        e.face(stone,a,b,26.72,.145,.21,'teeth')
    e.box(structure,0,e.length,19.68,.84,-.28,.14,'wall',False)
    e.box(structure,0,e.length,20.42,.135,-.28,.25,'cornice',False)


def portico():
    """Four pairs of doors under the balcony. The threshold follows the DEM."""
    for e in edges[1:5]:
        e.face(glass,0,e.length,-.38,4.68,-.19,'door')
        for j in range(2):
            a,b = j*e.length/2,(j+1)*e.length/2
            e.box(metal,a,a+.111,-.4,4.87,-.29,.009,'bronze')
            e.face(glass,a+.119,b,-.032,2.97,-.12,'door')
            handle = a+.25 if j else b-.15
            e.box(metal,handle-.027,handle+.027,.58,.88,-.13,.083,'gold')
        e.box(metal,0,e.length,2.93,.22,-.27,.02,'bronze',False)
        e.face(metal,0,e.length,4.35,.11,.11,'white')
        e.box(metal,0,e.length,-.43,.16,-.37,.28,'bronze',False)
        e.box(stone,0,e.length,4.41,1.28,-.29,.26,'ashlar',False)
        # Main doors and canopy remain behind the curb. The cantilever is overhead.
        e.box(metal,0,e.length,3.77,.42,-.23,1.76,'bronze',False)
        e.face(metal,0,e.length,3.82,.097,1.8,'lamp')
        for j in range(4):
            a = e.length*(j+.5)/4
            e.plane(metal,[(a+du,3.747,.81+dd) for du,dd in
                           [(-.061,-.56),(.061,-.56),(.061,.56),(-.061,.56)]],'lamp',DOWN)
        if e.i in [1,4]:
            s = .29 if e.i==1 else e.length-.29
            e.box(stone,s-.29,s+.29,-.51,5.94,-.35,.42,'granite')
            e.box(metal,s-.05,s+.05,.13,3.34,.41,.47,'gold')
        for y,h in [(6.22,3.03),(10.79,3.13),(15.55,2.72),(20.56,2.01)]:
            e.face(louver,.083,e.length-.083,y,h,-.19,'shutter1')
            e.face(facade,e.length/2-.08,e.length/2+.08,y,h,-.04,'cornice')
        e.box(facade,0,e.length,19.68,.88,-.28,.14,'wall',False)
        e.box(facade,0,e.length,22.68,.40,-.28,.14,'ashlar',False)
        for y in [15.56,20.47,23.11]:
            e.face(facade,0,e.length,y,.12,.17,'cornice')
        # Paired setback columns alongside the central clock.
        if e.i in [1,4]:
            s = e.length*.54
            e.box(facade,s-.32,s+.32,5.84,8.43,-.29,.38,'pilaster')
            e.box(facade,s-.45,s+.45,13.78,.49,-.23,.51,'cornice')
            e.box(facade,s-.39,s+.39,5.84,.32,-.27,.46,'ashlar')
        else:
            e.face(facade,0,e.length,8.13,6.12,.039,'granite')
    for e in edges[:6]:
        a,b = max(0,CENTER-9.1-e.start),min(e.length,CENTER+9.1-e.start)
        e.box(stone,a,b,14.31,.82,-.31,1.31,'ashlar',ends='balcony')
        e.box(metal,a,b,14.24,.088,-.27,1.37,'gold',ends='balcony')
        e.box(stone,a,b,15.13,.18,-.25,1.48,'cornice',ends='balcony')
        e.box(stone,a,b,16.08,.19,1.04,1.36,'stone',ends='balcony')
        count = max(3,round((b-a)/.34))
        for i in range(count):
            s = a+(b-a)*(i+.5)/count
            e.face(stone,s-.071,s+.071,15.28,.81,1.23,'pilaster')
        e.box(stone,a,b,26.95,1.06,-.53,.34,'ashlar',ends='balcony')
        e.box(stone,a,b,27.85,.21,-.16,.52,'teeth',ends='balcony')
        e.box(stone,a,b,28.06,.25,-.46,.63,'cornice',ends='balcony')
        if e.i in [0,5]:
            for s in [a+.27,b-.49]:
                e.box(stone,s-.17,s+.17,13.24,1.06,-.24,.84,'pilaster')
                e.box(stone,s-.26,s+.26,13.93,.34,-.24,1.16,'cornice')


def clock():
    def p(t,r,d):
        return around(CENTER+r*sin(t),11.86+r*cos(t),d)
    normal = (.54,0,-.84)
    for i in range(48):
        a,b = pi*i/24,pi*(i+1)/24
        metal.face([p(a,0,.17),p(a,1.29,.17),p(b,1.29,.17)],'clock',normal)
        metal.face([p(a,1.27,.22),p(a,1.4,.22),p(b,1.4,.22),p(b,1.27,.22)],'gold',normal)
        metal.face([p(a,1.4,.22),p(b,1.4,.22),p(b,1.4,.034),p(a,1.4,.034)],
                   'bronze',(sin(a)*.84,cos(a),sin(a)*.54))
        if i%4==0:
            metal.face([p(a-.03,.95,.25),p(a-.03,1.16,.25),
                        p(a+.03,1.16,.25),p(a+.03,.95,.25)],'white',normal)
    for t,r in [(1.02,.77),(-1.1,1.04)]:
        metal.face([p(t-.075,-.14,.28),p(t-.045,r,.28),
                    p(t+.045,r,.28),p(t+.075,-.14,.28)],'white',normal)
    for e in edges[2:4]:
        e.box(metal,0,e.length,8.95,1.13,.025,.19,'bronze',False)
        for y in [8.95,10.045]:
            e.face(metal,0,e.length,y,.042,.23,'gold')


def letters(label,y,w,h,d,key):
    font = bpy.data.curves.new('Letters','FONT')
    font.font = bpy.data.fonts.load('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc')
    font.body,font.space_character,font.resolution_u = label,1.18,2
    obj = bpy.data.objects.new('letters',font)
    bpy.context.collection.objects.link(obj)
    temp = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = temp.to_mesh()
    xs,ys = zip(*[(v.co.x,v.co.y) for v in mesh.vertices])
    x0,y0,dx,dy = min(xs),min(ys),max(xs)-min(xs),max(ys)-min(ys)
    for f in mesh.polygons:
        metal.face([around(CENTER-((xs[i]-x0)/dx-.5)*w,y+((ys[i]-y0)/dy-.5)*h,d)
                    for i in f.vertices],key,(.54,0,-.84))
    temp.to_mesh_clear()
    bpy.data.objects.remove(obj,do_unlink=True)
    bpy.data.curves.remove(font)


def main():
    out = ROOT/'public/models/heroes/shinsegae-main.glb'
    if '--' in sys.argv:
        out = Path(sys.argv[sys.argv.index('--')+1])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with TemporaryDirectory() as d:
        folder = Path(d)
        albedo,emission,projection = maps(folder)
        body()
        for e in edges:
            if e.i in [0,5,6,7,8,9]:
                bays(e)
        portico()
        clock()
        letters('신세계',9.51,2.86,.67,.26,'gold')
        letters('SHINSEGAE',24.61,9.7,1.43,.20,'name')
        for group in [shell,stone,glass,metal,facade,louver]:
            print(group.label,sum(len(f)-2 for f in group.polygons))
            group.finish((albedo,projection if isinstance(group,Projected) else emission))
        raw = folder/'shinsegae-main.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False)
        subprocess.run([ROOT/'node_modules/.bin/gltfpack','-i',raw,'-o',out,
                        '-km','-vpf','-vt','14','-vn','8'],check=True)


if __name__=='__main__':
    main()
