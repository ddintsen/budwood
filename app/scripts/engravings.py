"""Turns the generated engravings (black ink on white) into ink on a clear ground for the paper pages, and the painted
night orchard into the two crops the ending uses. The art is credited in DESIGN.md.
    python scripts/engravings.py <folder with plates.jpg tree.jpg footer.png> <out folder>
"""
import sys
from pathlib import Path

from PIL import Image

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
INK = (30, 21, 18)


def ink(im):
    """White becomes clear, the drawing becomes the page's ink."""
    grey = im.convert('L')
    alpha = grey.point(lambda v: max(0, min(255, round((236 - v) * 255 / 200))))
    flat = Image.new('RGBA', im.size, INK + (0,))
    flat.putalpha(alpha)
    return flat


def trim(im, pad=12):
    box = im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
    left, top, right, bottom = box
    return im.crop((max(0, left - pad), max(0, top - pad), min(im.width, right + pad), min(im.height, bottom + pad)))


def save(im, name, q=82):
    im.save(out / f'{name}.webp', 'WEBP', quality=q, method=6)
    print(name, im.size, (out / f'{name}.webp').stat().st_size)


if (src / 'plates.jpg').exists():
    sheet = Image.open(src / 'plates.jpg').convert('RGB')
    w, h = sheet.width // 2, sheet.height // 2
    for name, (x, y) in {'cut': (0, 0), 'join': (w, 0), 'bind': (0, h), 'bloom': (w, h)}.items():
        save(trim(ink(sheet.crop((x, y, x + w, y + h)))), name)
if (src / 'tree.jpg').exists():
    save(trim(ink(Image.open(src / 'tree.jpg').convert('RGB')), 4), 'old-tree')
if (src / 'footer.png').exists():
    scene = Image.open(src / 'footer.png').convert('RGB')
    save(scene, 'night-wide', 80)
    # the phone's crop: an upright cut around the keeper, who kneels about two thirds across
    cw = round(scene.height * 0.74)
    left = max(0, min(scene.width - cw, round(scene.width * 0.66) - cw // 2))
    save(scene.crop((left, 0, left + cw, scene.height)), 'night-tall', 80)
