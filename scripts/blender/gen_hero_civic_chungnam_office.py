"""Chungnam provincial office, Naepo: the two faces along Baekje Mall.

The existing folded roofs and lettering remain in naepo.mjs. Units are metres,
+Y is up and +Z is south. Each side is built in its own frame with the street
in -Z. The rounded returns, screens and balcony follow the architect's photos
(pp. 26-34 in the source cited in the contribution). The openings and their
dimensions are estimates. Output is a pair of Blender meshes for one draw.
"""
from contextlib import contextmanager
import json
from math import atan2, cos, hypot, pi, sin, tan
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, tint  # noqa: E402

k = Kit('Naepo', seed=2013)
box, face = k.box, k.face
silver, rim, shade = 'c2cacd', 'e1e1d9', '626c71'
bronze, steel, mullion = '998f81', '8a9b9f', '2a3941'
stone, guide, lamp = 'cfcabc', 'd3a743', 'fff3c3'
walls, floors = [], []


@contextmanager
def close():
    """Use the second Blender mesh for details which disappear at a distance."""
    base, k.matte = k.matte, k.lamp
    try:
        yield
    finally:
        k.matte = base


def world(u, d):
    x, z, _ = k.world((u, 0, -d))
    return [round(x, 6), round(-z, 6)]


def panel(a, b, y0, y1, d, colour, top=None):
    face([(a,y0,-d), (a,y1,-d), (b,y1,-d), (b,y0,-d)],
         [colour, top or colour, top or colour, colour])


def level(a, b, d0, d1, y, colour, up=True):
    face([(a,y,-d0), (a,y,-d1), (b,y,-d1), (b,y,-d0)],
         colour, (0, 1 if up else -1, 0))


def tray(a, b, angle, height, post_x, out):
    """Roll the fascia over into the reveals. Join the two mitres exactly."""
    def limits(d):
        return (a if a else angle*d, b if b else angle*d)

    def quad(v0, h0, v1, h1, col):
        l, r = limits(v0)
        x, y = limits(v1)
        face([(l,h0,-v0), (x,h1,-v1), (y,h1,-v1), (r,h0,-v0)], col)

    # Round under the projecting lip. Top and bottom terminate on the glass.
    stations = [(0,4.56, '62675f'), (out-.84,4.56,'777e7c'),
                (out-.41,4.65,'92999a'), (out-.13,4.84,'a3adb1'),
                (out,5.13,'c5caca'), (out,5.29,rim), (out-.16,5.35,'c4c1b7'), (0,5.35,'c4c1b7')]
    for (d0,y0,_), (d1,y1,col) in zip(stations,stations[1:]):
        quad(d0,y0,d1,y1,col)
    # The soffit rolls up at the roof line.
    e = height
    top = [(0,e-1.76,'626768'), (out-.38,e-1.76,'737c7c'),
           (out-.09,e-1.68,'9fa8ab'), (out,e-1.47,'c4c7c4'),
           (out,e-.68,rim), (out-.14,e-.33,'d3d6d1'),
           (out-.46,e-.08,'c1c6c4'), (0,e+.015,'cbcfcf')]
    for (d0,y0,_), (d1,y1,col) in zip(top,top[1:]):
        quad(d0,y0,d1,y1,col)
    # The outer reveal wraps around a softer inner corner at each end.
    u = a or b
    sign = 1 if a else -1
    p = [(u,5.32), (u, e-1.47), (u+sign*.19,e-.72),
         (u+sign*.73,e-.18), (u+sign*1.46,e), (u+sign*2.63,e),
         (u+sign*2.63,e-1.76), (u+sign*1.87,e-1.97),
         (u+sign*1.31,e-2.62), (u+sign*1.18,e-3.42), (u+sign*1.18,5.32)]
    # End panels of the lip and hollow metal upright.
    for outline in (stations,top):
        face([(u,y,-d) for d,y,_ in outline], silver, (-sign,0,0))
    for i in range(1,5):
        x,y = p[i]; r,h = p[-i-1]
        v,w = p[i+1]; m,n = p[-i-2]
        face([(x,y,-out-.035), (v,w,-out-.035), (m,n,-out-.035), (r,h,-out-.035)],
             tint(silver,1-.026*i), (0,0,-1))
    box(min(u,u+sign*1.18),max(u,u+sign*1.18),5.32,e-3.42,-out-.032,.11,silver,'btn')
    # The edge of the panel returns above the balcony at each end.
    for (ua,ya),(ub,yb) in list(zip(p,p[1:]))[6:9]:
        face([(ua,ya,-out),(ub,yb,-out),(ub,yb,-.04),(ua,ya,-.04)],
             '949c9e',(sign,-1,0))
    with close():
        for j in range(9):
            y = 5.43+2.21*j
            l,r = sorted((u,u+sign*1.18))
            panel(l,r,y,y+.047,out+.064,'818b90')
            face([(u+sign*1.218,y,-.05),(u+sign*1.218,y,-out),
                  (u+sign*1.218,y+.048,-out),(u+sign*1.218,y+.048,-.05)],
                 '7c8483',(sign,0,0))
    # Glass handrail above the shade and recessed laminated-metal guard.
    quad(out-.56,5.35,out-.56,6.29,'709297')
    quad(out-.56,6.29,out-.56,6.39,rim)
    quad(out-.71,5.35,out-.71,5.48,'526167')
    right = limits(out)
    walls.append({'pts':[world(a,0),world(b,0),world(right[1],out),world(right[0],out)],
                  'low':4.55,'h':6.4})
    for x in post_x:
        d = out-1.05
        k.post(x,-d,.527,-7.5,4.57,'9da4a2',n=12,cap=False)
        k.post(x,-d,.639,5.34,e-1.72,silver,n=12,cap=False)
        X,Z = world(x,d)
        walls.append([X-.53,X+.53,Z-.53,Z+.53,4.57])
        walls.append([X-.64,X+.64,Z-.64,Z+.64,e-1.72,0,5.34])
        with close():
            k.post(x,-d,.551,4.27,4.5,shade,n=10,cap=False)
            k.post(x,-d,.671,5.36,5.52,shade,n=10,cap=False)
            for y in (10.62,16.08,21.54):
                k.post(x,-d,.662,y,y+.056,'657376',n=10,cap=False)
    with close():
        for i in range(1,round((b-a)/2.6)):
            x = a+2.6*i
            if x < b-.19:
                panel(x-.048,x+.048,5.37,6.32,out-.5,'415960')
                level(x-.061,x+.061,out-.67,out-.37,6.26,'717b7d')
        # Round the outer nosing of the handrail and outline the soffit.
        quad(out-.64,6.34,out-.585,6.43,'e8e5d9')
        quad(out-.61,6.28,out-.633,6.33,'46565c')
        quad(1.36,4.53,1.43,4.53,steel)
        quad(3.11,4.53,3.19,4.53,steel)
        for j in range(1,round((b-a)/2.04)):
            x = a+2.04*j
            level(x-.022,x+.022,.15,out-.9,4.517,'555959',False)
        for j in range(1,round((b-a)/4.3)):
            x = a+4.3*j
            for d in (1.25,3.36):
                level(x-.32,x+.32,d-.145,d+.145,4.501,'344044',False)
                level(x-.245,x+.245,d-.087,d+.087,4.462,lamp,False)


