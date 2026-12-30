"""Danyang Danuri Center on Subyeon-ro, Chungcheongbuk-do.

Regenerate and pack with node scripts/regional-landmarks/build-bespoke.mjs aqua-danyang-danuri.
For a test outside the working tree, pass -- raw.glb aqua-danyang-danuri.json
as the last arguments to Blender. This mode writes only the mesh and site row.

Danyang County, opened 2012, four storeys plus two below, 14,400 m² gross.
Site location: https://www.danyang.go.kr/aquarium/1109
Exterior, stepped roof, V braces and forecourt: https://www.danyang.go.kr/danuri/1129
Street and hall connections: https://www.danyang.go.kr/aquarium/1108 and /aquarium/2193
Road and plot checked with the game map (OpenStreetMap contributors and
Overture Maps Foundation, ODbL 1.0) and visually with Esri World Imagery, level 18,
tile 102047/224548. The tile mesh has a single 26.5 m building on this plot.
Dimensions, bearings, rear building, light, steps, artwork and material are
estimates. No source images, text, brand artwork or third-party meshes embedded.
Local +Z looks east along the plaza towards the river. +X is toward Gosu bridge.
"""
from math import sin, cos, pi, hypot, atan2
from pathlib import Path
import json
import sys

import bpy
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, mix, tint

ID = 'aqua-danyang-danuri'
LAT, LON = 36.9854106363708, 128.370751882825
X, Z = 122892.77802336, 64471.864895
RY = pi/2 - atan2(9.5,109.39)
CS, SN = cos(RY), sin(RY)
K = Kit('Danuri', seed=525, rough=.51, metal=.09)
box = K.box
beam = K.beam
UP, DOWN, FRONT = (0,1,0), (0,-1,0), (0,0,1)
PEARL, ALU, STONE, BAL = 'e2e1d9', 'c8d1d0', 'c0beb5', '66828f'
SHADE, RUBBER, STEEL = '49555d','142632','70838a'
CLAY, COPPER, BRICK = 'bf8c66','88513c','995842'
PALE, SEAM = 'd8d4c8','8d9090'
SWATCH = {name:(28*(i%4),32*(i//4)) for i,name in enumerate((
    'hall','tower','quiet','blue',
    'entry','aluminium','shade','strip',
    'apron','library','booth','dark',
    'water','soft','lit','rib'))}
N = 128
UV = {}
COLL, VIEW, PLAT = [], [], []
SILL, UPPER = .107, 4.587

def coord(x,z):
    return [round(CS*x + SN*z,5), round(CS*z - SN*x,5)]


def rect(a,b,v,w):
    return [(a,v),(b,v),(b,w),(a,w)]


def block(a,b,v,w,h,low=None,see=True):
    if see:
        VIEW.append(len(COLL))
    row = [round(q,4) for q in (a,b,v,w,h)]
    COLL.append(row if low is None else row+[None,round(low,4)])


def floor(a,b,v,w,h):
    # Platform vertices in the runtime are world offsets, unlike coll and GLB.
    PLAT.append(dict(pts=[coord(*p) for p in rect(a,b,v,w)], slope=[round(h,4),0,0]))


def face(p,col,out,light=None):
    K.face(p,col,out)
    if light:
        a,b=SWATCH[light]
        for i,(u,v) in zip(K.matte.faces[-1],((0,0),(1,0),(1,1),(0,1)),strict=True):
            UV[i]=((a+1.5+25*u)/N,(b+1.5+29*v)/N)


def front(a,b,lo,hi,z,col,light=None):
    face([(a,lo,z),(b,lo,z),(b,hi,z),(a,hi,z)], col, FRONT, light)


def flat(a,b,v,w,y,col,light=None,under=False):
    face([(a,y,v),(b,y,v),(b,y,w),(a,y,w)], col, DOWN if under else UP, light)


def split(a,b,n):
    for i in range(n):
        yield a+(b-a)*i/n, a+(b-a)*(i+1)/n


def wall(a,b,v,w,lo,hi,n,rows=1,kind='hall',color='407695',width=.078):
    # Curtain wall under a concrete edge. The upper line can follow a wave.
    top = hi if callable(hi) else lambda _:hi
    run=hypot(b-a,w-v)
    with K.at(a,v,atan2(v-w,b-a)):
        for i,(x0,x1) in enumerate(split(0,run,n)):
            h0,h1 = top(i/n),top((i+1)/n)
            k=.91+.16*K.rng.random()
            for j in range(rows):
                f,g=j/rows,(j+1)/rows
                pts=[(x0,lo+(h0-lo)*f,0),(x1,lo+(h1-lo)*f,0),
                     (x1,lo+(h1-lo)*g,0),(x0,lo+(h0-lo)*g,0)]
                light=kind if (i+j*3)%8 not in (2,5) or kind=='entry' else 'quiet'
                c=tint(color,k*(.79+.19*j))
                face(pts,[tint(c,.75),c,mix(c,'b7d9e6',.23),tint(c,1.12)],FRONT,light)
                if j:
                    beam((x0,pts[0][1],.055),(x1,pts[1][1],.055),
                         .078,.065,ALU,ends=False)
            if width:
                box(x0-width/2,x0+width/2,lo,h0,.008,.121,ALU,skip='btn')
        if width:
            box(run-width,run,lo,top(1),.008,.121,ALU,skip='btn')


