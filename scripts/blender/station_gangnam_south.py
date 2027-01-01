"""Both sides of Gangnam-daero, numbers 373 to 378. See station_facades.md."""
from pathlib import Path
import json
import os
import subprocess
import sys

from PIL import ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_roofs import fan_tile, plant_room
from station_facades import Building, panel, region
from station_storeys import fit_rooms, room_front
from station_gangnam_crossing import (GLASS, awning, details, lettering, lobby_doors,
                                      title, walls, windows)


LABELS = {33:'서초현대타워아파트',85:'홍우빌딩',106:'강남8258빌딩',108:'준빌딩',110:'케이스퀘어 강남2'}
PANES = {
    33: ((33,94,91), (89,148,142), 21, 14, 1),
    85: ((66,102,135), (127,165,188), 15, 17, 1),
    106: ((55,91,119), (141,163,181), 12, 12, 1),
    108: ((99,139,151), (165,191,199), 10, 14, 1),
    110: ((46,82,111), (124,159,180), 16, 16, 1),
}
GLASS.update(PANES)


def street_texture(sheet):
    for k,lot in enumerate(PANES):
        windows(sheet,k,lot)
    details(sheet)
    lettering(sheet,LABELS)
    fit_rooms(sheet,extended=True,south=True)
    # A raised inscription, set vertically into the granite service pier.
    face = ImageFont.truetype(os.getenv('STATION_FONT','NotoSansKR-VF.ttf'),42)
    d = ImageDraw.Draw(sheet)
    d.rectangle((744,0,805,519),(202,185,162))
    for j,char in enumerate(LABELS[33]):
        y = 39+54*j
        d.text((776,y+2),char,font=face,anchor='mm',fill=(234,226,201))
        d.text((774,y),char,font=face,anchor='mm',fill=(56,61,56))
    region('vertical',744,6,62,492)
    d.rectangle((814,0,941,508),(202,185,162))
    for x in range(814,942,16):
        d.line((x,0,x,509),(191,173,151))
    for y in range(0,509,9):
        d.line((814,y,941,y),(173,159,144))
        d.line((814,y+1,941,y+1),(222,205,187))
    region('buff',814,0,128,509)


def shop_level(b,w,y,top,bays,metal='steel',levels=2):
    """Raised retail glass above the original shop, with continuous fascias."""
    for j in range(levels):
        start,end = [y+(top-y)*k/levels for k in (j,j+1)]
        n = max(1,round(w.w/6))
        for k in range(n):
            x = w.w*(k/n-.5)
            variant = (3,1,2,0,1,3,1)[(k+j*3+round(w.w))%7]
            room_front(b,w.p,x,x+w.w/n,start+.07,end-.3,.203,variant,(k+j)%2)
            b.trim.box(x,start,.251,.115,end-start,.148,metal,w.p,wall=True)
            b.trim.box(x+w.w/(2*n),start+.126,.222,w.w/n,.185,.155,'zinc',w.p,wall=True)
        w.shelf(b.trim,metal,end-.381,.436,.384)
        w.face(b.trim,'nickel',end-1.11,end-1.024,.224)
    w.fins(b.trim,metal,y,top,bays,.101,.159,True)
    w.shelf(b.trim,metal,y-.07,.17,.387)


