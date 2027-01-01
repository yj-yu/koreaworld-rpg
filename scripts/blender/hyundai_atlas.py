"""Procedural surface maps for the Hyundai Trade Center store.

The two aligned 512px PNGs are baked in Blender. No source image, logo,
animation, per-frame lookup or extra render pass is used by the game.
"""
import bpy
import numpy as np

SIZE, PAD = 512, 4
# Left edge, bottom, width, height. The LED ribbon crosses the curved corner
# once, so its texture coordinates are continuous along that whole path.
POSTER, FRONT, SIDE, SHOP, INSET, CROWN, LIFT, ENTRY, REVEAL = range(9)
RECT = [(0,0,256,256), (0,256,256,256), (256,256,224,256),
        (256,0,256,128), (256,128,128,128)]
RECT.extend((384,128+i*32,128,32) for i in range(4))
CYAN, GOLD, IVORY, CHAMPAGNE, SOFT, AMBER, STEEL, DARK = range(9,17)
RECT.extend((480,256+i*32,32,32) for i in range(8))
SWATCH = [
    ([53,181,201], [38,196,228]), ([239,198,138], [244,183,98]),
    ([247,247,239], [244,242,224]), ([219,202,170], [154,111,70]),
    ([242,228,189], [246,219,167]), ([180,122,73], [161,104,56]),
    ([165,184,189], [62,75,81]), ([42,39,41], [26,22,26]),
]
QUAD = ((0,0),(1,0),(1,1),(0,1))


def uv(tile, a=0, b=1, lo=0, hi=1):
    x,y,w,h = RECT[tile]
    return [((x+PAD+(w-2*PAD)*(a+s*(b-a)))/SIZE,
             (y+PAD+(h-2*PAD)*(lo+t*(hi-lo)))/SIZE) for s,t in QUAD]


def channel(v):
    return np.asarray(v)[...,None]


def mix(a,b,t):
    return np.asarray(a)+(np.asarray(b)-a)*channel(np.clip(t,0,1))


def noise(x,y,n=0):
    return np.mod(np.sin(26.7*x-31.52*y+n*1.6)*1934.71,1)


def falloff(delta,scale):
    return np.exp(-(delta/scale)**2)


def silk(x,y,alternate):
    """A study of three crossed pleats, with a luminous woven selvedge."""
    s = -.22 if alternate else .07
    a = x-.44+.27*np.cos(4.6*y+3.43*x+s)
    b = y-.64+.26*np.cos(4.2*x+3.8*y-s)
    t = .14+falloff(a+.24,.31)+.22*y
    palette = ([14,30,54],[83,34,89],[240,129,85]) if alternate else (
        [43,7,35],[137,13,66],[232,58,52])
    c = mix(palette[0],palette[1],t)
    c = mix(c,palette[2],.77*falloff(b,.31))
    for i in range(3):
        # The back pleat folds into the centre. A taper at each fold
        # separates the illuminated lip from the much darker underside.
        q,u = (1-x,y) if i==1 else (x,1-y) if i==2 else (x,y)
        v = u+.37*q
        line = .55+.24*np.cos(4.4*v+(.26 if i==1 else 1.1)+s)
        width = .054+.16*(.52+.48*np.cos(6.2*v-1.8))
        f = (q-line+(i-1)*.24)/width
        k = np.clip((1-np.abs(f))/.041,0,1)
        c *= channel(1-.37*falloff(f+.93,.39))
        pleat = mix([60,11,51],[220,31,71],(.58+.41*np.sin(3.27*f+1.9*v))*(.56+.52*v))
        pleat = mix(pleat,[252,142,85],falloff(f-.236,.38)*(.72+.25*np.cos(v*8)))
        pleat = mix(pleat,[252,227,203],falloff(f-.315,.16)*(.68+.32*np.sin(6.31*v)))
        pleat = mix(pleat,[255,186,139],.88*falloff(f-.83,.032))
        c = mix(c,pleat,k)
        c += channel(78*falloff(f-.84,.12))*[1,.36,.074]
        # A slightly translucent sweep of fine threads beyond the edge.
        for j in range(4):
            c += channel((62-8*j)*falloff(q-line+(i-1)*.24-width*(1.15+j*.17),.0026))*[1,.47,.18]
    r = np.hypot(x-.62,y-.57)
    c += channel(falloff(r,.26))*[66,16,9]
    if alternate:
        c = mix(c[...,::-1],c,.55)
    return mix(c,[248,188,175],.09), c*.963