def doors(center,y,v,width=4.6):
    # Double sliding leaves set back from the outer reveals.
    a,b=center-width/2,center+width/2
    for i,(l,r) in enumerate(split(a,b,4)):
        front(l,r,y+.05,y+2.86,v,['44748a','48758b','98c0ca','8eb5c8'],'entry')
        front(l,r,y+2.86,y+3.44,v,'405464','lit')
        if i in (1,2):
            front(l,r,y+.88,y+1.04,v+.028,'c8d4cf','soft')
            front(l,r,y+1.05,y+1.09,v+.028,'569daf','blue')
    for x in [a,a+width*.25,center,b-width*.25,b]:
        box(x-.039,x+.039,y,y+3.48,v+.035,v+.139,'c1cdcc',skip='btn')
    for h in (.08,2.83,3.43):
        box(a,b,y+h-.055,y+h+.055,v+.01,v+.172,STEEL,skip='n')
    for side in (-1,1):
        x=center+side*.19
        # Estimated hardware. Seat two returns in the glass, leaving
        # 111 mm behind the grip even at the frosted safety band.
        for h in (1.,1.48):
            box(x-.017,x+.017,y+h-.017,y+h+.017,v-.004,v+.145,STEEL,skip='ns')
        box(x-.021,x+.021,y+.92,y+1.56,v+.139,v+.19,ALU,skip='s')
        front(x-.021,x+.021,y+.92,y+1.56,v+.19,ALU,'aluminium')
    box(a-.06,b+.06,y+3.48,y+3.68,v-.05,v+.19,PEARL,skip='')
    flat(a+.2,b-.2,v+.045,v+.16,y+3.475,'efe2be','strip',True)


def stairs():
    # The broad riverside stair has two flights and a resting landing.
    a,b=-17.65,-1.65
    rise=(UPPER-SILL)/28
    width=.54
    outer=17.9
    rest=outer-13*width
    resume=rest-1.71
    for j in range(28):
        inner = outer - (1.71 if j==13 else width)
        h=SILL+rise*(j+1)
        tone='d8d5c9' if j%2 else 'd1cfc7'
        flat(a,b,inner,outer,h,tone)
        front(a,b,h-rise,h,outer,['959793','959793','b8b6b0','b8b6b0'],'rib')
        flat(a,b,outer-.045,outer,h+.005,'ece9de')
        for x,normal in ((a,(-1,0,0)),(b,(1,0,0))):
            face([(x,-1,inner),(x,-1,outer),(x,h,outer),(x,h,inner)],'a9aaa4',normal)
        if j==13:
            floor(a,b,inner,outer,h)
        elif j in (0,14):
            # Runtime slope quantisation turns two planes into 27 treads.
            count=13 if j==0 else 14
            grad=-rise/width
            PLAT.append(dict(pts=[coord(*p) for p in rect(a,b,outer-width*count,outer)],
                             slope=[round(h,4),grad*CS,-CS*outer,grad*SN,-SN*outer,round(rise,4)]))
        outer=inner
    box(a,b,-2,UPPER,-10.19,outer,STONE,skip='bs')
    flat(a,b,-10.16,outer,UPPER+.005,'d7d2c5','shade')
    floor(a,b,-10.16,outer+.003,UPPER)
    # Railings on the two sides protect the gap to the plaza.
    for x in (a+.13,b-.13):
        for v,w,y0,y1 in ((17.84,rest,SILL+.23,SILL+2.23),
                          (rest,resume,SILL+2.23,SILL+2.23),
                          (resume,outer,SILL+2.23,UPPER),(outer,-4.15,UPPER,UPPER)):
            for dh in (.58,.96):
                beam((x,y0+dh,v),(x,y1+dh,w),.064,.066,ALU,ends=False)
            for _,p in split(v,w,max(1,round(abs(w-v)/2))):
                y=y0+(y1-y0)*(p-v)/(w-v)
                beam((x,y-.23,p),(x,y+.97,p),.058,.058,STEEL,ends=False)
        block(x-.065,x+.065,-4.15,17.86,UPPER+1,see=False)
    for u in (-15.7,-3.8):
        flat(u-.7,u+.7,outer+.06,outer+.49,UPPER+.014,'d8aa5e')


def coping(a,b,v,w,lo,n,high,accent):
    # Follow the fold on both sides of the glass corner.
    run=hypot(b-a,w-v)
    with K.at(a,v,atan2(v-w,b-a)):
        for i,(l,r) in enumerate(split(0,run,n)):
            h,H=high(i/n),high((i+1)/n)
            face([(l,h,1.06),(r,H,1.06),(r,H+.62,1.06),(l,h+.62,1.06)],
                  [ALU,PEARL,PEARL,ALU],FRONT,'aluminium')
            face([(l,h,.0),(r,H,.0),(r,H,1.06),(l,h,1.06)],'919a9d',DOWN)
            face([(l,h+.62,-1.16),(r,H+.62,-1.16),(r,H+.62,1.06),(l,h+.62,1.06)],PEARL,UP)
            face([(l,lo,-1.14),(r,lo,-1.14),(r,H+.61,-1.14),(l,h+.61,-1.14)],'a4aaa6',(0,0,-1))
            if accent:
                beam((l,h+.74,.21),(r,H+.74,.21),.056,.061,STEEL,ends=False)
                beam((l,h+1.23,.21),(r,H+1.23,.21),.082,.079,STEEL,ends=False)
                beam((l,h+.614,.21),(l,h+1.253,.21),.054,.054,STEEL,ends=False)


