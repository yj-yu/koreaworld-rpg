"""Ulsan Express Bus Terminal, viewed from Dalsam-ro and from the bays.

Called by scripts/gen-ulsan-details.mjs terminal-ulsan, Blender 4.3.2.
Site grid and mapped height from the project's OSM footprint. Aerial
reference for parking deck and west cover: Esri World Imagery, 18/103355/
225253 and 225254. The older photograph at https://namu.wiki/w/울산고속버스터미널
(external/image.yanolja.com/1366697859.jpg, circa 2013) shows the paired
doors, stone colours, two step edges, shallow canopy and public name.
The shop tenants are omitted. Panel dimensions, side walls, individual
bay arrangement, drainage and light levels are design approximations.
No source photo or map tile is included in the model.
"""
import json
import math
import sys
from pathlib import Path

import bpy

src, dst = map(Path, sys.argv[sys.argv.index('--') + 1:])
plan = json.loads(src.read_text(encoding='utf-8'))
vertices, faces, kinds = [], [], []
NEAR = True


def face(points, colour, near=False):
    # Site +z faces the main plaza. Blender +Z points upwards.
    start = len(vertices)
    vertices.extend((x, -z, h) for x, z, h in points)
    faces.append(tuple(range(start, len(vertices))))
    kinds.append((int(near), plan['colors'][colour]))


def panel(a, b, y, Y, z, col, near=False):
    face([(a,z,y),(b,z,y),(b,z,Y),(a,z,Y)], col, near)


def end(a, b, y, Y, x, col, near=False):
    face([(x,b,y),(x,a,y),(x,a,Y),(x,b,Y)], col, near)


def lid(a, b, z, Z, y, col, near=False):
    face([(a,Z,y),(b,Z,y),(b,z,y),(a,z,y)], col, near)


def box(a, b, z, Z, y, Y, col, near=False, omit=''):
    if 'w' not in omit:
        end(Z,z,y,Y,a,col,near)
    if 'e' not in omit:
        end(z,Z,y,Y,b,col,near)
    if 's' not in omit:
        panel(a,b,y,Y,Z,col,near)
    if 'n' not in omit:
        panel(b,a,y,Y,z,col,near)
    if 't' not in omit:
        lid(a,b,z,Z,Y,col,near)
    if 'b' not in omit:
        lid(a,b,Z,z,y,col,near)


def beam(x, z, Z, y, Y, w, h, colour, near=False):
    # A rectangular member between two points of a transverse frame.
    p = [(x-w,z,y),(x-w,Z,Y),(x-w,Z,Y+h),(x-w,z,y+h)]
    q = [(x+w,a,b) for _,a,b in p]
    face(p,colour,near)
    face(q[::-1],colour,near)
    for i in (0,2):
        face([p[i],q[i],q[i+1],p[i+1]],colour,near)


H = plan['entry']['level']
CORE = plan['entry']['glass']
POSTS = plan['posts']
TOP = plan['roof']


