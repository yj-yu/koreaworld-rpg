"""Teheran-ro 4-gil 6. Alternating terracotta bays over a glazed arcade."""
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from station_facades import beam, panel
from station_gangnam_crossing import walls
from station_teheran import block, door, pane, pier, return_wall, slab, storefront

LABELS = {1825:'강남역 센트럴 푸르지오 시티'}
PANES = {
    1825: ((81,106,130),(159,172,178),15,22,1),
    1826: ((75,101,123),(165,176,178),15,14,1),
    1827: ((48,80,103),(123,153,162),15,6,1),
    1828: ((38,68,92),(108,134,148),15,9,1),
    1830: ((28,45,58),(69,97,126),3,19,1),
    1829: ((31,48,57),(87,133,149),2,14,1),
}


def residence(b,w,i,lo,top):
    p = w.p
    outer = i in (0,1,2,13,14)
    long_face = i in (0,1,14)
    cap = top-.484
    h = (cap-lo)/15
    key = 1825 if i==0 else 1826 if long_face else 1827 if outer else 1828
    a,z = w.limits(.213)
    pane(b,w,key,a,z,lo,cap,.213)
    n = max(2,round(w.w/2.64))
    dx = w.w/n
    # Each apartment has a clear pane and a small ventilation light.
    for j in range(n+1):
        x = dx*(j-n/2)
        b.trim.box(x,lo,.248,.114,cap-lo,.134,'aluminium',p,wall=True,ends=False)
        if j==n or not outer:
            continue
        offset = .495 if j%2 else dx-.495
        b.trim.box(x+offset,lo,.226,.066,cap-lo,.072,'steel',p,wall=True,ends=False)
        for k in range(2+j%3,15,5):
            u = x if j%2 else x+dx-.49
            y = lo+h*k+.23
            panel(b.trim,p,u+.047,u+.441,y,y+.579,.28,'grille')
    for k in range(15):
        y = lo+h*k
        if outer:
            w.face(b.trim,'steel',y+h*.636,y+h*.657,.246)
            w.face(b.trim,'aluminium',y+h*.658,y+h*.672,.262)
        if k%2:
            w.shelf(b.trim,'nickel',y-.081,.142,.339,.204)
            continue
        # The terracotta piers change alignment every other floor. The
        # projecting steel shelf runs past both edges of each corner.
        w.shelf(b.trim,'steel',y-.125,.248,.587,.18)
        w.face(b.trim,'aluminium',y+.015,y+.111,.606)
        height = min(2,15-k)*h-.16
        for j in range((k//2)%2,n,2):
            x = (j+.5-n/2)*dx
            width = min(1.04,dx*.386)
            b.stone.box(x,y+.118,.353,width,height,.27,'copper',p,wall=True,ends=False)
            for m in (-1,1):
                b.trim.box(x+m*(width/2-.025),y+.118,.443,.052,height,.124,
                           'bronze',p,wall=True,ends=False)
            if long_face:
                for v in range(1,5 if k<14 else 3):
                    hy = y+h*.37*v
                    panel(b.trim,p,x-width/2,x+width/2,hy,hy+.029,.511,'umber')
    if i in (1,14):
        for sign in (-1,1):
            x = sign*(w.w/2-1.635)
            b.stone.box(x,lo,.39,3.27,cap-lo,.278,'cedar',p,wall=True,ends=False)
            for k in range(1,8):
                b.trim.box(x,lo+h*k*2,.57,3.28,.168,.209,'nickel',p,wall=True)
    w.shelf(b.trim,'coal',cap,.45,.727)
    w.shelf(b.trim,'aluminium',top-.13,.134,.883)


def corner(b,w,sign,base,top):
    """Two raking supports meet over the corner. Tilt the storefront out
    above the footway and fold a separate piece of glass around the return."""
    p = w.p
    outside = sign*w.w/2
    span = min(w.w*.35,7.78)
    inner = outside-sign*span
    x = (outside+inner)/2
    middle = base+(top-base)*.49
    # A deep black reveal separates the two-storey upper display.
    a,z = sorted([outside,inner])
    pane(b,w,1829,a,z,middle+.28,top-.2,1.139)
    b.trim.box(x,middle,.68,span,.284,1.361,'coal',p,wall=True)
    for j in range(6):
        b.trim.box(inner+sign*span*j/5,middle+.26,1.159,.091,top-middle-.42,.107,
                   'steel',p,wall=True,ends=False)
    b.trim.box(x,(middle+top)*.5,1.182,span,.198,.163,'nickel',p,wall=True)
    b.trim.box(x,middle+.024,1.38,span,.067,.056,'aluminium',p)
    for x0 in (inner,outside):
        b.trim.box(x0-sign*.054,middle+.231,.645,.11,top-middle-.344,1.146,'teal',p)
    beam(b.trim,p,inner+sign*.754,base-.79,outside-sign*.638,top,1.468,.539,.491,'aluminium')
    beam(b.trim,p,inner+sign*.456,base-.79,outside-sign*.936,top,1.486,.115,.528,'nickel')
    for k in range(4):
        x0 = inner+sign*span*(k+.5)/4
        panel(b.lamp,p,x0-.169,x0+.169,middle+.024,middle+.104,1.415,'lamp')


def bevel(b,site,base,top):
    # Connect the two projected glass edges in world coordinates. The lot
    # is not rectangular, so a nominal 45-degree joint would leave a gap.
    w,e = (dict(walls(site))[i] for i in (0,14))
    x,u = w.w/2,-e.w/2
    normal = tuple(a-c for a,c in zip(w.p(x,0,1.2),e.p(u,0,-1)))
    y = base+(top-base)*.49
    def join(layer,depth,low,high,k,lit=None):
        layer.panel([w.p(x,low,depth),e.p(u,low,depth),
                     e.p(u,high,depth),w.p(x,high,depth)],normal,k,lit=lit)
    join(b.glass,1.14,y+.17,top,1829,-1829)
    join(b.trim,1.36,y-.014,y+.285,'steel')
    join(b.trim,1.43,y+.031,y+.113,'aluminium')
    join(b.trim,1.26,(y+top)/2,(y+top)/2+.207,'nickel')
    join(b.trim,.17,base-.7,y+.025,'coal')
    b.trim.panel([w.p(x,y,1.38),e.p(u,y,1.38),w.p(x,y,.004)],(0,-1,0),'coal')
    for wall,q in ((w,x),(e,u)):
        b.trim.box(q,base-.92,.151,.123,y-base+.95,.188,'aluminium',wall.p,wall=True)
        # Rows of small lights on the soffit above the two inclined supports.
        for j in range(10):
            a = q*(1-(j+.5)*1.38/wall.w)
            b.lamp.panel([wall.p(a+dx,y-.032,dz) for dx,dz in
                          [(-.082,.61),(.082,.61),(.082,1.1),(-.082,1.1)]],(0,-1,0),'lamp')


def build(b,site):
    top, arc = site['top'],16.38
    for i,w in walls(site):
        p,g = w.p,w.ground
        if w.w<3:
            return_wall(b,w,top,'titanium')
            continue
        ground = g if i not in (0,1,14) else .208
        if i in (0,1,2,13,14):
            storefront(b,w,ground,arc,i,rim='coal',reflect=1830)
            # Round piers are clear of the centre line of the main doors.
            n = max(2,2*round(w.w/13.8)+1)
            for j in range(1,n):
                x = w.w*(j/n-.5)
                if i in (0,14) and abs(x)>w.w/2-7.81:
                    continue
                pier(b,p,x,ground-1.54,.407,arc-ground+1.54,.317,'fog',10)
                b.trim.box(x,ground-.52,.419,.684,.839,.68,'steel',p)
            if i in (0,14):
                corner(b,w,1 if i==0 else -1,ground,arc)
            if i==0:
                door(b,w,1825,LABELS,7.44,4.176,2.72,'steel',1,.512)
            elif i in (1,14):
                door(b,w,1825,LABELS,6.412,4.162,2.08,'nickel',1,0)
        else:
            slab(b,w,g-3.52,arc,'titanium')
            pane(b,w,1829,-w.w*.414,w.w*.414,ground+3,arc-.54)
        w.shelf(b.trim,'steel',arc-.2,.32,1.802)
        w.shelf(b.stone,'copper',arc,2.19,.637)
        for j in range(max(1,round(w.w/1.26))):
            x = w.w*(j/max(1,round(w.w/1.26))-.5)
            panel(b.trim,p,x-.015,x+.015,arc+.13,arc+2.161,.665,'umber')
        residence(b,w,i,arc+2.2,top)
    bevel(b,site,.208,arc)
    # Open equipment screen with a visible gap to the coping.
    for i,w in walls(site):
        if i not in (0,1,14):
            continue
        n = round(w.w/3.5)
        for j in range(n+1):
            b.trim.box((w.w-2)*(j/n-.5),top-.09,-.89,.116,2.34,.132,'steel',w.p)
        for k in range(4):
            b.trim.box(0,top+.73+k*.422,-.85,w.w-1.94,.254,.14,'nickel',w.p)


if __name__=='__main__':
    block('central',PANES,LABELS,{1825:build})
