"""Hide Mrs Rose in the photographer's Instagram cuts (~/Downloads/blessed-reels-ig/blessed-<CUT>-ig.mp4).

Every cut is a frame-exact copy of one of the two 4K films (TransferXL folder), so:
- a shot that exists only to show a brand is REPLACED by other footage of the same length from the film
  (same frame count: the music and every cut point stay where the editor put them);
- a small logo in a moving shot is TRACKED (template matching, a little scale search) and ERASED with LaMa,
  frame by frame, on a crop around it; only the masked pixels go back into the frame.

  <lama venv>/bin/python social/reels-clean.py [CUT ...]          render into ~/Downloads/blessed-reels-ig/clean/
  <lama venv>/bin/python social/reels-clean.py CUT --track         boxes only: contact sheet to check the tracking

The LaMa venv: pip install --no-deps simple-lama-inpainting + torch (see social/photos/clean-photos.py).
"""
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

DL = Path.home() / 'Downloads'
FILMS = DL / 'TransferXL-08vmwm04WQNf7X'
CUTS = DL / 'blessed-reels-ig'
OUT = CUTS / 'clean'
W, H, FPS = 1080, 1920, 25

# replace: (first cut frame, film, first film frame, count). erase: (first frame, last frame, key frame, box at key[, 'bright']).
# 'bright': the logo is a white sign on a darker wall, so each frame's box is snapped to the white blob itself
# (the tracker keeps the position, the blob gives the true size while the camera moves in).
# Frame numbers come from matching every cut frame to its film frame (2026-12-12).
PLAN = {
    'SHOP': dict(film='BLESSED MAIN', replace=[], erase=[
        (460, 478, 465, (366, 974, 580, 1010)),  # e-food receipt line "+ MRS.ROSE (100% ARABICA)"
    ]),
    'SHORT-A': dict(film='BLESSED SHORT', erase=[], replace=[
        (34, 'BLESSED SHORT', 469, 35),  # Mrs Rose blade sign -> rest of the logo shot, then the Faith over Fear window
    ]),
    'SHORT-B': dict(film='BLESSED SHORT', erase=[
        (34, 68, 67, (226, 460, 360, 638)),     # framed Mrs Rose logo on the striped wall, pan
        (379, 430, 382, (822, 661, 912, 744), 'bright'),  # same frame, wide interior (camera moves in)
    ], replace=[
        (155, 'BLESSED SHORT', 349, 43),  # shelf of Mrs Rose tins -> the milk pour
    ]),
}


def read(path, start=0, count=None, scale=False):
    """Frames [start, start+count) as RGB arrays (scaled from 4K for the films)."""
    vf = [f'select=gte(n\\,{start})' + (f'*lt(n\\,{start + count})' if count else '')]
    if scale:
        vf.append(f'scale={W}:{H}:flags=lanczos')
    cmd = ['ffmpeg', '-v', 'error', '-i', str(path), '-vf', ','.join(vf), '-vsync', '0', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)


def track(frames, key, box):
    """Box per frame, from the key frame outwards. Template from the previous frame, scales 0.96 to 1.04."""
    boxes = {key: np.array(box, float)}
    gray = [cv2.cvtColor(f, cv2.COLOR_RGB2GRAY) for f in frames]
    for step in (1, -1):
        i = key
        while 0 <= i + step < len(frames):
            x0, y0, x1, y1 = boxes[i]
            cx0, cy0, cx1, cy1 = (int(max(0, x0)), int(max(0, y0)), int(min(W, x1)), int(min(H, y1)))
            if cx1 - cx0 < 12 or cy1 - cy0 < 8:  # left the frame: keep drifting the same way, nothing left to erase
                boxes[i + step] = boxes[i] + (boxes[i] - boxes.get(i - step, boxes[i]))
                i += step
                continue
            tpl = gray[i][cy0:cy1, cx0:cx1]
            best = None
            for s in (0.96, 1.0, 1.04):
                t = cv2.resize(tpl, None, fx=s, fy=s)
                pad = 70
                sx0, sy0 = max(0, cx0 - pad), max(0, cy0 - pad)
                win = gray[i + step][sy0:min(H, cy1 + pad), sx0:min(W, cx1 + pad)]
                if win.shape[0] < t.shape[0] or win.shape[1] < t.shape[1]:
                    continue
                r = cv2.matchTemplate(win, t, cv2.TM_CCOEFF_NORMED)
                _, score, _, (mx, my) = cv2.minMaxLoc(r)
                if best is None or score > best[0]:
                    best = (score, s, sx0 + mx, sy0 + my, t.shape[1], t.shape[0])
            _, s, nx, ny, tw, th = best
            # the template was the visible part of the box: rebuild the full box around it at the new scale
            ox0, oy0 = (cx0 - x0) * s, (cy0 - y0) * s
            bw, bh = (x1 - x0) * s, (y1 - y0) * s
            boxes[i + step] = np.array([nx - ox0, ny - oy0, nx - ox0 + bw, ny - oy0 + bh])
            i += step
    return [boxes[i] for i in range(len(frames))]


