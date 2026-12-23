"""Upper frontage of Superior Tower in Daechi-dong. See station_superior.md.
The street polygon keeps its original shops, terrain, collision and roof.
December 2026: framed windows, corner stones, glazing bars, pediments and
brackets are geometry. The bay rhythm comes from station_superior.md. The Esri
World Imagery view was compared by eye (pale stone, thick parapet). It does not
show these three walls, so the depth and width of every trim are estimates.
"""
import math
from math import cos, hypot, pi, sin
from pathlib import Path
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw, ImageOps

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_coex import Layer, UV

# Only these three walls in c_14_12, building 58. Adjacent points
# establish the mitres where the cladding turns onto the side reveals.
X, Z = 7410.177778, 6483.622222
EDGE = [(7404.5,6486.1), (7397.4,6468), (7410.7,6463.9),
        (7416.6,6465.4), (7428.3,6494.8), (7411.7,6501.3)]
skin = Layer('Superior limestone and display',.46,.11,1.86)
NORMALS = {}
TOP = 71.1
SILL = 6.92
BELT = 55.82
LINTEL = 65.47
UP = (0,1,0)


def wave():
    # Original graphic across the convex LED. The campaign copy and
    # commercial marks are omitted. Blue follows the June 2025 image.
    im=Image.new('RGB',(148,108))
    for x in range(148):
        for y in range(108):
            u,v=x/147,y/107
            band=math.exp(-((u-.19)/.49)**2)
            k=.5+.5*cos(4*u-3*v)
            col=(7+13*k,32+65*k+42*band,113+82*k+50*band)
            im.putpixel((x,y),tuple(round(q) for q in col))
    d=ImageDraw.Draw(im)
    for i in range(35):
        a=i/34
        y=lambda x: round(65+13*cos(x*.053-.8+a*3)+11*sin(x*.023+.1)-18*a)
        line=[(x,y(x)) for x in range(148)]
        c=(11+round(40*a),64+round(119*a*a),170+round(76*a))
        d.line(line,c,width=2)
    for j in range(3):
        d.line([(x,round(53+12*cos(x*.058+1.4)+9*sin(x*.036+.3)+j*4))
                for x in range(148)],['#bcf5f7','#5fc1eb','#2588d2'][j])
    for i in range(62):
        x,y=37*i%144,23*i%54
        if i%4:
            d.point((x,y),'#90bbef')
    return im


def clock():
    # Fixed hands and indices. The dial represents its appearance in
    # the reference, independent of in-game time of day.
    n=320
    dial=Image.new('RGB',(n,n),'#d3ccbc')
    d=ImageDraw.Draw(dial)
    d.ellipse((4,4,315,315),'#ebe9dd',outline='#242f33',width=7)
    def hand(t,length):
        return 160+length*sin(2*pi*t),160-length*cos(2*pi*t)
    for j in range(60):
        t=j/60
        d.line([hand(t,112 if j%5==0 else 137),hand(t,144)],'#131c23',11 if j%5==0 else 3)
    d.line([hand(.29,-18),hand(.29,83)],'#1a2228',13)
    d.line([hand(.486,-21),hand(.486,113)],'#203037',9)
    d.ellipse((148,148,172,172),'#3b494e')
    d.ellipse((154,154,166,166),'#a4aeab')
    return dial.resize((80,80),Image.Resampling.LANCZOS)


