"""New City Hall, Ulsan. Run through scripts/gen-ulsan-details.mjs.
The surveyed plan, back elevations, roof court and plant stay with the JS
builder. Relief and lighting here are original estimates from the south-east
view https://commons.wikimedia.org/wiki/File:Ulsan_New_City_Hall.jpg
No lettering, images or maps are bundled.
"""
import json
import sys
from pathlib import Path

import bpy


source, target = map(Path, sys.argv[sys.argv.index('--') + 1:])
layout = json.loads(source.read_text(encoding='utf-8'))
c, s = layout['c'], layout['s']
glass = layout['glass']
trim = layout['trim']
matte, pane, lamp = 0, 1, 2
ivory, pale, limestone = 0xE9E6DA, 0xD6D3C7, 0xC5BEAD
reveal, seam, steel, shadow = 0xAFA99A, 0x908B80, 0x50616A, 0x223541
vertices, faces, finish = [], [], []
east = False
return_offset = 0


def point(u, v, h):
    # Blender Z-up. Rotating the profile also rotates the return fins.
    if east:
        u, v = v+return_offset, -u
    return c*u+s*v, s*u-c*v, h


def quad(points, rgb, mat=matte, near=False):
    k = len(vertices)
    vertices.extend(point(*p) for p in points)
    faces.append((k, k+1, k+2, k+3))
    finish.append((int(near), mat, rgb))


def front(l, r, z, a, b, rgb, mat=matte, near=False):
    quad([(l,z,a), (r,z,a), (r,z,b), (l,z,b)], rgb, mat, near)


def top(l, r, z, f, h, rgb, mat=matte, near=False):
    quad([(l,z,h), (l,f,h), (r,f,h), (r,z,h)], rgb, mat, near)


def solid(l, r, z, f, a, b, rgb, use='fbslut', near=False):
    # f front, b back, s right, l left, u underside, t top.
    if 'f' in use:
        front(l, r, f, a, b, rgb, near=near)
    if 'b' in use:
        front(r, l, z, a, b, rgb, near=near)
    if 's' in use:
        quad([(r,f,a), (r,z,a), (r,z,b), (r,f,b)], rgb, near=near)
    if 'l' in use:
        quad([(l,z,a), (l,f,a), (l,f,b), (l,z,b)], rgb, near=near)
    if 'u' in use:
        top(r, l, z, f, a, rgb, near=near)
    if 't' in use:
        top(l, r, z, f, b, rgb, near=near)


def office(j, k, seed):
    g = glass['office'] if (j*17+5*k+seed) % 11 < 2 else glass['tower']
    return g[(j*11+k*7+k*j+seed) % len(g)]


def fins(l, r, z, a, b, count, levels, outer, seed):
    # Recessed ribbon glazing behind continuous masonry fins. The last
    # return at the outer corner is a stack of shallow dark sun louvres.
    rise = (b-a-1.86)/levels
    xl = l+2.4 if outer < 0 else l+.16
    xr = r-2.4 if outer > 0 else r-.16
    w = (xr-xl)/count
    front(l, r, z, a, b, shadow)
    for j in range(levels):
        h = a+j*rise
        p = h+rise*.39
        solid(xl, xr, z+.01, z+.38, h+.03, p, pale if j%3 else 0xD3CDBF, 'ftu')
        front(xl, xr, z+.19, p+.025, p+.12, steel, near=True)
        front(xl, xr, z+.21, p+.26, p+.335, ivory, near=True)
        front(xl, xr, z+.184, h+rise-.76, h+rise-.68, trim, near=True)
        front(xl, xr, z+.207, h+rise-.195, h+rise-.05, 0xAAB9BC, near=True)
        front(xl, xr, z+.399, h+.045, h+.15, 0xADA699, near=True)
        front(xl, xr, z+.395, h+.27, h+.32, reveal, near=True)
        # The continuous pane and a few occupied offices survive in
        # the distance. Recessed pane-by-pane reflections appear up close.
        front(xl,xr,z+.072,p,h+rise-.1,glass['tower'][2+j%2],pane)
        for k in range(count):
            x = xl+w*k
            colour = office(j,k,seed)
            front(x, x+w, z+.13, p, h+rise-.1, colour, pane, colour not in glass['office'])
            front(x+w*.5-.044, x+w*.5+.044, z+.166, p, h+rise-.13, trim, near=True)
        for u, U in [(l,xl),(xr,r)]:
            if U-u < 1:
                continue
            front(u, U, z+.09, h, h+rise, glass['blue'][(2*j+seed)%4], pane)
            for i in range(3):
                y = h+.16+i*rise/3
                solid(u, U, z+.1, z+.8, y, y+.13, 0x627076, 'fsltu', True)
                front(u, U, z+.82, y+.02, y+.12, trim, near=True)
    solid(l, r, z+.015, z+.48, b-1.84, b-.02, ivory, 'fslut')
    for k in range(count+1):
        x = xl+w*k
        # Tint both reveals so the fins are legible on phones
        # even when real-time shadows are disabled.
        solid(x-.105, x+.105, z+.012, z+1.09, a-.2, b+.42, ivory, 'fut')
        for dx,d,n,colour in [(-.105,.012,1.09,0xAAA99F),(.105,1.09,.012,0xB2AFA3)]:
            u = x+dx
            quad([(u,z+d,a-.2),(u,z+n,a-.2),(u,z+n,b+.42),(u,z+d,b+.42)],colour)
        front(x-.204, x+.204, z+.403, a+.08, b-1.82, 0xA29F96, near=True)
        front(x-.104, x-.032, z+1.105, a+.2, b+.33, limestone, near=True)
        if k < count:
            for f in (.32, .5, .68):
                xx = x+w*f
                front(xx-.084, xx+.084, z+.50, b-1.46, b-.48, 0x687272, near=True)
    if outer:
        x = l+.115 if outer < 0 else r-.115
        solid(x-.115, x+.115, z+.04, z+.9, a-.13, b+.24, ivory, 'fslut')