def snap_bright(frame, box, grow=40, level=200):
    """The bounding box of the white blob that overlaps the tracked box."""
    x0, y0, x1, y1 = (int(v) for v in box)
    X0, Y0, X1, Y1 = max(0, x0 - grow), max(0, y0 - grow), min(W, x1 + grow), min(H, y1 + grow)
    gray = cv2.cvtColor(frame[Y0:Y1, X0:X1], cv2.COLOR_RGB2GRAY)
    m = cv2.morphologyEx((gray > level).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    if n < 2:
        return box
    k = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    bx, by, bw, bh = st[k, :4]
    return np.array([X0 + bx, Y0 + by, X0 + bx + bw, Y0 + by + bh], float)


def erase(lama, frame, box, pad=10, feather=5):
    x0, y0, x1, y1 = box
    x0, y0, x1, y1 = int(max(0, x0 - pad)), int(max(0, y0 - pad)), int(min(W, x1 + pad)), int(min(H, y1 + pad))
    if x1 - x0 < 4 or y1 - y0 < 4:
        return frame
    # LaMa on a crop at least 512 px around the box: faster, and it sees enough wall/paper to continue the pattern
    cw, ch = max(512, (x1 - x0) * 3), max(512, (y1 - y0) * 3)
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    X0, Y0 = int(min(max(0, cx - cw // 2), W - cw)), int(min(max(0, cy - ch // 2), H - ch))
    crop = frame[Y0:Y0 + ch, X0:X0 + cw]
    mask = np.zeros((ch, cw), np.uint8)
    mask[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0] = 255
    out = np.asarray(lama(Image.fromarray(crop), Image.fromarray(mask)))[:ch, :cw]
    soft = cv2.GaussianBlur(cv2.dilate(mask, np.ones((feather, feather), np.uint8)), (0, 0), feather / 2)[..., None] / 255.0
    frame = frame.copy()
    frame[Y0:Y0 + ch, X0:X0 + cw] = (out * soft + crop * (1 - soft)).astype(np.uint8)
    return frame


def sheet(frames, path, boxes=None, cols=8, w=200):
    h = w * H // W
    S = Image.new('RGB', (cols * w, ((len(frames) + cols - 1) // cols) * h), 'white')
    for k, (n, f) in enumerate(frames):
        im = Image.fromarray(f)
        if boxes:
            ImageDraw.Draw(im).rectangle(list(boxes[k]), outline=(255, 0, 0), width=4)
        im = im.resize((w, h))
        ImageDraw.Draw(im).text((4, 4), str(n), fill=(255, 255, 0))
        S.paste(im, ((k % cols) * w, (k // cols) * h))
    S.save(path, quality=85)


def main(cuts, track_only):
    OUT.mkdir(exist_ok=True)
    lama = None
    for cut in cuts:
        plan, src = PLAN[cut], CUTS / f'blessed-{cut}-ig.mp4'
        n = int(subprocess.run(['ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v', '-show_entries',
                                'stream=nb_read_packets', '-of', 'csv=p=0', str(src)], capture_output=True, text=True).stdout)
        edits = {}  # frame number -> new frame
        for start, film, fstart, count in plan['replace']:
            for k, f in enumerate(read(FILMS / f'{film}.mp4', fstart, count, scale=True)):
                edits[start + k] = f
        for a, b, key, box, *mode in plan['erase']:
            frames = read(src, a, b - a + 1)
            boxes = track(frames, key - a, box)
            if 'bright' in mode:
                snapped = np.array([snap_bright(f, bx) for f, bx in zip(frames, boxes)])
                k = np.ones(5) / 5  # smooth over 5 frames so the erased patch doesn't jitter
                boxes = [np.array([np.convolve(np.pad(snapped[:, j], 2, mode='edge'), k, 'valid')[i] for j in range(4)]) for i in range(len(frames))]
            sheet(list(zip(range(a, b + 1), frames)), OUT / f'{cut}-{a}-track.jpg', boxes)
            if track_only:
                continue
            if lama is None:
                from simple_lama_inpainting import SimpleLama
                lama = SimpleLama()
            done = [erase(lama, f, bx, pad=16 if 'bright' in mode else 10) for f, bx in zip(frames, boxes)]
            for k, f in enumerate(done):
                edits[a + k] = f
            sheet(list(zip(range(a, b + 1), done)), OUT / f'{cut}-{a}-erased.jpg')
            print(cut, f'erased frames {a}-{b}', flush=True)
        if track_only:
            continue
        # stream every frame through, swap in the edits, keep the original audio untouched
        dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', str(src), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
        enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                                '-i', str(src), '-map', '0:v', '-map', '1:a', '-c:a', 'copy', '-c:v', 'libx264', '-crf', '16', '-preset', 'slow',
                                '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(OUT / src.name)], stdin=subprocess.PIPE)
        for i in range(n):
            buf = dec.stdout.read(W * H * 3)
            enc.stdin.write(edits[i].tobytes() if i in edits else buf)
        enc.stdin.close(); enc.wait(); dec.wait()
        print(cut, f'-> {OUT / src.name} ({len(edits)} of {n} frames changed)', flush=True)


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    main(args or list(PLAN), '--track' in sys.argv)
