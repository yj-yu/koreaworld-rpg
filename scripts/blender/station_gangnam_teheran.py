"""The stepped stone grid at 114 and the two reeded towers facing KB."""
from math import atan2, hypot
from random import Random
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from PIL import Image, ImageDraw
from station_facades import frame, gradient, mix, panel, region, scale
from station_gangnam_crossing import Wall, title, walls
from station_teheran import block, door, pane, pier, return_wall, storefront

LABELS = {1114:'역삼빌딩',1116:'동경빌딩',1120:'상경빌딩'}
PANES = {
    1114: ((14,59,121),(46,127,191),18,28,1),
    1116: ((35,57,90),(95,140,176),11,20,1),
    1120: ((31,51,74),(94,122,144),11,20,1),
    1140: ((16,42,58),(60,100,121),2,14,1),
}


def paint(tex):
    # Opposite towers reflected in the uninterrupted blue pane. Keep the
    # location of the strong vertical highlights consistent across windows.
    rng = Random(114)
    day = tex.crop((2,2,142,442))
    # Keep the glass pressed flush. At a width of 140px a painted joint
    # would be thirty centimetres wide, so let the mesh carry the seams.
    for y in range(day.height):
        for x in range(day.width):
            sky = mix((17,69,141),(47,142,191),y/440)
            day.putpixel((x,y),mix(sky,day.getpixel((x,y)),.217))
    # Rasterise whole reflected floors before filtering down to the atlas.
    # Rounding each column and displacing 5x24 crops independently made
    # every straight sill look like a cracked staircase from the pavement.
    ss = 6
    sky = day.resize((day.width*ss, day.height*ss), Image.Resampling.BICUBIC)
    d = ImageDraw.Draw(sky)
    for x,y,w,h in [(0,267,24,172),(28,212,43,227),(73,149,15,290),(86,239,21,200),(119,294,20,145)]:
        for k in range(w):
            col = (30,60,88) if k<w*.74 else (53,83,103)
            tint = scale(col,rng.uniform(.91,1.09))
            for u in range(ss):
                left = (x+k)*ss+u
                top = y*ss+round((k*ss+u)*.242)
                d.line((left,top,left,(y+h)*ss),tint)
        def strip(a,b,colour):
            d.polygon([(ss*x,ss*(y+a)),(ss*(x+w),round(ss*(y+a+w*.242))),
                       (ss*(x+w),round(ss*(y+b+w*.242))),(ss*x,ss*(y+b))],colour)
        strip(0,1.1,(115,143,161))
        for j in range(3,h-12,15):
            strip(j,j+1.05,(78,102,118))
            strip(j+1.3,j+1.8,(25,49,70))
        for u in (0,w*.74):
            left = round((x+u)*ss)
            top = round((y+u*.242)*ss)
            d.line((left,top,left,(y+h)*ss),(121,148,163),ss)
    # Slight differences in transmission belong to the panes. They must
    # not change the position of a reflected building or the night mask.
    day = sky.resize(day.size, Image.Resampling.LANCZOS)
    for y in range(0,440,24):
        for x in range(0,140,5):
            gain = 1+.019*rng.choice([0,0,0,-1,1])+.012*rng.randrange(-2,3)
            tile = day.crop((x,y,x+5,min(y+24,440)))
            day.paste(tile.point(lambda c: c*gain),(x,y))
    tex.paste(Image.blend(tex.crop((2,2,142,442)),day,.86),(2,2))

    # A coloured ribbon seen through two storeys of retail glass.
    for i in range(2):
        tile = Image.new('RGB',(560,300))
        d = ImageDraw.Draw(tile)
        gradient(d,(0,0,559,299),(52,65,83) if i else (86,115,126),(133,145,142))
        for j in range(7):
            x = j*85
            d.line((x,8,x-64,294),(152,166,168),6)
            d.line((x,11,x-64,296),(53,81,107),4)
        for k,color in enumerate(((41,183,178),(33,137,184),(209,88,142),(211,211,198))):
            y,r,x = 142,63+12*k,140
            d.arc((x-r,y-r,x+r,y+r),180,360,color,8)
            d.line((x-r,y,x-r,292),color,8)
            d.line((x+r,y,x+r,177),color,8)
            d.arc((x+r,177-r,x+r*3,177+r),0,180,color,8)
            d.line((x+r*3-4,177,x+r*3-4,22),color,8)
        for k in range(5):
            x = 26+101*k
            d.rectangle((x,247,x+86,280),(184,178,153))
            d.polygon([(x,247),(x+12,238),(x+94,238),(x+86,247)],(238,226,196))
            for j in range(5):
                d.rectangle((x+10+j*13,232,x+16+j*13,242),(49,65,69))
        if i:
            for k in range(7):
                d.line((18+80*k,10,64+80*k,10),(251,239,208),5)
        # Glazing catches the street and the floor bands across the road.
        reflection = Image.new('RGB',tile.size)
        sky = ImageDraw.Draw(reflection)
        gradient(sky,(0,0,559,299),(32,59,67),(93,114,112))
        for x in range(-4,561,28):
            floor = rng.randrange(81,95)-x//8
            sky.rectangle((x,floor,x+27,300),rng.choice([(49,69,75),(39,58,67),(57,83,88)]))
            for y in range(floor,300,18):
                sky.line((x,y,x+26,y-3),(138,153,150),1)
                sky.line((x+12,y,x+12,y+18),(115,126,125),1)
        tile = Image.blend(tile,reflection,.18 if i else .532)
        tex.paste(tile.resize((278,152),Image.Resampling.LANCZOS),(579,2+i*159))
        region('ribbon'+str(i),579,2+i*159,278,152,1)