def arc():
    # Radial glazing bars line the arch. Each opening sits on a paired
    # narrow window and a shallow triangular pediment.
    im=Image.new('RGB',(192,357),'#b5afa2')
    d=ImageDraw.Draw(im)
    for y in range(0,357,25):
        d.line((0,y,191,y),'#a19d95',2)
    for i in range(4):
        d.rectangle((i*7,110,191-i*7,199),['#82796b','#dfd6c0','#a5a49c','#243038'][i])
    for radius,fill in [(91,'#817c73'),(88,'#d3cdbc'),(82,'#aea798'),(75,'#243137'),(69,'#366176')]:
        d.pieslice((96-radius,111-radius,96+radius,111+radius),180,360,fill)
    d.rectangle((27,116,165,193),'#33566a')
    d.polygon([(29,188),(144,118),(160,117),(161,135),(57,191)],fill='#497189')
    d.line((15,199,177,199),'#d7d4ca',6)
    d.polygon([(13,231),(96,203),(179,231)],fill='#726855')
    d.polygon([(19,231),(96,211),(173,231)],fill='#d0c9bb')
    for a,b in [(19,38),(42,93),(98,149),(154,173)]:
        d.rectangle((a,237,b,332),'#2f4651',outline='#806d55',width=4)
        d.line((a+4,244,b-3,244),'#6e8e9e',4)
        d.line((a+4,307,b-3,294),'#3d5a6e',6)
    return im.resize((64,119),Image.Resampling.LANCZOS)


def office(key):
    im=Image.new('RGB',(38,50),'#c8c1b3')
    d=ImageDraw.Draw(im)
    if key=='sash':
        for h in (3,14,25,36,47):
            d.line((0,h,37,h),'#b8b3aa')
        d.rectangle((7,8,30,40),'#958b79')
        d.rectangle((8,8,29,38),'#484746')
        d.rectangle((10,11,27,37),'#344d59')
        for h in range(11,38):
            t=(h-11)/26
            d.line((10,h,27,h),tuple(round(a*(1-t)+b*t) for a,b in zip((82,116,133),(41,60,70))))
        d.line((10,13,27,13),'#61798a')
        d.line((10,20,27,20),'#22323a')
        d.line((18,11,18,37),'#22323a')
        d.line((9,35,28,35),'#192930')
        d.line((7,39,30,39),'#d3cdbd')
    else:
        im.paste((11,14,20),(0,0,38,50))
        warm=key=='desk'
        d.rectangle((10,11,27,36),'#974d28' if warm else '#608392')
        d.rectangle((11,15,26,30),'#ad763e' if warm else '#7d9ba9')
        for x in (11,20):
            d.rectangle((x,14,x+6,15),'#ffe8bc' if warm else '#c3edff')
        d.rectangle((13,27,27,35),'#263536')
        d.rectangle((15,23,21,26),'#273235')
        d.line((14,31,27,31),'#543219')
    return im


def atlas():
    im=Image.new('RGB',(256,256),'#151e22')
    def put(key,t,x,y):
        w,h=t.size
        pad=ImageOps.expand(t,2)
        for i in (0,1):
            pad.paste(t.crop((0,0,1,h)),(i,2))
            pad.paste(t.crop((w-1,0,w,h)),(w+2+i,2))
            pad.paste(pad.crop((0,2,w+4,3)),(0,i))
            pad.paste(pad.crop((0,h+1,w+4,h+2)),(0,h+2+i))
        im.paste(pad,(x-2,y-2))
        UV[key]=((x+.5)*4,(y+.5)*4,(w-1)*4,(h-1)*4)
    put('blue',wave(),4,4)
    put('clock',clock(),164,4)
    face=clock().resize((34,34),Image.Resampling.LANCZOS)
    put('dial',face.point(lambda v:round(v*.38)),164,88)
    put('arc',arc(),4,126)
    for j,k in enumerate(('sash','desk','cool')):
        put(k,office(k),78+j*47,126)
    stone=Image.new('RGB',(142,39),'#c3bcaf')
    d=ImageDraw.Draw(stone)
    for j in range(4):
        d.line((0,j*10,141,j*10),'#b7b2a7')
        for i in range(19*j%12,142,24):
            d.line((i,j*10,i,j*10+9),'#aca79d')
    put('stone',stone,78,184)
    for j,(key,c) in enumerate([('dark','#1c2a31'),('basalt','#454844'),('lip','#a3917c'),
                                ('pale','#dfd6c6'),('trim','#898b84'),('off','#0c1017'),
                                ('reflected','#48433a'),('glow','#9fa59a')]):
        x=76+22*j
        im.paste(c,(x,231,x+21,253))
        UV[key]=((x+10)*4,242*4,0,0)
    return im