def skin(a, b, door):
    # A reflective spandrel strip between each band of occupied rooms.
    n = round((b-a)/3.09)
    for j in range(n):
        x = a+(b-a)*j/n
        r = a+(b-a)*(j+1)/n
        t = k.rng.uniform(.88,1.09)
        if j%7 == 1:
            t *= .76
        panel(x,r,-15,4.57,0,tint('355260',t),tint('202a32',t))
        for i in range(6):
            h = 5.34+i*3.66
            panel(x,r,h,h+3.66,0,tint('527678',t*(.87+.04*i)),tint('243842',t))
            if k.rng.random() < .23:
                panel(x+.085,r-.085,h+.37,h+2.88,.058,'607773','879c97')
        with close():
            if j:
                panel(x-.07,x+.07,.06,4.51,.071,mullion)
                panel(x-.07,x+.07,5.38,27.24,.105,mullion)
            panel((x+r)/2-.036,(x+r)/2+.036,5.38,27.24,.093,'374851')
    panel(a,b,-.37,.22,.086,'727977')
    panel(a,b,3.3,3.47,.092,'343d3d')
    panel(a,b,4.18,4.51,.067,'151f25')
    for i in range(6):
        y = 8.36+i*3.66
        panel(a,b,y,y+.588,.084,'2b3941')
        with close():
            panel(a,b,y-.098,y,.103,'132632')
            panel(a,b,y-1.62,y-1.564,.159,'40525a')
    # Curtain-wall entrance. Silver header, glass sliders, kickplates and pulls.
    walls.append({'pts':[world(door+x,d) for x,d in
                         ((-6.51,-.03),(6.51,-.03),(6.51,.36),(-6.51,.36))], 'h':4.56})
    panel(door-6.32,door+6.32,.05,4.45,.102,'151f27')
    for j in range(-3,3):
        x = door+2.04*j
        panel(x+.05,x+1.99,.18,3.08,.168,'263b49','718d93')
        panel(x+.05,x+1.99,3.38,4.19,.168,'637e83','355567')
        with close():
            # Light from the transom ends at the sash. Shallow darker
            # details below the eye line suggest the floor inside.
            panel(x+.3,x+1.79,2.74,2.81,.202,'fff4c5')
            panel(x+.092,x+1.943,.416,.652,.197,'435262','354653')
            panel(x+.29,x+.394,1.31,2.68,.198,'596d71','aabcb9')
            panel(x+.484,x+1.89,2.29,2.535,.193,'6c8286','647c7e')
            panel(x+.087,x+1.944,1.268,1.309,.197,'304048')
            panel(x+.08,x+1.96,.22,.368,.204,steel)
            panel(x+.07,x+1.96,1.16,1.232,.206,'e1dfc9')
            if j in (-2,-1,0,1):
                u = x+(.31 if j%2 else 1.73)
                box(u-.038,u+.038,.76,1.52,-.294,-.229,rim,'n')
                for y in (.857,1.413):
                    level(u-.04,u+.04,.18,.277,y,'74746e')
    for j in range(-3,4):
        x = door+2.04*j
        box(x-.062,x+.062,.076,4.26,-.244,-.11,steel,'ntb')
    for y0,y1,col in ((.082,.19,'a2a196'),(3.07,3.39,bronze),(4.18,4.48,steel)):
        box(door-6.25,door+6.25,y0,y1,-.264,-.095,col,'nwe')
    with close():
        for y in (3.12,4.214):
            panel(door-6.1,door+6.1,y,y+.06,.303,'ffdf9f')
        for x in (door-6.37,door+6.37):
            box(x-.138,x+.138,.1,4.56,-.357,-.058,silver,'btn')
        for i in (-4.08,0,4.08):
            panel(door+i-.14,door+i+.14,2.97,3.15,.282,'323b42')
            level(door+i-1.71,door+i+1.71,.43,.6,4.424,lamp,False)