def pavilion():
    # A two-level river front. The pavement continues through the reveal
    # to the aquarium entrance. Its doors, not the outside of the canopy,
    # are the physical stop.
    a,b,v,w = -1.4,23.6,-10.,14.45
    left,right=6.3,14.7
    box(a,b,-7.4,3.86,v,9.98,'838987')
    block(a,b,v,10.,12.86)
    for p,q in ((a,left),(right,b)):
        block(p,q,9.98,w,12.66)
        box(p,q,-6.5,.31,9.95,w,STONE)
        wall(p,q,w,w,.31,3.89,5,1,'blue','39758a')
        box(p,q,.25,3.92,9.95,w-.06,SHADE,skip='bts')
        for h in (.73,1.45,2.17,2.89,3.61):
            box(p,q,h,h+.093,w+.09,w+.295,ALU,skip='n')
    # The slight recess also gives both camera and pedestrian a clear route.
    block(left,right,10.01,15.28,12.5,3.82)
    block(left,right,9.92,10.68,3.95)
    doors(10.5,SILL,10.47,5.36)
    for x,sgn in ((left,1),(right,-1)):
        q=x+sgn*1.48
        front(min(x,q),max(x,q),SILL,3.86,10.54,'374f57','water')
        for i in range(5):
            h=.4+.57*i
            front(min(x,q)+.12,max(x,q)-.12,h,h+.055,10.555,'91baca','blue')
        for i,(f,t) in enumerate(split(10.54,w,4)):
            face([(x,f0,xz) for f0,xz in ((SILL,f),(SILL,t),(3.87,t),(3.87,f))],
                 tint(STONE,1.04 if i%2 else .97),(sgn,0,0),'soft')
        box(x-.104,x+.104,SILL,3.91,w-.03,w+.19,PEARL,skip='bt')
    box(a-.24,b+.3,3.86,4.45,v,w+.83,PEARL,skip='')
    flat(left,right,10.08,w+.69,3.845,'aeaca4','shade',True)
    for x in (7.22,9.31,11.69,13.78):
        flat(x-.16,x+.16,11.1,w+.37,3.827,'f1e7d1','strip',True)
    for x in [8.46,12.54]:
        for z in (11.96,13.01,14.06):
            flat(x-.18,x+.18,z,z+.36,SILL+.012,'d6ad59')
    box(a,b,4.45,4.64,v,w+.19,STEEL)
    # Fold rising at the southern corner above the broad stair.
    def river(t):return 9.2 + 2.5*(1+cos(pi*t))*.5
    def steps(t):return 8.15 + 3.55*(.5-.5*cos(pi*t))
    wall(a,b,w,w,4.64,river,16,2,'hall','3479a4')
    wall(a,a,v,w,4.64,steps,14,2,'library','357596')
    coping(a,b,w,w,7.88,16,river,True)
    coping(a,a,v,w,7.88,14,steps,True)
    # Join the returns at the projecting corner and fade into the roof.
    box(a-1.06,a,11.7,12.32,w,w+1.06,PEARL,skip='')
    box(a-.115,a+.14,4.45,11.73,w-.1,w+.12,ALU)
    box(b-.17,b+.64,.06,9.82,v,w+1.04,PEARL,skip='b')
    box(a+.99,b,7.79,7.92,v,w-1.12,'acb1ac')
    wall(b+.64,b+.64,w-1.4,v+.6,.41,8.67,14,2,'quiet')
    for x in [16.8,19.2]:
        box(x,x+2.1,7.89,8.57,5,8.9,ALU)
        box(x+.15,x+1.95,8.57,8.68,5.16,8.73,'4e6069')
    # Vertical fin at the service entrance.
    for x in (a-.15,b+.31):
        box(x-.18,x+.18,SILL,4.6,w-.2,w+.44,PEARL)
        block(x-.18,x+.18,w-.2,w+.44,4.6)
    # A strip of books is visible in the library window behind the landing.
    with K.at(a,v+.9,-pi/2):
        for j,z in enumerate((1.9,4.1,6.3,8.5)):
            for h in (5.04,5.53,6.02):
                front(z,z+1.85,h,h+.365,.042,'526469','booth')
                for l,r in split(z,z+1.85,6):
                    color=K.rng.choice(('b19470','568e93','b97e51','a3a78d','935e44','808c93'))
                    front(l,r-.033,h,h+.3*K.rng.uniform(.72,1.12),.051,color,'soft')
                front(z,z+1.85,h-.066,h,.055,'ded5ba')


def skyroom():
    # The glazed top room is lifted on a pair of branching white columns,
    # with sky visible beneath. The blue sides taper out to the cap.
    # The southern return projects over the white V by the covered court.
    with K.at(-5.87,1.83,0):
        tower()