def stone(u,v,north):
    # Reflective ceramic courses. The upper panels catch more sky. Ochre
    # tiles near the street pick up diffuse light from the entrance.
    x,y = np.floor(u*26),np.floor(v*63)
    grain = noise(x,y,north)
    knee = .44+.06*u
    sheen = .18*falloff(u-(.28 if north else .12),.16)+.2*v
    a = mix([128,104,88],[209,195,178],.16+.35*v+.076*grain)
    a = mix(a,[200,198,193],np.clip((v-knee)*4,0,.76))
    a = mix(a,[192,209,225],sheen)
    b = mix([67,44,36],[105,88,78],.12+.81*v+.1*grain)
    b = mix(b,[76,78,97],np.clip((v-knee)*2.4,0,.48))
    b += channel(.14*falloff(u-.44,.25))*[104,112,122]
    # Staggered joints, pale vertical masonry cuts, and dim echoes of the
    # offices across Teheran-ro. Different fields on the two elevations.
    sky = ((v<.31+.12*np.cos(u*19+.6))&(u>.06)&(u<.93))
    echo = sky&((u*94%1)<.43)&(noise(np.floor(u*94),y+23)>.62)
    a = mix(a,[93,105,120],sky*.108)
    b = mix(b,[123,118,106],echo*.31)
    seam = ((v*63)%1<.097)|((u*26)%1<.045)
    a *= channel(.983+.031*grain-.085*seam)
    b *= channel(.963+.047*grain-.093*seam)
    if not north:
        # Indirect warmth at the two portals and the inset screen reveal.
        b += channel(falloff(u-.51,.24)*falloff(v-.13,.143))*[47,29,19]
        glow = falloff(u-.236,.177)*falloff(v-.337,.177)
        b += channel(glow)*[29,8,11]
    dx = u if north else 1-u
    bleed = falloff(dx,.166)*falloff(v-.601,.422)
    b += channel(bleed)*[49,9,14]
    return a,b


