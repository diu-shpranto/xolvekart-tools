#!/usr/bin/env python3
"""Generate CodeByXolve PWA icons — Direction B logo (14 Dec 2026):
green rounded tile, white keyhole with code dots inside.
Matches src/components/Logo.tsx and public/icon.svg.

Run: python3 scripts/generate-icons.py
Outputs: public/icons/icon-192.png, icon-512.png, maskable-512.png
PNGs are binaries: upload via GitHub web UI, never list in the
snapshot-push paths manifest.
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "public" / "icons"
SS = 4  # supersampling factor for antialiasing
# Diagonal gradient stops from the SVG: #12a06e -> #0d7a55 -> #075d40
STOPS = [(0.0, (18, 160, 110)), (0.55, (13, 122, 85)), (1.0, (7, 93, 64))]
WHITE = (255, 255, 255, 255)
MINT = (143, 245, 200, 255)


def gradient(size: int) -> Image.Image:
    target = size
    size = 256
    img = Image.new("RGB", (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            t = (x + y) / max(2 * (size - 1), 1)
            for (t0, c0), (t1, c1) in zip(STOPS, STOPS[1:]):
                if t <= t1:
                    f = (t - t0) / (t1 - t0)
                    px[x, y] = tuple(round(c0[i] + (c1[i] - c0[i]) * f) for i in range(3))
                    break
    return img.resize((target, target), Image.BILINEAR)


def draw_keyhole(d: ImageDraw.ImageDraw, size: int, scale: float) -> None:
    """White keyhole + green code dots; coords mirror the SVG (64 viewBox),
    scaled about the centre so maskable art stays in the safe zone."""
    def pt(x: float, y: float):
        return ((32 + (x - 32) * scale) / 64 * size,
                (32 + (y - 32) * scale) / 64 * size)

    def circle(cx, cy, r, fill):
        x0, y0 = pt(cx - r, cy - r); x1, y1 = pt(cx + r, cy + r)
        d.ellipse([x0, y0, x1, y1], fill=fill)

    circle(32, 25, 12.5, WHITE)                       # keyhole head
    d.polygon([pt(26.5, 33), pt(37.5, 33), pt(39.6, 50), pt(24.4, 50)], fill=WHITE)  # stem
    x0, y0 = pt(24.4, 47); x1, y1 = pt(39.6, 53)
    d.rounded_rectangle([x0, y0, x1, y1], radius=(x1 - x0) * 0.17, fill=WHITE)  # rounded foot
    for cx in (25.5, 32, 38.5):                       # code dots
        circle(cx, 25, 2.4, (7, 93, 64, 255))


def make(size: int, maskable: bool) -> Image.Image:
    s = size * SS
    base = gradient(s).convert("RGBA")
    if not maskable:
        # Tile inset like the SVG (rect 2..62 of 64, radius 16).
        mask = Image.new("L", (s, s), 0)
        inset = round(s * 2 / 64)
        ImageDraw.Draw(mask).rounded_rectangle(
            [inset, inset, s - inset - 1, s - inset - 1],
            radius=round(s * 16 / 64), fill=255,
        )
        base.putalpha(mask)
        draw_keyhole(ImageDraw.Draw(base), s, 1.0)
    else:
        # Full-bleed tile; art inside the centre-80% maskable safe zone.
        draw_keyhole(ImageDraw.Draw(base), s, 0.78)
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
