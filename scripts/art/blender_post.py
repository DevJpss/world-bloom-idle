"""
Pós-processamento das artes 3D do Blender (PIL): ícone com cantos arredondados e capa OG
composta com o mascote 3D transparente sobre o fundo cósmico procedural.

Entradas (geradas por scripts/art/blender_mascot.py):
    scripts/art/renders/mascot-icon-1024.png   (quadrado, com fundo)
    scripts/art/renders/mascot-hero-1024.png   (quadrado, fundo transparente)
Saídas:
    public/icon.png, public/icon-192.png, public/og-cover.jpg
"""
import os
import random
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import make_art as A  # noqa: E402

ROOT = A.ROOT
RENDERS = os.path.join(HERE, 'renders')
PUB = os.path.join(ROOT, 'public')


def make_icon():
    src = Image.open(os.path.join(RENDERS, 'mascot-icon-1024.png')).convert('RGBA')
    s = src.size[0]
    mask = Image.new('L', src.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * 0.225), fill=255)
    out = Image.new('RGBA', src.size, (0, 0, 0, 0))
    out.paste(src, (0, 0), mask)
    # brilho interno na borda
    bd = Image.new('RGBA', src.size, (0, 0, 0, 0))
    ImageDraw.Draw(bd).rounded_rectangle([8, 8, s - 9, s - 9], radius=int(s * 0.215), outline=(255, 255, 255, 52), width=6)
    out = Image.alpha_composite(out, bd)
    out.resize((512, 512), Image.LANCZOS).save(os.path.join(PUB, 'icon.png'), optimize=True)
    out.resize((192, 192), Image.LANCZOS).save(os.path.join(PUB, 'icon-192.png'), optimize=True)
    print('icon ok', os.path.getsize(os.path.join(PUB, 'icon.png')) // 1024, 'KB')


def make_og():
    w, h = 1200, 630
    img = A.make_bg(w, h,
                    [(0, '#060a26'), (0.45, '#0f1244'), (0.8, '#1c1b5e'), (1, '#2c1f6b')],
                    [(0.18, 0.20, 0.44, '#1fbfa8', 0.40, (1.3, 1.0)),
                     (0.84, 0.22, 0.40, '#6a5cff', 0.36, (1.2, 1.0)),
                     (0.82, 0.88, 0.42, '#ff5f9a', 0.26, (1.3, 1.0)),
                     (0.26, 0.55, 0.30, '#56b8ff', 0.16, (1.2, 1.0))])
    rng = random.Random(31)
    img = A.add_stars(img, rng, 250, big_chance=0.055, alpha=(55, 210))
    img = A.add_sparkles(img, [(140, 110, 15, 215, '#fff3c4'), (610, 84, 12, 195, '#cfe6ff'), (76, 480, 12, 195, '#a9f0ff'),
                               (676, 566, 11, 185, '#ffc2e2'), (1130, 520, 12, 195, '#ffe08a'), (1120, 96, 10, 185, '#a9f0ff')])

    # mascote 3D (render transparente) à esquerda
    hero = Image.open(os.path.join(RENDERS, 'mascot-hero-1024.png')).convert('RGBA')
    target_w = 608
    hero = hero.resize((target_w, target_w), Image.LANCZOS)
    # no render, o centro do planeta fica em ~(0.505, 0.53) do quadro
    px, py = int(298 - 0.505 * target_w), int(326 - 0.53 * target_w)
    glow = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([px + target_w * 0.22, py + target_w * 0.24, px + target_w * 0.78, py + target_w * 0.8],
                                 fill=A.rgb('#7fe0ff') + (70,))
    img = Image.alpha_composite(img, glow.filter(ImageFilter.GaussianBlur(60)))
    layer = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    layer.paste(hero, (px, py), hero)
    img = Image.alpha_composite(img, layer)

    d = ImageDraw.Draw(img)
    tx, ty = 610, 150
    avail = w - tx - 36

    def fit_font(path, text, target, max_w):
        size = target
        while size > 16:
            f = ImageFont.truetype(path, size)
            if d.textlength(text, font=f) <= max_w:
                return f
            size -= 2
        return ImageFont.truetype(path, 16)

    f_title = fit_font(A.FONT_BLACK, 'World Bloom', 104, avail)
    f_idle = ImageFont.truetype(A.FONT_BLACK, 40)
    f_sub = fit_font(A.FONT_BOLD, 'Um planeta inteiro', 34, avail - 170)
    f_tag = fit_font(A.FONT_BOLD, 'Clique, cultive e renasça — até quando você não está olhando.', 23, avail)
    f_small = ImageFont.truetype(A.FONT_BOLD, 21)
    sh = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(sh).text((tx, ty + 7), 'World Bloom', font=f_title, fill=(8, 6, 40, 220))
    img = Image.alpha_composite(img, sh.filter(ImageFilter.GaussianBlur(5)))
    gl = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(gl).text((tx, ty), 'World Bloom', font=f_title, fill=A.rgb('#ffd36e') + (140,))
    img = Image.alpha_composite(img, gl.filter(ImageFilter.GaussianBlur(14)))
    d = ImageDraw.Draw(img)
    d.text((tx, ty), 'World Bloom', font=f_title, fill=A.rgb('#fff7e6') + (255,))
    title_h = ty + int(f_title.size * 1.12)

    pill = A.union_masks(img.size, [('rrect', tx + 2, title_h + 14, tx + 150, title_h + 74, 30)])
    img = A.composite_shape(img, pill, [(0, '#ffe9a8'), (1, '#ffb84a')], outline='#3a2410', outline_size=7, glow='#ffcf6e', glow_blur=18, glow_gain=1.6)
    d = ImageDraw.Draw(img)
    d.text((tx + 76, title_h + 44), 'IDLE', font=f_idle, fill=A.rgb('#2a1600') + (255,), anchor='mm')
    d.text((tx + 170, title_h + 20), 'Um planeta inteiro', font=f_sub, fill=A.rgb('#e9edff') + (255,))
    d.text((tx + 170, title_h + 58), 'para florescer.', font=f_sub, fill=A.rgb('#e9edff') + (255,))
    d.text((tx + 2, title_h + 104), 'Clique, cultive e renasça — até quando você não está olhando.', font=f_tag, fill=A.rgb('#b8c2f2') + (255,))
    chips = ['Grátis no navegador', 'Salva sozinho', '10 eras cósmicas', 'Missões diárias', 'Orbes de Desejo', 'Mascote 3D']
    cx0, cy0 = tx + 2, title_h + 152
    for label in chips:
        tw = d.textlength(label, font=f_small)
        cw = int(tw + 40)
        if cx0 + cw > w - 30:
            cx0 = tx + 2
            cy0 += 56
        cm = A.union_masks(img.size, [('rrect', cx0, cy0, cx0 + cw, cy0 + 44, 22)])
        img = A.composite_shape(img, cm, [(0, '#2a2f86'), (1, '#1a1c5c')], outline='#0c0b30', outline_size=5, glow=None)
        bd = Image.new('RGBA', img.size, (0, 0, 0, 0))
        ImageDraw.Draw(bd).rounded_rectangle([cx0 + 2, cy0 + 2, cx0 + cw - 2, cy0 + 42], radius=20, outline=A.rgb('#6ff0c0') + (110,), width=2)
        img = Image.alpha_composite(img, bd)
        d = ImageDraw.Draw(img)
        d.text((cx0 + cw / 2, cy0 + 21), label, font=f_small, fill=A.rgb('#d7e6ff') + (255,), anchor='mm')
        cx0 += cw + 10
    img = A.vignette(img, 0.34, 2.0)
    A.save_jpg(img, os.path.join(PUB, 'og-cover.jpg'), 88)


def make_brand_orb():
    """Recorte do rosto do mascote 3D para a bolinha da marca no HUD."""
    src = Image.open(os.path.join(RENDERS, 'mascot-icon-1024.png')).convert('RGBA')
    # no render 1024 o planeta fica centrado em ~(520, 540); recorte fechado no rosto
    crop = src.crop((315, 335, 725, 745)).resize((128, 128), Image.LANCZOS)
    out = os.path.join(A.ART, 'brand-orb.png')
    crop.save(out, optimize=True)
    print('brand orb ok', os.path.getsize(out) // 1024, 'KB')


if __name__ == '__main__':
    what = set(sys.argv[1:]) or {'icon', 'og', 'brand'}
    if 'icon' in what:
        make_icon()
    if 'og' in what:
        make_og()
    if 'brand' in what:
        make_brand_orb()
    print('post 3D ok')
