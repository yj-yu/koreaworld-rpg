"""Expand the original Seoullo 7017 landmark from its 200 m study.

Run node scripts/gen-seoullo.mjs --write from the project root.
Local authoring, coordinates and photo credits in docs/seoullo.md.
"""
from pathlib import Path
from math import atan2, ceil, cos, dist, floor, hypot, pi, sin, tau
from random import Random
import json
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).resolve().parent))
from seoullo_path import (EAST, WEST, ANCHOR, EAST_WALK, WEST_WALK, SOUTH, NORTH,
                          LOOKOUT, Run, stair, lerp, fork_outline)
from seoullo_skin import W, H, RUN, uv_at, foliage, paints
from seoullo_station import station_roof
from seoullo_plaza import TOP, EXTRA_ROWS, landscape
assert TOP==H

# Carry the original viaduct palette through the longer spans.
CONC_WHITE, CONC_DECK, CONC_SOFFIT = 'dcd9d2', 'd1cec6', 'b4b1aa'
CONC_PIER, CONC_FOOT, CONC_JOINT = 'c6c3bc', '9b9891', '7c7b77'
PLANTER_RIM, PLANTER_SEAT, SOIL_DARK = 'e4e2dc', 'c59a6b', '3b3128'
STEEL_BRUSH, STEEL_DARK = 'c4cbd1','414850'
CANOPY_WHITE, BARK_BROWN = 'e7eaee', '5b4432'
LED_BLUE, LED_WARM, WINDOW, STONE, BASE, WASH = range(6)


def add(p,dy):
    return p[0],p[1]+dy,p[2]


def color(h):
    return tuple(k/255 for k in bytes.fromhex(h))+(1,)


def point(x,y,z,r,a):
    return x+r*cos(a), y, z+r*sin(a)


def ring(o,r,y,n):
    return [point(*add(o,y),r,tau*i/n) for i in range(n)]


def sides(q):
    return zip(q,q[1:]+q[:1])


def on(p,forward,side,tx,tz,y=0):
    return p[0]+tx*forward-tz*side,p[1]+y,p[2]+tz*forward+tx*side