def lattice(a, b, west):
    """Open horizontal brise-soleil, with a long unshaded slot to the west."""
    ranges = ((a,a+7.2),(b-8.3,b)) if west else ((a,b),)
    for j in range(18):
        y = 9.185+j*.725
        for l,r in (ranges if 4 <= j < 14 else ((a,b),)):
            panel(l,r,y,y+.174,1.61,'746f67','a19a8e')
            level(l,r,.68,1.615,y,'38444a',False)
            with close():
                level(l,r,.68,1.615,y+.174,'878683')
    n = round((b-a)/1.9)
    for j in range(n+1):
        x = a+(b-a)*j/n
        cut = west and a+7.2<x<b-8.3
        for y0,y1 in ([(8.95,11.54),(19.1,21.99)] if cut else [(8.95,21.99)]):
            panel(x-.066,x+.066,y0,y1,1.714,'535757')
            with close():
                face([(x,y0,-.2),(x,y1,-.2),(x,y1,-1.69),(x,y0,-1.69)],'444c50')
        with close():
            for y in (8.97,21.77):
                level(x-.08,x+.08,.02,1.7,y,'69747a')
    for y in (8.91,21.88):
        panel(a,b,y,y+.14,1.75,shade)


def carpet(door):
    # Shallow granite apron. Four-centimetre joints are colour changes,
    # not raised barriers across the walkable surface.
    a,b = door-9,door+9
    for j in range(8):
        d = 1.24*j
        for i in range(12):
            x = a+i*1.5
            rgb = 'bfc4bd' if (i*7+j)%4 else 'b0c4ce'
            if j == 4:
                rgb = 'e1d2b4'
            level(x,x+1.5,d,d+1.24,.0625,tint(rgb,k.rng.uniform(.92,1.04)))
    panel(a,b,-.078,.0625,9.92,'88847a')
    for x in (a,b):
        face([(x,-.074,-9.92),(x,.0625,-9.92),(x,.0625,0),(x,-.074,0)],'918c80')
    floors.append({'pts':[world(a,0),world(a,9.92),world(b,9.92),world(b,0)], 'h':.0625})
    with close():
        for x in (a+3.5,b-3.5):
            for d0,d1 in ((.34,6.92),(7.34,9.92)):
                level(x-.135,x+.135,d0,d1,.09375,'796e5f')
        for x in (door,door-4.08,door+4.08):
            level(x-1.71,x+1.71,.3,1.76,.083,'535e63')
        level(door-.167,door+.167,2.26,9.9,.09375,guide)
        level(door-.53,door+.53,1.82,2.26,.094,'e2b33f')
        for i in range(2,9):
            d = i*1.075
            level(a,b,d,d+.055,.078125,'968e82')


