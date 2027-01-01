"""Paint the I-Park elevations and night lighting. Every texel is procedural.

The source photos are for observation only. Two aligned PNGs let one draw
carry the curtain, the room lighting, and the grazing light on the ring.
"""
import bpy
import numpy as np

WIDTH, HEIGHT = 256, 512
# Rectangle in pixels, glazing bays and courses. The first elevation faces
# Yeongdong-daero. Its two ends share a panel, reversed for the opposite end.
PANELS = ((0,220,204,292,42,18), (204,220,52,292,9,18),
          (0,32,192,188,36,18), (192,32,64,188,9,18))
PAD = 3
QUAD = ((0,0), (1,0), (1,1), (0,1))


def field(x):
    return np.asarray(x)[..., None]


def mix(a, b, v):
    return np.asarray(a)+(np.asarray(b)-a)*field(np.clip(v,0,1))


def vary(x,y,s):
    return np.mod(np.sin(43.823*x+87.3201*y+s*4.617)*1323.59,1.)


def elevation(face, u, v):
    cols, rows = PANELS[face][-2:]
    bx, by = np.floor(cols*u), np.floor(rows*v)
    x, y = cols*u-bx, rows*v-by
    pane = vary(bx,by,face+11)
    band = np.floor((bx+(by%3))/(2+by%4))
    tenant = vary(band,by,face+9)
    floor = vary(2,by,face+6)
    # The green glass changes to almost black on the north end. A pale sky,
    # the towers across the boulevard and reflections of the narrow mullions.
    sx = u+.086*v+.015*pane
    street = .43+.25*v-.17*np.sin(5.8*sx+face)
    day = mix([55,83,92],[146,186,213], street+.29*v)
    night = mix([27,38,48],[66,93,106], .25+.45*v-.17*np.sin(5.8*sx+face))
    for i,(centre,radius,top) in enumerate(((.235,.091,.57),(.49,.105,.31),(.826,.143,.43))):
        dx = sx-centre
        at = (np.abs(dx)<radius)&(v<top+dx*.18)
        relief = 1-.16*((v*66)%1<.3)-.23*(dx>.17*radius)
        echo = mix([32,50,56],[72,94,111],v*2)*field(relief)
        day = np.where(field(at),echo,day)
        dot = (vary(np.floor(dx*80),np.floor(v*50),face+i)>.72)&(v*50%1<.43)
        far = mix([34,48,62],[106,88,68],dot*.73)*field(relief)
        night = np.where(field(at),far,night)
    if face==0:
        zone = np.clip((u-.36)*18,0,1)
        day *= field(.59+.41*zone+.095*np.sin(u*3.1))
        day = mix(day,[183,199,193], .26*zone)
        night *= field(.77+.20*zone)
        # The white diagonal bands behind the louvres, and a softer shadow
        # from the exterior ring, are especially apparent in oblique views.
        net = ((u*11.2+v*15.8)%1<.107)|(np.abs(np.mod(u*6-v*9,1)-.50)<.032)
        mask = net&(u>.297)&(v<.81)&(v>.18)
        day = mix(day, [201,212,214],mask*.19)
        night = mix(night,[148,171,175],mask*.19)
        d = np.hypot((u-.585)*69.77,(v-.553)*87.9)
        day *= field(1-.22*np.exp(-((d-30.6)/1.46)**2))
        glow = .46*np.exp(-((d-30.0)/2.2)**2)
        glow += .32*np.clip((31-d)/9,0,1)*(.74+.18*np.cos(v*17+u*6))
        night = mix(night,[158,186,182],glow)
        day = mix(day, [177,201,212], np.clip((31-d)/8,0,1)*.23)
    if face==1:
        day = mix(day,[145,179,172],.35+.18*u)
        night = mix(night,[52,77,86],.25+.25*u)
    if face==2:
        day *= .76
        night *= .79
    # Variability belongs to groups of rooms, not independent bright dots.
    # Blinds, task lights, silhouettes and the opaque slab interrupt them.
    target = .81-.43*floor
    if face==0:
        target -= (d<29)*.11
        target += .28*(by<3)+.16*(u<.25)
    occupied = (tenant>target)&(pane>.084)
    tone = mix([194,218,217],[248,204,150],vary(band,by,face+8))
    light = (.21+.45*tenant+.13*pane+.23*floor)*(.69+.31*y)
    awning = (y>.46+pane*.53)&(tenant<.895)
    light *= np.where(awning,.50+.14*np.cos(71*y),1.)
    low = (y<.34+.15*pane)&(abs(x-.5)<.36)
    light *= np.where(low,.32,1.)
    light += .37*((y>.59)&(y<.70)&~awning&((x<.66)|(pane>.8)))
    window = (y>.19)&(y<.763)
    lit = occupied&window
    day = mix(day,[155,166,159],lit*(.04+.10*light))
    night = np.where(field(lit),mix([27,38,45],tone,light),night)
    day *= field(.94+.11*pane-.135*(~window))
    night *= field(.92+.10*pane-.16*(~window))
    # The front mullions are also relief geometry. Smaller elevations and
    # intermediate spandrel joints read directly from the atlas.
    joint = (y<.072)|(y>.961)|((face!=0)&(x<.15))
    seam = np.where(joint,.49,1.)
    day *= field(seam)
    night *= field(seam)
    return day,night


