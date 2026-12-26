"""
Fundo cósmico 3D ANIMADO do World Bloom Idle (Blender 4.5, EEVEE Next, loop sem costura).

Uso:
  blender --background --factory-startup --python scripts/art/blender_cosmos.py -- \
      --outdir scripts/art/renders/cosmos --w 1600 --h 900 --samples 16 --frames 144 --f1 1 --f2 144 --step 1

Gera frames PNG (frame_0001.png ...) de um loop de 6 s (24 fps): nebulosas coloridas que respiram,
estrelas piscando, brilhos de 4 pontas, dois planetas distantes (um com anel e luas), estrelas
cadentes e poeira luminosa. O centro fica calmo porque o planeta do jogo cobre essa área.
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

OUTDIR = ARGS.get('outdir', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'renders', 'cosmos'))
W = int(ARGS.get('w', '1280'))
H = int(ARGS.get('h', '720'))
SAMPLES = int(ARGS.get('samples', '16'))
FRAMES = int(ARGS.get('frames', '144'))
F1 = int(ARGS.get('f1', '1'))
F2 = int(ARGS.get('f2', str(FRAMES)))
STEP = int(ARGS.get('step', '1'))
ANIM = ARGS.get('anim', '1') == '1'
FPS = 24
os.makedirs(OUTDIR, exist_ok=True)

t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
rng = random.Random(2027)
TAU = math.tau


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


def glow_sprite(name, loc, size, color, strength=1.0, inner=0.0, outer=0.52, squash=1.0):
    bpy.ops.mesh.primitive_plane_add(size=size, location=loc, rotation=(math.radians(90), 0, 0))
    o = bpy.context.object
    o.name = name
    o.scale = (1.0, squash, 1.0)
    m = bpy.data.materials.new(name + '_mat')
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sub = nt.nodes.new('ShaderNodeVectorMath')
    sub.operation = 'SUBTRACT'
    sub.inputs[1].default_value = (0.5, 0.5, 0.5)
    ln = nt.nodes.new('ShaderNodeVectorMath')
    ln.operation = 'LENGTH'
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'EASE'
    ramp.color_ramp.elements[0].position = inner
    ramp.color_ramp.elements[0].color = (1, 1, 1, 1)
    ramp.color_ramp.elements[1].position = outer
    ramp.color_ramp.elements[1].color = (0, 0, 0, 1)
    mix = nt.nodes.new('ShaderNodeMixShader')
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = srgb(color)
    em.inputs['Strength'].default_value = strength
    nt.links.new(tc.outputs['Generated'], sub.inputs[0])
    nt.links.new(sub.outputs['Vector'], ln.inputs[0])
    nt.links.new(ln.outputs['Value'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], mix.inputs['Fac'])
    nt.links.new(tr.outputs['BSDF'], mix.inputs[1])
    nt.links.new(em.outputs['Emission'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
    for attr, val in (('surface_render_method', 'BLENDED'), ('blend_method', 'BLEND')):
        try:
            setattr(m, attr, val)
        except Exception:
            pass
    o.data.materials.append(m)
    o.visible_shadow = False
    return o


def ico(name, radius, subdiv=1, loc=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=radius, location=loc)
    o = bpy.context.object
    o.name = name
    for poly in o.data.polygons:
        poly.use_smooth = True
    if mat is not None:
        o.data.materials.append(mat)
    return o


def sphere(name, radius, loc=(0, 0, 0), scale=(1, 1, 1), rot=None, mat=None, segs=48, rings=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=radius, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    if rot is not None:
        o.rotation_euler = rot
    for poly in o.data.polygons:
        poly.use_smooth = True
    if mat is not None:
        o.data.materials.append(mat)
    return o


def parent(obj, par):
    obj.parent = par
    obj.matrix_parent_inverse.identity()


def look_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()


# ------------------------------------------------------------------ mundo
world = bpy.data.worlds.new('Cosmos')
world.use_nodes = True
scene.world = world
wnt = world.node_tree
for n in list(wnt.nodes):
    wnt.nodes.remove(n)
w_out = wnt.nodes.new('ShaderNodeOutputWorld')
w_bg = wnt.nodes.new('ShaderNodeBackground')
w_tc = wnt.nodes.new('ShaderNodeTexCoord')
w_sep = wnt.nodes.new('ShaderNodeSeparateXYZ')
w_ramp = wnt.nodes.new('ShaderNodeValToRGB')
w_ramp.color_ramp.interpolation = 'EASE'
w_ramp.color_ramp.elements[0].position = 0.0
w_ramp.color_ramp.elements[0].color = srgb('#33206f')
w_ramp.color_ramp.elements[1].position = 1.0
w_ramp.color_ramp.elements[1].color = srgb('#04071d')
wm1 = w_ramp.color_ramp.elements.new(0.4)
wm1.color = srgb('#121445')
wm2 = w_ramp.color_ramp.elements.new(0.72)
wm2.color = srgb('#0a0c30')
wnt.links.new(w_tc.outputs['Generated'], w_sep.inputs['Vector'])
wnt.links.new(w_sep.outputs['Z'], w_ramp.inputs['Fac'])
wnt.links.new(w_ramp.outputs['Color'], w_bg.inputs['Color'])
wnt.links.new(w_bg.outputs['Background'], w_out.inputs['Surface'])

# ------------------------------------------------------------------ nebulosas (planos suaves)
SPRITES = [
    # nome, (x, y, z), tamanho, cor, força, squash
    ('NebMenta', (-5.4, 10.0, 2.5), 14.5, '#19c2ae', 0.50, 1.15),
    ('NebVioleta', (5.6, 10.5, 2.1), 13.5, '#6a5cff', 0.52, 0.95),
    ('NebRosa', (5.2, 9.6, -3.1), 13.0, '#ff5f9a', 0.42, 1.12),
    ('NebAzul', (-5.4, 9.8, -2.9), 13.0, '#2f7fd0', 0.46, 1.05),
    ('NebRoxo', (0.4, 11.2, 1.0), 15.0, '#5a3fe0', 0.36, 1.0),
    ('NebCiano', (2.0, 9.2, -0.9), 8.5, '#3fd0e0', 0.26, 1.0),
    ('NebMagenta', (-2.2, 9.0, 0.7), 8.0, '#ff8fd0', 0.20, 1.0),
]
sprites = [(glow_sprite(n, loc, size, col, st, squash=sq), loc) for (n, loc, size, col, st, sq) in SPRITES]
if ANIM:
    for i, (o, loc) in enumerate(sprites):
        ph = 0.19 * i
        base_scale = o.scale.copy()
        for f in list(range(1, FRAMES + 2, 6)):
            t = (f - 1) / FRAMES
            o.location = Vector(loc) + Vector((0.55 * math.sin((t + ph) * TAU), 0, 0.32 * math.cos((t + ph) * TAU)))
            k = 1.0 + 0.07 * math.sin((t * 2 + ph * 2) * TAU)
            o.scale = (base_scale.x * k, base_scale.y * k, base_scale.z)
            o.keyframe_insert('location', frame=f)
            o.keyframe_insert('scale', frame=f)

# ------------------------------------------------------------------ estrelas
star_mats = [
    emission_mat('EstBranca', '#ffffff', 2.8),
    emission_mat('EstDourada', '#ffe08a', 3.0),
    emission_mat('EstAzul', '#bfe3ff', 2.6),
    emission_mat('EstRosa', '#ffc2e2', 2.6),
    emission_mat('EstMenta', '#a9f0ff', 2.5),
]
twinklers = []
for i in range(290):
    x = rng.uniform(-11.5, 11.5)
    z = rng.uniform(-6.2, 6.2)
    y = rng.uniform(1.5, 12.0)
    r = rng.uniform(0.02, 0.062) * (0.8 + 0.35 * rng.random())
    o = ico('Est%03d' % i, r, 1, (x, y, z), rng.choice(star_mats))
    if i % 3 != 0 and ANIM:
        twinklers.append((o, rng.uniform(0, 1), rng.choice((2, 3, 4)), rng.uniform(0.35, 0.65)))
    elif rng.random() < 0.35:
        o.scale = (0.6, 0.6, 2.2)
        if ANIM:
            twinklers.append((o, rng.uniform(0, 1), rng.choice((2, 3)), rng.uniform(0.3, 0.55)))

if ANIM:
    for (o, ph, kcyc, amp) in twinklers:
        base = o.scale.copy()
        for f in range(1, FRAMES + 2, 4):
            t = (f - 1) / FRAMES
            k = 1.0 + amp * math.sin((t * kcyc + ph) * TAU)
            o.scale = (base.x * k, base.y * k, base.z * k)
            o.keyframe_insert('scale', frame=f)

# brilhos de 4 pontas maiores
for i in range(26):
    x = rng.uniform(-9.5, 9.5)
    z = rng.uniform(-5.2, 5.4)
    y = rng.uniform(2.0, 8.5)
    if abs(x) < 1.6 and abs(z) < 1.2:
        x += 2.6 if x >= 0 else -2.6
    o = ico('Brilho%02d' % i, rng.uniform(0.055, 0.095), 1, (x, y, z), rng.choice(star_mats))
    o.scale = (0.62, 0.62, 2.1)
    o.rotation_euler = (0, 0, rng.uniform(-0.35, 0.35))
    if ANIM:
        ph = rng.uniform(0, 1)
        kc = rng.choice((2, 3))
        for f in range(1, FRAMES + 2, 4):
            t = (f - 1) / FRAMES
            k = 0.62 + 0.42 * (0.5 + 0.5 * math.sin((t * kc + ph) * TAU))
            o.scale = (0.62 * k, 0.62 * k, 2.1 * k)
            o.keyframe_insert('scale', frame=f)

# ------------------------------------------------------------------ planetas distantes


def planet_mat(name, stops):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get('Principled BSDF')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    mp = nt.nodes.new('ShaderNodeMapRange')
    mp.inputs['From Min'].default_value = -0.5
    mp.inputs['From Max'].default_value = 0.5
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'EASE'
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = srgb(stops[0][1])
    ramp.color_ramp.elements[1].position = 1.0
    ramp.color_ramp.elements[1].color = srgb(stops[-1][1])
    for (pos, col) in stops[1:-1]:
        e = ramp.color_ramp.elements.new(pos)
        e.color = srgb(col)
    nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])
    nt.links.new(sep.outputs['Z'], mp.inputs['Value'])
    nt.links.new(mp.outputs['Result'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.45
    bsdf.inputs['Emission Strength'].default_value = 0.55
    nt.links.new(ramp.outputs['Color'], bsdf.inputs['Emission Color'])
    return m


def make_planet(name, loc, radius, stops, tilt, ring_col, land_cols, spin):
    pm = planet_mat(name + '_mat', stops)
    root = bpy.data.objects.new(name + '_root', None)
    root.location = loc
    root.rotation_euler = tilt
    scene.collection.objects.link(root)
    body = sphere(name + '_corpo', radius, (0, 0, 0), mat=pm, segs=64, rings=32)
    parent(body, root)
    pivot = bpy.data.objects.new(name + '_pivot', None)
    scene.collection.objects.link(pivot)
    parent(pivot, root)
    # manchas em relevo girando com o pivô
    for i in range(4):
        ang = i * 1.7 + 0.4
        lat = 0.5 * math.sin(i * 2.1)
        d = Vector((math.cos(ang) * math.cos(lat), math.sin(ang) * math.cos(lat), math.sin(lat)))
        lm = emission_mat(name + '_land%d' % i, land_cols[i % len(land_cols)], 0.9)
        lm.node_tree.nodes.get('Principled BSDF') if False else None
        blob = sphere(name + '_blob%d' % i, radius, (0, 0, 0), scale=(0.42, 0.30, 0.10), mat=lm, segs=24, rings=12)
        blob.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
        blob.location = d * radius * 0.93
        parent(blob, pivot)
    # anel
    rm = emission_mat(name + '_anel', ring_col, 1.4)
    bpy.ops.mesh.primitive_torus_add(major_radius=radius * 1.75, minor_radius=radius * 0.045, major_segments=96, minor_segments=10, location=(0, 0, 0))
    ring = bpy.context.object
    ring.name = name + '_anel'
    ring.rotation_euler = (math.radians(18), math.radians(-12), 0)
    for poly in ring.data.polygons:
        poly.use_smooth = True
    ring.data.materials.append(rm)
    parent(ring, root)
    # lua orbitando (uma volta por loop)
    moon = ico(name + '_lua', radius * 0.16, 2, (0, 0, 0), emission_mat(name + '_lua_mat', '#ffe9a8', 2.2))
    if ANIM:
        for f in range(1, FRAMES + 2, 4):
            t = (f - 1) / FRAMES
            a = t * TAU
            moon.location = Vector((math.cos(a) * radius * 2.5, math.sin(a) * radius * 2.5 * 0.55, math.sin(a) * radius * 0.9))
            moon.keyframe_insert('location', frame=f)
        for f in range(1, FRAMES + 2, 4):
            t = (f - 1) / FRAMES
            pivot.rotation_euler = (0.0, 0.0, spin * t * TAU)
            pivot.keyframe_insert('rotation_euler', frame=f)
    else:
        moon.location = (radius * 2.5, 0, 0)
    parent(moon, root)
    return root


# planeta 1: violeta/rosa com anel dourado (canto superior esquerdo do céu)
p1 = make_planet('Planeta1', (-5.7, 8.2, 2.5), 1.15, [(0.0, '#3a2a9a'), (0.38, '#8a6cf0'), (0.72, '#ffc2e0'), (1.0, '#ffe6f4')], (math.radians(10), math.radians(-6), 0),
                 '#ffd36e', ['#62e6c0', '#ff9fcb', '#ffe08a'], 1)
# planeta 2: verde-água pequeno (canto inferior direito)
p2 = make_planet('Planeta2', (6.4, 9.0, -2.4), 0.62, [(0.0, '#0f4a5a'), (0.45, '#1fb99a'), (1.0, '#a9f0e0')], (math.radians(-8), math.radians(10), 0),
                 '#a9f0ff', ['#ffe08a', '#7fd8ff'], -1)

if ANIM:
    for root, loc, ph in ((p1, (-5.7, 8.2, 2.5), 0.1), (p2, (6.4, 9.0, -2.4), 0.55)):
        for f in range(1, FRAMES + 2, 6):
            t = (f - 1) / FRAMES
            root.location = Vector(loc) + Vector((0, 0, 0.22 * math.sin((t + ph) * TAU)))
            root.keyframe_insert('location', frame=f)

# ------------------------------------------------------------------ estrelas cadentes
STREAK_COLORS = ['#ffffff', '#ffe08a', '#bfe3ff']
streaks = [
    # (frame início, duração, de (x,y,z) para (x,y,z), cor)
    (14, 20, (-6.8, 5.5, 4.6), (-1.6, 5.0, 2.2), '#ffffff'),
    (62, 22, (6.6, 4.8, 3.2), (2.2, 4.4, 1.0), '#ffe08a'),
    (104, 18, (4.8, 6.0, 4.8), (1.2, 5.4, 2.6), '#bfe3ff'),
]
for i, (start, dur, p0, p1v, col) in enumerate(streaks):
    sm = emission_mat('CadenteMat%d' % i, col, 7.0)
    st = ico('Cadente%d' % i, 0.07, 1, p0, sm)
    st.scale = (0, 0, 0)
    if ANIM:
        d = (Vector(p1v) - Vector(p0)).normalized()
        st.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
        for f in range(1, FRAMES + 1):
            if f < start or f > start + dur:
                st.location = p0
                st.scale = (0, 0, 0)
            else:
                u = (f - start) / dur
                st.location = Vector(p0).lerp(Vector(p1v), u)
                u_in = min(1.0, (f - start) / 2.0)
                u_out = min(1.0, (start + dur - f) / 4.0)
                k = max(0.0, min(u_in, u_out))
                st.scale = (0.075 * k, 0.075 * k, 7.2 * k)
            st.keyframe_insert('location', frame=f)
            st.keyframe_insert('scale', frame=f)
        st.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    else:
        st.scale = (0, 0, 0)

# ------------------------------------------------------------------ poeira luminosa (bokeh suave)
DUST = [
    ('#ffe08a', 0.26, 1.35), ('#a9f0ff', 0.24, 1.2), ('#ffc2e2', 0.24, 1.45), ('#9dffc0', 0.22, 1.1),
    ('#c9b6ff', 0.26, 1.5), ('#ffe08a', 0.22, 1.1), ('#a9f0ff', 0.22, 1.4), ('#ffc2e2', 0.22, 1.25),
    ('#c9b6ff', 0.22, 1.3),
]
dust = []
for i, (col, st, size) in enumerate(DUST):
    x = rng.uniform(-6.6, 6.6)
    z = rng.uniform(-3.4, 3.6)
    y = rng.uniform(0.8, 3.6)
    o = glow_sprite('Poeira%02d' % i, (x, y, z), size, col, st, inner=0.08, outer=0.5)
    dust.append((o, Vector((x, y, z)), rng.uniform(0.4, 1.1), rng.uniform(0.35, 0.9), rng.uniform(0, 1)))
if ANIM:
    for (o, base, rad, spd, ph) in dust:
        for f in range(1, FRAMES + 2, 6):
            t = (f - 1) / FRAMES
            a = (t * spd + ph) * TAU
            o.location = base + Vector((math.cos(a) * rad, 0, math.sin(a) * rad * 0.6 + 0.35 * math.sin((t * 2 + ph) * TAU)))
            o.keyframe_insert('location', frame=f)

# ------------------------------------------------------------------ câmera (respiração bem suave)
bpy.ops.object.camera_add(location=(0, -12.5, 0.35))
cam = bpy.context.object
cam.name = 'Camera'
look_at(cam, (0, 6, 0.15))
cam.data.lens = 32
scene.camera = cam
if ANIM:
    for f in range(1, FRAMES + 2, 6):
        t = (f - 1) / FRAMES
        cam.location = (0.42 * math.sin(t * TAU), -12.5 + 0.35 * math.cos(t * TAU), 0.35 + 0.2 * math.sin(t * TAU + 0.8))
        look_at(cam, (0.1 * math.sin(t * TAU), 6, 0.15))
        cam.keyframe_insert('location', frame=f)
        cam.keyframe_insert('rotation_euler', frame=f)

# ------------------------------------------------------------------ render
scene.render.fps = FPS
scene.frame_start = F1
scene.frame_end = F2
scene.render.engine = 'BLENDER_EEVEE_NEXT'
scene.eevee.taa_render_samples = SAMPLES
try:
    scene.eevee.use_raytracing = False
except Exception:
    pass
scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.film_transparent = False
try:
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Punchy'
except Exception as exc:
    print('aviso view transform:', exc)
scene.view_settings.exposure = 0.15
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
for key, val in (('Threshold', 1.0), ('Smoothness', 0.4), ('Strength', 0.8), ('Size', 0.6), ('Saturation', 1.0)):
    for inp in glare.inputs:
        if inp.name == key or inp.name.startswith(key):
            try:
                inp.default_value = val
            except Exception:
                pass
ct.links.new(rl.outputs['Image'], glare.inputs['Image'])
ct.links.new(glare.outputs['Image'], comp.inputs['Image'])

if ANIM:
    scene.render.filepath = os.path.join(OUTDIR, 'frame_')
    rendered = 0
    frame_list = [int(x) for x in ARGS['list'].split(',')] if 'list' in ARGS else list(range(F1, F2 + 1, STEP))
    for f in frame_list:
        scene.frame_set(f)
        scene.render.filepath = os.path.join(OUTDIR, 'frame_%04d.png' % f)
        bpy.ops.render.render(write_still=True)
        rendered += 1
        if rendered % 12 == 0:
            print('PROGRESSO %d frames (%.0fs)' % (rendered, time.time() - t0))
else:
    scene.frame_set(1)
    scene.render.filepath = os.path.join(OUTDIR, 'preview.png')
    bpy.ops.render.render(write_still=True)
print('COSMOS_OK', 'frames', F1, '..', F2, 'step', STEP, 'em %.1fs' % (time.time() - t0))
