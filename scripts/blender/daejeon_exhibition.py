"""Daejeon Convention Center II. Called by daejeon-expo.mjs.

The plan and slopes come from exhibition-gates.mjs. Coordinates in the
Blender mesh are east, north, up in metres. Scale, door hardware, divisions
and lighting are estimates. Source links are in exhibition-front.mjs.
"""
import json
import sys
from math import cos, hypot, pi, sin
from pathlib import Path
from types import SimpleNamespace

import bpy

src, dst = map(Path, sys.argv[sys.argv.index('--')+1:])
data = json.loads(src.read_text(encoding='utf8'))
p = SimpleNamespace(**data['paint'])
gates = [SimpleNamespace(**gate) for gate in data['doors']]
hall, lobby = data['hall'], data['lobby']
verts, faces, finishes = [], [], []


def face(points, tint, near=True):
    first = len(verts)
    verts.extend(points)
    faces.append(tuple(range(first, len(verts))))
    finishes.append([int(near), tint])


class Wall:
    def __init__(self, a, b):
        self.x, self.z = a
        tx, tz = b[0]-a[0], b[1]-a[1]
        self.length = hypot(tx, tz)
        self.tx, self.tz = tx/self.length, tz/self.length

    def at(self, u, v, y):
        return self.x+self.tx*u-self.tz*v, -self.z-self.tz*u-self.tx*v, y

    def pane(self, u, U, v, y, Y, tint, near=True):
        q = self.at
        face([q(u,v,y),q(U,v,y),q(U,v,Y),q(u,v,Y)], tint, near)

    def deck(self, u, U, v, V, y, tint, near=True):
        q = self.at
        face([q(u,v,y),q(u,V,y),q(U,V,y),q(U,v,y)], tint, near)

    def side(self, u, v, V, y, Y, tint, near=True):
        q = self.at
        face([q(u,v,y),q(u,v,Y),q(u,V,Y),q(u,V,y)], tint, near)

    def trim(self, u, U, v, V, y, Y, tint, near=True):
        self.pane(u,U,V,y,Y,tint,near)
        self.side(u,V,v,y,Y,p.shadow,near)
        self.side(U,v,V,y,Y,p.shadow,near)

    def slab(self, u, U, v, V, y, Y, tint, below):
        self.trim(u,U,v,V,y,Y,tint,False)
        self.deck(u,U,v,V,Y,tint,False)
        self.deck(u,U,V,v,y,below,False)

    def round(self, u, v, y, Y, r, tint, sides=12, near=False):
        for i in range(sides):
            a, b = 2*pi*i/sides, 2*pi*(i+1)/sides
            x, z = u+r*cos(a), v+r*sin(a)
            X, Z = u+r*cos(b), v+r*sin(b)
            face([self.at(x,z,y),self.at(x,z,Y),self.at(X,Z,Y),self.at(X,Z,y)],tint,near)


def cornice(z):
    t = min(1, max(0, (z-14)/66))
    return 21.9+4.6*t*t*(3-2*t)-.71


