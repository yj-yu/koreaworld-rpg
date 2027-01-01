"""
scripts/blender/gen_hero_amorepacific.py, Blender 4.0.2 Headless Hero Landmark Generator (MIT License)

A35 Amorepacific Headquarters (아모레퍼시픽 본사, Yongsan-gu Hangangno 2-ga, 37.528817, 126.968488)
Zero-JS GLB Hero Asset (`public/models/heroes/amorepacific-hq.glb`) loaded via A25 GLTFLoader pipeline,
paired with `farShapes["amorepacific-hq"]` in `public/data/landmarks-meta.json` (`far: true`) for Yongsan skyline LOD.

Form and proportions: https://davidchipperfield.com/projects/amorepacific-headquarters
Reference images (noshe-14, noshe-02), ground floor and section A-A. Heights
are read as proportions of the existing 110 m envelope. The openings'
orientations, fin spacing, planting, materials and lighting are estimates.
Preserve the model origin, ry = -0.649, ground collision and beacon height.

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Alum_White        (roughness 0.42, metallic 0.32, non-emissive)
  2. Granite_Garden    (roughness 0.82, metallic 0.04, non-emissive)
  3. Curtain_Glass     (roughness 0.14, metallic 0.44, non-emissive)
  4. Night_Glow_Atrium (roughness 0.26, metallic 0.06, warm sky-garden & public atrium lantern glow, TOD-modulated)
  5. Night_Glow_Warm   (roughness 0.24, metallic 0.08, staggered warm-white office bands & beacons, TOD-modulated)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_hero_amorepacific.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "amorepacific-hq.glb")


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgb(h, shade=1.0):
    r = ((h >> 16) & 255) / 255.0
    g = ((h >> 8) & 255) / 255.0
    b = (h & 255) / 255.0
    return (
        min(1.0, srgb_to_linear(r) * shade),
        min(1.0, srgb_to_linear(g) * shade),
        min(1.0, srgb_to_linear(b) * shade),
    )


def to_b(lx, ly, lz):
    return (lx, -lz, ly)


# ── Curated David Chipperfield Amorepacific Moon-Jar Architectural Palette ────
ALUM_WHITE     = 0xebede9  # Signature matte white-porcelain anodized aluminum fins
ALUM_BRIGHT    = 0xf3f5f1  # Crisp roof parapet & cornice soffit aluminum
ALUM_SILVER    = 0xd4d8d4  # Subtle spandrel & secondary mullion silver-white
CONCRETE_PALE  = 0xcfcfc8  # Exposed architectural pale board-formed concrete piers
ALUM_DARK      = 0x43484e  # Recessed rooftop mechanical louvers & dark roof trim

GRANITE_SKIRT  = 0x676a6e  # Deep -4.2m honed charcoal-granite retaining skirt
GRANITE_PLAZA  = 0xbebcb6  # Pale honed Korean granite ground plaza & terrace deck
TERRACE_WARM   = 0xc7bea9  # Warm stone/timber elevated sky-garden terrace paving
GARDEN_DEEP    = 0x2f5e39  # Deep Korean pine/zelkova sky-garden tree canopy
GARDEN_MID     = 0x457948  # Mid-tone sunlit courtyard garden foliage
GARDEN_BRIGHT  = 0x5c9154  # Fresh upper leaf highlight in elevated sky-gardens
ROOF_DECK      = 0x74787d  # Clean rooftop gravel/concrete ballast deck

GLASS_CURTAIN  = 0x5a7384  # Crisp cool architectural silver-blue glass behind fins
GLASS_DEEP     = 0x3e5463  # Deeper shadowed courtyard & office glass variation
GLASS_ATRIUM   = 0x6d8999  # Bright clear double-height public atrium & sky-garden glass
POOL_WATER     = 0x4a7382  # Shallow central 5F courtyard reflecting pond

EM_BEACON_RED  = 0xee4438  # Rooftop corner aviation obstruction beacon (day lens)


class BucketBuilder:
    def __init__(self, name, roughness, metallic, emissive_rgb=None, emissive_strength=0.0):
        self.name = name
        self.roughness = roughness
        self.metallic = metallic
        self.emissive_rgb = emissive_rgb
        self.emissive_strength = emissive_strength
        self.bm = bmesh.new()
        self.vcols = {}

    def _v(self, pt, rgba):
        v = self.bm.verts.new(to_b(*pt))
        self.vcols[v] = rgba
        return v

    def quad(self, p0, p1, p2, p3, hex_c, shade=1.0, smooth=False):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rgba) for p in (p0, p1, p2, p3)]
        try:
            f = self.bm.faces.new(vs)
            f.smooth = smooth
        except ValueError:
            pass

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        self.quad((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), hex_c, shade * 1.00)
        self.quad((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), hex_c, shade * 0.94)
        self.quad((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), hex_c, shade * 0.89)
        self.quad((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), hex_c, shade * 0.96)
        if cap_top:
            self.quad((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), hex_c, shade * 1.06)
        if cap_bot:
            self.quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), hex_c, shade * 0.78)

    def crown_tree(self, cx, y0, cz, r, h, hex_c, shade=1.0):
        """Slim trunk with overlapping asymmetric crowns at fork height."""
        self.box(cx, y0, cz, .22, h*.73, .22, 0x785643, .97, cap_top=False)
        turn = h*2.4+cx*.13+cz*.17
        for k in range(3):
            theta = turn+k*2.38
            spread = (.58, .52, .08)[k]*r
            x, z = cx+math.cos(theta)*spread, cz+math.sin(theta)*spread
            y = y0+h*(.61+.091*k)
            dx = (.69,.76,.84)[k]*r
            dy = (.19,.177,.218)[k]*h
            leaf = hex_c if k == 1 else (GARDEN_DEEP if k == 0 else GARDEN_MID)

            def point(j, scale, height, exposure):
                a = theta-j*math.tau/5
                radius = dx*scale*(.95+.14*math.sin(a*4+turn))
                v = y+dy*(height+.13*math.cos(a*3))
                pos = (x+radius*math.cos(a), v, z+radius*math.sin(a))
                return self._v(pos, (*hex_rgb(leaf, shade*exposure), 1))

            lo = [point(j, .79, -.46, .59) for j in range(5)]
            hi = [point(j+.5, .87, .41, 1.1) for j in range(5)]
            top = point(0, .16, 1, 1.32)
            tip = point(1, .09, -1, .53)
            for i in range(5):
                j = (i+1)%5
                self.bm.faces.new((tip,lo[j],lo[i]))
                self.bm.faces.new((lo[i],lo[j],hi[i]))
                self.bm.faces.new((hi[i],lo[j],hi[j]))
                self.bm.faces.new((top,hi[i],hi[j]))

    def to_object(self):
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces)
        mesh = bpy.data.meshes.new(self.name)
        self.bm.verts.ensure_lookup_table()
        cols = [self.vcols.get(v, (0.5, 0.5, 0.5, 1.0)) for v in self.bm.verts]
        self.bm.to_mesh(mesh)
        self.bm.free()

        col_attr = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
        for vi, rgba in enumerate(cols):
            col_attr.data[vi].color = rgba
        mesh.color_attributes.active_color = col_attr

        mat = bpy.data.materials.new(name=self.name)
        mat.use_nodes = True
        nt = mat.node_tree
        bsdf = nt.nodes.get("Principled BSDF")
        bsdf.inputs["Roughness"].default_value = self.roughness
        bsdf.inputs["Metallic"].default_value = self.metallic
        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Color"
        nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
        if self.emissive_rgb is not None:
            bsdf.inputs["Emission Color"].default_value = (*self.emissive_rgb, 1.0)
            bsdf.inputs["Emission Strength"].default_value = self.emissive_strength
        mesh.materials.append(mat)

        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


# Local +Z towards the river, -X across Hangang-daero. From noshe-14
# and section A-A: facing the boulevard is the middle opening; the
# higher cut is on the left. Orientation and heights are approximations.
FACES = (
    (-1, 0, (50, 77)),
    (0, 1, (23, 50)),
    (1, 0, None),
    (0, -1, (77, 102.5)),
)
WELL = 17
WALL = 44
FIN_TOP = 110


def on_face(nx, nz):
    """Project face-right, up and outward distances into the building frame."""
    def point(u, y, d):
        return (u*nz + d*nx, y, -u*nx + d*nz)
    return point


def panel(mat, p, u0, u1, y0, y1, d, color, shade=1):
    mat.quad(p(u0,y0,d), p(u1,y0,d), p(u1,y1,d), p(u0,y1,d), color, shade)


def blade(alum, p, u, y0, y1, inside, outside, half_width, shade):
    # Folded sections instead of individual solid boxes. The three exposed
    # faces give parallax around a corner while keeping the draw list flat.
    a, b = u-half_width, u+half_width
    panel(alum, p, a, b, y0, y1, outside, ALUM_BRIGHT, shade)
    for x, z, end in ((a,inside,outside), (b,outside,inside)):
        alum.quad(p(x,y0,z), p(x,y0,end), p(x,y1,end), p(x,y1,z), ALUM_WHITE, shade*.88)


def entrance(alum, em, p):
    # Plain cut lettering above the boulevard doors as seen in noshe-14.
    # These are independent vector contours from Blender's built-in font.
    alum.box(-39.54, 4.37, 0, .87, 1.64, 16, ALUM_DARK, cap_bot=True)
    curve = bpy.data.curves.new("Entry letters", "FONT")
    curve.body = "AMOREPACIFIC"
    curve.space_character = 1.18
    curve.resolution_u = 2
    curve.fill_mode = "FRONT"
    obj = bpy.data.objects.new(curve.name, curve)
    bpy.context.collection.objects.link(obj)
    temp = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = temp.to_mesh()
    width = max(v.co.x for v in mesh.vertices)
    verts = [em._v(p((v.co.x-width/2)*(6.1/width),4.9+v.co.y*(6.1/width),40.04), (.93,.96,1,1))
             for v in mesh.vertices]
    for tri in mesh.loop_triangles:
        em.bm.faces.new([verts[j] for j in tri.vertices])
    temp.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(curve)


def build_base_and_atrium(alum, stone, glass, em_atrium):
    # The DEM drops 2.6 m at the street. Keep the deep slope skirt inside
    # the existing 39.2 m half-width collision footprint, under the glazing.
    stone.box(0, -4.2, 0, 78.32, 4.89, 78.32, GRANITE_SKIRT)
    stone.box(0, .59, 0, 78.4, .22, 78.4, GRANITE_PLAZA)
    glass.box(0, .81, 0, 77.8, 6.17, 77.8, GLASS_DEEP, cap_top=False)
    alum.box(0, 6.8, 0, 90, .36, 90, ALUM_WHITE, cap_bot=True)
    entrance(alum, em_atrium, on_face(-1, 0))
    for nx, nz, _ in FACES:
        p = on_face(nx, nz)
        # Ground floor plan: twelve round columns per elevation. One
        # corner per run is shared with the next elevation.
        for i in range(11):
            u = (i-5.5)*7.84
            for j in range(8):
                a, b = math.pi*j/4, math.pi*(j+1)/4
                ua, da = u+.48*math.sin(a), 43.12+.48*math.cos(a)
                ub, db = u+.48*math.sin(b), 43.12+.48*math.cos(b)
                stone.quad(p(ua,-3.5,da), p(ub,-3.5,db), p(ub,6.8,db), p(ua,6.8,da),
                           CONCRETE_PALE, .87+.08*math.cos(a))
            em_atrium.quad(p(u+.74,6.73,41), p(u+6.92,6.73,41),
                           p(u+6.92,6.73,41.14), p(u+.74,6.73,41.14), ALUM_WHITE)
        for i in range(-16,16):
            u = i*2.42
            panel(alum, p, u-.04, u+.04, .82, 6.8, 39.07, ALUM_DARK)
            if i%5 != 0:
                panel(em_atrium, p, u+.09, u+2.33, 1.12, 4.54, 38.97, GLASS_ATRIUM, .85+(i%4)*.09)
            if i%3:
                panel(glass, p, u+.09, u+2.33, 4.78, 6.47, 38.95, GLASS_CURTAIN)
        for y in (1.02, 3.98, 4.54, 6.48):
            panel(alum, p, -39, 39, y, y+.13, 39.11, ALUM_SILVER)
        # Paired sliding doors with pale extruded headers in the arcade.
        for u in (-4.84, 0, 4.84):
            panel(glass, p, u-2.32, u+2.32, .85, 3.94, 39.14, GLASS_DEEP)
            for dx in (-2.17, 0, 2.17):
                panel(alum, p, u+dx-.06, u+dx+.06, .9, 3.94, 39.19, ALUM_SILVER)
            panel(em_atrium, p, u-2.29, u+2.29, 3.56, 3.87, 39.21, GLASS_ATRIUM)


def garden(alum, stone, glass, em, p, low, high):
    # The sky garden connects to the courtyard. Recess the glass on its
    # returns and wrap the aluminium rhythm inside, as in noshe-02.
    stone.quad(p(-WELL,low,45), p(WELL,low,45), p(WELL,low,WELL), p(-WELL,low,WELL), TERRACE_WARM)
    alum.quad(p(-WELL,high,WELL), p(WELL,high,WELL), p(WELL,high,45), p(-WELL,high,45), ALUM_SILVER, .65)
    for sign in (-1, 1):
        def side(u, y, d):
            return p(sign*(WELL-d), y, sign*u)

        a, b = sorted((sign*WELL, sign*WALL))
        panel(glass, side, a, b, low, high, 0, GLASS_DEEP, .84)
        for i in range(32):
            blade(alum, side, a+(i+.5)*(b-a)/32, low, high, 0, .44, .077, .76)
        for j in range(6):
            y = low+j*(high-low)/6
            panel(alum, side, a, b, y+.07, y+.29, .14, ALUM_SILVER, .72)
            u = a+1+((13*j+int(low))%17)
            panel(em, side, u, u+6.27, y+.82, y+2.78, .05, GLASS_CURTAIN, .80)
        u = sign*15.1
        em.quad(p(u-.12,high-.05,19), p(u+.12,high-.05,19), p(u+.12,high-.05,42),
                p(u-.12,high-.05,42), ALUM_BRIGHT)
    # A slim coping and a two-part sill leave the view into the planting open.
    panel(alum, p, -WELL, WELL, low, low+.43, 44.23, CONCRETE_PALE)
    panel(glass, p, -WELL, WELL, low+.43, low+.87, 44.20, GLASS_ATRIUM)
    panel(alum, p, -WELL, WELL, low+1.4, low+1.47, 44.21, ALUM_WHITE)
    for i in range(-8, 9):
        panel(alum, p, 2*i-.03, 2*i+.03, low+.45, low+1.42, 44.25, ALUM_SILVER)

    # Lobed beds on either side, separated by a clear central axis.
    for k, (u, d) in enumerate(((-9, 34), (8, 28), (8, 37), (-8, 23))):
        def edge(j, radius, y):
            a = math.pi*j/6
            return p(u+radius*math.sin(a), low+y, d+radius*math.cos(a)*1.21)

        for j in range(12):
            if j%3 == 0:
                em.quad(edge(j,5.02,.15), edge(j+1,5.02,.15), edge(j+1,4.94,.24),
                        edge(j,4.94,.24), TERRACE_WARM)
            stone.quad(edge(j,5,0), edge(j+1,5,0), edge(j+1,4.3,.62), edge(j,4.3,.62),
                       GRANITE_PLAZA if k%2 == 0 else GARDEN_DEEP)
            stone.quad(edge(j,4.3,.62), edge(j+1,4.3,.62), edge(j+1,.12,.94),
                       edge(j,.12,.94), GARDEN_MID if j%4 < 2 else GARDEN_DEEP)
        for i in range(3):
            x, y, z = p(u+2.4*(i-1), low+.51, d+1.5*(-1)**(i+k))
            seed = (int(low)+7*k+5*i)%13
            stone.crown_tree(x, y, z, 1.47+seed*.057, 4.4+seed*.44,
                             (GARDEN_DEEP, GARDEN_BRIGHT, GARDEN_MID)[seed%3])


def facade(alum, stone, glass, em_atrium, em_warm, index):
    nx, nz, opening = FACES[index]
    p = on_face(nx, nz)
    # Keep the three openings clear of all glazing, lights and fins.
    def spans(bottom):
        if not opening:
            return [(bottom,FIN_TOP)]
        a, b = opening
        return ([(bottom,a)] if bottom<a else []) + [(b,FIN_TOP)]

    # Front glazing, side masses, and the rear of the bridge over the well.
    for sign in (-1,1):
        left, right = sorted((sign*WELL, sign*WALL))
        panel(glass, p, left, right, 7, FIN_TOP, WALL, GLASS_CURTAIN, .91)
    for a, b in spans(7):
        panel(glass, p, -WELL, WELL, a, b, WALL, GLASS_CURTAIN)
    inner = on_face(-nx,-nz)
    for a, b in spans(23):
        panel(glass, inner, -WELL, WELL, a, b, -WELL, GLASS_DEEP, .8)
        for j in range(40):
            blade(alum, inner, (j-19.5)*.84, a, b, -WELL, -WELL+.42, .071, .81)
        for j in range(int((b-a)/4.25)):
            y = a+j*4.25
            panel(alum, inner, -WELL, WELL, y+.08, y+.28, -WELL+.11, ALUM_SILVER, .78)
            u = -15+(j*5+7*index)%19
            panel(em_atrium, inner, u, u+9, y+.67, y+2.92, -WELL+.06, GLASS_CURTAIN, .69)
    if opening:
        garden(alum, stone, glass, em_atrium, p, *opening)

    # The section has a ledge at each garden datum. Keep finer slab edges
    # recessed behind the vertical blades. Night offices vary by floor and bay.
    tier_edges = (7, 23, 50, 77, 102.5)
    for tier, (a, b) in enumerate(zip(tier_edges, tier_edges[1:])):
        ext = 44.37+tier*.19
        floors = 3 if tier == 0 else 6
        for j in range(floors):
            y = a+j*(b-a)/floors
            for left, right in ((-44,-WELL), (-WELL,WELL), (WELL,44)):
                if left == -WELL and opening == (a, b):
                    continue
                panel(alum, p, left, right, y+.07, y+.30, 44.18, ALUM_SILVER)
                panel(glass, p, left, right, y+.3, y+.66, 44.07, GLASS_DEEP)
                width = (right-left)/5
                for k in range(5):
                    u = left+k*width+.17
                    seed = (7*k+13*j+index*17+int(left)*11+19*tier+j*k)%31
                    if seed < 11:
                        panel(em_warm, p, u, u+width-.34, y+.84, y+3.53, 44.09,
                              GLASS_ATRIUM, .76+.042*seed)
                    elif seed < 21:
                        panel(glass, p, u, u+width-.34, y+.84, y+3.72, 44.09,
                              0x9aadb0, .55+.04*(seed-11))
                    if seed%3:
                        panel(em_atrium, p, u+.28, u+width-.72, y+3.79, y+3.94, 44.08, GLASS_ATRIUM)
        panel(alum, p, -ext-.18, ext+.18, a-.13, a+.09, ext+.18, ALUM_BRIGHT)
        alum.quad(p(-ext,a-.13,44), p(ext,a-.13,44), p(ext,a-.13,ext+.18), p(-ext,a-.13,ext+.18),
                  ALUM_SILVER)
    # Fine aluminium sunscreen all the way to the roof. Split long blades
    # only where an opening interrupts them, rather than at every storey.
    for j in range(142):
        u = (j-70.5)*88/142
        for a, b in (spans(7) if abs(u)<WELL else [(7,FIN_TOP)]):
            blade(alum, p, u, a, b, WALL, 44.49+.06*math.cos(j*.72), .073, 1-.046*(j%3))
    panel(alum, p, -44,44,102.54,FIN_TOP,44.04,0x878b8b)
    panel(alum, p, -45,45,109.9,110.4,45,ALUM_BRIGHT)
    # Ring roof open at the centre. No hidden box over the atrium.
    stone.quad(p(-45,110.4,45), p(45,110.4,45), p(WELL,110.4,WELL),
               p(-WELL,110.4,WELL), ROOF_DECK)
    panel(alum, inner, -WELL,WELL,109.88,110.4,-WELL+.07,ALUM_WHITE)
    x, y, z = p(43.2, 110.4, 43.2)
    alum.box(x, y, z, .35, 1.4, .35, ALUM_DARK)
    em_warm.box(x, 111.8, z, .65, .65, .65, EM_BEACON_RED)
    # Close the four building corners without blocking the voids.
    x, y, z = p(44.29, 7, 44.29)
    alum.box(x, y, z, .66, 103, .66, ALUM_SILVER)


def build_cube_wings_and_courtyard(alum, stone, glass, em_atrium, em_warm):
    for i in range(4):
        facade(alum, stone, glass, em_atrium, em_warm, i)
    stone.box(0, 22.6, 0, 34, .40, 34, TERRACE_WARM)
    glass.box(0, 23, 0, 17, .13, 17, POOL_WATER)
    for x in (-12,12):
        stone.box(x, 23, 0, 4.64, .51, 27, GARDEN_DEEP)
        for j in range(-2,3):
            stone.crown_tree(x+j*.33, 23.5, 5*j, 2.12, 7.72+j*.77, GARDEN_MID)
    for sign in (-1,1):
        x, z = sign*30, -sign*30
        alum.box(x, 110.4, z, 20, 1.0, 17, ALUM_DARK)
        for j in range(7):
            alum.box(x, 111.4, z+(j-3)*2.34, 18.44, .48, .9, ALUM_SILVER)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    alum      = BucketBuilder("Alum_White",        roughness=0.42, metallic=0.32)
    stone     = BucketBuilder("Granite_Garden",    roughness=0.82, metallic=0.04)
    glass     = BucketBuilder("Curtain_Glass",     roughness=0.14, metallic=0.44)
    em_atrium = BucketBuilder("Night_Glow_Atrium", roughness=0.26, metallic=0.06,
                              emissive_rgb=(1.00, 0.79, 0.58), emissive_strength=.62)
    em_warm   = BucketBuilder("Night_Glow_Warm",   roughness=0.24, metallic=0.08,
                              emissive_rgb=(1.00, 0.89, 0.76), emissive_strength=.33)

    build_base_and_atrium(alum, stone, glass, em_atrium)
    build_cube_wings_and_courtyard(alum, stone, glass, em_atrium, em_warm)

    objs = [b.to_object() for b in (alum, stone, glass, em_atrium, em_warm)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[amorepacific-hq] Built {len(objs)} meshes, {total_tris} tris:")
    for o in objs:
        print(f"  - {o.name}: {len(o.data.polygons)} tris, {len(o.data.vertices)} verts")

    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_normals=True,
        export_attributes=True,
        export_materials="EXPORT",
        export_texcoords=False,
        export_tangents=False,
        export_lights=False,
        export_cameras=False,
        export_animations=False,
    )
    size = os.path.getsize(OUT_GLB)
    print(f"[amorepacific-hq] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
