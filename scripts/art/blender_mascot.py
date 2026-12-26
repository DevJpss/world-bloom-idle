"""
Planeta mascote 3D do World Bloom Idle (Blender 4.5, EEVEE Next, render headless).

Uso:
  blender --background --factory-startup --python scripts/art/blender_mascot.py -- \
      --out <arquivo.png> --size 1024 --samples 64 [--bg 0|1] [--frame 1] [--anim 0|1]

Gera o mascote: esfera azul com gradiente, ilhas em relevo (menta), arvorezinhas, brotinho
com duas folhas, olhos com brilho, sorriso, bochechas, anel dourado, luas e estrelas.
Com --anim=1 monta também a animação (flutuar, piscar, balançar o brotinho, anel girando).
"""
import math
import os
import sys
import time

import bpy
from mathutils import Vector, Euler

# ------------------------------------------------------------------ argumentos
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ARGS = {}
for i in range(0, len(argv), 2):
    if i + 1 < len(argv) and argv[i].startswith('--'):
        ARGS[argv[i][2:]] = argv[i + 1]
OUT = ARGS.get('out', 'mascot-test.png')
SIZE = int(ARGS.get('size', '640'))
SAMPLES = int(ARGS.get('samples', '32'))
ANIM = ARGS.get('anim', '0') == '1'
MOOD = ARGS.get('mood', 'normal')  # 'happy' = olhos fechados de alegria + sorriso maior (celebração do Renascer)
FRAME = int(ARGS.get('frame', '1'))
FPS = 24
LOOP_FRAMES = int(ARGS.get('frames', '144'))  # 6 s a 24 fps

t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ------------------------------------------------------------------ utilitários


def srgb(hexstr):
    """#rrggbb (sRGB) -> tupla linear RGBA para os shaders."""
    h = hexstr.lstrip('#')
    r, g, b = (int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))

    def lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (lin(r), lin(g), lin(b), 1.0)


def mat(name, color, rough=0.45, metal=0.0, emis=None, emis_strength=0.0, sss=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = srgb(color)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if 'Coat Weight' in bsdf.inputs:
        bsdf.inputs['Coat Weight'].default_value = coat
    if emis is not None:
        bsdf.inputs['Emission Color'].default_value = srgb(emis)
        bsdf.inputs['Emission Strength'].default_value = emis_strength
    if sss > 0 and 'Subsurface Weight' in bsdf.inputs:
        bsdf.inputs['Subsurface Weight'].default_value = sss
        if 'Subsurface Radius' in bsdf.inputs:
            bsdf.inputs['Subsurface Radius'].default_value = (0.25, 0.18, 0.12)
        if 'Subsurface Scale' in bsdf.inputs:
            bsdf.inputs['Subsurface Scale'].default_value = 0.12
    return m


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


def assign(obj, material):
    obj.data.materials.clear()
    obj.data.materials.append(material)


def smooth(obj):
    for poly in obj.data.polygons:
        poly.use_smooth = True


def sphere(name, radius=1.0, segments=48, rings=24, location=(0, 0, 0), scale=(1, 1, 1), rotation=None, material=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=radius, location=location)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    if rotation is not None:
        o.rotation_euler = rotation
    smooth(o)
    if material is not None:
        assign(o, material)
    return o


def ico(name, radius=0.1, subdiv=2, location=(0, 0, 0), material=None):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=radius, location=location)
    o = bpy.context.object
    o.name = name
    smooth(o)
    if material is not None:
        assign(o, material)
    return o


def look_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()


def parent_to(obj, parent):
    obj.parent = parent
    obj.matrix_parent_inverse = parent.matrix_world.inverted()


# ------------------------------------------------------------------ mundo (fundo em gradiente)
world = bpy.data.worlds.new('CosmicPopup')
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
w_ramp.color_ramp.elements[0].color = srgb('#3a2078')   # embaixo: roxo quente
w_ramp.color_ramp.elements[1].position = 1.0
w_ramp.color_ramp.elements[1].color = srgb('#050822')   # em cima: azul-noite
w_mid = w_ramp.color_ramp.elements.new(0.45)
w_mid.color = srgb('#171a5a')                            # meio: índigo
wnt.links.new(w_tc.outputs['Generated'], w_sep.inputs['Vector'])
wnt.links.new(w_sep.outputs['Z'], w_ramp.inputs['Fac'])
wnt.links.new(w_ramp.outputs['Color'], w_bg.inputs['Color'])
w_bg.inputs['Strength'].default_value = 1.0
wnt.links.new(w_bg.outputs['Background'], w_out.inputs['Surface'])