def gallery(x,y):
    """Display cases, hanging lamps, vitrines, door returns and glass."""
    bay = np.floor(x*6)
    q = (x*6)%1
    level = noise(bay,3)
    wall = mix([93,70,52],[231,204,155],.24+.37*y+.30*level)
    wall += channel(.25*np.cos(y*5+x*26))*[45,42,41]
    wall = mix(wall,[57,47,45],.67*(y>.76+.036*np.cos(15*x)))
    wall = mix(wall,[238,194,118],.67*falloff(y-.776,.042))
    wall = mix(wall,[255,240,207],.96*falloff(y-.751,.0063))
    # Brass uprights and four recessed shelves with different merchandise.
    panel = (q>.092)&(q<.92)&(y>.16)&(y<.626)&(bay%3!=1)
    row = 4*(y-.167)/.46
    shelf = row%1
    n = noise(np.floor(q*8)+19*bay,np.floor(row))
    case = mix([98,63,37],[243,175,88],.31+.65*shelf)
    case = mix(case,[255,234,179],falloff(shelf-.84,.087))
    body = (shelf<.23+.41*n)&(shelf>.066)&(q*8%1>.19)
    case = mix(case,mix([63,47,39],[253,224,161],n),body)
    case = mix(case,[48,36,30],shelf<.07)
    wall = np.where(channel(panel),case,wall)
    wall = mix(wall,[39,29,29],(q<.045)|(q>.96))
    post = (np.abs(q-.50)<.016)&(y>.58)&(bay%3==1)
    wall = mix(wall,[57,43,38],post)
    light = np.hypot((q-.50)*.36,y-.61)
    wall = mix(wall,[255,241,198],(bay%3==1)*falloff(light,.064))
    counter = (y<.275)&(np.abs(q-.51)<.4)&(bay%3==1)
    wall = mix(wall,[64,52,44],.8*counter)
    wall = mix(wall,[248,225,186],counter*falloff(y-.251,.024))
    # Recessed entry and vestibule glazing. Counter and shelf bays stay to
    # the sides. Smaller light rows recede toward the far wall of the hall.
    d = np.abs(q-.5)
    dome = np.clip(.37+y*.76+.14*np.sin(q*7+bay),0,1)
    vestibule = mix([43,36,38],[177,126,92],dome)
    floor = mix([91,72,57],[201,167,139],.68*falloff(q-.49,.27)+.13)
    vestibule = np.where(channel(y<.31),floor,vestibule)
    for cut in (.17,.32,.45):
        post = (np.abs(d-cut)<.018)&(y>.33-d*.27)&(y<.58+d*.55)
        vestibule = mix(vestibule,[54,42,38],post)
    for gap,level in ((.29,.79),(.191,.702),(.127,.642),(.078,.61)):
        light = falloff(y-level,.011)
        vestibule = mix(vestibule,[255,223,172],light*(d<gap))
        vestibule += channel(falloff(y-level,.06)*falloff(d-gap,.156))*[44,36,29]
        floor_light = falloff(y-(.36-(level-.58)),.021)
        vestibule += channel(floor_light*falloff(d-gap,.08))*[32,21,17]
    vestibule = mix(vestibule,[50,50,56],(d<.157)&(y>.305)&(y<.57))
    vestibule = mix(vestibule,[212,190,148],(d<.137)&(y>.538)&(y<.544))
    wall = np.where(channel(bay%3==1),vestibule,wall)
    # An occasional sparse display beneath spotlights, breaking the rhythm
    # of the stocked cases. Lit plinths, a garment rail and simple silhouettes.
    field = mix([58,42,40],[203,165,121],.09+.55*y+.43*falloff(d,.151))
    field = mix(field,[93,68,49],y<.243)
    for center in (.266,.685):
        a = q-center
        body = (y>.296)&(y<.56)&(np.abs(a)<.117+.045*np.cos(y*36))
        field = mix(field,[222,203,174] if center<.5 else [66,44,49],body)
        rail = (np.abs(a)<.016)&(y>.55)&(y<.627)
        field = mix(field,[225,177,117],rail)
        light = falloff(a,.13)*falloff(y-.684,.068)
        field = mix(field,[255,226,170],light)
    field = mix(field,[234,179,104],(d<.39)&(np.abs(y-.63)<.007))
    field = mix(field,[254,214,162],(d<.44)&(np.abs(y-.24)<.009))
    wall = np.where(channel((bay==2)|(bay==5)),field,wall)
    # Reflections of the avenue and receding bands of the ceiling.
    reflected = (y<x*.32+.33)&(x*6%1<.715)
    glass = mix([59,76,83],[134,162,173],y+.15*np.cos(32*x+y*4))
    glass *= channel(1-.32*reflected)
    day = mix(glass,wall,.47-.14*np.sin(x*12+y*3))
    glow = mix(wall,[49,59,72],.18+.25*reflected)
    for dx in [.017,.214,.703]:
        f = falloff(x-dx-.077*y,.026)
        day = mix(day,[220,229,229],.264*f)
        glow = mix(glow,[240,224,214],.157*f)
    return day,glow


def glazing(tile,u,v):
    k = np.floor(8*u)
    q = noise(k,6,tile)
    a = mix([42,52,65],[132,155,168],.12+.49*v+.22*q)
    b = mix([28,32,41],[75,92,106],q*.58+.05*v)
    if tile==REVEAL:
        return mix(a,[85,58,45],.58),mix(b,[132,90,54],.204)
    if tile==ENTRY:
        a *= .79
        b = mix(b,[148,103,72],.34+.31*q)
    lit = (q>.51)&(v>.22)&(v<.747)
    b = mix(b,[237,192,126],.68*lit*(.6+.4*v))
    b = mix(b,[254,224,188],.91*lit*falloff(v-.61,.062))
    # Darkening below the transom, sheen on the glass, and interrupted
    # light strips in the salon ceilings. The lift stays darker than the lobby.
    if tile in (ENTRY, LIFT):
        front = np.abs(np.mod(8*u,1)-.48)
        height = np.clip(.44+v*.83, .5, 1)
        b *= channel((.93 if tile==ENTRY else .68)*height*(1-.29*front))
        mullions = (u*32%1<.23)&(v<.61)
        b = mix(b,[42,34,28],mullions*.22)
        cuts = falloff(v-.73,.041)*(np.abs(u*16%1-.5)<.42)
        b = mix(b,[201,164,116],cuts*(.21+.32*q))
        a = mix(a,[187,189,184],(.12+.09*v)*falloff(u*8%1-.34,.16))
    mask = ((u*8)%1<.08)|(v<.11)|(v>.865)
    return a*channel(1-.34*mask),b*channel(1-.48*mask)