def hall():
    # The west gate shares the covered path with the loading bays.
    box(-20.5,20.5,-14.2,13.01,-1.45,H,'edge',omit='bt')
    panel(20.5,-20.5,H,TOP,-14.2,'red')
    panel(20.5,-20.5,3.94,5.67,-14.23,'cream')
    panel(-20.5,20.5,3.76,TOP,14.2,'rose')
    panel(-20.5,20.5,3.79,5.58,14.22,'cream')
    panel(-20.5,20.5,5.58,5.64,14.226,'red',NEAR)
    panel(-20.5,20.5,7.29,7.37,14.225,'seam')
    for x,X in [(-20.5,-4.45),(4.45,20.5)]:
        box(x,X,13.01,14.2,-1.45,H,'edge',omit='btn')
        panel(x,X,H,3.76,13.72,'dark')
    # Granite mullions continue across the cream frieze. Thin joints
    # stop at the canopy. The old shop fasciae carry no names or marks.
    piers=[(-20.5,-19.58),(-13.42,-12.58),(-5.66,-4.45),
           (4.45,5.66),(11.57,12.53),(19.56,20.5)]
    for i,(a,b) in enumerate(piers):
        box(a,b,13.63,14.29,H,3.83,'red',omit='nbt')
        panel(a,b,3.81,7.29,14.28,'red')
        panel(a,b,H,.91,14.308,'deep')
        for h in (.91,1.79,2.78,3.78,4.68,5.58,6.45):
            panel(a,b,h,h+.023,14.323,'seam',NEAR)
        panel(a,a+.041,H,7.3,14.312,'blush',NEAR)
        if i in (2,3):
            for t in range(3):
                x=a+.096+.34*t
                panel(x,x+.017,.89,3.77,14.329,'deep',NEAR)
            box(a-.018,b+.018,14.239,14.339,H,H+.101,'seam',NEAR,'bwne')
        if i==2:
            end(12.99,13.64,H,3.82,b,'deep')
        elif i==3:
            end(13.64,12.99,H,3.82,a,'deep')
    for a,b in [(-19.58,-13.42),(-12.58,-5.66),(5.66,11.57),(12.53,19.56)]:
        n=round((b-a)/1.19)
        for i in range(n):
            x=a+i*(b-a)/n
            if i%4==1:
                panel(x,x+(b-a)/n,5.65,7.285,14.226,'blush',NEAR)
            if i:
                panel(x-.012,x+.012,3.8,7.285,14.235,'seam',NEAR)
        for h in (4.68,6.45):
            panel(a,b,h,h+.019,14.245,'seam',NEAR)
    for i,x in enumerate((-17.4,-8.6,8.4,16.1)):
        # Service doors and return vents on the back wall.
        panel(x+1.16,x-1.16,-.51,2.92,-14.24,'steel')
        panel(x+.08,x-.08,-.51,2.92,-14.278,'black',NEAR)
        box(x-1.28,x+1.28,-14.64,-14.18,2.92,3.12,'rim',omit='s')
        panel(x+.68,x-.68,3.23,3.35,-14.289,'cool',NEAR)
        for j in range(7):
            panel(x+.78,x-.78,1.48+.11*j,1.52+.11*j,-14.267,'gutter',NEAR)
    for right,x in [(False,-20.5),(True,20.5)]:
        X=x+(.046 if right else -.046)
        front,back=(-14.2,14.2) if right else (14.2,-14.2)
        end(front,back,H,7.5,x,'rose')
        end(front,back,3.87,5.6,X,'cream')
        for j in range(7):
            z=-14.2+j*28.4/7
            a,b=z+.3,z+28.4/7-.36
            if not right:
                a,b=b,a
            end(a,b,H,3.69,X,'blind' if j<2 else 'glass')
            k=1 if right else -1
            for y in (.77,2.83,3.36):
                end(a,b,y,y+.08,X+k*.03,'rim',NEAR)
            for s in (.29,.5,.71):
                v=a+(b-a)*s
                end(v-.035*k,v+.035*k,H,3.68,X+k*.048,'chrome',NEAR)
            box(min(x,X),max(x,X),z,z+.24,H,7.27,'red',omit='tb')
            if j:
                end(z,z+.025*k,5.6,7.35,X+k*.025,'seam',NEAR)
        box(min(x,X)-.04,max(x,X)+.04,-14.2,14.2,3.72,3.84,'deep',omit='bt')
    for x in (-20.55,20.55):
        for z in (-13.78,13.78):
            box(x-.066,x+.066,z-.086,z+.086,.09,6.52,'rim',NEAR,'bt')
            for y in (.62,2.49,4.23,6.17):
                box(x-.081,x+.081,z-.109,z+.109,y,y+.058,'beam',NEAR,'bt')
    # Two pairs of glass leaves on the west side. Leave the low
    # floor clear from the main front steps to the farthest shelter.
    for z in (-8.75,-6.1):
        end(z+1.14,z-1.14,H,3.53,-20.573,'glass')
        for v in (z-1.14,z,z+1.14):
            end(v+.054,v-.054,H,3.51,-20.608,'silver')
        for h in (H,2.93,3.4):
            end(z+1.17,z-1.17,h,h+.111,-20.612,'ivory')
        end(z+1.16,z-1.16,1.54,1.63,-20.618,'line',NEAR)
        end(z+.99,z-.99,3.55,3.69,-20.614,'strip')
    lid(-20.51,20.51,-14.21,14.21,3.76,'shadow')