# ------------------------------------------------------------------ materiais
M = {
    'eye': mat('Olho', '#140f3a', rough=0.18, coat=0.6),
    'eye_hi': emission_mat('OlhoBrilho', '#ffffff', 3.0),
    'mouth': mat('Boca', '#140f3a', rough=0.35),
    'blush': emission_mat('Bochecha', '#ff7fa8', 0.55),
    'leaf': mat('Folha', '#3fc878', rough=0.4, sss=0.2, emis='#3fc878', emis_strength=0.22),
    'leaf_hi': mat('FolhaClara', '#9bf7b4', rough=0.38, emis='#9bf7b4', emis_strength=0.26),
    'leaf_dark': mat('FolhaEscura', '#23935c', rough=0.45, emis='#23935c', emis_strength=0.12),
    'stem': mat('Caule', '#4cc474', rough=0.42, emis='#4cc474', emis_strength=0.18),
    'trunk': mat('Tronco', '#7a4f2a', rough=0.6),
    'land_a': mat('IlhaMenta', '#7fe6b4', rough=0.45, emis='#7fe6b4', emis_strength=0.16),
    'land_b': mat('IlhaVerde', '#4fcf96', rough=0.45, emis='#4fcf96', emis_strength=0.14),
    'sand': mat('Areia', '#ffd98a', rough=0.5, emis='#ffd98a', emis_strength=0.14),
    'tree': mat('Copa', '#1f9a66', rough=0.42, emis='#1f9a66', emis_strength=0.18),
    'tree_hi': mat('CopaClara', '#58d898', rough=0.4, emis='#58d898', emis_strength=0.22),
    'ring': mat('Anel', '#ffd36e', rough=0.25, metal=0.35, emis='#ffcf6e', emis_strength=1.6, coat=0.5),
    'moon_gold': emission_mat('LuaDourada', '#ffe08a', 2.4),
    'moon_pink': emission_mat('LuaRosa', '#ff9fcb', 2.2),
    'moon_mint': emission_mat('LuaMenta', '#7ff0d0', 2.2),
}

# ------------------------------------------------------------------ planeta (gradiente vertical + brilho)
planet_mat = bpy.data.materials.new('Planeta')
planet_mat.use_nodes = True
pnt = planet_mat.node_tree
p_bsdf = pnt.nodes.get('Principled BSDF')
p_tc = pnt.nodes.new('ShaderNodeTexCoord')
p_sep = pnt.nodes.new('ShaderNodeSeparateXYZ')
p_map = pnt.nodes.new('ShaderNodeMapRange')
p_map.inputs['From Min'].default_value = -1.0
p_map.inputs['From Max'].default_value = 1.0
p_ramp = pnt.nodes.new('ShaderNodeValToRGB')
p_ramp.color_ramp.interpolation = 'EASE'
p_ramp.color_ramp.elements[0].position = 0.0
p_ramp.color_ramp.elements[0].color = srgb('#1b36b8')   # embaixo: azul profundo
p_ramp.color_ramp.elements[1].position = 1.0
p_ramp.color_ramp.elements[1].color = srgb('#aeeeff')   # em cima: ciano claro
e1 = p_ramp.color_ramp.elements.new(0.40)
e1.color = srgb('#3a7cf0')
e2 = p_ramp.color_ramp.elements.new(0.72)
e2.color = srgb('#62c4ff')
pnt.links.new(p_tc.outputs['Object'], p_sep.inputs['Vector'])
pnt.links.new(p_sep.outputs['Z'], p_map.inputs['Value'])
pnt.links.new(p_map.outputs['Result'], p_ramp.inputs['Fac'])
pnt.links.new(p_ramp.outputs['Color'], p_bsdf.inputs['Base Color'])
p_bsdf.inputs['Roughness'].default_value = 0.32
p_bsdf.inputs['Emission Strength'].default_value = 0.30
pnt.links.new(p_ramp.outputs['Color'], p_bsdf.inputs['Emission Color'])
if 'Coat Weight' in p_bsdf.inputs:
    p_bsdf.inputs['Coat Weight'].default_value = 0.35
    p_bsdf.inputs['Coat Roughness'].default_value = 0.18

