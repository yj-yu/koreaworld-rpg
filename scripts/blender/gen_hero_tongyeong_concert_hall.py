"""Open approach to the two halls in Tongyeong.

Run with node scripts/gen-r7-new-details.mjs tongyeong-concert-hall.
Use the original hall's east, up and south coordinates. Blender works in
metres with +Z up. It supplies the planar faces and split normals for the
two existing draw ranges. Lighting uses a small shared colour lookup.
No signage, live light or reference photo is embedded.
"""
from pathlib import Path
import json
import math
import sys

import bpy

source, target = (Path(f) for f in sys.argv[sys.argv.index('--')+1:])
p = json.loads(source.read_text())
base, high = p['low'], p['high']
stone, lip, joint = 'e4e1d8', 'f3f0e8', '938f85'
ink, steel, chrome = '203039', '607179', 'cbd2d2'
oak, wood, glow = 'b4784c', '80523d', 'ffdb98'
paving, border = 'c5beb0', 'a19d91'
faces = []


def panel(col, *v, fine=False, light=False):
    faces.append((int(fine), 2 if light else 0, int(col, 16), v))


class Plane:
    """Facade seen from outside. Positive depth projects towards the viewer."""

    def __init__(self, a, b):
        self.x, self.z = a
        x, z = b[0]-self.x, b[1]-self.z
        self.length = math.hypot(x, z)
        self.u, self.v = x/self.length, z/self.length

    def at(self, s, y, d=0):
        return self.x + self.u*s - self.v*d, y, self.z + self.v*s + self.u*d

    def front(self, col, s, t, y, h, d, **flags):
        q = self.at
        panel(col, q(s,y,d), q(t,y,d), q(t,h,d), q(s,h,d), **flags)

    def deck(self, col, s, t, y, d, f, **flags):
        q = self.at
        panel(col, q(s,y,f), q(t,y,f), q(t,y,d), q(s,y,d), **flags)

    def trim(self, col, s, t, y, h, d, f, fine=True, back=False):
        q = self.at
        self.front(col, s,t,y,h,f, fine=fine)
        for u,l,r in [(s,d,f),(t,f,d)]:
            panel(col,q(u,y,l),q(u,y,r),q(u,h,r),q(u,h,l),fine=fine)
        self.deck(col, s,t,h,d,f, fine=fine)
        self.deck(col, t,s,y,d,f, fine=fine)
        if back:
            self.front(col,t,s,y,h,d,fine=fine)


world = Plane((0,0),(1,0))


def glass(w, a, b, y, h, d, count, rows, seed, fine=False):
    """Bands of reflected sky with dark seals, silver fins and warm timber reveals."""
    q = w.at
    pitch = (b-a)/count
    for i in range(count):
        u, v = a + pitch*i, a + pitch*(i+1)
        def split(x):
            return y+(h-y)*(.45+.12*math.cos(seed+x*.19)-.081*((x-a)/(b-a)))
        hi = ('759aa6', '73929d', '829faa', '6e919e')[(i+seed)%4]
        lo = ('29424c', '345361', '334a54', '29424f')[(i+seed)%4]
        panel(lo, q(u,y,d), q(v,y,d), q(v,split(v),d), q(u,split(u),d), fine=fine)
        panel(hi, q(u,split(u),d), q(v,split(v),d), q(v,h,d), q(u,h,d), fine=fine)
        if i%3 == 1 and h-y > 4:
            w.front('92b0b6',u+.16,v-.18,h-.81,h-.72,d+.013,fine=True)
        w.front(ink,u-.038,u+.038,y,h,d+.021,fine=True)
        if i%2==0:
            w.trim(steel,u-.066,u+.061,y,h,d+.019,d+.154,fine=fine)
            w.front(chrome,u-.031,u+.042,y,h,d+.166,fine=True)
    w.front(ink,b-.032,b+.038,y,h,d+.026,fine=True)
    for j in range(1,rows):
        k = y+(h-y)*j/rows
        w.front('253e4c',a,b,k-.041,k+.041,d+.037,fine=True)
        w.front(chrome,a,b,k+.041,k+.065,d+.039,fine=True)