def shop(a,b,i):
    sliding=i in (0,1,3)
    # Return soffit, threshold and a fine aluminium grid.
    lid(a,b,14.23,13.7,3.73,'shadow')
    panel(a,b,H,3.68,13.86,'shop' if sliding else 'blind')
    panel(a,b,H,.72,13.889,'steel')
    n=6 if i in (1,3) else 5
    for j in range(n+1):
        u=a+(b-a)*j/n
        panel(u-.046,u+.046,H,3.68,13.97,'rim')
        if j not in (0,n):
            end(13.83,13.972,H,3.67,u+.046,'chrome',NEAR)
        if j and j%3==0 and sliding:
            panel(u-(b-a)/n+.05,u-.05,.73,3.12,13.881,'glass',NEAR)
    panel(a,b,2.94,3.05,13.981,'chrome')
    panel(a,b,1.33,1.38,13.995,'silver',NEAR)
    if sliding:
        x=(a+b)*.5
        for v in (x-.99,x+.99):
            box(v-.065,v+.065,13.89,14.09,H,3.02,'ivory',NEAR,'bt')
        for v in (x-.095,x+.095):
            panel(v-.026,v+.026,1.24,2,14.124,'chrome',NEAR)
        panel(x-1,x+1,H,H+.073,14.03,'rim',NEAR)
    else:
        # Muted closed bay. The circa 2013 shop signs are not current.
        panel(a+.03,a+2.47,H,2.86,14.035,'shutter')
        for x in (a+2.46,b-.07):
            box(x-.05,x+.05,13.74,14.12,H,3.45,'chrome',NEAR,'bnt')
        for x in (b-1.86,b-1.65):
            box(x-.035,x+.035,13.95,14.083,1.28,2.02,'ivory',NEAR,'bt')
        panel(a+2.51,b-.06,.57,.83,14.032,'beam')
        for j in range(12):
            y=.645+.176*j
            panel(a+.03,a+2.41,y,y+.026,14.051,'rim',NEAR)
        panel(a+.03,b-.03,H,.58,14.055,'dark',NEAR)
    box(a,b,13.78,14.324,3.46,3.93,'ivory',omit='n')
    panel(a+.08,b-.08,3.53,3.88,14.334,['green','white','shutter','blue'][i])
    panel(a+.09,b-.09,3.48,3.52,14.349,'light' if sliding else 'steel',NEAR)
    for j in range(3):
        u=a+(j+.5)*(b-a)/3
        lid(u-.63,u+.63,14.195,14.083,3.448,'strip' if sliding else 'rim',NEAR)


def entrance():
    for j in range(8):
        a=-4.4+j*1.1
        b=a+1.1
        z=CORE+.035*(j%2)
        panel(a,b,H,3.07,z,'lobby')
        panel(a,b,3.07,3.68,CORE,'lobby')
        panel(a,b,H,H+.14,z+.043,'chrome')
        panel(a+.061,b-.061,H+.173,3.01,z+.015,'lobby',NEAR)
        panel(a,b,1.48,1.54,z+.051,'line',NEAR)
        panel(a,b,1.54,1.564,z+.053,'steel',NEAR)
        for k in range(4):
            x=a+.146+.262*k
            panel(x-.05,x+.05,1.56,1.582,z+.06,'ivory',NEAR)
        # Channels along the diagonally visible edge of each sliding leaf.
        box(a+.043,a+.067,z-.01,z+.047,.61,3.02,'rim',NEAR,'btw')
        box(b-.067,b-.041,z-.01,z+.048,.61,3.02,'chrome',NEAR,'bte')
        if j in (0,3,4,7):
            panel(a+.04,a+.125,1.19,2.25,z+.052,'silver',NEAR)
        # Double-sided jamb returns and offset handles give depth at eye height.
        x=(b-.13) if j%2==0 else (a+.13)
        for y in (1.32,1.97):
            box(x-.022,x+.022,z+.012,z+.14,y,y+.049,'rim',NEAR,'ns')
        box(x-.024,x+.024,z+.12,z+.16,1.27,2.072,'chrome',NEAR,'bt')
    for j in range(9):
        u=-4.4+j*1.1
        box(u-.052,u+.052,CORE-.024,CORE+.101,H,3.71,'silver',omit='nbt')
        panel(u-.033,u+.033,H,3.69,CORE+.112,'ivory',NEAR)
        if j%2==0:
            panel(u-.075,u+.075,H+.015,H+.097,CORE+.119,'steel',NEAR)
    for y in (H,3.03,3.59):
        box(-4.45,4.45,CORE-.027,CORE+.107,y,y+.092,'silver',omit='nwe')
    box(-4.5,4.5,13,14.32,3.69,3.86,'shadow',omit='n')
    for j in range(4):
        u=-3.3+2.2*j
        lid(u-.61,u+.61,14.04,13.91,3.672,'strip')
        panel(u-.22,u+.22,3.194,3.287,CORE+.098,'light',NEAR)
        box(u-.159,u+.159,CORE+.1,CORE+.181,3.018,3.128,'steel',NEAR,'n')
        panel(u-.071,u+.071,3.044,3.064,CORE+.186,'dark',NEAR)
        panel(u-.58,u+.58,2.814,2.84,CORE+.094,'line',NEAR)
    # Shallow cantilever and raised blue name on a light backing.
    box(-5.92,5.92,14.17,15.49,3.939,4.656,'steel',omit='n')
    panel(-5.835,5.835,4.014,4.561,15.501,'ivory')
    box(-5.15,5.15,15.22,15.411,4.65,5.729,'rim',omit='b')
    panel(-5.07,5.07,4.687,5.676,15.42,'ivory')
    # Slim plated frame and an inset opaque diffuser. The thin lower lip
    # projects in front of the stone. Its panels remain legible at night.
    box(-5.97,5.97,15.31,15.537,4.61,4.662,'chrome',omit='n')
    box(-5.97,5.97,15.31,15.537,3.923,3.963,'rim',omit='n')
    for j in range(11):
        x=-5.47+j*1.094
        panel(x-.016,x+.016,4.014,4.561,15.521,'rim',NEAR)
    for u in (-5.19,-2.57,0,2.57,5.19):
        lid(u-.71,u+.71,15.246,15.02,3.916,'light')
    panel(-5.83,5.83,3.943,3.99,15.51,'strip',NEAR)
    for u in (-4.94,-1.67,1.67,4.94):
        beam(u,14.23,15.24,5.08,4.659,.064,.099,'beam',NEAR)
    for i,(a,b) in enumerate([(-19.58,-13.42),(-12.58,-5.66),(5.66,11.57),(12.53,19.56)]):
        shop(a,b,i)