root = bpy.data.objects.new('Mascote', None)
scene.collection.objects.link(root)

planet = sphere('Planeta', radius=1.0, segments=96, rings=48, material=planet_mat)
parent_to(planet, root)

# ------------------------------------------------------------------ ilhas em relevo


def dirv(x, y, z):
    return Vector((x, y, z)).normalized()


def land(name, direction, rx, ry, thick, material, lift=0.03):
    d = dirv(*direction)
    o = sphere(name, radius=1.0, segments=40, rings=20, scale=(rx, ry, thick), material=material)
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    o.location = d * (1.0 + lift - thick * 0.62)
    parent_to(o, root)
    return o, d


# ilha grande (baixo-esquerda), ilha direita (cima) e uma menor (baixo-frente)
land('IlhaA', (-0.56, -0.66, -0.34), 0.34, 0.22, 0.08, M['land_a'])
land('IlhaA2', (-0.74, -0.58, -0.22), 0.18, 0.14, 0.065, M['land_b'])
land('IlhaB', (0.50, -0.66, 0.42), 0.27, 0.19, 0.075, M['land_a'])
land('IlhaB2', (0.66, -0.60, 0.28), 0.14, 0.11, 0.06, M['land_b'])
land('IlhaC', (-0.15, -0.86, -0.52), 0.19, 0.12, 0.06, M['land_b'])
land('AreiaA', (-0.40, -0.80, -0.47), 0.14, 0.08, 0.05, M['sand'], lift=0.045)
land('AreiaB', (0.58, -0.70, 0.36), 0.10, 0.06, 0.045, M['sand'], lift=0.045)

# ------------------------------------------------------------------ arvorezinhas


def tree(name, direction, size=1.0):
    d = dirv(*direction)
    q = d.to_track_quat('Z', 'Y')
    base = d * 1.05
    # tronco
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.016 * size, depth=0.085 * size, location=base + d * (0.03 * size))
    tr = bpy.context.object
    tr.name = name + '_tronco'
    tr.rotation_euler = q.to_euler()
    smooth(tr)
    assign(tr, M['trunk'])
    parent_to(tr, root)
    # copa (duas bolinhas)
    c1 = sphere(name + '_copa', radius=0.062 * size, segments=20, rings=12, location=base + d * (0.105 * size), material=M['tree'])
    parent_to(c1, root)
    c2 = sphere(name + '_copa2', radius=0.042 * size, segments=16, rings=10, location=base + d * (0.10 * size) + Vector((-0.02, -0.03, 0.035)) * size, material=M['tree_hi'])
    parent_to(c2, root)


tree('Arvore1', (-0.60, -0.74, -0.30), 1.55)
tree('Arvore2', (-0.45, -0.80, -0.42), 1.25)
tree('Arvore3', (0.52, -0.72, 0.40), 1.4)

# ------------------------------------------------------------------ rosto


def face_dir(x, z, depth=1.0):
    """Ponto na frente (-Y) da esfera, com parâmetro em x/z relativos ao raio."""
    y = -math.sqrt(max(0.02, depth * depth - x * x - z * z))
    return Vector((x, y, z))


# olhos (achatados contra a esfera, com brilho)
for side, sx in (('E', -1), ('D', 1)):
    ex = 0.235 * sx
    ez = 0.075
    d = face_dir(ex, ez, 1.0).normalized()
    if MOOD == 'happy':
        eye = sphere('Olho' + side, radius=1.0, segments=32, rings=20, scale=(0.092, 0.026, 0.05), material=M['eye'])
        eye.rotation_euler = (d.to_track_quat('Z', 'Y').to_euler())
        eye.location = d * 0.992
        parent_to(eye, root)
        continue
    eye = sphere('Olho' + side, radius=1.0, segments=32, rings=20, scale=(0.085, 0.118, 0.05), material=M['eye'])
    eye.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    eye.location = d * 0.992
    parent_to(eye, root)
    # brilho do olho (bolinha branca em cima à esquerda)
    hl_dir = face_dir(ex - 0.030, ez + 0.048, 1.0).normalized()
    hl = sphere('Brilho' + side, radius=0.030, segments=18, rings=10, location=hl_dir * 1.022, material=M['eye_hi'])
    parent_to(hl, root)
    hl2 = sphere('Brilho2' + side, radius=0.013, segments=14, rings=8, location=face_dir(ex + 0.032, ez - 0.045, 1.0).normalized() * 1.026, material=M['eye_hi'])
    parent_to(hl2, root)