# Keep the western roof gallery open. The east part of the river lobby
# continues to the roof and wraps the corner, visible from the first hall.
def glass(w, start, stop, count, high=False, upper=False, base=-3.5):
    step = (stop-start)/count
    tint = (p.pane2,p.pane3,p.pane2,p.pane1,p.pane3,p.pane4,p.pane3)
    for i in range(count):
        a, b = start+i*step, start+(i+1)*step
        q = w.at
        def y(u):
            return cornice(-q(u,0,0)[1]) if high else 18.47
        top = min(y(a),y(b))
        if not upper:
            w.pane(a,b,.057,base,5.95,p.pane1 if i%4 else p.pane2,False)
            w.pane(a,b,.057,5.95,11.78,tint[(i+3)%7],False)
            w.pane(a,b,.057,11.78,18.47,tint[i%7],False)
        if high:
            face([q(a,.056,18.47),q(b,.056,18.47),q(b,.056,y(b)),q(a,.056,y(a))],
                 p.pane1 if i%3 else p.pane2,False)
        lo = 18.45 if upper else base
        w.trim(a-.039,a+.039,.058,.161,lo,top,p.rail)
        if not upper and i%2==0:
            m = a+step/2
            w.pane(m-.025,m+.025,.099,base,5.93,p.shadow)
        if high:
            for h in (19.96,21.52,23.08,24.64):
                if h<top-.1:
                    w.pane(a,b,.098,h,h+.048,p.shadow)
    if upper:
        return
    for i in range(1,12):
        y = i*1.53-.23
        w.pane(start,stop,.091,y,y+.052,p.tint)
    for y in (5.8,11.55,18.21):
        w.pane(start,stop,.11,y,y+.235,p.green,False)
        w.pane(start,stop,.17,y+.18,y+.23,p.rail)
    w.pane(start,stop,.12,-2.4,-.11,p.shadow,False)
    # A quieter inner grid, separated from the silver external mullions.
    for h in (4.39,9.2,15.44):
        w.pane(start,stop,.081,h,h+.13,0x497E8C)
        w.pane(start,stop,.085,h+.13,h+.174,0x86A4AF)
    for i in range(0,count,3):
        x = start+(i+.28)*step
        w.pane(x,x+.088,.087,5.31,17.83,p.green)
        w.pane(x+.09,x+.159,.089,6.08,17.71,0x8AA3AC)


south = Wall(lobby[3],lobby[2])
glass(south,0,south.length,56)
glass(south,85.5,south.length,15,True,True)
south.pane(0,83.6,.19,-3.6,4.89,0x918C81,False)
south.pane(0,83.6,.203,4.89,5.19,p.pearl,False)
south.pane(0,83.6,.209,5.2,5.3,p.tint)
for i in range(57):
    x = i*1.483
    south.pane(x,x+.035,.205,-3.42,4.89,0x686967)
for y in (-.75,.25,1.28,2.33,3.34,4.37):
    south.pane(.05,83.55,.206,y,y+.033,0x777672)
south.pane(0,85.48,.17,17.78,18.61,p.pearl,False)
south.pane(0,85.48,.184,18.49,18.55,p.cove)
# Recessed clerestory at the transition from open gallery to glass return.
return_wall = Wall([18.37,63.8],[18.37,76.38])
glass(return_wall,0,return_wall.length,6,True,True)

for a,b,n in [(lobby[2],lobby[1],10),(hall[5],hall[4],24)]:
    wall = Wall(a,b)
    glass(wall,0,wall.length,n,True)
    for j in range(n):
        t = wall.length*(j+.53)/n
        wall.pane(t-.064,t+.064,.174,-.22,17.44,p.rail)
    wall.pane(0,wall.length,.166,17.53,17.94,p.rail,False)
    wall.pane(0,wall.length,.171,17.55,17.61,p.cove)

# Vertical pale fins above the east undercroft, with a golden edge
# seen through the gaps at night. The last bay folds around Gate C.
east = Wall(hall[4],hall[3])
glass(east,0,42.6,21,True)
east.pane(42.6,east.length,.046,-2.8,19.38,p.pearl,False)
east.pane(42.6,east.length,.044,19.38,21.5,p.pane2,False)
for i in range(15):
    t = 10.5+i*2.18
    width = .51 if i%4 else 1.02
    east.trim(t,t+width,.075,.55,5.62,21.33,p.trim,False)
    east.deck(t,t+width,.55,.075,5.62,p.shadow)
    east.pane(t+.038,t+.114,.563,5.73,21.17,p.amber)
    east.pane(t+.13,t+.162,.568,5.79,21.12,0xA2ACB3)
