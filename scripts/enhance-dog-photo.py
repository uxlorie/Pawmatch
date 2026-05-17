#!/usr/bin/env python3
"""Lightweight pass for web dog photos: resize cap, mild sharpen / color / contrast."""
import sys
from pathlib import Path

from PIL import Image, ImageEnhance, ImageOps


def main() -> None:
    if len(sys.argv) != 3:
        print("usage: enhance-dog-photo.py <src.png> <dst.png>", file=sys.stderr)
        sys.exit(1)
    src, dst = Path(sys.argv[1]), Path(sys.argv[2])
    im = Image.open(src)
    im = im.convert("RGBA")
    w, h = im.size
    max_side = 1200
    if max(w, h) > max_side:
        im.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)

    background = Image.new("RGBA", im.size, (255, 255, 255, 255))
    composed = Image.alpha_composite(background, im)
    rgb = composed.convert("RGB")
    rgb = ImageOps.autocontrast(rgb, cutoff=0.35)
    rgb = ImageEnhance.Color(rgb).enhance(1.06)
    rgb = ImageEnhance.Contrast(rgb).enhance(1.05)
    rgb = ImageEnhance.Sharpness(rgb).enhance(1.12)

    out = rgb
    if im.mode == "RGBA" and im.size == out.size:
        alpha = im.split()[-1]
        out = Image.merge("RGBA", (*out.split(), alpha))
    else:
        out = out.convert("RGBA")

    dst.parent.mkdir(parents=True, exist_ok=True)
    out.save(dst, optimize=True, compress_level=6)


if __name__ == "__main__":
    main()