# bochechas
for side, sx in (('E', -1), ('D', 1)):
    cx = 0.43 * sx
    cz = -0.085
    d = face_dir(cx, cz, 1.0).normalized()
    ch = sphere('Bochecha' + side, radius=1.0, segments=24, rings=14, scale=(0.095, 0.062, 0.03), material=M['blush'])
    ch.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    ch.location = d * 0.985
    parent_to(ch, root)

# sorriso (curva com espessura, colada na frente da esfera)
curve = bpy.data.curves.new('SorrisoCurva', 'CURVE')
curve.dimensions = '3D'
curve.fill_mode = 'FULL'
curve.bevel_depth = 0.042 if MOOD == 'happy' else 0.034
curve.bevel_resolution = 6
curve.use_fill_caps = True
spline = curve.splines.new('BEZIER')
spline.bezier_points.add(2)
pts = ([face_dir(-0.215, -0.085, 1.0), face_dir(0.0, -0.275, 1.0), face_dir(0.215, -0.085, 1.0)]
       if MOOD == 'happy' else
       [face_dir(-0.175, -0.10, 1.0), face_dir(0.0, -0.235, 1.0), face_dir(0.175, -0.10, 1.0)])
for bp, p in zip(spline.bezier_points, pts):
    bp.co = p.normalized() * 1.022
    bp.handle_left_type = 'AUTO'
    bp.handle_right_type = 'AUTO'
smile = bpy.data.objects.new('Sorriso', curve)
scene.collection.objects.link(smile)
assign(smile, M['mouth'])
parent_to(smile, root)

# ------------------------------------------------------------------ brotinho no topo
sprout = bpy.data.objects.new('Brotinho', None)
sprout.location = (0, 0, 0.985)
scene.collection.objects.link(sprout)
parent_to(sprout, root)

# caule (cilindro levemente curvado = dois segmentos)
bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.044, depth=0.36, location=(0.0, 0.0, 0.99 + 0.18))
stem1 = bpy.context.object
stem1.name = 'Caule'
smooth(stem1)
assign(stem1, M['stem'])
parent_to(stem1, root)
stem1.rotation_euler = (0.0, math.radians(5), 0.0)

# folhas: esferas achatadas e alongadas, inclinadas para cima (esquerda e direita)
leaf_l = sphere('FolhaE', radius=1.0, segments=40, rings=24, scale=(0.31, 0.18, 0.05),
                location=(-0.27, -0.02, 1.40), rotation=(math.radians(4), math.radians(-34), math.radians(8)), material=M['leaf'])
parent_to(leaf_l, root)
leaf_l_hi = sphere('FolhaEBrilho', radius=1.0, segments=32, rings=18, scale=(0.23, 0.11, 0.035),
                   location=(-0.28, -0.06, 1.42), rotation=(math.radians(4), math.radians(-34), math.radians(8)), material=M['leaf_hi'])
parent_to(leaf_l_hi, root)
leaf_l_dark = sphere('FolhaESombra', radius=1.0, segments=32, rings=18, scale=(0.295, 0.07, 0.035),
                     location=(-0.265, 0.03, 1.385), rotation=(math.radians(4), math.radians(-34), math.radians(8)), material=M['leaf_dark'])
parent_to(leaf_l_dark, root)

leaf_r = sphere('FolhaD', radius=1.0, segments=40, rings=24, scale=(0.35, 0.20, 0.055),
                location=(0.285, 0.0, 1.455), rotation=(math.radians(-6), math.radians(28), math.radians(-10)), material=M['leaf'])
parent_to(leaf_r, root)
leaf_r_hi = sphere('FolhaDBrilho', radius=1.0, segments=32, rings=18, scale=(0.26, 0.12, 0.038),
                   location=(0.30, -0.055, 1.48), rotation=(math.radians(-6), math.radians(28), math.radians(-10)), material=M['leaf_hi'])
