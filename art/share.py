"""Share image for each language and the site icon. Usage: python share.py (after npm install)."""
import io
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
import glob, os

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, '..', 'node_modules', '@fontsource')
INK, CREAM, GOLD = '#10182c', '#fff6dc', '#ffd25e'


def load_font(path, size):
    f, b = TTFont(path), io.BytesIO()
    f.flavor = None
    f.save(b)
    return ImageFont.truetype(io.BytesIO(b.getvalue()), size)


class Text:
    """Draws with several font files: each letter uses the first one that has it."""
    def __init__(self, pattern, size):
        self.parts = [(set(TTFont(r).getBestCmap()), load_font(r, size)) for r in sorted(glob.glob(os.path.join(FONTS, pattern)))]

    def font_for(self, c):
        return next(f for has, f in self.parts if ord(c) in has)

    def width(self, s):
        return sum(self.font_for(c).getlength(c) for c in s)

    def draw(self, d, x, y, s, color, border=0):
        for step in ([1, 0] if border else [0]):
            cx = x
            for c in s:
                f = self.font_for(c)
                if step:
                    for dx, dy in ((0, border), (border, 0), (-border, 0), (0, -border)):
                        d.text((cx + dx, y + dy), c, font=f, fill=INK, anchor='ls')
                else:
                    d.text((cx, y), c, font=f, fill=color, anchor='ls')
                cx += f.getlength(c)


LATIN, JAPANESE = 'jersey-15/files/jersey-15-latin-400-normal.woff2', 'dotgothic16/files/dotgothic16-*-400-normal*.woff2'
TEXTS = {
    'es': (LATIN, 108, 97, ('Chrono Trigger', 'merece volver'), '¿Qué futuro eliges?', 40),
    'en': (LATIN, 104, 94, ('Chrono Trigger', 'deserves to return'), 'Which future do you choose?', 40),
    'ja': (JAPANESE, 64, 82, ('クロノ・トリガーに、', 'もう一度会いたい'), 'どの未来を選ぶ？', 32),
}
open_image = lambda n: Image.open(os.path.join(HERE, n + '.png')).convert('RGBA')
enlarge = lambda im, k: im.resize((im.width * k, im.height * k), Image.NEAREST)

portal = open_image('portal').crop((0, 0, 112, 128))
background = enlarge(open_image('present'), 3)
for lang, (font_file, size, leading, lines, button, size2) in TEXTS.items():
    im = Image.new('RGBA', (1200, 630), '#0e1b33')
    im.paste(background, (-808, -90), background)
    p = enlarge(portal, 3)
    im.paste(p, (704, 102), p)
    d = ImageDraw.Draw(im)
    t = Text(font_file, size)
    for i, (s, color) in enumerate(zip(lines, (CREAM, GOLD))):
        t.draw(d, 56, 118 + leading * i, s, color, 5)
    b = Text(font_file, size2)
    w = int(b.width(button)) + 48
    d.rectangle((56, 278, 64 + w, 345), fill=GOLD)
    d.rectangle((60, 274, 60 + w, 277), fill='#fff0b0')
    d.rectangle((60, 346, 60 + w, 349), fill='#a86f2a')
    b.draw(d, 84, 325, button, INK)
    im.convert('RGB').quantize(200, dither=Image.Dither.NONE).save(os.path.join(HERE, f'share-{lang}.png'), optimize=True)

icon = Image.new('RGBA', (128, 128), INK)
icon.paste(portal, (8, 0), portal)
icon.save(os.path.join(HERE, 'icon.png'), optimize=True)
enlarge(icon, 2).crop((38, 38, 218, 218)).save(os.path.join(HERE, 'icon-180.png'), optimize=True)
