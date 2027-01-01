"""Two different curtain walls opposite Boutique Monaco on Seocho-daero."""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from station_facades import frame, panel
from station_gangnam_crossing import glass, title, walls
from station_gangnam_north import north_block
from station_storeys import room_front

LABELS = {38:'강남빌딩',43:'그레이츠 강남'}
PANES = {
    38: ((26,53,93),(102,131,148),16,13,1),
    43: ((37,88,114),(145,186,187),14,15,1),
    398: ((19,68,112),(83,139,165),14,13,1),
    396: ((27,64,105),(86,139,174),18,19,1),
    416: ((19,43,69),(75,99,120),4,8,1),
    419: ((58,85,116),(140,156,157),5,12,1),
}


def lobby_glass(b,w,ground,high,style):
    count = max(1,round(w.w/6.62))
    p = w.p
    for j in range(count):
        a = w.w*(j/count-.5)
        c = w.w*((j+1)/count-.5)
        # A tall reception hall has a mezzanine, a narrow bronze transom
        # and an upper line of glazing under the white granite.
        if high-ground>7:
            sill = ground+4.57
            room_front(b,p,a,c,ground-.76,sill,.147,(j+style)%4,j%2)
            room_front(b,p,a,c,sill,high,.147,1+(j+style)%3,(j+1)%2)
            b.trim.box((a+c)/2,sill-.161,.171,c-a,.35,.112,'steel',p,wall=True)
            b.trim.box((a+c)/2,sill-.204,.193,c-a,.047,.131,'nickel',p,wall=True)
            b.lamp.box((a+c)/2,sill+.131,.214,c-a-.376,.035,.046,'lamp',p)
        else:
            room_front(b,p,a,c,ground-.76,high,.147,(j+style)%4,j%2)
        for k in range(4):
            x = a+(c-a)*k/4
            b.trim.box(x,ground-.61,.172,.078,high-ground+.68,.129,'steel',p,wall=True)
        for v in (.98,2.43):
            b.trim.box((a+c)/2,ground+v,.205,c-a,.051,.06,'aluminium',p,wall=True)
        b.lamp.box((a+c)/2,high-.24,.157,c-a-.69,.072,.138,'lamp',p)
    b.stone.box(0,ground-2.4,.139,w.w,2.47,.275,'granite',p,wall=True)
    w.shelf(b.trim,'zinc',high-.1,.26,.32)


def frame_box(b,p,x,y,width,h,thickness,depth,key='porcelain'):
    # Clear opening, exposed horizontal reveal and white cover plate.
    for s in (-1,1):
        b.stone.box(x+s*(width-thickness)/2,y,.19+depth/2,
                    thickness,h,depth,key,p,wall=True)
        b.stone.box(x,y+(.5+.5*s)*(h-thickness),.17+depth/2,
                    width-2*thickness,thickness,depth,key,p,wall=True)
    b.trim.box(x,y-.065,.19+depth*.5,width,.065,depth,'coal',p,wall=True)


def eastern_bays(b,w,ground,high):
    p = w.p
    count=max(2,round(w.w/5.1))
    dx=w.w/count
    glass(b,w,398,ground,high)
    for j in range(count+1):
        x = w.w*(j/count-.5)
        b.trim.box(x,ground,.31,.31,high-ground,.294,'aluminium',p,wall=True)
        if j < count:
            u = x+dx*.5
            for v in (ground,ground+4.62,high-6.32):
                b.trim.box(u,v,.293,dx-.28,.22,.25,'nickel',p,wall=True)
            if j % 2 == 1:
                b.trim.box(u,ground+.3,.29,.121,high-ground-6.57,.19,'zinc',p,wall=True)


