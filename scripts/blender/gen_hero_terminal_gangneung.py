"""Gangneung Express and Intercity Bus Terminals. +Z faces the city road.

    python3 scripts/blender/gen_hero_terminal_gangneung.py
    node scripts/regional-landmarks/gangwon/grade-terminal.mjs --write

The names face the road and the court from their white porticos. See Wikimedia Commons files 강릉고속버스터미널.JPG,
강릉시외버스터미널.jpg, 강릉시외버스터미널_20160605.jpg and
20151003최광모RX10DSC03537.JPG. The inward-facing glazing, paired round
columns, panelled blue wall with open squares and stair-side handrails
are visible there. data/bus/terminals/upstream.tsv places express in the
east, intercity in the west. Keep both wings and their roof lights from
the original imagery comparison. The geometry, levels and lights are
estimates fitted to the existing site and the 10 m game terrain. No
source images, advertising or typeface are used.
"""
from math import cos, pi, sin, sqrt, tau
from pathlib import Path
from subprocess import run
import json
import sys

sys.dont_write_bytecode = True
try:
    import bpy
except ModuleNotFoundError:
    if __name__ != '__main__':
        raise
    run(['blender', '-b', '--factory-startup', '--disable-autoexec', '-t', '1',
         '--python-exit-code', '1', '-P', str(Path(__file__).resolve())], check=True)
    sys.exit()

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import Kit
from gen_hero_fport_gangneung_jumunjin import text

ROOT = Path(__file__).resolve().parents[2]
ID = 'terminal-gangneung'
CATALOG = ROOT / 'scripts/regional-landmarks/gangwon/r3-gangneung.json'
WHITE, PEARL, GREY, SILVER = 'e9ebec', 'd7dadd', 'a1a9ae', 'bdc6cb'
FRAME, GLASS, BLUE, LAMP = '273945', '2b4657', '4275af', 'fff1d0'
PAVE, STONE, TRAIL = 'ae9c93', 'aba49a', 'dfb34e'
FLOOR, HEEL, RUN = 1.14, -.30, 4.5 / 8
L, R, W = -15.5, 14.1, -.7
S0, S1, S2 = -11.6, 10.4, 37.9
FOLD, CREST, GRADE = 40, 80, .0555
RAMP_A, RAMP_B, RAMP_LO, RAMP_HI = 13.4, 33.4, 38.08, 40.72
SLOPE = (FLOOR-HEEL)/(RAMP_B-RAMP_A)
SIDE = ((-80, .075), (-74, .616), (-66, .995), (-60, FLOOR))
OFFICE = (-16, .4, -31, -6, 5.1)
COACHES = [(14, 'b7553e'), (23.2, '377e6a'), (32.4, '3677a2'),
           (49, 'b05438'), (60.4, '5278a4'), (71.8, 'cf9231')]
K, D = Kit(ID, 15), Kit(ID, 17)  # silhouette, near details
boxes, surfaces = [], []


def level(x):
    return FLOOR + min(max(x-FOLD, 0), CREST-FOLD)*GRADE


def grade(x):
    for (a,y),(b,t) in zip(SIDE,SIDE[1:]):
        if a <= x <= b:
            return y+(x-a)*(t-y)/(b-a)
    raise ValueError(x)


def ramp(x):
    return HEEL + (x-RAMP_A)*SLOPE


def point(x, z, ry):
    return [round(x*cos(ry)+z*sin(ry), 6), round(z*cos(ry)-x*sin(ry), 6)]


def panel(k, col, a, b, lo, hi, z, **kw):
    k.quad(col, [(a, lo, z), (b, lo, z), (b, hi, z), (a, hi, z)], **kw)


def deck(k, col, a, b, l, r, top, **kw):
    k.quad(col, [(x, top(x) if callable(top) else top, z)
                 for x, z in ((a,l),(a,r),(b,r),(b,l))], **kw)


def surface(a, b, l, r, base, dx=0., dz=0., visible=True, col=PAVE):
    """One plane shared by the GLB and platformAt. base is at corner a,l."""
    if visible:
        K.prism(col, [(a,l),(b,l),(b,r),(a,r)], -4,
                lambda x, z: base+(x-a)*dx+(z-l)*dz)
    surfaces.append((a,b,l,r,base,dx,dz))


def region(a, b):
    cuts = [a]+[x for x in (FOLD,CREST) if a<x<b]+[b]
    return zip(cuts, cuts[1:])


def band(a, b, l, r, offset=0., col=PAVE):
    for x, u in region(a,b):
        surface(x,u,l,r,level(x)+offset,(level(u)-level(x))/(u-x),col=col)


def pin(x, z, rad, top):
    boxes.append([x-rad,x+rad,z-rad,z+rad,top])


def rail(a, b, z, height, gap=2.6, outside=False, joined=False):
    """Metal handrail, inset lower string and spaced uprights."""
    h = height if callable(height) else lambda x: height
    for y in (.92,.47):
        K.beam('8c969c',(a,h(a)+y,z),(b,h(b)+y,z),.075,.060,ends=False)
        if y>.8:
            D.beam('dae4e9',(a,h(a)+y+.032,z),(b,h(b)+y+.032,z),.055,.016,ends=False)
    n = max(1,round((b-a)/gap))
    for j in range(int(joined),n+1):
        x=a+(b-a)*j/n
        K.box('84929c',x,h(x)-.03,z,.068,.95,.06)
    boxes.append([a-.04,b+.04,z-.047,z+.047,max(h(a),h(b))+.96])
    if outside:
        K.prism('8f8d87',[(a,z-.12),(b,z-.12),(b,z+.12),(a,z+.12)],
                lambda x,_: h(x)-.1, lambda x,_: h(x)+.18)