def entrance(w,site):
    u = site['door']['u']
    return Wall(lambda x,y,v:w.p(x+u,y,v),w.w,0,0,site['door']['g'])


def stepping(b,site,y0,top):
    # Two nearly collinear street edges. Use a common frame so that the
    # lower bays and the double-width middle pane keep their true spacing.
    start,end = site['ring'][12],site['ring'][0]
    dx,dz = end[0]-start[0],end[1]-start[1]
    length = hypot(dx,dz)
    p = frame((start[0]+end[0])/2,(start[1]+end[1])/2,atan2(dz,-dx))
    dx = length/14
    dy = (top-y0)/18
    rows = [5,5,6,6,7,7,7,7,7,7,6,6,5,5]
    for j in range(15):
        count = max(rows[j-1] if j else 0, rows[j] if j<14 else 0)
        x = (j-7)*dx
        if j==7:
            continue
        # A slightly recessed inner reveal catches the street level shadow.
        width = .591 if j in (0,14) else .69
        b.stone.box(x,y0,.376,width,count*dy+.71,.396,'chalk',p,wall=True)
        for k in range(count):
            y = y0+k*dy
            panel(b.stone,p,x-width/2,x+width/2,y+.14,y+.178,.589,'granite')
            panel(b.stone,p,x-width/2,x+width/2,y+dy/2,y+dy/2+.023,.591,'ash')
    for k in range(8):
        span = (7 if k<=5 else 5 if k==6 else 3)*dx+.318
        y = y0+k*dy
        b.stone.box(0,y,.391,2*span,.744,.414,'chalk',p,wall=True)
        b.trim.box(0,y-.066,.404,2*span,.082,.391,'steel',p,wall=True)
        b.trim.box(0,y+.692,.437,2*span,.06,.437,'nickel',p,wall=True)
        for j in range(-6,8):
            x = dx*(j-.5)
            if abs(x)<span:
                panel(b.trim,p,x-.021,x+.021,y+.014,y+.688,.617,'ash')
    # White piers and dark metal plate over the central portico.
    for sign in (-1,1):
        x = sign*3*dx
        b.stone.box(x,site['street'][12]-2,.492,1.188,y0-site['street'][12]+2.36,
                    .94,'ivory',p,wall=True)
        b.trim.box(x,y0-.841,.677,1.24,.344,1.188,'nickel',p,wall=True)
    title(b,p,1114,y0+.049,.579,.698,labels=LABELS)