def prow(b,p,bottom,top):
    # The east half catches pale sky. The west half is a deeper blue.
    # At their joint polished aluminium eyebrows project on alternate floors.
    for i,key in enumerate((43,398)):
        x = (i-.5)*11.69
        panel(b.glass,p,x-5.85,x+5.85,bottom,top,.315,key,-key)
        for j in range(7):
            b.trim.box(x-5.8+j*1.674,bottom,.342,.052,top-bottom,.096,'steel',p,wall=True,ends=False)
    for j in range(15):
        y=bottom+(top-bottom)*j/14
        b.trim.box(0,y-.044,.36,23.24,.088,.113,'zinc',p,wall=True)
        if j%2==0 or j==5:
            def bow(k,v,t):
                return p(3.05*(k-.5),y+v,.41+t+.421*sin(k*pi))
            for k in range(9):
                a,c = k/9,(k+1)/9
                normal = tuple(t-s for t,s in zip(p(0,0,1),p(0,0,0)))
                b.trim.panel([bow(a,-.118,0),bow(c,-.118,0),bow(c,.132,0),bow(a,.132,0)],normal,'porcelain')
                for h,s in ((-.118,-1),(.132,1)):
                    b.trim.panel([p(3.05*(a-.5),y+h,.29),p(3.05*(c-.5),y+h,.29),
                                  bow(c,h,0),bow(a,h,0)],(0,s,0),'nickel')


def greits(b,site):
    top = site['top']
    hall = 6.39
    # Six survey segments. Two pairs are almost collinear, so the panes
    # carry their UVs across the joint and the portico spans both fronts.
    for i,w in walls(site):
        g = w.ground
        if i in (3,4):
            lobby_glass(b,w,g,hall,2)
            w.face(b.glass,419,hall,top,.23,-419)
            continue
        if i==5:
            lobby_glass(b,w,1.21,hall,1)
            glass(b,w,43,hall,17.82,band='nickel',thick=.226,extent=.427)
            eastern_bays(b,w,17.82,top-.16)
            for j in range(7):
                x=w.w*(.49-j/13)
                b.stone.box(x,hall,.387,.339,11.49,.514,'porcelain',w.p,wall=True)
            for y in (10.03,13.85,17.45):
                w.shelf(b.trim,'porcelain',y,.426,.633)
            # Rounded corner bays at the two-storey reveal on the side.
            for x in (w.w/2-4.81,w.w/2-13.29):
                b.trim.box(x,hall+.46,.413,6.44,10.16,.54,'steel',w.p,wall=True)
                panel(b.glass,w.p,x-3.04,x+3.04,hall+.51,16.82,.704,416,-416)
                for k in range(-2,3):
                    b.trim.box(x+k*1.125,hall+.54,.71,.073,10.33,.094,'zinc',w.p,wall=True)
        else:
            lobby_glass(b,w,max(g,1.22),hall+.42,2)
            eastern_bays(b,w,hall+.31,top-.147)
        w.shelf(b.trim,'aluminium',top-.17,.23,.447)

    p = frame(15.97,-23.28,pi)
    prow(b,p,16.4,top-.136)
    for j in range(3):
        y=hall+j*3.44
        for k in range(4):
            a=-11.73+k*5.865
            room_front(b,p,a,a+5.865,y,y+3.45,.327,(j+k)%4,j%2)
            b.trim.box(a+2.81,y,.36,.077,3.46,.078,'steel',p)
        b.trim.box(0,y,.42,23.46,.385,.47,'limestone',p,wall=True)
    for x in (-11.46,-5.93,0,5.93,11.46):
        b.stone.box(x,hall,.442,.415,10.44,.552,'limestone',p,wall=True)
    for s in (-1,1):
        # The two crown squares step inwards, with a narrower frame below.
        frame_box(b,p,7.47*s,top-10,8.54,9.99,.58,.584)
        frame_box(b,p,8.51*s,top-18.45,6.46,8.86,.64,.72)
        frame_box(b,p,8.19*s,13.27,7,5.08,.525,.518)
        for x,y,l in ((7.47*s,top-.65,7.4),(8.51*s,top-10.32,5.27),(8.19*s,17.71,5.97)):
            b.lamp.box(x,y,.488,l,.042,.132,'lamp',p)
        b.trim.box(s*9.574,1.206,.46,.69,5.88,.957,'red',p)
        b.trim.box(s*8.22,6.47,.515,3.348,.629,.848,'red',p)
        b.lamp.box(s*8.19,6.42,.741,3.032,.041,.183,'lamp',p)
    title(b,p,43,top-2.08,1.16,1.06,x=-7.38,labels=LABELS)
    # Match the centroid of the eastern entrance segment on the pavement.
    front=frame(20.97,-23.127,pi)
    b.entrance(front,7.55,1.61,1.59,count=3,steps=2,height=4.22,rim='steel',foyer=True)
    # The lintel is visible from directly below the projecting porch.
    b.trim.box(0,5.802,1.598,7.667,.764,.316,'coal',front)
    title(b,front,43,5.888,.562,1.789,labels=LABELS)
    b.lamp.box(0,5.746,1.61,7.359,.046,.099,'lamp',front)
    for x in (-3.762,3.762):
        b.trim.box(x,1.104,1.196,.126,4.774,1.024,'red',front)
        b.trim.box(x,1.104,1.705,.128,.76,.074,'granite',front)
    for s in (-1,1):
        b.trim.box(3.62*s,1.38,.512,.196,4.09,.63,'red',front)