def upper_deck():
    # Low roof coping around the open parking deck. No rooftop advert,
    # fake car models or raised office floor cutting across the entrance.
    lid(-20.5,20.5,-14.2,14.2,6.36,'roof')
    for z in (-14.1,14.1):
        box(-20.53,20.53,z-.079,z+.079,6.36,TOP-.11,'deep',omit='bt')
        box(-20.58,20.58,z-.173,z+.173,TOP-.11,TOP,'rim',omit='b')
        for j in range(16):
            u=-19.3+2.53*j
            lid(u-.044,u+.044,z*.94,z*.56,6.382,'white',NEAR)
            if j:
                lid(u-2.476,u-.05,z*.926,z*.938,6.383,'white',NEAR)
                box(u-2.08,u-.56,z*.821-.09,z*.821+.09,6.362,6.492,'gutter',NEAR,'bwe')
                for x in (u-1.86,u-.88):
                    lid(x-.062,x+.062,z*.821-.096,z*.821+.096,6.509,'tip',NEAR)
    for x in (-20.37,20.37):
        box(x-.082,x+.082,-14.1,14.1,6.36,TOP-.11,'deep',omit='btns')
        box(x-.19,x+.19,-13.92,13.92,TOP-.11,TOP,'rim',omit='bns')
        for z in (-9,-4,1,6,10):
            end(z+.3,z-.3,6.48,6.89,x+.22 if x>0 else x-.22,'gutter',NEAR)
    for x in (-17,-5,7,17):
        for z in (-6.75,6.75):
            lid(x-.5,x+.5,z-.15,z+.15,6.381,'gutter',NEAR)
    for z,e in [(-3.8,1),(3.8,-1)]:
        for x in (-9,7):
            lid(x-1.1,x+1.1,z-.118,z+.118,6.384,'paving',NEAR)
            face([(x+1.06*e,z-.47,6.384),(x+1.06*e,z+.47,6.384),(x+2*e,z,6.384)],'paving',NEAR)