def upright(x, z, foot, cap, r):
    K.lathe(WHITE,x,z,[(foot,r*1.05),(cap,r)],12,caps=(False,False))
    D.lathe(SILVER,x,z,[(foot,r*1.11),(foot+.18,r*1.11)],10)
    D.lathe(GREY,x,z,[(cap-.09,r*1.11),(cap,r*1.11)],10,caps=(True,False))
    pin(x,z,1.05*r,cap)


def awning(x,z,face):
    # Portal-facing horizontal coordinate maps out to the road. Face
    # +1 is the express hall. The other side is a mirror across the court.
    edge = x+face*6.66
    cap = 9.71
    center = (x+edge)/2
    end = z+.07
    K.box('eceded', center,cap, (13.4+end)/2,6.82,1.17,end-13.4,bottom=True)
    K.box('9fadb6',center,cap-.06,end-.046,6.85,.061,.1,bottom=True)
    D.box(PEARL,center,cap-.043,(14+end)*.5,6.52,.045,end-14,bottom=True)
    for j in range(14):
        w=end-.37-j*1.05
        deck(D,'a0a7a7',center-3.22,center+3.22,w,w+.028,cap-.057)
    for i in range(-3,4):
        q=center+i*.91
        deck(D,'9b9fa1',q-.013,q+.013,14,end-.18,cap-.062)
        if i in (-2,1):
            for j in range(5):
                v=end-1.14-j*2.83
                deck(D,'657074',q+.2,q+.55,v-.18,v+.18,cap-.072)
                deck(K,LAMP,q+.25,q+.50,v-.13,v+.13,cap-.09,glow=True)
    for v in (22.06,z-.58):
        upright(edge-.49*face,v,FLOOR,cap,.475)
    # Thin rail enclosing the roof edge.
    for k in (K,D):
        k.push(edge,0,(13.4+end)/2,face*pi/2)
    w=(end-13.4)/2
    K.box('8a9ba7',0,11.49,0,2*w,.075,.08)
    for i in range(8):
        D.box(GREY,-w+i*2*w/7,10.87,0,.057,.65,.057)
    if face>0:
        K.box('e5e5e5',-w+3.89,9.76,.137,7.7,1.08,.16,bottom=True)
        panel(K,'3f9eb1',-w+.17,-w+7.37,9.81,9.89,.237)
        panel(K,'dce5d8',-w+.19,-w+7.35,10.80,10.85,.235,glow=True)
        text(K,'강릉고속버스터미널',-w+3.82,10.02,.26,.62,'203441',weight=.125)
    for k in (K,D):
        k.pop()
    if face<0:
        x0=center-1.38
        # Individual letters with a darker metal backing. The small gold
        # plate alongside them has no legible markings in our reference.
        text(D,'강릉시외버스터미널',x0+.69,10.066,end+.043,.438,'423b30',weight=.18)
        text(K,'강릉',x0-1.033,10.12,end+.089,.438,'e6ecef',weight=.135)
        text(K,'시외버스터미널',x0+1.212,10.12,end+.089,.438,'bc7c21',weight=.125)
        K.box('79654d',x0+3.84,10.12,end+.082,1.37,.38,.113,bottom=True)
        panel(D,'c59645',x0+3.20,x0+4.46,10.18,10.44,end+.157)
        K.beam('8999a1',(edge,11.49,z),(x+12,11.49,z),.068,.066)
        for n in range(1,12):
            D.box(GREY,edge+n*1.49,10.865,z,.05,.64,.05)
        K.tube('989d9e',[(edge,10.87,z),(edge,13.91,z)],.047,6)
    for k in K,D:
        k.push(x,0,z,face*pi/2)
    entrance(face)
    for k in K,D:
        k.pop()


