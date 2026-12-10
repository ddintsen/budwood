# Soft cloud banks for the fly-through on the home page: white with alpha, three shapes.  python scripts/clouds.py
import numpy as np
from PIL import Image

rng = np.random.default_rng(7)

def noise(h, w, cell):
    small = rng.random((h // cell + 2, w // cell + 2)).astype('float32')
    img = Image.fromarray((small * 255).astype('uint8')).resize((w + cell * 2, h + cell * 2), Image.BICUBIC)
    return np.asarray(img, dtype='float32')[:h, :w] / 255

def bank(w=1100, h=620, puffs=26):
    y, x = np.mgrid[0:h, 0:w].astype('float32')
    body = np.zeros((h, w), 'float32')
    for _ in range(puffs):
        cx = rng.normal(w / 2, w * 0.17)
        cy = rng.normal(h * 0.58, h * 0.08)
        r = rng.uniform(h * 0.1, h * 0.25) * (1 - min(0.6, abs(cx - w / 2) / w))
        body += np.exp(-(((x - cx) / (r * 1.25)) ** 2 + ((y - cy) / r) ** 2) * 1.7)
    body = np.clip(body / 1.5, 0, 1)
    grain = sum(noise(h, w, c) * a for c, a in ((96, 0.5), (40, 0.28), (18, 0.14), (8, 0.08)))
    alpha = np.clip((body * (0.35 + grain * 1.3) - 0.1) * 1.35, 0, 1)
    # nothing may touch the edges of the picture
    fade = np.clip(np.minimum(x, w - 1 - x) / (w * 0.12), 0, 1) * np.clip(np.minimum(y, h - 1 - y) / (h * 0.14), 0, 1)
    alpha *= fade
    shade = np.clip((y / h - 0.45) * 1.6, 0, 1)  # the underside is a little blue
    rgb = np.stack([255 - 46 * shade, 255 - 34 * shade, np.full((h, w), 255.0)], -1)
    return Image.fromarray(np.dstack([rgb, alpha * 255]).astype('uint8'), 'RGBA')

for i in range(3):
    bank().save(f'src/assets/flight/cloud-{i + 1}.webp', quality=80, method=6)
    print('cloud', i + 1)
