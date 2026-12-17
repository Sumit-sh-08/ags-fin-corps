#!/usr/bin/env python3
"""Regenerate favicon / app-icon assets from the AGS Fin Corp tree logo.

Run from the project root:  python3 scripts/make-favicons.py
Requires Pillow (pip install pillow).
"""

from __future__ import annotations

import base64
import io
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "assets" / "img"
SOURCE = IMG / "logo-mark.png"

CREAM = (247, 243, 233, 255)
RADIUS_RATIO = 0.22


def load_logo() -> Image.Image:
    logo = Image.open(SOURCE).convert("RGBA")
    bbox = logo.getbbox()
    if bbox:
        logo = logo.crop(bbox)
    return logo


def cream_tile(size: int, rounded: bool = True) -> Image.Image:
    if rounded:
        tile = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        draw = ImageDraw.Draw(tile)
        draw.rounded_rectangle(
            (0, 0, size - 1, size - 1),
            radius=round(size * RADIUS_RATIO),
            fill=CREAM,
        )
        return tile
    return Image.new("RGBA", (size, size), CREAM)


def compose(logo: Image.Image, size: int, coverage: float, rounded: bool = True) -> Image.Image:
    tile = cream_tile(size, rounded=rounded)
    box = round(size * coverage)
    w, h = logo.size
    scale = min(box / w, box / h)
    nw, nh = max(1, round(w * scale)), max(1, round(h * scale))
    mark = logo.resize((nw, nh), Image.LANCZOS)
    tile.alpha_composite(mark, ((size - nw) // 2, (size - nh) // 2))
    return tile


def main() -> None:
    logo = load_logo()

    # Browser tab icons (rounded cream tile so the green tree stays visible
    # on both light and dark tab bars).
    for size in (16, 32, 48):
        compose(logo, size, 0.84).save(IMG / f"favicon-{size}.png", optimize=True)

    # Multi-resolution favicon.ico (16 / 32 / 48).
    compose(logo, 48, 0.84).save(
        IMG / "favicon.ico",
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48)],
    )

    # iOS home-screen icon: full square, no transparency.
    compose(logo, 180, 0.78, rounded=False).save(
        IMG / "apple-touch-icon.png", optimize=True
    )

    # PWA / maskable icons: full-bleed cream, logo inside the 80% safe zone.
    compose(logo, 192, 0.62, rounded=False).save(IMG / "icon-192.png", optimize=True)
    compose(logo, 512, 0.62, rounded=False).save(IMG / "icon-512.png", optimize=True)

    # Vector entry point that embeds the real logo, so browsers that prefer
    # SVG favicons also show the tree mark.
    png = io.BytesIO()
    compose(logo, 128, 0.84).save(png, format="PNG", optimize=True)
    payload = base64.b64encode(png.getvalue()).decode("ascii")
    (IMG / "favicon.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" '
        'role="img" aria-label="AGS Fin Corp">\n'
        f'  <image width="256" height="256" href="data:image/png;base64,{payload}"/>\n'
        "</svg>\n",
        encoding="utf-8",
    )

    print("Favicon assets regenerated from", SOURCE.relative_to(ROOT))


if __name__ == "__main__":
    main()