parent_to(leaf_r_hi, root)
leaf_r_dark = sphere('FolhaDSombra', radius=1.0, segments=32, rings=18, scale=(0.33, 0.075, 0.038),
                     location=(0.28, 0.035, 1.435), rotation=(math.radians(-6), math.radians(28), math.radians(-10)), material=M['leaf_dark'])
parent_to(leaf_r_dark, root)

# ------------------------------------------------------------------ anel dourado + luas + estrelas
RING_TILT = (math.radians(32), math.radians(-7), math.radians(2))
bpy.ops.mesh.primitive_torus_add(major_radius=1.58, minor_radius=0.052, major_segments=128, minor_segments=16, location=(0, 0, -0.1))
ring = bpy.context.object
ring.name = 'Anel'
smooth(ring)
assign(ring, M['ring'])
ring.rotation_euler = RING_TILT
ring.parent = root
# pérolas que percorrem o anel (animação visível sem inclinar o anel sobre o rosto)
pearl_pivot = bpy.data.objects.new('AnelPivo', None)
pearl_pivot.location = (0, 0, -0.1)
pearl_pivot.rotation_euler = RING_TILT
scene.collection.objects.link(pearl_pivot)
pearl_pivot.parent = root
pearl_pivot.matrix_parent_inverse.identity()
for pname, px, pcol, prad in (('PerolaA', 1.58, '#fff3c4', 0.085), ('PerolaB', -1.58, '#ffc2e2', 0.065)):
    pm = emission_mat(pname + 'Mat', pcol, 2.8)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=prad, location=(px, 0, 0))
    pe = bpy.context.object
    pe.name = pname
    for poly in pe.data.polygons:
        poly.use_smooth = True
    pe.data.materials.append(pm)
    pe.parent = pearl_pivot
    pe.matrix_parent_inverse.identity()

# luas / pontinhos orbitando
moon1 = ico('LuaDourada', radius=0.07, subdiv=2, location=(1.78, -0.25, 0.78), material=M['moon_gold'])
moon2 = ico('LuaRosa', radius=0.05, subdiv=2, location=(-1.72, -0.1, -0.62), material=M['moon_pink'])
moon3 = ico('LuaMenta', radius=0.04, subdiv=2, location=(1.15, 0.5, 1.55), material=M['moon_mint'])
for mo in (moon1, moon2, moon3):
    parent_to(mo, root)

# estrelas ao fundo (esferas emissivas) e brilhos de 4 pontas (octaedros esticados)
import random
rng = random.Random(2026)
star_mats = [emission_mat('EstrelaBranca', '#ffffff', 2.6), emission_mat('EstrelaDourada', '#ffe08a', 2.8),
             emission_mat('EstrelaAzul', '#bfe3ff', 2.4), emission_mat('EstrelaRosa', '#ffc2e2', 2.4),
             emission_mat('EstrelaMenta', '#a9f0ff', 2.3)]
sparkle_objs = []
for i in range(120):
    # casca atrás do planeta (y positivo) e laterais
    ang = rng.uniform(0, math.tau)
    rad = rng.uniform(3.2, 7.5)
    x = math.cos(ang) * rad * 1.15
    z = math.sin(ang) * rad * 0.95
    y = rng.uniform(0.4, 5.0)
    size = rng.uniform(0.02, 0.055)
    s = ico('Estrela%02d' % i, radius=size, subdiv=1, location=(x, y, z), material=rng.choice(star_mats))
    if rng.random() < 0.22:
        s.scale = (0.62, 0.62, 2.1)
        s.rotation_euler = (0, 0, rng.uniform(-0.5, 0.5))
        sparkle_objs.append(s)
    # estrelas pequenas também na frente (bem pequenas, para profundidade)
for i in range(34):
    x = rng.uniform(-3.3, 3.3)
    z = rng.uniform(-2.3, 2.7)
    y = rng.uniform(-2.5, -0.5)
    if Vector((x, z)).length < 1.85:
        continue
    ico('EstrelaFrente%02d' % i, radius=rng.uniform(0.014, 0.03), subdiv=1, location=(x, y, z), material=rng.choice(star_mats))