def tower():
    a,b,v,w=1.45,21.85,-18.34,4.73
    box(a,b,14.96,15.84,v,w,PEARL,skip='')
    block(a-5.87,b-5.87,v+1.83,w+1.83,23.28,14.96)
    flat(a+.17,b-.17,v+.17,w-.17,14.94,'b5b4aa','soft',True)
    for p,q,s,t,n,light in [(a,b,w,w,12,'tower'),(b,b,w,v,13,'quiet'),
                             (b,a,v,v,12,'quiet'),(a,a,v,w,13,'tower')]:
        length=hypot(q-p,t-s)
        with K.at(p,s,atan2(s-t,q-p)):
            for i,(l,r) in enumerate(split(0,length,n)):
                y0=15.84
                for j,(y,z) in enumerate(split(15.84,22.18,3)):
                    u=(y-y0)*.15045
                    h=(z-y0)*.15045
                    c=tint(('326284','36719a','28587d')[j],K.rng.uniform(.93,1.09))
                    face([(l+(2*l/length-1)*u,y,u),(r+(2*r/length-1)*u,y,u),
                          (r+(2*r/length-1)*h,z,h),(l+(2*l/length-1)*h,z,h)],
                         [tint(c,.88),c,mix(c,'9ac3dc',.31),tint(c,1.15)],FRONT,
                         light if (i+2*j)%9 else 'library')
                beam((l,15.84,.08),(l+(2*l/length-1)*.96,22.18,1.043),
                     .09,.105,ALU,ends=False)
            for y in (17.96,20.06):
                u=(y-15.84)*.15045
                beam((-u,y,u+.062),(length+u,y,u+.062),.086,.06,BAL,ends=False)
    box(a-1.91,b+1.91,22.17,23.33,v-1.91,w+1.91,STONE,skip='',top='aab1b1')
    box(a-2,b+2,23.31,23.44,v-2,w+2,PEARL)
    box(a-.86,b+.86,23.43,23.48,v-.86,w+.86,'697984')
    for u in (3.31,19.87):
        for side in (-1,1):
            base=9.92 if u==3.31 else 7.86
            beam((u,base,-.91),(u+side*1.71,14.97,-.91),.38,.39,PEARL)
            beam((u,base,-10.53),(u+side*1.71,14.97,-10.53),.41,.41,ALU)
        box(u-.21,u+.21,base,14.98,-5.54,-5.12,PEARL)
    box(11.3,17.4,23.46,25.87,-15,-8,'a8b3b6')
    box(11.08,17.62,25.87,26.12,-15.22,-7.78,PEARL)
    for z in (-4.2,-2.1,.0):
        for l,r in split(4.2,18.8,9):
            face([(l,23.7,z),(r-.045,23.7,z),(r-.045,24.1,z+1.65),(l,24.1,z+1.65)],
                 '355267',UP)
    box(4.02,18.91,23.47,23.69,-4.42,1.82,STEEL)


def connection():
    # The glazed bridge along the top of the external stair is kept clear
    # below the canopy. Upper doors face east across its public landing.
    a,b=-29.6,28.7
    box(a,b,-4,13.56,-23,-10.17,'a7a293')
    block(a,b,-23,-10.17,13.62)
    for l,r in ((-17.48,-12.5),(-6.9,-1.64)):
        wall(l,r,-10.1,-10.1,UPPER,8.55,4,1,'library','366171')
    doors(-9.7,UPPER,-10.13,5.52)
    block(-12.57,-6.83,-10.17,-9.92,8.26)
    box(a,b,13.58,13.92,-23.29,-9.79,PEARL,skip='')
    # Vertical earth-tone strips around the two rear stair cores.
    for i,(r,l) in enumerate(split(a,b,18)):
        with K.at(l,-23.03,pi):
            front(0,l-r,4.7,13.31,0,(BRICK,COPPER,CLAY,BRICK)[i%4],'aluminium')
            front(.23,1.17,7.23,12.44,.023,'3d5362','quiet')
            front(.09,l-r-.06,9.31,9.48,.041,ALU)
    box(a,b,13.93,13.96,-22.9,-10.22,'65727b')
    for z in (-19.56,-16.78):
        for u in (-24,-21,-18,-15,-12,-9):
            box(u,u+2.31,13.96,14.15,z,z+1.67,'495965')
            box(u+.1,u+2.21,14.15,14.28,z+.11,z+1.55,'557e90')
    box(-29.4,-17.67,-5,9.43,-10.17,7.75,'b4b6ad')
    block(-29.4,-17.67,-10.17,7.75,9.43)
    wall(-29.4,-17.67,7.8,7.8,UPPER,9.38,8,1,'hall')
    wall(-17.63,-17.63,7.8,-9.91,UPPER,9.37,8,1,'library','548499')
    # Roof of the open breezeway, with visible slats viewed from below.
    box(-26.3,2.04,9.49,9.94,-10.17,1.95,PEARL,skip='')
    front(-26.3,-1.84,9.5,9.93,1.97,'e2e6e5','soft')
    for u in (-16.72,-9.7,-2.56):
        beam((u,9.25,1.98),(u,11.87,-10.1),.16,.138,ALU)
        beam((u,11.87,-10.1),(u,9.94,-10.1),.16,.16,ALU)
    block(-26.3,2.04,-10.17,1.95,9.94,9.2)
    flat(-17.6,-1.66,-9.9,1.94,9.475,'acb7b8','soft',True)
    for q in range(14):
        z=-9.7+q*.84
        box(-17.6,-1.65,9.21,9.476,z,z+.14,STEEL,skip='tew')
        if q%4==1:
            flat(-16.4,-2.4,z+.025,z+.112,9.2,'eadab8','strip',True)
    for x in (-16.72,-2.56):
        for z in (-8.7,.92):
            box(x-.21,x+.21,UPPER,9.48,z-.21,z+.21,PEARL)
            block(x-.21,x+.21,z-.21,z+.21,9.49)


