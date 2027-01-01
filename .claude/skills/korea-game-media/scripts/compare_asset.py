"""Render two trusted static GLBs with a single camera layout in Blender metres."""
from hashlib import sha256
from itertools import product
import json
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector


SIZE = (480, 360)
SUN = (0.55, -0.45, -0.7)  # XYZ Euler angles in radians


def load(path):
    if path.suffix.lower() != '.glb' or not path.is_file():
        raise ValueError('Expected a local GLB file')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if bpy.ops.import_scene.gltf(filepath=str(path)) != {'FINISHED'}:
        raise ValueError('GLB import failed')
    scene = bpy.context.scene
    if any(o.type in {'LIGHT', 'CAMERA', 'ARMATURE'} for o in scene.objects):
        raise ValueError('Use static geometry without embedded lights, cameras or rigs')
    bpy.context.view_layer.update()
    meshes = [o for o in scene.objects if o.type == 'MESH' and not o.hide_render]
    triangles = sum(len(o.data.loop_triangles) for o in meshes)
    if not triangles:
        raise ValueError('No mesh triangles')
    # Measure actual vertices in world space, including all parent transforms.
    lo, hi = [math.inf] * 3, [-math.inf] * 3
    for obj in meshes:
        transform = obj.matrix_world
        for v in obj.data.vertices:
            for i, value in enumerate(transform @ v.co):
                if not math.isfinite(value):
                    raise ValueError('Non-finite vertex')
                lo[i], hi[i] = min(lo[i], value), max(hi[i], value)
    if lo == hi:
        raise ValueError('Zero size geometry')
    return scene, dict(sha256=sha256(path.read_bytes()).hexdigest(), triangles=triangles,
                       min_m=lo, max_m=hi)


def cameras(base):
    lo, hi = Vector(base['min_m']), Vector(base['max_m'])
    center, span = (lo + hi) / 2, (hi - lo).length
    corners = [Vector(p) - center for p in product(*zip(lo, hi))]
    views = {}
    for name, offset in [('overview', (1, -1.8, 0.85)), ('reverse', (-1.5, 1, 0.35))]:
        ray = Vector(offset).normalized()
        rotation = (-ray).to_track_quat('-Z', 'Y')
        projected = [rotation.inverted() @ c for c in corners]
        half = max(max(abs(c.x), abs(c.y) * SIZE[0] / SIZE[1]) for c in projected)
        views[name] = dict(position_m=list(center + ray * (2 * span)),
                           quaternion_wxyz=list(rotation), ortho_width_m=2.24 * half,
                           near_m=max(0.001, span / 100), far_m=max(1, 8 * span))
    return views


def render(scene, views, folder, label):
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 24
    scene.cycles.use_denoising = False
    scene.cycles.seed = 0
    scene.render.resolution_x, scene.render.resolution_y = SIZE
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (0.32, 0.36, 0.42)
    bpy.ops.object.light_add(type='SUN', rotation=SUN)
    bpy.context.object.data.energy = 2.5
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    camera.data.type = 'ORTHO'
    camera.rotation_mode = 'QUATERNION'
    for name, view in views.items():
        camera.location = view['position_m']
        camera.rotation_quaternion = view['quaternion_wxyz']
        camera.data.ortho_scale = view['ortho_width_m']
        camera.data.clip_start = view['near_m']
        camera.data.clip_end = view['far_m']
        scene.render.filepath = str(folder / f'{label}-{name}.png')
        if bpy.ops.render.render(write_still=True) != {'FINISHED'}:
            raise RuntimeError('Render failed')


def main():
    base, candidate, folder = [Path(s).resolve() for s in sys.argv[sys.argv.index('--') + 1:]]
    if folder.exists():
        raise FileExistsError('Choose a new output directory')
    scene, original = load(base)
    views = cameras(original)
    folder.mkdir()
    render(scene, views, folder, 'base')
    scene, revised = load(candidate)
    render(scene, views, folder, 'candidate')
    layout = dict(blender=bpy.app.version_string, axes='Blender Z up', size_px=SIZE,
                  views=views, base=original, candidate=revised)
    (folder / 'layout.json').write_text(json.dumps(layout, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