def hyundai(b,site):
    top, base = site['top'],site['top']-site['h']
    start, cap = base+12.94,top-3.38
    for i,w in walls(site):
        p, y = w.p,w.ground+4.26
        w.face(b.stone,'buff',y,top,.127)
        w.shelf(b.trim,'soffit',top-.26,.362,.374)
        w.shelf(b.trim,'ash',start-.345,.484,.459)
        if w.w<3.19:
            continue
        if i in (2,5,6,7,9,14):
            front = i==2
            banks = [(-11.32,-2.22,5),(2.61,7.32,3),(8.02,11.29,2)] if front else [
                (-w.w*.358,w.w*.315,max(2,round(w.w*.36)))]
            pitch = (cap-start)/21
            # Narrow green punched lights. Keep each apartment's blinds
            # in the same pane and use the sill to hide the slab line.
            for k,(l,r,n) in enumerate(banks):
                a = [0,6/14,11/14][k]
                u = a+n/14
                for j in range(21):
                    y0 = start+j*pitch
                    v = (j+.117)/21
                    panel(b.glass,p,l,r,y0+.86,y0+pitch-.71,.191,33,-33,
                          [(a,v),(u,v),(u,v+.036),(a,v+.036)])
                    b.trim.box((l+r)*.5,y0+.723,.224,r-l+.23,.147,.256,'soffit',p,wall=True)
                    b.trim.box((l+r)*.5,y0+1.42,.206,r-l,.085,.072,'steel',p,wall=True)
                    for col in range(1,n):
                        b.trim.box(l+(r-l)*col/n,y0+.86,.22,.073,pitch-1.57,.12,
                                   'steel',p,wall=True,ends=False)
                for x in (l,r):
                    b.stone.box(x,start,.256,.26,cap-start,.295,'cream',p,wall=True)
            w.shelf(b.trim,'soffit',cap,.354,.41)
            if front:
                b.stone.box(.171,start,.341,4.19,top-.21-start,.589,'buff',p,wall=True)
                panel(b.stone,p,-.978,1.323,top-24.98,top-6.12,.653,'vertical')
                shop_level(b,w,y,start,16,'nickel')
                for u in (-11.97,-6.86,-2,2.39,7.66,12.01):
                    b.stone.box(u,y,.419,.503,start-y,.623,'cream',p,wall=True)
                w.shelf(b.stone,'cream',start-1.33,.997,.645)
                awning(b,w,8.83,2.33,'soffit')
                lobby_doors(b,w,2)
            else:
                w.face(b.trim,'grille',base+6.63,start-2.11,.18)
                w.fins(b.trim,'soffit',base+6.49,start-2.02,round(w.w*.57),.198,.219,True)
        elif i in (4,11):
            w.face(b.glass,33,start,cap,.207,-33,a=.21,b=.371)
            for j in range(21):
                w.shelf(b.stone,'cream',start+j*(cap-start)/21,1.237,.37)


def hongwoo(b,site):
    top, base = site['top'],site['top']-site['h']
    cap, podium = top-2.63,base+14.53
    for i,w in walls(site):
        p, y = w.p,w.ground+4.31
        w.shelf(b.trim,'aluminium',top-.252,.32,.386)
        w.shelf(b.trim,'steel',podium-.34,.454,.539)
        if i==1:
            w.face(b.stone,'terracotta',y,top-.21,.14)
            panel(b.glass,p,-3,3,podium,cap,.195,85,-85)
            for n in range(15):
                b.stone.box(0,podium+n*(cap-podium)/15,.246,6.11,.79,.276,'terracotta',p,wall=True)
            w.face(b.trim,'grille',y+.73,podium-1,.22)
            continue
        shop_level(b,w,y,podium,14,'nickel')
        w.face(b.glass,85,podium,cap,.21,-85)
        w.fins(b.trim,'steel',podium,cap,17,.061,.122,True)
        for j in range(30):
            height = podium+(cap-podium)*j/30
            major = j%2==0
            w.shelf(b.trim,'aluminium' if major else 'nickel',height,
                    .152 if major else .078,.53 if major else .386,.182)
            if major:
                w.face(b.trim,'steel',height+.161,height+.53,.227)
        w.face(b.trim,'grille',cap,top-.244,.217)
        w.fins(b.trim,'aluminium',cap,top-.231,17,.125,.232,True)
        for j in range(5):
            w.shelf(b.trim,'nickel',cap+.03+j*.47,.12,.404)
        if i==3:
            for x in (-11.93,-6.25,6.25,11.93):
                b.stone.box(x,y,.457,.463,podium-y,.646,'ash',p,wall=True)
            awning(b,w,12.8,2.54,'steel')
            title(b,p,85,cap+.37,1.32,.556,labels=LABELS)
            lobby_doors(b,w,3)
        else:
            b.stone.box(w.w*(.396 if i==0 else -.396),y,.42,w.w*.205,
                        top-y,.68,'terracotta',p,wall=True)