def bank(axis, center, y, top, street=False):
    w = Plane(*axis)
    s, t, q = center-3, center+3, w.at
    full = w.length
    # Step the vestibule back behind two extruded piers. The sightline
    # through a door ends at the reflected glazing, not at the handles.
    for a,b in ((.47,s-.14),(t+.14,full-.47)):
        glass(w,a,b,y+.20,y+2.99,.091,max(2,round((b-a)/1.65)),2,1)
        w.trim('b9b4ab',a,b,y,y+.18,.025,.26,False)
    for a,b in ((0,.48),(full-.48,full)):
        w.trim(stone,a,b,y,top,.0,.29,False)
    for x in (s,t):
        w.trim(steel,x-.14,x+.14,y,y+3.26,.046,.658,False)
        w.front('927251',x-.07,x+.07,y+.1,y+3.23,.668,fine=True)
    w.front(ink,s,t,y,y+3.05,.33)
    w.deck(chrome,s,t,y+.016,.24,.696, fine=True)
    for i in range(4):
        a = s+.154+1.423*i
        b = a+1.38
        w.front(('22363f','304f60','27464f','34505b')[i],a,b,y+.11,y+2.95,.388)
        panel('658895',q(a,y+1.75+.06*i,.396),q(b,y+1.81+.06*i,.396),
              q(b,y+2.94,.396),q(a,y+2.94,.396))
        # Dark meeting stiles, glass reveal and two soft reflected bands.
        w.front('0e2129',b-.04,b+.022,y+.09,y+2.95,.422,fine=True)
        w.front('193440',a+.06,b-.06,y+.236,y+.318,.414,fine=True)
        w.front('152633',a+.01,b-.01,y+1.99,y+2.024,.417,fine=True)
        w.front('fbdea2',a+.21,b-.22,y+2.73,y+2.759,.417,fine=True)
        w.front('ccc6ab',a,b,y+.89,y+.954,.411,fine=True)
        w.front('b1b7b5',a,b,y+.12,y+.23,.41,fine=True)
        w.front(steel,a,b,y+2.38,y+2.46,.415)
        w.front('404845',a,b,y+2.464,y+2.52,.421,fine=True)
        w.trim(chrome,a-.033,a+.03,y+.08,y+2.95,.406,.447)
        u = (a+.12 if i%2 else b-.12)
        w.trim('d3aa6b',u-.033,u+.033,y+.62,y+1.56,.45,.53)
        for h in (.69,1.45):
            w.front('38271d',u-.047,u+.047,y+h-.04,y+h+.04,.441,fine=True)
            w.deck(steel,u-.034,u+.034,y+h,.39,.476,fine=True)
    w.trim(lip,.35,full-.35,y+3.02,y+3.47,.07,.302,False)
    # Fine bronze lining and recessed strips under the floating head.
    depth=2.47 if street else 1.37
    w.trim('565e5e',s-.31,t+.31,y+3.05,y+3.26,.23,depth,False)
    w.front('ced1c7',s-.31,t+.31,y+3.177,y+3.26,depth+.014,fine=True)
    w.deck(oak,t+.26,s-.26,y+3.032,.30,depth-.043)
    for j in range(16):
        x = s-.2+.408*j
        w.deck(wood,x+.028,x,y+3.021,.32,depth-.08,fine=True)
    # Granite recess beside the door, end plates and two concealed returns.
    for x in [s-.32,t+.14]:
        w.trim('352f2b',x,x+.18,y,y+3.02,.09,.41,True)
        w.front('c79564',x+.042,x+.082,y+.11,y+2.93,.419,fine=True)
    for j in range(1,8):
        h=y+.352*j
        for x in [s,t]:
            w.front('453927',x-.068,x+.068,h,h+.02,.681,fine=True)
    for v in ([.76,2.03] if street else [.925]):
        for j in (-2,0,2):
            w.deck(ink,center+j+.63,center+j-.63,y+3.011,v-.12,v+.12,fine=True)
            w.deck(glow,center+j+.53,center+j-.53,y+2.993,v-.045,v+.045,light=True)
    for x in [s-.31,t+.19]:
        w.trim('b7b9af',x,x+.12,y+3.24,y+3.41,.18,depth-.05)
    w.front('ffe5af',s-.21,t+.21,y+3.055,y+3.11,depth+.021,light=True)
    # Broad vertical fins on the tall glass front of the main hall.
    if top>12:
        y0 = y+3.47
        if street:
            w.front('515c60',.43,full-.43,y0,y0+1.72,.11)
            for i in range(13):
                w.front(('8798a0','738794')[i%2],.45+i*1.78,2.166+i*1.78,y0+.09,y0+1.61,.13)
            w.trim(lip,.36,full-.36,y0+1.62,y0+2,.055,.34,False)
            y0+=2
        glass(w,.45,full-.45,y0,top-1.21,.098,16 if street else 18,4,3)
        for i in range(0,17 if street else 19,2):
            u=.45+i*(full-.9)/(16 if street else 18)
            w.front('203238',u-.11,u-.073,y0,top-1.22,.25,fine=True)
            for h in (y0+.08,top-1.36):
                w.trim('a5b6ba',u-.128,u+.124,h,h+.09,.20,.297)
        w.trim(stone,.36,full-.36,top-1.19,top,.05,.31,False)
        for u in range(1,round(full)):
            w.front('b5afa8',u,u+.025,top-1.18,top,.319,fine=True)
    else:
        w.trim(stone,.42,full-.42,y+3.47,top,.035,.267,False)
        for u in range(1,round(full)):
            w.front('afa99f',u,u+.023,y+3.5,top,.282,fine=True)


