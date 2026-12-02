#!/usr/bin/env python3
"""Generate the dashboard app icons (apple-touch-icon + PWA icon)."""
from PIL import Image, ImageDraw

GREEN_TOP = (22, 101, 62)
GREEN_BOTTOM = (9, 46, 30)
LIME = (183, 228, 106)
WHITE = (245, 250, 245)


def rounded(draw, box, radius, fill):
    draw.rounded_rectangle(box, radius=radius, fill=fill)


def make(size: int, path: str):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # vertical gradient background
    for y in range(size):
        t = y / max(size - 1, 1)
        c = tuple(int(GREEN_TOP[i] + (GREEN_BOTTOM[i] - GREEN_TOP[i]) * t) for i in range(3))
        draw.line([(0, y), (size, y)], fill=c + (255,))

    # rounded mask
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 0.23), fill=255)
    img.putalpha(mask)
    draw = ImageDraw.Draw(img)

    # 2x2 dashboard tiles
    pad = int(size * 0.20)
    gap = int(size * 0.055)
    tile = (size - pad * 2 - gap) // 2
    r = max(3, int(size * 0.035))
    for i in range(2):
        for j in range(2):
            x = pad + j * (tile + gap)
            y = pad + i * (tile + gap)
            color = LIME if (i == 0 and j == 1) else WHITE
            alpha = 255 if color == LIME else 200
            rounded(draw, [x, y, x + tile, y + tile], r, color + (alpha,))

    # small bars inside the bottom-right tile (a "chart" hint)
    x0 = pad + (tile + gap)
    y0 = pad + (tile + gap)
    bar_w = max(2, int(tile * 0.14))
    for k, h in enumerate((0.34, 0.56, 0.78)):
        bx = x0 + int(tile * (0.17 + k * 0.24))
        by = y0 + int(tile * (0.82 - h * 0.60))
        rounded(draw, [bx, by, bx + bar_w, y0 + int(tile * 0.82)], max(1, bar_w // 2), GREEN_TOP + (255,))

    img.save(path, "PNG")
    print("wrote", path, img.size)


if __name__ == "__main__":
    make(180, "icon-180.png")
    make(512, "icon-512.png")
    make(32, "icon-32.png")
