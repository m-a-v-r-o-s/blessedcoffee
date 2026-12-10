"""Clean dirt out of the shoot photos (owner complaint, 2026-12-10: dirty cup, stained milk pitcher).

LaMa inpainting via erase() from erase-brands.py. Regions come from clean-regions.json, in original pixels:
  {"<stem>": [{"box": [x0, y0, x1, y1], "mode": "fill" | "specks", "shape": "rect", "why": "..."}]}
  fill    erases an ellipse filling the box (a drip, a cable); shape "rect" erases the whole box (a sticker, a label:
          an ellipse leaves their corners, which LaMa turns into a ghost of the shape)
  specks  erases only small specks inside the box that stand out from their surroundings
          (dust on glass, crumbs on a counter), so the box's content survives
Always starts from the file as committed at BASE, so it can be re-run.
Run from repo root: <lama venv>/bin/python social/photos/clean-photos.py [stem ...] [--out DIR]
"""
import importlib.util
import io
import json
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, JpegImagePlugin

ROOT = Path(__file__).resolve().parent
BASE = '8874be8'  # last commit before the clean-up (brand edits included)
spec = importlib.util.spec_from_file_location('erase_brands', ROOT / 'erase-brands.py')
eb = importlib.util.module_from_spec(spec)
spec.loader.exec_module(eb)


def specks(im, box, size=25, thresh=18):
    """Mask of small blobs inside box that differ from a median-blurred copy by more than thresh."""
    x0, y0, x1, y1 = box
    g = cv2.cvtColor(np.asarray(im.crop(box).convert('RGB')), cv2.COLOR_RGB2GRAY).astype(np.int16)
    bg = cv2.medianBlur(g.astype(np.uint8), size | 1).astype(np.int16)
    m = (np.abs(g - bg) > thresh).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m)
    keep = np.zeros_like(m)
    for k in range(1, n):  # only small blobs: edges and lettering are long, specks are not
        w, h, a = stats[k, 2], stats[k, 3], stats[k, 4]
        if a <= size * size // 2 and max(w, h) <= size:
            keep[lab == k] = 255
    keep = cv2.dilate(keep, np.ones((5, 5), np.uint8))
    out = Image.new('L', im.size, 0)
    out.paste(Image.fromarray(keep), (x0, y0))
    return out


def mask_for(im, regions):
    m = Image.new('L', im.size, 0)
    d = ImageDraw.Draw(m)
    for r in regions:
        if r.get('mode', 'fill') == 'specks':
            m = Image.fromarray(np.maximum(np.asarray(m), np.asarray(specks(im, r['box'], r.get('size', 25), r.get('thresh', 18)))))
            d = ImageDraw.Draw(m)
        else:
            (d.rectangle if r.get('shape') == 'rect' else d.ellipse)(r['box'], fill=255)
    return m


def committed(stem):
    data = subprocess.run(['git', 'show', f'{BASE}:social/photos/shoot/{stem}.jpg'], capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(data))


if __name__ == '__main__':
    from simple_lama_inpainting import SimpleLama

    args = sys.argv[1:]
    out_dir = ROOT / 'shoot'
    if '--out' in args:
        i = args.index('--out')
        out_dir = Path(args[i + 1])
        del args[i:i + 2]
    regions = json.loads((ROOT / 'clean-regions.json').read_text())
    lama = SimpleLama()
    for stem in args or list(regions):
        src = committed(stem)
        mask = mask_for(src, regions[stem])
        res = eb.erase(src, mask, lama)
        kw = {'qtables': src.quantization, 'subsampling': JpegImagePlugin.get_sampling(src)}
        for key in ('exif', 'icc_profile'):
            if src.info.get(key):
                kw[key] = src.info[key]
        res.save(out_dir / f'{stem}.jpg', **kw)
        mask.save(out_dir / f'{stem}.mask.png') if out_dir != ROOT / 'shoot' else None
        print('cleaned', stem, flush=True)