def walking():
    """White lower plaza, a pair of stair flights and the higher sea terrace."""
    a, b, north, south = p['start'], p['landing'], p['north'], p['south']
    grade = lambda x: base + p['rise']*(x-b)
    def slope(c,x,t,z,v,h=0,fine=False):
        panel(c,(x,grade(x)+h,v),(t,grade(t)+h,v),(t,grade(t)+h,z),(x,grade(x)+h,z),fine=fine)
    # A broad landing meeting the existing hill. The grade terminates under
    # the terrain when the client has only the lower-resolution hillside.
    slope('d1ccbe',a,b,north,south)
    for i in range(1,19):
        x=b-i*2
        slope(joint,x,x+.035,north,south,.009,True)
    for j in range(1,14):
        z=north+j*2
        slope(joint,a,b,z,z+.029,.012,True)
    for z,sgn in [(north,1),(south,-1)]:
        q=lambda x,h,d:(x,grade(x)+h,z+d*sgn)
        slope('b5aca0',a,b,*sorted([z+.16*sgn,z+.42*sgn]),.014,True)
        for t,u,h,y,c in [(0,.06,-2.94,0,border),(.04,.035,0,.46,stone),(.035,.035,.46,.53,lip)]:
            for j,s in [(t,1),(u+.16,-1)]:
                x,k=(a,b) if s*sgn<0 else (b,a)
                panel(c,q(x,h,j),q(k,h,j),q(k,y,j),q(x,y,j))
        slope(lip,a,b,*sorted([z+.016*sgn,z+.219*sgn]),.54)
        # Short posts under a continuous rail taper into the embankment.
        for x in range(-58,-30,2):
            world.trim('63696a',x-.037,x+.037,grade(x)+.52,grade(x)+1.08,z-.04,z+.04,True,True)
        for d in (.042,.194):
            x,k=(b,-59) if sgn<0 else (-59,b)
            panel(wood,q(x,1.016,d),q(k,1.016,d),q(k,1.096,d),q(x,1.096,d),fine=True)
        slope(oak,-59,b,*sorted([z+.038*sgn,z+.198*sgn]),1.101,True)
    # Extend the stone apron across the underside of the gallery. Recessed
    # transverse drainage, contrasting joints and a timber strip at its edge.
    x0, x1 = p['stair'], p['end']
    v = north + p['width']
    for z in (north,south):
        world.front('8d8c87',b,x0 if z==north else -28.5,-3.3,base+.35,z)
    for i in range(10):
        z=north+.99+2.67*i
        t=min(x0,-12-(21+z)*16.5/17.5)
        world.deck(joint,b,t,base+.012,z,z+.025,fine=True)
    for x in (-30,-28,-26,-24,-22,-20,-18,-16,-14):
        z=min(-3.5,-21-(x+12)*17.5/16.5)
        world.deck(joint,x,x+.029,base+.012,north,z, fine=True)
    for z in (north,south-.31):
        t=-22.48 if z==north else -28.5
        world.trim(stone,b,t,base,base+.54,z,z+.29,False,True)
        world.trim(oak,b,t,base+.54,base+.604,z-.02,z+.31,True,True)
    for i in range(5):
        x=-29.8+i*1.43
        world.deck('887c6d',x,x+.08,base+.017,north+.41,north+.85,fine=True)
    world.deck(steel,-30.6,-30.35,base+.011,north+.4,south-.48)
    for i in range(75):
        z=north+.53+i*.343
        world.deck('37403f',-30.56,-30.38,base+.021,z,z+.061,fine=True)
    # Two flights, with actual risers and a level midway rest. Differences
    # of light on the nosings remain visible when climbing from below.
    count=p['count']
    top=base
    for i,x in enumerate((x0, x1-count*p['run'])):
        if i:
            world.deck(paving,mid,x,top,north,v)
        for j in range(count):
            a=x+j*p['run']
            k=a+p['run']
            h=top+p['riser']
            panel('a89883',(a,top,north),(a,top,v),(a,h,v),(a,h,north))
            world.deck('d6cfc1' if j%2 else 'e3dbcc',a,k,h,north,v)
            world.deck('fcf8e9',a,a+.045,h+.013,north,v,fine=True)
            world.deck('72695d',a+.046,a+.074,h+.012,north,v,fine=True)
            if j%2==0:
                for z in (north+.22,v-.62):
                    panel('ffc984',(a-.009,top+.038,z),(a-.009,top+.038,z+.4),
                          (a-.009,h-.038,z+.4),(a-.009,h-.038,z),light=True)
            top=h
        mid=k
    assert abs(high-top)<1e-6
    rise=p['riser']*count
    for z,s in [(north,1),(v,-1)]:
        w=Plane((0,z),(1,z))
        for x,k,h,t in [(x0,x0+count*p['run'],base,base+rise),
                        (x0+count*p['run'],x1-count*p['run'],base+rise,base+rise),
                        (x1-count*p['run'],x1,base+rise,high)]:
            def strip(d,r,b,col,fine=False):
                panel(col,w.at(x,h+r,d),w.at(k,t+r,d),w.at(k,t+b,d),w.at(x,h+b,d),fine=fine)
            d=.081*s
            strip(d,-.18,.38,'786f63')
            strip(d,.38,1.13,'d5c8b4')
            strip(d*1.21,.34,.375,'fff3bd',True)
            for q in range(4):
                a=x+(k-x)*q/4
                y=h+(t-h)*q/4
                w.front(joint,a,a+.025,y+.39,y+1.12,d*1.15,fine=True)
            strip(d*2.0,.89,.955,wood,True)
            panel(oak,w.at(x,h+.959,d),w.at(k,t+.959,d),
                      w.at(k,t+.959,2*d),w.at(x,h+.959,2*d),fine=True)
            panel(lip,w.at(x,h+1.134,.1),w.at(k,t+1.134,.1),
                      w.at(k,t+1.134,-.1),w.at(x,h+1.134,-.1))
        # Close the west edge of the upper terrace where the stair is cut in.
        w.front(stone,x0,x1,high,high+1.07,-.11*s)
    for a,z,t in [(-13,-33.5,north),(-12,v,-21)]:
        panel(border,(a,-2.2,z),(a,-2.2,t),(a,high,t),(a,high,z))
        for i in range(9):
            x=z+(t-z)*i/9
            panel('746964',(a-.011,base,x),(a-.011,base,x+.017),
                  (a-.011,high,x+.017),(a-.011,high,x),fine=True)
        for k in range(1,5):
            h=base+k*.72
            panel('cab9a2',(a-.013,h,z),(a-.013,h,t),(a-.013,h+.026,t),(a-.013,h+.026,z),fine=True)
    # The upper platform has a cut above each concrete side of the stair.
    # The extra short end returns keep the stairhead dark from below.
    world.front(stone,-13,x0,base,high,north)
    world.front(stone,x0,-12,base,high,v)
    for x in [-13.04,-12.04]:
        for i in range(3):
            z=(north-.08 if x<-13 else v+.08) + (-1 if x<-13 else 1)*(i+.41)*.94
            panel(wood,(x,base,z),(x,base,z+.055),(x,3.26,z+.055),(x,3.26,z),fine=True)
    # Timber members following the retaining walls, above the exposed ends.
    for z,x,d in [(north,-13,1),(v,-12,-1)]:
        f=Plane((0,z),(1,z))
        f.trim('aca598',x,x1,high+.1,high+.28,-.11,.09,True,True)
        f.trim(oak,x,x1,high+1.056,high+1.148,-.107,.096,True,True)
        for i in range(8):
            u=x+(x1-x)*(i+.5)/8
            f.front('897c6f',u,u+.033,high+.26,high+1.046,-.13*d,fine=True)
    # Daylight on the paving, porcelain inserts along the shore and rim.
    for x in range(0,22,2):
        world.deck('99968c',x,x+.037,high+.011,-33.67,-21.16,fine=True)
    for i in range(7):
        z=-33+i*1.85
        world.deck('a4a092',-.7,21,high+.008,z,z+.025,fine=True)
    for x in range(5,22,2):
        world.deck('ac997d',x,x+1.97,high+.017,-23.47,-23.21,fine=True)
    for a,b in zip(p['coast'],p['coast'][1:]):
        f=Plane(a,b)
        f.trim('8b9596',0,f.length,high+.37,high+.47,-.04,.12,False,True)
        f.trim(wood,0,f.length,high+1.05,high+1.13,-.045,.1,False,True)
        n=math.ceil(f.length/1.8)
        for j in range(n):
            f.trim('687379',j*f.length/n,j*f.length/n+.06,high+.44,high+1.07,.01,.084,True,True)


