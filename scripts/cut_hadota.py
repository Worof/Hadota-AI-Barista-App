"""Cuts assets/hadota.webp into the layers that hadota.js animates, and prints their positions.
Run: python3 scripts/cut_hadota.py   (needs: pip install pillow numpy opencv-python-headless)
All coordinates are in the original 420 x 437 picture."""
import json, os
import cv2, numpy as np
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); K = 2; W, H = 420, 437; SS = 4
src = Image.open(os.path.join(ROOT, "assets/hadota.webp")).convert("RGBA")
a = np.array(src).astype(np.float32); al = a[..., 3:] / 255
pm = cv2.resize(np.concatenate([a[..., :3] * al, a[..., 3:]], 2), (W * K, H * K), interpolation=cv2.INTER_LANCZOS4)
A = np.clip(pm[..., 3], 0, 255); rgb = np.clip(pm[..., :3] / np.maximum(A[..., None] / 255, .02), 0, 255)
rgb = np.clip(rgb * 1.55 - cv2.GaussianBlur(rgb, (0, 0), 1.6) * .55, 0, 255)      # a little crisper after enlarging

def mask(poly, grow=0):
    m = Image.new("L", (W * SS, H * SS)); ImageDraw.Draw(m).polygon([(x * SS, y * SS) for x, y in poly], fill=255)
    m = np.array(m)
    if grow: m = cv2.dilate(m, np.ones((int(grow * SS) * 2 + 1,) * 2, np.uint8))
    return cv2.resize(m, (W * K, H * K), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
HEAD = [(150,0),(262,0),(262,100),(236,98),(230,97),(224,104),(214,112),(202,117),(190,118),(178,116),(168,110),(161,101),(156,93),(150,90)]
ARM_R = [(309,186),(300,188),(292,194),(287,203),(284,214),(286,219),(300,226),(322,234),(335,254),(368,254),(368,285),(420,285),(420,215),(372,212),(345,204),(332,204),(318,192)]
CUFF_R = [(309,186),(300,188),(292,194),(287,203),(284,214),(287,221),(298,226),(306,206)]
ARM_L = [(52,88),(78,84),(88,85),(96,90),(101,99),(103,111),(101,121),(97,127),(88,124),(79,126),(72,128),(74,138),(74,147),(60,148),(50,152),(44,176),(0,180),(0,95)]
CUFF_L = [(80,86),(90,86),(98,94),(102,108),(100,122),(95,128),(86,125),(80,110)]
STREAM = [(74,138),(82,142),(90,165),(96,187),(86,187),(83,170),(74,149)]
LEG_L = [(119,357),(140,365),(162,371),(170,380),(170,437),(70,437),(70,395),(116,378)]
LEG_R = [(236,371),(255,365),(273,356),(280,365),(312,400),(312,437),(235,437),(230,380)]
JAW = [(165,89),(176,89),(190,92),(203,88),(214,86),(222,93),(218,104),(205,115),(190,119),(175,115),(163,101)]
BROWS = [[(163,36),(170,34),(183,36),(184,43),(172,43),(166,45),(163,44)], [(194,38),(202,37),(214,42),(219,50),(219,55),(214,50),(205,47),(195,46)]]
EYES = [[(168,54),(171,50),(176,50),(180,54),(181,58),(178,60),(172,60),(169,57)], [(195,59),(198,56),(204,54),(209,57),(212,62),(206,64),(200,64)]]

out = {}
def save(name, color, alpha):
    ys, xs = np.where(alpha > 3); x0, x1, y0, y1 = max(xs.min() - 1, 0), xs.max() + 2, max(ys.min() - 1, 0), ys.max() + 2
    im = np.dstack([color, alpha])[y0:y1, x0:x1]
    Image.fromarray(np.clip(im, 0, 255).astype(np.uint8), "RGBA").save(os.path.join(ROOT, f"assets/hadota/{name}.webp"), quality=88, method=6)
    h, w = im.shape[:2]; out[name] = [round(v, 3) for v in (x0 / K / W * 100, y0 / K / H * 100, w / K / W * 100)]
def paint(color, m, c): return color * (1 - m[..., None]) + np.array(c, np.float32) * m[..., None]

# --- face: brows lifted off, pupils removed (hadota.js draws live ones)
face = rgb.copy(); bm = np.maximum(mask(BROWS[0], 1.4), mask(BROWS[1], 1.4))
flat = cv2.inpaint(np.clip(face, 0, 255).astype(np.uint8), (bm > .2).astype(np.uint8) * 255, 6, cv2.INPAINT_TELEA).astype(np.float32)
face = face * (1 - bm[..., None]) + flat * bm[..., None]
for e in EYES: face = paint(face, mask(e), (246, 241, 232))
save("head", face, A * mask(HEAD, 1)); save("jaw", rgb, A * mask(JAW))
dark = (rgb.mean(2) < 118).astype(np.float32); dark = cv2.GaussianBlur(cv2.dilate(dark, np.ones((3, 3))), (0, 0), .8)
save("brows", rgb, A * np.maximum(mask(BROWS[0], 1), mask(BROWS[1], 1)) * np.clip(dark * 1.3, 0, 1))

# --- arms, coffee, legs
save("arm-r", rgb, A * mask(ARM_R, 1)); save("arm-l", rgb, A * mask(ARM_L, 1)); save("leg-l", rgb, A * mask(LEG_L, .5)); save("leg-r", rgb, A * mask(LEG_R, .5))
back = np.zeros_like(rgb) + np.array((34, 20, 14), np.float32); save("back", back, 255 * np.maximum(mask(CUFF_L), mask(CUFF_R)))
save("stream", rgb, A * mask(STREAM, 1))

# --- body: everything else, with a neck under the chin and a calm cup of coffee
body = rgb.copy(); hole = np.max([mask(p) for p in (HEAD, ARM_R, ARM_L, STREAM, LEG_L, LEG_R)], 0)
cup = mask([(84,186.5),(97,186.5),(97,196),(84,196)])
body8 = cv2.inpaint(np.clip(body, 0, 255).astype(np.uint8), (cup > .5).astype(np.uint8) * 255, 4, cv2.INPAINT_TELEA).astype(np.float32); body = body * (1 - cup[..., None]) + body8 * cup[..., None]
balpha = A * (1 - hole); neck = mask([(168,96),(226,90),(229,99),(222,108),(212,114),(200,119),(188,120),(176,117),(166,109)])
body = np.where((balpha[..., None] < 250) & (neck[..., None] > 0), np.array((112, 56, 34), np.float32), body); balpha = np.maximum(balpha, 255 * neck)
n, lab, st, _ = cv2.connectedComponentsWithStats((balpha > 3).astype(np.uint8))       # drop the crumbs left along the cuts
for i in range(1, n):
    if st[i, cv2.CC_STAT_AREA] < 900: balpha[lab == i] = 0
save("body", body, balpha)
print("PARTS =", json.dumps(out))