east.pane(9.7,43,.571,5.45,5.66,p.header,False)
east.pane(9.7,43,.575,5.48,5.52,p.cove)
for t in (44,46,48,50,52,54,56):
    east.pane(t,t+.038,.08,5.63,19.35,0x8B9296)

west = Wall(lobby[0],lobby[3])
glass(west,0,west.length,9)
west.pane(0,west.length,.17,-3.51,5.23,0x777E7F,False)
west.pane(0,west.length,.174,5.23,5.53,p.rail,False)
west.pane(0,west.length,.174,17.87,18.58,p.cove,False)
# West corner vertical bevels catch the sky above the loading doors.
for x in (.08,west.length-.4):
    west.trim(x,x+.32,.12,.44,2,18.62,p.pearl)
north = Wall(hall[3],hall[2])
north.pane(0,north.length,.077,-2.71,6.16,p.pane2,False)
north.pane(0,north.length,.078,6.16,19.4,p.facing,False)
north.pane(0,north.length,.079,19.4,21.5,p.pane3,False)
for i in range(1,9):
    x = i*1.41
    north.pane(x,x+.055,.115,-2.6,6.1,p.tint)
    north.pane(x,x+.025,.116,6.19,19.4,0xADAEAA)
    north.pane(x,x+.055,.114,19.41,21.45,p.tint)
for y in (1.3,2.5,4.36,5.28):
    north.pane(0,north.length,.104,y,y+.065,p.tint)
# The solid return visible from C frames the recessed glass on its west.
stone = Wall(hall[2],hall[1])
for i in range(1,13):
    x=i*1.26
    stone.pane(x,x+.031,.174,.25,5.6,0x656968)
for i in range(8):
    y=.35+i*.73
    stone.pane(0,stone.length,.172,y,y+.03,0x636867)
stone.pane(0,stone.length,.169,-2.43,.65,0x5C6160)
stone.pane(.01,.14,.179,.68,5.57,p.rail)
for i in range(6):
    y=7.74+i*2.13
    north.pane(0,north.length,.1,y,y+.033,0x71838B)
# A narrow strip of warm metal catches the light under the lifted edge.
south.pane(0,south.length,7.65,25.64,25.8,p.amber)
for i in range(39):
    x = i*3.02
    south.deck(x,x+.038,.1,7.47,25.661,0x8F8679)


def approach(g, slab):
    y, gz, z0, gx, x0 = slab['slope']
    pts = [(x,-z,y+gz*(z+z0)+gx*(x+x0)) for x,z in slab['pts']]
    area = sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(pts,pts[1:]+pts[:1]))
    face(pts if area>0 else pts[::-1],getattr(p,'apron'+g.name),False)


