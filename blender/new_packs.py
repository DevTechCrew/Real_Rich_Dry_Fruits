# The pouches for the new Black Raisin, Dry Dates and (Golden) Raisin artwork (the client's Dec 2026 proofs, cut into
# blend-src/art/<slug>-2027.png), rendered in the same camera and light as the rest of the range (render_sections.py
# lineup). The film is a little taller than the older 16 x 23 cm pouches, in the artwork's own proportion.
#   blender -b --factory-startup -P blender/new_packs.py
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, rr
from mathutils import Vector

W = 16.0
H = W * 898 / 578                                           # the proofs' front panel

for slug in ('black-raisin', 'dates', 'golden-raisin'):
    rr.reset(); rr.render_settings(900, 1300, samples=160, transparent=True, exposure=0.7)
    p = rr.pouch(os.path.join(rr.WORK, 'art', f'{slug}-2027.png'), name=slug, W=W, H=H, seed=3)
    p.rotation_euler = (0, 0, math.radians(-12))
    rr.shadow_catcher()
    _, mx = rr.bounds(p)
    frame = mx.z / 0.82; target = Vector((0, 0, mx.z + 0.05 * frame - frame / 2))
    lens, elev = 85, math.radians(7); dist = frame / 2 / (18 / lens)
    cam = rr.camera(target + Vector((0, -math.cos(elev), math.sin(elev))) * dist, tuple(target), lens=lens)
    cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36
    rr.studio(target=(0, 0, mx.z * 0.5), dist=2.2, key_shadow_only=True, hdri=None, hdri_strength=0.9)
    rr.render(os.path.join(rr.OUT, 'sections', f'show-{slug}-2027.png'))
