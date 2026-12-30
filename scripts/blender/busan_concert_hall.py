"""Busan Concert Hall. Run node scripts/gen-busan10-details.mjs busan-concert-hall.
Blender Z-up. Door modules, paving gradient, lobby light, roof planting and
structural joints are estimated from Classic Busan's exterior and aerial view.
No source images or lettering are used.
"""
import json
import sys
from math import cos, sin
from pathlib import Path
import bpy

src, dst = map(Path, sys.argv[sys.argv.index('--')+1:])
p = json.loads(src.read_text(encoding='utf8'))
c, s, r, w, edge, back, y0 = [p[k] for k in ('c','s','r','w','edge','back','base')]
lip, cross, inner, outer = [p[k] for k in ('lip','cross','inner','outer')]
alpha, step, palette = p['first'], p['unit'], p['palette']
frame, shadow, bright, joint = 0x39464F, 0x1B2830, 0xBDCAD0, 0x808589
lamp, soffit, cool, edge_stone, granite, paving = palette[11:]
wing, taper, turn = [p[k] for k in ('wing','taper','returnV')]
verts, polys, finish = [], [], []


def face(points, paint, near=True):
    offset = len(verts)
    verts.extend(points)
    polys.append(tuple(range(offset, offset+len(points))))
    finish.append([int(near), paint])


def polar(a, d, h):
    return 9+d*cos(a), .7-d*sin(a), h


def vertex(u, v, h):
    return 9+c*(r+v)-s*u, .7-s*(r+v)-c*u, h


def floor(u, v):
    return y0 - cross*u - inner*v - (outer-inner)*max(0,v-lip) - taper*max(0,abs(u)-w)


def front(u, U, v, h, H, paint, near=True):
    face([vertex(u,v,h),vertex(u,v,H),vertex(U,v,H),vertex(U,v,h)],paint,near)


def top(u, U, v, V, h, paint, near=True):
    face([vertex(u,v,h),vertex(U,v,h),vertex(U,V,h),vertex(u,V,h)],paint,near)


def side(u, v, V, h, H, paint, near=True):
    face([vertex(u,v,h),vertex(u,V,h),vertex(u,V,H),vertex(u,v,H)],paint,near)


def trim(u, U, v, V, h, H, paint, near=True):
    front(u,U,V,h,H,paint,near)
    side(u,V,v,h,H,frame,near)
    side(U,v,V,h,H,shadow,near)


def stone(u, U, v, V, paint, dh=0, near=True):
    if v < lip < V:
        stone(u,U,v,lip,paint,dh,near)
        v = lip
    face([vertex(i,j,floor(i,j)+dh) for i,j in ((u,v),(U,v),(U,V),(u,V))],paint,near)


# The existing 34 segments are chords, not circular panes. Interpolate on
# each one so the mullions meet the same face along the entire perimeter.
def pane(i, f, g, a, b, d, paint, near=True):
    def at(t,h):
        A, B = (polar(alpha+step*k,d,h) for k in (i,i+1))
        return tuple(x+(y-x)*t for x,y in zip(A,B))
    face([at(f,a),at(f,b),at(g,b),at(g,a)],paint,near)


