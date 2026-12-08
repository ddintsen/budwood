# Turns scripts/poster.mjs's renders into the stills the app ships: the vignette of the live scene laid over the part
# a screen of a usual shape sees (the render itself leaves it out), then webp.
#   python scripts/poster-webp.py <folder with poster-{wide,tall,phone}.png>
import sys
from pathlib import Path
import numpy as np
from PIL import Image

src = Path(sys.argv[1])
out = Path(__file__).resolve().parent.parent / 'src' / 'assets' / 'stills'
VIGNETTE = 0.34  # look.js: grade.vignette
# name: still frame (design px), where that frame's level point lies, the usual screen around it (as in engine.js)
FRAMES = {
    'wide': ((2400, 1200), (1200, 906), (1600, 900), (800, 606)),
    'tall': ((1100, 1412), (550, 900), (375, 812), (188, 500)),
    'phone': ((690, 1312), (348, 800), (375, 812), (188, 500)),
}
for name, ((W, H), (px, py), (w, h), (ax, ay)) in FRAMES.items():
    im = Image.open(src / f'poster-{name}.png').convert('RGB')
    k = im.width / W
    a = np.asarray(im).astype(np.float32)
    x = (np.arange(im.width) + 0.5) / k - (px - ax)
    y = (np.arange(im.height) + 0.5) / k - (py - ay)
    qx = (x / w - 0.5) * min(w / h, 1.6)
    qy = y / h - 0.5
    d = np.sqrt(qx[None, :] ** 2 + qy[:, None] ** 2)
    t = np.clip((d - 0.38) / (1.02 - 0.38), 0, 1)
    shade = 1 - VIGNETTE * t * t * (3 - 2 * t)
    a = np.clip(a * shade[:, :, None] + 0.5, 0, 255).astype(np.uint8)
    target = out / f'poster-{name}.webp'
    Image.fromarray(a).save(target, 'WEBP', quality=78, method=6)
    print(name, im.size, f'{target.stat().st_size // 1024} KB')