def awning():
    high,low=-2.08,-13.02
    left,right=-52.18,-20.5
    def height(t):
        return 4.94+.42*(t-low)/(high-low)
    def roof_panel(a,b,z,Z,offset,col,near=False):
        face([(a,Z,height(Z)+offset),(b,Z,height(Z)+offset),
              (b,z,height(z)+offset),(a,z,height(z)+offset)],col,near)
    roof_panel(left,right,low,high,0,'white')
    roof_panel(left,right,high,low,-.24,'ivory')
    for a,b in [(left,right),(right,left)]:
        z=high if a==left else low
        panel(a,b,height(z)-.54,height(z),z,'rim')
        panel(a,b,height(z)-.49,height(z)-.14,z+(.018 if z==high else -.018),'ivory')
    for x in (left,right):
        face([(x,low,4.4),(x,low,4.94),(x,high,5.36),(x,high,4.82)],'steel')
    for j in range(37):
        a=left+.4+.856*j
        roof_panel(a,a+.039,low,high,.014,'rim',NEAR)
    for z in (-3.64,-5.8,-8.91,-11.7):
        box(left,right,z-.067,z+.067,height(z)-.399,height(z)-.239,'beam',NEAR,'twe')
    # A closed glass rear and side return. Beneath is a solid bench base.
    panel(left,-20.48,-.42,3.28,-12.46,'blind')
    panel(left,-20.48,-.6,.89,-12.35,'edge')
    end(-3.38,-12.52,-.57,3.26,-52.016,'glass')
    end(-3.38,-12.52,-.58,.91,-52.055,'edge')
    for z in (-12.45,-9.39,-6.35,-3.44):
        box(-52.127,-51.925,z-.061,z+.061,-.23,3.31,'chrome',omit='b')
    for y in (1.1,2.55,3.25):
        box(-52.081,-51.961,-12.42,-3.38,y,y+.092,'rim',omit='ns')
        box(left,-20.48,-12.523,-12.365,y,y+.092,'chrome',omit='we')
    box(-51.81,-22.28,-12.27,-11.54,.06,1.092,'shadow',omit='nb')
    box(-51.82,-22.27,-12.227,-11.378,1.07,1.185,'seat',omit='n')
    box(-51.79,-22.33,-12.1,-11.944,1.186,1.65,'plank',omit='nb')
    for y in (1.31,1.46,1.61):
        panel(-51.79,-22.33,y,y+.024,-11.924,'deep',NEAR)
    for j in range(17):
        x=-51.965+j*1.957
        box(x-.057,x+.057,-12.591,-12.321,.24,3.32,'rim',omit='bt')
        if j%2==0 and j<16:
            box(x+.38,x+.453,-12.053,-11.469,1.19,1.42,'beam',NEAR,'b')
    # Split the structural posts and low fascia from close-up
    # safety collars, lamp housings, ribs and the reflected wayfinding band.
    for j,u in enumerate(POSTS):
        box(u-.173,u+.173,-6.423,-6.077,.36,4.95,'white',omit='tb')
        box(u-.195,u+.195,-6.445,-6.055,.32,1.12,'steel',omit='b')
        for y in (1.13,1.48):
            box(u-.185,u+.185,-6.435,-6.065,y,y+.127,'tip',NEAR,'bt')
        beam(u,low+.28,high-.15,4.43,4.83,.11,.21,'beam')
        for v,Y in [(-9.17,4.49),(-3.57,4.73)]:
            beam(u,-6.25,v,4.176,Y,.082,.155,'steel',NEAR)
        # Web, flanges and galvanised collar around the base.
        for sign in (-1,1):
            x=u+sign*.145
            panel(x-.017,x+.017,1.61,4.54,-6.059,'rim',NEAR)
            end(-6.405,-6.094,1.63,4.51,u+sign*.187,'beam',NEAR)
            box(x-.033,x+.033,-6.451,-6.434,.97,1.057,'rim',NEAR,'bnt')
        box(u-.19,u+.19,-6.443,-6.06,4.175,4.329,'rim',NEAR,'tb')
        if j==len(POSTS)-1:
            continue
        x=.5*(u+POSTS[j+1])
        for z in (-4.54,-9.38):
            h=height(z)-.33
            box(x-1.32,x+1.32,z-.15,z+.15,h-.067,h+.117,'rim',omit='t')
            lid(x-1.26,x+1.26,z+.135,z-.135,h-.083,'cool')
        # No unverified route numbers or carrier trademarks.
        box(x-1.07,x+1.07,-2.305,-2.101,4.193,4.84,'blue',omit='t')
        panel(x-1.005,x+1.005,4.264,4.766,-2.087,'line')
        panel(x-.81,x+.81,4.319,4.366,-2.071,'cool',NEAR)
        panel(x+1.062,x-1.062,4.247,4.803,-2.311,'white',NEAR)
        panel(x+.89,x-.89,4.299,4.357,-2.322,'blue',NEAR)
        for t in (x-1.05,x+1.05):
            box(t-.038,t+.038,-2.31,-2.071,4.205,4.89,'rim',NEAR,'bt')
        for offset in (-.936,0,.936):
            z=-12.103
            box(x+offset-.36,x+offset+.36,z,z+.183,1.213,1.601,'seat',NEAR,'nb')
            panel(x+offset-.263,x+offset+.263,1.439,1.479,-11.898,'plank',NEAR)