def threshold(g,w):
    # Worn steel sills, bands of reflected sky and the warmer lower wall
    # behind the double doors. The doorway remains an exterior prop.
    h, n = g.h, g.leaves
    a = g.pitch*n/2
    w.side(-a,.4,-.05,h,h+3.14,p.header,False)
    w.side(a,-.05,.4,h,h+3.14,p.header,False)
    w.pane(-a,a,.38,h+.001,h+.083,p.rail,False)
    w.pane(-a,a,.387,h+2.42,h+3.12,p.green,False)
    for i in range(n):
        x = -a+i*g.pitch
        w.pane(x+.055,x+g.pitch-.055,.39,h+2.62,h+2.78,0x537B89)
        w.pane(x+.46,x+g.pitch-.46,.392,h+2.69,h+2.715,p.cove)
        w.pane(x+.14,x+.24,.394,h+2.59,h+2.96,p.shadow)
    w.pane(-a,a,.411,h+2.43,h+2.53,p.pearl,False)
    w.pane(-a,a,.419,h+2.4,h+2.43,p.inner)
    for i in range(2*n):
        u = -a+i*g.pitch/2
        end = u+g.pitch/2
        tint = (p.leaf2,p.leaf1,p.leaf3,p.leaf2,p.leaf2,p.leaf1)[i%6]
        w.pane(u,end,.379,h+.08,h+2.42,tint,False)
        # Two views through the depth of the vestibule. The dark near
        # frame sits proud of cooler floor and warm column reflections.
        tone = (0x34505A,0x446271,0x3F5B64,0x3B5662)[i%4]
        q = w.at
        v, t = .386, .24+.076*(i%6)
        face([q(u+.022,v,h+.63),q(end-.024,v,h+.59),q(end-.024,v,h+.96),
              q(u+.022,v,h+1.04)],tone)
        face([q(u+.036,v,h+1.18),q(u+t,v,h+1.18),q(u+t+.09,v,h+2.15),
              q(u+.036,v,h+2.15)],p.mirrored if i%5 else p.reflected)
        w.pane(u+t+.058,u+t+.107,.394,h+.73,h+2.37,p.tint)
        w.pane(u+t+.108,u+t+.14,.395,h+1.31,h+2.37,p.inner)
        w.pane(u+.04,end-.04,.388,h+.19,h+.37,p.green)
        w.pane(u+.04,end-.04,.39,h+.394,h+.69,p.band)
        w.pane(u+.04,end-.04,.392,h+1.22,h+1.254,p.header)
        w.pane(u+.04,end-.04,.392,h+2.16,h+2.245,p.inner)
        w.pane(u+.04,end-.04,.392,h+2.28,h+2.385,p.tint)
        w.pane(u+.31,u+.58,.395,h+2.31,h+2.331,p.cove)
        w.pane(u+.053,u+.09,.39,h+.18,h+2.404,p.tint)
        w.pane(u+.11,u+.137,.391,h+1.34,h+2.31,p.band)
        w.trim(u-.037,u+.037,.378,.42,h+.033,h+(3.06 if i%2==0 else 2.45),p.rail)
        w.pane(u-.042,u-.017,.425,h+.06,h+2.43,p.pearl)
        x = u+.14 if i%2 else end-.14
        w.trim(x-.019,x+.019,.402,.464,h+.78,h+1.52,p.pearl)
        for y in (h+.86,h+1.44):
            w.side(x,.376,.449,y,y+.032,p.rail)
    w.trim(a-.037,a+.037,.383,.42,h,h+3.06,p.rail)
    for i in range(n+1):
        u = -a+i*g.pitch
        w.pane(u-.046,u+.046,.407,h+.024,h+2.98,p.rail,False)
    # A second low metal brow, recessed downlights and slim panel joints.
    w.slab(-a-.28,a+.28,.03,1.19,h+2.98,h+3.23,p.header,p.cove)
    w.pane(-a-.28,a+.28,1.2,h+3.186,h+3.224,p.rail)
    w.pane(-a-.25,a+.25,1.204,h+3.013,h+3.043,p.light)
    for i in range(n):
        x = -a+(i+.5)*g.pitch
        w.deck(x-.17,x+.17,.92,.68,h+2.97,p.shadow)
        w.deck(x-.084,x+.084,.867,.727,h+2.962,p.light)
    # A short threshold ramp in front of each bay. Tile joints follow
    # the same grade as the centre of the actual walking surface.
    for i in range(int(2.1*g.run)):
        v=.64+i*.47
        if v>=g.run:
            break
        y=h+.009-g.grade*max(0,v-g.flat)
        w.deck(-g.width,g.width,v,v+.023,y,0x998B7C)
    for i in range(1,2*n):
        x = -a+i*g.pitch/2
        y=h+.009
        w.deck(x-.011,x+.011,.41,g.flat,y,0x877D75)
        face([w.at(x-.011,g.flat,y),w.at(x-.011,g.run,y-g.grade*(g.run-g.flat)),
              w.at(x+.011,g.run,y-g.grade*(g.run-g.flat)),w.at(x+.011,g.flat,y)],0x968779)
    # Fine yellow paving across the threshold and leading back to the square.
    t = (n//2)*g.pitch if g.name!='C' else g.pitch*.5
    w.deck(-a,a,.9,1.13,h+.017,0xCCAC62)
    end=min(7.94,g.run)
    y=h+.019
    face([w.at(t-.14,g.flat,y),w.at(t-.14,end,y-g.grade*(end-g.flat)),
          w.at(t+.14,end,y-g.grade*(end-g.flat)),w.at(t+.14,g.flat,y)],0xC4A35A)


def canopy(g,w):
    u,U,depth,h = g.beam
    w.slab(u,U,-.1,depth,h,h+.46,p.pearl,p.header)
    w.pane(u,U,depth+.015,h+.025,h+.085,p.rail)
    w.pane(u,U,depth+.019,h+.41,h+.46,p.post)
    # The deep folded cassette soffit of A is visible from the plaza.
    if g.name=='A':
        count=30
        for i in range(count):
            t=u+(U-u)*i/count
            t1=t+(U-u)/count
            w.deck(t,t1,3.43,.98,h-.016,p.cove)
            w.side(t,.98,3.43,h-.19,h-.014,p.shadow)
            w.deck(t-.057,t+.057,3.43,.98,h-.195,p.rail)
    for i in range(int((U-u)/2)):
        t=u+i*2+.04
        w.deck(t,t+.025,depth,.09,h-.029,p.shadow)
        w.deck(t+.47,t+1.42,depth-.32,depth-.47,h-.011,p.cove)
        w.deck(t+.4,t+1.51,depth-.88,depth-.91,h-.015,p.shadow)
        w.deck(t+.54,t+1.35,depth-.353,depth-.432,h-.027,p.light)
    for t in g.posts:
        w.round(t,g.postDepth,-2.8,h,.166,p.post)
        w.round(t,g.postDepth,h-.14,h,.212,p.rail,10,True)
        w.round(t,g.postDepth,h-.164,h-.137,.205,p.light,10,True)
    w.deck(u+.05,U-.05,depth-.84,depth-1.01,h-.021,p.header)
    for i in range(1, int((U-u)/1.1)):
        t = u+i*1.1
        w.pane(t,t+.024,depth+.012,h+.093,h+.403,0x818E93)
        w.deck(t,t+.024,.02,depth,h+.469,0x929CA0)


# Low strips of planting and maintenance access inside the sunken court.
deck = Wall([0,0],[1,0])
for a,b,v,V in [(-46.5,15.3,17,19.4),(-47.1,-36,30,50),(-32,18,57,60.6),
                (-12,12,30.1,32),(-25,18,21.8,23.6)]:
    deck.deck(a,b,v,V,18.701,0x848653,False)
    deck.pane(a,b,V,18.61,18.707,0xBAAF97)
    for j in range(int((b-a)/3)):
        t = a+.31+j*3
        deck.deck(t,t+2.01,v+.16,V-.18,18.73,0x93925D if j%3 else 0x74794A)

slabs = iter(data['slabs'])
for gate in gates:
    for _ in range(4 if gate.name=='C' else 6):
        approach(gate,next(slabs))
    axis = Wall([gate.x,gate.z],[gate.x+gate.tx,gate.z+gate.tz])
    threshold(gate,axis)
    canopy(gate,axis)
assert not list(slabs)

mesh=bpy.data.meshes.new('DCC II, glazed porch and three gate approaches')
mesh.from_pydata(verts,[],faces)
mesh.update()
if mesh.validate():
    raise ValueError('Invalid DCC geometry')
bpy.context.collection.objects.link(bpy.data.objects.new(mesh.name,mesh))
mesh.calc_loop_triangles()


def game(i):
    x,y,z=mesh.vertices[i].co
    return round(x,5),round(z,5),round(-y,5)


dst.write_text(json.dumps([[*finishes[t.polygon_index],*map(game,t.vertices)]
                           for t in mesh.loop_triangles],separators=(',',':')),encoding='utf8')