def north_and_south():
    # The terminal wing ends short of the existing bus stops and the road.
    a,b=28.7,61.15
    box(a,b,-4,10.65,-23,-9.3,'b9b7aa')
    block(a,b,-23,-9.3,10.67)
    box(a-.5,b+.52,10.61,11.02,-23.6,-8.65,STONE,skip='',top='afafa5')
    box(a+1.2,b-.77,11,11.11,-22.04,-10.14,'73838b')
    for z in (-21.14,-11.04):
        for u in (33.,39.,45.,51.):
            box(u,u+5.15,11.17,11.42,z,z+.65,ALU)
    # Coach court with tall piers. The stops and timetable are existing data.
    wall(a,b,-9.26,-9.26,5.27,10.27,18,1,'hall')
    for q in range(7):
        x=29.15+q*5.24
        box(x-.18,x+.18,-3.24,10.67,-9.28,-8.87,PEARL)
        block(x-.18,x+.18,-9.28,-8.87,10.67)
    # This is the upper waiting-room glazing. Its pedestrian entrance is
    # at the south end, where the bus and aquarium plazas meet.
    wall(29.16,60.48,-9.21,-9.21,1.08,5.19,15,1,'quiet','385366')
    box(a+.28,60.99,9.16,9.61,-9.21,-5.94,PEARL,skip='')
    block(a+.28,60.99,-9.21,-5.94,9.61,9.16)
    flat(a+.45,60.7,-8.82,-6.43,9.147,ALU,'aluminium',True)
    for u in (31.64,36.88,42.12,47.36,52.6,57.84):
        flat(u-.82,u+.82,-6.67,-6.42,9.135,'ffeab7','strip',True)
    with K.at(61.16,-9.29,pi/2):
        wall(0,13.71,0,0,4.69,10.57,6,1,'hall')
    # The short lower part faces the river and the ticket counter.
    box(23.6,34.1,-4,6.27,-9.97,6.49,'adb0af')
    block(23.6,34.1,-9.97,6.49,6.28)
    box(23.34,34.43,6.24,6.69,-9.83,7.22,PEARL,skip='')
    wall(24.31,33.94,6.52,6.52,3.97,5.94,6,1,'quiet')
    doors(28.58,SILL,6.6,4.67)
    block(26.2,30.96,6.48,6.81,3.83)
    box(25.42,31.78,3.88,4.23,6.48,9.27,ALU,skip='')
    block(25.42,31.78,6.48,9.27,4.23,3.88)
    flat(26,31,8.72,8.93,3.87,'f3ddb1','strip',True)
    box(24.66,33.39,6.72,7.09,-8.23,5.68,'746e66')
    # Southern low wing. Its glazing continues the elevated connector.
    box(-42.41,-29.6,-6.,8.42,-9.81,13.17,'b7b5ab')
    block(-42.41,-29.6,-9.81,13.17,8.42)
    box(-42.91,-29.52,8.35,8.88,-10.14,13.67,ALU,skip='')
    wall(-42.38,-29.68,13.21,13.21,1.1,8.24,8,2,'quiet')
    wall(-42.44,-42.44,-8.71,13.26,2.46,8.25,10,1,'library')
    for x in (-42.32,-40.23,-38.14,-36.05,-33.96,-31.87,-29.78):
        box(x,x+.137,.0,8.33,13.3,13.65,'bf9f85',skip='bn')
    box(-40.85,-30.74,8.9,9.05,-8.31,12.59,'667778')
    for x in (-39.,-34.81):
        box(x,x+3.68,9.05,10.76,.5,7.75,'b4b7b3')
        for z in (1.22,4.48):
            box(x+.27,x+3.41,10.74,10.96,z,z+2.69,SHADE)
    # Covered link at the upper landing with a diagonal roof.
    box(-29.6,-17.67,4.13,4.58,8.,11.72,STONE,skip='')
    box(-29.65,-17.66,8.27,8.59,7.86,11.86,PEARL,skip='')
    block(-29.62,-17.68,7.72,11.72,8.54,4.13)
    wall(-29.64,-17.69,11.7,11.7,4.58,8.28,9,1,'library','527880')
    for x in (-28.87,-23.62,-18.43):
        box(x-.22,x+.22,-1,4.13,10.4,10.84,PEARL)
        block(x-.22,x+.22,10.4,10.84,4.13)


def plaza():
    # The centre entrance, arcade and lower flight occupy the same slab.
    # A short reveal keeps the glass visually separate from the stone grid.
    def paving(a,b,v,w,n,m):
        box(a,b,-2.28,SILL-.006,v,w,STONE,skip='bt')
        floor(a,b,v,w,SILL)
        for i,(l,r) in enumerate(split(a,b,n)):
            for j,(z,t) in enumerate(split(v,w,m)):
                color=K.rng.choice(('cdc9bf','cfccc3','cfcac1','d4d0c6','cac7bd'))
                flat(l,r,z,t,SILL,color,'apron' if i>=n*.52 and j<2 else None)
        for l,_ in split(a,b,n):
            flat(l,l+.019,v,w,SILL+.006,'9c9a95')
        for z,_ in split(v,w,m):
            flat(a,b,z,z+.019,SILL+.009,'a29e97')
    paving(-1.65,22.84,14.44,17.9,9,2)
    paving(-21.27,22.84,17.9,24.57,16,3)
    paving(-21.27,-13.53,24.57,28.32,3,2)
    paving(6.29,14.71,10.41,14.44,4,2)
    paving(25.57,31.29,6.56,12.56,3,2)
    # No paving across a stair face.
    for side in (6.7,14.3):
        for j in range(2):
            x=side+.055*j
            flat(x,x+.029,14.61,24.16,SILL+.014,'ada595')
    for j in range(13):
        z=14.59+j*.72
        flat(10.29,10.72,z,z+.69,SILL+.015,'c9a653')
    # Furniture is kept outside all three lines of travel.
    for x in (17.91,20.31):
        box(x-.92,x+.92,SILL+.15,SILL+.49,18.31,18.95,PALE,skip='')
        for p in (x-.66,x+.66):
            box(p-.106,p+.106,SILL,SILL+.15,18.42,18.84,STEEL)
        block(x-.92,x+.92,18.31,18.95,SILL+.49,see=False)
    # Faint stone runnels leading to the doors.
    for x in (-.88,2.4,4.5):
        flat(x,x+.105,15.47,24.32,SILL+.012,'86888a')


