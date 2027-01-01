"""Construction details shared by the street elevations east of Gangnam Station.

All local dimensions are metres. The longitudinal wall coordinate runs left
to right as seen from the pavement. Preserve the entire cadastral perimeter,
including returns that are narrower than a window, and anchor the lobby to
the terrain sample at the actual entrance edge.
"""
from math import cos, pi, sin

from PIL import ImageDraw

from station_facades import panel, region
from station_gangnam_crossing import title
from station_gangnam_north import BACKING, north_block
from station_roofs import plant_room
from station_storeys import room_front, vestibule


def block(name, panes, labels, builders, paint=None, roof=plant_room):
    def decorate(tex):
        # The lobby masks occupy x=512..875. Reserve the space to their
        # right for enamel, bronze and the rubber glazing gasket.
        vestibule(tex,labels if len(labels)<=2 else {})
        d = ImageDraw.Draw(tex)
        for j,(key,col) in enumerate([
            ('bronze',(143,105,72)), ('copper',(175,89,56)), ('ink',(22,34,58)),
            ('fog',(193,196,190)), ('chalk',(211,201,186)), ('teal',(26,83,86)),
            ('gold',(240,176,51)), ('orange',(221,85,41)), ('linen',(249,239,215)),
        ]):
            x,y = 879+(j%3)*48,643+(j//3)*41
            d.rectangle((x,y,x+47,y+40),col)
            region(key,x,y,48,41,11)
        if paint:
            paint(tex)
    north_block(name,panes,labels,builders,decorate,roof=roof,
                finishes={'umber','ivory','basalt','titanium','sand','cedar'})


def slab(b,w,low,high,finish='ivory',depth=BACKING):
    # Short chamfers stop at the parcel corner. Too large a miter at a
    # re-entrant corner would point back through the neighbouring pane.
    a,z = w.limits(depth)
    if z-a < .035:
        a,z = -w.w/2,w.w/2
    n,m = max(1,round(w.w/7)),max(1,round((high-low)/11))
    for row in range(m):
        y = low+(high-low)*row/m
        for col in range(n):
            panel(b.stone,w.p,a+(z-a)*col/n,a+(z-a)*(col+1)/n,
                  y,low+(high-low)*(row+1)/m,depth,finish)


def return_wall(b,w,top,finish='ivory'):
    slab(b,w,w.ground-4,top,finish)
    if w.w>1.6:
        w.shelf(b.trim,'steel',top-.24,.215,.26)


def storefront(b,w,base,top,seed=0,rim='steel',d=.129,lit=True,reflect=None):
    """Paired daytime and evening rooms, with raised window joinery."""
    p = w.p
    rows = max(1,round((top-base)/4.25))
    cols = max(1,round(w.w/5.68))
    pitch = (top-base)/rows
    for j in range(rows):
        y = base+j*pitch
        for k in range(cols):
            a = w.w*(k/cols-.5)
            z = a+w.w/cols
            kind = (seed+k+3*j)%4
            if reflect and j and (j==rows-1 or (3*k+seed)%7!=j):
                pane(b,w,reflect,a,z,y,y+pitch,d,k/cols,(k+1)/cols,
                     (j-1)/(rows-1),j/(rows-1))
            else:
                room_front(b,p,a,z,y-(0 if j else 1.26),y+pitch,d,kind,(j+k)%2)
        if j:
            w.shelf(b.trim,rim,y-.19,.32,d+.163,d-.02)
            w.shelf(b.trim,'nickel',y-.24,.076,d+.19,d+.036)
        for i in range(cols):
            x = w.w*((i+.5)/cols-.5)
            # Thin, broken horizontal strips sit behind the vertical posts.
            if lit:
                panel(b.lamp,p,x-w.w*.4/cols,x+w.w*.4/cols,
                      y+pitch-.45,y+pitch-.408,d+.034,'lamp')
        w.face(b.trim,rim,y+2.71,y+2.798,d+.072)
    n = max(2,round(w.w/1.44))
    for k in range(n+1):
        x = w.w*(k/n-.5)
        b.trim.box(x,base-1.2,d+.068,.092,top-base+1.19,.163,rim,p,wall=True,ends=False)
    w.shelf(b.stone,'basalt',base-4,4.08,d+.039)
    w.shelf(b.trim,rim,top-.13,.218,d+.157)


def door(b,w,lot,labels,width=5.94,height=4.36,depth=2.43,rim='nickel',steps=2,plate=.51):
    y = w.ground+steps*.145
    b.entrance(w.p,width,y,depth,max(1,round((width-1)/2.69)),steps,height,rim,True)
    for sign in (-1,1):
        x = sign*(width/2-.18)
        b.trim.box(x,w.ground-.92,.277,.29,y+height-w.ground+.93,.522,rim,w.p,wall=True)
        b.trim.box(x,w.ground-.1,.3,.342,.43,.567,'basalt',w.p,wall=True)
    if plate:
        title(b,w.p,lot,y+height-(plate-.26)/2,plate,depth+.18,labels=labels)


def pane(b,w,lot,left,right,low,high,off=.196,ua=0,ub=1,va=0,vb=1):
    panel(b.glass,w.p,left,right,low,high,off,lot,-lot,
          [(ua,va),(ub,va),(ub,vb),(ua,vb)])


def grid(b,w,lot,a,z,low,high,cols,rows,finish='sand',depth=.39,rib=.32,band=.38,glass=.188):
    """Inset glass, continuous horizontal reveals and full height piers."""
    dx,dy = (z-a)/cols,(high-low)/rows
    pane(b,w,lot,a,z,low,high,glass)
    p = w.p
    for i in range(cols+1):
        width = dx*rib*(.5 if i in (0,cols) else 1)
        x = a+i*dx+(width/2 if i==0 else -width/2 if i==cols else 0)
        b.stone.box(x,low,(depth+glass)/2-.023,width,high-low,depth-glass+.046,
                    finish,p,wall=True,ends=False)
    for i in range(rows):
        y = low+i*dy
        b.stone.box((a+z)/2,y,(glass+depth)/2-.041,z-a,dy*band,depth-glass+.034,
                    finish,p,wall=True)
        b.trim.box((a+z)/2,y+dy*band-.042,(glass+depth)/2,z-a,.055,depth-glass+.021,
                   'nickel',p,wall=True,ends=False)
        panel(b.trim,p,a,z,y+dy-.109,y+dy,glass+.018,'coal')


def pier(b,p,x,y,z,height,r,finish='aluminium',sides=12):
    # Small cylindrical column. Flat quad strips give a crisp metal highlight.
    for j in range(sides):
        a,c = j*2*pi/sides,(j+1)*2*pi/sides
        u,v = x+r*cos(a),z+r*sin(a)
        s,t = x+r*cos(c),z+r*sin(c)
        normal = tuple(l-k for l,k in zip(p(cos((a+c)/2),0,sin((a+c)/2)),p(0,0,0)))
        b.trim.panel([p(u,y,v),p(s,y,t),p(s,y+height,t),p(u,y+height,v)],normal,finish)