# brilhos de 4 pontas (octaedros esticados) em pontos de destaque
for i, (x, y, z, r, col) in enumerate([
    (-2.55, 3.0, 1.85, 0.05, 0), (2.55, 3.2, 1.95, 0.055, 1), (2.35, 2.6, -1.55, 0.045, 2),
    (-2.45, 2.8, -1.45, 0.05, 0), (0.55, 4.0, 2.35, 0.045, 1), (-1.25, 3.4, 2.25, 0.04, 4),
    (3.05, 3.0, 0.35, 0.04, 3), (-3.1, 3.0, 0.25, 0.04, 1),
]):
    sm = emission_mat('Brilho4_%d' % i, ['#ffffff', '#ffe08a', '#bfe3ff', '#ffc2e2', '#a9f0ff'][col], 3.0)
    sp = ico('Sparkle4_%d' % i, radius=r * 1.2, subdiv=1, location=(x, y, z), material=sm)
    sp.scale = (0.62, 0.62, 2.1)
    sp.rotation_euler = (0, 0, 0.2 * (i % 3 - 1))
    sparkle_objs.append(sp)

# névoas coloridas ao fundo: planos com gradiente radial e mistura transparente (brilho suave)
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

SPRITES = [
    ('NebMenta', (-3.4, 6.0, 1.9), 9.0, '#1fc9b0', 0.50, 1.18),
    ('NebVioleta', (3.8, 6.4, 1.5), 8.6, '#6a5cff', 0.55, 0.95),
    ('NebRosa', (2.9, 5.8, -2.3), 8.0, '#ff5f9a', 0.42, 1.1),
    ('NebAzul', (-3.4, 6.0, -2.1), 8.2, '#2f7fd0', 0.42, 1.05),
    ('NebCentro', (0.0, 7.0, 0.4), 8.8, '#5a4fe0', 0.36, 1.0),
]
sprite_objs = [glow_sprite(n, loc, size, col, st, squash=sq) for (n, loc, size, col, st, sq) in SPRITES]

# ------------------------------------------------------------------ luzes
def area(name, loc, target, energy, size, color):
    bpy.ops.object.light_add(type='AREA', location=loc)
    l = bpy.context.object
    l.name = name
    l.data.energy = energy
    l.data.size = size
    l.data.color = srgb(color)[:3]
    look_at(l, target)
    return l

area('LuzChave', (-3.2, -4.2, 3.6), (0, 0, 0.15), 560, 3.6, '#fff1da')
area('LuzPreenchimento', (3.4, -3.2, -0.6), (0, 0, 0.1), 150, 4.0, '#8f7bff')
area('LuzContorno', (2.4, 2.6, 2.4), (0, 0, 0.3), 480, 2.4, '#6fe8ff')
area('LuzBaixo', (-1.6, -2.0, -3.4), (0, 0, -0.3), 80, 3.0, '#ff8fb8')

# ------------------------------------------------------------------ câmera
bpy.ops.object.camera_add(location=(0.0, -6.3, 0.52))
cam = bpy.context.object
cam.name = 'Camera'
look_at(cam, (0.0, 0.0, 0.16))
cam.data.lens = 58
scene.camera = cam