def fish():
    # A generic river fish in the plaza. Its soft dorsal fan, paired blue
    # bands and copper scales are a new design for the game.
    center=-17.35
    spec=[(18.56,.34,.47),(19.36,.66,.94),(20.81,1.35,1.58),
          (22.45,1.96,2.17),(24.31,2.27,2.48),(25.72,2.32,2.41)]
    half=11
    dt=pi/half
    def ring(s,j):
        v,x,y=s
        return (center+x*cos(j*dt),SILL+.23+y*(1+sin(j*dt)),v)
    def mark(p,q,r,t,n,c):
        # Low, rounded scales alternate between the two cool bands.
        points=[]
        for j in range(7):
            a=j*2*pi/7+.22
            u=.5+cos(a)*K.rng.uniform(.33,.46)
            v=.5+sin(a)*K.rng.uniform(.33,.45)
            points.append(tuple(((1-u)*l+u*m)*(1-v)+((1-u)*x+u*y)*v+.028*d
                                for l,m,x,y,d in zip(p,q,t,r,n)))
        K.face(points,c,n)
    for i,(a,b) in enumerate(zip(spec,spec[1:])):
        for j in range(half*2):
            n=cos((j+.5)*dt),sin((j+.5)*dt),0
            p,q,r,t=ring(a,j),ring(a,j+1),ring(b,j+1),ring(b,j)
            c=K.rng.choice(['c7ac7d','baa679','aeac85','ccb78e'])
            if n[1]<-.38:
                c='8a9783'
            face([p,q,r,t],c,n,'aluminium')
            if n[1]>-.41:
                color=('4c7b7a','5d8c8a')[j%2] if i in (1,3) else tint(c,K.rng.uniform(.59,.86))
                mark(p,q,r,t,n,color)
    K.face([ring(spec[0],j) for j in range(2*half)],'ae9870',(0,0,-1))
    front(center-2.14,center+2.14,SILL+.016,2.8,25.73,'63553d','shade')
    def mouth(t,j):
        a=dt*j
        b=sin(a)
        v=25.72+2.66*t*(1-.48*abs(cos(a)))
        x=2.32-t*.13
        y=2.41-.53*t
        return (center+x*cos(a),SILL+.23+y*(1+b),v)
    for i in range(half):
        n=cos((i+.5)*dt),sin((i+.5)*dt),.23
        p,q,r,t=mouth(0,i),mouth(0,i+1),mouth(1,i+1),mouth(1,i)
        face([p,q,r,t],K.rng.choice(('b8a17c','ac9777','c6b497')),n,'aluminium')
        def inner(z):
            u,y,v=z
            return center+.861*(u-center),y-.26,v-.12
        face([inner(h) for h in (p,q,r,t)],'ac764c',[-a for a in n],'booth')
        face([t,r,inner(r),inner(t)],'ead1a4',FRONT,'soft')
        mark(p,q,r,t,n,'8c7a5c')

    # Recessed throat. Ground and camera can enter the mouth between cheeks.
    K.face([ring(spec[-1],j) for j in range(half+1)],'795536',FRONT)
    for side in (-1,1):
        normal=(side,0,0)
        def x(s):return center+side*s
        # The cheek pinches into the jaw behind the lip. Keep a full
        # pedestrian-width opening to the level stone floor.
        rows=[(2.21,25.03,27.13,2.48),(1.84,25.14,26.62,2.27),
              (1.50,25.18,26.29,2.16),(1.22,25.05,26.57,2.17),
              (.90,25.01,27.13,2.19),(.65,24.95,27.84,2.14),
              (.36,24.94,27.98,2.10),(SILL,24.92,27.92,2.07)]
        def cheek(row,z,j):
            y,a,b,k=row
            return (x(k-j*(k-1.85)),y,a+(b-a)*z)
        for i,(a,b) in enumerate(zip(rows,rows[1:])):
            l,r,t,u=cheek(a,0,0),cheek(b,0,0),cheek(b,1,0),cheek(a,1,0)
            face([l,r,t,u],'ccb286',normal,'aluminium')
            mark(l,r,t,u,normal,'887454')
            face([cheek(a,0,1),cheek(a,1,1),cheek(b,1,1),cheek(b,0,1)],
                 'ae7b55',(-side,0,0),'booth')
            face([u,t,cheek(b,1,1),cheek(a,1,1)],'e2c898',FRONT,'soft')
        block(*sorted((x(1.85),x(2.34))),24.68,27.96,2.71)
        # Continue the outside curve up to the upper lip.
        p=mouth(0,0 if side>0 else half)
        q=mouth(1,0 if side>0 else half)
        face([p,q,cheek(rows[0],1,0),cheek(rows[0],0,0)],'b7a17d',normal,'aluminium')
        fin=[(x(1.74),2.44,22.35),(x(2.56),1.66,20.14),
             (x(2.62),.76,20.66),(x(1.91),1.11,23.75)]
        face(fin,'648988',normal)
        face(fin,'516c71',(-side,0,0))
        for j in range(5):
            beam((x(1.93),1.94-.11*j,22.49),(x(2.57),1.68-.19*j,20.47+.04*j),.041,.061,'dccba9',ends=False)
        # Round eyes on the rounded shoulder.
        with K.at(x(2.04),25.38,side*1.39):
            for r,off,col in ((.45,.16,'c8b388'),(.36,.18,'59533f'),(.21,.19,'303130')):
                K.face([(r*cos(i*pi/6),3.8+r*sin(i*pi/6),off) for i in range(12)],col,FRONT)
            front(-.1,-.021,3.83,3.91,.203,'dad8c7')
    for side in (-1,1):
        a=center+side*.108
        for l,r in split(0,1,9):
            def spine(t,upper):
                z=20.7+3.89*t
                y=3.24+2.01*sin(t*pi*.5)
                return (a,y+(.63*sin(pi*t) if upper else -.42),z)
            face([spine(l,False),spine(l,True),spine(r,True),spine(r,False)],
                 '4d8588' if l>.14 else '8fb4a7',(side,0,0),'aluminium')
            beam(spine(l,True),spine(r,True),.052,.06,'d7bf8b',ends=False)
    for side in (-1,1):
        K.face([(center,1.65,19.77),(center+side*.84,2.02,18.43),(center+side*.91,.38,18.44),(center,.42,19.59)],
               'b99f6e',(0,0,-1))
        K.face([(center,1.65,19.77),(center+side*.84,2.02,18.43),(center+side*.91,.38,18.44),(center,.42,19.59)],
               'c5af88',FRONT)
    # Stone plinth extends under the contour. Keep its edge out of the passage.
    outline=[(center-1,18.4),(center-.67,19.42),(center-2.64,20.04),
             (center-2.55,23.26),(center-2.3,25.72),(center+2.3,25.72),
             (center+2.55,23.26),(center+2.64,20.04),(center+.67,19.42),(center+1,18.4)]
    K.face([(x,.83,v) for x,v in outline],'829384',UP)
    for (a,v),(b,w) in zip(outline,outline[1:]+outline[:1]):
        face([(a,SILL,v),(b,SILL,w),(b,.83,w),(a,.83,v)],['627869','627869','95a38b','95a38b'],(v-w,0,b-a))
    VIEW.append(len(COLL))
    COLL.append(dict(pts=[[round(x,3),z] for x,z in outline],h=5.41))
    block(center-1.85,center+1.85,25.72,28.18,4.9,3.07)