def entrance(face):
    """The two-storey curtain wall has a recessed dark pair of sliders at the back."""
    def pane(k,col,a,b,lo,hi,z,**kw):
        p,q=sorted([a*face,b*face])
        panel(k,col,p,q,lo,hi,z,**kw)

    for i in range(10):
        a=i*1.40
        b=a+1.4
        for j,(bottom,top,col) in enumerate(((FLOOR+.07,3.95,'2c4146'),
                                            (3.95,6.52,'365764'),(6.52,9.72,'436271'))):
            hue = ('3d6071','385565','416574','385967')[i%4] if j else col
            pane(K,hue,a,b,bottom,top,.063,
                 shade=lambda p,y,_: .73+.28*(y-bottom)/(top-bottom))
            if i in (2,3,6,8) and j:
                pane(K,'b89b72',a+.18,b-.16,top-.61,top-.46,.087,glow=True)
            if i in (1,3,4,6,9) and j==2:
                pane(D,'5a7885',a+.11,a+.33,bottom+.1,top-.11,.09)
        pane(K,FRAME,a-.042,a+.042,FLOOR,9.72,.112)
        D.box('263e48',face*a,FLOOR,.144,.054,8.57,.135)
        # Interior gallery and the rising stair seen through one window bay.
        if i<6 and face<0:
            up=1.38+i*.6
            D.quad('87989b',[(a*face,up,.089),(b*face,up+.6,.089),
                              (b*face,up+.88,.089),(a*face,up+.28,.089)])
            for j in range(2):
                v=a+.294+j*.69
                p=up+(v-a)*.6/1.4+.28
                pane(D,'667f8a',v,v+.042,p,p+.78,.095)
            D.quad('95a8aa',[(a*face,up+1.04,.094),(b*face,up+1.64,.094),
                              (b*face,up+1.70,.094),(a*face,up+1.10,.094)])
    for y in (1.4,3.91,5.4,6.46,9.54):
        pane(K,'203743',0,13.97,y,y+.102,.121)
        pane(D,'729398',0,13.96,y+.1,y+.13,.129)
    pane(K,GREY,0,13.97,FLOOR,1.24,.132)
    # Entry has a projecting header and returns, all behind the canopy posts.
    a,b=7.43,13.58
    K.box('bcc4c7',face*(a+b)/2,3.79,.81,b-a,1.08,1.6,bottom=True)
    pane(K,'234566',a+.05,b-.05,3.82,4.84,1.635)
    pane(K,'aebbc1',a+.04,b-.04,4.49,4.54,1.646)
    pane(K,'c35b46' if face>0 else 'c9cac2',a+.53,b-.42,4.57,4.78,1.645)
    pane(D,'f1ddbb',a+.15,b-.15,3.81,3.852,1.65,glow=True)
    # Unmarked blue panels replace time-sensitive displays. No invented text.
    for n in range(4):
        x=7.65+n*1.42
        pane(K,'213843',x,x+1.404,FLOOR,3.80,.195)
        pane(D,'43646b',x+.07,x+1.33,1.50,3.53,.221)
        pane(K,'d2d6cd',x+.073,x+1.34,2.24,2.31,.238,glow=True)
        pane(D,'5f7979',x+.087,x+1.32,2.33,2.43,.238)
        pane(K,SILVER,x,x+.067,FLOOR,3.788,.26)
        pane(D,'829393',x+.054,x+1.37,FLOOR,FLOOR+.112,.257)
        off=x+(.18 if n%2 else 1.22)
        D.box('dae2df',face*off,1.91,.319,.046,.75,.05)
        for y in (1.95,2.56):
            D.box(GREY,face*off,y,.267,.05,.048,.084)
    for u in (a,b):
        K.box('76838a',face*u,FLOOR,.21,.19,2.66,.37)
    for u in (1.73,4.05,5.90):
        pane(D,'b7c8bc',u,u+.66,2.68,3.53,.137)
        for f in (2.9,3.02,3.14,3.33):
            pane(D,'697779',u+.1,u+.53,f,f+.04,.152)
    pane(K,'879997',.1,7.31,FLOOR,FLOOR+.18,.15)
    for i in range(4):
        D.box('fde7b4',face*(8.03+i*1.57),3.735,1.29,.93,.05,.16,glow=True,bottom=True)


def bow(x):
    return 34.8-sqrt(24**2-(x-W)**2)


