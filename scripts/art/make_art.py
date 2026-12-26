"""
Gerador de arte do World Bloom Idle (estilo "Cosmic Pop").

Ilustrações procedurais em alta resolução (PIL + numpy): fundo da cena, banners dos modais,
ícone do app e capa de compartilhamento. Sem dependências externas além de Pillow e numpy.

Uso:
    python scripts/art/make_art.py            # banners dos modais (padrão)
    python scripts/art/make_art.py banners    # só os banners dos modais
    python scripts/art/make_art.py sky icon og   # peças antigas em PIL (o fundo da cena virou o frame do loop 3D)

Saídas:
    src/assets/art/scene-sky.jpg
    src/assets/art/hero-*.jpg
    public/icon.png (512), public/icon-192.png, public/og-cover.jpg
"""

import math
import os
import random
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ART = os.path.join(ROOT, 'src', 'assets', 'art')
PUB = os.path.join(ROOT, 'public')
os.makedirs(ART, exist_ok=True)

INK = '#241a4a'
FONT_BLACK = r'C:\Windows\Fonts\seguibl.ttf'
FONT_BOLD = r'C:\Windows\Fonts\segoeuib.ttf'


# ------------------------------------------------------------------ utilidades de cor e gradiente

def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def gradient_rgba(size, stops, horizontal=False):
    """Gradiente linear entre paradas [(pos 0..1, '#hex'), ...]."""
    w, h = size
    n = w if horizontal else h
    ts = np.linspace(0, 1, n)
    cols = np.zeros((n, 3))
    for c in range(3):
        cols[:, c] = np.interp(ts, [s[0] for s in stops], [rgb(s[1])[c] for s in stops])
    if horizontal:
        arr = np.repeat(cols[None, :, :], h, axis=0)
    else:
        arr = np.repeat(cols[:, None, :], w, axis=1)
    arr = np.dstack([arr, np.full((h, w), 255.0)]).astype(np.uint8)
    return Image.fromarray(arr, 'RGBA')


def radial_mask(size, cx, cy, r, power=2.0, spread=(1.0, 1.0)):
    """Máscara L com queda suave a partir de (cx, cy); spread alonga em x/y."""
    w, h = size
    y, x = np.mgrid[0:h, 0:w]
    d = np.sqrt(((x - cx) / spread[0]) ** 2 + ((y - cy) / spread[1]) ** 2) / r
    a = np.clip(1 - d, 0, 1) ** power
    return Image.fromarray((a * 255).astype(np.uint8), 'L')


def add_glow(img, mask, color, strength=1.0):
    layer = Image.new('RGBA', img.size, rgb(color) + (0,))
    layer.putalpha(mask.point(lambda v: int(min(255, v * strength))))
    return Image.alpha_composite(img, layer)


def blur_mask(mask, radius, gain=1.0):
    g = mask.filter(ImageFilter.GaussianBlur(radius))
    if gain != 1.0:
        g = g.point(lambda v: int(min(255, v * gain)))
    return g


def composite_shape(img, mask, stops, *, horizontal=False, outline=INK, outline_size=9,
                    glow=None, glow_blur=20, glow_gain=2.0, solid=None, outline_alpha=255):
    """Cola uma forma colorida (gradiente ou cor sólida) com contorno grosso e brilho opcional."""
    if glow:
        g = blur_mask(mask, glow_blur, glow_gain)
        layer = Image.new('RGBA', img.size, rgb(glow) + (0,))
        layer.putalpha(g)
        img = Image.alpha_composite(img, layer)
    if outline and outline_size >= 3:
        dil = mask.filter(ImageFilter.MaxFilter(outline_size if outline_size % 2 == 1 else outline_size + 1))
        border = ImageChops.subtract(dil, mask)
        if outline_alpha < 255:
            border = border.point(lambda v: int(v * outline_alpha / 255))
        ol = Image.new('RGBA', img.size, rgb(outline) + (0,))
        ol.putalpha(border)
        img = Image.alpha_composite(img, ol)
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    if solid is not None:
        flat = Image.new('RGBA', img.size, rgb(solid) + (255,))
        layer.paste(flat, (0, 0), mask)
    else:
        layer.paste(gradient_rgba(img.size, stops, horizontal), (0, 0), mask)
    return Image.alpha_composite(img, layer)


def ellipse_mask(size, cx, cy, rx, ry):
    m = Image.new('L', size, 0)
    ImageDraw.Draw(m).ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=255)
    return m


def union_masks(size, shapes):
    """shapes: lista de ('ellipse', cx, cy, rx, ry) ou ('poly', pontos)."""
    m = Image.new('L', size, 0)
    d = ImageDraw.Draw(m)
    for s in shapes:
        if s[0] == 'ellipse':
            _, cx, cy, rx, ry = s
            d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=255)
        elif s[0] == 'poly':
            d.polygon(s[1], fill=255)
        elif s[0] == 'rrect':
            _, x0, y0, x1, y1, r = s
            d.rounded_rectangle([x0, y0, x1, y1], radius=r, fill=255)
    return m


def star_points(cx, cy, r_out, r_in, n=5, rot=-math.pi / 2):
    pts = []
    for i in range(n * 2):
        r = r_out if i % 2 == 0 else r_in
        a = rot + i * math.pi / n
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def sparkle_points(cx, cy, r, waist=0.26):
    """Estrela de 4 pontas (brilho)."""
    pts = []
    for i in range(8):
        rr = r if i % 2 == 0 else r * waist
        a = -math.pi / 2 + i * math.pi / 4
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return pts


def add_sparkles(img, items, color='#ffffff'):
    """items: [(x, y, raio, alpha)] — estrelas de 4 pontas com glow."""
    glow = Image.new('RGBA', img.size, (0, 0, 0, 0))
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    d = ImageDraw.Draw(layer)
    for (x, y, r, a, col) in items:
        c = rgb(col or color)
        gd.ellipse([x - r * 1.9, y - r * 1.9, x + r * 1.9, y + r * 1.9], fill=c + (int(a * 0.55),))
        d.polygon(sparkle_points(x, y, r), fill=c + (a,))
    glow = glow.filter(ImageFilter.GaussianBlur(6))
    img = Image.alpha_composite(img, glow)
    return Image.alpha_composite(img, layer)


def add_stars(img, rng, count, *, palette=('#ffffff', '#cfe6ff', '#ffe6a8', '#ffc2e2', '#a9f0ff'),
              big_chance=0.055, alpha=(70, 215), box=None, seed_glow=True):
    w, h = img.size
    x0, y0, x1, y1 = box or (0, 0, w, h)
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    glow = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    gd = ImageDraw.Draw(glow)
    sparkles = []
    for _ in range(count):
        x = rng.uniform(x0, x1)
        y = rng.uniform(y0, y1)
        col = rng.choice(palette)
        a = rng.randint(*alpha)
        roll = rng.random()
        if roll < big_chance:
            r = rng.uniform(1.7, 2.9)
            d.ellipse([x - r, y - r, x + r, y + r], fill=rgb(col) + (255,))
            if seed_glow:
                gr = r * 4.4
                gd.ellipse([x - gr, y - gr, x + gr, y + gr], fill=rgb(col) + (130,))
            if rng.random() < 0.55:
                sparkles.append((x, y, r * rng.uniform(3.4, 5.4), int(a), col))
        elif roll < big_chance + 0.11:
            r = rng.uniform(1.2, 2.0)
            d.ellipse([x - r, y - r, x + r, y + r], fill=rgb(col) + (a,))
            if seed_glow:
                gr = r * 3.2
                gd.ellipse([x - gr, y - gr, x + gr, y + gr], fill=rgb(col) + (95,))
        else:
            r = rng.uniform(0.55, 1.35)
            d.ellipse([x - r, y - r, x + r, y + r], fill=rgb(col) + (a,))
    img = Image.alpha_composite(img, glow.filter(ImageFilter.GaussianBlur(3.2)))
    img = Image.alpha_composite(img, layer)
    if sparkles:
        img = add_sparkles(img, sparkles)
    return img