def shade(name,u,v):
    # The blue tank and warm entrance remain distinguishable at distance.
    def band(t,d):
        return max(0.,1-abs(t/d))**2
    cold=band(v-.68-.09*u,.14)+.42*band(v-.29+.095*u,.125)
    w=(.80+.20*band(u-.46,.46))
    def cream(l): return (l,l*.86,l*.64)
    if name=='dark':return (0,0,0)
    if name=='entry':return cream((96+95*v+52*cold)*w)
    if name=='library':return cream((58+77*v+93*cold)*w)
    if name=='tower':return (47+79*cold,80+90*cold,110+97*cold)
    if name=='hall':return (41+86*cold,77+89*cold,99+103*cold)
    if name=='quiet':return (12+29*cold,24+36*cold,41+59*cold)
    if name=='strip':return cream(171+68*band(v-.5,.36))
    if name=='apron':
        return cream((51+63*(1-v))*max(band(u-.23,.31),band(u-.74,.31)))
    if name=='water':return (12+27*cold,75+69*v,110+81*v)
    if name=='blue':return (31+53*cold,120+99*cold,187+60*cold)
    if name=='rib':return (29+24*v,36+31*v,46+38*v)
    if name=='shade':return cream((48+37*cold)*w)
    if name=='aluminium':return (28+51*v,36+48*v,45+42*v)
    if name=='lit':return cream(148+70*cold)
    if name=='booth':return cream(84+60*v)
    return cream(44+25*v+15*cold)



def illuminance():
    pixels=[(0,0,0)]*(N*N)
    for name,(a,b) in SWATCH.items():
        for z in range(32):
            for x in range(28):
                u=min(1,max(0,(x-1)/25))
                v=min(1,max(0,(z-1)/29))
                pixels[(z+b)*N+x+a]=shade(name,u,v)
    for z in range(N):
        for x in range(116,N):
            pixels[z*N+x]=(247,243,222)
    return pixels


def finish(mat):
    nodes=mat.node_tree.nodes
    link=mat.node_tree.links.new
    data=bpy.data.images.new('Evening',width=N,height=N,alpha=False)
    data.colorspace_settings.name='sRGB'
    data.pixels.foreach_set([min(255,round(q))/255 for rgb in illuminance() for q in (*rgb,255)])
    data.update()
    data.pack()
    tex=nodes.new('ShaderNodeTexImage')
    tex.image=data
    tex.interpolation='Linear'
    tex.extension='EXTEND'
    shader=nodes.get('Principled BSDF')
    link(tex.outputs['Color'],shader.inputs['Emission Color'])
    shader.inputs['Emission Strength'].default_value=1


