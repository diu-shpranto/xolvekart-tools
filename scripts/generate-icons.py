#!/usr/bin/env python3
"""Generate XolveMail PWA icons (green rounded square, white envelope).

Run: python3 scripts/generate-icons.py
Outputs: public/icons/icon-192.png, icon-512.png, maskable-512.png
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "public" / "icons"
SS = 4  # supersampling factor for antialiasing
GREEN_TOP = (18, 148, 102)     # lighter #0d7a55-ish
GREEN_BOTTOM = (7, 93, 64)     # #075d40
WHITE = (255, 255, 255, 255)


def gradient(size: int) -> Image.Image:
    img = Image.new("RGB", (1, size))
    for y in range(size):
        t = y / max(size - 1, 1)
        img.putpixel((0, y), tuple(
            round(GREEN_TOP[i] + (GREEN_BOTTOM[i] - GREEN_TOP[i]) * t) for i in range(3)
        ))
    return img.resize((size, size))


def draw_envelope(d: ImageDraw.ImageDraw, size: int, scale: float) -> None:
    """White envelope outline centred, occupying `scale` of the canvas width."""
    w = size * scale
    h = w * 0.72
    x0, y0 = (size - w) / 2, (size - h) / 2
    x1, y1 = x0 + w, y0 + h
    lw = max(2, round(size * 0.045))
    r = round(size * 0.045)
    d.rounded_rectangle([x0, y0, x1, y1], radius=r, outline=WHITE, width=lw)
    # Flap: two diagonals meeting at centre, slightly above middle.
    cy = y0 + h * 0.52
    d.line([x0 + lw * 0.6, y0 + lw * 0.6, size / 2, cy], fill=WHITE, width=lw)
    d.line([x1 - lw * 0.6, y0 + lw * 0.6, size / 2, cy], fill=WHITE, width=lw)
    # Console underscore under the flap point: small ">_" nod, kept subtle.
    uy = y0 + h * 0.78
    uw = w * 0.16
    d.line([size / 2 - uw / 2, uy, size / 2 + uw / 2, uy], fill=WHITE, width=lw)


def make(size: int, maskable: bool) -> Image.Image:
    s = size * SS
    base = gradient(s).convert("RGBA")
    if not maskable:
        mask = Image.new("L", (s, s), 0)
        ImageDraw.Draw(mask).rounded_rectangle(
            [0, 0, s - 1, s - 1], radius=round(s * 0.22), fill=255
        )
        base.putalpha(mask)
    # Maskable safe zone is the centre 80% circle: keep art smaller.
    draw_envelope(ImageDraw.Draw(base), s, 0.58 if maskable else 0.66)
    return base.resize((size, size), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, size, maskable in [
        ("icon-192.png", 192, False),
        ("icon-512.png", 512, False),
        ("maskable-512.png", 512, True),
    ]:
        path = OUT / name
        make(size, maskable).save(path, "PNG", optimize=True)
        print(f"{path} ({path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