# Stick to the independently estimated 47.5 m and 44.6 m office roofs.
fins(-25.7,-1.6,13,13.12,48.7,8,9,-1,3)
fins(9,35.6,15,13.12,45.66,8,8,1,2)
east = True
fins(-15,13.4,35.6,13.12,45.56,10,8,-1,7)
east = False


def atrium():
    # Blue glass tower on the south rim. The lower planted terrace to
    # the north remains open. A white sunshade spans the glass corners.
    l, r, z = -1.6, 9, 14.8
    a, b = 12.6, 50.35
    solid(l, r, 9.97, z-.15, a, b, shadow, 'bslt')
    front(l, r, z, a, b, glass['blue'][1], pane)
    for j in range(11):
        y = a+(b-a)*j/11
        h = a+(b-a)*(j+1)/11
        for k in range(5):
            x = l+k*2.12
            front(x, x+2.12, z+.033, y+.08, h-.04,
                  glass['blue'][1+(2*k+5*j+seed_at(j,k))%5], pane, True)
        front(l, r, z+.08, y+.21, y+.52, glass['blue'][0], pane)
        solid(l, r, z+.051, z+.21, y+.55, y+.66, trim, 'fsltu')
        front(l, r, z+.093, y+1.24, y+1.31, steel, near=True)
        for x in (l+.21,r-.21):
            solid(x-.07,x+.07,z+.16,z+.35,y+.58,y+.86,0x314659,'fslut',True)
        front(l, r, z+.104, h-.16, h-.035, 0x182C3B, near=True)
        for x, sign in [(l,-1),(r,1)]:
            u = x+sign*.016
            quad([(u,10,y), (u,z+.05,y), (u,z+.05,h), (u,10,h)],
                 glass['blue'][2+j%3], pane)
    for k in range(6):
        x = l+k*2.12
        solid(x-.065, x+.065, z-.03, z+.18, a+.02, b, 0x385060, 'fsl')
        front(x-.056, x-.014, z+.202, a+.05, b, trim, near=True)
    for x in [-1.42,8.82]:
        solid(x-.16, x+.16, 10.15, 10.7, 36, 50.42, ivory)
    solid(-5.3, 12.7, 6.55, 18.79, 50.35, 51.1, ivory)
    solid(-5.34,12.74,6.52,18.82,50.34,50.56,limestone, 'fbsl')
    top(12.42, -5.02, 6.8, 18.51, 50.325, 0x909187)
    for i in range(9):
        x = -4.92+i*2.15
        top(x+.03, x-.03, 14.95, 18.48, 50.296, shadow, near=True)
        if i%2 == 1:
            top(x+.13,x-.13,16.78,17.19,50.279,0xC7DEF1,lamp,True)


def seed_at(j,k):
    return ((j+k)*(j+k)+3*k)//3


atrium()