def arch(b,p,x,y,r,depth):
    """Projecting barrel canopy at the two-storey north lobby."""
    def point(k,l,v):
        t=k*pi/20
        return p(x+l*cos(t),y+l*sin(t),v)
    for k in range(20):
        t=(k+.5)*pi/20
        def norm(u,h,d):
            return tuple(a-s for a,s in zip(p(u,h,d),p(0,0,0)))
        n = norm(cos(t),sin(t),0)
        b.trim.panel([point(k,r,.23),point(k,r,depth),point(k+1,r,depth),point(k+1,r,.23)],n,'nickel')
        b.stone.panel([point(k,r-.28,.23),point(k,r-.28,depth),point(k+1,r-.28,depth),
                       point(k+1,r-.28,.23)],tuple(-v for v in n),'soffit')
        b.trim.panel([point(k,r,depth),point(k+1,r,depth),point(k+1,r-.28,depth),
                      point(k,r-.28,depth)],norm(0,0,1),'aluminium')
        if k%2==0:
            b.lamp.panel([point(k,r-.304,depth-.26),point(k+1,r-.304,depth-.26),
                          point(k+1,r-.304,depth-.52),point(k,r-.304,depth-.52)],
                         tuple(-v for v in n),'lamp')


def west_wing(b,w,top):
    # Blue glass wing, a deep shadow joint and the stepped masonry cap
    # beyond the rounded NW return. Separate reflective strips follow it.
    g = w.ground
    mid=top-16.68
    glass(b,w,396,g-.4,mid,band='steel',thick=.052,extent=.36)
    w.shelf(b.stone,'basalt',g-2.66,2.94,.425)
    if w.w>20:
        w.fins(b.trim,'steel',g+.02,mid,17,.065,.148)
        for k in (4,5,7,11,13):
            x=w.w*(k/17-.5)
            for j in (6,12):
                panel(b.trim,w.p,x,x+1.34,g+3.46*j,g+3.46*j+.48,.424,'coal')
        w.shelf(b.stone,'granite',g,1.19,.65)
    w.face(b.trim,'coal',mid,mid+4.99,.086)
    w.shelf(b.trim,'titanium',mid-.38,.42,.373)
    w.shelf(b.stone,'limestone',mid+4.88,.82,.651)
    w.face(b.glass,416,mid+5.7,top,.217,-416)
    for j in range(3):
        w.shelf(b.stone,'cream',mid+7.66+3.84*j,1.44,.601,.185)
    w.shelf(b.stone,'sand',top-1.192,1.31,.642)


def strip(b,w,low,cap,floors):
    pitch=(cap-low)/floors
    w.face(b.glass,38,low,cap,.19,-38)
    if w.w>5:
        w.fins(b.trim,'coal',low,cap,max(2,round(w.w/1.64)),.066,.111)
    for j in range(floors):
        y = low+j*pitch
        w.shelf(b.stone,'sand',y,pitch*.481,.374,.174)
        w.shelf(b.trim,'steel',y+pitch*.481,.073,.406,.162)
        if w.w>5:
            n=max(2,round(w.w/2.154))
            for k in range(1,n):
                x=w.w*(k/n-.5)
                panel(b.trim,w.p,x-.018,x+.018,y,y+pitch*.48,.383,'ash')