def bridge():
    a,b,c,d=p['bridge']
    w=Plane(a,b)
    n=12
    # Folded end panels and vertically framed stiffeners over the two columns.
    glass(w,.10,w.length-.1,4.405,8.614,.116,n,2,4)
    w.trim(lip,0,w.length,8.62,9.20,.298,.41,False)
    w.front('8b9491',.08,w.length-.08,8.626,8.683,.434,fine=True)
    for s in (.3,5.2,11.6,17.9):
        w.trim(steel,s-.115,s+.117,3.56,8.9,.218,.4)
    # Downlights are recessed into the bridge instead of runtime point lights.
    # Ribbed soffit split into two tracks, with thinner warm timber insets.
    for dx in (.41,.5,2.63,2.72,3.69,3.78,5.02,5.11):
        def soffit(x,d):
            return a[0]+(b[0]-a[0])*x+d,3.472,a[1]+(b[1]-a[1])*x
        panel('936a47',soffit(.05,dx),soffit(.05,dx+.062),
              soffit(.938,dx+.062),soffit(.938,dx),fine=True)
    for j in range(14):
        r=(j+.5)/14
        at=lambda x,y,z: (a[0]+(b[0]-a[0])*x+z,y,a[1]+(b[1]-a[1])*x)
        for k,t in [(1.4,2.16),(4.2,4.96)]:
            for u,v,y,col,light in [(k-.038,t+.038,3.481,ink,False),(k,t,3.456,glow,True)]:
                panel(col,at(r-.003,y,u),at(r-.003,y,v),at(r+.003,y,v),at(r+.003,y,u),fine=True,light=light)
        panel('888580',at(r-.001,y+.032,.26),at(r-.001,y+.032,5.2),
              at(r+.001,y+.032,5.2),at(r+.001,y+.032,.26),fine=True)
    for x,v in p['posts']:
        for k in range(12):
            def pt(i,h):
                return x+.412*math.cos(i*math.pi/6),h,v+.412*math.sin(i*math.pi/6)
            panel('a3937f',pt(k,base),pt(k,base+.19),pt(k+1,base+.19),pt(k+1,base),fine=True)
            panel('cecec5',pt(k,3.26),pt(k,3.453),pt(k+1,3.453),pt(k+1,3.26),fine=True)