def windows(l, r, a, b, n, seed):
    # Large pier-and-lintel reveals and the fine steel sash behind them.
    w = (r-l)/n
    solid(l,r,21.78,22.26,a,a+.52,ivory,'fut')
    solid(l,r,21.79,22.28,b-.32,b-.02,pale,'fut')
    front(l,r,22.297,b-.15,b-.11,reveal,near=True)
    for j in range(n+1):
        x = l+j*w
        left, right = max(l,x-.255), min(r,x+.255)
        solid(left,right,21.78,22.31,a+.49,b-.29,ivory,'fsl')
        for y in (a+1.34,a+2.63):
            front(left,right,22.332,y,y+.028,seam,near=True)
        if j == n:
            continue
        u, U = right, x+w-.255
        colour = glass['lower'][(seed+2*j)%5]
        front(u,U,21.903,a+.51,b-.318,colour,pane)
        front(u,U,21.951,b-.98,b-.88,trim,near=True)
        front(u,U,21.951,a+.64,a+.72,steel,near=True)
        for t in (.34,.66):
            xx = u+(U-u)*t
            front(xx-.046,xx+.046,21.99,a+.51,b-.32,trim,near=True)
        solid(u-.025,U+.025,21.9,22.36,a+.46,a+.54,limestone,'fsltu',True)


