#!/usr/bin/env python3
"""Generate the Aviary PWA icon set: a cute generic bird in the app's palette."""
import os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "public", "icons")

# Palette lifted from src/lib/theme.ts (light "Aviary" theme) and BirdArt.tsx
BRAND_TOP = (60, 92, 70)      # #3C5C46  lighter forest green
BRAND_BOT = (44, 70, 54)      # #2C4636  deeper forest green
CREAM = (251, 250, 247)       # #FBFAF7  theme bg
CREAM_BODY = (240, 234, 222)  # warm off-white so head/body separate
TAIL = (226, 219, 203)
WING = (175, 196, 168)
WING_LINE = (147, 172, 140)
AMBER = (232, 164, 77)        # #E8A44D  BirdArt beak
AMBER_DARK = (201, 137, 56)
EYE = (32, 32, 28)            # #20201C

SS = 4            # supersample factor
SPACE = 1000      # design coordinate space


def bird_layer():
    """Draw the bird on a transparent layer, cropped tight to its artwork."""
    n = SPACE * SS
    img = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    s = lambda v: v * SS
    poly = lambda pts: [(s(x), s(y)) for x, y in pts]
    box = lambda cx, cy, rx, ry: [s(cx - rx), s(cy - ry), s(cx + rx), s(cy + ry)]
    circ = lambda cx, cy, r: box(cx, cy, r, r)

    def rotated(fn, center, angle):
        """Draw on a scratch layer and rotate it about a design-space point."""
        lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
        fn(ImageDraw.Draw(lay))
        img.alpha_composite(lay.rotate(angle, resample=Image.BICUBIC,
                                       center=(s(center[0]), s(center[1]))))

    # tail — three feathers fanned out from where they meet the body
    for angle, shade in ((20, TAIL), (4, (234, 228, 213)), (-14, TAIL)):
        rotated(lambda dd, sh=shade: dd.ellipse(box(175, 550, 150, 46), fill=sh),
                (310, 560), angle)

    # legs, drawn first so they emerge from under the body
    for lx, fx in ((410, 408), (520, 522)):
        d.line([(s(lx), s(780)), (s(fx), s(888))], fill=AMBER_DARK, width=s(22))
        d.line([(s(fx - 40), s(893)), (s(fx + 40), s(893))],
               fill=AMBER_DARK, width=s(20))

    # body
    d.ellipse(box(460, 600, 270, 240), fill=CREAM_BODY)

    # wing — a tilted teardrop tapering to a tip at the back
    def wing(dd):
        dd.ellipse(box(470, 600, 150, 100), fill=WING)
        dd.polygon(poly([(330, 560), (255, 645), (400, 665)]), fill=WING)
        dd.arc(box(470, 630, 112, 72), start=190, end=350,
               fill=WING_LINE, width=s(9))
        dd.arc(box(475, 652, 78, 52), start=195, end=345,
               fill=WING_LINE, width=s(8))
    rotated(wing, (470, 600), -14)

    # crest tuft, behind the head so it reads as feathers sticking up
    for cx, cy, r in ((650, 195, 45), (710, 170, 42), (768, 198, 36)):
        d.ellipse(circ(cx, cy, r), fill=CREAM)

    # head
    d.ellipse(circ(700, 385, 205), fill=CREAM)

    # beak
    d.polygon(poly([(878, 358), (1000, 400), (876, 442)]), fill=AMBER)
    d.polygon(poly([(878, 400), (1000, 400), (876, 442)]), fill=AMBER_DARK)

    # cheek blush
    blush = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(blush).ellipse(circ(668, 452, 36), fill=AMBER + (70,))
    img.alpha_composite(blush)

    # eye
    d.ellipse(circ(748, 352, 37), fill=EYE)
    d.ellipse(circ(761, 339, 14), fill=(255, 255, 255))

    return img.crop(img.getbbox())


def background(size):
    """Vertical brand-green gradient, fully opaque edge to edge."""
    bg = Image.new("RGB", (1, size))
    px = bg.load()
    for y in range(size):
        f = y / max(1, size - 1)
        px[0, y] = tuple(round(a + (b - a) * f) for a, b in zip(BRAND_TOP, BRAND_BOT))
    return bg.resize((size, size), Image.NEAREST)


def compose(size, coverage, opaque_rgb=False):
    """Place the bird, scaled to `coverage` of the canvas, on the brand backdrop."""
    canvas = background(size).convert("RGBA")
    art = BIRD
    scale = (size * coverage) / max(art.width, art.height)
    w, h = max(1, round(art.width * scale)), max(1, round(art.height * scale))
    art = art.resize((w, h), Image.LANCZOS)
    canvas.alpha_composite(art, ((size - w) // 2, (size - h) // 2))
    return canvas.convert("RGB") if opaque_rgb else canvas


BIRD = bird_layer()
os.makedirs(OUT, exist_ok=True)

# manifest icons: bird at 74% of the canvas
compose(192, 0.74).save(f"{OUT}/icon-192.png", optimize=True)
compose(512, 0.74).save(f"{OUT}/icon-512.png", optimize=True)
# maskable: everything important inside the inner 80% safe zone, so 56% coverage
compose(512, 0.56).save(f"{OUT}/icon-maskable-512.png", optimize=True)
# apple-touch-icon: opaque RGB (no alpha channel), square corners — iOS masks it
compose(180, 0.70, opaque_rgb=True).save(f"{OUT}/apple-touch-icon.png", optimize=True)

for f in sorted(os.listdir(OUT)):
    im = Image.open(f"{OUT}/{f}")
    print(f"{f:28} {im.size[0]}x{im.size[1]}  mode={im.mode}  "
          f"{os.path.getsize(f'{OUT}/{f}')} bytes")
