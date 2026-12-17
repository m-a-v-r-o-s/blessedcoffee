# Kamatero cup: erase the printed phone + address on espresso-logo-cup-wide.jpg (LaMa), set the Kamatero lines in Ubuntu Sans on the cup's curve.
import sys, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
SRC = '/home/akos/blessedcoffee/social/photos/shoot/espresso-logo-cup-wide.jpg'  # run: <lama venv>/bin/python -I social/photos/cup-kam.py social/photos/shoot/espresso-logo-cup-wide-kam.jpg
OUT = sys.argv[1]
im = Image.open(SRC).convert('RGB'); a = np.asarray(im).astype(float)
g = a.mean(2)
# tilt + ink colour from the old print
reg = g[1318:1350, 830:1020]; d = reg < 110
def bottom(cols):
    ys = [np.nonzero(d[:, c])[0].max() for c in cols if d[:, c].any()]; return np.median(ys)
L, R = bottom(range(5, 60)), bottom(range(130, 185))
tilt = np.degrees(np.arctan2(R - L, 125)); print('tilt deg', tilt)
ink = np.median(a[1318:1380, 830:1020][g[1318:1380, 830:1020] < 80], 0); print('ink', ink)
# erase
mask = Image.new('L', im.size, 0); ImageDraw.Draw(mask).rectangle((829, 1313, 1018, 1385), fill=255)
mask = mask.filter(ImageFilter.MaxFilter(5))
from simple_lama_inpainting import SimpleLama
clean = SimpleLama()(im, mask).crop((0, 0) + im.size).convert('RGB')
# new text, 4x supersampled, flat
F = '/usr/share/fonts/truetype/ubuntu/UbuntuSans[wdth,wght].ttf'
S = 4
def fnt(px):  # size so a digit is px tall
    f = ImageFont.truetype(F, 100); h = f.getbbox('8')[3] - f.getbbox('8')[1]; o = ImageFont.truetype(F, round(100 * px / h * S)); o.set_variation_by_axes([100, 480]); return o  # a touch heavier, like the print
lines = [('210 238 8812', fnt(27), 1347.5), ('Κ. Παλαμά 17Α , Καματερό', fnt(17.5), 1376.5)]  # text, font, baseline y
cx, Rcyl, PC = 880.0, 243.0, 923.5
lay = np.zeros(g.shape, float)
for txt, f, base in lines:
    w = f.getlength(txt); asc = f.getmetrics()[0]
    t = Image.new('L', (int(w) + 8, asc + f.getmetrics()[1] + 8), 0)
    ImageDraw.Draw(t).text((4, 4), txt, font=f, fill=255)
    t = np.asarray(t).astype(float) / 255
    hh, ww = t.shape
    # cylinder: flat arc-length u (from centre) -> x = cx + R sin(u/R); baseline lifts toward the edges (camera above)
    # inverse map over the target box
    X0, X1 = int(cx - Rcyl * 0.97), int(cx + Rcyl * 0.97)
    Y0, Y1 = int(base - asc / S - 10), int(base + 20)
    ty, tx = np.mgrid[Y0 * S:Y1 * S, X0 * S:X1 * S] / S
    sn = np.clip((tx - cx) / Rcyl, -0.999, 0.999); th = np.arcsin(sn); u = th * Rcyl
    th0 = np.arcsin((PC - cx) / Rcyl)  # the print's centre sits right of the cup's axis
    lift = 0.12 * Rcyl * (np.cos(th0) - np.cos(th))  # fitted to the old print's slope
    fx = (u - th0 * Rcyl + w / S / 2) * S + 4
    fy = (ty - base + lift) * S + asc + 4
    ok = (fx >= 0) & (fx < ww - 1) & (fy >= 0) & (fy < hh - 1)
    v = np.zeros(tx.shape); v[ok] = t[fy[ok].astype(int), fx[ok].astype(int)]
    v = v.reshape(Y1 - Y0, S, X1 - X0, S).mean((1, 3))
    lay[Y0:Y1, X0:X1] = np.maximum(lay[Y0:Y1, X0:X1], v)
alpha = Image.fromarray((lay * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.55))
al = np.asarray(alpha).astype(float)[..., None] / 255 * 0.97
c = np.asarray(clean).astype(float)
out = c * (1 - al) + ink * al
out += np.random.default_rng(1).normal(0, 1.6, out.shape) * al  # a touch of grain on the ink
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(OUT, quality=95)
