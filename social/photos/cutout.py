# Cuts the product out of a real shoot photo (background removal only, no generated pixels) for the v2 library.
#   ~/race-photos/.venv/bin/python -I social/photos/cutout.py cup-black snack-plate ...
# u2net (~/.u2net/u2net.onnx) gives the mask; an optional crop box (fractions) keeps the model on the product.
import sys, json, numpy as np, onnxruntime as ort
from pathlib import Path
from PIL import Image, ImageFilter, ImageOps

HERE = Path(__file__).resolve().parent
# name: (left, top, right, bottom) fractions of the shot to look at; None = whole shot.
BOX = {}
# name: share of the cutout's height to keep from the top (drops a counter reflection under the cup).
KEEP = {'cup-counter': 0.565, 'cup-counter-2': 0.975}

sess = ort.InferenceSession(str(Path.home() / '.u2net/u2net.onnx'), providers=['CPUExecutionProvider'])

def mask(im):
    x = np.asarray(im.convert('RGB').resize((320, 320), Image.LANCZOS), np.float32) / 255
    x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
    out = sess.run(None, {sess.get_inputs()[0].name: x.transpose(2, 0, 1)[None].astype(np.float32)})[0][0, 0]
    out = (out - out.min()) / (out.max() - out.min() + 1e-9)
    return Image.fromarray((out * 255).astype(np.uint8)).resize(im.size, Image.LANCZOS)

META = HERE / 'cutouts' / 'meta.json'
meta = json.loads(META.read_text()) if META.exists() else {}
for name in sys.argv[1:]:
    im = ImageOps.exif_transpose(Image.open(HERE / 'shoot' / f'{name}.jpg')).convert('RGB')
    W0, H0 = im.size; ox = oy = 0
    if name in BOX:
        l, t, r, b = BOX[name]; ox, oy = round(l * W0), round(t * H0); im = im.crop((ox, oy, round(r * W0), round(b * H0)))
    m = mask(im)
    # Firm the edge: push the soft middle of the mask to solid, keep a thin feather.
    a = np.asarray(m, np.float32) / 255
    a = np.clip((a - 0.25) / 0.5, 0, 1)
    m = Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))
    im.putalpha(m)
    bb = im.getbbox(); im = im.crop(bb)
    if name in KEEP: im = im.crop((0, 0, im.size[0], round(im.size[1] * KEEP[name]))); im = im.crop(im.getbbox())
    im.save(HERE / 'cutouts' / f'{name}.png', optimize=True)
    # Where the cutout sits in the shot (fractions), so a reel can lift it out of the photo in place.
    meta[name] = dict(x=(ox + bb[0]) / W0, y=(oy + bb[1]) / H0, w=im.size[0] / W0, h=im.size[1] / H0, ar=W0 / H0)
    print(name, im.size)
META.write_text(json.dumps(meta, indent=1))
