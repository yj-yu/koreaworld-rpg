"""Boutique Monaco, Seocho-daero. Sources and estimated cuts in station_facades.md."""
from math import cos, sin, floor, hypot, pi
from pathlib import Path
from random import Random
import sys

from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0,str(Path(__file__).resolve().parent))
from station_facades import beam, direction, frame, gradient, panel, region, scale
from station_gangnam_crossing import title, walls
from station_gangnam_north import north_block
from station_storeys import room_front

NAMES = {7:'부띠크 모나코'}


def facade_texture(tex):
    # One pattern for both day and night. On alternate rows the ventilation
    # lights move one pane along, as on the street and alley elevations.
    # Reuse adjacent near-identical tones in the shop reflections, keeping
    # the full resolution and an error of at most one per RGB channel.
    tex.paste(tex.crop((0,640,512,1024)).point(lambda v: 3*round(v/3)),(0,640))
    rng = Random(397)
    width, height = 704, 437
    day = Image.new('RGB',(width,height))
    night = Image.new('RGB',(width,height),(4,7,11))
    d, n = ImageDraw.Draw(day), ImageDraw.Draw(night)
    gradient(d,(0,0,width-1,height-1),(161,196,221),(95,125,137))
    for band in range(2):
        left = -18
        while left < width:
            w = rng.randint(61,173)
            y0 = int(rng.uniform(.32+.24*band,.75+.13*band)*height)
            dy = rng.uniform(-.39,.34)
            col = rng.choice([(63,94,114),(67,92,107),(78,114,126),(92,137,147)])
            for x in range(max(0,left),min(width,left+w)):
                y = int(y0+dy*(x-left))
                tint = scale(col,1.08 if x<left+w*.6 else .77)
                d.line((x,y,x,height),tint)
                if (x-left)%9:
                    for l in range(y,height,12):
                        d.line((x,l,x,l+4),scale(tint,1.2))
            left += w
    haze = day.filter(ImageFilter.GaussianBlur(.87))
    for j in range(23):
        y = 19*j
        for i in range(22):
            x = 32*i
            # Opaque enamel panels and clear glazing alternate. The dark
            # operable vent has a return behind a narrow silver sill.
            light = rng.uniform(.81,1.16)
            sky = haze.crop((x,y,x+32,y+19)).point(lambda v: int(light*v))
            day.paste(sky,(x,y))
            color = day.getpixel((x+16,y+7))
            d.rectangle((x,y,x+31,y+3),fill=scale(color,rng.uniform(.78,1.12)))
            d.line((x,y,x+31,y),(46,69,85))
            d.line((x,y+10,x+31,y+10),scale(color,.52))
            d.line((x,y+3,x+31,y+3),scale(color,.62))
            d.line((x,y,x,y+18),(44,64,79))
            d.line((x+1,y+1,x+1,y+18),scale(color,1.28))
            side = (j+i)%2
            u = x+(1 if side else 18)
            if i%2==j%2:
                d.rectangle((u,y+11,u+12,y+18),fill=scale(color,rng.uniform(.34,.78)))
                d.line((u,y+11,u+12,y+11),(29,39,47),2)
                d.line((u+1,y+17,u+12,y+17),scale(color,1.54))
                d.line((u+12,y+12,u+12,y+18),(53,73,81))
            else:
                d.line((u,y+1,u,y+10),scale(color,.53))
            if rng.random()<.36:
                tone = scale(rng.choice([(190,151,101),(203,185,155),(170,186,201)]),rng.uniform(.37,.93))
                gradient(n,(x+2,y+4,x+30,y+17),tone,scale(tone,.19))
                n.line((x+3,y+5,x+23,y+5),scale(tone,1.53))
                n.line((x+2,y+10,x+30,y+10),(9,14,18))
                n.rectangle((u,y+11,u+12,y+17),fill=scale(tone,.16))
                if rng.random()<.5:
                    n.rectangle((x+3,y+14,x+15,y+17),fill=(11,17,21))
    tex.paste(day,(149,3))
    tex.paste(night.resize((704,184),Image.Resampling.BOX),(149,448))
    region('loft',149,3,704,height,.32)
    region('loftLight',149,448,704,184,.32)
    d = ImageDraw.Draw(tex)
    for i,color in enumerate([(77,104,57),(45,76,54),(103,131,70),(83,60,44),(49,56,66)]):
        x = 874+i*27
        d.rectangle((x,4,x+24,47),color)
        region('garden'+str(i),x,4,25,44,3)
    # Garden foliage has its own small tiles to break up the fine
    # shadows, including on faces which turn away from the avenue.
    for k,(r,g,f) in enumerate([(83,116,60),(52,86,69),(127,151,79),(76,106,83)]):
        xx,yy = 875+71*(k%2),111+72*(k//2)
        gradient(d,(xx,yy,xx+67,yy+67),scale((r,g,f),1.04),scale((r,g,f),.47))
        for j in range(520):
            x = rng.randrange(63)
            y = rng.randrange(64)
            leaf = scale((r,g,f),rng.uniform(.51,1.52)*(1-y*.006))
            d.ellipse((xx+x,yy+y,xx+x+rng.randint(2,5),yy+y+rng.randint(1,3)),leaf)
        region('leaves'+str(k),xx,yy,68,68,2)
    # Diagonal ceramic mosaic above the ground-floor displays.
    d.rectangle((874,64,1017,93),fill=(96,55,48))
    for k in range(-1,13):
        for i in range(13):
            x = 874+k*13+i
            if 875<x<1017:
                a = x%26
                for y in range(65,93):
                    shade = (abs(a-13)+abs(y-79))%13
                    d.point((x,y),[(208,165,134),(67,42,40),(133,75,55),
                                   (176,130,108),(110,61,53)][min(shade//2,4)])
    region('frieze',874,64,144,30)


def unit(x,y):
    length = hypot(x,y)
    return x/length,y/length


def pierced(layer,p,points,offset,lip,turn):
    """Rounded inside corners made by concrete formwork, with deep reveals."""
    # Inset the convex form using the normals of its two meeting edges.
    inner = []
    n = len(points)
    for i,(x,y) in enumerate(points):
        a,b = points[i-1]
        c,d = points[(i+1)%n]
        u,v = unit(b-y,x-a)
        e,f = unit(y-d,c-x)
        k = lip/max(.12,1+u*e+v*f)
        inner.append((x+(u+e)*k,y+(v+f)*k))
    def panel3(row,depth,normal,key):
        layer.panel([p(x,y,depth) for x,y in row],normal,key)
    rim = []
    for i,(x,y) in enumerate(inner):
        a,b = inner[i-1]
        c,d = inner[(i+1)%n]
        r = min(turn,hypot(x-a,y-b)*.26,hypot(c-x,d-y)*.26)
        ax,ay = unit(a-x,b-y)
        bx,by = unit(c-x,d-y)
        arc = [(x+r*((1-t)**2*ax+t*t*bx), y+r*((1-t)**2*ay+t*t*by)) for t in (0,.25,.5,.75,1)]
        rim.append(arc)
    edge = direction(p)
    for i,arc in enumerate(rim):
        for a,c in zip(arc,arc[1:]):
            panel3([points[i],a,c],offset,edge,'porcelain')
        j = (i+1)%n
        panel3([points[i],points[j],rim[j][0],arc[-1]],offset,edge,'porcelain')
        for a,c in zip(arc,[*arc[1:],rim[j][0]]):
            u,v = unit(a[1]-c[1],c[0]-a[0])
            normal = tuple(x-y for x,y in zip(p(u,v,0),p(0,0,0)))
            layer.panel([p(*a,.135),p(*c,.135),p(*c,offset),p(*a,offset)],normal,'limestone')


def lattice(b,p,w,lo,hi,side):
    # Deliberately uneven nodes, with a horizontal concrete chord on each
    # of the three floors. Shared diagonals meet the same end points.
    columns = max(2,round(w/5.38))
    def node(i,j):
        shift = 0 if i in (0,columns) else (((i+side+1)%3)*.49-.49)*(-1)**j
        return (w*(i/columns-.5)+shift,lo+(hi-lo)*j/3)
    for i in range(columns):
        for j in range(3):
            a,c,d,e = node(i,j),node(i+1,j),node(i+1,j+1),node(i,j+1)
            which = (i+side*2+j*3)%7
            if which in (0,4):
                pieces = [[a,c,d,e]]
            elif (i+j+side)%2:
                pieces = [[a,c,d],[a,d,e]]
            else:
                pieces = [[a,c,e],[e,c,d]]
            for f in pieces:
                pierced(b.stone,p,f,.834,.34 if j else .39,.65)
    b.stone.box(0,lo-.19,.46,w,.28,.802,'limestone',p,wall=True)
    b.stone.box(0,hi-.097,.46,w,.25,.802,'porcelain',p,wall=True)


def base(b,site,top):
    # Shop sills follow the street, the transfer girder stays level.
    sill = 8.32
    for i,w in walls(site):
        p,width = w.p,w.w
        low = w.ground
        front = i in (4,8)
        if width<1.75:
            w.face(b.glass,7,sill,top,.117,-7)
            w.face(b.stone,'porcelain',sill,top,.834)
            w.face(b.stone,'ash',low-.79,sill,.178)
            continue
        if i == 6:
            b.entrance(p,6.73,low+.021,1.64,count=3,steps=0,height=4.31,rim='steel',foyer=True)
            w.face(b.glass,7,low+3.05,top,.112,-7)
            # The folded facade projects 3.4 m beyond the inner doors.
            # Carry the entrance nameplate to its outer lip on two ribs.
            for x in (-3.188,3.188):
                b.trim.box(x,low+4.34,2.57,.13,.43,2.06,'steel',p)
            b.trim.box(0,low+4.43,2.56,6.63,.15,2.04,'soffit',p)
            b.trim.box(0,sill-.89,3.424,7.68,.95,.382,'coal',p)
            b.trim.box(0,sill-.946,3.57,7.75,.088,.14,'aluminium',p)
            b.lamp.box(0,low+4.408,3.093,5.84,.043,.128,'lamp',p)
            title(b,p,7,sill-.804,.741,3.684,labels=NAMES)
            for j in range(5):
                b.trim.box((j/4-.5)*width,sill,.31,.138,top-sill,.25,'nickel',p,wall=True)
            for j in range(1,4):
                b.trim.box(0,sill+(top-sill)*j/4,.34,width,.11,.32,'steel',p,wall=True)
            continue
        if i in (5,7):
            w.face(b.stone,'basalt',low-.4,sill,.16)
            w.face(b.glass,7,sill,top,.121,-7)
            continue
        shops=max(1,round(width/6.57))
        for j in range(shops):
            a,c = width*(j/shops-.5),width*((j+1)/shops-.5)
            room_front(b,p,a,c,low-.88,sill-.84,.13,j%4,j%2)
            for k in range(3):
                b.trim.box(a+(c-a)*k/3,low-.7,.193,.062,sill-low-.15,.146,'steel',p,wall=True)
            if j%2 == 0:
                b.stone.box(a,low-1.43,.27,.728,sill-low+1.47,.68,'limestone',p,wall=True)
                b.lamp.box(a,sill-.35,.65,.15,.078,.099,'lamp',p)
            panel(b.stone,p,a,c,sill-.91,sill-.14,.21,'frieze')
        b.trim.box(0,sill-.99,.19,width,.09,.17,'zinc',p,wall=True)
        b.stone.box(0,low-1.48,.158,width,1.55,.199,'granite',p,wall=True)
        # A few inside partitions and floor edges remain visible behind the lattice.
        for storey in range(3):
            y = sill+(top-sill)*storey/3
            high = sill+(top-sill)*(storey+1)/3
            for k in range(shops):
                a,c = width*(k/shops-.5),width*((k+1)/shops-.5)
                if (i+storey+k)%5 == 1:
                    room_front(b,p,a,c,y,high,.099,2,k%2)
                else:
                    v = (storey+1)/4
                    panel(b.glass,p,a,c,y,high,.099,7,-7,[(0,v-.24),(1,v-.24),(1,v),(0,v)])
            for k in range(shops*3):
                b.trim.box(width*(k/(shops*3)-.5),y,.133,.078,high-y,.057,'coal',p,wall=True,ends=False)
        if front or i in (0,15):
            lattice(b,p,width,sill,top-.134,i)
        else:
            for j in range(4):
                w.shelf(b.trim,'aluminium',sill+(top-sill)*j/3-.173,.24,.44)
    # A folded glass bay marks the break in the podium at the main entrance.
    for x,side in ((-6.38,-1),(1.31,1)):
        q = frame(x,19.46)
        half = -side*3.855
        b.stone.panel([q(0,sill,.82),q(0,top,.82),q(half,sill,.82)],(0,0,1),'porcelain')
        beam(b.trim,q,half,sill,0,top,.845,.122,.165,'aluminium')


def wall_segment(b,w,lo,hi,i,j):
    # Keep the staggered vent grid continuous over the vertical breaks.
    p = w.p
    cx,_,cz = p(0,0,0)
    nx,_,nz = direction(p)
    edge = (abs(nx)>.88 and abs(cx)>27) or (abs(nz)>.88 and (cz>18 or cz<-15.5))
    left,right = w.limits(.108)
    if right-left<.04:
        return
    if not edge and w.w>2.1:
        # Deep, warm metal returns surround the private windows.
        w.face(b.stone,'garden4',lo,hi,.077)
        count = max(1,round(w.w/4.87))
        for level in range(i,j):
            y = lo+(hi-lo)*(level-i)/(j-i)
            for t in range(count):
                u = left+(right-left)*t/count
                v = left+(right-left)*(t+1)/count
                if (level*13+t+int(w.w))%4==1:
                    room_front(b,p,u+.25,v-.29,y+.59,y+2.97,.117,1+(t+level)%3,t%2)
                else:
                    # View of the surrounding facade from inside the terrace.
                    x0 = ((level*7+t*3+int(w.w))%19+.052)/22
                    x1 = x0+2.82/22
                    y0,y1 = (level+.105)/23,(level+.815)/23
                    panel(b.glass,p,u+.25,v-.29,y+.59,y+2.97,.117,'loft','loftLight',
                          [(x0,y0),(x1,y0),(x1,y1),(x0,y1)])
                b.trim.box((u+v)/2,y+.54,.155,.094,2.45,.14,'nickel',p,wall=True,ends=False)
                b.trim.box((u+v)/2,y+.48,.188,v-u-.39,.088,.274,'steel',p,wall=True)
        return
    base_x = p(left,0,0)
    ax = 0 if abs(nz)>.8 else 2
    start = (base_x[ax] if (nz>.8 or nx<-.8) else -base_x[ax]) / 2.64
    first = start
    x = left
    while x<right-.0001:
        a = (start/22)%1
        if a>.99999:
            a=0
        x1 = min(right,x+58.08*(1-a))
        u = a+(x1-x)/58.08
        uv=[(a,i/23),(u,i/23),(u,j/23),(a,j/23)]
        panel(b.glass,p,x,x1,lo,hi,.108,'loft','loftLight',uv)
        start += (x1-x)/2.64
        x=x1
    # The tilt-out vent is the right-hand light of every second bay.
    # Derive it from the same metre grid as the texture above, including
    # the partial bays where the elevation breaks at a corner terrace.
    for level in range(i,j):
        pitch = (hi-lo)/(j-i)
        y = lo+pitch*(level-i)
        y0,y1 = y+.14,y+pitch*8/19
        for k in range(floor(first),floor(first+(right-left)/2.64)+1):
            if (k-level)%2 or (k//2+level*3)%6:
                continue
            a = left+(k-first+18.15/32)*2.64
            c = a+2.64*12.55/32
            if a<left or c>right:
                continue
            u0,u1 = ((k%22+t/32)/22 for t in (18.15,30.7))
            v0,v1 = ((level+t/19)/23 for t in (1,8))
            b.glass.panel([p(a,y0,.373),p(c,y0,.373),p(c,y1,.12),p(a,y1,.12)],
                          direction(p),'loft',lit='loftLight',uv=[(u0,v0),(u1,v0),(u1,v1),(u0,v1)])
            b.trim.box((a+c)*.5,y0,.349,c-a+.043,.058,.111,'aluminium',p,wall=True,ends=False)
            for u,side in ((a,-1),(c,1)):
                nrm=tuple(t-s for t,s in zip(p(side,0,0),p(0,0,0)))
                b.trim.panel([p(u,y0,.106),p(u,y0,.376),p(u,y1,.11)],nrm,'coal')


def greenery(b,rng,x,y,z):
    # Shrub or tree in a long trough. Two layers of asymmetric leaf
    # clusters rise along the trunk, with a short branch under each crown.
    h = rng.uniform(1.21,2.15)
    b.trim.box(x,y,z,.101,h,.091,'garden3',ends=False)
    tint = rng.randrange(3)
    turn = rng.uniform(-pi,pi)
    for j in range(3):
        turn += 2.37
        radius = rng.uniform(.47,.81)
        a = x+(.44 if j<2 else .105)*cos(turn)
        c = z+(.31 if j<2 else .115)*sin(turn)
        ys = y+h-.57+j*.435
        top = (a+.113*radius,ys+radius*.93,c-.094)
        foot = (x,ys-radius*.94,z)
        rows = []
        for level in (0,1):
            row = []
            for k in range(6):
                r = radius*rng.uniform(.66,1.17)
                t = turn+pi*k/3+.22*level
                row.append((a+r*cos(t),ys+radius*(level*.628+rng.uniform(-.51,-.117)),c+.782*r*sin(t)))
            rows.append(row)
        lower,upper = rows
        for k in range(6):
            t = turn+pi*(k-.49)/3
            nx,nz = cos(t),sin(t)
            b.stone.panel([lower[k-1],lower[k],foot],(nx,-1,nz),'leaves1')
            b.stone.panel([lower[k-1],lower[k],upper[k],upper[k-1]],(nx,0,nz),'leaves'+str(tint))
            b.stone.panel([upper[k-1],upper[k],top],(nx,1,nz),'leaves'+str(rng.choice((tint,2,3))))


def rail(b,p,width,y):
    b.trim.box(0,y+.989,.031,width,.071,.091,'aluminium',p)
    b.trim.box(0,y+.077,.025,width,.122,.115,'coal',p)
    n = max(1,round(width/1.96))
    for j in range(n+1):
        b.trim.box((j/n-.5)*width,y+.08,.023,.049,.943,.059,'steel',p,ends=False)
    for j in range(3):
        b.trim.box(0,y+.36+j*.19,0,width,.022,.034,'nickel',p,ends=False)


def terrace(b,name,rng,y,height):
    # x interval and depth in local metres. A pair of railings surrounds
    # every open corner and the foliage sits behind the perimeter.
    x0,x1,z0,z1 = {
        'sw':(-29.48,-23.41,6.68,19.12), 'se':(22.93,28.52,9,19.14),
        'ne':(22.61,28.52,-16.67,-8.29), 'nw':(-29.43,-22.81,-20.73,-10.26),
        'avenue':(-6.31,1.21,-3.74,19.08), 'rear':(-10.74,9.58,-12.63,-2.45),
    }[name]
    x,z = (x0+x1)/2,(z0+z1)/2
    w,d=x1-x0,z1-z0
    front = name in ('sw','se','avenue')
    # Soffit, paving and the thin copper edge cap at the end of each cut.
    b.trim.box(x,y-.115,z,w,.125,d,'paving')
    if y+height < b.crown_top-.5:
        b.trim.box(x,y+height-.143,z,w,.125,d,'garden3')
        for k in (-1,0,1):
            b.lamp.box(x+w*k*.26,y+height-.151,z,.085,.017,d*.7,'lamp')
    rail(b,frame(x,z1 if front else z0,0 if front else pi),w,y)
    if name not in ('avenue','rear'):
        right=name in ('se','ne')
        rail(b,frame(x1 if right else x0,z,pi/2 if right else -pi/2),d,y)
    length=min(6.2,w-.38)
    t = z1-1.44 if front else z0+1.44
    b.stone.box(x,y,t,length,.61,1.26,'limestone')
    b.trim.box(x,y+.615,t,length-.18,.09,1.05,'garden3')
    for k in range(3):
        greenery(b,rng,x+length*.31*(k-1),y+.68,t)



def skybridge(b,walk,offset):
    p = frame(walk['x'],walk['z'],walk['angle'])
    y,w,d = offset+walk['y'],walk['w'],walk['d']
    b.trim.box(0,y-.29,0,w,.31,d,'soffit',p)
    for sign in (-1,1):
        outer = (d/2-.07)*sign
        rail(b,lambda u,h,v:p(u,h,outer+v*sign),w-.16,y)
        b.lamp.box(0,y-.123,outer+sign*.074,w-.23,.05,.033,'lamp',p)


def monaco(b,site):
    spec=site['terraces']
    rise=spec['step']
    zero=site['top']-rise*23
    b.crown_top=site['top']
    base(b,site,zero)
    for slab in spec['slabs']:
        i,j=slab['i'],slab['j']
        work={'ring':slab['ring'],'street':[0]*len(slab['ring'])}
        for _,w in walls(work):
            wall_segment(b,w,zero+i*rise,zero+j*rise,i,j)
    # Align the rooftop parapet with the final tier, clear of the gardens.
    site['upper']=spec['slabs'][-1]
    rng = Random(1316)
    for name,i,j in spec['cuts']:
        terrace(b,name,rng,zero+i*rise,(j-i)*rise)
    for walk in spec['walks']:
        skybridge(b,walk,site['top']-site['h'])
    # Keep the same open massing in the editable reference collection.
    site['referenceTop']=zero
    for slab in spec['slabs']:
        b.hosts.append(('주거동',slab['ring'],zero+slab['i']*rise,zero+slab['j']*rise))


if __name__=='__main__':
    north_block('monaco',{7:((26,52,72),(123,164,171),4,7,1)},NAMES,{7:monaco},facade_texture,finishes={'basalt'})
