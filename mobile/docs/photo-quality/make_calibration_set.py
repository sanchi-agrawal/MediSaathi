# Builds the photo-quality calibration set from the two fictional prescriptions.
# Usage: python make_calibration_set.py <fictional_demo.png> <fictional_rx_written_dose.png>  (writes ./set/)
import random, sys
from PIL import Image, ImageFilter, ImageDraw, ImageChops
random.seed(7)
src = {'demo': sys.argv[1], 'dose': sys.argv[2]}
EDGE = 800
def photo(img, paper):
    g = img.convert('L')
    # map white paper to `paper`, ink stays dark; add lighting gradient and sensor noise
    g = g.point(lambda v: int(v * paper / 255))
    w, h = g.size
    grad = Image.linear_gradient('L').resize((w, h)).point(lambda v: int(v * 0.12))
    g = ImageChops.subtract(g, grad)
    noise = Image.effect_noise((w, h), 6).point(lambda v: v - 128 + 128)
    g = ImageChops.add(g, noise, 1, -128)
    return g.convert('RGB')
def glare(img, scale):
    img = img.copy(); w, h = img.size
    d = ImageDraw.Draw(img)
    cx, cy = w * 0.6, h * 0.4
    rw, rh = w * 0.13 * scale, h * 0.06 * scale
    d.ellipse([cx - rw, cy - rh, cx + rw, cy + rh], fill=(255, 255, 255))
    return img
def save(img, name):
    w, h = img.size; s = EDGE / max(w, h)
    img.resize((round(w * s), round(h * s)), Image.LANCZOS).save(f'set/{name}.jpg', quality=80)
import os
os.makedirs('set', exist_ok=True)
for key, path in src.items():
    base = Image.open(path).convert('RGB')
    # upscale to a phone-photo size first so blur radii are in full-resolution pixels
    w, h = base.size; s = 2400 / max(w, h); base = base.resize((round(w * s), round(h * s)), Image.LANCZOS)
    save(base, f'{key}_scan')
    for paper in (215, 190):
        p = photo(base, paper)
        save(p, f'{key}_photo{paper}_sharp')
        for r in (1.5, 3, 5, 8, 12):
            save(p.filter(ImageFilter.GaussianBlur(r)), f'{key}_photo{paper}_blur{r}')
        for gs in (0.5, 1, 2):
            save(glare(p, gs), f'{key}_photo{paper}_glare{gs}')