def wings():
    # Sharpen the paired fold lines and turn the aluminium skin under
    # the overhangs. The seven and six corner survey points stay in place.
    for run in p['roofs']:
        for j,(a,b) in enumerate(zip(run,run[1:]+run[:1])):
            f=Plane((a[0],a[2]),(b[0],b[2]))
            def edge(t,h,d):
                return f.at(t*f.length, a[1]+(b[1]-a[1])*t+h,d)
            for y,z,d,c in [(-1.11,-.98,.035,'54636b'),(-.94,-.39,.031,'919b9d'),
                            (-.17,.0,.045,'d7dddc')]:
                panel(c,edge(0,y,d),edge(1,y,d),edge(1,z,d),edge(0,z,d),fine=True)
            # Fascia returns above the shaded column line. The underside
            # of a bent sheet has a dark edge visible from the forecourt.
            panel('788686',edge(1,-1.11,.04),edge(0,-1.11,.04),
                  edge(0,-1.84,-1.37),edge(1,-1.84,-1.37))
            for i in range(1,round(f.length/1.5)):
                t=i/round(f.length/1.5)
                panel('70797a',edge(t,-.98,.042),edge(t+.044/f.length,-.98,.042),
                      edge(t+.044/f.length,-.19,.042),edge(t,-.19,.042),fine=True)


