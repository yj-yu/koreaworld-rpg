"""Estimated, roof-aligned plant rooms. The shaft footprint is shared with physics."""
from math import atan2, cos, pi, sin

from PIL import ImageDraw

from station_facades import UP, edges, frame, panel, region


def fan_tile(sheet):
    # Reuse a flat palette swatch. Keep a margin for the original colour.
    region('porcelain',960,832,11,64,4)
    x,y = 997,864
    d = ImageDraw.Draw(sheet)
    for radius,color in [(25,(188,199,204)),(23,(101,112,118)),(22,(34,44,49))]:
        d.ellipse((x-radius,y-radius,x+radius,y+radius),fill=color)
    for j in range(7):
        a = j*2*pi/7
        d.polygon([(x+r*cos(a+t),y+r*sin(a+t)) for r,t in
                   [(2,0),(19,.14),(20,.57),(13,.72),(4,.48)]],(121,139,148))
    for r in (8,12,16,21):
        d.ellipse((x-r,y-r,x+r,y+r),outline=(51,63,66))
    d.ellipse((x-4,y-4,x+4,y+4),fill=(164,177,181))
    region('axial',971,838,52,52,0)


def plant_room(b,site,lot):
    x,z,w,d,h = site['plant']
    top,y = site['top'],site['top']+h
    small = b.name=='gangnam-crossing'
    roof = site.get('upper',site)['ring']
    key = ('zinc','soffit','nickel','ash')[lot%4]
    # A dark curb and a narrow cap. A recessed array of axial fans sits on
    # the service deck so that flight collision reaches the same surface.
    b.stone.box(x,top-.04,z,w,h-.23,d,key)
    b.trim.box(x,y-.32,z,w+.185,.285,d+.185,'steel')
    b.trim.box(x,y-.077,z,w+.226,.074,d+.226,'paving')
    count = 2 if w<9 else 3
    r = min(.976,(w-1.22)/(count*2.35),d*.193)
    for j in range(count):
        u,v = x+(j-(count-1)*.5)*2.28*r,z-(d*.18 if d>5 else 0)
        b.trim.panel([(u+r*a,y+.02,v+r*c) for a,c in [(-1,-1),(1,-1),(1,1),(-1,1)]],UP,'axial')
    for j,(p,width) in enumerate(edges(x,z,w,d)):
        if j!=lot%4:
            panel(b.trim,p,-width*.378,width*.378,top+.49,y-.677,.039,'grille')
            if not small:
                for a in (-.38,0,.38):
                    b.trim.box(a*width,top+.462,.086,.098,h-1.08,.204,'steel',p,wall=True)
                b.trim.box(0,top+.41,.09,.811*width,.113,.22,'nickel',p,wall=True)
                b.trim.box(0,y-.68,.115,.811*width,.113,.257,'nickel',p,wall=True)
            continue
        panel(b.trim,p,-.759,.759,top+.01,top+2.259,.058,'steel')
        panel(b.trim,p,-.65,.65,top+.03,top+2.182,.083,'nickel')
        b.trim.box(0,top+2.307,.39,2.108,.114,.847,'soffit',p,wall=True)
        b.lamp.box(0,top+2.276,.242,.713,.058,.167,'lamp',p)
        if not small:
            for side in (-1,1):
                b.trim.box(side*.11,top+.794,.15,.059,.421,.094,'steel',p)
                panel(b.trim,p,side*.33-.221,side*.33+.221,top+1.33,top+1.87,.105,'coal')
            panel(b.trim,p,-.031,.031,top+.054,top+2.193,.102,'steel')
            b.stone.box(0,top-.017,.325,1.72,.189,.742,'ash',p)
    # Follow the long edges, including diagonal corners of the station lots.
    # Offset inward to leave room for the fascia, glass cap and billboards.
    for j,(a,c) in enumerate(roof):
        e,g = roof[(j+1)%len(roof)]
        dx,dz = e-a,g-c
        span = (dx*dx+dz*dz)**.5
        if span<(7 if small else 2.5):
            continue
        p = frame((a+e)*.5,(c+g)*.5,atan2(-dz,dx))
        length = span-.779
        b.trim.box(0,top-.045,.41,length,.432,.191,'zinc',p)
        if not small:
            b.trim.box(0,top+.345,.41,length,.085,.245,'nickel',p)
            b.trim.box(0,top+.983,.41,length,.066,.078,'aluminium',p)
            n = max(1,round(length/2.82))
            for k in range(n+1):
                b.trim.box(length*(k/n-.5),top+.39,.41,.078,.635,.078,'steel',p,ends=False)
    if not small and d>6.08:
        for i in range(3):
            b.trim.box(x,y-.01,z+d*.25+.209*i,w*.69,.094,.117,'steel')
        for i in (-1,1):
            b.trim.box(x+w*.324*i,y-.01,z+d*.25+.22,.092,.176,.677,'aluminium')
