"""
Postais 3D das 10 eras do World Bloom Idle (Blender 4.5, EEVEE Next, stills 1000x625).

Uso:
  blender --background --factory-startup --python scripts/art/blender_postcards.py -- \
      --outdir scripts/art/renders/postcards --w 1000 --h 625 --samples 24 [--only 3,9]

Cada postal é uma cena própria (fundo em gradiente, estrelas, planeta com continentes em relevo,
halo, anéis e objetos simbólicos da era). A composição é sempre "planeta à esquerda + motivo à
direita" para a grade do Álbum de Eras ficar coesa. Depois `scripts/art/postcards_post.py`
converte os PNGs em WebP 1000x625 para `src/assets/art/postcards/`.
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
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUTDIR = ARGS.get('outdir', os.path.join(HERE, 'renders', 'postcards'))
if not os.path.isabs(OUTDIR):
    OUTDIR = os.path.join(ROOT, OUTDIR)
W = int(ARGS.get('w', '1000'))
H = int(ARGS.get('h', '625'))
SAMPLES = int(ARGS.get('samples', '24'))
ONLY = [int(x) for x in ARGS.get('only', '').split(',') if x.strip() != '']
os.makedirs(OUTDIR, exist_ok=True)
TAU = math.tau
t_all = time.time()


def srgb(hexstr):
    h = hexstr.lstrip('#')
    r, g, b = (int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))

    def lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (lin(r), lin(g), lin(b), 1.0)


def shade(hexstr, factor):
    """Escurece/clareia uma cor hex (fator 0..1+); devolve hex."""
    h = hexstr.lstrip('#')
    r, g, b = (int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))
    r, g, b = (max(0.0, min(1.0, c * factor)) for c in (r, g, b))
    return '#%02x%02x%02x' % (round(r * 255), round(g * 255), round(b * 255))


# ------------------------------------------------------------------ materiais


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


def solid_mat(name, color, rough=0.55, emission=0.0, metallic=0.0):
    """Principled simples com leve emissão (para objetos que precisam de volume/luz)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = srgb(color)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metallic
    if emission > 0:
        bsdf.inputs['Emission Color'].default_value = srgb(color)
        bsdf.inputs['Emission Strength'].default_value = emission
    return m