class BucketBuilder:
    """One draw per material, including all the pots and every garden light."""
    def __init__(self,name,kind,anchor):
        self.name,self.kind,self.anchor=name,kind,anchor
        self.xyz,self.faces,self.colors,self.uv,self.normals=[],[],[],[],[]

    def face(self,pts,ink,normals=None):
        o=len(self.xyz)
        x,z,y=self.anchor
        self.xyz.extend((a-x,z-c,b-y) for a,b,c in pts)
        self.faces.append(tuple(range(o,o+len(pts))))
        if self.kind=='paint':
            if isinstance(ink,int):
                ink=[(28+56*ink,H-16)]*len(pts)
            height=H+EXTRA_ROWS if self.anchor==ANCHOR[WEST] else H
            self.uv.extend((u/W,1-v/height) for u,v in ink)
        elif self.kind=='leaves':
            x,y=ink%4,ink//4
            self.uv.extend(((x+u)*.25,1-(y+v)*.5) for u,v in [(0,1),(1,1),(1,0),(0,0)])
        elif self.kind=='solid':
            self.colors.extend([color(ink)]*len(pts))
        self.normals.extend([(u,-w,v) for u,v,w in normals] if normals else [(0,0,0)]*len(pts))

    def rect(self,a,b,c,d,ink,normals=None):
        self.face((a,b,c,d),ink,normals)

    def box(self,p,w,h,d,ink,tx=1,tz=0,top=True,bottom=False):
        q=[on(p,s*w/2,t*d/2,tx,tz) for s,t in ((-1,-1),(1,-1),(1,1),(-1,1))]
        for a,b in sides(q):
            self.rect(b,a,add(a,h),add(b,h),ink)
        if top:
            self.face([add(a,h) for a in reversed(q)],ink)
        if bottom:
            self.face(q,ink)

    def beam(self,a,b,w,h,ink,base=True):
        length=hypot(b[0]-a[0],b[2]-a[2])
        assert length>.001
        tx,tz=(b[0]-a[0])/length,(b[2]-a[2])/length
        v=[on(p,0,d*w/2,tx,tz) for p,d in ((a,-1),(b,-1),(b,1),(a,1))]
        for i in (0,2):
            c,d=v[i],v[i+1]
            self.rect(d,c,add(c,h),add(d,h),ink)
        self.face([add(p,h) for p in reversed(v)],ink)
        if base:
            self.face(v,ink)

    def pole(self,p,q,r,R,n,ink,cap=False):
        a,b=ring(p,r,0,n),ring(q,R,0,n)
        norms=ring((0,0,0),1,0,n)
        for i in range(n):
            l,u=norms[i-1],norms[i]
            self.rect(a[i],a[i-1],b[i-1],b[i],ink,[u,l,l,u])
        if cap:
            self.face(b[::-1],ink)

    def export(self,folder):
        if not self.faces:
            return
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.xyz, [], self.faces)
        mesh.update()
        assert not mesh.validate(), self.name
        obj=bpy.data.objects.new(self.name,mesh)
        bpy.context.scene.collection.objects.link(obj)
        mat=bpy.data.materials.new(self.name)
        mesh.materials.append(mat)
        mat.use_nodes=True
        mat.use_backface_culling=self.kind not in ('leaves','glass')
        bsdf=mat.node_tree.nodes.get('Principled BSDF')
        bsdf.inputs['Roughness'].default_value=.72
        bsdf.inputs['Metallic'].default_value=.04
        bsdf.inputs['Base Color'].default_value=(1,1,1,1)
        if self.kind=='solid':
            attr=mesh.color_attributes.new(name='StoneMetalWood',type='BYTE_COLOR',domain='CORNER')
            for col,value in zip(self.colors,attr.data,strict=True):
                value.color_srgb=col
        if self.kind=='glass':
            bsdf.inputs['Roughness'].default_value=.17
            bsdf.inputs['Metallic'].default_value=.28
            bsdf.inputs['Base Color'].default_value=(.16,.36,.39,1)
            bsdf.inputs['Alpha'].default_value=.22
            mat.surface_render_method='BLENDED'
        if self.uv:
            uv=mesh.uv_layers.new()
            for pair,v in zip(self.uv,uv.data,strict=True):
                v.uv=pair
            def tex(name,socket):
                n=mat.node_tree.nodes.new('ShaderNodeTexImage')
                ext='.png' if name=='foliage' else '.jpg'
                n.image=bpy.data.images.load(str(folder/(name+ext)))
                mat.node_tree.links.new(n.outputs['Color'],bsdf.inputs[socket])
                return n
            if self.kind=='leaves':
                leaf=tex('foliage','Base Color')
                mat.node_tree.links.new(leaf.outputs['Alpha'],bsdf.inputs['Alpha'])
                bsdf.inputs['Roughness'].default_value=.93
                # A subdued cool fill keeps the underside of the foliage readable.
                mat.node_tree.links.new(leaf.outputs['Color'],bsdf.inputs['Emission Color'])
                bsdf.inputs['Emission Strength'].default_value=.14
            if self.kind=='paint':
                tex('day','Base Color')
                tex('night','Emission Color')
                bsdf.inputs['Emission Strength'].default_value=1.12
                bsdf.inputs['Roughness'].default_value=.58
                mat['receiveShadow']=True
        for face in mesh.polygons:
            face.use_smooth=True
        mesh.normals_split_custom_set(self.normals)
        print(self.name,sum(len(a)-2 for a in self.faces),'triangles')


def flat(p):
    return p[0],p[2]


def short(v):
    return round(v,3) or 0