def soft_blob(img, cx, cy, rx, ry, color, alpha=0.3, blur=14):
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ImageDraw.Draw(layer).ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=rgb(color) + (int(255 * alpha),))
    layer = layer.filter(ImageFilter.GaussianBlur(blur))
    return Image.alpha_composite(img, layer)


def cloud(img, cx, cy, scale=1.0, color='#9f96ff', alpha=0.28, blur=13):
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = rgb(color) + (int(255 * alpha),)
    d.ellipse([cx - 70 * scale, cy - 20 * scale, cx + 30 * scale, cy + 22 * scale], fill=c)
    d.ellipse([cx - 25 * scale, cy - 32 * scale, cx + 55 * scale, cy + 22 * scale], fill=c)
    d.ellipse([cx + 5 * scale, cy - 14 * scale, cx + 90 * scale, cy + 20 * scale], fill=c)
    layer = layer.filter(ImageFilter.GaussianBlur(blur))
    return Image.alpha_composite(img, layer)


def vignette(img, strength=0.35, power=2.2, color='#04051a'):
    w, h = img.size
    y, x = np.mgrid[0:h, 0:w]
    dx = (x - w / 2) / (w / 2)
    dy = (y - h / 2) / (h / 2)
    d = np.sqrt(dx * dx + dy * dy) / math.sqrt(2)
    a = np.clip((d - 0.35) / 0.65, 0, 1) ** power * strength
    layer = np.zeros((h, w, 4), dtype=np.uint8)
    layer[:, :, 0] = rgb(color)[0]
    layer[:, :, 1] = rgb(color)[1]
    layer[:, :, 2] = rgb(color)[2]
    layer[:, :, 3] = (a * 255).astype(np.uint8)
    return Image.alpha_composite(img, Image.fromarray(layer, 'RGBA'))


def make_bg(w, h, stops, blobs=()):
    """Fundo índigo com gradiente vertical e nebulosas radiais. blobs: [(cx, cy, raio, cor, força, spread)] em frações."""
    img = gradient_rgba((w, h), stops)
    big = max(w, h)
    for (cx, cy, r, color, strength, spread) in blobs:
        m = radial_mask((w, h), cx * w, cy * h, r * big, power=2.3, spread=spread)
        img = add_glow(img, m, color, strength)
    return img