def gangnam(b,site):
    top = site['top']
    for i,w in walls(site):
        p = w.p
        if i<=8 or i in (15,16):
            west_wing(b,w,top)
            continue
        if i==9:
            w.face(b.stone,'granite',w.ground-2,top,.362)
            for j in range(19):
                w.shelf(b.trim,'coal',6.39+j*3.97,.44,.382)
            continue
        if i!=10:
            w.face(b.stone,'sand',w.ground-2,17.2,.086)
            if w.w>10:
                lobby_glass(b,w,w.ground,max(w.ground+4.55,9.32),1)
                glass(b,w,416,9.3,17.19)
            strip(b,w,17.11,top-6.82,16)
            w.face(b.glass,416,top-6.91,top,.196,-416)
            w.shelf(b.stone,'cream',top-1.133,1.24,.461)
            continue
        # Paired strips of masonry separated by the projecting mullion.
        strip(b,w,17.11,top-10.71,15)
        w.face(b.glass,416,top-10.81,top,.227,-416)
        w.shelf(b.stone,'sand',top-5.27,5.32,.412)
        b.stone.box(.07,16.86,.489,1.08,top-16.84,.619,'sand',p,wall=True)
        b.trim.box(.07,17,.837,.295,top-17,.091,'titanium',p,wall=True)
        for s in (-1,1):
            b.stone.box(s*1.8,top-10.87,.471,2.73,10.96,.334,'sand',p,wall=True)
            b.stone.box(s*5.49,top-.124,.227,10.54,.256,.669,'limestone',p)
            b.stone.box(s*10.535,17.08,.306,.371,top-17.03,.453,'cream',p,wall=True)
        title(b,p,38,top-6.28,.811,.742,x=-6.81,labels=LABELS)
        # Stone mezzanine with narrow brass-lined openings on the north.
        lobby_glass(b,w,w.ground,10.84,1)
        w.face(b.glass,419,10.8,17.29,.184,-419)
        w.shelf(b.stone,'cream',10.48,4.36,.535)
        for j in range(8):
            x=2.48*(j-3.5)
            panel(b.trim,p,x-.47,x+.47,11.91,13.92,.557,'basalt')
            panel(b.glass,p,x-.32,x+.32,12,13.85,.578,416,-416)
        for x in (-10.24,-4.06,10.24):
            b.stone.box(x,w.ground-.71,.411,1.07,11.24-w.ground,.967,'cream',p)
            b.trim.box(x,w.ground-.16,.448,1.18,.81,1.08,'granite',p)
        for x in (-6.06,-4.06,-2.06,1.94,3.94,5.94,7.94):
            b.trim.box(x,w.ground,.239,.116,10.52-w.ground,.153,'zinc',p,wall=True)
        b.entrance(p,5.87,w.ground+.39,1.67,count=2,steps=2,height=3.88,rim='nickel',foyer=True)
        arch(b,p,0,6.018,3.172,1.866)
        for x in (-3.036,3.036):
            b.trim.box(x,w.ground-.3,1.04,.284,6.352-w.ground,1.66,'nickel',p)
            b.trim.box(x,5.746,1.057,.476,.325,1.752,'aluminium',p)
            b.stone.box(x,w.ground-.16,1.046,.49,.917,1.722,'granite',p)
            b.lamp.box(x,w.ground+.81,1.863,.074,5.04-w.ground,.052,'lamp',p)
        for j in range(1,10):
            a = pi*j/10
            def segment(t,d):
                return p(2.884*cos(t),6.018+2.884*sin(t),d)
            b.trim.panel([segment(a-.009,.244),segment(a+.009,.244),
                          segment(a+.009,1.849),segment(a-.009,1.849)],
                         tuple(t-s for t,s in zip(p(-cos(a),-sin(a),0),p(0,0,0))),'nickel')
        b.trim.box(0,9.326,.879,5.228,1.03,1.573,'coal',p,wall=True)
        title(b,p,38,9.381,.912,1.694,labels=LABELS)


if __name__=='__main__':
    north_block('greits',PANES,LABELS,{38:gangnam,43:greits})