def gradient_mat(name, stops, radius, emission=0.6, rough=0.42):
    """Material do planeta: gradiente vertical em coordenadas locais (Z de -radius a +radius)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get('Principled BSDF')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    mp = nt.nodes.new('ShaderNodeMapRange')
    mp.inputs['From Min'].default_value = -radius
    mp.inputs['From Max'].default_value = radius
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'EASE'
    ramp.color_ramp.elements[0].position = stops[0][0]
    ramp.color_ramp.elements[0].color = srgb(stops[0][1])
    ramp.color_ramp.elements[1].position = stops[-1][0]
    ramp.color_ramp.elements[1].color = srgb(stops[-1][1])
    for pos, col in stops[1:-1]:
        e = ramp.color_ramp.elements.new(pos)
        e.color = srgb(col)
    nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])
    nt.links.new(sep.outputs['Z'], mp.inputs['Value'])
    nt.links.new(mp.outputs['Result'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])
    nt.links.new(ramp.outputs['Color'], bsdf.inputs['Emission Color'])
    bsdf.inputs['Emission Strength'].default_value = emission
    bsdf.inputs['Roughness'].default_value = rough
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


# ------------------------------------------------------------------ primitivas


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


def cone(name, r1, r2, depth, loc=(0, 0, 0), rot=None, mat=None, verts=32):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc)
    o = bpy.context.object
    o.name = name
    if rot is not None:
        o.rotation_euler = rot
    for poly in o.data.polygons:
        poly.use_smooth = True
    if mat is not None:
        o.data.materials.append(mat)
    return o


def cube(name, size, loc=(0, 0, 0), scale=(1, 1, 1), rot=None, mat=None):
    bpy.ops.mesh.primitive_cube_add(size=size, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    if rot is not None:
        o.rotation_euler = rot
    if mat is not None:
        o.data.materials.append(mat)
    return o


def torus(name, major, minor, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=128, minor_segments=12, location=loc)
    o = bpy.context.object
    o.name = name
    o.rotation_euler = rot
    o.scale = scale
    for poly in o.data.polygons:
        poly.use_smooth = True
    if mat is not None:
        o.data.materials.append(mat)
    return o


def empty(name, loc=(0, 0, 0), rot=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    e.location = loc
    e.rotation_euler = rot
    bpy.context.scene.collection.objects.link(e)
    return e


def parent(obj, par):
    obj.parent = par
    obj.matrix_parent_inverse.identity()


def look_at(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def face_dir(obj, d):
    obj.rotation_euler = Vector(d).normalized().to_track_quat('Z', 'Y').to_euler()


def parent_to(obj, par, loc=(0, 0, 0), rot=None):
    """Cria o objeto já local ao pai (coordenadas locais), sem herdar transformações erradas."""
    obj.parent = par
    obj.matrix_parent_inverse.identity()
    obj.location = loc
    if rot is not None:
        obj.rotation_euler = rot
    return obj


# ------------------------------------------------------------------ construção do postal


def star_field(rng, count, col_a='#ffffff', col_b='#ffe6a8', y_near=2.6, y_far=6.0):
    mats = [emission_mat('EstrelaA', col_a, 3.0), emission_mat('EstrelaB', col_b, 2.6), emission_mat('EstrelaC', '#bfe6ff', 2.2)]
    for i in range(count):
        x = rng.uniform(-3.4, 3.4)
        z = rng.uniform(-1.85, 1.85)
        y = rng.uniform(y_near, y_far)
        s = rng.uniform(0.008, 0.022) * (1.0 if rng.random() > 0.12 else 1.7)
        ico('Estrela%02d' % i, s, 1, (x, y, z), mats[rng.randrange(len(mats))])


def sparkle_star(loc, size, color, strength=3.0, name='Brilho'):
    """Estrela de 4 pontas (dois octaedros alongados cruzados) para brilhos grandes."""
    m = emission_mat(name + '_mat', color, strength)
    e = empty(name + '_root', loc, (0, 0, math.radians(8)))
    a = ico(name + '_v', size, 1, (0, 0, 0), m)
    a.scale = (0.42, 0.3, 2.7)
    parent(a, e)
    b = ico(name + '_h', size * 0.82, 1, (0, 0, 0), m)
    b.scale = (2.3, 0.3, 0.5)
    parent(b, e)
    return e


def backdrop(bottom, mid, top, strength=1.0, y=6.6):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, y, 0), rotation=(math.radians(90), 0, 0))
    o = bpy.context.object
    o.name = 'Fundo'
    o.scale = (15, 9, 1)
    m = bpy.data.materials.new('FundoMat')
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'EASE'
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = srgb(bottom)
    e1 = ramp.color_ramp.elements.new(0.52)
    e1.color = srgb(mid)
    ramp.color_ramp.elements[2].position = 1.0
    ramp.color_ramp.elements[2].color = srgb(top)
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Strength'].default_value = strength
    nt.links.new(tc.outputs['Generated'], sep.inputs['Vector'])
    nt.links.new(sep.outputs['Y'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], em.inputs['Color'])
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    o.data.materials.append(m)
    return o


def make_planet(cfg):
    r = cfg['radius']
    px, pz = cfg['px'], cfg.get('pz', 0.0)
    root = empty('PlanetaRoot', (px, 0, pz), cfg.get('tilt', (0, 0, 0)))
    mat = gradient_mat('PlanetaMat', cfg['planet'], r, emission=cfg.get('planet_emission', 0.62))
    body = sphere('Planeta', r, (0, 0, 0), mat=mat, segs=64, rings=32)
    parent(body, root)
    # continentes/ilhas em relevo, orientados pela normal
    rng = random.Random(cfg.get('seed', 1))
    for i, (d, size) in enumerate(cfg.get('lands', [])):
        d = Vector(d).normalized()
        col = cfg['land_colors'][i % len(cfg['land_colors'])]
        lm = solid_mat('Terra%d' % i, col, rough=0.7, emission=cfg.get('land_emission', 0.35) * 0.8)
        blob = sphere('Terra%d' % i, r * size, (0, 0, 0), scale=(1.0, 0.8, 0.16), mat=lm, segs=24, rings=12)
        blob.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
        blob.location = d * r * 0.94
        parent(blob, root)
    # halo/atmosfera atrás (sutil: só um aro de luz ao redor do planeta)
    glow_sprite('Halo', (px, 1.25, pz), r * 3.9, cfg['halo'], cfg.get('halo_strength', 0.95) * 0.62, inner=0.2, outer=0.5)
    return root, r, px, pz


def surface_point(px, pz, r, sx, sz, lift=0.0):
    """Ponto na frente do planeta (lado da câmera, y<0) para (sx, sz) em coordenadas de tela -1..1."""
    d = Vector((sx, -math.sqrt(max(0.05, 1 - sx * sx - sz * sz)), sz))
    return Vector((px, 0, pz)) + d * (r + lift), d


# ---- objetos temáticos ------------------------------------------------------


def add_sprout(root, px, pz, r, sx, sz, size, stem_col='#58d68d', leaf_cols=('#7ff0a8', '#39c97a'), name='Broto'):
    loc, d = surface_point(px, pz, r, sx, sz, lift=0.02)
    piv = parent_to(empty(name + '_root'), root, (loc.x - px, loc.y, loc.z - pz), d.to_track_quat('Y', 'Z').to_euler())
    stem_m = solid_mat(name + '_caule', stem_col, rough=0.5, emission=0.35)
    leaf_m = [solid_mat(name + '_folha%d' % i, c, rough=0.45, emission=0.55) for i, c in enumerate(leaf_cols)]
    h = size * 0.95
    stem = cone(name + '_caule', size * 0.08, size * 0.055, h, (0, h * 0.5, 0), mat=stem_m)
    parent(stem, piv)
    for i, (side, up, rot) in enumerate(((-1, 1.0, 0.55), (1, 0.82, -0.6))):
        lf = ico(name + '_folha%d' % i, size * 0.42, 2, (side * size * 0.36, h * (0.74 if i else 0.92), 0.02 * side), leaf_m[i])
        lf.scale = (1.15, 0.42, 0.62)
        lf.rotation_euler = (math.radians(12), math.radians(rot * 38), math.radians(side * -18))
        parent(lf, piv)
    return piv


def add_flower(loc, size, petal_col, center_col='#ffe066', petals=5, name='Flor', rot_z=0.0):
    # plano XZ (de frente para a câmera); rot_z gira no plano da tela (eixo Y)
    piv = empty(name + '_root', loc, (0, rot_z, 0))
    pm = solid_mat(name + '_petala', petal_col, rough=0.4, emission=0.55)
    cm = emission_mat(name + '_miolo', center_col, 2.2)
    for i in range(petals):
        a = (i / petals) * TAU
        pe = ico(name + '_p%d' % i, size * 0.44, 2, (math.cos(a) * size * 0.68, 0, math.sin(a) * size * 0.68), pm)
        pe.scale = (1.0, 0.34, 0.74)
        pe.rotation_euler = (0, -a, 0)
        parent(pe, piv)
    c = ico(name + '_centro', size * 0.31, 2, (0, -size * 0.12, 0), cm)
    c.scale = (1.0, 0.42, 1.0)
    parent(c, piv)
    return piv


def add_cloud(loc, size, color='#ffffff', strength=0.55, n=4, name='Nuvem', seed=1, squash=0.62):
    rng = random.Random(seed)
    piv = empty(name + '_root', loc)
    m = solid_mat(name + '_mat', color, rough=0.9, emission=strength)
    for i in range(n):
        s = size * rng.uniform(0.55, 1.0)
        o = ico(name + '_%d' % i, s, 2, ((i - (n - 1) / 2) * size * 0.72, 0, rng.uniform(-0.1, 0.16) * size * squash), m)
        o.scale = (1.15, 0.62, 0.58 * squash / 0.62)
        parent(o, piv)
    return piv


def add_hut(root, px, pz, r, sx, sz, size, body_col='#f2d6a2', roof_col='#ff7a6b', name='Cabana'):
    loc, d = surface_point(px, pz, r, sx, sz, lift=0.01)
    piv = parent_to(empty(name + '_root'), root, (loc.x - px, loc.y, loc.z - pz), d.to_track_quat('Y', 'Z').to_euler())
    bm = solid_mat(name + '_parede', body_col, rough=0.7, emission=0.25)
    rm = solid_mat(name + '_telhado', roof_col, rough=0.55, emission=0.4)
    body = cube(name + '_corpo', size, (0, size * 0.5, 0), scale=(0.9, 0.85, 0.55), mat=bm)
    parent(body, piv)
    roof = cone(name + '_telhado', size * 0.86, 0.0, size * 0.9, (0, size * 1.2, 0), rot=(0, 0, math.radians(45)), mat=rm, verts=4)
    parent(roof, piv)
    win = ico(name + '_janela', size * 0.14, 1, (-size * 0.55, size * 0.52, 0), emission_mat(name + '_janelaMat', '#ffe58a', 2.2))
    parent(win, piv)
    return piv


def add_spire(root, px, pz, r, sx, sz, size, color, name='Cristal', strength=1.1):
    loc, d = surface_point(px, pz, r, sx, sz, lift=0.0)
    piv = parent_to(empty(name + '_root'), root, (loc.x - px, loc.y, loc.z - pz), d.to_track_quat('Y', 'Z').to_euler())
    m = solid_mat(name + '_mat', color, rough=0.25, emission=strength, metallic=0.2)
    c = ico(name + '_gema', size, 1, (0, size * 0.72, 0), m)
    c.scale = (0.42, 0.42, 1.55)
    parent(c, piv)
    return piv


def add_rocket(loc, rot=(0, 0, 0), scale=1.0, name='Foguete'):
    piv = empty(name + '_root', loc, rot)
    body_m = solid_mat(name + '_corpo', '#f4f7ff', rough=0.3, emission=0.3)
    nose_m = solid_mat(name + '_bico', '#ff6b6b', rough=0.35, emission=0.45)
    fin_m = solid_mat(name + '_aleta', '#ffb84a', rough=0.4, emission=0.4)
    win_m = emission_mat(name + '_janela', '#7fe6ff', 2.0)
    flame_m = emission_mat(name + '_chama', '#ffb42e', 3.0)
    s = scale
    body = cone(name + '_corpo', 0.13 * s, 0.11 * s, 0.58 * s, (0, 0.26 * s, 0), mat=body_m)
    parent(body, piv)
    nose = cone(name + '_bico', 0.112 * s, 0.0, 0.26 * s, (0, 0.68 * s, 0), mat=nose_m)
    parent(nose, piv)
    win = sphere(name + '_janela', 0.065 * s, (0, 0.34 * s, -0.105 * s), scale=(1, 1, 0.45), mat=win_m, segs=24, rings=12)
    parent(win, piv)
    for i in range(3):
        a = i * TAU / 3
        fin = cube(name + '_aleta%d' % i, 1, (math.cos(a) * 0.15 * s, 0.02 * s, math.sin(a) * 0.15 * s), scale=(0.035 * s, 0.16 * s, 0.11 * s), rot=(0, -a, 0), mat=fin_m)
        parent(fin, piv)
    flame = cone(name + '_chama', 0.06 * s, 0.0, 0.3 * s, (0, -0.17 * s, 0), rot=(0, 0, 0), mat=flame_m)
    flame.rotation_euler = (math.radians(180), 0, 0)
    parent(flame, piv)
    return piv


def add_satellite(loc, scale=1.0, name='Satelite', rot=(0.4, 0.2, 0.5)):
    piv = empty(name + '_root', loc, rot)
    s = scale
    body_m = solid_mat(name + '_corpo', '#dfe8ff', rough=0.3, emission=0.3)
    panel_m = solid_mat(name + '_painel', '#5fd7ff', rough=0.25, emission=1.1, metallic=0.3)
    core = cube(name + '_corpo', 0.2 * s, (0, 0, 0), mat=body_m)
    parent(core, piv)
    for side in (-1, 1):
        pan = cube(name + '_painel%d' % side, 1, (side * 0.34 * s, 0, 0), scale=(0.24 * s, 0.01 * s, 0.13 * s), mat=panel_m)
        parent(pan, piv)
        arm = cube(name + '_braco%d' % side, 1, (side * 0.19 * s, 0, 0), scale=(0.08 * s, 0.012 * s, 0.02 * s), mat=body_m)
        parent(arm, piv)
    ant = cone(name + '_antena', 0.02 * s, 0.0, 0.2 * s, (0, 0.17 * s, 0), mat=body_m)
    parent(ant, piv)
    return piv


def add_crescent(loc, radius, color='#fff3c4', name='Lua', rot_z=0.35, strength=1.6):
    piv = empty(name + '_root', loc, (0, rot_z, 0))
    m = solid_mat(name + '_mat', color, rough=0.7, emission=strength)
    a = sphere(name + '_a', radius, (0, 0, 0), mat=m, segs=48, rings=24)
    parent(a, piv)
    b = sphere(name + '_b', radius * 0.82, (radius * 0.6, 0.02, radius * 0.22), segs=32, rings=16)
    parent(b, piv)
    mod = a.modifiers.new('Corte', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.object = b
    bpy.context.view_layer.objects.active = a
    a.select_set(True)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    b.hide_render = True
    return piv


def add_heart(loc, size, color='#ff8fc0', name='Coracao', rot_z=-0.25, strength=1.2):
    piv = empty(name + '_root', loc, (0, rot_z, 0))
    m = solid_mat(name + '_mat', color, rough=0.4, emission=strength)
    s = size
    l = sphere(name + '_e', s * 0.56, (-s * 0.4, s * 0.22, 0), mat=m, segs=32, rings=16)
    r = sphere(name + '_d', s * 0.56, (s * 0.4, s * 0.22, 0), mat=m, segs=32, rings=16)
    tip = cone(name + '_ponta', s * 0.86, 0.0, s * 1.15, (0, -s * 0.42, 0), rot=(0, 0, math.radians(180)), mat=m, verts=32)
    parent(l, piv)
    parent(r, piv)
    parent(tip, piv)
    return piv


# ------------------------------------------------------------------ os 10 postais

CARDS = []


def card(stage, name, bg, planet, land_colors, lands, halo, **extra):
    cfg = dict(stage=stage, name=name, bg=bg, planet=planet, land_colors=land_colors, lands=lands, halo=halo)
    cfg.update(extra)
    CARDS.append(cfg)


# Era 0 — Em formação (Origem): magma, rochas à deriva, meteoros
card(0, 'era00',
     ('#07030c', '#2a0c16', '#7a2414'),
     [(0.0, '#0d0612'), (0.38, '#2c0f18'), (0.7, '#8a2616'), (1.0, '#f26a22')],
     ['#ff6a1e', '#ffc23a', '#b02a16'],
     [((-0.45, -0.8, 0.35), 0.34), ((0.35, -0.85, -0.28), 0.28), ((-0.15, -0.9, -0.55), 0.24), ((0.55, -0.75, 0.42), 0.22), ((-0.05, -0.95, 0.12), 0.16)],
     '#ff5a1e', radius=1.22, px=-0.72, planet_emission=0.5, land_emission=1.15, halo_strength=0.95, seed=3,
     stars=('Estrela', 42), tilt=(0.12, 0.1, -0.25))


def deco_00(root, r, px, pz, cfg):
    # anel de poeira e magma + rochas e meteoros incandescentes
    torus('AnelMagma', r * 1.72, 0.035, (px, 0, pz), (math.radians(72), math.radians(-12), math.radians(20)), emission_mat('AnelMagmaMat', '#ff8a2e', 1.25))
    torus('AnelPoeira', r * 2.04, 0.02, (px, 0, pz), (math.radians(78), math.radians(8), math.radians(-30)), emission_mat('AnelPoeiraMat', '#8a3a2a', 0.7))
    glow_sprite('FrioFundo', (1.95, 3.2, 1.25), 3.2, '#4a3ad0', 0.38, inner=0.0, outer=0.5)
    rock_m = solid_mat('Rocha', '#7a3a40', rough=0.75, emission=0.18)
    for i, (x, z, s) in enumerate(((0.55, 0.72, 0.16), (0.92, 0.36, 0.11), (1.12, -0.42, 0.2), (0.42, -0.86, 0.1), (1.52, 0.82, 0.08), (1.62, -0.12, 0.13))):
        o = ico('Rocha%d' % i, s, 2, (x, -0.35 + (i % 3) * 0.2, z), rock_m)
        o.scale = (1.0 + 0.25 * math.sin(i * 1.7), 0.8, 0.86 + 0.2 * math.cos(i * 2.3))
        o.rotation_euler = (i * 0.7, i * 1.1, i * 0.4)
    hot = emission_mat('MagmaBrilho', '#ff8a2e', 3.2)
    for i, (x, z, s, rot) in enumerate(((0.85, 1.02, 0.09, -0.5), (1.36, 0.2, 0.07, -0.85), (0.62, -0.42, 0.06, -0.35))):
        m = ico('Meteoro%d' % i, s * 1.15, 2, (x, -0.5, z), hot)
        m.scale = (0.5, 0.5, 3.6)
        m.rotation_euler = (0, rot, 0)
    glow_sprite('BrasaGlow1', (1.15, 1.0, -0.55), 2.0, '#ff5a1e', 0.85, inner=0.05, outer=0.5)
    glow_sprite('BrasaGlow2', (0.75, 1.4, 1.1), 1.6, '#ffb23a', 0.6, inner=0.05, outer=0.5)
    for i, (x, z, s) in enumerate(((1.05, 0.6, 0.032), (1.3, -0.55, 0.028), (0.72, -0.15, 0.026), (1.6, 0.55, 0.022), (0.9, 1.12, 0.02), (1.72, -0.62, 0.024))):
        ico('Brasa%d' % i, s, 2, (x, -0.9, z), emission_mat('BrasaMat%d' % i, '#ffcf5c', 3.4))


# Era 1 — Esfriando (Origem): oceanos, chuva, nuvens e anel de gelo
card(1, 'era01',
     ('#071a33', '#0f4170', '#63c8f2'),
     [(0.0, '#0b2c5c'), (0.4, '#1272b8'), (0.74, '#55c8ee'), (1.0, '#d6f6ff')],
     ['#5fe0c0', '#9fe8ff', '#2f9e8f'],
     [((0.3, -0.85, 0.42), 0.32), ((-0.55, -0.78, -0.25), 0.3), ((0.1, -0.9, -0.55), 0.26)],
     '#5fd0ff', radius=1.2, px=-0.72, planet_emission=0.68, land_emission=0.35, seed=5,
     stars=('#e8f6ff', 36), tilt=(0.1, -0.14, -0.18))


def deco_01(root, r, px, pz, cfg):
    torus('AnelGelo', r * 1.72, 0.022, (px, 0, pz), (math.radians(74), math.radians(10), math.radians(-16)), emission_mat('AnelGeloMat', '#c8f4ff', 1.15))
    add_cloud((0.95, -0.35, 0.95), 0.42, '#f2fbff', 0.55, 4, 'Nuvem1', 2)
    add_cloud((1.32, 0.4, -0.55), 0.34, '#dff6ff', 0.5, 4, 'Nuvem2', 7)
    add_cloud((0.25, 0.8, 1.55), 0.3, '#e8f8ff', 0.4, 3, 'Nuvem3', 4, squash=0.5)
    drop_m = emission_mat('ChuvaMat', '#9fe8ff', 2.2)
    for i, (x, z, s) in enumerate(((0.72, 0.55, 0.05), (1.1, 0.28, 0.045), (0.55, 0.05, 0.04), (1.42, -0.08, 0.045), (0.92, -0.78, 0.04), (0.4, -0.5, 0.035))):
        d = ico('Gota%d' % i, s, 1, (x, -1.2, z), drop_m)
        d.scale = (0.9, 0.9, 2.4)
        d.rotation_euler = (0, math.radians(-14), 0)
    # lua azulada
    sphere('Lua', 0.17, (1.62, 0.9, 1.12), mat=solid_mat('LuaMat', '#dff4ff', rough=0.8, emission=1.0), segs=32, rings=16)
    glow_sprite('LuaHalo', (1.62, 1.2, 1.12), 1.2, '#9fe0ff', 0.55, inner=0.04, outer=0.5)


# Era 2 — Brotando (Natureza): primeiro broto, sementes e folhas voando
card(2, 'era02',
     ('#0a2418', '#155c3c', '#8fe0a0'),
     [(0.0, '#0f3a2c'), (0.36, '#1f7a52'), (0.7, '#62d688'), (1.0, '#d8ffe0')],
     ['#8ff0a8', '#3fc47a', '#c9ffb0'],
     [((0.2, -0.88, 0.45), 0.36), ((-0.5, -0.82, -0.2), 0.3), ((0.5, -0.8, -0.4), 0.26)],
     '#6ff0a0', radius=1.2, px=-0.72, planet_emission=0.66, land_emission=0.45, seed=8,
     stars=('#f2ffe8', 34), tilt=(0.1, 0.1, 0.16))


def deco_02(root, r, px, pz, cfg):
    add_sprout(root, px, pz, r, 0.42, 0.5, 0.92, name='Broto')
    torus('AnelSemente', r * 1.74, 0.02, (px, 0, pz), (math.radians(66), math.radians(-16), math.radians(18)), emission_mat('AnelSementeMat', '#ffe08a', 1.1))
    leaf_m = solid_mat('FolhaVoando', '#a8f5b8', rough=0.5, emission=0.7)
    for i, (x, z, rot, s) in enumerate(((0.75, 0.9, 0.6, 0.19), (1.15, 0.45, -0.5, 0.15), (1.4, -0.35, 1.0, 0.17), (0.55, -0.35, -0.9, 0.13), (1.62, 0.55, 0.2, 0.11))):
        lf = ico('Folha%d' % i, s, 2, (x, -1.0 + (i % 2) * 0.3, z), leaf_m)
        lf.scale = (1.2, 0.36, 0.58)
        lf.rotation_euler = (math.radians(15), rot, rot * 0.6)
    seed_m = emission_mat('SementeMat', '#ffe7a0', 2.2)
    for i, (x, z, s) in enumerate(((0.95, 0.1, 0.055), (1.3, 0.95, 0.045), (0.62, 0.55, 0.04))):
        sd = ico('Semente%d' % i, s, 1, (x, -1.3, z), seed_m)
        sd.scale = (0.7, 0.7, 1.6)
        sd.rotation_euler = (0.2, 0.5 * i, 0.3)
    glow_sprite('BrotoGlow', (0.15, 0.9, 1.15), 2.0, '#a8ffb8', 0.6, inner=0.04, outer=0.5)


# Era 3 — Florescendo (Natureza): flores gigantes flutuando
card(3, 'era03',
     ('#2a0f3a', '#7a2a78', '#ffb0d0'),
     [(0.0, '#2c1a5a'), (0.34, '#7a3aa0'), (0.68, '#ff9ac4'), (1.0, '#ffe3ef')],
     ['#7ff0a8', '#ffd36e', '#ff8fc0'],
     [((0.25, -0.87, 0.44), 0.36), ((-0.5, -0.82, -0.22), 0.28), ((0.42, -0.82, -0.44), 0.3)],
     '#ff8fc8', radius=1.2, px=-0.72, planet_emission=0.66, land_emission=0.5, seed=11,
     stars=('#fff0f8', 38), tilt=(0.08, -0.16, 0.12))


def deco_03(root, r, px, pz, cfg):
    add_sprout(root, px, pz, r, -0.12, 0.55, 0.72, stem_col='#4fcf8a', leaf_cols=('#8ff0b0', '#3fc47a'), name='BrotoFlor')
    add_flower((0.95, -1.25, 0.62), 0.46, '#ff6fae', '#ffe066', 5, 'Flor1', 0.2)
    add_flower((1.5, -0.9, 0.05), 0.34, '#ffd36e', '#fff3b0', 5, 'Flor2', -0.4)
    add_flower((0.62, -0.6, -0.62), 0.28, '#c79bff', '#ffe066', 5, 'Flor3', 0.6)
    add_flower((1.28, -0.2, 1.12), 0.24, '#ff9ad0', '#fff3b0', 6, 'Flor4', 0.1)
    glow_sprite('FlorGlow1', (0.95, 1.0, 0.25), 1.9, '#ff8ab8', 0.55, inner=0.04, outer=0.5)
    glow_sprite('FlorGlow2', (0.45, 1.2, -0.8), 1.4, '#c79bff', 0.45, inner=0.04, outer=0.5)
    for i, (x, z, s) in enumerate(((0.42, 1.12, 0.05), (1.74, 0.62, 0.042), (0.9, 0.05, 0.036), (1.36, -0.55, 0.04), (0.25, 0.0, 0.032))):
        p = ico('Petalito%d' % i, s, 2, (x, -1.4, z), solid_mat('PetalitoMat%d' % i, '#ffe58a', rough=0.4, emission=1.4))
        p.scale = (1.0, 0.4, 0.6)
        p.rotation_euler = (0.2 * i, 0.7 * i, 0.2)


# Era 4 — Mundo Vivo (Primitiva): cabanas, fogueira e sol poente
card(4, 'era04',
     ('#2a1020', '#8a3a2a', '#ffc46a'),
     [(0.0, '#1f3a4a'), (0.34, '#2f7a6a'), (0.66, '#ffb05c'), (1.0, '#ffe8b0')],
     ['#7fe0a0', '#f2c06a', '#3fb08a'],
     [((0.1, -0.9, 0.42), 0.38), ((-0.5, -0.82, 0.1), 0.3), ((0.4, -0.86, -0.36), 0.28)],
     '#ffb05c', radius=1.2, px=-0.72, planet_emission=0.64, land_emission=0.4, seed=14,
     stars=('#fff2d8', 30), tilt=(0.1, 0.14, -0.12))


def deco_04(root, r, px, pz, cfg):
    add_hut(root, px, pz, r, 0.12, 0.38, 0.26, '#f2d6a2', '#ff7a6b', 'Cabana1')
    add_hut(root, px, pz, r, 0.52, 0.16, 0.21, '#ffe3b8', '#ffb84a', 'Cabana2')
    add_hut(root, px, pz, r, -0.3, 0.62, 0.18, '#f2d6a2', '#8a6cf0', 'Cabana3')
    # fogueira na frente do planeta + fumaça
    fx, fz = 0.15, -0.35
    loc, d = surface_point(px, pz, r, fx, fz, lift=0.03)
    glow_sprite('FogueiraGlow', (loc.x, loc.y - 0.3, loc.z), 0.95, '#ff9a3c', 1.2, inner=0.05, outer=0.5)
    fl = ico('Fogueira', 0.11, 1, (loc.x, loc.y - 0.12, loc.z), emission_mat('FogueiraMat', '#ffd35c', 3.4))
    fl.scale = (0.8, 0.8, 1.9)
    add_cloud((loc.x + 0.05, loc.y - 0.4, loc.z + 0.42), 0.13, '#ffe0cc', 0.35, 3, 'Fumaca', 5, squash=1.0)
    # sol poente no canto + pássaros em V
    glow_sprite('SolPoente', (1.4, 2.2, 0.72), 2.6, '#ffcf7a', 0.95, inner=0.1, outer=0.5)
    sphere('Sol', 0.3, (1.4, 2.0, 0.72), mat=emission_mat('SolMat', '#fff0b8', 2.2), segs=32, rings=16)
    bird_m = solid_mat('Passaro', '#2a1a3a', rough=0.8, emission=0.2)
    for i, (x, z, s) in enumerate(((0.65, 1.32, 0.12), (0.98, 1.5, 0.09), (1.72, 1.28, 0.08), (0.25, 1.62, 0.07))):
        for side in (-1, 1):
            w = ico('Asa%d_%d' % (i, side), s, 1, (x + side * s * 0.85, -1.0, z + s * 0.15), bird_m)
            w.scale = (1.5, 0.4, 0.32)
            w.rotation_euler = (0, side * 0.5, 0)


# Era 5 — Mundo Radiante (Mágica): portal dourado, cristais e aurora
card(5, 'era05',
     ('#1a0a3a', '#5a2a9a', '#ff9ad8'),
     [(0.0, '#2a1670'), (0.36, '#6a3ad0'), (0.68, '#ff9ad0'), (1.0, '#ffe6f6')],
     ['#7ff0e0', '#ffe08a', '#c79bff'],
     [((0.3, -0.86, 0.4), 0.34), ((-0.48, -0.82, -0.3), 0.3), ((0.2, -0.9, -0.55), 0.24)],
     '#ffb0e0', radius=1.15, px=-0.78, planet_emission=0.7, land_emission=0.65, seed=17,
     stars=('#fff0ff', 44), tilt=(0.08, -0.1, 0.2))


def deco_05(root, r, px, pz, cfg):
    # portal: anel dourado gigante atrás/à direita + brilho central
    torus('Portal', 0.72, 0.05, (1.12, 0.9, 0.18), (math.radians(72), math.radians(8), math.radians(-14)), emission_mat('PortalMat', '#ffd36e', 1.9))
    torus('PortalInterno', 0.58, 0.022, (1.12, 0.9, 0.18), (math.radians(72), math.radians(8), math.radians(-14)), emission_mat('PortalInternoMat', '#ff9ad8', 1.7))
    glow_sprite('PortalGlow', (1.12, 1.2, 0.18), 2.4, '#ffb0e8', 0.75, inner=0.08, outer=0.5)
    add_spire(root, px, pz, r, 0.15, 0.05, 0.3, '#ffe08a', 'Cristal1', 1.5)
    add_spire(root, px, pz, r, 0.5, 0.4, 0.22, '#7ff0e0', 'Cristal2', 1.4)
    add_spire(root, px, pz, r, -0.3, 0.52, 0.2, '#ff9ad8', 'Cristal3', 1.4)
    for i, (x, z, s, col) in enumerate(((0.55, 0.72, 0.12, '#ffe08a'), (1.55, 0.95, 0.1, '#ff9ad8'), (0.78, -0.48, 0.11, '#7ff0e0'), (1.7, -0.24, 0.09, '#ffe08a'), (0.36, 1.36, 0.08, '#7ff0e0'))):
        c = ico('GemaFlutuante%d' % i, s, 1, (x, -1.2, z), emission_mat('GemaMat%d' % i, col, 2.6))
        c.scale = (0.5, 0.5, 1.6)
        c.rotation_euler = (0.2 * i, 0.4 * i, 0.3)
    sparkle_star((1.9, 0.9, 1.25), 0.11, '#fff3c8', 3.2, 'EstrelaMagica1')
    sparkle_star((0.2, 1.0, -1.05), 0.08, '#ffd0f0', 3.0, 'EstrelaMagica2')
    # aurora: faixas suaves atrás
    glow_sprite('Aurora1', (0.8, 2.4, 1.55), 4.2, '#7fe0d0', 0.45, inner=0.0, outer=0.5, squash=0.3)
    glow_sprite('Aurora2', (1.6, 2.7, 1.1), 3.4, '#ff9ad8', 0.4, inner=0.0, outer=0.5, squash=0.3)


# Era 6 — Mundo Estelar (Tecnológica): foguete, estação orbital, anel tech
card(6, 'era06',
     ('#060b26', '#122a66', '#4f8dff'),
     [(0.0, '#0b1a48'), (0.34, '#1a3a9a'), (0.68, '#4a8af0'), (1.0, '#c8e8ff')],
     ['#5fd7ff', '#7ff0e0', '#ffe08a'],
     [((0.28, -0.86, 0.42), 0.34), ((-0.5, -0.82, -0.24), 0.28), ((0.3, -0.88, -0.5), 0.24)],
     '#5fa8ff', radius=1.2, px=-0.74, planet_emission=0.66, land_emission=0.9, seed=21,
     stars=('#e8f2ff', 54), tilt=(0.1, 0.12, -0.2))


def deco_06(root, r, px, pz, cfg):
    torus('AnelOrbital', r * 1.95, 0.02, (px, 0, pz), (math.radians(70), math.radians(-14), math.radians(20)), emission_mat('AnelOrbitalMat', '#7fe6ff', 1.25))
    add_rocket((1.12, -1.15, 0.42), (math.radians(-8), math.radians(46), math.radians(18)), 1.15, 'Foguete')
    add_satellite((0.7, 0.5, -0.72), 0.85, 'Satelite', (0.5, 0.3, 0.4))
    # luzes de cidade no planeta
    for i, (sx, sz, s) in enumerate(((-0.1, 0.2, 0.05), (0.12, 0.3, 0.04), (0.04, -0.02, 0.035), (-0.24, 0.36, 0.03), (0.26, 0.06, 0.03))):
        loc, d = surface_point(px, pz, r, sx, sz, lift=0.02)
        ico('LuzCidade%d' % i, s, 1, (loc.x, loc.y - 0.02, loc.z), emission_mat('LuzCidadeMat%d' % i, '#9ff2ff', 3.0))
    # rastro do foguete
    glow_sprite('RastroFoguete', (0.78, -0.9, -0.28), 1.1, '#ffb84a', 0.85, inner=0.02, outer=0.5, squash=1.6)
    sparkle_star((1.78, 1.0, 1.2), 0.1, '#bfe6ff', 3.0, 'EstrelaTech1')
    sparkle_star((0.2, 1.0, 1.42), 0.075, '#ffffff', 3.0, 'EstrelaTech2')
    glow_sprite('NebulosaTech', (1.5, 2.6, -0.95), 3.2, '#4a6aff', 0.5, inner=0.0, outer=0.5, squash=0.5)


# Era 7 — Mundo Singular (Cósmica): disco de acresção, núcleo escuro, jatos
card(7, 'era07',
     ('#0a0518', '#2a0f4a', '#7a3aff'),
     [(0.0, '#120a2a'), (0.36, '#3a1a6a'), (0.68, '#8a3ad0'), (1.0, '#ffb07a')],
     ['#ffb84a', '#c79bff', '#ff7a9a'],
     [((0.25, -0.88, 0.38), 0.32), ((-0.5, -0.82, -0.2), 0.26), ((0.35, -0.86, -0.48), 0.22)],
     '#a06aff', radius=1.08, px=-0.72, planet_emission=0.55, land_emission=0.85, seed=25,
     stars=('#f0e8ff', 46), tilt=(0.12, -0.14, 0.3))


def deco_07(root, r, px, pz, cfg):
    # núcleo escuro ao lado com disco brilhante inclinado + jatos
    cx, cz = 1.12, 0.05
    sphere('Nucleo', 0.42, (cx, 0.35, cz), mat=solid_mat('NucleoMat', '#0a0618', rough=0.9, emission=0.0), segs=48, rings=24)
    torus('Disco1', 0.78, 0.045, (cx, 0.3, cz), (math.radians(74), math.radians(10), math.radians(-20)), emission_mat('Disco1Mat', '#ffb23a', 2.4), scale=(1, 0.84, 1))
    torus('Disco2', 1.02, 0.026, (cx, 0.3, cz), (math.radians(74), math.radians(10), math.radians(-20)), emission_mat('Disco2Mat', '#ff7ad0', 1.9), scale=(1, 0.84, 1))
    torus('Disco3', 0.58, 0.028, (cx, 0.3, cz), (math.radians(74), math.radians(10), math.radians(-20)), emission_mat('Disco3Mat', '#fff0c8', 2.6), scale=(1, 0.84, 1))
    glow_sprite('NucleoGlow', (cx, 1.0, cz), 3.0, '#ff9a5c', 0.65, inner=0.06, outer=0.5)
    # jatos polares (cones finos)
    jet_m = emission_mat('JatoMat', '#c8a8ff', 2.3)
    up = cone('JatoNorte', 0.075, 0.0, 1.25, (cx, 0.35, cz + 0.98), mat=jet_m, verts=24)
    down = cone('JatoSul', 0.075, 0.0, 1.25, (cx, 0.35, cz - 0.98), rot=(math.radians(180), 0, 0), mat=jet_m, verts=24)
    # anel do próprio planeta (mais escuro, dourado)
    torus('AnelSingular', r * 1.7, 0.018, (px, 0, pz), (math.radians(72), math.radians(12), math.radians(18)), emission_mat('AnelSingularMat', '#ffb84a', 1.2))
    sparkle_star((0.35, 1.0, 1.35), 0.09, '#ffe8ff', 3.0, 'EstrelaSing1')
    sparkle_star((1.95, 0.9, 1.15), 0.075, '#ffd0a8', 3.0, 'EstrelaSing2')


# Era 8 — Mundo Infinito (Infinito): anéis múltiplos, quasares, semente do infinito
card(8, 'era08',
     ('#041226', '#0f3a6a', '#3fd0e0'),
     [(0.0, '#08204a'), (0.34, '#12689a'), (0.68, '#3fd0d8'), (1.0, '#d8fff4')],
     ['#ffe08a', '#8ff0e0', '#7f9cff'],
     [((0.28, -0.86, 0.4), 0.32), ((-0.5, -0.82, -0.24), 0.28), ((0.3, -0.87, -0.52), 0.24)],
     '#5fe6e0', radius=1.12, px=-0.74, planet_emission=0.68, land_emission=0.7, seed=29,
     stars=('#e8fbff', 56), tilt=(0.1, 0.12, -0.15))


def deco_08(root, r, px, pz, cfg):
    for i, (rr, th, tilt, col, st) in enumerate((
        (r * 1.65, 0.03, (74, -10, 16), '#ffe08a', 1.5),
        (r * 2.05, 0.02, (64, 22, -26), '#8ff0e0', 1.35),
        (r * 2.42, 0.016, (80, 6, 38), '#7f9cff', 1.25),
    )):
        torus('AnelInfinito%d' % i, rr, th, (px, 0, pz), (math.radians(tilt[0]), math.radians(tilt[1]), math.radians(tilt[2])), emission_mat('AnelInfinitoMat%d' % i, col, st))
    # quasar à direita: núcleo brilhante + jatos + disco
    cx, cz = 1.2, 0.12
    sphere('Quasar', 0.2, (cx, 0.5, cz), mat=emission_mat('QuasarMat', '#fff6d8', 3.0), segs=32, rings=16)
    glow_sprite('QuasarGlow', (cx, 1.0, cz), 2.6, '#8ff0ff', 0.8, inner=0.05, outer=0.5)
    torus('QuasarDisco', 0.52, 0.028, (cx, 0.48, cz), (math.radians(70), math.radians(16), math.radians(-24)), emission_mat('QuasarDiscoMat', '#ffe08a', 2.0), scale=(1, 0.8, 1))
    jet_m = emission_mat('QuasarJatoMat', '#bff6ff', 2.4)
    cone('QuasarJatoN', 0.055, 0.0, 1.05, (cx, 0.5, cz + 0.82), mat=jet_m, verts=24)
    cone('QuasarJatoS', 0.055, 0.0, 1.05, (cx, 0.5, cz - 0.82), rot=(math.radians(180), 0, 0), mat=jet_m, verts=24)
    # semente do infinito (octaedro brilhante flutuando) + luas
    seed = ico('SementeInfinito', 0.16, 1, (0.5, -1.25, 0.88), emission_mat('SementeInfinitoMat', '#ffe6a0', 2.6))
    seed.scale = (0.62, 0.62, 1.8)
    seed.rotation_euler = (0.3, 0.5, 0.2)
    for i, (x, z, s) in enumerate(((0.82, -0.62, 0.09), (1.72, 0.9, 0.08), (0.3, 1.39, 0.06))):
        sphere('LuaInf%d' % i, s, (x, 0.2, z), mat=solid_mat('LuaInfMat%d' % i, '#dff8ff', rough=0.7, emission=1.2), segs=24, rings=12)
    sparkle_star((1.85, 1.0, 1.38), 0.1, '#fff3c8', 3.2, 'EstrelaInf1')
    sparkle_star((0.22, 1.0, -1.0), 0.075, '#bff6ff', 3.0, 'EstrelaInf2')
    glow_sprite('NebulosaInf', (1.6, 2.6, -1.0), 3.2, '#2fbfd0', 0.5, inner=0.0, outer=0.5, squash=0.45)


# Era 9 — Mundo dos Sonhos (Onírica): lua crescente, nuvens, coração, estrelas dorminhocas
card(9, 'era09',
     ('#0d0628', '#3a1c78', '#a04aa8'),
     [(0.0, '#2a1a70'), (0.35, '#5a3ec0'), (0.7, '#d870b8'), (1.0, '#ffd0ea')],
     ['#8fe8b8', '#ffa8d4', '#ffd88a'],
     [((0.25, -0.87, 0.42), 0.34), ((-0.5, -0.82, -0.22), 0.28), ((0.38, -0.84, -0.48), 0.26)],
     '#ff9ad8', radius=1.18, px=-0.72, planet_emission=0.56, land_emission=0.5, seed=33,
     stars=('#fff2ff', 50), tilt=(0.08, -0.14, 0.14))


def deco_09(root, r, px, pz, cfg):
    add_crescent((1.32, 0.85, 0.55), 0.46, '#fff2c8', 'LuaSonho', 0.55, 1.9)
    glow_sprite('LuaSonhoGlow', (1.32, 1.1, 0.55), 1.8, '#ffe8b0', 0.45, inner=0.06, outer=0.5)
    add_cloud((0.98, -0.55, -0.52), 0.34, '#ffeaf8', 0.95, 4, 'NuvemSonho1', 3)
    add_cloud((0.32, 0.4, 1.46), 0.27, '#ece4ff', 0.85, 4, 'NuvemSonho2', 6, squash=0.5)
    add_heart((1.48, -0.85, 0.2), 0.24, '#ff8fc0', 'CoracaoSonho', -0.3, 1.3)
    # estrela adormecida (estrela de 4 pontas com halo)
    sparkle_star((0.72, -1.0, 1.06), 0.13, '#fff6c8', 3.0, 'EstrelaSonho1')
    sparkle_star((1.78, 0.7, 1.22), 0.09, '#ffd0f0', 3.0, 'EstrelaSonho2')
    sparkle_star((0.22, 0.8, -0.92), 0.075, '#c8f8ff', 3.0, 'EstrelaSonho3')
    # zzz: três pequenos brilhos crescentes
    for i, (x, z, s) in enumerate(((1.66, 1.2, 0.045), (1.82, 1.42, 0.058), (2.02, 1.68, 0.072))):
        ico('Zzz%d' % i, s, 2, (x, 0.5, z), emission_mat('ZzzMat%d' % i, '#fff6d8', 2.6))


# ------------------------------------------------------------------ construção/render de um postal


def build_card(cfg):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    rng = random.Random(cfg['stage'] * 101 + 7)
    # mundo bem escuro (o fundo é o plano em gradiente)
    world = bpy.data.worlds.new('Mundo')
    world.use_nodes = True
    bg = world.node_tree.nodes.get('Background')
    bg.inputs['Color'].default_value = srgb(shade(cfg['bg'][0], 0.5))
    bg.inputs['Strength'].default_value = 0.18
    scene.world = world

    # fundo em gradiente escuro e saturado (o "céu" do postal)
    backdrop(shade(cfg['bg'][0], 0.55), shade(cfg['bg'][1], 0.62), shade(cfg['bg'][2], 0.72), 0.85, y=6.6)
    star_cols = cfg.get('stars', ('#ffffff', 40))
    if isinstance(star_cols, tuple) and isinstance(star_cols[0], str) and not star_cols[0].startswith('#'):
        star_cols = ('#ffffff', star_cols[1])
    star_field(rng, min(90, int(int(star_cols[1]) * 1.45)), star_cols[0], '#ffe6a8', y_near=2.8, y_far=6.0)
    # nebulosas de fundo (discretas)
    for i in range(2):
        glow_sprite('Neb%02d' % i, (rng.uniform(-2.2, 2.4), 4.8 + i * 0.5, rng.uniform(-1.0, 1.0)), rng.uniform(3.0, 4.4), cfg['halo'], 0.2, inner=0.0, outer=0.5, squash=rng.uniform(0.45, 0.8))

    root, r, px, pz = make_planet(cfg)
    deco = globals().get('deco_%02d' % cfg['stage'])
    if deco:
        deco(root, r, px, pz, cfg)

    # luzes
    bpy.ops.object.light_add(type='AREA', location=(-3.0, -4.6, 3.4))
    key = bpy.context.object
    key.data.energy = 440
    key.data.size = 4.0
    key.data.color = srgb('#fff3e0')[:3]
    look_at(key, (px, 0, pz))
    bpy.ops.object.light_add(type='AREA', location=(3.2, -3.6, -1.0))
    fill = bpy.context.object
    fill.data.energy = 120
    fill.data.size = 4.0
    fill.data.color = srgb(cfg['halo'])[:3]
    look_at(fill, (0.2, 0, 0))
    bpy.ops.object.light_add(type='AREA', location=(1.4, 3.4, 2.6))
    rim = bpy.context.object
    rim.data.energy = 360
    rim.data.size = 3.0
    rim.data.color = srgb(cfg['halo'])[:3]
    look_at(rim, (px, 0, pz))

    # câmera
    bpy.ops.object.camera_add(location=(0, -6.6, 0.12))
    cam = bpy.context.object
    look_at(cam, (0.0, 0, 0.04))
    cam.data.lens = 50
    scene.camera = cam

    # render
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
    scene.view_settings.exposure = 0.0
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
    for k, v in (('Threshold', 0.9), ('Smoothness', 0.4), ('Strength', 0.62), ('Size', 0.5), ('Saturation', 1.05)):
        for inp in glare.inputs:
            if inp.name == k or inp.name.startswith(k):
                try:
                    inp.default_value = v
                except Exception:
                    pass
    ct.links.new(rl.outputs['Image'], glare.inputs['Image'])
    ct.links.new(glare.outputs['Image'], comp.inputs['Image'])

    scene.frame_set(1)
    scene.render.filepath = os.path.join(OUTDIR, cfg['name'] + '.png')
    bpy.ops.render.render(write_still=True)
    print('POSTAL_OK', cfg['stage'], cfg['name'], 'em %.1fs' % (time.time() - t_all))


for cfg in CARDS:
    if ONLY and cfg['stage'] not in ONLY:
        continue
    t0 = time.time()
    build_card(cfg)
    print('  -> %.1fs' % (time.time() - t0))

print('POSTCARDS_DONE', ONLY if ONLY else 'todas', 'em %.1fs' % (time.time() - t_all))