def maps():
    tex = [np.zeros((SIZE,SIZE,3),np.float32) for _ in range(2)]
    for n,(l,b,w,h) in enumerate(RECT):
        j,i = np.mgrid[0:h,0:w]
        u,v = [np.clip((x+.5-PAD)/(size-2*PAD),.0001,.9999) for x,size in ((i,w),(j,h))]
        if n==POSTER or n==INSET:
            pair = silk(u,v,n==INSET)
        elif n==SHOP:
            pair = gallery(u,v)
        elif n in (FRONT,SIDE):
            pair = stone(u,v,n==SIDE)
        elif n<9:
            pair = glazing(n,u,v)
        else:
            d,e = SWATCH[n-9]
            f = channel(.8+.18*v+.034*np.cos(u*6.1)) if n not in (GOLD,IVORY) else 1
            pair = np.asarray(d)*f,np.asarray(e)*f
        for a,values in zip(tex,pair):
            step = 3 if n in (POSTER,SHOP,INSET) else 5
            a[b:b+h,l:l+w] = np.clip(np.rint(values/step)*step,0,255)/255
    for label,data in zip(('Teheran_Tile','Teheran_Light'),tex):
        rgba = np.ones((SIZE,SIZE,4),np.float32)
        rgba[:,:,:3] = data
        image = bpy.data.images.new(label,width=SIZE,height=SIZE,alpha=False)
        image.pixels.foreach_set(rgba.ravel())
        image.update()
        image.file_format = 'PNG'
        image.pack()
        yield image


class Gallery:
    def __init__(self):
        self.name = 'Shopfront_Light'
        self.points,self.faces,self.coords = {},[],[]
        self.led_faces = set()

    def led(self,p,width,base,top,start,stop):
        self.led_faces.add(len(self.faces))
        self.add([p(0,base,0),p(width,base,0),p(width,top,0),p(0,top,0)],
                 uv(POSTER,start,stop))

    def add(self,vertices,tile,gain=1):
        rect = uv(tile) if isinstance(tile,int) else tile
        self.faces.append(tuple(self.points.setdefault((x,-z,y),len(self.points)) for x,y,z in vertices))
        self.coords.extend(rect[:len(vertices)])

    def emit(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(list(self.points),[],self.faces)
        mesh.update()
        # One luminous, diffuse display turns a corner. Give only those
        # pixels a shared upward-facing shading normal, so direct sun does
        # not split the artwork in two while day emission is off. The rim,
        # soffit and masonry keep their geometric normals.
        normals = [(0,0,0)]*len(mesh.loops)
        n = np.asarray([.91,-.282,.31])
        normal = tuple(n/np.linalg.norm(n))
        for index in self.led_faces:
            face = mesh.polygons[index]
            face.use_smooth = True
            for k in face.loop_indices:
                normals[k] = normal
        mesh.normals_split_custom_set(normals)
        layer = mesh.uv_layers.new(name='Surface')
        assert len(layer.data)==len(self.coords)
        layer.data.foreach_set('uv',np.asarray(self.coords,np.float32).ravel())
        mat = bpy.data.materials.new(self.name)
        mat.use_backface_culling = True
        mat.use_nodes = True
        tree = mat.node_tree
        shader = tree.nodes.get('Principled BSDF')
        shader.inputs['Metallic'].default_value = .118
        shader.inputs['Roughness'].default_value = .39
        for key,image in zip(('Base Color','Emission Color'),maps()):
            t = tree.nodes.new('ShaderNodeTexImage')
            t.image = image
            tree.links.new(t.outputs['Color'],shader.inputs[key])
        shader.inputs['Emission Strength'].default_value = 1
        mesh.materials.append(mat)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name,mesh))
        mesh.calc_loop_triangles()
        return len(mesh.loop_triangles)