def bridge(start, end, y0, y1, half):
    """Mating faces are set into the existing returns. Only the western
    connection climbs to meet the cultural wing. The approach stays open
    under it even when using low-resolution terrain."""
    x,z = start
    ux,uz = end[0]-x, end[1]-z
    length = hypot(ux,uz)

    def h(t):
        return y0+(y1-y0)*t

    with k.at(x,z,-atan2(uz,ux)):
        def strip(v0,dy0,v1,dy1,col):
            face([(0,y0+dy0,v0),(length,y1+dy0,v0),
                  (length,y1+dy1,v1),(0,y0+dy1,v1)], col)
        strip(-half,0,half,0,'bfb8a9')
        strip(half,-.55,-half,-.55,'7a8182')
        for side in [-half,half]:
            strip(side,-.55,side,0,'c8c6c1')
            strip(side*.96,0,side*.96,1.04,'7e9396')
            strip(side*.98,.98,side*.98,1.09,silver)
            with close():
                for i in range(1,round(length/3)):
                    u = i*3
                    if u > length-.38:
                        continue
                    y = h(u/length)
                    panel(u-.052,u+.052,y-.065,y+1.09,-side*.97,'49595e')
        for t in (.25,.75):
            u = t*length
            k.post(u,0,.4,-9,h(t)-.32,'b7b8b5',n=10,cap=False)
            x,z = world(u,0)
            walls.append([x-.4,x+.4,z-.4,z+.4,h(t)-.4])
        cuts = 9 if abs(y0-y1)>.2 else 1
        for i in range(cuts):
            a,b = i/cuts,(i+1)/cuts
            walls.append({'pts':[world(u*length,v) for u,v in
                                 ((a,-half),(b,-half),(b,half),(a,half))],
                          'low':round(min(h(a),h(b))-.57,2), 'h':max(h(a),h(b))+1.1})


def plaza(door):
    """Linear planters and low shrubs just outside the covered route."""
    sign = 1 if door>0 else -1
    x = sign*17.1
    z = -10.54
    box(x-4.45,x+4.45,-.65,.446,z-.88,z+.88,'4d5254',foot='282c2e')
    box(x-4.53,x+4.53,.445,.524,z-.96,z+.96,'7a7973')
    level(x-4.32,x+4.32,9.79,11.3,.543,'404034')
    walls.append({'pts':[world(x+u,d) for u,d in [(-4.53,9.58),(-4.53,11.5),
                                              (4.53,11.5),(4.53,9.58)]], 'h':1.32})
    for j in range(6):
        u = x+(j-2.5)*1.368
        t = k.rng.uniform(.92,1.1)
        k.lathe([(.68,.56,'29402b'),(.793,.99*t,'445d36'),(.49,1.26*t,'648142'),
                 (0,1.34*t,'708344')], '526439',7,u,z,vary=.136)
    with close():
        for u in (x-3.46,x,x+3.46):
            panel(u-.25,u+.25,.22,.296,11.44,lamp)


def walk_apron(door, angle):
    sign = 1 if door>0 else -1
    for j in range(8):
        d0,d1 = j*1.24,(j+1)*1.24
        for i in range(9):
            a,b = 3*i,3*i+3
            if i==0:
                xx,yy = angle*d0,angle*d1
            else:
                xx,yy = sign*a,sign*a
            face([(xx,.0625,-d0),(yy,.0625,-d1),(sign*b,.0625,-d1),
                  (sign*b,.0625,-d0)],tint('b5bfbd' if (i+j)%3 else 'c3cec9',
                                        k.rng.uniform(.934,1.029)),(0,1,0))
    a,b = sorted((angle*9.92,sign*27))
    panel(a,b,-.6,.0625,9.92,'88847a')
    floors.append({'pts':[world(0,0),world(angle*9.92,9.92),
                           world(sign*27,9.92),world(sign*27,0)], 'h':.0625})
    with close():
        for d in (2.96,5.22,7.34,9.13):
            x,y = sorted((angle*d,sign*27))
            level(x,y,d,d+.106,.09375,'918b7a')
        x,y = sorted((angle*7.12,sign*35.8))
        level(x,y,6.99,7.27,.09375,guide)
        for j in range(1,9):
            x = sign*3*j
            level(x-.044,x+.044,.11,9.92,.078,'928e85')