def crescent():
    """Curved cobalt screen. The holes continue through the top web."""
    span=R-L
    # A rear wall set on the original hall footprint and the blue arc
    # around the entrance court. Both finish at the wing roof line.
    K.box('9da7a9',W,-4,4.61,span,15.42,4.02)
    x0,x1=L-.6,R+.6
    n=32
    def face(k,col,a,b,lo,hi,d=0,**kw):
        k.quad(col,[(a,lo,bow(a)+d),(b,lo,bow(b)+d),
                    (b,hi,bow(b)+d),(a,hi,bow(a)+d)],**kw)
    for i in range(n):
        a=x0+(x1-x0)*i/n
        b=x0+(x1-x0)*(i+1)/n
        back=lambda x:26-sqrt(21.5**2-(x-W)**2)
        hue=('5383b1','5582b2','5b8cba','5482b6')[i%4]
        K.quad('2f608f',[(a,11.42,back(a)),(a,11.44,bow(a)),
                         (b,11.44,bow(b)),(b,11.42,back(b))])
        K.quad('31567b',[(a,6.25,back(a)),(a,11.42,back(a)),
                         (b,11.42,back(b)),(b,6.25,back(b))])
        face(K,hue,a,b,-3,12.89,shade=lambda x,y,z: .63+.38*(y/13))
        face(K,'5888b5',a,b,13.87,15.52)
        hole=i in (3,6,9,12,15,18,21,24,27)
        if hole:
            for u in a,b:
                K.quad('2c4d71',[(u,y,bow(u)+q) for y,q in
                       ((12.89,0),(13.87,0),(13.87,-.43),(12.89,-.43))])
            for y in 12.89,13.87:
                K.quad('95b8c9',[(q,y,bow(q)+w) for q,w in
                       ((a,0),(b,0),(b,-.43),(a,-.43))])
        else:
            face(K,hue,a,b,12.89,13.87)
        K.quad('8eb3c8',[(q,15.52,bow(q)+w) for q,w in
                         ((a,0),(b,0),(b,-.43),(a,-.43))])
        face(K,'7ca8c8',a,b,15.16,15.52,.013)
        if i%2==0:
            face(D,'335e8e',a,a+.019,1.16,12.85,.018)
        for y in (3.9,6.5,9.1,11.65):
            face(D,'426c98',a,b,y,y+.023,.017)
    for u in L,R:
        K.quad(BLUE,[(u,y,z) for y,z in
                    ((10.61,bow(u)), (10.61,5.2), (12.10,5.2), (15.52,bow(u)))])
    # Collision polygons follow the site yaw, unlike map-aligned platforms.
    xs=[R-i*span/14 for i in range(15)]
    boxes.append({'pts':[(L,2.6),(R,2.6)]+[(x,bow(x)) for x in xs],'h':15.52})
    # Dark guide counter against the back of the plaza, as seen in the
    # historical entrance pictures, without the lettering.
    K.box('674338',W,FLOOR,11.85,4.42,2.8,2.16)
    K.box('473533',W,3.72,11.9,4.64,.43,2.58,bottom=True)
    K.box('543530',W,4.15,11.9,4.78,.17,2.7,bottom=True)
    K.box('73605b',W,4.32,11.9,4.43,.39,2.4,top=.33,bottom=True)
    K.box('80797a',W,2.03,13.0,4.17,.1,.47,bottom=True)
    panel(D,'c5c8c2',W-2.09,W+2.09,2.06,2.13,13.25)
    for i in range(5):
        panel(D,'855446',W-2.13,W+2.13,1.23+i*.162,1.26+i*.162,12.951)
    for i in range(4):
        x=W-1.93+i*.965
        panel(K,'547583' if i%2 else '6c8689',x,x+.965,2.13,3.66,12.954)
        panel(K,SILVER,x-.027,x+.027,2.13,3.67,12.98)
        panel(D,'8e9e9d',x+.10,x+.28,2.18,3.6,12.972)
        panel(D,'c9c4af',x+.08,x+.83,3.5,3.568,12.98,glow=True)
        if i in (0,3):
            panel(D,'c5c7bf',x+.24,x+.79,2.37,3.22,12.994)
            for n in range(4):
                panel(D,'7799a5',x+.30,x+.7,2.95-n*.123,3.01-n*.123,13.012)
    for i in (-1,1):
        x=W+i*2.09
        K.box('613731',x,FLOOR,12.95,.19,2.58,.14)
        D.box('aba9a1',x,3.49,13.0,.196,.102,.20)
        D.box('798787',x,FLOOR,13.0,.20,.15,.22)
        panel(D,'cecbbb',x-.064,x+.064,2.39,2.62,13.12,glow=True)
    boxes.append([W-2.21,W+2.21,10.78,13.21,4.71])
    # Public telephones on the inward-facing wall, visible in DSC03537.
    # Site photographs show different paint schemes over time.
    for i in range(3):
        u=5.5+i*.976
        K.box('437184',u,FLOOR,12.95,.948,2.35,.8)
        panel(K,'324957',u-.40,u+.4,1.5,3.24,13.36)
        K.box('a8b5b4',u,3.27,13.03,.966,.22,1.01,bottom=True)
        panel(D,'aac9c7',u-.30,u+.25,3.31,3.42,13.55,glow=True)
        D.box('233540',u+.12,2.12,13.42,.32,.64,.14)
        D.box('afc9c3',u-.11,2.29,13.46,.09,.35,.15)
        panel(D,'6da1ab',u+.04,u+.22,2.50,2.67,13.505)
        panel(D,'ccd3c8',u-.39,u+.39,1.51,1.55,13.392)
    boxes.append([5,7.96,12.5,13.52,3.49])