def export(target):
    shell=K.matte
    n=len(shell.vertices)
    uv=[UV.get(i,(.766,.625)) for i in range(n)]
    shell.vertices.extend(K.lamp.vertices)
    shell.faces.extend(tuple(i+n for i in f) for f in K.lamp.faces)
    shell.colors.extend(K.lamp.colors)
    uv.extend([(.946,.5)]*len(K.lamp.vertices))
    finish(shell.mat)
    shell.name='Model glow'
    shell.build()
    mesh=bpy.data.objects[shell.name].data
    mesh.uv_layers.new(name='Lighting').data.foreach_set('uv',[
        x for loop in mesh.loops for x in uv[loop.vertex_index]])
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                              export_texcoords=True, export_extras=True, export_animations=False)
    # Keep neighbouring lit and dark swatches apart on the reduced mesh.
    with target.open('r+b') as f:
        f.seek(12)
        size=int.from_bytes(f.read(4),'little')
        assert f.read(4)==b'JSON'
        doc=json.loads(f.read(size))
        for sampler in doc['samplers']:
            sampler['minFilter']=sampler['magFilter']
        encoded=json.dumps(doc,separators=(',',':')).encode()
        assert len(encoded)<=size
        f.seek(20)
        f.write(encoded.ljust(size,b' '))




def grade():
    # A single 1 km tile covers the whole forecourt. The first cell sits
    # by the fish at the foot of the stair. It chooses the datum in BOTH
    # the overview and the detailed height field. No absolute terrain Y.
    base=[122920,64490,0]
    paving=[base]+[[x,z,0] for x in (122900,122910,122920)
                   for z in range(64440,64501,10) if [x,z,0]!=base and (x,z)!=(122900,64500)]
    # Fill under both flights, even when only overview heights are loaded.
    # The upper landing then stays in the 2.55 m range of the citizen query.
    for cell in paving:
        if cell[0]==122900 and cell[1] in (64480,64490):
            cell[2]=12 if cell[1]==64480 else 10
    for x,rises in [(122890,[17,35,42,35,16]),(122880,[6,19,19,19,6])]:
        for i,rise in enumerate(rises):
            paving.append([x,64460+10*i,rise])
    # With detailed heights only, follow the retaining walls under the
    # upper landing. A zero rise at a second shared node is the datum.
    ledge=[[122910,64470,0]]
    # The cut feathers out on the two flanks before meeting the
    # original slope. Avoid abrupt steps near the coach court and south wing.
    for x,z0,rises in [
        (122890,64420,[46,31,18,22,24,35,42,35,34,55]),
        (122880,64430,[43,41,43,46,45,43,45,67,78]),
        (122870,64480,[78,80,85,93]),
        (122900,64420,[35,17]),(122910,64420,[28,12]),
        (122920,64420,[21,9])]:
        for i,rise in enumerate(rises):
            ledge.append([x,z0+i*10,rise])
    ledge.extend([[122900,64500,6],[122900,64510,27],[122920,64500,-1]])
    return [dict(nodes=paving),dict(nodes=ledge,needsDem=True)]


def row():
    name='단양 다누리센터'
    ring=[(-43,-10),(-31,-10),(-30,-24),(62,-24),(62,-8),
          (35,-7),(35,7),(24.8,8),(24.8,16),(-2,16),(-2,15),(-43,15)]
    # Clear only trees at the centre, south wing and coach wing.
    def circle(u,v,r,s):
        dx,dz=coord(u,v)
        return [round(LAT-dz/110950,9),round(LON+dx/88237.38,9),r,name+' '+s]
    return dict(
        hero=dict(id=ID,name=name,gu='충북 단양군',lat=LAT,lon=LON,
                  h=26.12,exclusionRadius=69,exclusionOutline=[coord(*p) for p in ring],
                  kr=1,est=1),
        demY=226.9,
        meta=dict(id=ID,r=70,far=False,near=1980,pre=335,ev=660,
                  approxFacade=True,approxDims=True,emissiveDay=.095,emissiveNight=1.06,
                  glb='models/heroes/'+ID+'.glb',ry=round(RY,9),yOff=0,
                  coll=COLL,plat=PLAT,walkSlope=1,viewColl=VIEW,
                  groundOffset=[round(122920-X,5),round(64490-Z,5),0]),
        treeClear=circle(2,2,33,'본관'),
        moreTrees=[circle(-32,2,18,'남관'),circle(43,-14,22,'북관'),
                   circle(-15,19,12,'광장'),circle(-22,-15,13,'후관')],
        i18n={name:'Danyang Danuri Center','충북 단양군':'Danyang, Chungbuk'},
        pads=grade())


if __name__=='__main__':
    if '--' in sys.argv:
        args=sys.argv[sys.argv.index('--')+1:]
    else:
        root=Path(__file__).resolve().parents[2]
        args=[root/'public/models/heroes'/(ID+'.glb'),
              root/'scripts/regional-landmarks/bespoke'/(ID+'.json')]
    for stage in (pavilion,skyroom,stairs,connection,north_and_south,plaza,fish):
        stage()
        print(stage.__name__,sum(len(f)-2 for f in K.matte.faces),'cumulative triangles')
    export(Path(args[0]).resolve())
    Path(args[1]).write_text(json.dumps(row(),ensure_ascii=False,indent=1)+'\n',encoding='utf8')
