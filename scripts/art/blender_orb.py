"""
Orbe de Desejo 3D ANIMADO (Blender 4.5, EEVEE Next) — loop de 4 s em fundo preto para ser
sobreposto na cena com mix-blend-mode: screen (o preto some e só o brilho aparece).

Uso:
  blender --background --factory-startup --python scripts/art/blender_orb.py -- \
      --outdir scripts/art/renders/orb --w 480 --h 480 --samples 24 --frames 96

Elementos: esfera dourada com gradiente de cor por ângulo (Layer Weight), estrela de 4 pontas
no centro, dois anéis dourados inclinados com pérolas girando, faíscas em órbitas e bloom.
"""
import math
import os
import random
import sys
import time

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ARGS = {}
for i in range(0, len(argv), 2):
    if i + 1 < len(argv) and argv[i].startswith('--'):
        ARGS[argv[i][2:]] = argv[i + 1]
HERE = os.path.dirname(os.path.abspath(__file__))
OUTDIR = ARGS.get('outdir', os.path.join(HERE, 'renders', 'orb'))
W = int(ARGS.get('w', '480'))
H = int(ARGS.get('h', '480'))
SAMPLES = int(ARGS.get('samples', '24'))
FRAMES = int(ARGS.get('frames', '96'))
FPS = 24
ANIM = ARGS.get('anim', '1') == '1'
os.makedirs(OUTDIR, exist_ok=True)
TAU = math.tau
rng = random.Random(77)

t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def srgb(hexstr):
    h = hexstr.lstrip('#')
    r, g, b = (int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))

    def lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (lin(r), lin(g), lin(b), 1.0)


def emission_mat(name, color, strength=2.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = srgb(color)
    em.inputs['Strength'].default_value = strength
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m


def ico(name, radius, subdiv=2, loc=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=radius, location=loc)
    o = bpy.context.object
    o.name = name
    for poly in o.data.polygons:
        poly.use_smooth = True
    if mat is not None:
        o.data.materials.append(mat)
    return o


def parent(obj, par):
    obj.parent = par
    obj.matrix_parent_inverse.identity()


def look_at(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def add_anim(owner, attr, value, frame):
    setattr(owner, attr, value)
    owner.keyframe_insert(attr, frame=frame)


# ------------------------------------------------------------------ mundo preto (screen blend)
world = bpy.data.worlds.new('Preto')
world.use_nodes = True
bg = world.node_tree.nodes.get('Background')
bg.inputs['Color'].default_value = (0, 0, 0, 1)
bg.inputs['Strength'].default_value = 0.0
scene.world = world

# ------------------------------------------------------------------ orbe dourado (gradiente por ângulo)
orb_mat = bpy.data.materials.new('Orbe')
orb_mat.use_nodes = True
nt = orb_mat.node_tree
bsdf = nt.nodes.get('Principled BSDF')
lw = nt.nodes.new('ShaderNodeLayerWeight')
lw.inputs['Blend'].default_value = 0.42
ramp = nt.nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.interpolation = 'EASE'
ramp.color_ramp.elements[0].position = 0.0
ramp.color_ramp.elements[0].color = srgb('#fff2b8')
ramp.color_ramp.elements[1].position = 1.0
ramp.color_ramp.elements[1].color = srgb('#e04a0a')
for pos, col in ((0.3, '#ffd45c'), (0.58, '#ffa42e'), (0.82, '#ff7418')):
    e = ramp.color_ramp.elements.new(pos)
    e.color = srgb(col)
nt.links.new(lw.outputs['Facing'], ramp.inputs['Fac'])
nt.links.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])
nt.links.new(ramp.outputs['Color'], bsdf.inputs['Emission Color'])
bsdf.inputs['Emission Strength'].default_value = 0.55
bsdf.inputs['Roughness'].default_value = 0.22
if 'Coat Weight' in bsdf.inputs:
    bsdf.inputs['Coat Weight'].default_value = 0.5

bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=0.62, location=(0, 0, 0))
orb = bpy.context.object
orb.name = 'Orbe'
for poly in orb.data.polygons:
    poly.use_smooth = True
orb.data.materials.append(orb_mat)