def wings(east):
    a,b,z0,z1,top,roof = ((-58.5,L,0,29,12.28,'62aa94') if east else
                          (R,92,2.2,28,11.80,'948b80'))
    # Keep the established rear footprints. Cut back the ends at the court.
    first,last=(-58.5,-9) if east else (7.6,92)
    K.box('adb4b3',(a+b)/2,-4,(z0+z1)/2,b-a,top+4,z1-z0)
    K.box('bec4c6',(first+last)/2,-4,(z0+6.6)/2,last-first,top+4,6.6-z0)
    boxes.extend([[a,b,6.6,z1,top+.46],[first,last,z0,6.6,top+.46]])
    K.box('c9cdce',(a+b)/2,top,(z0+z1)/2,b-a+.56,.38,z1-z0+.49,bottom=True)
    deck(K,roof,a+.10,b-.10,z0+.1,z1-.1,top+.40)
    for z in (z0,z1):
        K.box(PEARL,(a+b)/2,top+.39,z,b-a+.29,.29,.22)
    for x in (a,b):
        K.box(PEARL,x,top+.39,(z0+z1)/2,.24,.31,z1-z0+.18)
    if east:
        K.box('d3d8d8',-49,top+.4,9,14,1.48,13)
        deck(K,'41555e',-55.3,-42.7,3.2,14.8,top+1.90)
        K.box('64b294',-49,top+1.90,9,7,.4,6)
    else:
        for x,w in ((71,18),(50,9)):
            K.box('c9cdca',x,top+.4,14,w,.83,7.4)
            deck(K,'597984',x-w/2+.52,x+w/2-.52,10.8,17.2,top+1.25)
            for i in range(1,int(w/1.5)):
                t=x-w/2+1.32*i
                deck(D,GREY,t,t+.085,10.8,17.2,top+1.27)
    for i in range(3):
        x,z=a+(b-a)*(.42+i*.20),z1-5.05
        K.box(GREY,x,top+.40,z,3.8,1.08,2.6)
        for q in (-1,1):
            D.lathe('626e76',x+q,z,[(top+1.45,.71),(top+1.54,.60)],8)
            D.lathe(GREY,x+q,z,[(top+1.53,.20),(top+1.58,.16)],6)
    for k in (K,D):
        k.push(0,0,z1)
    width=b-a
    count = 13 if east else 19
    step=width/count
    # Side returns on the glazed porticos, with blue end fins.
    for j in range(count):
        l,r=a+j*step,a+(j+1)*step
        at_entry=(j>=count-3) if east else (j<3)
        foot=level((l+r)/2)
        if at_entry:
            for i in range(2):
                p=l+i*step/2
                for q,(lo,hi) in enumerate(((FLOOR,4.20),(4.20,6.55),(6.55,9.7))):
                    panel(K,('31474e','385762','426678')[q],p,p+step/2,lo,hi,.083)
                    if q==1:
                        panel(K,'997e51',p+.22,p+step/2-.27,hi-.33,hi-.17,.120,glow=True)
                        panel(D,'53717b',p+.17,p+.31,lo+.10,hi-.41,.115)
                    if q==0 and not east:
                        panel(D,'537079',p+.13,p+.68,lo+.34,hi-.15,.117)
                        panel(D,'4b7178',p+.7,p+.82,lo+.27,hi-.24,.118)
                        panel(D,'829693',p+.14,p+step/2-.19,lo+.67,lo+.717,.124)
                panel(K,FRAME,p-.045,p+.045,FLOOR,9.72,.14)
            for h in (1.34,4.2,6.55,9.67):
                panel(K,FRAME,l,r,h,h+.093,.143)
            panel(K,PEARL,l,r,9.75,10.81,.113)
            continue
        col=('c4c5c2','cccdca','babdbd','c7c9c8')[j%4]
        panel(K,col,l,r,-1,top,.054)
        panel(D,'858a8c',l,l+.029,foot,top,.107)
        panel(D,'9b9da0',l+.50*step,l+.50*step+.024,5.4,top,.107)
        for h in (5.56,6.20,7.06,9.65,10.72):
            panel(D,'959b9f',l,r,h,h+.024,.099)
        if j%4==2 or (east and j==1):
            x=(l+r)/2
            for v in (x-1.52,x,x+1.52):
                panel(K,SILVER,v-.08,v+.08,foot,foot+2.78,.16)
            panel(K,GLASS,x-1.43,x+1.43,foot+.077,foot+2.76,.136)
            K.box(GREY,x,foot+2.76,.42,3.68,.27,.91,bottom=True)
            panel(D,'e9e7d8',x-1.36,x+1.36,foot+1.14,foot+1.212,.195)
            panel(D,LAMP,x-1.40,x+1.40,foot+2.78,foot+2.88,.89,glow=True)
        elif j%4 in (1,3):
            panel(K,'3b5762',l+.21,r-.21,foot+.27,foot+2.64,.116)
            panel(D,GREY,l+step*.5-.03,l+step*.5+.03,foot+.25,foot+2.67,.146)
            panel(K,'a89274',l+.45,r-.45,foot+2.14,foot+2.44,.167,glow=True)
        else:
            for dz in (.15,.46,.77):
                t=l+dz*step
                panel(K,'475865',t,t+.43,foot+1.68,foot+2.31,.19)
        # Small deep-set windows in a long silver wall.
        for ay in ((5.48,8.25) if east else (7.50,)):
            l1,r1=l+.38,r-.43
            K.box('7b8388',(l1+r1)/2,ay,.121,r1-l1,1.55,.21)
            panel(K,'435d69' if j%4!=1 else '597588',l1+.09,r1-.09,ay+.10,ay+1.46,.244)
            panel(D,FRAME,l1+.13,r1-.10,ay+.43,ay+.49,.263)
            panel(D,'293f4a',l1+(r1-l1)*.6,l1+(r1-l1)*.6+.07,ay+.1,ay+1.46,.278)
            if j%5==2:
                panel(D,'978563',l1+.17,r1-.19,ay+1.21,ay+1.39,.26,glow=True)
        if east:
            panel(K,GLASS,l,r,10.72,12.26,.138)
            panel(D,FRAME,l,l+.062,10.72,12.26,.156)
    edge=b-3*step if east else a+3*step
    K.box(BLUE,edge,FLOOR,.194,.64,top+.72-FLOOR,.52)
    if not east:
        K.box('608cc0',edge,top-.23,-3.0,.42,2.46,6.78)
    for y in (5.96,6.24,6.52,6.80,7.08,7.36,7.64,7.92):
        panel(D,PEARL,edge-.31,edge+.31,y,y+.068,.468)
    # Narrow metal pipes and low service grilles along the secondary bays.
    for j in range(4,count-4,5):
        x=a+j*step
        K.tube(SILVER,[(x,level(x),.36),(x,10.97,.36)],.13,6)
        D.box('909a9c',x+.94,level(x),.52,1.37,1.25,.66)
        for h in range(6):
            panel(D,'44555b',x+.38,x+1.50,level(x)+.19+h*.16,level(x)+.26+h*.16,.87)
        boxes.append([x+.25,x+1.63,z1,z1+.85,level(x)+1.25])
    for k in K,D:
        k.pop()
    # Outside end wall facing the service lane.
    x=first if east else last
    for k in K,D:
        k.push(x,0,(z0+z1)/2,-pi/2 if east else pi/2)
    for j in range(9):
        u=-12+j*2.96
        for ay in ((5.46,8.25,10.73) if east else (7.5,)):
            panel(K,'3c515c',u,u+2.21,ay,ay+1.37,.095)
            panel(D,'b9c8ce',u+.91,u+.95,ay,ay+1.35,.125)
        panel(D,GREY,u-.32,u-.27,FLOOR,top,.116)
    if east:
        for j in range(4):
            panel(K,'304952',8.31+j*1.41,9.66+j*1.41,.94,4.18,.153)
            panel(D,SILVER,8.31+j*1.41,8.39+j*1.41,.90,4.21,.17)
        panel(D,'c7d8d9',8.34,13.84,2.25,2.33,.20)
    for k in K,D:
        k.pop()
    # Rear waiting area and covered boarding edge.
    length=last-first
    for k in K,D:
        k.push(last,0,z0,pi)
    n=round(length/3.22)
    for j in range(n):
        l,r=length*j/n,length*(j+1)/n
        foot=level(last-(l+r)/2)
        col='324c58' if j%3 else '49636e'
        panel(K,col,l+.10,r-.10,foot-.1,foot+2.95,.10)
        panel(K,PEARL,l-.05,l+.06,foot,foot+2.96,.125)
        panel(D,'a5b9b9',l+.12,r-.11,foot+1.10,foot+1.17,.13)
        if j%4==0:
            panel(K,'978669',l+.2,r-.2,foot+2.6,foot+2.81,.15,glow=True)
        for ay in ((5.38,8.34,10.72) if east else (7.5,)):
            panel(K,'455a65',l+.19,r-.19,ay,ay+1.44,.101)
            panel(D,SILVER,l+.26,r-.21,ay+.35,ay+.4,.136)
            panel(D,'75909d',l+.26,r-.21,ay+1.1,ay+1.4,.136)
        if j%3==1:
            D.beam(GREY,(l,7.4,.04),(l,6.43,2.92),.063,.069,ends=False)
    K.box('bec1bf',length/2,6.38,1.34,length-.4,.32,3.01,bottom=True)
    for k in K,D:
        k.pop()


