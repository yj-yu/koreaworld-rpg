"""Add PC surface detail to the current web prop, in Blender metres (Z up)."""
from pathlib import Path
import bmesh
import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]


class Finish:
    def __init__(self, name):
        self.asset = 'models/' + name
        bpy.ops.wm.read_factory_settings(use_empty=True)
        path = ROOT / 'public' / (self.asset + '-hi.glb')
        bpy.ops.import_scene.gltf(filepath=str(path))
        self.obj, = bpy.context.scene.objects
        if self.obj.type != 'MESH' or self.obj.matrix_world != Matrix.Identity(4):
            raise ValueError('Expected the web mesh at its original pivot')
        self.obj['illustrative'] = True
        self.obj['assetId'] = self.asset
        self.obj['attribution'] = 'KO-OP (yj-yu/koreaworld-rpg), CC-BY-SA-4.0'
        self.mesh = self.obj.data
        self.mesh.materials.clear()
        self.bm = bmesh.new()

    def material(self, name, rough, metal=0., glow=None):
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        ports = mat.node_tree.nodes.get('Principled BSDF').inputs
        ports['Base Color'].default_value = (1, 1, 1, 1)
        ports['Metallic'].default_value = metal
        ports['Roughness'].default_value = rough
        if glow:
            # Older Principled nodes call the colour socket Emission.
            # New ones start at zero strength, losing the lens in glTF.
            colour = ports.get('Emission Color')
            if colour is None:
                colour = ports['Emission']
            colour.default_value = (*glow, 1)
            strength = ports.get('Emission Strength')
            if strength is not None:
                strength.default_value = 1.
        self.mesh.materials.append(mat)
        return len(self.mesh.materials) - 1

    def surfaces(self, choose):
        colours = self.mesh.color_attributes.active_color
        if not colours or colours.domain != 'CORNER' or colours.data_type != 'BYTE_COLOR':
            raise ValueError('Expected sRGB corner colours on the web mesh')
        for face in self.mesh.polygons:
            rgb = colours.data[face.loop_start].color[:3]
            face.material_index = choose(face, rgb)
        self.bm.from_mesh(self.mesh)
        self.colour = self.bm.loops.layers.color.active

    def box(self, slot, centre, size, radius, colour):
        # Only new edges are rounded. The web shell and its pivots stay fixed.
        part = bmesh.new()
        bmesh.ops.create_cube(part, size=1)
        for v in part.verts:
            v.co = Vector(centre) + Vector([a*b for a, b in zip(v.co, size)])
        if radius:
            bmesh.ops.bevel(part, geom=list(part.edges), offset=radius,
                            segments=1, affect='EDGES', clamp_overlap=True)
        verts = {v: self.bm.verts.new(v.co) for v in part.verts}
        srgb = [12.92*c if c <= .0031308 else 1.055*c**(1/2.4)-.055 for c in colour]
        for f in part.faces:
            face = self.bm.faces.new([verts[v] for v in f.verts])
            face.material_index = slot
            for loop in face.loops:
                loop[self.colour] = (*srgb, 1.)
        part.free()

    def export(self, tier):
        self.bm.to_mesh(self.mesh)
        self.bm.free()
        self.mesh.update()
        path = ROOT / 'out/pc' / tier / (self.asset + '.glb')
        path.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_extras=True,
                                  export_vertex_color='ACTIVE', export_animations=False, export_cameras=False,
                                  export_copyright=self.obj['attribution'])
        return path