def entrance():
    # The original south strip keeps its three storeys and roof line.
    front(-25.7,35.6,21.8,.58,12.64,shadow)
    for j,a in enumerate((4.31,8.46)):
        windows(-25.7,35.6,a,a+4.15,16,3+j)
    windows(-25.7,4,.6,4.31,7,2)
    windows(22,35.6,.6,4.31,3,3)
    solid(-25.7,35.6,21.79,22.3,12.59,13.6,pale,'fslt')
    front(-25.7,35.6,22.324,13.07,13.115,reveal,near=True)
    for x in [-25.5,3.97,22.03,35.4]:
        solid(x-.18,x+.18,21.76,22.328,.6,4.31,pale,'fsl')
    for k in range(34):
        x = -25.6+k*1.84
        front(x-.02,x+.02,22.334,12.64,13.57,seam,near=True)

    # Warm light through three pairs of leaves, cooler sidelights, thick
    # head and recessed dark frame. Faces in the daylight glass are opaque.
    z = layout['doorV']
    for i in range(12):
        x = 4+i*1.5
        if i%4 in (1,2):
            tint = glass['door'][(i//4+(i%4==2))%3]
        else:
            tint = glass['lobby'][(i+1)%3]
        front(x,x+1.5,z,.61,3.19,tint,pane)
        front(x,x+1.5,z,3.19,4.31,glass['lobby'][(i//2)%3],pane)
        front(x,x+1.5,z+.019,.62,.78,steel,near=True)
        for a,b in [(1.428,1.469),(1.494,1.564)]:
            front(x,x+1.5,z+.031,a,b,trim,near=True)
    for j in range(13):
        x = 4+j*1.5
        width = .089 if j%4==0 else .036
        solid(x-width,x+width,z-.04,z+.094,.61,4.3,shadow,'fsl')
        front(x-width+.01,x-.003,z+.113,.655,4.28,trim,near=True)
    for j in range(4):
        x = 4+4.5*j
        if j:
            front(x,x+.06,z+.116,3.28,4.27,steel,near=True)
    solid(4,22,z+.04,z+.14,3.16,3.31,steel,'fut')
    solid(4,22,z-.03,22.32,4.31,4.78,limestone,'fut')
    for x in (7,13,19):
        solid(x-1.56,x+1.56,z+.16,z+.27,3.14,3.36,shadow,'fslut')
        for u in [x-1.52,x+1.52]:
            solid(u-.054,u+.054,z-.03,z+.158,.62,3.2,0x7C8B8C,'fsl')
            front(u-.037,u+.009,z+.174,.74,3.16,trim,near=True)
        solid(x-1.5,x+1.5,z+.13,z+.21,.61,.665,steel,'fts')
        front(x-1.47,x+1.47,z+.115,.688,.743,trim,near=True)
        front(x-1.49,x+1.49,z+.286,3.248,3.31,0xFFDEA6,lamp)
        for u in (x-.15,x+.15):
            solid(u-.024,u+.024,z+.184,z+.24,1.28,2.08,trim,near=True)
            for y in (1.31,2.05):
                solid(u-.023,u+.023,z+.082,z+.19,y-.022,y+.022,steel,'slut',True)
        top(x-1.73,x+1.73,22.21,23.78,.628,0x535250)
        for i in range(11):
            v = 22.28+i*.136
            top(x-1.69,x+1.69,v,v+.035,.642,0x646360,near=True)


def frame():
    for x,z,w,h in layout['posts']:
        a=x-w/2
        b=x+w/2
        v=z-w/2
        f=z+w/2
        entry=x<26
        solid(a,b,v,f,.6 if entry else -3,h,pale if entry else limestone,'fbsl')
        if entry:
            solid(a-.024,b+.024,v-.024,f+.024,.61,1.01,seam,'fbslt',True)
            solid(a-.027,b+.027,v-.027,f+.027,1.01,1.09,trim,'fbsl',True)
            front(a+.055,a+.11,f+.015,1.11,h-.04,ivory,near=True)
            for y in [2.4,3.87,5.34]:
                solid(a-.017,b+.017,v-.017,f+.017,y,y+.033,reveal,'fbsl',True)
        else:
            front(a,b,f+.022,.08,.88,seam,near=True)
    for l,r,z,f,b,a in layout['beams']:
        solid(l,r,z,f,a,b,ivory if r<26 else pale)
        if r<26:
            front(l,r,f+.03,b-.16,b-.09,reveal,near=True)
            top(r-.085,l+.085,z+.1,f-.1,a-.022,0xAAA69C,near=True)
            if r-l>1:
                for x in (6.5,11.45,14.55,19.5):
                    top(x+.56,x-.56,z+.21,f-.21,a-.04,0xFFE1B5,lamp)
            else:
                for v in (23.8,28.1):
                    top(r-.22,l+.22,v-.43,v+.43,a-.04,0xFFCE94,lamp,True)


def stairs():
    # The crossfall follows the eastern low edge and vanishes at the sill.
    for i,(l,r,v,f,h,q) in enumerate(layout['steps']):
        def y(x):
            return h+(x-13)*q

        def bottom(x):
            if i == 0:
                return -1.7
            prev = layout['steps'][i-1]
            return prev[4]+(x-13)*prev[5]

        def line(u, U, z, end, lift, rgb, near=True):
            quad([(u,z,y(u)+lift),(u,end,y(u)+lift),
                  (U,end,y(U)+lift),(U,z,y(U)+lift)], rgb, near=near)

        quad([(l,f,bottom(l)),(r,f,bottom(r)),(r,f,y(r)),(l,f,y(l))],0x928E86)
        for x,a,b in [(l,v,f),(r,f,v)]:
            quad([(x,a,bottom(x)),(x,b,bottom(x)),(x,b,y(x)),(x,a,y(x))],0x928E86)
        line(l,r,v,f,0,0xBAB7AD if i<3 else 0xBCB7A9,False)
        quad([(l,f+.015,y(l)-.062),(r,f+.015,y(r)-.062),
              (r,f+.015,y(r)-.018),(l,f+.015,y(l)-.018)],ivory,near=True)
        line(l,r,f-.118,f-.056,.013,0x6F726D)
        for j in range(12):
            u = 3.05+j*1.81
            line(u-.017,u+.017,f-.54,f-.03,.009,0x757474)
    # Open stone plaza. Leave the central lane free from all props.
    for j in range(12):
        u = 3.05+j*1.81
        top(u-.016,u+.016,22,32,.621,0x868682,near=True)
    for j in range(10):
        v = 22.93+j*.99
        top(2.67,23.33,v-.013,v+.013,.625,0x868580,near=True)
    for u in [4.45,9.88,15.98,21.43]:
        top(u,u+.12,22.03,32.41,.629,0x797674,near=True)


# The first eastern post starts at u=36.18. Keep the lower
# reveals inside that line and the public passage open beyond it.
east = True
return_offset = 13.8
front(-21.8,13.4,21.8,.6,12.62,shadow)
for j, (a, b) in enumerate(((.6,4.31),(4.31,8.46),(8.46,12.61))):
    windows(-21.8,13.4,a,b,9,j+4)
solid(-21.8,-15,21.8,22.23,12.61,13.6,pale,'fslut')
east = False
for x,k in ((-25.7,1),(35.6,-1)):
    a, b = sorted([x-.08*k,x+.55*k])
    solid(a,b,21.72,22.33,.6,13.61,ivory,'fslut')

entrance()
frame()
stairs()
mesh = bpy.data.meshes.new('Ulsan civic centre')
mesh.from_pydata(vertices, [], faces)
mesh.update()
if mesh.validate():
    raise ValueError('Unexpected degenerate Ulsan mesh')
bpy.context.collection.objects.link(bpy.data.objects.new(mesh.name, mesh))
mesh.calc_loop_triangles()


def game(i):
    x, y, z = mesh.vertices[i].co
    return round(x, 5), round(z, 5), round(-y, 5)


triangles = [[*finish[t.polygon_index], *map(game,t.vertices)] for t in mesh.loop_triangles]
target.write_text(json.dumps(triangles, separators=(',',':')), encoding='utf-8')