def save_jpg(img, path, quality=86):
    img.convert('RGB').save(path, 'JPEG', quality=quality, optimize=True, progressive=True)
    print('  saved', os.path.relpath(path, ROOT), os.path.getsize(path) // 1024, 'KB')


# ------------------------------------------------------------------ peças reutilizáveis

def draw_crescent(img, cx, cy, r, shift, r2, stops, *, outline=INK, outline_size=9, glow='#ffcf6e',
                  glow_blur=26, glow_gain=2.4, solid=None):
    m = Image.new('L', img.size, 0)
    d = ImageDraw.Draw(m)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
    d.ellipse([cx - r2 + shift[0], cy - r2 + shift[1], cx + r2 + shift[0], cy + r2 + shift[1]], fill=0)
    return composite_shape(img, m, stops, outline=outline, outline_size=outline_size, glow=glow,
                           glow_blur=glow_blur, glow_gain=glow_gain, solid=solid)


def draw_star(img, cx, cy, r_out, r_in, stops, *, outline='#6b3c0c', outline_size=9, glow='#ffcf6e',
              glow_blur=18, glow_gain=2.2, solid=None, n=5, rot=-math.pi / 2):
    m = Image.new('L', img.size, 0)
    ImageDraw.Draw(m).polygon(star_points(cx, cy, r_out, r_in, n, rot), fill=255)
    return composite_shape(img, m, stops, outline=outline, outline_size=outline_size, glow=glow,
                           glow_blur=glow_blur, glow_gain=glow_gain, solid=solid)


GOLD_STOPS = [(0, '#fff3c4'), (0.45, '#ffd36e'), (1, '#ffab3d')]


# ------------------------------------------------------------------ banners dos modais (1200 x 300)

BANNER_W, BANNER_H = 1200, 300


def banner_base(theme):
    if theme == 'prestige':
        img = make_bg(BANNER_W, BANNER_H,
                      [(0, '#070a2a'), (0.55, '#141446'), (1, '#2a1a5c')],
                      [(0.14, 0.30, 0.50, '#1fbfa8', 0.36, (1.5, 1.0)),
                       (0.86, 0.72, 0.50, '#ff7aa8', 0.26, (1.4, 1.0)),
                       (0.50, 0.46, 0.42, '#ffcf6e', 0.20, (1.9, 1.0))])
    elif theme == 'seeds':
        img = make_bg(BANNER_W, BANNER_H,
                      [(0, '#061226'), (0.55, '#0e2c42'), (1, '#1a4a56')],
                      [(0.50, 0.50, 0.50, '#2fd0be', 0.34, (1.8, 1.0)),
                       (0.50, 0.30, 0.30, '#ffd36e', 0.26, (1.2, 0.9)),
                       (0.88, 0.60, 0.40, '#8d7bff', 0.22, (1.2, 1.0)),
                       (0.10, 0.70, 0.36, '#1f8fb8', 0.26, (1.2, 1.0))])
    elif theme == 'missions':
        img = make_bg(BANNER_W, BANNER_H,
                      [(0, '#07102e'), (0.55, '#101c4c'), (1, '#24205e')],
                      [(0.18, 0.30, 0.50, '#56b8ff', 0.32, (1.4, 1.0)),
                       (0.82, 0.70, 0.48, '#8d7bff', 0.28, (1.4, 1.0)),
                       (0.50, 0.42, 0.30, '#ffd36e', 0.16, (1.5, 0.9))])
    elif theme == 'wardrobe':
        img = make_bg(BANNER_W, BANNER_H,
                      [(0, '#0e0a2e'), (0.55, '#251360'), (1, '#3a1c66')],
                      [(0.22, 0.40, 0.45, '#ff7ab0', 0.30, (1.4, 1.0)),
                       (0.50, 0.52, 0.34, '#ffd36e', 0.20, (1.4, 0.9)),
                       (0.80, 0.50, 0.45, '#8d7bff', 0.30, (1.4, 1.0))])
    elif theme == 'stats':
        img = make_bg(BANNER_W, BANNER_H,
                      [(0, '#07122e'), (0.55, '#101a4a'), (1, '#1c2060')],
                      [(0.20, 0.50, 0.46, '#2fd0be', 0.30, (1.4, 1.0)),
                       (0.84, 0.50, 0.46, '#8d7bff', 0.30, (1.4, 1.0)),
                       (0.52, 0.30, 0.30, '#56b8ff', 0.18, (1.4, 0.9))])
    elif theme == 'backup':
        img = make_bg(BANNER_W, BANNER_H,
                      [(0, '#071226'), (0.55, '#0f2040'), (1, '#1c2a5c')],
                      [(0.28, 0.42, 0.45, '#2fd0be', 0.28, (1.4, 1.0)),
                       (0.70, 0.50, 0.40, '#ffd36e', 0.20, (1.4, 1.0)),
                       (0.86, 0.72, 0.36, '#8d7bff', 0.22, (1.2, 1.0))])
    else:  # achievements
        img = make_bg(BANNER_W, BANNER_H,
                      [(0, '#0d0a2a'), (0.55, '#20164e'), (1, '#32205e')],
                      [(0.50, 0.44, 0.48, '#ffcf6e', 0.28, (1.5, 1.0)),
                       (0.18, 0.62, 0.40, '#ff7a6b', 0.22, (1.3, 1.0)),
                       (0.84, 0.50, 0.40, '#8d7bff', 0.22, (1.3, 1.0))])
    rng = random.Random(hash(theme) % 99991)
    img = add_stars(img, rng, 110, box=(40, 8, BANNER_W - 40, BANNER_H - 14))
    return img


def hero_prestige():
    img = banner_base('prestige')
    img = cloud(img, 150, 268, 1.25, '#9f96ff', 0.22)
    img = cloud(img, 1060, 276, 1.35, '#ff9fcb', 0.20)
    img = cloud(img, 300, 286, 0.9, '#8d7bff', 0.18)
    # lua crescente grande
    img = draw_crescent(img, 600, 150, 82, (36, -20), 70, [(0, '#fff7d6'), (0.5, '#ffd36e'), (1, '#ffb04a')],
                        outline='#5a3410', outline_size=9, glow='#ffcf6e', glow_blur=30, glow_gain=2.4)
    # sementinhas de luz subindo
    rng = random.Random(11)
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    glow = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d, gd = ImageDraw.Draw(layer), ImageDraw.Draw(glow)
    pts = [(716, 92), (752, 128), (790, 96), (824, 140), (478, 88), (430, 122), (398, 90), (676, 58), (856, 92)]
    for (x, y) in pts:
        r = rng.uniform(4.5, 7.5)
        d.ellipse([x - r, y - r, x + r, y + r], fill=rgb('#ffe08a') + (255,))
        gd.ellipse([x - r * 3.4, y - r * 3.4, x + r * 3.4, y + r * 3.4], fill=rgb('#ffcf6e') + (150,))
    img = Image.alpha_composite(img, glow.filter(ImageFilter.GaussianBlur(9)))
    img = Image.alpha_composite(img, layer)
    img = add_sparkles(img, [(520, 74, 13, 230, '#fff3c4'), (690, 216, 11, 210, '#ffe08a'),
                             (884, 150, 12, 220, '#ffc2e2'), (330, 150, 10, 200, '#a9f0ff'),
                             (560, 214, 8, 190, '#ffffff')])
    return img


def hero_seeds():
    img = banner_base('seeds')
    img = cloud(img, 170, 262, 1.2, '#2fd0be', 0.20)
    img = cloud(img, 1040, 268, 1.25, '#8d7bff', 0.20)
    # montinho flutuante
    mound = ellipse_mask(img.size, 600, 250, 118, 30)
    img = composite_shape(img, mound, [(0, '#3f58c8'), (1, '#232a7a')], outline=INK, outline_size=9, glow='#2fd0be', glow_blur=26, glow_gain=1.2)
    # tronco
    trunk = union_masks(img.size, [('poly', [(590, 236), (598, 150), (606, 150), (614, 236)])])
    img = composite_shape(img, trunk, [(0, '#e2b06a'), (1, '#9a5f2e')], outline='#3a2118', outline_size=7)
    # copa (3 bolhas)
    canopy = union_masks(img.size, [('ellipse', 572, 126, 44, 42), ('ellipse', 632, 124, 46, 44), ('ellipse', 600, 88, 52, 48)])
    img = composite_shape(img, canopy, [(0, '#e6fff2'), (0.45, '#7ff0c8'), (1, '#25b493')], outline='#124a40', outline_size=9,
                          glow='#6ff0c0', glow_blur=30, glow_gain=2.0)
    # luzinhas na copa
    hl = Image.new('RGBA', img.size, (0, 0, 0, 0))
    hd = ImageDraw.Draw(hl)
    for (x, y, r) in [(562, 100, 9), (636, 92, 10), (604, 130, 8), (586, 150, 6), (650, 132, 6)]:
        hd.ellipse([x - r, y - r, x + r, y + r], fill=rgb('#d9fff0') + (150,))
    hl.putalpha(ImageChops.multiply(hl.split()[3], canopy))
    img = Image.alpha_composite(img, hl.filter(ImageFilter.GaussianBlur(1.5)))
    # sementes e vaga-lumes
    rng = random.Random(23)
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    glow = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d, gd = ImageDraw.Draw(layer), ImageDraw.Draw(glow)
    seeds = [(468, 190), (500, 108), (424, 122), (742, 104), (776, 172), (700, 58), (496, 60), (810, 118), (662, 208), (388, 182)]
    for (x, y) in seeds:
        r = rng.uniform(4, 6.8)
        d.ellipse([x - r, y - r, x + r, y + r], fill=rgb('#ffe08a') + (255,))
        d.ellipse([x - r * 0.35, y - r * 0.35, x + r * 0.15, y + r * 0.15], fill=rgb('#fff8dc') + (220,))
        gd.ellipse([x - r * 3.2, y - r * 3.2, x + r * 3.2, y + r * 3.2], fill=rgb('#ffcf6e') + (140,))
    img = Image.alpha_composite(img, glow.filter(ImageFilter.GaussianBlur(9)))
    img = Image.alpha_composite(img, layer)
    img = add_sparkles(img, [(540, 62, 12, 225, '#fff3c4'), (694, 176, 10, 200, '#a9f0ff'), (430, 214, 9, 200, '#ffe08a'),
                             (824, 74, 10, 200, '#ffc2e2')])
    return img


def hero_missions():
    img = banner_base('missions')
    img = cloud(img, 160, 264, 1.25, '#7fb6ff', 0.20)
    img = cloud(img, 1050, 270, 1.3, '#9f96ff', 0.20)
    img = draw_crescent(img, 418, 88, 30, (13, -8), 25, GOLD_STOPS, outline='#5a3410', outline_size=7, glow='#ffcf6e', glow_blur=16)
    img = draw_star(img, 792, 84, 17, 7.4, GOLD_STOPS, outline='#6b3c0c', outline_size=7, glow='#ffcf6e', glow_blur=14)
    # placa do calendário
    body = union_masks(img.size, [('rrect', 452, 58, 748, 246, 26)])
    img = composite_shape(img, body, [(0, '#2e2f86'), (1, '#171751')], outline='#0c0b30', outline_size=9, glow='#56b8ff', glow_blur=30, glow_gain=1.4)
    # faixa do topo
    head = union_masks(img.size, [('rrect', 452, 58, 748, 112, 26)])
    # só a metade de cima da faixa (corta a curva de baixo com um retângulo)
    ImageDraw.Draw(head).rectangle([452, 96, 748, 140], fill=0)
    img = composite_shape(img, head, [(0, '#ff9a80'), (1, '#ff6f61')], outline='#0c0b30', outline_size=9)
    # argolas
    d_layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    dl = ImageDraw.Draw(d_layer)
    for x in (524, 676):
        dl.ellipse([x - 11, 50, x + 11, 72], fill=rgb('#ffe9a8') + (255,), outline=rgb('#3a2410') + (255,), width=4)
    img = Image.alpha_composite(img, d_layer)
    # contorno dourado interno
    inner = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ImageDraw.Draw(inner).rounded_rectangle([462, 68, 738, 236], radius=20, outline=rgb('#ffd36e') + (120,), width=2)
    img = Image.alpha_composite(img, inner)
    # 3 estrelas grandes + traços
    for i, x in enumerate((520, 600, 680)):
        img = draw_star(img, x, 168, 31, 13.5, GOLD_STOPS, outline='#6b3c0c', outline_size=9, glow='#ffcf6e', glow_blur=16, glow_gain=2.2)
        dash = Image.new('RGBA', img.size, (0, 0, 0, 0))
        ImageDraw.Draw(dash).rounded_rectangle([x - 22, 212, x + 22, 220], radius=4, fill=rgb('#9fb0ff') + (170,))
        img = Image.alpha_composite(img, dash)
    img = add_sparkles(img, [(470, 128, 10, 210, '#fff3c4'), (736, 130, 9, 200, '#a9f0ff'),
                             (856, 170, 11, 210, '#ffe08a'), (334, 112, 10, 200, '#ffc2e2'),
                             (892, 96, 8, 190, '#ffffff'), (318, 200, 7, 170, '#ffffff')])
    return img


def hero_wardrobe():
    img = banner_base('wardrobe')
    img = cloud(img, 150, 268, 1.2, '#ff9fcb', 0.20)
    img = cloud(img, 1050, 272, 1.25, '#9f96ff', 0.20)
    # pedestal
    ped = ellipse_mask(img.size, 600, 250, 196, 26)
    img = composite_shape(img, ped, [(0, '#2c2170'), (1, '#150f44')], outline='#0a0826', outline_size=9, glow='#8d7bff', glow_blur=26, glow_gain=1.2)
    top = ellipse_mask(img.size, 600, 244, 150, 16)
    img = composite_shape(img, top, [(0, '#5a49c0'), (1, '#3a2e8e')], outline='#0a0826', outline_size=5)

    # cartola (esquerda)
    brim = ellipse_mask(img.size, 452, 196, 78, 19)
    img = composite_shape(img, brim, [(0, '#4d3890'), (1, '#2e2160')], outline='#160f36', outline_size=9, glow='#8d7bff', glow_blur=20, glow_gain=1.4)
    crown = union_masks(img.size, [('poly', [(416, 196), (426, 98), (478, 98), (488, 196)])])
    img = composite_shape(img, crown, [(0, '#6c4fbd'), (0.6, '#4a3590'), (1, '#33246a')], outline='#160f36', outline_size=9)
    band = Image.new('RGBA', img.size, (0, 0, 0, 0))
    bd = ImageDraw.Draw(band)
    bd.polygon([(423, 160), (428, 144), (476, 144), (481, 160)], fill=rgb('#ffd36e') + (255,))
    bd.line([(423, 160), (481, 160)], fill=rgb('#6b3c0c') + (255,), width=4)
    bd.ellipse([442, 146, 462, 164], fill=rgb('#ffe9a8') + (255,), outline=rgb('#3a2410') + (255,), width=3)
    img = Image.alpha_composite(img, band)

    # coroa (direita)
    crownm = union_masks(img.size, [('poly', [(690, 192), (684, 106), (718, 132), (740, 92), (762, 132), (796, 106), (790, 192)])])
    img = composite_shape(img, crownm, [(0, '#fff0b8'), (0.5, '#ffd36e'), (1, '#ffab3d')], outline='#6b3c0c', outline_size=9, glow='#ffcf6e', glow_blur=24, glow_gain=2.2)
    gems = Image.new('RGBA', img.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(gems)
    gd.ellipse([731, 162, 749, 180], fill=rgb('#6ff0c0') + (255,), outline=rgb('#3a2410') + (255,), width=3)
    gd.ellipse([703, 166, 717, 180], fill=rgb('#ff7a6b') + (255,), outline=rgb('#3a2410') + (255,), width=3)
    gd.ellipse([763, 166, 777, 180], fill=rgb('#8d7bff') + (255,), outline=rgb('#3a2410') + (255,), width=3)
    for (x, y) in [(684, 100), (740, 86), (796, 100)]:
        gd.ellipse([x - 6, y - 6, x + 6, y + 6], fill=rgb('#fff2c0') + (255,), outline=rgb('#6b3c0c') + (255,), width=3)
    img = Image.alpha_composite(img, gems)

    # laço (centro, na frente do pedestal)
    bow = union_masks(img.size, [
        ('poly', [(600, 214), (548, 186), (524, 212), (546, 240)]),
        ('poly', [(600, 214), (652, 186), (676, 212), (654, 240)]),
    ])
    img = composite_shape(img, bow, [(0, '#ffc2e0'), (0.55, '#ff9fcb'), (1, '#ff6f9e')], outline='#7a1c46', outline_size=9, glow='#ff9fcb', glow_blur=20, glow_gain=1.6)
    knot = ellipse_mask(img.size, 600, 213, 15, 15)
    img = composite_shape(img, knot, GOLD_STOPS, outline='#6b3c0c', outline_size=7)
    hl = Image.new('RGBA', img.size, (0, 0, 0, 0))
    hd = ImageDraw.Draw(hl)
    hd.line([(560, 198), (540, 212)], fill=rgb('#ffe1ef') + (210,), width=5)
    hd.line([(640, 198), (660, 212)], fill=rgb('#ffe1ef') + (210,), width=5)
    img = Image.alpha_composite(img, hl)

    img = add_sparkles(img, [(560, 80, 12, 220, '#fff3c4'), (856, 120, 11, 210, '#ffe08a'), (332, 118, 10, 205, '#ffc2e2'),
                             (884, 196, 8, 190, '#a9f0ff'), (300, 190, 8, 180, '#ffffff'), (640, 60, 8, 200, '#ffffff')])
    return img


def hero_stats():
    img = banner_base('stats')
    img = cloud(img, 160, 266, 1.25, '#56b8ff', 0.18)
    img = cloud(img, 1050, 270, 1.3, '#9f96ff', 0.20)
    bars = [
        (474, 162, 230, [(0, '#9af8d6'), (1, '#22b88d')], '#6ff0c0', 7),
        (550, 118, 230, [(0, '#a9e2ff'), (1, '#3a86ff')], '#56b8ff', 7),
        (626, 76, 230, [(0, '#d0c2ff'), (1, '#7b5cff')], '#9f8bff', 7),
        (702, 30, 230, [(0, '#fff3c4'), (1, '#ffab3d')], '#ffcf6e', 10),
    ]
    for (cx, y0, y1, stops, glow, star_r) in bars:
        m = union_masks(img.size, [('rrect', cx - 27, y0, cx + 27, y1, 15)])
        img = composite_shape(img, m, stops, outline='#0c0b30', outline_size=9, glow=glow, glow_blur=24, glow_gain=1.9)
        # brilho no topo da barra
        hl = Image.new('RGBA', img.size, (0, 0, 0, 0))
        ImageDraw.Draw(hl).rounded_rectangle([cx - 17, y0 + 9, cx - 7, y1 - 24], radius=5, fill=rgb('#ffffff') + (70,))
        img = Image.alpha_composite(img, hl)
        img = draw_star(img, cx, y0 - 14, star_r + 12, star_r * 0.5, [(0, '#ffffff'), (1, '#ffe08a')], outline='#5a3410',
                        outline_size=7, glow='#ffe08a', glow_blur=16, glow_gain=2.0)
    # linha pontilhada subindo
    dots = Image.new('RGBA', img.size, (0, 0, 0, 0))
    dd = ImageDraw.Draw(dots)
    for i in range(15):
        t = i / 14
        x = 410 + t * 380
        y = 176 - (t ** 1.35) * 150
        r = 2.6
        dd.ellipse([x - r, y - r, x + r, y + r], fill=rgb('#ffffff') + (120,))
    img = Image.alpha_composite(img, dots)
    img = add_sparkles(img, [(420, 70, 11, 215, '#a9f0ff'), (800, 96, 10, 205, '#ffe08a'), (842, 208, 9, 195, '#ffc2e2'),
                             (356, 130, 9, 200, '#fff3c4'), (520, 66, 7, 180, '#ffffff')])
    return img


def hero_backup():
    img = banner_base('backup')
    img = cloud(img, 170, 266, 1.2, '#2fd0be', 0.20)
    img = cloud(img, 1040, 268, 1.25, '#9f96ff', 0.20)
    # pergaminho: cilindros laterais primeiro, depois o corpo
    for x0, x1 in ((452, 500), (700, 748)):
        m = union_masks(img.size, [('rrect', x0, 72, x1, 232, 20)])
        img = composite_shape(img, m, [(0, '#fff0c8'), (0.5, '#ffd98a'), (1, '#e8a94e')], outline='#4a2c10', outline_size=9, glow='#ffcf6e', glow_blur=20, glow_gain=1.3)
    body = union_masks(img.size, [('rrect', 486, 84, 714, 220, 16)])
    img = composite_shape(img, body, [(0, '#fff7e2'), (0.6, '#ffe6b4'), (1, '#ffd48a')], outline='#4a2c10', outline_size=9)
    # linhas do texto
    lines = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ld = ImageDraw.Draw(lines)
    for (x0, x1, y) in [(524, 676, 110), (540, 660, 126), (530, 670, 196), (552, 648, 208)]:
        ld.rounded_rectangle([x0, y - 4, x1, y + 4], radius=4, fill=rgb('#c98f4a') + (150,))
    img = Image.alpha_composite(img, lines)
    # selo de estrela + fitas
    for pts, col_stops in (([(578, 178), (548, 246), (578, 232)], [(0, '#ff9a80'), (1, '#e85a52')]),
                           ([(622, 178), (652, 246), (622, 232)], [(0, '#ff9a80'), (1, '#e85a52')])):
        m = union_masks(img.size, [('poly', pts)])
        img = composite_shape(img, m, col_stops, outline='#5a1410', outline_size=7)
    seal = ellipse_mask(img.size, 600, 150, 38, 38)
    img = composite_shape(img, seal, GOLD_STOPS, outline='#5a3410', outline_size=9, glow='#ffcf6e', glow_blur=22, glow_gain=2.0)
    img = draw_star(img, 600, 150, 21, 9.4, [(0, '#fffbe8'), (1, '#ffe08a')], outline='#8a5a14', outline_size=5, glow=None)
    # cristal flutuante à direita
    cx, cy = 832, 150
    crystal = union_masks(img.size, [('poly', [(cx, cy - 34), (cx + 24, cy), (cx, cy + 34), (cx - 24, cy)])])
    img = composite_shape(img, crystal, [(0, '#d6fbff'), (0.5, '#6fe0ff'), (1, '#3a86ff')], outline='#10305a', outline_size=9,
                          glow='#6fd0ff', glow_blur=24, glow_gain=2.0)
    hl = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ImageDraw.Draw(hl).polygon([(cx - 2, cy - 24), (cx + 8, cy - 4), (cx - 2, cy + 2), (cx - 10, cy - 6)], fill=rgb('#ffffff') + (150,))
    img = Image.alpha_composite(img, hl)
    img = add_sparkles(img, [(372, 110, 11, 215, '#fff3c4'), (862, 82, 10, 205, '#ffe08a'), (908, 190, 9, 200, '#a9f0ff'),
                             (330, 190, 9, 195, '#ffc2e2'), (540, 58, 7, 180, '#ffffff')])
    return img


def hero_achievements():
    img = banner_base('achievements')
    img = cloud(img, 170, 266, 1.2, '#ff9fcb', 0.18)
    img = cloud(img, 1040, 268, 1.25, '#9f96ff', 0.20)
    # alças da taça (atrás do corpo)
    handles = Image.new('RGBA', img.size, (0, 0, 0, 0))
    hd = ImageDraw.Draw(handles)
    for cxh, start, end in ((546, 90, 270), (654, 270, 450)):
        box = [cxh - 34, 92, cxh + 34, 160]
        hd.arc(box, start, end, fill=rgb('#3a2110') + (255,), width=18)
    img = Image.alpha_composite(img, handles)
    handles2 = Image.new('RGBA', img.size, (0, 0, 0, 0))
    hd2 = ImageDraw.Draw(handles2)
    for cxh, start, end in ((546, 90, 270), (654, 270, 450)):
        box = [cxh - 34, 92, cxh + 34, 160]
        hd2.arc(box, start, end, fill=rgb('#ffc857') + (255,), width=9)
    img = Image.alpha_composite(img, handles2)
    # corpo da taça: retângulo + meia elipse
    bowl = union_masks(img.size, [('rrect', 548, 66, 652, 136, 6), ('ellipse', 600, 136, 52, 46)])
    bowl = ImageChops.multiply(bowl, union_masks(img.size, [('rrect', 540, 60, 660, 182, 0)]))
    img = composite_shape(img, bowl, [(0, '#fff3c4'), (0.45, '#ffd36e'), (1, '#e8982a')], outline='#5a3410', outline_size=9,
                          glow='#ffcf6e', glow_blur=28, glow_gain=2.2)
    # haste e base
    stem = union_masks(img.size, [('rrect', 590, 176, 610, 224, 6)])
    img = composite_shape(img, stem, [(0, '#ffe9a8'), (1, '#e8982a')], outline='#5a3410', outline_size=9)
    base = union_masks(img.size, [('rrect', 556, 222, 644, 244, 10), ('rrect', 534, 242, 666, 262, 9)])
    img = composite_shape(img, base, [(0, '#ffe9a8'), (0.6, '#e8a23a'), (1, '#a8621c')], outline='#4a2a10', outline_size=9,
                          glow='#ffcf6e', glow_blur=18, glow_gain=1.4)
    # estrela no peito
    img = draw_star(img, 600, 118, 26, 11.4, [(0, '#fffbe8'), (1, '#ffe08a')], outline='#8a5a14', outline_size=7, glow='#fff3c4', glow_blur=12)
    # brilho na taça
    hl = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ImageDraw.Draw(hl).arc([556, 74, 600, 130], 180, 270, fill=rgb('#ffffff') + (170,), width=7)
    img = Image.alpha_composite(img, hl)
    # confetes
    rng = random.Random(7)
    conf = Image.new('RGBA', img.size, (0, 0, 0, 0))
    cd = ImageDraw.Draw(conf)
    colors = ['#6ff0c0', '#ff9fcb', '#56b8ff', '#ffe08a', '#ff7a6b', '#b8a6ff']
    for _ in range(34):
        x = rng.choice([rng.uniform(250, 470), rng.uniform(730, 950)])
        y = rng.uniform(40, 230)
        c = rgb(rng.choice(colors)) + (rng.randint(170, 240),)
        if rng.random() < 0.5:
            r = rng.uniform(3, 6)
            cd.ellipse([x - r, y - r, x + r, y + r], fill=c)
        else:
            r = rng.uniform(5, 9)
            cd.polygon(sparkle_points(x, y, r), fill=c)
    img = Image.alpha_composite(img, conf)
    img = add_sparkles(img, [(492, 84, 12, 225, '#fff3c4'), (716, 78, 11, 215, '#ffe08a'), (886, 140, 11, 210, '#ffc2e2'),
                             (322, 140, 10, 205, '#a9f0ff'), (742, 206, 9, 195, '#ffffff'), (470, 216, 8, 190, '#ffffff')])
    return img


HEROES = {
    'hero-prestige': (hero_prestige, 'prestige'),
    'hero-seeds': (hero_seeds, 'seeds'),
    'hero-missions': (hero_missions, 'missions'),
    'hero-wardrobe': (hero_wardrobe, 'wardrobe'),
    'hero-stats': (hero_stats, 'stats'),
    'hero-backup': (hero_backup, 'backup'),
    'hero-achievements': (hero_achievements, 'achievements'),
}


# ------------------------------------------------------------------ fundo da cena (1920 x 1080)

def make_scene_sky():
    w, h = 1920, 1080
    img = make_bg(w, h,
                  [(0, '#060a26'), (0.42, '#0e1140'), (0.78, '#1c1b5e'), (1, '#2c1f6b')],
                  [(0.16, 0.16, 0.42, '#1fbfa8', 0.42, (1.35, 1.0)),
                   (0.80, 0.22, 0.40, '#5a4fe0', 0.34, (1.3, 1.0)),
                   (0.88, 0.86, 0.44, '#ff5f8f', 0.26, (1.35, 1.0)),
                   (0.10, 0.86, 0.36, '#2f7fd0', 0.26, (1.3, 1.0)),
                   (0.52, 0.52, 0.30, '#8d7bff', 0.18, (1.6, 1.0))])
    # nuvens de nebulosa procedurais (ruído fractal suave)
    rng_np = np.random.default_rng(42)
    y, x = np.mgrid[0:h, 0:w]

    def fractal_noise(small_w, small_h, octaves=5):
        acc = np.zeros((h, w))
        amp = 1.0
        total = 0.0
        cw, ch = small_w, small_h
        for _ in range(octaves):
            g = rng_np.random((max(2, ch), max(2, cw)))
            gi = Image.fromarray((g * 255).astype(np.uint8), 'L').resize((w, h), Image.BICUBIC)
            acc += np.asarray(gi, dtype=np.float32) / 255.0 * amp
            total += amp
            amp *= 0.5
            cw *= 2
            ch *= 2
        return acc / total

    def noise_color(cx, cy, radius, spread, color, strength, threshold=0.46, seed=1):
        nonlocal img
        noise = fractal_noise(7 + seed, 4 + seed, 5)
        m = np.sqrt(((x - cx * w) / spread[0]) ** 2 + ((y - cy * h) / spread[1]) ** 2) / (radius * w)
        fall = np.clip(1 - m, 0, 1) ** 1.6
        cloud_a = np.clip((noise - threshold) / (1 - threshold), 0, 1) ** 1.3
        a = np.clip(fall * cloud_a * strength, 0, 1)
        layer = np.zeros((h, w, 4), dtype=np.uint8)
        c = rgb(color)
        layer[:, :, 0], layer[:, :, 1], layer[:, :, 2] = c
        layer[:, :, 3] = (a * 255).astype(np.uint8)
        img = Image.alpha_composite(img, Image.fromarray(layer, 'RGBA').filter(ImageFilter.GaussianBlur(6)))

    noise_color(0.18, 0.20, 0.44, (1.25, 1.0), '#2fd0be', 0.60, 0.47, seed=1)
    noise_color(0.78, 0.20, 0.40, (1.2, 1.0), '#8d7bff', 0.50, 0.48, seed=2)
    noise_color(0.86, 0.84, 0.40, (1.2, 1.0), '#ff6f9e', 0.42, 0.48, seed=3)
    noise_color(0.12, 0.86, 0.36, (1.2, 1.0), '#3a9cf0', 0.40, 0.48, seed=4)
    noise_color(0.50, 0.55, 0.32, (1.4, 1.0), '#a78bff', 0.30, 0.50, seed=5)

    # estrelas
    rng = random.Random(2024)
    img = add_stars(img, rng, 620, big_chance=0.055, alpha=(55, 215))
    img = add_sparkles(img, [(300, 180, 12, 200, '#fff3c4'), (1280, 230, 11, 190, '#cfe6ff'), (960, 140, 9, 170, '#ffe08a'),
                             (1640, 520, 10, 180, '#ffc2e2'), (170, 640, 9, 170, '#a9f0ff'), (760, 800, 10, 180, '#ffffff'),
                             (1400, 880, 9, 170, '#ffe08a'), (1140, 430, 8, 160, '#ffffff')])

    # planetas distantes (um com anel)
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    # planeta A com anel (canto sup. esquerdo)
    ax, ay, ar = 260, 250, 42
    d.ellipse([ax - ar, ay - ar, ax + ar, ay + ar], fill=rgb('#6a5cff') + (235,))
    d.ellipse([ax - ar + 8, ay - ar + 6, ax + ar - 28, ay + ar - 34], fill=rgb('#b8a6ff') + (120,))
    d.arc([ax - ar * 2.0, ay - 16, ax + ar * 2.0, ay + 16], 182, 358, fill=rgb('#ffe08a') + (220,), width=5)
    # planeta B pequeno (canto inf. direito)
    bx, by, br = 1740, 800, 26
    d.ellipse([bx - br, by - br, bx + br, by + br], fill=rgb('#ff8fa8') + (230,))
    d.ellipse([bx - br + 5, by - br + 4, bx + br - 16, by + br - 20], fill=rgb('#ffc2d6') + (120,))
    # planeta C bem pequeno
    cx2, cy2, cr = 1560, 190, 15
    d.ellipse([cx2 - cr, cy2 - cr, cx2 + cr, cy2 + cr], fill=rgb('#6ff0c0') + (230,))
    seen_glow = layer.filter(ImageFilter.GaussianBlur(10))
    img = Image.alpha_composite(img, seen_glow)
    img = Image.alpha_composite(img, layer)
    # riscos de estrela cadente decorativos
    streak = Image.new('RGBA', img.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(streak)
    for (x0, y0, x1, y1, col, a) in [(1180, 150, 1330, 90, '#ffffff', 150), (520, 860, 640, 812, '#a9f0ff', 120),
                                     (1500, 640, 1610, 596, '#ffe08a', 110)]:
        sd.line([(x0, y0), (x1, y1)], fill=rgb(col) + (a,), width=3)
        sd.ellipse([x1 - 4, y1 - 4, x1 + 4, y1 + 4], fill=rgb(col) + (230,))
    img = Image.alpha_composite(img, streak.filter(ImageFilter.GaussianBlur(0.8)))
    img = vignette(img, 0.42, 2.0)
    save_jpg(img, os.path.join(ART, 'scene-sky.jpg'), 84)


# ------------------------------------------------------------------ planeta mascote (ícone e capa)

def sphere_image(size, cx, cy, r, stops, light=(-0.38, -0.42)):
    """Esfera com gradiente radial 'de cima à esquerda' (stops de 0 a 1 pela distância até a luz)."""
    w, h = size
    y, x = np.mgrid[0:h, 0:w]
    lx, ly = cx + light[0] * r, cy + light[1] * r
    d = np.sqrt((x - lx) ** 2 + (y - ly) ** 2) / (r * 2.05)
    d = np.clip(d, 0, 1)
    cols = np.zeros((h, w, 3), dtype=np.float32)
    ts = np.array([s[0] for s in stops], dtype=np.float32)
    for c in range(3):
        vals = np.array([rgb(s[1])[c] for s in stops], dtype=np.float32)
        cols[:, :, c] = np.interp(d, ts, vals)
    arr = np.dstack([cols, np.full((h, w), 255.0)]).astype(np.uint8)
    return Image.fromarray(arr, 'RGBA')


def draw_mascot_planet(img, cx, cy, r, *, outline_w=None, ring=True):
    """Planeta mascote: esfera azul-menta, rostinho feliz, continentes e brotinho no topo."""
    size = img.size
    ow = outline_w or max(9, int(r * 0.055))

    # anel/órbita atrás
    if ring:
        ring_l = Image.new('RGBA', size, (0, 0, 0, 0))
        rd = ImageDraw.Draw(ring_l)
        box = [cx - r * 1.42, cy - r * 0.34, cx + r * 1.42, cy + r * 0.34]
        rd.arc(box, 160, 380, fill=rgb('#ffd36e') + (235,), width=max(6, int(r * 0.05)))
        glow = ring_l.filter(ImageFilter.GaussianBlur(max(6, r * 0.05)))
        img = Image.alpha_composite(img, glow)
        img = Image.alpha_composite(img, ring_l)

    # brilho atrás do planeta
    halo = ellipse_mask(size, cx, cy, r * 1.16, r * 1.16)
    img = add_glow(img, blur_mask(halo, r * 0.10, 1.0), '#7fe0ff', 0.55)

    # contorno
    outline = ellipse_mask(size, cx, cy, r + ow, r + ow)
    ol = Image.new('RGBA', size, rgb('#141245') + (0,))
    ol.putalpha(outline)
    img = Image.alpha_composite(img, ol)

    # esfera
    planet_mask = ellipse_mask(size, cx, cy, r, r)
    sphere = sphere_image(size, cx, cy, r, [(0, '#fffbe6'), (0.16, '#c9f6ff'), (0.42, '#78d4ff'), (0.72, '#3f8ff0'), (1, '#2a4fd0')])
    layer = Image.new('RGBA', size, (0, 0, 0, 0))
    layer.paste(sphere, (0, 0), planet_mask)
    img = Image.alpha_composite(img, layer)

    # continentes (manchas verdes/areia) recortados na esfera
    cont = Image.new('RGBA', size, (0, 0, 0, 0))
    cd = ImageDraw.Draw(cont)
    def blob(x, y, rx, ry, col, alpha=255):
        # x, y, rx, ry são frações do raio do planeta
        X, Y, RX, RY = cx + x * r, cy + y * r, rx * r, ry * r
        cd.ellipse([X - RX, Y - RY, X + RX, Y + RY], fill=rgb(col) + (alpha,))
    # ilha grande (baixo-esquerda)
    blob(-0.44, 0.26, 0.30, 0.17, '#a9f0c8')
    blob(-0.58, 0.20, 0.16, 0.12, '#a9f0c8')
    blob(-0.30, 0.36, 0.18, 0.10, '#7fe0a8')
    # ilha (direita)
    blob(0.40, -0.16, 0.24, 0.14, '#a9f0c8')
    blob(0.52, -0.08, 0.13, 0.10, '#7fe0a8')
    # praia/areia
    blob(-0.36, 0.44, 0.14, 0.06, '#ffe3a6')
    blob(0.50, -0.26, 0.10, 0.05, '#ffe3a6')
    # árvores minúsculas nas ilhas
    def mini_tree(x, y, s):
        X, Y = cx + x * r, cy + y * r
        cd.rectangle([X - 3 * s, Y - 6 * s, X + 3 * s, Y + 6 * s], fill=rgb('#6b4a2a') + (255,))
        cd.ellipse([X - 13 * s, Y - 26 * s, X + 13 * s, Y - 2 * s], fill=rgb('#2f9f6e') + (255,))
        cd.ellipse([X - 8 * s, Y - 24 * s, X + 2 * s, Y - 14 * s], fill=rgb('#6fe0a8') + (200,))
    mini_tree(-0.52, 0.22, 1.25)
    mini_tree(-0.34, 0.28, 1.0)
    mini_tree(0.44, -0.14, 1.1)
    cont.putalpha(ImageChops.multiply(cont.split()[3], planet_mask))
    img = Image.alpha_composite(img, cont)

    # sombreado suave na borda inferior direita + brilho superior esquerdo
    shade = Image.new('RGBA', size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(shade)
    sd.ellipse([cx - r * 1.12, cy - r * 0.92, cx + r * 1.2, cy + r * 1.22], fill=(10, 14, 70, 70))
    # máscara: só a parte de fora da esfera clara (usar gradiente radial inverso)
    inner = ellipse_mask(size, cx - r * 0.18, cy - r * 0.22, r * 1.0, r * 1.0)
    shade_alpha = ImageChops.multiply(shade.split()[3], ImageChops.invert(inner))
    shade_alpha = ImageChops.multiply(shade_alpha, planet_mask)
    shade.putalpha(shade_alpha.point(lambda v: int(v * 0.55)))
    img = Image.alpha_composite(img, shade)

    shine = Image.new('RGBA', size, (0, 0, 0, 0))
    shd = ImageDraw.Draw(shine)
    shd.ellipse([cx - r * 0.86, cy - r * 0.88, cx - r * 0.30, cy - r * 0.50], fill=(255, 255, 255, 92))
    shine = shine.filter(ImageFilter.GaussianBlur(r * 0.06))
    shine.putalpha(ImageChops.multiply(shine.split()[3], planet_mask))
    img = Image.alpha_composite(img, shine)

    # rosto: olhos, brilhos, bochechas e sorriso
    face = Image.new('RGBA', size, (0, 0, 0, 0))
    fd = ImageDraw.Draw(face)
    eye_y = cy + r * 0.02
    eye_rx, eye_ry = r * 0.085, r * 0.115
    for ex in (cx - r * 0.22, cx + r * 0.22):
        fd.ellipse([ex - eye_rx, eye_y - eye_ry, ex + eye_rx, eye_y + eye_ry], fill=rgb('#1b1747') + (255,))
        fd.ellipse([ex - eye_rx * 0.55, eye_y - eye_ry * 0.62, ex - eye_rx * 0.05, eye_y - eye_ry * 0.1], fill=(255, 255, 255, 235))
    # bochechas rosadas
    ch = Image.new('RGBA', size, (0, 0, 0, 0))
    chd = ImageDraw.Draw(ch)
    for ex in (cx - r * 0.40, cx + r * 0.40):
        chd.ellipse([ex - r * 0.095, cy + r * 0.12, ex + r * 0.095, cy + r * 0.24], fill=rgb('#ff8fb0') + (150,))
    ch = ch.filter(ImageFilter.GaussianBlur(r * 0.035))
    ch.putalpha(ImageChops.multiply(ch.split()[3], planet_mask))
    img = Image.alpha_composite(img, ch)
    # sorriso
    sw = max(6, int(r * 0.062))
    fd.arc([cx - r * 0.17, cy + r * 0.02, cx + r * 0.17, cy + r * 0.26], 22, 158, fill=rgb('#1b1747') + (255,), width=sw)
    img = Image.alpha_composite(img, face)

    # brotinho no topo
    top = cy - r
    sprout = Image.new('RGBA', size, (0, 0, 0, 0))
    spd = ImageDraw.Draw(sprout)
    stem_w = max(7, int(r * 0.07))
    pts = [(cx + math.sin(t * 1.2) * r * 0.035, top + 6 - t * r * 0.30) for t in np.linspace(0, 1, 14)]
    spd.line(pts, fill=rgb('#2f7a4a') + (255,), width=stem_w + ow)
    spd.line(pts, fill=rgb('#58c878') + (255,), width=stem_w)
    img = Image.alpha_composite(img, sprout)

    def leaf(cx_l, cy_l, length, width, angle, flip=1):
        # folha em forma de amêndoa desenhada em uma camada própria e rotacionada
        pad = 12
        lw, lh = int(length + pad * 2), int(width + pad * 2)
        lf = Image.new('RGBA', (lw, lh), (0, 0, 0, 0))
        dd = ImageDraw.Draw(lf)
        # corpo: dois arcos (aproximado por elipse achatada + bico)
        dd.ellipse([pad, pad, pad + length, pad + width], fill=rgb('#58c878') + (255,), outline=rgb('#1f5a38') + (255,), width=max(4, int(r * 0.035)))
        dd.ellipse([pad + length * 0.14, pad + width * 0.18, pad + length * 0.72, pad + width * 0.5], fill=rgb('#9dffc0') + (200,))
        dd.line([pad + length * 0.12, pad + width * 0.5, pad + length * 0.88, pad + width * 0.5], fill=rgb('#1f5a38') + (220,), width=max(3, int(r * 0.022)))
        lf = lf.rotate(angle * flip, expand=True, resample=Image.BICUBIC)
        return lf

    rw = image_put_center(img, sprout_leaf(lf_builder=leaf, length=r * 0.46, width=r * 0.24, angle=-34), (cx - r * 0.20, top - r * 0.26))
    img = rw
    img = image_put_center(img, sprout_leaf(lf_builder=leaf, length=r * 0.54, width=r * 0.27, angle=-26, flip=-1), (cx + r * 0.22, top - r * 0.34))
    return img


def sprout_leaf(*, lf_builder, length, width, angle, flip=1):
    return lf_builder(0, 0, length, width, angle, flip)


def image_put_center(base, layer, center):
    x = int(center[0] - layer.size[0] / 2)
    y = int(center[1] - layer.size[1] / 2)
    tmp = Image.new('RGBA', base.size, (0, 0, 0, 0))
    tmp.paste(layer, (x, y), layer)
    return Image.alpha_composite(base, tmp)


def make_icon():
    s = 1024
    img = make_bg(s, s,
                  [(0, '#0a0d36'), (0.5, '#1a1858'), (1, '#3a2280')],
                  [(0.20, 0.16, 0.42, '#1fbfa8', 0.42, (1.2, 1.0)),
                   (0.82, 0.24, 0.40, '#6a5cff', 0.36, (1.2, 1.0)),
                   (0.80, 0.86, 0.42, '#ff5f9a', 0.28, (1.2, 1.0)),
                   (0.50, 0.45, 0.40, '#56b8ff', 0.16, (1.2, 1.0))])
    rng = random.Random(77)
    img = add_stars(img, rng, 90, big_chance=0.07, alpha=(70, 220), box=(40, 30, s - 40, s - 40))
    img = add_sparkles(img, [(830, 190, 26, 235, '#fff3c4'), (150, 330, 20, 215, '#cfe6ff'), (860, 470, 16, 200, '#ffc2e2'),
                             (190, 760, 18, 200, '#a9f0ff')])
    img = draw_mascot_planet(img, 512, 560, 280)
    # recorte em quadrado arredondado
    mask = Image.new('L', (s, s), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, s - 1, s - 1], radius=228, fill=255)
    out = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    # borda interna sutil
    bd = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(bd).rounded_rectangle([10, 10, s - 11, s - 11], radius=220, outline=(255, 255, 255, 46), width=6)
    out = Image.alpha_composite(out, bd)
    out.resize((512, 512), Image.LANCZOS).save(os.path.join(PUB, 'icon.png'), optimize=True)
    out.resize((192, 192), Image.LANCZOS).save(os.path.join(PUB, 'icon-192.png'), optimize=True)
    print('  saved public/icon.png', os.path.getsize(os.path.join(PUB, 'icon.png')) // 1024, 'KB')


def make_og_cover():
    w, h = 1200, 630
    img = make_bg(w, h,
                  [(0, '#060a26'), (0.45, '#0f1244'), (0.8, '#1c1b5e'), (1, '#2c1f6b')],
                  [(0.20, 0.20, 0.44, '#1fbfa8', 0.40, (1.3, 1.0)),
                   (0.84, 0.24, 0.40, '#6a5cff', 0.36, (1.2, 1.0)),
                   (0.80, 0.88, 0.42, '#ff5f9a', 0.26, (1.3, 1.0)),
                   (0.30, 0.50, 0.30, '#56b8ff', 0.18, (1.2, 1.0))])
    rng = random.Random(31)
    img = add_stars(img, rng, 230, big_chance=0.06, alpha=(60, 215))
    img = add_sparkles(img, [(150, 120, 15, 220, '#fff3c4'), (600, 90, 12, 200, '#cfe6ff'), (80, 470, 12, 200, '#a9f0ff'),
                             (640, 560, 11, 190, '#ffc2e2'), (1120, 520, 12, 200, '#ffe08a')])
    img = draw_mascot_planet(img, 330, 330, 186)

    d = ImageDraw.Draw(img)
    tx, ty = 592, 150
    avail = w - tx - 36

    def fit_font(path, text, target, max_w):
        size = target
        while size > 16:
            f = ImageFont.truetype(path, size)
            if d.textlength(text, font=f) <= max_w:
                return f
            size -= 2
        return ImageFont.truetype(path, 16)

    f_title = fit_font(FONT_BLACK, 'World Bloom', 104, avail)
    f_idle = ImageFont.truetype(FONT_BLACK, 40)
    f_sub = fit_font(FONT_BOLD, 'Um planeta inteiro', 34, avail - 170)
    f_tag = fit_font(FONT_BOLD, 'Clique, cultive e renasça — até quando você não está olhando.', 23, avail)
    f_small = ImageFont.truetype(FONT_BOLD, 21)
    tw_title = d.textlength('World Bloom', font=f_title)
    # título com sombra + brilho
    sh = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(sh).text((tx, ty + 7), 'World Bloom', font=f_title, fill=(8, 6, 40, 220))
    sh = sh.filter(ImageFilter.GaussianBlur(5))
    img = Image.alpha_composite(img, sh)
    gl = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(gl).text((tx, ty), 'World Bloom', font=f_title, fill=rgb('#ffd36e') + (140,))
    img = Image.alpha_composite(img, gl.filter(ImageFilter.GaussianBlur(14)))
    d = ImageDraw.Draw(img)
    d.text((tx, ty), 'World Bloom', font=f_title, fill=rgb('#fff7e6') + (255,))
    title_h = ty + int(f_title.size * 1.12)
    # pílula IDLE + subtítulo ao lado
    pill = union_masks(img.size, [('rrect', tx + 2, title_h + 14, tx + 150, title_h + 74, 30)])
    img = composite_shape(img, pill, [(0, '#ffe9a8'), (1, '#ffb84a')], outline='#3a2410', outline_size=7, glow='#ffcf6e', glow_blur=18, glow_gain=1.6)
    d = ImageDraw.Draw(img)
    d.text((tx + 76, title_h + 44), 'IDLE', font=f_idle, fill=rgb('#2a1600') + (255,), anchor='mm')
    d.text((tx + 170, title_h + 20), 'Um planeta inteiro', font=f_sub, fill=rgb('#e9edff') + (255,))
    d.text((tx + 170, title_h + 58), 'para florescer.', font=f_sub, fill=rgb('#e9edff') + (255,))
    # linha de destaque
    d.text((tx + 2, title_h + 104), 'Clique, cultive e renasça — até quando você não está olhando.', font=f_tag, fill=rgb('#b8c2f2') + (255,))
    # chips (quebram em outra linha se não couberem)
    chips = ['Grátis no navegador', 'Salva sozinho', '10 eras cósmicas', 'Missões diárias', 'Orbes de Desejo']
    cx0 = tx + 2
    cy0 = title_h + 152
    for label in chips:
        tw = d.textlength(label, font=f_small)
        cw = int(tw + 40)
        if cx0 + cw > w - 30:
            cx0 = tx + 2
            cy0 += 56
        cm = union_masks(img.size, [('rrect', cx0, cy0, cx0 + cw, cy0 + 44, 22)])
        img = composite_shape(img, cm, [(0, '#2a2f86'), (1, '#1a1c5c')], outline='#0c0b30', outline_size=5, glow=None)
        bd = Image.new('RGBA', img.size, (0, 0, 0, 0))
        ImageDraw.Draw(bd).rounded_rectangle([cx0 + 2, cy0 + 2, cx0 + cw - 2, cy0 + 42], radius=20, outline=rgb('#6ff0c0') + (110,), width=2)
        img = Image.alpha_composite(img, bd)
        d = ImageDraw.Draw(img)
        d.text((cx0 + cw / 2, cy0 + 21), label, font=f_small, fill=rgb('#d7e6ff') + (255,), anchor='mm')
        cx0 += cw + 10
    _ = tw_title
    img = vignette(img, 0.34, 2.0)
    save_jpg(img, os.path.join(PUB, 'og-cover.jpg'), 88)


# ------------------------------------------------------------------ main

def main():
    args = sys.argv[1:]
    # o fundo da cena agora é o frame 1 do loop 3D (blender_cosmos.py → scene-sky.jpg); o PIL cuida dos banners
    what = set(args) or {'banners'}
    if 'sky' in what:
        print('scene sky...')
        make_scene_sky()
    if 'banners' in what:
        print('hero banners...')
        for name, (fn, _theme) in HEROES.items():
            save_jpg(fn(), os.path.join(ART, name + '.jpg'), 86)
    if 'icon' in what:
        print('icon...')
        make_icon()
    if 'og' in what:
        print('og cover...')
        make_og_cover()
    print('art ok')


if __name__ == '__main__':
    main()