# ------------------------------------------------------------------ animação (opcional)
if ANIM:
    scene.render.fps = FPS
    scene.frame_start = 1
    scene.frame_end = LOOP_FRAMES
    # rotação do anel: uma volta completa no loop (some no frame final para emendar)
    ring.rotation_mode = 'XYZ'
    for f in range(1, LOOP_FRAMES + 2, 4):
        tt = (f - 1) / LOOP_FRAMES
        pearl_pivot.rotation_euler = (RING_TILT[0], RING_TILT[1], RING_TILT[2] + tt * math.tau)
        pearl_pivot.keyframe_insert('rotation_euler', frame=f)
    # flutuar o mascote inteiro (seno com 2 ciclos no loop)
    base_z = 0.0
    for f in range(1, LOOP_FRAMES + 2, 4):
        t = (f - 1) / LOOP_FRAMES
        root.location = (0.0, 0.0, base_z + 0.085 * math.sin(t * math.tau * 2))
        root.rotation_euler = (math.radians(1.6) * math.sin(t * math.tau), 0.0, math.radians(3.0) * math.sin(t * math.tau * 1))
        root.keyframe_insert('location', frame=f)
        root.keyframe_insert('rotation_euler', frame=f)
    # luas orbitando (uma volta no loop)
    moon_orbit = [(moon1, Vector((1.78, -0.25, 0.78))), (moon2, Vector((-1.72, -0.1, -0.62))), (moon3, Vector((1.15, 0.5, 1.55)))]
    for mo, p in moon_orbit:
        for f in range(1, LOOP_FRAMES + 2, 6):
            tt = (f - 1) / LOOP_FRAMES * math.tau
            isleft = p.x < 0
            rot = Euler((0, tt * (1 if isleft else -1), 0), 'XYZ').to_matrix()
            mo.location = rot @ p + Vector((0, 0, 0.04 * math.sin(tt * 2)))
            mo.keyframe_insert('location', frame=f)
    # piscar os olhos: escala Z dos olhos cai rapidinho em 2 momentos do loop
    eye_objs = [o for o in root.children if o.name in ('OlhoE', 'OlhoD')] if MOOD != 'happy' else []
    for f in range(1, LOOP_FRAMES + 2):
        t = (f - 1) / LOOP_FRAMES
        blink = 0.0
        for tb in (0.22, 0.71):
            blink = max(blink, max(0.0, 1 - abs(t - tb) / 0.045))
        for eo in eye_objs:
            base = eo.get('base_scale')
            if base is None:
                base = tuple(eo.scale)
                eo['base_scale'] = base
            b = list(base)
            # escala local: (largura, altura, profundidade) -> fecha a altura quando pisca
            eo.scale = (b[0], b[1] * (1.0 - 0.86 * blink), b[2])
            eo.keyframe_insert('scale', frame=f)
    # brilho dos olhos some junto (move para trás da superfície)
    for o in root.children:
        if o.name in ('BrilhoE', 'BrilhoD', 'Brilho2E', 'Brilho2D'):
            base_loc = o.location.copy()
            for f in range(1, LOOP_FRAMES + 2, 2):
                t = (f - 1) / LOOP_FRAMES
                blink = 0.0
                for tb in (0.22, 0.71):
                    blink = max(blink, max(0.0, 1 - abs(t - tb) / 0.045))
                o.location = base_loc * (1.0 - 0.35 * blink)
                o.keyframe_insert('location', frame=f)
    if MOOD == 'happy':
        # brilhos de festa flutuando ao redor do mascote (pulsam junto com os outros sparkles)
        festa = [(-0.95, -1.5, 1.25, 0.075, '#fff3c4'), (1.05, -1.4, 0.78, 0.065, '#ffe08a'),
                 (0.9, -1.6, -0.98, 0.07, '#ffc2e2'), (-0.78, -1.5, -1.12, 0.06, '#a9f0ff'),
                 (0.2, -1.7, 1.55, 0.055, '#ffffff'), (-1.15, -1.3, 0.05, 0.055, '#ffe08a')]
        for i, (fx, fy, fz, fr, fcol) in enumerate(festa):
            fm = emission_mat('FestaMat%d' % i, fcol, 3.0)
            fo = ico('Festa%d' % i, radius=fr, subdiv=1, location=(fx, fy, fz), material=fm)
            fo.scale = (0.62, 0.62, 2.2)
            fo.rotation_euler = (0, 0.35 * (i % 3 - 1), 0.2)
            sparkle_objs.append(fo)
    # brotinho balançando (rotação suave em Y)
    sprout_children = [o for o in root.children if o.name in ('Caule', 'FolhaE', 'FolhaEBrilho', 'FolhaESombra', 'FolhaD', 'FolhaDBrilho', 'FolhaDSombra')]
    for o in sprout_children:
        base_rot = o.rotation_euler.copy()
        base_loc = o.location.copy()
        for f in range(1, LOOP_FRAMES + 2, 4):
            t = (f - 1) / LOOP_FRAMES
            sway = math.radians(5.5) * math.sin(t * math.tau * 2)
            o.rotation_euler = (base_rot.x, base_rot.y + sway, base_rot.z)
            o.location = Vector((base_loc.x + 0.035 * math.sin(t * math.tau * 2) * (1 if base_loc.z > 1.1 else 0.4), base_loc.y, base_loc.z))
            o.keyframe_insert('rotation_euler', frame=f)
            o.keyframe_insert('location', frame=f)
    # estrelas piscando (escala pulsante) e névoas respirando
    for s in sparkle_objs:
        b = tuple(s.scale)
        ph = rng.uniform(0, 1)
        for f in range(1, LOOP_FRAMES + 2, 4):
            t = (f - 1) / LOOP_FRAMES
            k = 0.78 + 0.34 * (0.5 + 0.5 * math.sin((t + ph) * math.tau * 2))
            s.scale = (b[0] * k, b[1] * k, b[2] * k)
            s.keyframe_insert('scale', frame=f)
    for i, n in enumerate(sprite_objs):
        base = n.location.copy()
        base_scale = n.scale.copy()
        ph = 0.17 * i
        for f in range(1, LOOP_FRAMES + 2, 6):
            t = (f - 1) / LOOP_FRAMES
            n.location = base + Vector((0.32 * math.sin((t + ph) * math.tau), 0, 0.20 * math.cos((t + ph) * math.tau)))
            k = 1.0 + 0.07 * math.sin((t + ph * 2) * math.tau)
            n.scale = (base_scale.x * k, base_scale.y * k, base_scale.z)
            n.keyframe_insert('location', frame=f)
            n.keyframe_insert('scale', frame=f)
    # câmera com respiração bem suave
    for f in range(1, LOOP_FRAMES + 2, 6):
        t = (f - 1) / LOOP_FRAMES
        cam.location = (0.06 * math.sin(t * math.tau), -6.3, 0.52 + 0.05 * math.sin(t * math.tau * 2))
        look_at(cam, (0.0, 0.0, 0.16))
        cam.keyframe_insert('location', frame=f)
        cam.keyframe_insert('rotation_euler', frame=f)
    scene.frame_set(FRAME)