# brilho especular (bolinha branca suave em cima à esquerda)
gloss = ico('Brilho', 0.11, 2, (-0.22, -0.52, 0.26), emission_mat('BrilhoMat', '#fff6da', 1.6))
gloss.scale = (1.0, 0.35, 0.72)
gloss.rotation_euler = (0, 0, math.radians(-28))

# estrela de 4 pontas no centro (dois icos alongados cruzados)
star_mat = emission_mat('EstrelaMat', '#fffbe8', 3.2)
sv = ico('EstrelaV', 0.11, 1, (0, -0.60, 0.0), star_mat)
sv.scale = (0.62, 0.35, 3.6)
sh = ico('EstrelaH', 0.09, 1, (0, -0.61, 0.0), star_mat)
sh.scale = (3.1, 0.35, 0.6)

# ------------------------------------------------------------------ anéis + pérolas
ring_mats = [emission_mat('Anel1Mat', '#ffb23a', 1.15), emission_mat('Anel2Mat', '#ffd36e', 0.95)]
pearl_mats = [emission_mat('PerolaBranca', '#fff7e0', 2.4), emission_mat('PerolaRosa', '#ffb0d0', 2.0), emission_mat('PerolaMenta', '#9fe8ff', 2.0)]
RINGS = [
    # raio, espessura, inclinação (rx, ry, rz), pérolas [(ângulo inicial, raio)]
    (0.98, 0.034, (math.radians(21), math.radians(-9), math.radians(-16)), [(0.2, 0.065), (2.4, 0.045)]),
    (1.2, 0.022, (math.radians(-15), math.radians(11), math.radians(24)), [(1.1, 0.05), (4.0, 0.04)]),
]
for ri, (rad, thick, tilt, pearls) in enumerate(RINGS):
    bpy.ops.mesh.primitive_torus_add(major_radius=rad, minor_radius=thick, major_segments=128, minor_segments=12, location=(0, 0, 0))
    ring = bpy.context.object
    ring.name = 'Anel%d' % ri
    ring.rotation_euler = tilt
    for poly in ring.data.polygons:
        poly.use_smooth = True
    ring.data.materials.append(ring_mats[ri])
    pivot = bpy.data.objects.new('AnelPivo%d' % ri, None)
    pivot.rotation_euler = tilt
    scene.collection.objects.link(pivot)
    for pi, (ang, prad) in enumerate(pearls):
        pe = ico('Perola%d_%d' % (ri, pi), prad, 2, (0, 0, 0), pearl_mats[(ri + pi) % len(pearl_mats)])
        parent(pe, pivot)
        if ANIM:
            for f in range(1, FRAMES + 2, 4):
                t = (f - 1) / FRAMES
                a = ang + (t * TAU) * (1 if ri == 0 else -1)
                pe.location = (math.cos(a) * rad, math.sin(a) * rad, 0)
                pe.keyframe_insert('location', frame=f)

# ------------------------------------------------------------------ faíscas em órbitas
spark_mats = [emission_mat('FaisBranca', '#fff6da', 2.6), emission_mat('FaisDourada', '#ffcf5e', 2.4), emission_mat('FaisRosa', '#ff9fc8', 2.2), emission_mat('FaisMenta', '#8fe4ff', 2.2)]
ORBITS = [
    # raio, tilt (rx, ry, rz), direção, tamanho, cor
    (0.86, (math.radians(62), 0, math.radians(15)), 1, 0.085, 0),
    (1.02, (math.radians(-48), math.radians(20), math.radians(-30)), -1, 0.07, 1),
    (1.12, (math.radians(18), math.radians(70), 0), 1, 0.075, 2),
    (1.28, (math.radians(-25), math.radians(-60), math.radians(40)), -1, 0.06, 3),
    (1.36, (math.radians(78), math.radians(10), math.radians(-12)), 1, 0.085, 1),
    (0.95, (math.radians(35), math.radians(-35), math.radians(60)), -1, 0.055, 0),
    (1.3, (math.radians(-70), math.radians(30), math.radians(10)), 1, 0.06, 2),
    (1.15, (math.radians(50), math.radians(55), math.radians(-50)), -1, 0.07, 0),
]
for si, (rad, tilt, direction, size, ci) in enumerate(ORBITS):
    pivot = bpy.data.objects.new('FaisPivo%d' % si, None)
    pivot.rotation_euler = (math.radians(90), 0, 0)  # plano XY -> plano XZ (de frente para a câmera)
    tilt_empty = bpy.data.objects.new('FaisTilt%d' % si, None)
    tilt_empty.rotation_euler = tilt
    scene.collection.objects.link(tilt_empty)
    scene.collection.objects.link(pivot)
    parent(pivot, tilt_empty)
    sp = ico('Fais%d' % si, size, 1, (rad, 0, 0), spark_mats[ci])
    sp.scale = (0.62, 0.62, 2.1)
    parent(sp, pivot)
    if ANIM:
        phase = rng.uniform(0, TAU)
        for f in range(1, FRAMES + 2, 4):
            t = (f - 1) / FRAMES
            pivot.rotation_euler = (0, 0, phase + direction * t * TAU)
            pivot.keyframe_insert('rotation_euler', frame=f)

