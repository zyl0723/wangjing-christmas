from pathlib import Path
import os, sys, time

ROOT = Path(r"E:\Projects\ChristmasGift-WangJing")
os.environ["U2NET_HOME"] = str(ROOT / "working" / "models")
sys.path.insert(0, str(ROOT / "working" / "pydeps"))

from PIL import Image, ImageDraw, ImageFilter
import numpy as np
from rembg import remove, new_session

src_path = ROOT / "source-assets" / "naiwa-original.jpg"
work_dir = ROOT / "working"
work_dir.mkdir(parents=True, exist_ok=True)
previews = ROOT / "previews"
previews.mkdir(parents=True, exist_ok=True)

img = Image.open(src_path).convert("RGB")
session = new_session("u2netp", providers=["CPUExecutionProvider"])
t0 = time.time()
out = remove(
    img,
    session=session,
    alpha_matting=True,
    alpha_matting_foreground_threshold=235,
    alpha_matting_background_threshold=18,
    alpha_matting_erode_size=8,
    post_process_mask=True,
)
print("removed in", round(time.time() - t0, 2), "s", out.mode, out.size)

# Remove any tiny disconnected alpha islands, keep the main figure.
alpha = np.array(out.getchannel("A"))
try:
    from scipy import ndimage
    labels, count = ndimage.label(alpha > 12)
    if count > 1:
        sizes = ndimage.sum(np.ones_like(alpha), labels, range(1, count + 1))
        keep = int(np.argmax(sizes)) + 1
        alpha = np.where(labels == keep, alpha, 0).astype(np.uint8)
except Exception as exc:
    print("component cleanup skipped:", exc)

# Crop tightly with breathing room.
ys, xs = np.where(alpha > 8)
pad = 14
x0 = max(0, int(xs.min()) - pad)
y0 = max(0, int(ys.min()) - pad)
x1 = min(out.width, int(xs.max()) + pad + 1)
y1 = min(out.height, int(ys.max()) + pad + 1)
out = out.crop((x0, y0, x1, y1))
out.putalpha(Image.fromarray(alpha[y0:y1, x0:x1]))
out.save(work_dir / "naiwa-cutout-full.png")

# Optimized web assets: one high-res transparent PNG and one WebP for the site.
max_h = 900
if out.height > max_h:
    ratio = max_h / out.height
    web = out.resize((round(out.width * ratio), max_h), Image.Resampling.LANCZOS)
else:
    web = out
web.save(work_dir / "naiwa-cutout-web.png", optimize=True)
web.save(work_dir / "naiwa-cutout-web.webp", quality=92, method=6)

# QA composites showing the cutout on dark green + warm cream + checkerboard.
def composite(bg, fg):
    base = bg.convert("RGBA")
    base.alpha_composite(fg, ((base.width - fg.width)//2, (base.height - fg.height)//2))
    return base.convert("RGB")

qa = web.copy()
qa.thumbnail((440, 620), Image.Resampling.LANCZOS)
dark = Image.new("RGBA", (520, 700), (8, 34, 29, 255))
cream = Image.new("RGBA", (520, 700), (250, 236, 203, 255))
checker = Image.new("RGBA", (520, 700), (235, 235, 235, 255))
d = ImageDraw.Draw(checker)
for y in range(0, 700, 24):
    for x in range(0, 520, 24):
        if (x//24 + y//24) % 2:
            d.rectangle((x, y, x+23, y+23), fill=(198, 198, 198, 255))
sheet = Image.new("RGB", (1560, 700), (0, 0, 0))
sheet.paste(composite(dark, qa), (0, 0))
sheet.paste(composite(cream, qa), (520, 0))
sheet.paste(composite(checker, qa), (1040, 0))
sheet.save(previews / "naiwa-cutout-qa.jpg", quality=92)
print("crop:", out.size, "web:", web.size, "alpha bbox:", (x0, y0, x1, y1))