def paving():
    for poly,kind in plan['floors']:
        face(poly,kind)
    # Front risers and the chamfer at either end. One shared floor
    # description is used by Blender and the player and citizen solvers.
    rise=plan['rise']
    for i,z in enumerate((15.8,16.44)):
        h=H-i*rise
        for a,b in ((-23,10),(14,20.5)):
            panel(a,b,h-rise,h,z,'edge')
            panel(a,b,h-.047,h-.023,z+.014,'rim',NEAR)
            lid(a,b,z-.081,z-.025,h+.008,'paving',NEAR)
        for a,b,y in ((-23,-28.6,-.1),(20.5,26.9,-.144)):
            face([(a,z,h-rise),(b,z,y),(a,z,h)],'edge')
    for x in (10,14):
        def side(z,h):
            return (x,z,H-(z-14.44)*.595/5.4 if h is None else h)
        for a,b,t,u in [(14.44,15.8,H,H),(15.8,16.44,H-rise,H-rise),
                        (16.44,17.08,H-2*rise,H-2*rise)]:
            # The heel and second tread meet to less than one millimetre.
            # Close each end once so the 1/512 m grid keeps no zero-area fin.
            poly=[side(a,t),side(b,u),side(b,None),side(a,None)]
            if b==17.08:
                del poly[2]
            if a==14.44:
                poly.pop()
            face(poly,'edge')
    # Recessed grip bands, granite joints and a narrow warning strip.
    for i in range(43):
        x=-22.5+i
        if 10<x<14:
            continue
        for v,V,h in [(14.46,15.79,H),(15.81,16.43,H-rise),(16.45,17.07,H-2*rise)]:
            lid(x-.011,x+.011,v,V,h+.009,'edge',NEAR)
    for x in (-3.3,-1.1,1.1,3.3):
        lid(x-.837,x+.837,13.294,13.92,H+.014,'steel',NEAR)
        for j in range(6):
            z=13.35+.098*j
            lid(x-.794,x+.794,z,z+.038,H+.022,'black',NEAR)
    for i in range(17):
        x=-4.197+.5*i
        lid(x,x+.433,14.71,15.082,H+.016,'yellow',NEAR)
        for j in range(3):
            u=x+.052+.134*j
            lid(u,u+.043,14.765,15.029,H+.028,'tip',NEAR)
    # The warning band follows the same transverse fall as the west deck.
    for i in range(31):
        x=-51.91+i
        def band(X,z):
            return (X,z,H+.205*max(0,(-28.6-X)/23.4)+.015)
        face([band(x,-3.59),band(x+.86,-3.59),band(x+.86,-3.876),band(x,-3.876)],'yellow',NEAR)
    for u in (-46,-42,-38,-34,-30,-26):
        x=u-.94
        for t in (-.043,.043):
            a=x+t
            h=H+.205*max(0,(-28.6-a)/23.4)
            face([(a,-4.3,h+.014),(a+.02,-4.3,h+.014),
                  (a+.02,-10.94,h+.014),(a,-10.94,h+.014)],'edge',NEAR)


bpy.ops.wm.read_factory_settings(use_empty=True)
hall()
entrance()
upper_deck()
awning()
paving()
mesh=bpy.data.meshes.new('Ulsan Dalsam-ro public entrance and west bays')
mesh.from_pydata(vertices,[],faces)
if mesh.validate():
    raise ValueError('Invalid terminal surface')
bpy.context.collection.objects.link(bpy.data.objects.new(mesh.name,mesh))
mesh.calc_loop_triangles()
out=[]
for tri in mesh.loop_triangles:
    pts=[]
    for i in tri.vertices:
        x,y,z=mesh.vertices[i].co
        pts.append([round(x,6),round(-y,6),round(z,6)])
    out.append([*kinds[tri.polygon_index],*pts])
dst.write_text(json.dumps(out,separators=(',',':')),encoding='utf-8')