def returns():
    """Continue the irregular glass bands seen around the north corner.

    The service opening is screened off, preserving the building footprint.
    No new route into backstage rooms is implied by the shadowed recess.
    """
    a,b,c = (24,-84.5), (4,-89.5), (-9.5,-88.5)
    w, f = Plane(a,b), Plane(b,c)

    def stepped(w, pts):
        q=w.at
        for (u,y),(t,h) in zip(pts,pts[1:]):
            for low,high,d,col in [(-.11,0,.106,'989b98'),(0,1.47,.044,'314753'),
                                    (.89,1.43,.061,'5b7981'),(1.48,1.61,.11,'c6c5be')]:
                panel(col, q(u,y+low,d), q(t,h+low,d), q(t,h+high,d), q(u,y+high,d),fine=low!=0)
            n=math.ceil((t-u)/1.73)
            for j in range(n):
                x,v=u+(t-u)*j/n,y+(h-y)*j/n
                w.front('909e9f',x,x+.065,v,v+1.46,.085,fine=True)

    stepped(w,[(.12,4.5),(7,4.5),(9.1,4.08),(11.6,4.08),(13.26,4.54),(w.length,4.54)])
    stepped(f,[(0,4.54),(4.93,4.54),(7.1,3.32),(f.length,3.32)])
    q=f.length
    f.front('1a2126',.85,q-.81,-5.73,2.57,.081)
    for x in [.84,6.81,q-.88]:
        f.trim('b6b7b0',x-.19,x+.19,-5.74,2.75,.09,.268)
    for j in range(25):
        h=-5.61+.307*j
        f.front('424b4c',1.03,q-1.08,h,h+.076,.115,fine=True)
    f.trim('eaebe5',.52,q-.53,2.54,2.83,.05,.31)
    # Back from the two-storey ribbon, join the patio with low glazing.
    w=Plane((-28.5,-3.5),(-51.5,23))
    for a,b in [(1.56,10.53),(11.37,21.67),(22.5,30.93)]:
        w.front('314957',a,b,.25,3.64,.052)
        glass(w,a,b,.25,3.64,.088,6,2,7,True)
        w.trim(lip,a-.05,b+.05,3.64,3.88,.05,.244)
        w.trim('a6a7a3',a-.05,b+.05,-.077,.22,.03,.27)
    for t in (1.25,10.94,22.08,31.26):
        w.trim(stone,t-.21,t+.21,-.41,4.04,.02,.276)

    # Two banks of roof equipment beside the stair head. The number of
    # blades and the grille spacing are modelling estimates, not a plant plan.
    for z in [-52.23,-49.67]:
        world.trim('9da5a6',-16.6,-11.59,9.72,10.92,z-1.11,z+1.11,True,True)
        world.trim('525d63',-16.36,-11.81,9.91,10.68,z-1.14,z+1.14,True,True)
        world.trim('c3c7c4',-16.69,-11.49,10.91,11.06,z-1.17,z+1.17,True,True)
        for i in range(5):
            y=9.93+i*.148
            world.front('84939b',-11.85,-16.3,y,y+.047,z-1.17,fine=True)
        for x in [-15.3,-12.88]:
            def ring(i,r,y):
                return (x+r*math.cos(i*math.pi/6),y,z+r*math.sin(i*math.pi/6))
            for i in range(12):
                panel('3c484c',(x,11.088,z),ring(i+1,.88,11.088),ring(i,.88,11.088),fine=True)
                panel('637074',ring(i,.86,11.15),ring(i+1,.86,11.15),
                      ring(i+1,.95,11.15),ring(i,.95,11.15),fine=True)
                if i%2==0:
                    panel('95a3a0',ring(i,.11,11.128),ring(i+1,.23,11.128),
                          ring(i+1,.74,11.128),ring(i,.42,11.128),fine=True)