def jun(b,site):
    top,base = site['top'],site['top']-site['h']
    cap,band = top-1.72,base+15.7
    for i,w in walls(site):
        p, y = w.p,w.ground+4.25
        w.face(b.stone,'cream',y,top,.124)
        w.shelf(b.trim,'aluminium',top-.21,.289,.463)
        if i==3:
            panel(b.glass,p,-4.28,4.28,y+3.94,cap,.193,108,-108)
            for j in range(10):
                w.shelf(b.stone,'ash',y+3.94+(cap-y-3.94)*j/10,1.03,.29)
            continue
        shop_level(b,w,y,band,12,'nickel',3)
        w.face(b.glass,108,band,cap,.213,-108)
        w.fins(b.trim,'aluminium',band,cap,14,.072,.141,True)
        for n in range(10):
            h = band+(cap-band)*n/10
            w.shelf(b.trim,'porcelain',h-.12,.234,.428)
            w.shelf(b.trim,'nickel',h+.14,.164,.396)
            w.face(b.trim,'steel',h+.395,h+.766,.228)
            w.face(b.trim,'steel',h+1.73,h+1.815,.224)
        w.shelf(b.trim,'porcelain',cap,.326,.512)
        if i==1:
            for j in range(3):
                h = y+(band-y)*(j+1)/3
                b.trim.box(-2.26,h-.845,.412,12.02,.868,.35,'aluminium',p,wall=True)
                b.trim.box(-2.26,h-.852,.614,12.04,.081,.128,'steel',p,wall=True)
            # The offset pale glass shaft steps forward above the base.
            b.trim.box(5.61,band-.82,.507,4.35,cap-band+1.01,.443,'pewter',p,wall=True)
            panel(b.glass,p,3.61,7.61,band-.74,cap+.14,.743,108,-108,
                  [(.07,0),(.286,0),(.286,1),(.07,1)])
            for u in (3.55,4.92,6.29,7.66):
                b.trim.box(u,band-.83,.747,.126,cap-band+1.12,.173,'porcelain',p,wall=True)
            for j in range(10):
                b.trim.box(5.61,band-.28+j*(cap-band)/10,.753,4.15,.256,.185,'aluminium',p,wall=True)
            title(b,p,108,cap+.39,.916,.477,-1.89,LABELS)
            lobby_doors(b,w,2)
            awning(b,w,7.6,1.86)


def plate(b,site):
    """Close the overhang, including the L-shaped return at number 376.
    Both horizontal faces use the same corners as the upper collider."""
    upper = site['upper']
    q,low,top = upper['ring'],upper['low'],site['top']
    if len(q)==6:
        rectangles = [(q[0],q[4]),(q[2],(q[3][0],q[0][1]))]
    else:
        rectangles = [(q[0],q[2])]
    for (x,z),(r,f) in rectangles:
        b.trim.box((x+r)/2,low,(z+f)/2,r-x,.28,f-z,'soffit')
        b.trim.box((x+r)/2,top-.236,(z+f)/2,r-x,.25,f-z,'paving')
        # Metal returns and soffit seams are visible from the side alley.
        for j in range(1,round((r-x)/1.42)):
            b.trim.box(x+j*1.42,low-.025,(z+f)/2,.033,.05,f-z,'zinc')
    return walls({**upper,'street':[low]*len(q)})


def building_8258(b,site):
    top, podium = site['top'],site['upper']['low']
    for i,w in walls(site):
        y = w.ground+4.23
        shop_level(b,w,y,podium,8,'nickel')
        if i==1:
            awning(b,w,8.4,2.12)
            lobby_doors(b,w,2)
    cap = top-2.69
    for i,w in plate(b,site):
        p = w.p
        w.shelf(b.trim,'zinc',podium,.34,.568)
        w.shelf(b.trim,'aluminium',top-.31,.404,.466)
        w.face(b.stone,'pewter',cap,top-.31,.159)
        if i in (1,2):
            w.face(b.trim,'pewter',podium+.27,cap,.165)
            panel(b.glass,p,-2.2,2.2,podium+2,cap,.207,106,-106,
                  [(.25,0),(.5,0),(.5,1),(.25,1)])
            for j in range(12):
                w.shelf(b.trim,'nickel',podium+(cap-podium)*j/12,.437,.39)
            continue
        w.face(b.glass,106,podium+.264,cap,.21,-106)
        w.fins(b.trim,'nickel',podium+.26,cap,12,.071,.149,True)
        for j in range(12):
            h = podium+(cap-podium)*j/12
            w.shelf(b.trim,'aluminium',h,.259,.451)
            w.face(b.trim,'steel',h+.26,h+.937,.227)
            w.shelf(b.trim,'zinc',h+.957,.13,.366)
            w.face(b.trim,'steel',h+2.164,h+2.239,.223)
        w.shelf(b.trim,'nickel',cap,.217,.539)
        if i==5:
            for x,width in [(-6.51,2.18),(6.984,1.17)]:
                b.trim.box(x,podium,.428,width,top-podium,.73,'aluminium',p,wall=True)
                b.trim.box(x,podium,.798,.063,top-podium,.069,'nickel',p,wall=True)
            grille = podium+(cap-podium)*.25
            for j in range(7):
                x = -5.54+j*1.987
                b.trim.box(x,grille,.448,.149,cap-grille,.451,'porcelain',p,wall=True)
            for j in range(10):
                y = grille+(cap-grille)*j/9
                b.trim.box(.435,y,.441,12.18,.146,.493,'porcelain',p,wall=True)
            for j in (1,3):
                y = podium+(cap-podium)*j/12
                b.trim.box(0,y-.27,.553,14.6,.63,.39,'aluminium',p,wall=True)
            title(b,p,106,cap+.538,1.38,.564,labels=LABELS)
        elif i==3:
            w.face(b.trim,'grille',cap+.27,top-.36,.212)
            w.fins(b.trim,'zinc',cap+.26,top-.36,13,.219,.31)


