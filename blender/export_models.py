# Real-time 3D models for the site (three.js, src/lib/stage3d.ts), written to public/models/:
#   pouch.glb     the 250 g zip pouch; its faces are plain white because each pack's art is loaded as a texture
#   box.glb       the Fig and Walnut carton, the same way
#   art-*.webp    the four front artworks, untouched, 1024 px tall
#   blender -b --factory-startup -P blender/export_models.py
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rr
import bpy

MODELS = os.path.join(rr.PROJECT, 'public', 'models')
BAKE = os.path.join(rr.WORK, 'bake')
os.makedirs(MODELS, exist_ok=True); os.makedirs(BAKE, exist_ok=True)
ROUGH = {'almond': 0.5, 'cashew': 0.5, 'pistachio': 0.6, 'raisin': 0.38}


def select_only(objs, active):
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = active


def export(objs, name):
    select_only(objs, objs[0])
    path = os.path.join(MODELS, name)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                              export_image_format='WEBP', export_image_quality=82, export_materials='EXPORT',
                              export_texcoords=True, export_normals=True, export_animations=False)
    print('EXPORTED', path, os.path.getsize(path) // 1024, 'KB')


rr.reset(); rr.render_settings(64, 64, samples=16)


def white(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (1, 1, 1, 1); b.inputs['Roughness'].default_value = 0.55
    return m


# pouch: the client's zip pouch (rr.pouch, seed 3: the shape of every pack render), fine enough for its bulge to read as
# it turns. Materials front / back / edge, all plain white: each pack's art, back and the die-cut (models/pouch-mask.webp)
# are loaded as textures by three.js (src/lib/packs3d.ts, src/lib/stage3d.ts).
p = rr.pouch(os.path.join(rr.WORK, 'art', 'almonds.png'), name='pouch', seed=3, res=(48, 72))
for i, n in enumerate(('front', 'back', 'edge')):
    p.data.materials[i] = white(n)
print('POUCH', len(p.data.polygons), 'faces')
export([p], 'pouch.glb')

# box: the Fig and Walnut carton (rr.box_pack); materials front / back / side / board. The pouch's materials are
# renamed first: Blender names must be unique, so the box's would otherwise export as front.001 / back.001 and get no art.
for m in p.data.materials:                                 # (already exported, so renaming them is safe)
    if m: m.name = 'exported_' + m.name
p.hide_set(True); p.select_set(False)
art = lambda n: os.path.join(rr.WORK, 'art', n)
b = rr.box_pack(art('fig.png'), art('back-fig.png'), art('fig-side.png'), name='box')
for i, n in enumerate(('front', 'back', 'side')):
    b.data.materials[i] = white(n)
b.data.materials[3].name = 'board'
print('BOX', len(b.data.polygons), 'faces')
export([b], 'box.glb')