# ------------------------------------------------------------------ render + compositor (bloom)
scene.render.engine = 'BLENDER_EEVEE_NEXT'
scene.eevee.taa_render_samples = SAMPLES
try:
    scene.eevee.use_raytracing = True
except Exception:
    pass
scene.render.resolution_x = SIZE
scene.render.resolution_y = SIZE
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
TRANSPARENT = ARGS.get('transparent', '0') == '1'
scene.render.film_transparent = TRANSPARENT
if TRANSPARENT:
    scene.render.image_settings.color_mode = 'RGBA'
    for i, n in enumerate(sprite_objs):
        n.hide_render = True
    for o in list(scene.objects):
        if o.name.startswith('Estrela') or o.name.startswith('Sparkle') or o.name.startswith('Lua'):
            o.hide_render = True
    w_bg.inputs['Strength'].default_value = 0.0
try:
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Punchy'
except Exception as exc:
    print('aviso view transform:', exc)
scene.view_settings.exposure = 0.1
scene.render.use_compositing = True
scene.use_nodes = True
ct = scene.node_tree
for n in list(ct.nodes):
    ct.nodes.remove(n)
rl = ct.nodes.new('CompositorNodeRLayers')
glare = ct.nodes.new('CompositorNodeGlare')
comp = ct.nodes.new('CompositorNodeComposite')
names = [i.name for i in glare.inputs]
print('GLARE_INPUTS', names)
for gt in ('BLOOM', 'FOG_GLOW'):
    try:
        glare.glare_type = gt
        break
    except Exception:
        continue
for key, val in (('Threshold', 1.1), ('Smoothness', 0.35), ('Strength', 0.85), ('Size', 0.55), ('Saturation', 1.0)):
    for i in glare.inputs:
        if i.name == key or i.name.startswith(key):
            try:
                i.default_value = val
            except Exception:
                pass
ct.links.new(rl.outputs['Image'], glare.inputs['Image'])
ct.links.new(glare.outputs['Image'], comp.inputs['Image'])

scene.render.filepath = OUT
if ANIM and ARGS.get('sequence', '0') == '1':
    scene.render.filepath = OUT  # prefixo: OUT0001.png ...
    bpy.ops.render.render(animation=True)
else:
    bpy.ops.render.render(write_still=True)
print('RENDER_OK', OUT, 'size', SIZE, 'samples', SAMPLES, 'em %.1fs' % (time.time() - t0))
