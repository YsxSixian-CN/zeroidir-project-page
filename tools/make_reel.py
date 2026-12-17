
"""Build the result reel from the exact Figure 4 assets used by the web gallery."""
from pathlib import Path
from functools import lru_cache
import math

import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFont, ImageOps

SITE = Path(__file__).resolve().parents[1]
ASSETS = SITE / "assets"
W, H, FPS = 960, 540, 24
BG = "#152019"


@lru_cache(maxsize=None)
def font(size, bold=False):
    faces = ("msyhbd.ttc", "msyh.ttc") if bold else ("msyh.ttc",)
    local = Path("C:/Windows/Fonts")
    for face in faces:
        path = local / face
        if path.is_file():
            return ImageFont.truetype(str(path), size)
    return ImageFont.truetype("NotoSansCJK-Regular.ttc", size)


def prepare(case):
    inputs = [Image.open(ASSETS / f"{case}-{role}.jpg").convert("RGB")
              for role in ("input", "restored")]
    size = ImageOps.contain(inputs[0], (880, 410)).size
    return [ImageOps.fit(img, size, Image.Resampling.LANCZOS) for img in inputs]


def frame(pair, fraction, label, dataset):
    canvas = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(canvas)
    draw.text((40, 18), label, font=font(25, bold=True), fill="#f4f5e9")
    draw.text((920, 27), dataset, anchor="ra", font=font(17), fill="#d6c798")
    before, after = pair
    x = (W-before.width)//2
    y = 63+(410-before.height)//2
    split = round(before.width*fraction)
    canvas.paste(after, (x, y))
    if split:
        canvas.paste(before.crop((0, 0, split, before.height)), (x, y))
    if 0 < split < before.width:
        draw.line((x+split,y,x+split,y+before.height), fill="#ffffff", width=3)
    draw.text((40, 482), "输入", font=font(17), fill="#dbe3d8")
    draw.text((920, 482), "ZeroIDIR", anchor="ra", font=font(17), fill="#e5c67d")
    draw.text((480, 512), "原论文图 4 样例 · 课程对照动画", anchor="ma", font=font(14), fill="#c1d0c4")
    return canvas


def run():
    cases = [("low", "低光增强", "LSRW"), ("back", "逆光增强", "BAID"), ("over", "曝光校正", "SICE")]
    writer = imageio_ffmpeg.write_frames(str(ASSETS / "results-reel.mp4"), (W, H), fps=FPS,
                                         codec="libx264", macro_block_size=1,
                                         output_params=["-movflags", "+faststart", "-crf", "21"])
    writer.send(None)
    try:
        for case, label, dataset in cases:
            pair = prepare(case)
            if case == "low":
                frame(pair, 0.52, label, dataset).save(ASSETS / "video-poster.jpg", quality=90)
            for i in range(5*FPS):
                progress = min(1, max(0, (i/FPS-0.65)/3.45))
                wipe = 1 - (0.5 - 0.5*math.cos(progress*math.pi))
                writer.send(frame(pair, wipe, label, dataset).tobytes())
    finally:
        writer.close()


if __name__=="__main__":
    run()


