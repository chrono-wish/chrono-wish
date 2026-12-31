"""Seven keepsakes (original objects), campfire and ship. No characters or sprites from the game."""
import math, sys
from PIL import Image
from scenes import Scene, W, H, BAYER, rgb, h2, hill
import eras

OUT = sys.argv[1]
INK = '#0c1024'
SRC = {}


class Obj:
    def __init__(self, w=34, h=40):
        self.w, self.h = w, h
        self.im = Image.new('RGBA', (w, h))
        self.p = self.im.load()

    def px(self, x, y, c):
        x, y = int(math.floor(x)), int(math.floor(y))
        if 0 <= x < self.w and 0 <= y < self.h:
            self.p[x, y] = rgb(c) + (255,)

    def rect(self, x, y, w, h, c):
        for j in range(h):
            for i in range(w):
                self.px(x + i, y + j, c)

    def oval(self, cx, cy, rx, ry, cols):
        """cols: light, mid, shadow."""
        for y in range(int(cy - ry), int(cy + ry) + 1):
            for x in range(int(cx - rx), int(cx + rx) + 1):
                u, v = (x - cx) / rx, (y - cy) / ry
                if u * u + v * v <= 1.02:
                    l = -u * .6 - v * .8
                    self.px(x, y, cols[0] if l > .38 else cols[1] if l > -.3 else cols[2])

    def line(self, x0, y0, x1, y1, w0, w1, cols):
        n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
        for k in range(n + 1):
            t = k / n
            x, y, w = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w0 + (w1 - w0) * t
            for i in range(max(1, round(w))):
                u = (i + .5) / max(1, round(w))
                self.px(x - w / 2 + i, y, cols[0] if u < .34 else cols[1] if u < .7 else cols[2])

    def save(self, name):
        src = self.im.copy()
        SRC[name] = src
        s = src.load()
        for y in range(self.h):
            for x in range(self.w):
                if s[x, y][3] == 0 and any(0 <= x + a < self.w and 0 <= y + b < self.h and s[x + a, y + b][3] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    self.p[x, y] = rgb(INK) + (255,)
        self.im.save(f'{OUT}/{name}.png', optimize=True)
        return self.im


def club():
    o = Obj()
    wood = ('#d99a5b', '#a8683a', '#6b3d28')
    o.line(8, 37, 16, 23, 4, 5, wood)
    o.line(16, 23, 24, 7, 7, 13, wood)
    o.oval(24.5, 7.5, 6.5, 5, wood)
    for x, y in ((18, 15), (26, 14), (22, 8), (28, 7), (21, 20)):
        o.rect(x, y, 3, 2, '#fff3d6')
        o.px(x + 2, y + 1, '#c9b48c')
    for k in range(5):
        o.line(10 - k * .3, 32 - k, 14 - k * .3, 34 - k, 2, 2, ('#fff0cf', '#e2c493', '#b38d5c'))
    for k in range(9):
        o.line(12 + k * .9, 33 + math.sin(k / 2) * 1.5, 13 + k * .9, 37 - k * .2, 2, 2, ('#f3d6a0', '#cf9f63', '#8f6238'))
    o.rect(20, 34, 3, 3, '#fff3d6')
    return o.save('obj-prehistory')


def scythe():
    o = Obj()
    o.line(27, 38, 21, 4, 2.4, 2.4, ('#8f7bb0', '#5c4a7d', '#372b52'))
    for k in range(60):
        t = k / 59
        a = -math.pi * (.42 + .55 * t)
        x, y = 21 + math.cos(a) * 19 - 3, 21 + math.sin(a) * 18
        th = 6.2 * (1 - t) ** .75 + .8
        for i in range(int(th * 2)):
            o.px(x, y + i / 2, '#f5fbff' if i / 2 > th - 1.6 else '#a9bdd2' if i / 2 > th * .4 else '#66789a')
    o.rect(18, 4, 7, 3, '#e8b84a')
    cat = ('#a99ad6', '#7566a8', '#463a72')
    o.oval(9.5, 33.5, 5.2, 5, cat)
    o.oval(9, 26, 4.8, 3.9, cat)
    for q in (-1, 1):
        for j in range(4):
            o.rect(int(9 + q * 3.2 - (4 - j) / 2 + .5), 20 + j, max(1, j), 1, cat[1])
    o.rect(6, 25, 2, 2, '#ffe27a')
    o.rect(10, 25, 2, 2, '#ffe27a')
    o.px(7, 26, INK)
    o.px(11, 26, INK)
    o.px(9, 28, '#f3b6c4')
    for k in range(12):
        o.rect(int(14 + math.sin(k / 3.4) * 3.6), 37 - k, 2, 1, cat[1])
    o.rect(6, 37, 3, 2, cat[0])
    o.rect(10, 37, 3, 2, cat[0])
    return o.save('obj-antiquity')


def cape():
    o = Obj()
    for j in range(24):
        o.rect(20, 13 + j, 2, 1, '#f6fcff')
        o.rect(22, 13 + j, 2, 1, '#94abc0')
    o.rect(13, 11, 18, 3, '#ffd25e')
    o.rect(13, 13, 18, 1, '#a86f2a')
    o.rect(20, 3, 4, 8, '#8a4038')
    for j in range(3, 11, 2):
        o.rect(20, j, 4, 1, '#c96a50')
    o.oval(21.5, 2.5, 2.4, 2, ('#fff0b0', '#ffd25e', '#c98f3a'))
    for j in range(25):
        x0, x1 = 14 - j * .42 + math.sin(j / 4) * 1.1, 23 - j * .1 + math.sin(j / 3.2) * 1.4
        for x in range(int(x0), int(x1) + 1):
            u = (x - x0) / (x1 - x0)
            f = math.sin(u * 9 + j * .12)
            o.px(x, 12 + j, '#6fc07a' if f > .5 else '#3f8f58' if f > -.45 else '#22593f')
        if j > 22:
            o.px(x0 + 3, 12 + j, '#22593f')
    o.oval(16, 13.5, 2.3, 2.3, ('#fff0b0', '#ffd25e', '#c98f3a'))
    o.rect(14, 36, 17, 3, '#4f7a35')
    o.rect(17, 35, 4, 1, '#8fae3e')
    o.rect(26, 35, 3, 1, '#8fae3e')
    return o.save('obj-medieval')


def pendant():
    o = Obj()
    for k in range(120):
        a = math.pi * 2 * k / 120
        x, y = 17 + math.sin(a) * 11 * (1 - .25 * max(0, math.cos(a + math.pi))), 13 - math.cos(a) * 11
        o.px(x, y, '#fff0b0' if k % 6 < 3 else '#d9982f')
        o.px(x, y + 1, '#d9982f' if k % 6 < 3 else '#8f5a22')
    o.oval(17, 30, 7.5, 8, ('#ffe48a', '#e8b84a', '#a86f2a'))
    for j in range(13):
        hw = 5 * math.sin(min(1, (j + 1.2) / 8) * math.pi / 2) if j < 8 else 5 * math.sqrt(max(0, 1 - ((j - 7) / 6.5) ** 2))
        for i in range(-int(hw), int(hw) + 1):
            l = -i / 6 - (j - 6) / 9
            o.px(17 + i, 24 + j, '#ffffff' if l > .75 else '#a9f3ff' if l > .3 else '#3fb4ee' if l > -.45 else '#1c62b8')
    o.rect(16, 21, 3, 3, '#fff0b0')
    for x, y in ((4, 27), (30, 33), (28, 22), (5, 36)):
        o.px(x, y, '#d4f8ff')
    return o.save('obj-present')


def katana():
    o = Obj()
    for k in range(50):
        t = k / 49
        x, y = 12 + 9 * t - 2.4 * math.sin(t * math.pi), 38 - 24 * t
        o.rect(int(x), int(y), 1, 1, '#ffffff')
        o.rect(int(x) + 1, int(y), 1, 1, '#c9d8e6')
        o.rect(int(x) + 2, int(y), 1, 1, '#7389a3')
    o.line(16, 13.5, 26, 16.5, 3, 3, ('#ffe48a', '#e8b84a', '#a86f2a'))
    for k in range(26):
        t = k / 25
        o.line(20.5 + 5 * t, 13 - 11 * t, 24.5 + 5 * t, 14 - 11 * t, 1, 1, ('#d6453c',) * 3 if k // 3 % 2 else ('#7f1f2c',) * 3)
    o.rect(25, 1, 5, 2, '#ffd25e')
    for k in range(19):
        y = 10 - k * .1 + math.sin(k / 2.3) * 1.9
        o.rect(int(20 - k), int(y), 1, 3, '#ffffff' if k % 6 < 4 else '#bccbe0')
    o.rect(20, 9, 4, 4, '#ffffff')
    o.rect(20, 12, 4, 1, '#bccbe0')
    for k in range(17):
        y = 17 + k * 1.05 + math.sin(k / 2) * 1
        o.rect(int(19 + k * .34), int(y), 3, 2, '#ff9a4a' if k % 6 < 4 else '#cf5f2a')
    o.oval(12.5, 38, 8, 2.4, ('#8f4a3c', '#66303a', '#43202b'))
    return o.save('obj-ruin')


def arm():
    o = Obj()
    cop, dk = ('#ffcf8a', '#cf8a45', '#80482a'), '#4d2c20'
    o.oval(17, 38, 13, 3, ('#8b8068', '#5f574a', '#3c3b39'))
    o.line(17, 38, 17, 26, 9, 8, ('#a9b8c8', '#6d7f94', '#43526a'))
    for y in (29, 32, 35):
        o.rect(13, y, 9, 1, '#2f3b50')
    o.oval(17, 26, 8, 2.6, cop)
    o.oval(17, 20.5, 8.5, 5.5, cop)
    o.line(9, 21, 3, 15, 5, 4, cop)
    o.oval(3.6, 13.6, 2.6, 2.6, cop)
    for x0, x1, x2, y1, y2 in ((12, 10, 11, 11, 6), (18, 18, 18, 9, 3), (24, 26, 25, 11, 6)):
        o.line(x0, 17, x1, y1, 5, 4.4, cop)
        o.oval(x1, y1, 2.6, 2.2, ('#e4eef6', '#8fa5ba', '#51647c'))
        o.line(x1, y1 - 2, x2, y2, 4, 3.4, cop)
        o.oval(x2, y2, 2, 1.6, cop)
    o.oval(17, 21, 3.2, 3.2, ('#e6ffd8', '#86e88a', '#3f9f5c'))
    for x in (11, 23):
        o.px(x, 22, dk)
    o.rect(29, 31, 1, 7, '#5fae52')
    o.oval(26.6, 31, 2.6, 1.6, ('#d3ff9a', '#8fd96a', '#4b9a4b'))
    o.oval(31, 29.4, 2.4, 1.7, ('#d3ff9a', '#8fd96a', '#4b9a4b'))
    return o.save('obj-future')


def helmet():
    o = Obj()
    o.line(29, 38, 26, 12, 3, 3, ('#d99a5b', '#a8683a', '#6b3d28'))
    o.rect(20, 7, 13, 6, '#8fa5ba')
    o.rect(20, 7, 13, 2, '#e4eef6')
    o.rect(20, 12, 13, 1, '#51647c')
    for y in range(17, 34):
        v = (y - 31) / 14
        hw = 11 * math.sqrt(max(0, 1 - v * v)) if y < 31 else 11
        for x in range(-int(hw), int(hw) + 1):
            l = -x / 13 - (y - 24) / 13
            o.px(13 + x, y, '#ffe9a8' if l > .85 else '#e6b950' if l > .1 else '#b07b32' if l > -.6 else '#74491f')
    o.rect(12, 16, 3, 17, '#c9563f')
    o.rect(12, 16, 1, 17, '#ff9a78')
    for x in (1, 21):
        o.oval(x + 2, 34, 3, 4.4, ('#ffe9a8', '#c98f3a', '#74491f'))
    for cx in (7.5, 18.5):
        for y in range(-6, 7):
            for x in range(-6, 7):
                d = math.hypot(x, y)
                if d < 5.7:
                    o.px(cx + x, 30 + y, '#7a4fae' if d > 4.2 else '#ffffff' if -3 < x + y < -1 else '#bdf3ff' if x + y < 1 else '#6cc6ea')
    o.rect(12, 29, 3, 2, '#7a4fae')
    return o.save('obj-end')


def ship():
    o = Obj(104, 46)
    hull = ('#fbfdff', '#b9c9da', '#64789a')
    for k in range(40):
        t = k / 39
        o.line(34 + 20 * t, 24, 20 + 32 * t - 14 * (1 - t), 24 - 21 * (1 - t), 2, 2, ('#ffd25e', '#d9982f', '#8f5a22'))
    for j in range(20):
        o.rect(int(12 + j * 1.5), 3 + j, int(9 + j * .95), 1, '#e8b84a' if j % 5 else '#a86f2a')
    o.oval(54, 26, 43, 9.5, hull)
    o.oval(66, 18, 14, 8, ('#e6fcff', '#7fd8f5', '#2f7fc0'))
    o.rect(52, 24, 30, 2, '#64789a')
    for j in range(15):
        o.rect(int(30 - j * .9), 29 + j, int(27 - j * 1.1), 1, '#ffd25e' if j < 2 else '#d9982f' if j % 5 else '#8f5a22')
    o.rect(16, 26, 60, 2, '#c9563f')
    o.oval(12, 25, 5, 6, ('#8fa5ba', '#5b6f8c', '#33435e'))
    for k in range(9):
        o.rect(8 - k, 22 + abs(k - 4) // 3, 1, 7 - abs(k - 4) // 2, '#ffffff' if k < 3 else '#8ff0ff' if k < 6 else '#3f9ff0')
    o.oval(93, 26, 5, 3, ('#ffe48a', '#e8b84a', '#a86f2a'))
    return o.save('ship')


def mini(name, tint, k=.16):
    """Half size, without the black outline and with a touch of the era's color."""
    src = SRC[name]
    w, h = src.width // 2, src.height // 2
    o, t = Image.new('RGBA', (w, h)), rgb(tint)
    p, q = o.load(), src.load()
    for y in range(h):
        for x in range(w):
            c = [q[2 * x + i, 2 * y + j] for i in (0, 1) for j in (0, 1)]
            c = [v for v in c if v[3]]
            if len(c) >= 2:
                c.sort(key=lambda v: sum(v[:3]))
                a, b = c[len(c) // 2], c[-1]
                m = [(a[i] * 2 + b[i]) / 3 for i in range(3)]
                p[x, y] = tuple(int(m[i] * (1 - k) + t[i] * k) for i in range(3)) + (255,)
    o.save(f'{OUT}/{name.replace("obj-", "mini-")}.png', optimize=True)
    return o


def mini_katana():
    """Planted katana with the white ribbon tied on: drawn by hand so it reads well when small."""
    o = Obj(17, 20)
    o.rect(4, 18, 9, 1, '#8a4a40')
    o.rect(3, 19, 11, 1, '#5a2a30')
    for y in range(8, 19):
        x = 8 - (y > 12) - (y > 16)
        o.px(x, y, '#ffffff')
        o.px(x + 1, y, '#94a9c0')
    o.rect(5, 7, 8, 1, '#ffd25e')
    for y in range(1, 7):
        o.px(8, y, '#e8564a' if y % 2 else '#8f2532')
        o.px(9, y, '#b5343c' if y % 2 else '#6d1a28')
    o.rect(8, 0, 2, 1, '#ffd25e')
    for x, y in ((8, 3), (9, 3), (10, 3), (11, 4), (12, 4), (13, 3), (14, 3), (15, 4), (16, 4)):
        o.px(x, y, '#ffffff')
        o.px(x, y + 1, '#c9d6ee' if x > 9 else '#ffffff')
    for x, y in ((10, 6), (11, 7), (12, 8), (13, 8), (14, 9)):
        o.px(x, y, '#dfe8f7')
    o.im.save(f'{OUT}/mini-ruin.png', optimize=True)
    return o.im


def cat():
    """Sleeping cat, seen from the side, for the edge of a window."""
    rows = ['....a...a.......', '...aab.aab......', '...aaaaaab.bbb..', '..aaaaaaabbbbbb.', '..akkakkabbbbbbb', '..aaapaaabbbbbbb', '...aaaaabbbbbbbc', '..cbbbcccccccccc', '.ccccccccccccc..']
    col = dict(a='#a99ad6', b='#7566a8', c='#51457f', k='#1b1836', p='#f3b6c4')
    o = Obj(16, 9)
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c != '.':
                o.px(x, y, col[c])
    o.im.save(f'{OUT}/cat.png', optimize=True)
    return o.im


def nu():
    """Abstract Nu: a blue dome, a green tuft and two dark eyes set far apart. Three gestures."""
    fw, fh = 60, 38
    im = Image.new('RGBA', (fw * 3, fh))
    for f in range(3):
        up = (0, 0, -1)[f]
        q = Image.new('RGBA', (fw, fh))
        P = lambda x, y, c: 0 <= x < fw and 0 <= y < fh and q.putpixel((int(x), int(y)), rgb(c) + (255,))
        for dx, ln in ((-7, 6), (-4, 9), (0, 10), (4, 9), (7, 6)):
            for t in range(ln):
                for i in range(2 if t < ln * .65 else 1):
                    P(30 + dx * (.45 + t / ln * .75) + i, 12 + up - t, '#b6e06a' if i == 0 and t > 2 else '#5fa845')
        for y in range(8, fh):
            for x in range(4, 57):
                u, v = (x - 30) / 24, min(0, y - up - 34) / 24
                if abs(u) ** 2.3 + abs(v) ** 2.3 <= 1:
                    l = math.hypot(u + .32, v + .42) + (.05 if (x + y) % 2 else 0)
                    P(x, y, '#6fa4f0' if l < .62 else '#4a78d0' if l < 1.12 else '#34569f')
        for cx in (17, 43):
            if f == 2:
                for i in range(-3, 4):
                    for j in (0, 1):
                        P(cx + i, 21 + up + abs(i) // 2 + j, '#10182c')
            else:
                k = -3 if f == 1 else 0
                for j in range(4):
                    for i in range(4):
                        if not (i in (0, 3) and j in (0, 3)):
                            P(cx + i + k - (2 if cx < 30 else 1), 19 + j, '#10182c')
        r = q.copy()
        for y in range(fh):
            for x in range(fw):
                if not q.getpixel((x, y))[3] and any(0 <= x + a < fw and 0 <= y + b < fh and q.getpixel((x + a, y + b))[3] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    r.putpixel((x, y), rgb('#0a1024') + (255,))
        im.paste(r, (f * fw, 0))
    im.save(f'{OUT}/nu.png', optimize=True)


def campfire(ims):
    s = eras.e7()
    g0 = hill(560)
    s.glow(560, g0 - 6, 54, '#ff9d3d', .3)

    def put(im, cx, base):
        for y in range(im.height):
            for x in range(im.width):
                c = im.getpixel((x, y))
                if c[3]:
                    s.px(cx - im.width // 2 + x, base - im.height + y, c[:3])
    for cx, k, dy in ((512, 2, 3), (535, 3, 3), (585, 4, 3), (608, 6, 3)):
        put(ims[k], cx, hill(cx) + dy)
    for a, b in ((-1, 1), (1, -1)):
        for i in range(-7, 8):
            s.rect(560 + i, g0 + 3 + int(i * .22 * a), 1, 2, '#8a5238' if i % 4 else '#4d2c25')
    for y in range(17):
        t = y / 17
        hw = 5.4 * math.sin((1 - t) ** .8 * math.pi * .62) * (1 - t * .3) + math.sin(y * 1.3) * .7
        for x in range(-int(hw), int(hw) + 1):
            u = abs(x) / max(1, hw)
            s.px(560 + x + math.sin(y / 3) * 1.2, g0 + 2 - y, '#fff6c8' if u < .3 and t < .45 else '#ffd25e' if u < .62 and t < .7 else '#ff8a3a' if u < .88 else '#d9452e')
    for k in range(12):
        s.px(560 + (h2(k, 1, 3) - .5) * 26, g0 - 18 - h2(k, 2, 3) * 34, '#ffcf6a' if k % 2 else '#ff8a3a')
    for cx, k, dy in ((522, 0, 25), (558, 1, 28), (596, 5, 25)):
        put(ims[k], cx, hill(cx) + dy)
    im = s.im.quantize(160, dither=Image.Dither.NONE).convert('RGB').crop((0, 104, W, H))
    p, ink = im.load(), rgb('#10182c')
    for y in range(16):
        for x in range(W):
            if (BAYER[y % 4][x % 4] + .5) / 16 > y / 16:
                p[x, y] = ink
    im.quantize(160, dither=Image.Dither.NONE).save(f'{OUT}/band-end.png', optimize=True)


if __name__ == '__main__':
    for f in (club, scythe, cape, pendant, katana, arm, helmet, ship):
        f()
    N = ['prehistory', 'antiquity', 'medieval', 'present', 'ruin', 'future', 'end']
    ims = [mini('obj-' + n, t) for n, t in zip(N, ('#7a3f35', '#6f95bd', '#5d7f52', '#2a5560', '#5a2028', '#57503f', '#2b3a5c'))]
    ims[4] = mini_katana()
    n, g = mini('ship', '#6b6350', .3), cat()
    nu()
    campfire(ims)
    sh = Image.new('RGB', (1500, 700), '#2f5f78')
    for i, im in enumerate(ims):
        q = im.resize((136, 160), 0)
        sh.paste(q, (8 + i * 150, 8), q)
    q = n.resize((416, 184), 0); sh.paste(q, (1070, 8), q)
    q = g.resize((128, 72), 0); sh.paste(q, (1200, 230), q)
    sh.paste(Image.open(f'{OUT}/band-end.png').convert('RGB').crop((390, 0, 730, 136)).resize((1020, 408), 0), (8, 200))
    sh.save(f'{OUT}/_obj.png')