# ------------------------------------------------------------------ luz suave para dar volume ao orbe
bpy.ops.object.light_add(type='AREA', location=(-1.6, -2.6, 2.2))
key = bpy.context.object
key.data.energy = 38
key.data.size = 2.4
key.data.color = srgb('#fff3da')[:3]
look_at(key, (0, 0, 0))
bpy.ops.object.light_add(type='AREA', location=(2.0, -1.2, -1.8))
rim = bpy.context.object
rim.data.energy = 30
rim.data.size = 2.0
rim.data.color = srgb('#ffb070')[:3]
look_at(rim, (0, 0, 0))

# ------------------------------------------------------------------ câmera
bpy.ops.object.camera_add(location=(0, -5.05, 0.16))
cam = bpy.context.object
look_at(cam, (0, 0, 0.0))
cam.data.lens = 56
scene.camera = cam

# respiração do orbe (escala) + câmera parada
if ANIM:
    for f in range(1, FRAMES + 2, 4):
        t = (f - 1) / FRAMES
        k = 1.0 + 0.035 * math.sin(t * TAU * 2)
        orb.scale = (k, k, k)
        orb.keyframe_insert('scale', frame=f)
        sv.rotation_euler = (0, t * TAU, 0)
        sv.keyframe_insert('rotation_euler', frame=f)
        sh.rotation_euler = (0, 0, t * TAU)
        sh.keyframe_insert('rotation_euler', frame=f)

# ------------------------------------------------------------------ render + bloom
scene.render.fps = FPS
scene.frame_start = 1
scene.frame_end = FRAMES
scene.render.engine = 'BLENDER_EEVEE_NEXT'
scene.eevee.taa_render_samples = SAMPLES
scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.film_transparent = False
try:
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Punchy'
except Exception:
    pass
scene.view_settings.exposure = 0.05
scene.render.use_compositing = True
scene.use_nodes = True
ct = scene.node_tree
for n in list(ct.nodes):
    ct.nodes.remove(n)
rl = ct.nodes.new('CompositorNodeRLayers')
glare = ct.nodes.new('CompositorNodeGlare')
comp = ct.nodes.new('CompositorNodeComposite')
for gt in ('BLOOM', 'FOG_GLOW'):
    try:
        glare.glare_type = gt
        break
    except Exception:
        continue
for k, v in (('Threshold', 0.75), ('Smoothness', 0.4), ('Strength', 0.85), ('Size', 0.5), ('Saturation', 1.0)):
    for inp in glare.inputs:
        if inp.name == k or inp.name.startswith(k):
            try:
                inp.default_value = v
            except Exception:
                pass
ct.links.new(rl.outputs['Image'], glare.inputs['Image'])
ct.links.new(glare.outputs['Image'], comp.inputs['Image'])

if ANIM:
    for f in range(1, FRAMES + 1):
        scene.frame_set(f)
        scene.render.filepath = os.path.join(OUTDIR, 'o_%04d.png' % f)
        bpy.ops.render.render(write_still=True)
else:
    scene.frame_set(1)
    scene.render.filepath = os.path.join(OUTDIR, 'orb_preview.png')
    bpy.ops.render.render(write_still=True)
print('ORB_OK', 'frames', FRAMES, 'em %.1fs' % (time.time() - t0))