def yeoksam(b,site):
    top = site['top']
    base = site['door']['g']
    y0,cap = base+8.613,top-.444
    front = list(walls(site))
    a,z = front[12][1],front[13][1]
    split = z.w/(a.w+z.w)
    for i,w in front:
        if w.w<2.875:
            return_wall(b,w,top,'titanium')
            continue
        segment = i in (12,13)
        if segment:
            storefront(b,w,base,y0,1,'nickel',reflect=1140)
        else:
            storefront(b,w,w.ground,y0,i,'steel',reflect=1140)
        u,v = (split,1) if i==12 else (0,split) if i==13 else (0,1)
        w.face(b.glass,1114,y0,cap,.196,-1114,a=u,b=v)
        n = round(w.w/1.512)
        w.fins(b.trim,'ink',y0,cap,n,.043,.064)
        for k in range(18):
            y = y0+(cap-y0)*k/18
            w.face(b.trim,'ink',y,y+.064,.227)
            w.face(b.trim,'steel',y+1.113,y+1.163,.232)
            if not segment:
                w.shelf(b.trim,'ink',y+.104,.196,.314,.181)
        if i in (2,5,9):
            # A narrow bank of ventilation windows breaks the blank
            # service elevation on the south side.
            p = w.p
            x = w.w*.21
            width = 3.572 if i!=5 else 10.466
            for sign in (-1,1):
                u = x+width*sign/2
                b.trim.box(u,y0,.27,.306,cap-y0,.267,'aluminium',p,wall=True)
            for k in range(18):
                y = y0+(cap-y0)*k/18
                b.trim.box(x,y,.265,width,1.266,.267,'nickel',p,wall=True)
                for s in (-1,1):
                    u = x+s*.855
                    panel(b.trim,p,u-.35,u+.35,y+.34,y+.903,.427,'grille')
        if i==13:
            wdoor = entrance(w,site)
            door(b,wdoor,1114,LABELS,9.419,4.669,3.274,'nickel',3,0)
            for n in (-1,1):
                pier(b,wdoor.p,4.389*n,base-.337,2.592,5.477,.247,'nickel')
                for j in range(3):
                    x = n*(5.645+1.256*j)
                    pier(b,wdoor.p,x,base-.574,.45,9.214,.333,'fog')
        w.shelf(b.trim,'ink',top-.461,.458,.297)
        w.shelf(b.trim,'nickel',top-.059,.103,.348)
    stepping(b,site,y0,cap)