def court():
    # Three adjoining surfaces, from the court to each passenger wing.
    surface(L,R,6.6,S2,FLOOR)
    surface(-60,L,28.97,S2,FLOOR)
    band(R,92,27.97,S2)
    for i in range(11):
        col=('aa9486','ab9589','af998b')[i%3]
        z=15+i*2.05
        deck(D,col,L,R,z,z+1.99,FLOOR+.009)
    for v in (20.7,21.35,33.5):
        deck(K,'b4aaa1',L,R,v,v+.49,FLOOR+.019)
    # Stone border and guidance strips laid on the public approach.
    for a,b in ((-60,L),(R,92)):
        for u,w in region(a,b):
            for v in (30.4,33.5,36.10):
                deck(D,'bab7ad',u,w,v,v+.21,lambda x:level(x)+.015)
    deck(D,TRAIL,-6.95,5.4,28.20,28.51,FLOOR+.032)
    deck(D,TRAIL,W-.16,W+.16,28.5,37.04,FLOOR+.031)
    for a in (-7.3,5.3):
        deck(D,TRAIL,a,a+.35,17.42,28.51,FLOOR+.032)
        l,r=(L,a) if a<0 else (a,R)
        deck(D,TRAIL,l,r,17.12,17.43,FLOOR+.031)
    for i in range(8):
        lo,hi=S2+RUN*(7-i),S2+RUN*(8-i)
        h=HEEL+(i+1)*.18
        K.prism('d3d2cd',[(S0,lo),(S1,lo),(S1,hi),(S0,hi)],-3,h)
        deck(K,'b7b9b9',S0,S1,hi-.096,hi,h+.009)
        panel(D,'999ea0',S0,S1,h-.041,h-.016,hi+.013)
        for j in range(1,14):
            x=S0+j*22/14
            panel(D,'aea9a2',x,x+.017,h-.164,h-.028,hi+.014)
    # Sloped physics through tread centres lets a runner descend all eight
    # risers continuously. Extend both ends by half a shoe length.
    end=S2+RUN*.5
    surface(S0,S1,S2,end,FLOOR,visible=False)
    surface(S0,S1,end,42.72,FLOOR,0,-.18/RUN,visible=False)
    for u in range(24):
        p=S0+.32+u*.89
        deck(D,TRAIL,p,p+.75,36.75,37.10,FLOOR+.032)
    # Wheelchair route parallel to the front. The north turn stays open.
    surface(S1,RAMP_A,S2,42.4,HEEL,col='b6b7b2')
    surface(RAMP_A,RAMP_B,S2,40.91,HEEL,SLOPE,col='b9baba')
    surface(RAMP_B,37.50,S2,40.91,FLOOR,col='c2c2c1')
    rail(S1,RAMP_A,RAMP_LO,HEEL)
    rail(RAMP_A,RAMP_B,RAMP_LO,ramp,2.45,joined=True)
    rail(RAMP_A,RAMP_B,RAMP_HI,ramp,2.45)
    rail(RAMP_B,37.50,RAMP_HI,FLOOR,joined=True)
    for x in (S0,S1,37.50):
        lo,hi=S2,42.40 if x<37.5 else 40.75
        low,high=FLOOR+.92,(HEEL if x<37.5 else FLOOR)+.92
        for dh in (0,-.45):
            K.beam(SILVER,(x,low+dh,lo),(x,high+dh,hi),.068,.074)
        for n in range(4):
            v=lo+n*(hi-lo)/3
            y=low+n*(high-low)/3
            K.box('88999b',x,y-.94,v,.066,.94,.07)
        boxes.append([x-.05,x+.05,lo,hi,FLOOR+.98])
    # Short retaining walls under the handrail along the terrace.
    for u,w in ((-60,S0),(37.5,FOLD),(FOLD,CREST),(CREST,92)):
        rail(u,w,S2-.16,level,3.55,True)
    for i in range(2):
        x=-60 if i==0 else 92
        l=29 if i==0 else 28
        K.box('999995',x,level(x)-.05,(l+S2)/2,.25,.72,S2-l)
        boxes.append([x-.14,x+.14,l,S2,level(x)+.7])
    # Side access of the express hall, with its four independent posts.
    for (a,h),(b,y) in zip(SIDE,SIDE[1:]):
        surface(a,b,22.69,29.05,h,(y-h)/(b-a),col='aba8a3')
    surface(-60,-58.50,22.69,29.05,FLOOR,col='aba8a3')
    K.box('f3f4f2',-66,4.2,26,15,.5,6.4,bottom=True)
    K.box('aeb8b9',-66,4.12,26,14.81,.09,6.22,bottom=True)
    for x in (-60.5,-72):
        for z in (23.4,28.6):
            upright(x,z,grade(x),4.2,.154)
            D.box(GREY,x,grade(x)-.05,z,.42,.27,.42)
    for i in range(7):
        x=-72.6+i*2.22
        deck(D,'848f96',x,x+.05,22.95,29.05,4.098)
        if i%2==1:
            for z in (24.23,27.51):
                deck(K,LAMP,x-.51,x+.51,z,z+.22,4.08,glow=True)