class Park:
    def __init__(self,id):
        self.id=id
        self.anchor=ANCHOR[id]
        self.solid=BucketBuilder('Concrete_Viaduct','solid',self.anchor)
        self.glass=BucketBuilder('Glass_Rail','glass',self.anchor)
        self.paint=BucketBuilder('Promenade_glow','paint',self.anchor)
        self.tree=BucketBuilder('Botanical_Foliage','leaves',self.anchor)
        self.rng=Random(7017+int(id==WEST))
        self.coll,self.plat,self.strips,self.beds,self.lamps=[],[],[],[],[]
        self.routes={}
        self.site=None

    def relative(self,p):
        return [short(p[0]-self.anchor[0]),short(p[2]-self.anchor[1])]

    def outline(self,q,h,low=None):
        b={'pts':[self.relative(p) for p in q],'h':short(h-self.anchor[2])}
        if low is not None:
            b['low']=short(low-self.anchor[2])
        self.coll.append(b)

    def barrier(self,a,b,w,h=1.16,low=-.21):
        # A local rectangle is stored before the loader rotates about the anchor.
        x,z=self.relative(lerp(a,b,.5))
        dx,dz=b[0]-a[0],b[2]-a[2]
        length=hypot(dx,dz)
        assert length > .012
        ca,sa=dx/length,dz/length
        u,v=x*ca+z*sa,z*ca-x*sa
        base=min(a[1],b[1])
        top=max(a[1],b[1])
        self.coll.append([short(u-length*.5),short(u+length*.5),short(v-w*.5),short(v+w*.5),
                          short(top+h-self.anchor[2]),round(-atan2(dz,dx),7) or 0,short(base+low-self.anchor[2])])

    def platform(self,q):
        """Fit the same plane as the rendered slab. Triangulate a twisted bend."""
        a,b,c=q[:3]
        norm=(Vector(b)-Vector(a)).cross(Vector(c)-Vector(a))
        assert abs(norm.y)>.004, q
        dx,dz=-norm.x/norm.y,-norm.z/norm.y
        if len(q)==4 and abs(q[3][1]-a[1]-dx*(q[3][0]-a[0])-dz*(q[3][2]-a[2]))>.025:
            self.platform(q[:3])
            self.platform([q[0],q[2],q[3]])
            return
        x,z=self.relative(a)
        h=a[1]-self.anchor[2]
        b={'pts':[self.relative(p) for p in q]}
        if abs(dx)+abs(dz)<1e-6:
            b['h']=short(h)
        else:
            b['slope']=[round(h-dx*x-dz*z,5) or 0,round(dz,7) or 0,0,round(dx,7) or 0]
        self.plat.append(b)

    def rail(self,a,b,stairs=False,trim=True):
        """Translucent panes, separate sill, brushed top tube and retaining clips."""
        h=1.16 if not stairs else .98
        self.solid.beam(add(a,h),add(b,h),.077,.062,STEEL_BRUSH)
        if trim:
            self.solid.beam(add(a,-.014),add(b,-.014),.17,.13,CONC_WHITE,False)
        self.glass.rect(add(a,.10),add(b,.10),add(b,h),add(a,h),None)
        n=max(1,ceil(dist(flat(a),flat(b))/2.28))
        for i in range(n):
            p=lerp(a,b,i/n)
            self.solid.box(add(p,.08),.061,h-.06,.061,STEEL_BRUSH,top=False)
            if i%2==0 and not stairs:
                self.paint.box(add(p,.16),.081,.06,.081,LED_BLUE,top=False)
        # Limit long sloped collisions so the lower kerb still works underneath.
        cuts=max(1,ceil(abs(b[1]-a[1])/.88))
        for i in range(cuts):
            self.barrier(lerp(a,b,i/cuts),lerp(a,b,(i+1)/cuts),.105,h+.04,-.03)

    def tread(self,q,n):
        a,b,c,d=q
        for j in range(n):
            v=j/n
            l,r=lerp(a,d,v),lerp(b,c,v)
            ll,rr=lerp(a,d,v+1/n),lerp(b,c,v+1/n)
            dy=ll[1]-l[1]
            # Half-rise centering keeps feet within 9 cm of the visual treads.
            left,right=add(l,dy/2),add(r,dy/2)
            self.solid.rect(left,right,add(rr,-dy/2),add(ll,-dy/2),CONC_DECK)
            self.solid.rect(right,left,add(left,-dy),add(right,-dy),CONC_FOOT)
            if j==0:
                self.paint.beam(left,right,.064,.008,LED_WARM,False)

    def span(self,run,thickness=1.03,gaps=(),steps=None,paint=True,cap=False,save=True,first=0):
        """A deck, fascia and tapered underside, all following the same section cuts."""
        if save:
            self.routes[run.name]=[[short(k)for k in run.at(d)] for d in run.s]
        row=len(self.strips)
        if paint:
            self.strips.extend((run,i*RUN) for i in range(ceil(run.length/RUN)))
        def edge(d,t,y=0):
            return run.at(d,t,y,True)
        def quad(a,b,r=1,h=0):
            return [edge(d,t,h)for d,t in ((a,-r),(a,r),(b,r),(b,-r))]
        for i in range(first,len(run.s)-1):
            a,b=run.s[i:i+2]
            q=quad(a,b)
            is_tip=run.name=='Malli' and i==len(run.s)-2
            if is_tip:
                q.append(edge(b,0))
                q[-1],q[-2]=q[-2],q[-1]
                # The last 10.5 m spread down to the sloping pavement.
                for k in ((0,1,3),(1,2,3),(0,3,4)):
                    t=[q[f]for f in k]
                    self.platform(t)
                    self.solid.face(t,CONC_DECK)
            else:
                self.platform(q)
                if steps and steps[i]:
                    self.tread(q,steps[i])
                elif paint:
                    cuts=[a]+[k*RUN for k in range(1,8) if a<k*RUN<b]+[b]
                    for x,y in zip(cuts,cuts[1:]):
                        k=floor((x+y)/(2*RUN))
                        uv=[uv_at(row+k,d-k*RUN,t)for d,t in ((x,-1),(x,1),(y,1),(y,-1))]
                        self.paint.face(quad(x,y),uv)
                else:
                    if run.name in ('South landing','South passage','Square passage'):
                        self.paint.face(q,[(522+484*t/run.length,H-16+w*12) for t,w in
                                           ((a,-1),(a,1),(b,1),(b,-1))])
                    else:
                        self.solid.face(q,CONC_DECK)
            lip=min(thickness*.55,.35)
            bot=quad(a,b,.74,-thickness)
            self.solid.face(bot[::-1],CONC_SOFFIT)
            for t in (-1,1):
                x,y=(b,a) if t==1 else (a,b)
                e,f=edge(x,t),edge(y,t)
                # Order runs clockwise when seen from above, outer faces look out.
                self.solid.rect(e,f,add(f,-lip),add(e,-lip),CONC_WHITE)
                self.solid.rect(add(e,-lip),add(f,-lip),edge(y,.74*t,-thickness),
                                edge(x,.74*t,-thickness),CONC_SOFFIT)
                if thickness>.68:
                    self.solid.beam(add(e,-lip-.072),add(f,-lip-.072),.13,.063,CONC_JOINT,False)
            if is_tip:
                self.solid.face([q[4],q[3],q[2],bot[2],bot[3]],CONC_PIER)
        for side in (-1,1):
            cuts=[0]
            for t,lo,hi in sorted(gaps,key=lambda g:g[1]):
                if t!=side:
                    continue
                if lo>cuts[-1]+.01:
                    cuts.extend([lo,hi])
                else:
                    cuts[-1]=max(cuts[-1],hi)
            cuts.append(run.length)
            for a,b in zip(cuts[::2],cuts[1::2]):
                if a+.025>=b: continue
                parts=run.cuts(a,b)
                for x,y in zip(parts,parts[1:]):
                    self.rail(edge(x,side),edge(y,side),bool(steps))
        if cap:
            a,b=edge(run.length,1),edge(run.length,-1)
            self.rail(a,b)
            self.solid.rect(b,a,add(a,-thickness),add(b,-thickness),CONC_WHITE)
        return run

    def pier(self,run,d,level,base=1.56,steel=False):
        o=run.at(d)
        p=run.at(d-.06)
        v=dist(flat(o),flat(p))
        tx,tz=(o[0]-p[0])/v,(o[2]-p[2])/v
        cap=min(run.width(d)*1.45,7.65)
        def rect(h,w,D=0):
            return [on(o,i*w*.5,j*(D or w)*.5,tx,tz,h-o[1])
                    for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
        def support(q,r,front=CONC_PIER,side=CONC_WHITE):
            for j,((a,b),(c,e)) in enumerate(zip(sides(q),sides(r))):
                self.solid.rect(b,a,c,e,front if not j%2 else side)
        h=o[1]-1.58
        foot=rect(level-.65,base,base)
        self.outline(foot,h)
        support(foot,rect(level+.38,base),CONC_FOOT,CONC_FOOT)
        w=base*.82
        if steel:
            for side in (-1,1):
                for u in (-1,1):
                    a=on(o,u*base*.33,side*base*.33,tx,tz,level-o[1])
                    self.solid.box(a,.31,h-level,.32,'878a82',tx,tz)
            n=max(2,round((h-level)/4.9))
            for j in range(n):
                l=(h-level)/n
                p=on(o,0,0,tx,tz,level-o[1]+j*l)
                self.solid.box(p,w,.15,w,'777d78',tx,tz)
                for t in (-1,1):
                    a=on(p,t*w*.39,-w*.41,tx,tz,.14)
                    b=on(p,-t*w*.39,w*.41,tx,tz,l)
                    self.solid.pole(a,b,.083,.083,4,'a0a29c')
        else:
            support(rect(level+.36,w),rect(h-1.28,w))
            support(rect(h-1.28,w),rect(h,w+.4,cap*.76))
        self.solid.box(add(o,-1.61),w+.51,.52,cap,'b5b1aa',tx,tz,True,True)
        for side in (-1,1):
            self.solid.box(on(o,0,side*cap*.26,tx,tz,-1.12),.72,.4,.73,STEEL_DARK,tx,tz)
        self.solid.box(add(o,-1.31),w+.53,.065,cap+.012,CONC_WHITE,tx,tz,False)

    def lantern(self,run,d,o):
        """The actual fixtures have a shallow tilted reflector above a small lamp."""
        self.lamps.append((run,d,o))
        p=run.at(d,o)
        s=self.solid
        c=add(p,3.86)
        s.pole(p,c,.061,.042,6,'c9caca')
        s.pole(add(c,-.47),add(c,-.22),.087,.15,7,STEEL_BRUSH,True)
        self.paint.pole(add(c,-.22),add(c,-.034),.14,.095,7,LED_WARM,True)
        q=ring(c,.44,.23,12)
        a=self.rng.uniform(.1,2.5)
        q=[add(v,.59*((v[0]-c[0])*cos(a)+(v[2]-c[2])*sin(a))) for v in q]
        for l,r in sides(q):
            s.rect(r,l,add(l,.045),add(r,.045),CANOPY_WHITE)
        s.face([add(i,.045) for i in q[::-1]],'e6e4e2')
        self.paint.pole(add(c,-.54),add(c,-.49),.096,.096,8,LED_BLUE)
        for i,j in sides(q):
            self.paint.face((add(c,.19),i,j),LED_WARM)
        s.pole(c,add(c,.2),.018,.018,4,STEEL_BRUSH)

    def spray(self,base,w,h,i,angle,lean):
        """Bend leaf sprays away from each branch to break the crown silhouette."""
        u,v=cos(angle),sin(angle)
        tip=on(base,lean,0,u,v,h)
        t,b=(w*.51,w*.48)
        q=[on(base,0,k*b,u,v) for k in (-1,1)]+[on(tip,0,k*t,u,v) for k in (1,-1)]
        self.tree.face(q,i,[(.18*u,.94,.18*v)]*2+[(.5*u,.83,.5*v)]*2)

    def shrub(self,p,r,h,tone):
        a=self.rng.random()*tau
        self.spray(add(p,-.08),2.1*r,h+.16,tone,a,.34*r)
        for j in range(6):
            a+=tau/6
            self.spray(point(*add(p,.045),r*.37,a),1.52*r,h,tone,a,.73*r)

    def plant(self,p,r,k,turn):
        rng=self.rng
        shade=rng.choice((0,1,2,3,5,7))
        if k==0:
            self.shrub(p,r,.46+r*.41,shade if rng.random()<.84 else 6)
            return
        height=rng.uniform(2.6,3.9) if k==1 else rng.uniform(3.86,5.18)
        self.shrub(p,.92*r,.23+.16*r,4 if rng.random()>.27 else 6)
        trunk=add(p,.37*height)
        self.solid.pole(p,trunk,.095,.063,6,BARK_BROWN)
        for i in range(4):
            a=i*2.4+turn
            centre=point(*add(p,height*(.46+i*.075)),height*(.12 if i<3 else .04),a)
            branch=lerp(trunk,centre,.64)
            self.solid.pole(add(trunk,-.16*i),centre,.046,.019,5,BARK_BROWN)
            self.solid.pole(branch,point(*add(centre,.14),.37,a+.94),.021,.009,3,'705639')
            w=rng.uniform(.51,.65)*height
            for j in range(3):
                self.spray(add(centre,-.53),w,w*.82,shade,a+j*2.094,rng.uniform(.19,.32)*w)
            self.spray(centre,w*.96,.63,shade,a+.35,1.12)

    def planter(self,run,d,t,r,k):
        """Recess the thin blue light between concrete foot and bowl."""
        p=run.at(d,t)
        h=.55 if k==0 else .73
        seat=(k>0 and r>1.36 and self.rng.random()<.48)
        self.beds.append((run,d,t,r))
        n=20 if r>1.2 else 14
        R=ring((0,0,0),1,0,n)
        def band(r0,h0,r1,h1,mat,ink,side=True):
            a,b=ring(p,r0,h0,n),ring(p,r1,h1,n)
            for i in range(n):
                mat.rect(a[i],a[i-1],b[i-1],b[i],ink,[R[i],R[i-1],R[i-1],R[i]] if side else None)
        band(.94*r,-.145,.94*r,.079,self.solid,CONC_FOOT)
        band(.94*r,.079,r,.174,self.paint,LED_BLUE)
        band(r,.174,r,h,self.paint,[(469,H-5),(365,H-5),(365,H-28),(469,H-28)])
        band(r,h,r-.047,h+.036,self.solid,PLANTER_RIM)
        band(r-.047,h+.036,r-.135,h+.036,self.solid,'eae9e3',False)
        band(r-.135,h+.036,r-.135,h-.095,self.solid,'ada99e',False)
        self.solid.face(ring(p,r-.135,h-.095,n)[::-1],SOIL_DARK)
        if seat:
            # A curved seat only on the pavement side. Leave the clear route free.
            a=run.at(d-.1,0)
            b=run.at(d+.1,0)
            angle=atan2(b[2]-a[2],b[0]-a[0])-pi/2*(1 if t>0 else -1)
            for j in range(7):
                l=angle-.75+j*.22
                q=[point(*add(p,.439),rr,aa)for rr,aa in ((r+.32,l),(r,l),(r,l+.21),(r+.32,l+.21))]
                self.solid.face(q,PLANTER_SEAT)
                self.solid.rect(q[-1],q[0],add(q[0],-.064),add(q[-1],-.064),'886244')
        self.outline(ring(p,r,0,8),p[1]+max(.81,h),p[1]-.16)
        self.plant(add(p,h-.09),r-.12,k,self.rng.random()*tau)

    def garden(self,run,start,end,openings,interval=8.5):
        """Leave a continuous route on the centre line and clear the branch mouths."""
        prev=[-100,-100]
        j,d=0,start
        while d<end:
            side=1 if j%2 else -1
            if not any(s==side and a-2.28<d<b+2.28 for s,a,b in openings):
                w=run.width(d)
                r=min(.5*(w-2.18),self.rng.uniform(.87,1.84))
                if r>.58 and prev[j%2]+4.6<d:
                    offset=w-r-self.rng.uniform(.46,.69)
                    k=0 if r<1 or self.rng.random()<.38 else (2 if r>1.41 else 1)
                    self.planter(run,d,side*offset,r,k)
                    prev[j%2]=d
            j+=1
            d+=interval*self.rng.uniform(.67,1.29)
        for i in range(ceil((end-start)/22.4)):
            d=start+4.5+22.4*i
            if d>end: break
            t=1 if i%2 else -1
            if any(s==t and a-1<d<b+1 for s,a,b in openings):
                continue
            self.lantern(run,d,t*(run.width(d)-.225))

    def spur(self,main,index,side,name,points,w,gaps,cap=False):
        """Join a small bridge on the road side of a planter, below the deck finish."""
        s=main.s[index]
        gaps.append((side,s-w-.38,s+w+.38))
        x,y,z=main.at(s,side*(main.width(s)-.16))
        return Run(name,[(x,z,y-.027,w)]+points)

    def flight(self,label,top,foot,w,n,m,landing):
        path,steps=stair(top,foot,landing,n,m,w)
        gap={"Hoehyeon stair":1.69,"Plaza stair":1.86,"North stair":.63}.get(label)
        return self.span(Run(label,path),.33,[(1,0,gap)] if gap else (),steps=steps,paint=False)

    def lift(self,p,bottom,half):
        x,y,z=p
        q=[on(p,i*half,j*half,1,0,bottom-y) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
        for a,b in sides(q):
            self.glass.rect(b,a,add(a,y-bottom+3.13),add(b,y-bottom+3.13),None)
            self.solid.box(a,.118,y-bottom+3.25,.118,STEEL_BRUSH)
        for h in [bottom+.14,bottom+2.6,y-.3,y+2.56]:
            self.solid.box((x,h,z),half*2+.17,.19,half*2+.17,STEEL_BRUSH)
        self.outline(q,y+3.25)
        self.solid.box((x-.29,bottom,z),.22,y-bottom+2.6,.22,STEEL_DARK)
        self.solid.box((x,y+3.01,z),half*2+.4,.26,half*2+.4,CANOPY_WHITE,bottom=True)
        self.paint.box((x,y+2.91,z),half*2+.27,.09,half*2+.27,LED_WARM,bottom=True)

    def spiral(self,link):
        """Outside of the existing lift tower, 612137190. Stepped helix with a
        continuous walking surface. There is space to leave below the landing."""
        r=4.29
        top=link.at(link.length)
        x,y,z=top
        t=[]
        for j in range(33):
            a=pi/2-j*tau/32
            t.append((x+r*cos(a),z-r+r*sin(a),y+(30.53-y)*max(0,j-2)/30, .89))
        spiral=Run('Station spiral',t)
        self.span(spiral,.24,((-1,0,1.25),(1,0,1.25),(-1,spiral.length-1.25,spiral.length),
                             (1,spiral.length-1.25,spiral.length)),[0,0]+[3]*30,False)
        # Timber and steel landings at the top and bottom of the spiral.
        for h in (y-.021,30.51):
            q=[(x-.96,h,z-1.06),(x-.96,h,z+1.06),(x+.96,h,z+1.06),(x+.96,h,z-1.06)]
            self.platform(q)
            self.solid.face(q,CONC_WHITE)
        # One post on the west. Keep the ground under the stairs clear at the exit.
        base=(x-r+.65,29.8,z-r)
        self.solid.pole(base,add(base,4.86),.16,.16,7,STEEL_DARK)
        self.outline(ring(base,.16,0,6),34.66)

    def tower_landing(self,run):
        """Carry the steel threshold all the way into the retained facade.

        The buildings have no walkable interiors. Place the solid face on
        the glazed line, instead of closing the path with a railing."""
        o=run.at(run.length)
        nx,nz=run.normals[-1]
        tx,tz=nz,-nx
        def p(d,w,h=0):
            return on(o,d,w,tx,tz,h)
        def bezel(d,w,h,a,b,c,ink):
            self.solid.box(p(d,w,h),a,b,c,ink,tx,tz,bottom=True)
        bezel(.59,0,-.62,1.2,.61,4.23,CONC_WHITE)
        self.platform([p(0,-2.1),p(0,2.1),p(.79,2.1),p(.79,-2.1)])
        self.barrier(p(.37,-2.1),p(.37,2.1),.13,3.3,-.55)
        bezel(.64,0,0,.56,3.12,4.18,'2e3e48')
        bezel(-.37,0,3.08,2.96,.19,4.62,STEEL_BRUSH)
        bezel(-.4,0,3.27,2.87,.099,4.56,CONC_WHITE)
        self.paint.box(p(-1.7,0,3.011),.072,.069,4.26,LED_WARM,tx,tz,bottom=True)
        for w in (-2.042,-1.023,0,1.023,2.042):
            bezel(.27,w,0,.155,3.08,.077,'76848b')
        for w in (-1.52,-.51,.51,1.52):
            bezel(.31,w,.145,.079,2.62,.922,'42606b')
            self.paint.box(p(.26,w,2.33),.048,.38,.913,WINDOW,tx,tz)
        for w in (-.094,.094):
            bezel(.175,w,.88,.056,.55,.047,STEEL_BRUSH)
        for w in (-2.05,2.05):
            bezel(-.55,w,0,1.76,.22,.133,STEEL_DARK)
            bezel(-1.32,w,0,.13,3.11,.13,STEEL_BRUSH)
        # The underside is visible from Toegye-ro.
        for j in range(1,int(run.length/2.36)+1):
            self.solid.box(run.at(j*2.36,0,-.76),.16,.13,3.29,STEEL_BRUSH,tx,tz,bottom=True)

    def east(self):
        run=Run('Toegye',EAST_WALK)
        run.normals[-1]=(0,-1)
        removed=[]
        for i,(x,z,y) in enumerate(((-268.87,1095.57,55.91),(-308.14,1104.05,55.62))):
            j=[6,9][i]
            b=self.spur(run,j,-1,['South passage','Square passage'][i],[(x,z,y,2.10)],2.10,removed)
            self.span(b,.63,paint=False)
            self.tower_landing(b)
        # Short stair on the north side and the broader glass stair at the plaza.
        b=self.spur(run,5,1,'North landing',[(-283.45,1050.8,55.73,1.04)],1.04,removed)
        self.span(b,.46,[(1,b.length-1.74,b.length),(-1,b.length-1.74,b.length)],paint=False)
        self.flight('Hoehyeon stair',b.at(b.length-.05,-.52),(-270.60,50.30,1045.2),.75,2,17,[1.68,1.54,1.06])
        b=self.spur(run,14,-1,'Clock landing',[(-376.12,1113.84,53.41,1.46)],1.46,removed)
        self.span(b,.41,[(-1,0,b.length),(1,0,b.length)],paint=False)
        c=self.flight('Plaza stair',b.at(b.length-.05,-.43),(-407,40.94,1114.66),.92,4,18,[2.08,1.74,1.74,1.74,1.26])
        self.canopy(c)
        # Keep the lift to the side of the flight, away from the road.
        removed.append((-1,207.83,211.0))
        self.lift((-409.51,52.11,1114.44),40.2,1.06)
        b=self.spur(run,23,1,'Round landing',[(-558.9,1084.26,46.74,1.10)],1.10,removed)
        self.span(b,.26,[(-1,0,b.length),(1,0,b.length)],paint=False)
        self.spiral(b)
        self.span(run,1.18,removed)
        for d,ground,w in [(36,50.52,1.46),(66,49.54,1.53),(98.46,47.67,1.50),
                           (161.13,43.33,1.52),(222.69,39.44,1.67),(309.85,33.14,1.34),
                           (326.92,32.15,1.39),(383.2,29.46,1.34),(429.22,29.93,1.23),
                           (469.35,30.14,1.48),(508.58,29.73,1.53)]:
            self.pier(run,d,ground,w,355<d<500)
        self.garden(run,82.1,507.81,removed,6.03)

    def canopy(self,run):
        # Daylight through a glazed sloping roof with a shallow ridge.
        for i,(a,b) in enumerate(zip(run.s,run.s[1:])):
            for t in (-1,1):
                v=[run.at(s,t*u,2.56+.26*(1-u)) for s,u in [(a,0),(a,1),(b,1),(b,0)]]
                self.glass.face(v,None)
                self.solid.beam(v[1],v[2],.063,.087,STEEL_BRUSH)
                if not i%2:
                    self.paint.beam(add(v[1],-.12),add(v[2],-.12),.044,.048,LED_WARM)
                for j in range(ceil((b-a)/3.38)):
                    s=a+j*(b-a)/ceil((b-a)/3.38)
                    self.solid.pole(run.at(s,t*.93),run.at(s,t*.93,2.55),.05,.05,5,STEEL_BRUSH)
                    self.solid.pole(run.at(s,t,2.56),run.at(s,0,2.82),.04,.04,4,STEEL_BRUSH)

    def fork(self,run,parent,side,openings,depth,gaps,**kwargs):
        """Share one sloped edge where a branch leaves the main viaduct."""
        opening,skip,k,outer,inner,seam=fork_outline(parent,run,side)
        openings.append(opening)
        points=outer+inner+seam
        # Each of the three junctions has four outside points, two inside
        # and one joint on the existing deck. Follow the cross sections.
        # An unconstrained fan sloped 33 cm into the flat west landing.
        assert (len(outer),len(inner),len(seam))==(4,2,1)
        for indices in ((0,1,6),(1,2,6),(2,5,6),(2,4,5),(2,3,4)):
            tri=[points[i] for i in indices]
            u,v,w=map(Vector,tri)
            normal=(v-u).cross(w-u).normalized()
            assert normal.y*side > .994
            if side<0:
                tri.reverse()
            self.platform(tri)
            self.solid.face(tri,CONC_DECK)
            self.solid.face([add(p,-depth) for p in reversed(tri)],CONC_SOFFIT)
        for crossing in (outer,inner):
            for a,b in zip(crossing,crossing[1:]):
                if side<0:
                    a,b=b,a
                self.solid.rect(b,a,add(a,-depth),add(b,-depth),CONC_WHITE)
        if not skip[0][2]:
            self.rail(*outer[:2])
        self.span(run,depth,gaps+skip,first=k,**kwargs)

    def west(self):
        main=Run('Malli',WEST_WALK)
        main.normals[0]=(0,-1)
        north=Run('North',NORTH)
        south=Run('South',SOUTH)
        gaps=[]
        p=main.at(main.s[12],main.width(main.s[12])-.21)
        gaps.append((1,main.s[12]-1.42,main.s[12]+1.42))
        self.flight('West stair',p,(-835.18,30.71,1112.08),1.02,3,22,[.69,1.02,1.02,.97])
        # The lift on 495011625 runs clear of the adjacent stair.
        gaps.append((1,120.71,124.00))
        self.lift((-825.32,41.41,1130.58),29.19,1.34)
        northg=[(-1,north.s[10]-1.8,north.s[10]+1.55)]
        self.fork(Run('Lookout',LOOKOUT),north,1,northg,.72,[],paint=False,cap=True)
        self.fork(north,main,1,gaps,.82,northg,cap=True)
        self.flight('North stair',north.at(north.s[10]-.19,-2.06),(-819.7,31.97,1028.6),.96,2,22,[.8,1.3,1.38])
        sg=[]
        b=self.spur(south,3,-1,'South landing',[(-752.93,1128.85,44.77,1.76)],1.76,sg)
        b.normals[-1]=(-1,0)
        self.span(b,.69,paint=False)
        self.fork(south,main,-1,gaps,.84,sg)
        self.span(main,1.05,gaps)
        self.flight('Median stair',south.at(south.length-.14),(-792.60,30.61,1227.1),1.26,3,17,[1.48,2.58,2.58,1.27])
        for d,ground in [(37.09,30.1),(75.41,29.57),(107.0,29.25),(131.77,29.49),(163,31.24),(190,33.1)]:
            self.pier(main,d,ground,1.45)
        for run,d,ground in [(north,35.70,30.28),(north,80.03,30.39),
                             (south,36.54,29.5),(south,87.4,29.74),(south,135.47,29.79)]:
            self.pier(run,d,ground,1.26)
        self.garden(main,24.3,255.33,gaps,5.54)
        self.garden(north,28.4,94.17,northg,9.4)
        self.garden(south,21,112,sg,10.1)
        self.site=json.loads(subprocess.check_output(['node','scripts/lib/malli-paving.mjs']))
        landscape(self,self.site)
        station_roof(self)

    def write(self,root):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        stem=root/self.id
        with tempfile.TemporaryDirectory(dir=root) as tmp:
            folder=Path(tmp)
            paints(folder,self.strips,self.beds,self.lamps,self.site)
            foliage(folder)
            for part in (self.solid,self.glass,self.paint,self.tree):
                part.export(folder)
            raw=folder/'garden.glb'
            bpy.ops.export_scene.gltf(filepath=str(raw),export_format='GLB',export_yup=True,
                                      export_extras=True, export_vertex_color='ACTIVE',
                                      export_image_format='AUTO', export_animations=False)
            subprocess.run(['node_modules/.bin/gltfpack','-i',raw,'-o',stem.with_suffix('.glb'),
                            '-cc','-vp','16','-vt','13','-ke','-km'],check=True)
        meta={'coll':self.coll,'plat':self.plat}
        stem.with_suffix('.json').write_text(json.dumps({
            'anchor':self.anchor,'meta':meta,'routes':self.routes,
            'pots':len(self.beds),'lamps':len(self.lamps)
        },separators=(',',':')))
        print(self.id,stem.with_suffix('.glb').stat().st_size,'bytes',len(self.beds),'planters',
              len(self.plat),'walking surfaces',len(self.coll),'collision profiles')


def main():
    root=Path(sys.argv[sys.argv.index('--')+1])
    for id in (EAST,WEST):
        park=Park(id)
        if id==EAST:
            park.east()
        else:
            park.west()
        park.write(root)


if __name__=='__main__':
    main()