class Facade:
    def __init__(self,i):
        def normal(a,b):
            dx,dz=b[0]-a[0],b[1]-a[1]
            w=hypot(dx,dz)
            return Vector((dz/w,0,-dx/w))
        def mitre(n):
            return (n+self.n)/(1+n.dot(self.n))
        a,b=EDGE[i:i+2]
        self.n=normal(a,b)
        self.left=mitre(normal(EDGE[i-1],a))
        self.right=mitre(normal(b,EDGE[i+2]))
        self.start=Vector((a[0]-X,0,a[1]-Z))
        self.axis=Vector((b[0]-a[0],0,b[1]-a[1]))
        self.w=self.axis.length

    def at(self,u,h,d):
        f=u/self.w
        return self.start+self.axis*f+Vector((0,h,0))+self.left.lerp(self.right,f)*d

    def panel(self,a,b,y,h,d,key,light='off'):
        pts=[self.at(u,v,d) for u,v in [(b,y),(a,y),(a,h),(b,h)]]
        skin.panel(pts,self.n,key,lit=light)

    def sill(self,a,b,h,back,front,key):
        points=[self.at(u,h,d) for u,d in [(a,back),(b,back),(b,front),(a,front)]]
        skin.panel(points,(0,front-back,0),key,lit='off')

    def band(self,y,h,d,key):
        self.panel(0,self.w,y,h,d,key)
        self.sill(0,self.w,y,d,.086,'basalt')
        self.sill(0,self.w,h,.086,d,'pale')

    def side(self,u,y,h,back,front,sign,key):
        points=[self.at(u,v,d) for v,d in [(y,back),(h,back),(h,front),(y,front)]]
        skin.panel(points,self.axis*sign,key,lit='off')

    def bar(self,p,q,width,d,key='dark',light='off'):
        # A flat glazing bar or raking moulding between two wall points.
        dx,dy=q[0]-p[0],q[1]-p[1]
        k=width/2/hypot(dx,dy)
        ox,oy=-dy*k,dx*k
        pts=[self.at(u,h,d) for u,h in [(p[0]+ox,p[1]+oy),(p[0]-ox,p[1]-oy),
                                         (q[0]-ox,q[1]-oy),(q[0]+ox,q[1]+oy)]]
        skin.panel(pts,self.n,key,lit=light)

    def window(self,a,b,low,high):
        # Stone surround. The pane stays back on the plane of the wall.
        for u,v in [(a-.17,a),(b,b+.17)]:
            self.panel(u,v,low,high,.225,'pale')
            self.side(u,low,high,.109,.225,-1,'trim')
            self.side(v,low,high,.109,.225,1,'trim')
        self.panel(a-.26,b+.26,high,high+.19,.26,'pale')
        self.sill(a-.26,b+.26,high,.26,.109,'basalt')
        self.sill(a-.26,b+.26,high+.19,.109,.26,'pale')
        self.panel(a-.24,b+.24,low-.15,low,.26,'pale')
        self.sill(a-.24,b+.24,low,.109,.26,'pale')

    def quoins(self,end):
        # Long and short blocks up the turn of the wall.
        for i in range(20):
            y=SILL+.3+(BELT-SILL-.6)*i/20
            w=.34 if i%2 else .23
            a,b=(0,w) if end<0 else (self.w-w,self.w)
            self.panel(a,b,y+.04,y+2.37,.185,'pale')
            self.side(b if end<0 else a,y+.04,y+2.37,.109,.185,-end,'trim')

    def opening(self,a,b):
        self.panel(a,b,BELT,LINTEL,.116,'arc')
        w=b-a
        mid=(a+b)/2
        rx,ry=.36*w,1.69
        for r in (.36,.68):
            for i in range(6):
                t,v=i*pi/6,(i+1)*pi/6
                self.bar((mid+rx*r*cos(t),62.48+ry*r*sin(t)),(mid+rx*r*cos(v),62.48+ry*r*sin(v)),.07,.165)
        for i in range(1,6):
            t=i*pi/6
            self.bar((mid+rx*.36*cos(t),62.48+ry*.36*sin(t)),(mid+rx*cos(t),62.48+ry*sin(t)),.07,.165)
        self.bar((mid-rx,62.5),(mid+rx,62.5),.11,.17)
        for u in (mid-w*.13,mid+w*.13):
            self.bar((u,60.05),(u,62.5),.08,.17)
        for sign in (-1,1):
            self.bar((mid+sign*.42*w,59.3),(mid,59.86),.16,.235,'pale')
        self.panel(mid-.42*w,mid+.42*w,59.16,59.3,.25,'pale')
        self.sill(mid-.42*w,mid+.42*w,59.16,.25,.116,'basalt')
        for px in (40,95.5,151):
            u=a+w*px/192
            self.panel(u-.07,u+.07,56.4,59.16,.19,'pale')
        last=None
        for i in range(9):
            t=i*pi/8
            p=[self.at(a+w*(.5+r*cos(t)),62.48+4.54*r*sin(t),d)
               for r,d in [(.395,.13),(.395,.242),(.456,.242)]]
            if last:
                skin.panel([last[1],p[1],p[2],last[2]],self.n,'pale',lit='reflected')
                skin.panel([last[0],p[0],p[1],last[1]],-self.axis*cos(t)-Vector(UP)*sin(t),'lip',lit='off')
            last=p
        for u in (a+.078*w,b-.078*w):
            self.panel(u-.109,u+.109,56.05,62.47,.243,'pale')
            self.panel(u-.16,u+.16,62.11,62.48,.265,'lip')
        self.sill(a+.11*w,b-.11*w,60.03,.127,.275,'trim')