def secondary(start, fold, end, h, western=False):
    """Recessed soffits and slimmer metal returns on the other blocks."""
    x,z = fold
    aw = atan2(z-start[1],x-start[0])
    ae = atan2(end[1]-z,end[0]-x)
    m = tan((ae-aw)*.5)
    for a, b, theta, mitre in ((-hypot(start[0]-x,start[1]-z),0,aw,m),
                               (0,hypot(end[0]-x,end[1]-z),ae,-m)):
        with k.at(x,z,-theta):
            out = 2.66

            def strip(d0,y0,d1,y1,col):
                face([(a or d0*mitre,y0,-d0),(b or d0*mitre,y0,-d0),
                      (b or d1*mitre,y1,-d1),(a or d1*mitre,y1,-d1)],col)

            strip(0,h-1.3,out,h-1.3,shade)
            strip(out,h-1.3,out,h-.44,silver)
            strip(out,h-.44,out-.28,h-.11,rim)
            strip(out-.28,h-.11,0,h-.036,'a5aaad')
            u = a or b
            sign = 1 if a else -1
            box(min(u,u+sign*.86),max(u,u+sign*.86),5.17,h-.35,-out,.04,silver,'nt')
            for y in (h-4.8,h-9.1,h-13.4):
                panel(a,b,y,y+.218,.335,'253641')
            if western:
                continue
            strip(.02,4.76,out-.42,4.76,shade)
            strip(out-.42,4.76,out,4.92,'a9b2b4')
            strip(out,4.92,out,5.26,silver)
            strip(out,5.26,0,5.26,'c9c5b7')
            strip(out-.24,5.26,out-.24,6.17,'6e8b8f')
            strip(out-.24,6.17,out-.24,6.26,rim)
            walls.append({'pts':[world(a,0),world(b,0),world(b or mitre*out,out),
                                  world(a or mitre*out,out)], 'low':4.74,'h':6.26})
            count = max(1,round((b-a)/20))
            for j in range(count):
                u = a+(j+.5)*(b-a)/count
                v = out-.76
                k.post(u,-v,.408,-11,h-1.18,'b7c0c3',n=9,cap=False)
                X,Z = world(u,v)
                walls.append([X-.41,X+.41,Z-.41,Z+.41,h-1.18])
                with close():
                    k.post(u,-v,.46,5.29,5.425,'515a5c',n=9,cap=False)
            with close():
                for j in range(1,round((b-a)/3.5)):
                    u = a+j*3.5
                    panel(u-.06,u+.06,5.3,6.17,out-.19,'4d5655')
                    level(u-.22,u+.22,.87,1.29,4.714,lamp,False)


def entry():
    # Looking from the courtyard at the main office the eastern side
    # is on the viewer's left. The names west and east follow the plan.
    x,z = -29.3,-.4
    aw, ae = atan2(27.3,76.4), atan2(51,50)
    m = tan((ae-aw)/2)
    with k.at(x,z,-aw):
        a = -hypot(76.4,27.3)
        skin(a,0,-36)
        tray(a,0,m,29,(-68,-48,-24,-5),5.36)
        lattice(-66.4,-6.05,True)
        carpet(-36)
        walk_apron(-36,m)
        plaza(-36)
    with k.at(x,z,-ae):
        b = hypot(50,51)
        skin(0,b,36)
        tray(0,b,-m,29,(7,24,48,62),5.36)
        lattice(5.86,55.71,False)
        carpet(36)
        walk_apron(36,-m)
        plaza(36)
    secondary((76.1,-87.4), (29.7,-44.9), (-15.1,-23.3), 19)
    secondary((50.8,-2), (63.6,-29.6), (89.1,-55.1), 19)
    secondary((-133.2,-52.1), (-145.5,-14.2), (-161,6.3), 18, True)
    bridge((-136,-48), (-104,-25), 8.68, 5.35, 1.97)
    bridge((18,48), (58,-2), 5.35, 5.26, 1.7)
    bridge((49,-66), (76,-36), 5.26, 5.26, 1.7)


def extract(surface):
    surface.build()
    mesh = bpy.data.objects[surface.name].data
    mesh.calc_loop_triangles()
    colours = mesh.color_attributes['Finish'].data
    rows = []
    for v in mesh.vertices:
        x, z, y = v.co
        i, j, h = v.normal
        rows.append([round(c, 6) for c in (x, y, -z, i, h, -j, *colours[v.index].color[:3])])
    return [rows, [i for t in mesh.loop_triangles for i in t.vertices]]


if __name__ == '__main__':
    entry()
    data = {'parts':[extract(k.matte), extract(k.lamp)], 'walls':walls, 'floors':floors}
    Path(sys.argv[sys.argv.index('--')+1]).write_text(json.dumps(data,separators=(',',':')))
