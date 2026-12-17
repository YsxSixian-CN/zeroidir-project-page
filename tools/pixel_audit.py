
"""Reproduce the page-level pixel audit on the published Figure 4 JPEG panels."""
from pathlib import Path
from PIL import Image
import json

SITE = Path(__file__).resolve().parents[1]
ASSETS = SITE / "assets"
GAMMA = {"low": 0.65, "back": 0.65, "over": 1.8}


def statistics(image):
    count = image.width * image.height
    total = dark = bright = 0
    for r, g, b in image.get_flattened_data():
        y = (0.2126*r + 0.7152*g + 0.0722*b) / 255
        total += y
        dark += y < 0.2
        bright += y > 0.9
    return [round(total/count, 3), round(100*dark/count, 2), round(100*bright/count, 2)]


def run():
    results = {}
    for key, exponent in GAMMA.items():
        original = Image.open(ASSETS / f"{key}-input.jpg").convert("RGB")
        restored = Image.open(ASSETS / f"{key}-restored.jpg").convert("RGB")
        # Histograms are normalized separately using each panel pixel count.
        lut = [round(255 * (channel/255)**exponent) for channel in range(256)]
        baseline = original.point(lut * 3)
        results[key] = {
            "gamma": exponent,
            "values": [statistics(image) for image in (original, baseline, restored)]
        }
    text = json.dumps(results, ensure_ascii=False, indent=2)
    (ASSETS / "pixel-check.js").write_text('"use strict";\nconst pixelCheck = ' + text + ';\n', encoding="utf-8")
    print(text)


if __name__=="__main__":
    run()