def envelope():
    for i,(bays,arches) in enumerate([(5,3),(1,1),(11,6)],1):
        f=Facade(i)
        w=f.w/bays
        for row in range(12):
            y=SILL+(BELT-SILL)*row/12
            h=SILL+(BELT-SILL)*(row+1)/12
            for j in range(bays):
                a,b=j*w,(j+1)*w
                tone=(j*3+row*11+i*5+row*j)%27
                light='off' if tone>6 else 'desk' if tone%2 else 'cool'
                f.panel(a,b,y,h,.109,'sash',light)
                # Nothing is framed behind the curved display.
                hidden=5<=row<=8 and (i==2 or i==3 and a<12.6)
                if not hidden:
                    f.window(a+w*.215,a+w*.785,y+(h-y)*.225,y+(h-y)*.84)
                    if i==2:
                        for u in (w*.3575,w*.6425):
                            f.panel(u-.06,u+.06,y+(h-y)*.225,y+(h-y)*.84,.17,'dark')
            if row in (0,3,5,7,9):
                f.band(y,y+.118,.22,'lip')
        for j in range(arches):
            f.opening(j*f.w/arches,(j+1)*f.w/arches)
        f.panel(0,f.w,LINTEL,TOP,.094,'stone')
        for y in (BELT,LINTEL,TOP-.33):
            f.band(y-.13,y+.012,.279,'lip')
            f.band(y+.012,y+.33,.408,'pale')
        for end in (-1,1):
            f.quoins(end)
        # Brackets carry the projecting stone below the parapet.
        n=round(f.w/1.15)
        for j in range(n):
            mid=f.w*(j+.5)/n
            f.panel(mid-.13,mid+.13,TOP-.78,TOP-.46,.3,'pale')
            for sign in (-1,1):
                f.side(mid+sign*.13,TOP-.78,TOP-.46,.094,.3,sign,'trim')
        # A few short dentils catch the light above each arch.
        for j in range(arches*5):
            mid=f.w*(j+.5)/(arches*5)
            f.panel(mid-.107,mid+.107,LINTEL-.28,LINTEL-.13,.218,'trim')
    # Terminate the upper cladding on the two retained service walls.
    for f,u,sign in [(Facade(1),0,-1),(Facade(3),Facade(3).w,1)]:
        skin.panel([f.at(u,h,d) for h,d in [(SILL,0),(SILL,.114),(TOP,.114),(TOP,0)]],
                   sign*f.axis,'lip',lit='off')


