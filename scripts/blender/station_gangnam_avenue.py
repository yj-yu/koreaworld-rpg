"""Gangnam-daero 406, 407, 408 and 411. The adjoining buildings stand in the
neighbouring streaming cell. See station_facades.md for sources."""
from math import sin
from pathlib import Path
from random import Random
import json
import subprocess
import sys

from PIL import ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_roofs import fan_tile, plant_room
from station_facades import Building, beam, gradient, mix, panel, region, scale
from station_storeys import fit_rooms, room_front
from station_gangnam_crossing import awning, lettering, lobby_doors, title, walls


LABELS = {322:'YBM강남센터',323:'글라스타워',407:'오퍼스407',411:'DS타워'}


def silver_glass(tex, lot, n, floors):
    """A street reflected across the whole facade. Each bay samples it at
    a small offset. Evening blinds break up the illuminated floor plates."""
    rng = Random(lot)
    d = ImageDraw.Draw(tex)
    ox = 512 if lot == 323 else 0
    # Window groups, adjacent faces of reflected towers, heights in rows.
    spans = [(0,3,11),(3,6,9),(6,11,8),(11,14,7),(14,17,13)]
    for j in range(n):
        left, right, height = next(span for span in spans if span[0]<=j<span[1])
        x, end = ox+4+504*j//n, ox+3+504*(j+1)//n
        pitch = end-x+1
        # Fresh vertical shifts on either side of a pressure plate.
        trans = .93+.062*sin(j*.6)+rng.uniform(-.045,.045)
        base = (97,127,147) if lot==323 else (107,140,141)
        gradient(d,(x,0,end,511),scale(base,trans),scale((196,214,218),trans))
        shift = round(511*(1-height/floors)+(j-left)*6.2+rng.uniform(-3,3))
        reflected = scale((42,63,76) if left in (0,6,14) else (91,108,113),trans)
        gradient(d,(x,shift,end,511),scale(reflected,1.4),reflected)
        # These short, sloping runs are the opposite building's slab edges.
        for k in range(0,570-shift,24):
            y = shift+k
            d.line((x,y,end,y+6),scale(reflected,1.65),3)
            for u in range(4,pitch,15):
                d.line((x+u,y,x+u,y+26),scale(reflected,1.39),1)
        for i in range(floors):
            y, last = 512*i//floors,512*(i+1)//floors-1
            if rng.random()<.32:
                bottom = y+rng.randint(4,max(5,last-y-4))
                d.rectangle((x+1,y+1,end,bottom),mix(tex.getpixel((x,y)),(198,201,187),.29))
                d.line((x,bottom,end,bottom),(102,113,124))
            d.line((x,y,end,y),(35,48,63),2)
            d.line((x,last-5,end,last-5),(79,95,111))
            d.line((x,last-2,end,last-2),(178,190,201))
            d.line((x,y+2,x,last),(49,68,78))
            if lot==323:
                d.line((x,(last+y)//2,end,(last+y)//2),(44,60,75))
        d.line((x+1,0,x+1,511),scale((156,174,183),trans))
    for i in range(floors):
        for j in range(n):
            x, end = ox+4+504*j//n, ox+3+504*(j+1)//n
            y, last = 520+240*i//floors,519+240*(i+1)//floors
            if j%4==0:
                rate = rng.choice([.03,.12,.41,.7,.84])
                tint = rng.choice([(244,221,183),(206,229,249),(244,242,216)])
            lit = rng.random()<rate
            light = scale(tint,rng.uniform(.52,.89)) if lit else (15,21,31)
            gradient(d,(x+1,y+1,end,last-2),light,scale(light,.29))
            if lit:
                d.line((x+4,y+3,end-4,y+3),tint)
                u = rng.randint(x+3,end-8)
                d.rectangle((u,last-5,u+7,last-2),scale(light,.18))
    region(lot,ox+4,0,504,512,.6)
    region(-lot,ox+4,520,504,240,.6)


def glass_tower(b,site):
    top, base = site['top'],site['top']-site['h']
    for i,w in walls(site):
        p,y = w.p,w.ground+4.24
        w.shelf(b.trim,'coal',y,.22,.36)
        w.shelf(b.trim,'nickel',top-.15,.26,.345)
        w.face(b.stone,'cream',y+.2,top-.13,.139)
        if i in (1,3):
            # The avenue has an uninterrupted mirror facade. A much narrower
            # rear window wall sits within glazed tile service cores.
            width = w.w if i==1 else w.w*.627
            panel(b.glass,p,-width/2,width/2,y+.24,top-.14,.215,323,-323)
            for j in range(18):
                b.trim.box(width*(j/17-.5),y,.226,.061,top-y,.124,'steel',p,
                           wall=True,ends=False)
            for j in range(1,18):
                b.trim.box(0,y+(top-y)*j/17-.13,.246,width,.097,.13,'steel',p,wall=True)
            if i==1:
                for u in (1.65,4.48):
                    b.trim.box(u,top-5.94,.339,2.63,5.85,.257,'grille',p,wall=True)
                    for j in range(12):
                        b.trim.box(u,top-5.64+.468*j,.49,2.63,.129,.127,'nickel',p,wall=True)
                # Solid podium lintel and a bank of doors either side of the
                # original address. Keep the shops and signage in the game.
                w.shelf(b.trim,'nickel',base+10.28,.52,.73)
                for j in range(5):
                    b.stone.box(w.w*(j/4-.5),y,.38,.41,base+10.36-y,.59,'limestone',p,wall=True)
                awning(b,w,8.06,2.14)
                lobby_doors(b,w,2)
            else:
                title(b,p,323,y+.84,1.027,.496,labels=LABELS)
                awning(b,w,9.85,3.42)
                lobby_doors(b,w,3)
        else:
            for j in range(17):
                y0 = base+6.15+(top-9.72-base)*j/17
                w.face(b.trim,'ash',y0-.88,y0-.805,.19)
                for u in (-.32,-.24,.19,.27):
                    a = w.w*u
                    uv = [(.46,j/17),(.513,j/17),(.513,(j+1)/17),(.46,(j+1)/17)]
                    panel(b.glass,p,a-.629,a+.629,y0,y0+1.91,.229,323,-323,uv)
                    b.trim.box(a,y0-.01,.251,1.32,.09,.18,'steel',p,wall=True)


def learning_center(b,site):
    top, base = site['top'],site['top']-site['h']
    eaves, sill = top-6.78,base+9.32
    for i,w in walls(site):
        p,y = w.p,w.ground+4.24
        w.shelf(b.trim,'nickel',top-.28,.425,.36)
        w.shelf(b.trim,'nickel',y,.154,.36)
        w.face(b.stone,'cream',y+.15,top-.27,.112)
        if i in (0,1,3):
            w.face(b.glass,322,sill,eaves,.195,-322)
            for j in range(4):
                x0 = w.w*(j/4-.5)
                room_front(b,p,x0,x0+w.w/4,y+.27,sill-.26,.21,1+(i+j)%2,j%2)
            w.fins(b.trim,'zinc',y+.18,sill,round(w.w/1.6),.11,.144)
            w.shelf(b.trim,'limestone',sill-.36,.5,.414)
            w.shelf(b.trim,'ash',eaves-.13,.34,.351)
            # Alternating notches are part of the spandrel, so the comb
            # teeth cast actual shadows through the stepped silhouette.
            n = 16 if i==1 else 22 if i==0 else 14
            width = w.w/n
            for k in range(11):
                h = sill+(eaves-sill)*k/11
                w.shelf(b.stone,'limestone',h,.876,.325)
                for j in range(n):
                    x = width*(j+.5)-w.w*.5
                    above = (j%2==0 or k==0)
                    b.stone.box(x,h+(.869 if above else -.768),.253,width-.018,.773,.145,
                                'limestone',p,wall=True)
            w.fins(b.trim,'steel',sill,eaves,n,.05,.104)
            w.face(b.trim,'grille',top-6.52,top-4.15,.191)
            w.fins(b.trim,'soffit',top-6.67,top-4.06,n,.171,.22)
            for k in range(1,4):
                w.shelf(b.trim,'ash',top-4.12+k*.955,.045,.179)
            if i==1:
                for u in (-.495,-.264,.246,.498):
                    b.stone.box(u*w.w,y+.02,.418,.714,sill-y,.78,'limestone',p,wall=True)
                awning(b,w,10.9,2.02)
                title(b,p,322,sill-1.55,1.14,.549,labels=LABELS)
                lobby_doors(b,w,3)
        else:
            panel(b.glass,p,-w.w*.32,w.w*.32,y+.38,eaves,.19,322,-322)
            for j in range(1,12):
                w.shelf(b.stone,'ash',y+j*(eaves-y)/12,.61,.32)
            w.fins(b.trim,'nickel',y,eaves,20,.097,.153)


def western_pair(b,site,lot):
    """Opus faces the intersection. DS sits one doorway further back.
    The curtain walls sample different sections of the reflected avenue."""
    opus = lot==407
    top = site['top']
    base = top-site['h']
    podium, cornice = base+20.88, top-4.42
    low, high = base+34.76, base+60.22
    rows = 11 if opus else 12
    street = 3 if opus else 7
    for i,w in walls(site):
        y, p = w.ground+4.26,w.p
        face = street==i
        turn = i in ((0,2) if opus else (0,6))
        w.shelf(b.trim,'steel',y,.175,.39)
        w.shelf(b.trim,'nickel' if opus else 'steel',top-.32,.456,.45)
        w.face(b.stone,'coal',y+.16,top-.27,.122)
        if w.w<3.1:
            continue
        bays = 16 if face else max(3,round(w.w/1.39))
        if not (face or turn):
            # A split in the opaque service core lights the inner stairs.
            for j in range(rows):
                h = (cornice-podium)/rows
                y0 = podium+j*h
                panel(b.glass,p,-w.w*.298,w.w*.298,y0+.57,y0+h-.76,.236,323,-323,
                      [(.04,j/17),(.34,j/17),(.34,(j+1)/17),(.04,(j+1)/17)])
                w.shelf(b.trim,'zinc',y0,.152,.32)
            w.face(b.trim,'grille',y+.68,podium-.85,.217)
            w.fins(b.trim,'steel',y+.68,podium-.85,bays,.32,.228)
            continue
        # The podium has three double-height displays, dark fascias and
        # a separate deep portal wrapping the lower ground-floor doors.
        for row in range(3):
            l = y+(podium-y)*row/3
            h = (podium-y)/3
            for j in range(3):
                x0 = w.w*(j/3-.5)
                variant = (2,1,1,0,2,1)[(j+2*row+i+int(opus))%6]
                room_front(b,p,x0,x0+w.w/3,l+.16,l+h-.84,.208,variant,(j+row)%2)
                b.trim.box(x0,l+.14,.238,.146,h-.14,.128,'zinc',p,wall=True)
            if face:
                b.trim.box(0,l+.21,.338,w.w-.33,.091,.362,'nickel',p,wall=True)
                for u in range(3):
                    b.lamp.box(w.w*((u+.5)/3-.5),l+h-1.11,.227,2.47,.025,.036,'lamp',p,wall=True)
            w.shelf(b.trim,'dark',l+h-.87,.969,.359)
            w.shelf(b.trim,'zinc',l+h-.94,.087,.448)
            w.face(b.trim,'steel',l+h-1.66,l+h-1.57,.236)
        w.fins(b.trim,'coal',y,podium,bays,.095,.206,True)
        w.shelf(b.trim,'steel',podium,.36,.572)
        # A band of eleven (twelve on DS) high floors behind the fins.
        # Mullions follow the glazing reflected in the texture, even on
        # the flank where the number of glass panes changes.
        for j in range(rows):
            y0,y1 = [podium+(cornice-podium)*t/rows for t in (j,j+1)]
            v = (j+(5 if opus else 2))/17
            u1,u2 = (1,1-min(bays,17)/17) if opus else (0,min(bays,17)/17)
            w.face(b.glass,323,y0,y1,.204,-323,v,v+1/17,u1,u2)
            w.shelf(b.trim,'steel',y0,.152,.337,.18)
            if not opus:
                w.face(b.trim,'coal',y0+.23,y0+.86,.239)
                if face:
                    # Slender, staggered nickel accents on dark blind panels.
                    for k in range(j%2,8,2):
                        b.trim.box(w.w*((k+.5)/8-.5),y0+.27,.28,w.w/8-.17,.076,.118,
                                   'nickel',p,wall=True)
        w.fins(b.trim,'steel' if opus else 'coal',podium,cornice,bays,.082,.17,True)
        w.face(b.trim,'grille',cornice,top-.31,.264)
        w.fins(b.trim,'aluminium' if opus else 'zinc',cornice,top-.31,bays,.176,.316,True)
        for j in range(3):
            w.shelf(b.trim,'nickel' if opus else 'steel',cornice+.155+j*1.36,.102,.406)
        if opus:
            if face:
                # Wide square brise-soleil, set forward of the glass.
                # The narrow oblique web behind each upright is visible
                # from the turn into the side street.
                for j in range(9):
                    u = w.w*(j/8-.5)
                    b.trim.box(u,low,.514,.221,high-low,.711,'aluminium',p,wall=True)
                    if j<8:
                        for n in range(5):
                            y0 = low+(high-low)*n/5
                            beam(b.trim,p,u+.079,y0,u+.696,y0+(high-low)/5,.467,.088,.259,'nickel')
                for j in range(6):
                    w.shelf(b.trim,'aluminium',low+(high-low)*j/5-.17,.298,.907)
                    w.shelf(b.trim,'steel',low+(high-low)*j/5-.251,.08,.81)
                w.shelf(b.trim,'dark',high+.15,1.64,.548)
                w.shelf(b.trim,'aluminium',high+1.76,.28,.837)
            w.fins(b.trim,'aluminium',high+2.04,top-.25,bays,.159,.486,True)
            for j in range(1,10):
                w.shelf(b.trim,'nickel',high+2+(cornice-high-2)*j/9,.086,.476)
            w.shelf(b.trim,'porcelain',top-.74,.57,.832)
        else:
            for u in (-.497,-.479,.479,.497):
                b.trim.box(w.w*u,y,.374,.149,top-.17-y,.493,'zinc',p,wall=True)
            for j in range(1,5):
                w.shelf(b.trim,'coal',y+j*(top-y)/5,.303,.498)
        if face:
            portal = 9.42 if opus else 7.21
            for u in (-portal/2,portal/2):
                b.trim.box(u,w.ground,.42,.443,y+1.36-w.ground,.874,'dark',p)
            b.trim.box(0,y+.12,.393,portal+.44,1.29,.89,'coal',p)
            awning(b,w,portal,2.6 if opus else 2.17,'steel')
            title(b,p,lot,y+.31,.92,.886,labels=LABELS)
            lobby_doors(b,w,3 if opus else 2)


if __name__ == '__main__':
    lots = json.loads(subprocess.check_output(['node','scripts/fit-gangnam-crossing.mjs','--plan']))
    row = Building('gangnam-avenue',light=1.04)
    fan_tile(row.tex)
    lettering(row.tex,LABELS)
    fit_rooms(row.tex,extended=True)
    tile = ImageDraw.Draw(row.tex)
    tile.rectangle((512,822,767,925),(213,211,201))
    for x in range(513,767,12):
        tile.line((x,822,x,925),(174,173,169))
    for y in range(822,926,6):
        tile.line((512,y,767,y),(190,189,184))
    region('cream',512,822,256,104)
    silver_glass(row.tex,322,16,11)
    silver_glass(row.tex,323,17,17)
    glass_tower(row,lots['323'])
    learning_center(row,lots['322'])
    for lot in (407,411):
        western_pair(row,lots[str(lot)],lot)
    for index,label in LABELS.items():
        info = lots[str(index)]
        plant_room(row,info,index)
        row.hosts.append((label,info['ring'],min(info['street'])-1.2,info['top']))
    row.export()