def bus(x,z,paint):
    """Stationary coaches on the original angled boarding apron."""
    angle=.5+pi
    y=level(x)-.12
    for k in (K,D):
        k.push(x,y,z,angle)
    # A sloping base keeps each wheel tangent to its individual bay.
    def foot(u,v):
        return level(x+u*cos(angle)+v*sin(angle))-.12-y
    K.box('e6e8e6',0,.37,0,2.48,2.88,11.62)
    K.box(paint,0,.4,0,2.52,.85,11.65)
    K.box('293b45',0,1.68,0,2.54,1.20,11.18)
    panel(K,'355460',-1.22,1.22,1.35,3.13,5.846)
    panel(D,'4c6068',-1.04,1.04,1.88,2.95,5.866)
    panel(D,FRAME,-.028,.028,1.38,3.14,5.872)
    panel(D,'667981',-.86,.86,.58,1.11,5.898)
    K.box('c8cdd0',0,3.25,-1,1.8,.22,5)
    D.box('6f8187',0,3.46,-1,1.32,.04,4.60)
    for side in (-1,1):
        for dz in (-3.38,3.6):
            height=foot(side*1.27,dz)+.499
            for d,col,r in ((K,'1f252a',.5),(D,'afb4b7',.28)):
                d.push(side*1.28,height,dz,side*pi/2)
                p=[(r*cos(tau*i/10),r*sin(tau*i/10),.02 if d is K else .045) for i in range(10)]
                d.add(col,p,[tuple(range(10))])
                d.pop()
        panel(D,'e7eeec',side*.85-.2,side*.85+.2,.79,1.03,5.884)
        panel(D,'972d2c',side*.94-.11,side*.94+.11,.72,1.43,-5.864)
        D.push(side*1.28,0,0,side*pi/2)
        for i in range(7):
            p=-5.51+i*1.83
            panel(D,'75848a',p,p+.052,1.67,2.89,.032)
        D.pop()
    for k in K,D:
        k.pop()
    u=x*cos(angle)-z*sin(angle)
    v=x*sin(angle)+z*cos(angle)
    boxes.append([u-1.3,u+1.3,v-5.84,v+5.84,y+3.5,angle])


