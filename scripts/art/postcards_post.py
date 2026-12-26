"""
Converte os renders dos postais 3D (scripts/art/renders/postcards/era-XX.png) em WebP
otimizado para o bundle: src/assets/art/postcards/era-XX.webp (1200x750, qualidade 86).

Uso (depois de rodar o Blender em scripts/art/blender_postcards.py):
  python scripts/art/postcards_post.py
"""
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
SRC = os.path.join(HERE, 'renders', 'postcards')
DST = os.path.join(ROOT, 'src', 'assets', 'art', 'postcards')
SIZES = [(stage, 1200, 750) for stage in range(10)]
QUALITY = 86


def main():
    os.makedirs(DST, exist_ok=True)
    total = 0
    for stage, w, h in SIZES:
        src = os.path.join(SRC, 'era%02d.png' % stage)
        if not os.path.exists(src):
            print('FALTA', src)
            continue
        im = Image.open(src).convert('RGB')
        if im.size != (w, h):
            im = im.resize((w, h), Image.LANCZOS)
        out = os.path.join(DST, 'era-%02d.webp' % stage)
        im.save(out, 'WEBP', quality=QUALITY, method=6)
        size = os.path.getsize(out)
        total += size
        print('POSTAL_WEBP era-%02d.webp %d KB' % (stage, round(size / 1024)))
    print('POSTAIS_OK total %.0f KB' % (total / 1024))


if __name__ == '__main__':
    sys.exit(main())
