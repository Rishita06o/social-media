#!/usr/bin/env python3
"""Generate Pixora favicon.ico + PWA PNGs from a simple vector-style design."""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"

# Pixora palette
BG = (12, 16, 24, 255)
VIOLET = (139, 92, 246, 255)
FUCHSIA = (232, 121, 249, 255)
CYAN = (34, 211, 238, 255)


def draw_pixora_icon(size: int) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    m = max(1, size // 16)
    # rounded_rectangle requires Pillow 8.2+; use filled rect for compatibility
    draw.rectangle([m, m, size - m - 1, size - m - 1], fill=BG)
    cx = cy = size // 2
    r_outer = int(size * 0.34)
    r_ring = max(2, size // 22)
    draw.ellipse(
        [cx - r_outer, cy - r_outer, cx + r_outer, cy + r_outer],
        outline=VIOLET,
        width=r_ring,
    )
    # Aperture blades (6 segments)
    import math

    r_blade = r_outer * 0.92
    for i in range(6):
        a0 = math.radians(60 * i - 90 + 10)
        a1 = math.radians(60 * (i + 1) - 90 - 10)
        pts = [(cx, cy)]
        for j in (a0, a1):
            pts.append(
                (
                    cx + r_blade * math.cos(j),
                    cy + r_blade * math.sin(j),
                )
            )
        color = (FUCHSIA if i % 2 == 0 else VIOLET)[:3] + (220,)
        draw.polygon(pts, fill=color)

    r_inner = int(r_outer * 0.42)
    draw.ellipse(
        [
            cx - r_inner,
            cy - r_inner,
            cx + r_inner,
            cy + r_inner,
        ],
        fill=CYAN,
    )
    r_hole = max(1, int(r_inner * 0.35))
    draw.ellipse(
        [
            cx - r_hole,
            cy - r_hole,
            cx + r_hole,
            cy + r_hole,
        ],
        fill=BG,
    )
    return img


def main() -> None:
    PUBLIC.mkdir(parents=True, exist_ok=True)

    images = [draw_pixora_icon(s) for s in (16, 32, 48)]
    images[1].save(PUBLIC / "favicon.ico", format="ICO")

    draw_pixora_icon(192).save(PUBLIC / "logo192.png", format="PNG")
    draw_pixora_icon(512).save(PUBLIC / "logo512.png", format="PNG")
    print("Wrote favicon.ico, logo192.png, logo512.png")


if __name__ == "__main__":
    main()