def k_square(b,site):
    top, edge = site['top'],site['upper']['low']
    for i,w in walls(site):
        y = w.ground+4.27
        if w.w>3.09:
            shop_level(b,w,y,edge,max(3,round(w.w/1.62)),'coal')
            if i==4:
                lobby_doors(b,w,3)
                awning(b,w,10.16,2.46,'steel')
                title(b,w.p,110,y+.59,1.06,.505,labels=LABELS)
        else:
            # The corner turns twice at the recessed entrance. Keep the
            # glazing continuous even on the narrow angled reveals.
            for j in range(2):
                lo = y+(edge-y)*j/2
                hi = lo+(edge-y)/2
                w.face(b.glass,'shop2',lo,hi-.32,.202,'inside2',a=i%2*.5,b=i%2*.5+.46)
                w.shelf(b.trim,'coal',hi-.33,.407,.384)
            w.fins(b.trim,'nickel',y,edge,2,.098,.155,True)
        if i in (0,2,3,4):
            for x in (-w.w/2+.24,w.w/2-.24):
                b.trim.box(x,w.ground,.138,.269,2.58,.385,'steel',w.p,wall=True)
            w.shelf(b.trim,'coal',w.ground+2.52,.149,.281)
        if i==4:
            for side in (-1,1):
                a,c = sorted((side*3.74,side*(w.w/2-.29)))
                room_front(b,w.p,a,c,w.ground+.085,w.ground+2.52,.063,2 if side<0 else 1)
                b.trim.box((a+c)/2,w.ground,.133,c-a,.119,.284,'zinc',w.p,wall=True)
                for u in (a,(a+c)/2,c):
                    b.trim.box(u,w.ground,.129,.085,2.59,.213,'steel',w.p,wall=True)
    # Recessed aluminium soffit over the forecourt. Light falls in strips
    # along the edge of the suspended floors at the car entrance.
    for j in range(9):
        x = 31.18+2.93*j
        for z in (30.41,31.97):
            b.trim.box(x,edge-.088,z,1.53,.096,.228,'steel')
            b.lamp.box(x,edge-.111,z,1.284,.027,.093,'lamp')
    sill,cap = edge+6.08,top-4.64
    for i,w in plate(b,site):
        p = w.p
        w.shelf(b.trim,'coal',edge,.675,.526)
        shop_level(b,w,edge+.692,sill,16,'coal',1)
        w.shelf(b.trim,'dark',sill-.744,.814,.58)
        w.face(b.glass,110,sill,cap,.209,-110)
        for j in range(16):
            h = sill+(cap-sill)*j/16
            w.shelf(b.trim,'coal',h,.173,.359)
            w.face(b.trim,'steel',h+.185,h+.65,.225)
            w.face(b.trim,'coal',h+.682,h+.776,.228)
            w.face(b.trim,'steel',h+1.53,h+1.59,.222)
        w.fins(b.trim,'coal',edge+.56,cap,16,.121,.322,True)
        for j in (0,4,8,12,16):
            x = w.w*(j/16-.5)
            b.trim.box(x,sill-.45,.417,.144,cap-sill+.5,.524,'dark',p,wall=True)
            b.trim.box(x+.144,sill-.45,.418,.075,cap-sill+.5,.46,'steel',p,wall=True)
        w.face(b.trim,'grille',cap,top-.11,.173)
        w.shelf(b.trim,'dark',cap-.15,.37,.674)
        w.shelf(b.trim,'steel',top-.29,.326,.53)
        w.fins(b.trim,'coal',cap,top-.21,16,.165,.296,True)
        for j in range(4):
            w.shelf(b.trim,'zinc',cap+.57+j*.95,.095,.356)
        if i==3:
            for j in (0,4,8,12,16):
                x = w.w*(j/16-.5)
                b.trim.box(x,edge,.383,.315,sill-edge,.612,'coal',p,wall=True)


if __name__ == '__main__':
    lots = json.loads(subprocess.check_output(['node','scripts/fit-gangnam-crossing.mjs','--plan']))
    row = Building('gangnam-south',light=1.01)
    fan_tile(row.tex)
    street_texture(row.tex)
    for index,build in [(33,hyundai),(85,hongwoo),(108,jun),(106,building_8258),(110,k_square)]:
        site = lots[str(index)]
        build(row,site)
        plant_room(row,site,index)
        row.hosts.append((LABELS[index],site['ring'],min(site['street'])-1.2,site['top']))
    row.export()