# Albedo and night reflection or lamp, from left to right on the bottom strip.
RIM, RED, LOUVRE, LETTER, SHAFT, COPING, LAMP, DARK = range(8)
SWATCH = (
    ([218,224,225], [195,207,189]), ([180,43,61], [133,30,45]),
    ([182,49,64], [111,25,38]), ([245,242,224], [255,242,213]),
    ([207,211,205], [135,132,116]), ([148,166,176], [90,119,128]),
    ([232,218,192], [252,201,135]), ([85,55,64], [80,34,45]),
)


def images():
    arrays = [np.zeros((HEIGHT,WIDTH,3),np.float32) for _ in range(2)]
    for n,(l,b,w,h,_,_) in enumerate(PANELS):
        j,i = np.mgrid[0:h,0:w]
        u,v = [np.clip((x+.5-PAD)/(size-2*PAD),.001,.999) for x,size in ((i,w),(j,h))]
        for a,q in zip(arrays,elevation(n,u,v)):
            a[b:b+h,l:l+w] = q
    y,x = np.mgrid[0:32,0:32]
    for i,(albedo,light) in enumerate(SWATCH):
        f = (.71+.28*y/32+.065*np.cos(x*.18)) if i in (RIM,SHAFT,COPING) else 1
        arrays[0][:32,i*32:i*32+32] = np.asarray(albedo)*field(f)
        arrays[1][:32,i*32:i*32+32] = np.asarray(light)*field(f)
    for name,a in zip(('Tangent_Glass','Tangent_Offices'),arrays):
        rgba = np.ones((HEIGHT,WIDTH,4),np.float32)
        rgba[:,:,:3] = np.clip(np.rint(a/5)*5,0,255)/255
        img = bpy.data.images.new(name,width=WIDTH,height=HEIGHT,alpha=False)
        img.pixels.foreach_set(rgba.ravel())
        img.update()
        img.file_format = 'PNG'
        img.pack()
        yield img


def panel(face,left=0,right=1,bottom=0,top=1):
    l,b,w,h = PANELS[face][:4]
    return [((l+PAD+(w-2*PAD)*(left+(right-left)*x))/WIDTH,
             (b+PAD+(h-2*PAD)*(bottom+(top-bottom)*y))/HEIGHT) for x,y in QUAD]


class Curtain:
    def __init__(self):
        self.name = 'Tangent_Glow_Offices'
        self.points,self.faces,self.uv = {},[],[]

    def add(self,vertices,tile,gain=1):
        if isinstance(tile,int):
            tile = [((tile*32+6+20*u)/WIDTH, (6+20*v)/HEIGHT) for u,v in QUAD]
        self.faces.append(tuple(self.points.setdefault((x,-z,y),len(self.points)) for x,y,z in vertices))
        self.uv.extend(tile[:len(vertices)])

    def emit(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(list(self.points),[],self.faces)
        mesh.update()
        layer = mesh.uv_layers.new(name='Curtain')
        assert len(layer.data)==len(self.uv)
        layer.data.foreach_set('uv',np.asarray(self.uv,np.float32).ravel())
        material = bpy.data.materials.new(self.name)
        material.use_backface_culling = True
        material.use_nodes = True
        tree = material.node_tree
        shader = tree.nodes.get('Principled BSDF')
        shader.inputs['Metallic'].default_value = .26
        shader.inputs['Roughness'].default_value = .285
        for attr,img in zip(('Base Color','Emission Color'),images()):
            tex = tree.nodes.new('ShaderNodeTexImage')
            tex.image = img
            tree.links.new(tex.outputs['Color'],shader.inputs[attr])
        shader.inputs['Emission Strength'].default_value = 1
        mesh.materials.append(material)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name,mesh))
        mesh.calc_loop_triangles()
        return len(mesh.loop_triangles)