def export():
    # Build a real Blender mesh with separate faces at every material break.
    # Its face corners are the input to the project's normal GLB packer.
    verts, polys = [], []
    for _,_,_,vs in faces:
        polys.append(tuple(range(len(verts),len(verts)+len(vs))))
        verts.extend((x,-z,y) for x,y,z in vs)
    mesh=bpy.data.meshes.new('Tongyeong foyers')
    mesh.from_pydata(verts,[],polys)
    mesh.update()
    obj=bpy.data.objects.new('Sea court, link and street entry',mesh)
    bpy.context.scene.collection.objects.link(obj)
    def xyz(point):
        x,y,z=point
        return [round(x,6),round(z,6),round(-y,6)]
    result=[]
    for face,(fine,light,c,_) in zip(mesh.polygons,faces):
        if face.area<.000005:
            raise ValueError(f'Verify face {face.index} of {len(faces)}')
        result.append([fine,light,c,xyz(face.normal),[xyz(mesh.vertices[j].co) for j in face.vertices]])
    target.write_text(json.dumps(result,separators=(',',':')))
    print('Tongyeong foyers:',len(result),'faces',sum(len(q[-1])-2 for q in result),'triangles')


bpy.ops.wm.read_factory_settings(use_empty=True)
bank(p['west'],p['doors'][0],base,15.5,True)
bank(p['upper'],p['doors'][1],high,15.5)
bank(p['studio'],p['doors'][2],high,10)
walking()
bridge()
wings()
returns()
export()
