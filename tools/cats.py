"""Makes the card's three bongo cats out of the pictures of https://bongo.cat.

    python tools/cats.py <folder with the pictures>

The pictures are the ones in github.com/Externalizable/bongo.cat, under images/: cat, mouth, paw-left,
paw-right, bongo, marimba and tambourine. The cat is StrayRogue's drawing, and the bongos were
DitzyFlama's idea. What this makes goes to public/cats, which is kept out of git.

Each cat becomes one picture of eight frames side by side, cut out with a white edge as the card's
other stickers are, with its shadow. A frame's number is 1 if the paw on the left is down, plus 2 if the paw on the
right is, plus 4 if the mouth is open.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from scipy.ndimage import label

WIDE, HIGH = 800, 450
EDGE = 9
PAPER = (255, 250, 240, 255)
CATS = {"drums": "bongo", "tune": "marimba", "shaker": "tambourine"}
OUT = Path(__file__).parent.parent / "public" / "cats"

folder = Path(sys.argv[1])


def picture(name, column=0):
    """One frame of a picture. The site keeps the black cat on the top row, the frames side by side."""
    whole = Image.open(folder / f"{name}.png").convert("RGBA")
    return whole.crop((column * WIDE, 0, (column + 1) * WIDE, HIGH))


# The edge of the table the cat sits behind, which the drawing leaves open.
def table(x):
    return 209 + 0.24 * (x - 682)


def body(left_paw):
    """The cat's outline, closed along the table, and filled with white."""
    lines = picture("cat")
    # The paw on the left is part of the outline, up or down, so it is drawn in to close the shape.
    walls = Image.alpha_composite(lines, picture("paw-right", left_paw)).getchannel("A").point(lambda a: 255 if a > 90 else 0)
    pen = ImageDraw.Draw(walls)
    pen.line([(340, table(340)), (690, table(690))], fill=255, width=7)
    # What cannot be reached from outside is the inside.
    ImageDraw.floodfill(walls, (0, 0), 128)
    inside = walls.point(lambda v: 0 if v == 128 else 255)

    made = Image.new("RGBA", (WIDE, HIGH))
    made.paste((255, 255, 255, 255), mask=inside.filter(ImageFilter.MinFilter(3)))
    # The table's edge runs a little past the cat on both sides.
    ruler = Image.new("L", (WIDE * 4, HIGH * 4))
    ImageDraw.Draw(ruler).line([(326 * 4, table(326) * 4), (700 * 4, table(700) * 4)], fill=255, width=26)
    made.paste((0, 0, 0, 255), mask=ruler.resize((WIDE, HIGH), Image.LANCZOS))
    return Image.alpha_composite(made, lines)


def mouth(open_wide):
    """The mouth. Open, it is only a dot in the drawing, so a larger one with a tongue is drawn in its
    place: it has to be seen to sing."""
    drawn = picture("mouth", 1 if open_wide else 0)
    if not open_wide:
        return drawn
    left, top, right, _ = drawn.getbbox()
    middle, wide, high = (left + right) / 2, 26, 29
    big = Image.new("RGBA", (WIDE * 4, HIGH * 4))
    oval = [4 * v for v in (middle - wide / 2, top - 3, middle + wide / 2, top - 3 + high)]
    ImageDraw.Draw(big).ellipse(oval, fill=(20, 12, 12, 255))
    inside = big.getchannel("A")
    tongue = Image.new("L", big.size)
    ImageDraw.Draw(tongue).ellipse([4 * v for v in (middle - 10, top + 12, middle + 10, top + 34)], fill=255)
    big.paste((255, 138, 152, 255), mask=ImageChops.multiply(tongue, inside))
    return big.resize((WIDE, HIGH), Image.LANCZOS)


def shaded(art):
    """The cut-out with its shadow under it. The page would have to work a shadow out again at every
    movement of the cat; in the picture it costs nothing."""
    shape = ImageChops.offset(art.getchannel("A"), 0, 7).filter(ImageFilter.GaussianBlur(4)).point(lambda a: a * 3 // 10)
    under = Image.new("RGBA", (WIDE, HIGH))
    under.paste((70, 12, 9, 255), mask=shape)
    under.putalpha(shape)
    return Image.alpha_composite(under, art)


def cut_out(art):
    """The art on a white edge: its own shape, grown."""
    shape = art.getchannel("A").point(lambda a: 255 if a > 60 else 0)
    big = shape.resize((WIDE * 2, HIGH * 2), Image.LANCZOS)
    grown = np.asarray(big.filter(ImageFilter.GaussianBlur(EDGE))) > 14
    # Nobody cuts out a hole that small, so the paper stays in it.
    holes, count = label(~grown)
    for hole in range(1, count + 1):
        if (holes == hole).sum() < 1600:
            grown[holes == hole] = True
    grown = Image.fromarray(grown.astype(np.uint8) * 255)
    paper = Image.new("RGBA", (WIDE, HIGH))
    paper.paste(PAPER, mask=grown.resize((WIDE, HIGH), Image.LANCZOS))
    return Image.alpha_composite(paper, art)


OUT.mkdir(parents=True, exist_ok=True)
for name, instrument in CATS.items():
    frames = []
    for frame in range(8):
        art = body(frame & 1)
        art.alpha_composite(mouth(frame >> 2 & 1))
        art.alpha_composite(picture(instrument))
        # The paws are named from the cat's side: its right one is on our left.
        art.alpha_composite(picture("paw-right", frame & 1))
        art.alpha_composite(picture("paw-left", frame >> 1 & 1))
        frames.append(shaded(cut_out(art)))
    # Every frame is cropped alike, to the room that all of them together need.
    room = frames[0].getchannel("A")
    for frame in frames[1:]:
        room = ImageChops.lighter(room, frame.getchannel("A"))
    left, top, right, bottom = room.getbbox()
    wide, high = right - left, bottom - top
    strip = Image.new("RGBA", (wide * 8, high))
    for at, frame in enumerate(frames):
        strip.paste(frame.crop((left, top, right, bottom)), (at * wide, 0))
    strip.save(OUT / f"{name}.webp", quality=84, method=6)
    print(f"{name}: {wide} x {high} a frame, {(OUT / f'{name}.webp').stat().st_size // 1024} KB")