for i in range(34):
    # Blue-grey reflections darken under the canopy, interrupted by the
    # high glass lobby beam and the return at the brick wings.
    for j in range(2):
        f, g, k = j/2, (j+1)/2, 2*i+j
        tone = (1,2,2,1,0,1,2,3,2,1,1,0)[(k//2+4*(k%7==0))%12]
        pane(i,f,g,3.4,11.2,32.5,palette[4+tone],False)
        pane(i,f,g,3.43,5.3,32.538,palette[4+max(0,tone-1)])
        pane(i,f,f+.018,3.37,11.16,32.59,frame,bool(j))
        pane(i,f+.018,f+.023,3.37,11.16,32.598,cool)
        # A pair of narrow reflective edges catch light on either side of
        # each dark seam. Resist the temptation to bake trees into the glass.
        if k%7 in (1,2):
            pane(i,f+.071,f+.118,5.43,8.85,32.542,palette[7])
        if p['left'] <= i < p['right']:
            continue
        shade = (1,0,2,1,2,2,3,2,0,1)[k%10]
        pane(i,f,g,-3,3.4,32.5,palette[shade],False)
        pane(i,f,f+.016,-3,3.4,32.583,shadow,bool(j))
        pane(i,f,g,2.33,2.39,32.59,frame)
        pane(i,f,g,2.43,2.465,32.586,bright)
    if 8 <= i < 28:
        pane(i,0,1,5.25,5.36,32.606,shadow,False)
        pane(i,0,1,5.36,5.4,32.611,cool)
        pane(i,0,1,8.89,9.01,32.61,frame)
        # Recessed ceiling beams and light behind the rolled canopy lip.
        for a,b,h,col in ((35.88,36.22,2.963,frame),(35.7,35.81,2.935,soffit),
                          (32.64,33.14,2.973,shadow)):
            A,B = alpha+step*i, alpha+step*(i+1)
            face([polar(A,a,h),polar(A,b,h),polar(B,b,h),polar(B,a,h)],col)
        A=alpha+step*(i+.5)
        face([polar(A-.003,33.5,2.959),polar(A-.003,34.15,2.959),
              polar(A+.003,34.15,2.959),polar(A+.003,33.5,2.959)],lamp)
        pane(i,0,.015,3.02,3.51,36.31,0x707B84)
        pane(i,0,1,3.485,3.535,36.32,cool)


# The vestibule ends just behind the glazed doors. It adds no fictitious room.
front(-w,w,back-.08,-1.7,3.44,shadow,False)
for side_x in (-w,w):
    side(side_x,back,.04,-1.2,3.43,frame,False)
    for i in range(3):
        side(side_x*.998,back+i*.18,back+i*.18+.03,-.65,2.99,bright)
top(-w,w,back-.1,1,3.015,0x464344,False)
trim(-w,w,back,.015,2.66,3.03,frame,False)
front(-w,w,.026,2.69,2.73,bright)
front(-w,w,.026,2.93,2.961,soffit)
for j in range(4):
    u0 = (j-1.5)*w/2
    a = back+.015
    H = 2.19-cross*u0
    for k in (-1,1):
        l, h = sorted((u0+k*.025,u0+k*1.12))
        L, R = sorted((u0+k*1.18,u0+k*(w/4-.064)))
        front(l,h,a,-.74,H,palette[9+j%2],False)
        front(L,R,a,-.74,H,palette[8],False)
        front(l,h,a+.015,H-.45,H-.405,cool)
        for f in (.68,.76):
            front(l,h,a+.017,y0+f-cross*u0,y0+f-cross*u0+.023,bright)
        # Narrow metal stiles and vertical pull with two offset fixings.
        for i in (1.15, .025):
            x=u0+k*i
            trim(x-.027,x+.027,a+.01,a+.087,-.76,H+.02,frame,False)
            front(x-.026,x-.009,a+.093,-.73,H+.012,cool)
        x=u0+k*.17
        trim(x-.023,x+.023,a+.088,a+.121,H-1.92,H-1.06,bright)
        for y in (H-1.81,H-1.17):
            top(x-.027,x+.027,a+.01,a+.108,y,bright)
            side(x-.026,a+.01,a+.089,y-.03,y,frame)
        front(l,h,a+.027,H-2.42,H-2.30,frame)
    trim(u0-w/4,u0+w/4,a,a+.13,H,H+.089,shadow,False)
    front(u0-w/4+.026,u0+w/4-.026,a+.011,H+.09,2.67,palette[2+j%2],False)
    front(u0-.73,u0+.73,a+.028,H+.13,H+.157,soffit)
    top(u0-.71,u0+.71,1.24,1.33,2.972,lamp,False)
    top(u0-.82,u0+.82,1.19,1.38,2.988,shadow)
    for x in (u0-.32,u0+.32):
        front(x-.018,x+.018,a+.05,H+.12,2.66,cool)
    # No signs or commercial information. A dark inset floor grille.
    stone(u0-1.25,u0+1.25,back+.16,.84,0x53595A,.008)
    for k in range(6):
        v=back+.24+.19*k
        stone(u0-1.24,u0+1.24,v,v+.024,0x292F34,.014)
for j in range(5):
    x=(j-2)*w/2
    trim(x-.069,x+.069,back,.03,-.91,2.66,0x576671,False)
    front(x-.064,x-.042,.041,-.87,2.65,bright)
    front(x+.035,x+.063,.04,-.87,2.65,shadow)

# A sloped, flush stone entrance, in the same plane as the walking surface.
stone(-w,w,back,edge,paving,near=False)
def skirt(x,z,X,Z):
    if z < lip < Z or Z < lip < z:
        skirt(x,z,x,lip)
        z = lip
    face([vertex(x,z,floor(x,z)),vertex(x,z,-1.25),
          vertex(X,Z,-1.25),vertex(X,Z,floor(X,Z))],granite,False)
# Carry the two slopes sideways into the lawn. These are part of the
# approach rather than stairs, and use the same formula as the walk mesh.
for k in (-1,1):
    lo, hi = sorted((k*w,k*(w+wing)))
    stone(lo,hi,turn,edge,edge_stone,near=False)
    skirt(k*(w+wing),turn,k*(w+wing),edge)
    skirt(lo,edge,hi,edge)
    for j in range(1,5):
        x=k*(w+j*wing/5)
        stone(x-.012,x+.012,turn,edge,joint,.008)
    for j in range(12):
        v=-.48+j*.68
        stone(lo,hi,v,v+.022,joint,.009)
skirt(-w,edge,w,edge)
for i in range(1,20):
    x=(i/10-1)*w
    stone(x-.012,x+.012,.87,edge,joint,.007)
for j in range(10):
    v=.88+j*.68
    stone(-w,w,v,v+.022,joint,.009)
for x in (-w+.14,w-.14):
    stone(x-.14,x+.14,back,edge,granite,.014)
stone(-w,w,lip-.16,lip-.04,granite,.018)

# Aerial reference: planted inset, pale service rings and a low dark west
# service apron. Keep the public roof height and original loop alignment.
# Large planting areas stay visible from the air on either side of the
# detail boundary. Thin maintenance joints can drop out in the distance.
for i in range(34):
    a,b = alpha+step*i, alpha+step*(i+1)
    for ri,ro,h,col in [(4,13.9,17.824,0x767C4F),(26.5,31.86,17.82,0x878769)]:
        face([polar(a,ri,h),polar(a,ro,h),polar(b,ro,h),polar(b,ri,h)],col,False)
    face([polar(a,4,17.824),polar(b,4,17.824),(9,.7,17.824)],0x787D50,False)
    if i%2==0:
        face([polar(a,28,17.91),polar(a,28.35,17.91),
              polar(a+.006,28.35,17.91),polar(a+.006,28,17.91)],shadow)

# The tangent runs follow the generator's original roof loops.
def tangent(x, d, north):
    sx, sy = (-.27,-.963) if north else (-.217,.976)
    return .7 - d*sy + (x-9-d*sx)*sx/sy


def end(d,h,north):
    return polar(alpha+(0 if north else 34)*step,d,h)


# The pale maintenance paths in the aerial view close across the west
# end of the planted strip. Share the same 34 chords as the roof below.
def ring(d, start, width, h, paint, near=True):
    outer_d, outer_x = d+width, start-width
    for j in range(34):
        a, b = alpha+step*j, alpha+step*(j+1)
        face([polar(a,d,h),polar(a,outer_d,h),
              polar(b,outer_d,h),polar(b,d,h)],paint,near)
    for north in (True,False):
        face([(start,tangent(start,d,north),h),end(d,h,north),
              end(outer_d,h,north),(outer_x,tangent(outer_x,outer_d,north),h)],paint,near)
    face([(start,tangent(start,d,True),h),(outer_x,tangent(outer_x,outer_d,True),h),
          (outer_x,tangent(outer_x,outer_d,False),h),(start,tangent(start,d,False),h)],paint,near)


ring(13.85,-22.9,.79,17.87,0xBFBAB2,False)
ring(17.49,-25.25,.79,17.87,0xBFBAB2)
ring(21.25,-27.6,.79,17.87,0xBFBAB2)
ring(24.89,-29.95,1.15,17.90,0xBEC9CC,False)
ring(26.07,-31.14,.32,17.93,0x3B4149)
for north in (True,False):
    for d,D,H,paint in ((26.5,31.86,17.82,0x878769),(15.6,18.1,17.821,0x807768)):
        face([end(d,H,north), end(D,H,north),
              (-33,tangent(-33,D,north),H),(-33,tangent(-33,d,north),H)],paint,False)
    for d,D,H,paint in ((31.82,31.98,17.93,frame),(26.39,26.52,17.94,bright)):
        face([end(d,H,north),end(D,H,north),
              (-33,tangent(-33,D,north),H),(-33,tangent(-33,d,north),H)],paint)
    face([end(13.9,17.824,north),(-23,tangent(-23,13.9,north),17.824),
          (-23,0,17.824),(9,.7,17.824)],0x767C4F,False)

# A low, subdued service court in the west. Exact joints and offsets
# approximate what can be seen from above. No invented signs or equipment.
for i in range(9):
    y = -15+3.84*i
    for x,X in ((-40.75,-37.2),(-37.13,-34.37)):
        face([(x,y,17.84),(X,y,17.84),(X,y+3.76,17.84),(x,y+3.76,17.84)],0x5C5B56)
for x,X in ((-34.14,-33.53),(-32.17,-31.58)):
    face([(x,-15.3,17.92),(X,-15.3,17.92),(X,19.6,17.92),(x,19.6,17.92)],bright)
for y in (-15,19.45):
    face([(-40.8,y,17.84),(-34.2,y,17.84),(-34.2,y,18.17),(-40.8,y,18.17)],frame)
for x in (-40.8,-34.2):
    face([(x,-15,17.84),(x,19.45,17.84),(x,19.45,18.17),(x,-15,18.17)],frame)

mesh = bpy.data.meshes.new('Busan Concert Hall foyer')
mesh.from_pydata(verts, [], polys)
mesh.update()
if mesh.validate():
    raise ValueError('Degenerate foyer geometry')
bpy.context.collection.objects.link(bpy.data.objects.new(mesh.name,mesh))
mesh.calc_loop_triangles()


def world(i):
    x,y,z=mesh.vertices[i].co
    return round(x,5),round(z,5),round(-y,5)


dst.write_text(json.dumps([[*finish[t.polygon_index],*map(world,t.vertices)]
                           for t in mesh.loop_triangles],separators=(',',':')),encoding='utf8')