def yard():
    band(7.6,92,-4.0,2.2,col='b5b2ac')
    band(7.6,92,-18.10,-4.0,-.12,'8c908f')
    # Gently taper the apron south. Its end stays clear of the next lot.
    for a,b in region(7.6,92):
        surface(a,b,-22.26,-18.10,level(a)-1.43,(level(b)-level(a))/(b-a),1.31/4.16,col='8c908f')
    for a,b in region(7.6,92):
        deck(D,'dbc282',a,b,-3.63,-3.42,lambda x:level(x)+.012)
    for i in range(18):
        x=10+i*4.57
        deck(K,'e4e0d1',x,x+.16,-3.38,-1.62,lambda p:level(p)+.011)
    for x,color in COACHES:
        bus(x,-11.18,color)
    # Detached service office and green flat roof south of the open court.
    boxes.append(list(OFFICE))
    # On the flat overview the apron stands up to 3.36 m above ground.
    # Split the vertical return at the taper. Each stop ends below a
    # rider's knee even at the lowest point of the adjacent deck.
    boxes.extend([[56,92,-22.26,-22.2,1],
                  [74,92,-22.26,2.2,2],
                  [91.9,92,-20,2.2,2.9]])
    K.box('d9d9d2',-7.8,-4,-18.5,16.4,8.64,25)
    K.box('63af99',-7.8,4.64,-18.5,17,.46,25.5,bottom=True)
    for front in (True,False):
        z=-5.95 if front else -31.06
        for i in range(6):
            x=-14.84+2.43*i
            panel(K,'395968',x,x+2.02,1.76,3.52,z)
            panel(D,SILVER,x+.91,x+.995,1.76,3.52,z+(.02 if front else -.02))


def record(site):
    angle=site['meta']['ry']
    c,s=cos(angle),sin(angle)
    coll=[]
    for row in boxes:
        if isinstance(row,dict):
            coll.append({'pts':[[round(x,2),round(z,2)] for x,z in row['pts']], 'h':row['h']})
        else:
            dims=[round(v,2) for v in row[:5]]
            if len(row)>5:
                dims.append(round(angle+row[5]-tau,6))
            coll.append(dims)
    plat=[]
    for a,b,l,r,base,dx,dz in surfaces:
        # Platform polygons are map offsets. Padding covers only numerical
        # seams between the successive landing and stair planes.
        points=[point(x,z,angle) for x,z in
                ((a-.002,l-.002),(b+.002,l-.002),(b+.002,r+.002),(a-.002,r+.002))]
        slope=[round(base-a*dx-l*dz,7),round(-s*dx+c*dz,8) or 0,0]
        if dx or dz:
            slope.append(round(c*dx+s*dz,8))
        plat.append({'pts':points,'slope':slope})
    # Nearest fixed node on the streaming terrain. The small relative
    # terrace uses this node as its origin, including on the overview.
    site['meta'].update(r=100,coll=coll,plat=plat,walkSlope=True,
                        groundOffset=[-4.5555509,-4.2847])
    return site


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system='METRIC'
    totals=[]
    for glow in (False,True):
        verts,polys,colors,smooth=K.layers[glow]
        more,faces,tints,flags=D.layers[glow]
        prefix=3*sum(len(p)-2 for p in polys)
        totals.append(prefix//3)
        size=len(verts)
        polys=polys+[tuple(v+size for v in f) for f in faces]
        name='glow' if glow else 'matte'
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata([(x,-z,y) for x,y,z in verts+more],[],polys)
        mesh.update()
        if mesh.validate():
            raise ValueError('Unexpected invalid faces in '+name)
        mat=bpy.data.materials.new(name)
        mat.use_nodes=True
        mat.use_backface_culling=False
        tree=mat.node_tree
        shader=tree.nodes.get('Principled BSDF')
        vc=tree.nodes.new('ShaderNodeVertexColor')
        vc.layer_name='Color'
        shader.inputs['Roughness'].default_value=.49 if glow else .71
        tree.links.new(vc.outputs['Color'],shader.inputs['Base Color'])
        if glow:
            shader.inputs['Emission Color'].default_value=(1,.83,.57,1)
            shader.inputs['Emission Strength'].default_value=1
        mesh.materials.append(mat)
        layer=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
        for poly,rgb,soft in zip(mesh.polygons,colors+tints,smooth+flags):
            poly.use_smooth=soft
            for i,color in zip(poly.loop_indices,rgb):
                layer.data[i].color=(*color,1)
        obj=bpy.data.objects.new(name,mesh)
        obj['standardCount']=prefix
        obj['detailWithin']=285
        obj['everyDevice']=True
        bpy.context.scene.collection.objects.link(obj)
    print(ID, 'standard',sum(totals),'full',K.tris()+D.tris())
    out=ROOT/'public/models/heroes'/f'{ID}.glb'
    bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
                              export_animations=False,export_extras=True)
    run(['node',str(ROOT/'scripts/regional-landmarks/gangwon/finish.mjs'),ID],check=True,cwd=ROOT)
    run(['node',str(ROOT/'scripts/watermark-assets.mjs'),'--register',str(out)],check=True,cwd=ROOT)
    raw=CATALOG.read_text(encoding='utf8')
    old=next(e for e in json.loads(raw)['landmarks'] if e['hero']['id']==ID)
    enc=lambda d:json.dumps(d,separators=(',',':'),ensure_ascii=False)
    old_text=enc(old)
    if raw.count(old_text)!=1:
        raise RuntimeError('Review Gangneung catalog formatting')
    updated=enc(record(old))
    if updated!=old_text:
        CATALOG.write_text(raw.replace(old_text,updated),encoding='utf8')


def build():
    for task in (lambda:wings(True),lambda:wings(False),crescent,
                 lambda:awning(L,29,1),lambda:awning(R,28,-1),court,yard):
        task()
    export()


if __name__=='__main__':
    build()