def paired_tower(b,site,index):
    # Both parcels have clipped corners. Round silver ribs at 116,
    # finer folded strips at 120, and a punched cap above the mirrors.
    right = index==1116
    top = site['top']
    low = site['door']['g']
    upper = low+(8.082 if right else 9.16)
    cap = top-3.168
    for i,w in walls(site):
        if w.w<.52:
            return_wall(b,w,top,'titanium')
            continue
        p,g = w.p,w.ground
        corner = w.w<4
        if corner:
            return_wall(b,w,top,'ivory' if right else 'sand')
            a,z = w.limits(.546)
            # Granite wraps two radiused corners at the lane.
            w.face(b.stone,'ivory' if right else 'sand',g-3.49,top-.187,.546)
            for fraction in (.324,.672):
                x = a+(z-a)*fraction
                b.trim.box(x,g-2.14,.561,.044,top-g+2.11,.062,'nickel',p,wall=True)
        else:
            a,z = w.limits(.218)
            storefront(b,w,low if i==4 else g,upper,index,'steel',reflect=1140)
            pane(b,w,index,a,z,upper,cap,.218)
            count = (10 if right else 11) if i==4 else max(3,round(w.w/2.394))
            w.fins(b.trim,'steel',upper,cap,count*2,.07,.104)
            for j in range(11):
                y = upper+(cap-upper)*j/11
                w.face(b.trim,'coal',y-.066,y+.041,.262)
                w.face(b.trim,'nickel',y+.558,y+.603,.287)
            w.shelf(b.stone,'ivory' if right else 'sand',cap,top-cap,.394)
            for k in range(count):
                u = (w.w-.834)*((k+.5)/count-.5)
                dx = (w.w-.834)/count*.364
                panel(b.trim,p,u-dx,u+dx,cap+.48,top-.559,.416,'steel')
                pane(b,w,index,u-dx+.109,u+dx-.109,cap+.638,top-.728,.445,.07,.24,.57,.671)
            for k in range(count+1):
                x = (w.w-.834)*(k/count-.5)
                if k in (0,count):
                    b.stone.box(x,g-2.521,.282,.921,top-g+2.501,.596,
                                'ivory' if right else 'sand',p,wall=True)
                elif right:
                    # Convex front, with a polished edge on either side.
                    pier(b,p,x,upper-.082,.441,cap-upper+.461,.303,'limestone',10)
                    for s in (-1,1):
                        b.trim.box(x+s*.327,upper,.395,.037,cap-upper,.338,
                                   'aluminium',p,wall=True,ends=False)
                else:
                    b.stone.box(x,upper,.422,.535,cap-upper+.554,.477,'chalk',p,wall=True)
                    b.trim.box(x+.222,upper,.639,.062,cap-upper+.411,.106,'aluminium',p,wall=True)
                    b.trim.box(x-.22,upper,.642,.065,cap-upper+.411,.101,'zinc',p,wall=True)
                if right or k not in (0,count):
                    for j in range(5):
                        y = upper+1.681+(cap-upper)*j/5
                        panel(b.trim,p,x-.233,x+.233,y,y+.033,.767 if right else .692,'ash')
            if i==4:
                wdoor = entrance(w,site)
                door(b,wdoor,index,LABELS,4.615,3.82,1.961,'nickel',1,.47)
                x = -2.64 if right else 2.575
                width = w.w-7.203
                b.trim.box(x,low-.035,.435,width,upper-low+.116,.563,'coal',p,wall=True)
                if right:
                    pane(b,w,1140,x-width*.462,x+width*.462,low+.112,upper-.597,.738)
                    for j in range(2):
                        u = x+width*(j-.5)*.444
                        b.lamp.box(u,low+3.407,.942,width*.322,.117,.131,'lamp',p)
                        b.trim.box(u,low+.063,.848,.25,upper-low-.491,.31,'bronze',p,wall=True)
                else:
                    panel(b.glass,p,x-width*.459,x+width*.459,low+.361,upper-.769,.746,'ribbon0','ribbon1')
                    for k in range(5):
                        a = x+width*(k-2)*.171
                        b.trim.box(a,low+.437,.832,2.208,1.217,.285,'nickel',p,wall=True)
                        b.trim.box(a,low+1.583,.888,2.342,.142,.451,'porcelain',p,wall=True)
                        b.lamp.box(a,low+1.501,1.031,2.147,.046,.042,'lamp',p)
                        for j in range(5):
                            u = a+.369*(j-2)
                            b.trim.box(u,low+1.697,.936,.171,.289,.085,'ink',p)
                            panel(b.lamp,p,u-.071,u+.071,low+1.746,low+1.956,.994,'teal' if j%2 else 'steel')
                        b.lamp.box(a,upper-.771,.902,2.314,.072,.191,'lamp',p,wall=True)
                for k in range(8):
                    u = x+width*.921*(k/7-.5)
                    b.trim.box(u,low+.207,.809,.081,upper-low-.789,.149,'nickel',p,wall=True,ends=False)
                b.trim.box(x,low+3.81,.818,width*.928,.143,.179,'steel',p,wall=True)
                b.trim.box(x,low-.039,.814,width*.94,.349,.296,'basalt',p,wall=True)
                b.trim.box(x,upper-.694,.676,width+.134,.836,.792,'steel',p,wall=True)
                for s in (-1,1):
                    b.trim.box(x+s*width*.482,low-.112,.668,.754,upper-low,.829,'coal',p,wall=True)
                if right:
                    for k in range(9):
                        u = x+width*(k/9-.45)
                        b.trim.box(u,upper-.221,1.173,width*.092,.153,.262,'bronze',p)
        w.shelf(b.trim,'nickel',top-.166,.188,.697)


if __name__=='__main__':
    block('teheran',PANES,LABELS,{1114:yeoksam,
        1116:lambda b,s:paired_tower(b,s,1116),
        1120:lambda b,s:paired_tower(b,s,1120)},paint)