def dial():
    f=Facade(2)
    u,h=f.w*.5,68.12
    prev=None
    for i in range(25):
        t=i*pi/12
        points=[f.at(u+r*cos(t),h+r*sin(t),d)
                for r,d in [(2.12,.093),(2.12,.274),(1.99,.329),(1.946,.316)]]
        uv=(.5+.497*cos(t),.5+.497*sin(t))
        if prev:
            for j,key in enumerate(['trim','dark','basalt']):
                normal=f.axis.normalized()*cos(t)+Vector(UP)*sin(t) if not j else f.n
                skin.panel([prev[j],points[j],points[j+1],prev[j+1]],normal,key,lit='off')
            skin.panel([prev[3],points[3],f.at(u,h,.316)],f.n,'clock',[prior,uv,(.5,.5)],'dial')
        prev,prior=points,uv


def display():
    a,b=Facade(2),Facade(3)
    # Set the wide arc on the mitred corner between the chamfer and
    # eastern face. One UV runs along the casing without a repeat.
    def rail(d):
        p=a.at(a.w-1.64,0,d)
        q=a.at(a.w,0,d)
        r=b.at(1.64,0,d)
        return [a.at(0,0,d)]+[p*(1-t)**2+q*(2*t*(1-t))+r*t*t
                               for t in (i/7 for i in range(8))]+[b.at(12.53,0,d)]

    outer,inner=rail(.95),rail(.117)
    dist=[0.]
    for l,r in zip(outer,outer[1:]):
        dist.append(dist[-1]+(r-l).length)
    normals=[a.n]+[a.n.lerp(b.n,i/7).normalized() for i in range(8)]+[b.n]
    lo,hi=26.98,44.41
    for i in range(1,len(outer)):
        p,q=outer[i-1],outer[i]
        v,w=1-dist[i-1]/dist[-1],1-dist[i]/dist[-1]
        start=len(skin.verts)
        n=normals[i]+normals[i-1]
        corners=[p+Vector(UP)*lo,q+Vector(UP)*lo,q+Vector(UP)*hi,p+Vector(UP)*hi]
        skin.panel(corners,n,'blue',[(v,0),(w,0),(w,1),(v,1)])
        for k in range(start,start+4):
            x,z,_=skin.verts[k]
            j=i-1 if hypot(x-p.x,z+p.z)<.02 else i
            NORMALS[k]=Vector((normals[j].x,-normals[j].z,0))
        for h,s in [(lo,-1),(hi,1)]:
            base=Vector(UP)*h
            lip=Vector(UP)*(h+s*.245)
            skin.panel([p+base,q+base,q+lip,p+lip],n,'dark',lit='off')
            skin.panel([p+lip,q+lip,inner[i]+lip,inner[i-1]+lip],(0,s,0),'trim',lit='off')
    for i,axis in [(0,-a.axis),(-1,b.axis)]:
        skin.panel([p+Vector(UP)*h for h in (lo-.245,hi+.245)
                    for p in ([inner[i],outer[i]] if h<lo else [outer[i],inner[i]])],
                   axis,'basalt',lit='off')


def material(image):
    skin.build(image)
    mesh=bpy.data.objects[skin.name].data
    mesh.materials[0]['receiveShadow']=True
    values=[None]*len(mesh.vertices)
    for q in mesh.polygons:
        for i in q.vertices:
            values[i]=NORMALS.get(i,q.normal)
    mesh.shade_smooth()
    mesh.normals_split_custom_set_from_vertices(values)


def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as temp:
        png=Path(temp)/'superior.png'
        atlas().save(png)
        envelope()
        dial()
        display()
        material(bpy.data.images.load(str(png)))
        raw=Path(temp)/'superior.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw),export_format='GLB',export_yup=True,export_extras=True,
                                  export_animations=False,export_cameras=False,export_lights=False)
        subprocess.run(['node_modules/.bin/gltfpack','-i',raw,'-o',out,'-ke','-km','-cc',
                        '-vp','15','-vt','15','-vn','8'],check=True)


if __name__=='__main__':
    export(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'public/models/heroes/samseong-superior.glb')
