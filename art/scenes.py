"""Original pixel art scenes: the same place and the same tree in five eras."""
import math, random, sys
from PIL import Image

W, H, TX = 960, 240, 560
OUT = sys.argv[1]
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def h2(x, y, s=0):
    n = (x * 374761393 + y * 668265263 + s * 982451653) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535


def noise1(x, step, seed):
    i = math.floor(x / step)
    t = x / step - i
    t = t * t * (3 - 2 * t)
    return h2(i, 7, seed) * (1 - t) + h2(i + 1, 7, seed) * t


def far(x):
    peak = max(0, 58 - abs(x - 745) * 0.62)
    return int(168 - noise1(x, 60, 1) * 22 - noise1(x, 17, 2) * 9 - noise1(x, 5, 3) * 3 - peak)


def mid(x):
    return int(184 - noise1(x, 90, 4) * 16 - noise1(x, 23, 5) * 5)


def hill(x):
    return int(208 - 24 * math.exp(-((x - TX) / 95) ** 2) - noise1(x, 70, 6) * 6)


class Scene:
    def __init__(self):
        self.im = Image.new('RGB', (W, H))
        self.p = self.im.load()

    def px(self, x, y, c):
        x, y = int(x), int(y)
        if 0 <= x < W and 0 <= y < H:
            self.p[x, y] = rgb(c) if isinstance(c, str) else c

    def rect(self, x, y, w, h, c):
        for j in range(h):
            for i in range(w):
                self.px(x + i, y + j, c)

    def sky(self, cols, bottom=190):
        n = len(cols) - 1
        for y in range(H):
            t = min(0.9999, (y / bottom) ** 1.25) * n
            i, f = int(t), t - int(t)
            f = min(1, max(0, (f - .25) * 2))
            for x in range(W):
                self.p[x, y] = rgb(cols[i + 1] if f > (BAYER[y % 4][x % 4] + .5) / 16 else cols[i])

    def stars(self, n, seed, cols, maxy=120):
        r = random.Random(seed)
        for _ in range(n):
            x, y, c = r.randrange(W), int(r.random() ** 1.4 * maxy), r.choice(cols)
            self.px(x, y, c)
            if r.random() < .09:
                for d in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    self.px(x + d[0], y + d[1], cols[-1])

    def cloud(self, cx, cy, w, light, dark, seed):
        r = random.Random(seed)
        for k in range(5):
            bx, bw = cx + r.randint(-w // 2, w // 2), r.randint(w // 3, w)
            y = cy + k * 2
            for i in range(bw):
                self.px(bx - bw // 2 + i, y, light if k < 3 else dark)
                self.px(bx - bw // 2 + i, y + 1, light if k < 2 else dark)

    def ridge(self, fn, base, lit, shade, snow=None):
        for x in range(W):
            t, slope = fn(x), fn(x + 9) - fn(x - 9)
            reach = min(26, max(0, -slope) * 4) + 3
            for y in range(t, H):
                d = y - t
                c = base if d > 16 or (d > 7 and (x + y) % 2) else shade
                if (1 - d / reach) > (BAYER[y % 4][x % 4] + .5) / 16:
                    c = lit
                if snow and y - t < 5 + 7 * noise1(x, 6, 12) and t < 160:
                    c = snow
                self.px(x, y, c)

    def ground(self, cols, tuft, seed=0):
        top, a, b, deep = cols
        for x in range(W):
            t = hill(x)
            for y in range(t, H):
                d = y - t
                v = h2(x // 3, y // 2, seed)
                c = top if d < 3 else (a if d < 13 + 4 * noise1(x, 9, 8) else b)
                if d >= 3 and v > .88:
                    c = top if d < 12 else a
                if y > 228 and (BAYER[y % 4][x % 4] / 16) < (y - 228) / 10:
                    c = deep
                self.px(x, y, c)
            if tuft and h2(x, 1, seed) > .6:
                self.px(x, t - 1, tuft)
                if h2(x, 2, seed) > .7:
                    self.px(x, t - 2, tuft)

    def limb(self, x, y, ang, ln, th, c, depth, seed, tips):
        """Recursive branch: c = (light, mid, shadow)."""
        for s in range(int(ln)):
            ang += (h2(int(x), int(y), seed) - .5) * .16
            x += math.cos(ang)
            y += math.sin(ang)
            w = max(1, round(th * (1 - .45 * s / ln)))
            for i in range(w):
                self.px(x - w / 2 + i, y, c[0] if i < w * .3 else c[1] if i < w * .7 else c[2])
        if depth == 0:
            tips.append((x, y))
            return
        for k, da in enumerate((-.55, .5) if depth < 3 else (-.75, -.1, .7)):
            self.limb(x, y, ang + da + (h2(depth, k, seed) - .5) * .3, ln * .72, th * .56, c, depth - 1, seed + k * 13 + 1, tips)

    def trunk(self, c, seed=3, depth=3, ln=27, th=13):
        tips, by = [], hill(TX) + 4
        for i in range(-13, 14):
            for j in range(int(9 * (1 - abs(i) / 14) ** 1.6)):
                self.px(TX + i, by - j, c[0] if i < -4 else c[1] if i < 4 else c[2])
        self.limb(TX, by, -math.pi / 2, ln, th, c, depth, seed, tips)
        return tips

    def leaves(self, blobs, cols, seed=0):
        """Tree crown lit from the upper left; cols from dark to light."""
        n = len(cols)
        for bx, by, r in sorted(blobs, key=lambda b: -b[1]):
            for y in range(int(by - r), int(by + r) + 1):
                for x in range(int(bx - r * 1.2), int(bx + r * 1.2) + 1):
                    dx, dy = (x - bx) / (r * 1.2), (y - by) / r
                    d = dx * dx + dy * dy
                    if d > .8 + .3 * h2(x // 2, y // 2, seed):
                        continue
                    l = .52 - dx * .3 - dy * .5 + (h2(x // 2, y // 2, seed + 5) - .5) * .42
                    self.px(x, y, cols[max(0, min(n - 1, int(l * n)))])

    def glow(self, x, y, r, c, k=.5):
        cr = rgb(c)
        for j in range(-r, r + 1):
            for i in range(-r, r + 1):
                d = math.hypot(i, j) / r
                X, Y = int(x + i), int(y + j)
                if d < 1 and 0 <= X < W and 0 <= Y < H and (1 - d) > (BAYER[Y % 4][X % 4] + 1) / 17:
                    self.p[X, Y] = tuple(int(a + (b - a) * k) for a, b in zip(self.p[X, Y], cr))

    def lantern(self, x, y):
        x, y = int(x), int(y)
        self.glow(x, y + 2, 8, '#ffb13d', .4)
        self.px(x, y - 2, '#5b3420')
        self.rect(x - 1, y - 1, 3, 1, '#8a3b22')
        self.rect(x - 2, y, 5, 4, '#ff9d2e')
        self.rect(x - 1, y, 2, 4, '#fff0b0')
        self.rect(x - 1, y + 4, 3, 1, '#8a3b22')

    def save(self, name):
        self.im.quantize(128, dither=Image.Dither.NONE).save(f'{OUT}/{name}.png', optimize=True)


CROWN = [(0, -84, 23), (-28, -72, 21), (29, -70, 21), (-49, -54, 16), (50, -52, 16), (-15, -58, 20), (17, -56, 20), (0, -99, 15), (-36, -89, 13), (36, -88, 13)]


def crown(k=1.0):
    g = hill(TX)
    return [(TX + x * k, g + y * k, r * k) for x, y, r in CROWN]


def fern(s, x, y, size, cols):
    for k in range(9):
        a = -math.pi * (.06 + .11 * k)
        fx, fy, vy = x, y, 0
        for i in range(size):
            fx += math.cos(a)
            fy += math.sin(a) + vy
            vy += 1.5 / size
            c = cols[1] if k < 5 else cols[0]
            s.px(fx, fy, c)
            if i % 2 and i > 2:
                s.px(fx, fy + 1, cols[0])
                s.px(fx, fy + 2, cols[0])


def prehistory():
    s = Scene()
    s.sky(['#3b1f3f', '#6b2b48', '#a33f42', '#d9663b', '#f59b45', '#ffd07a'])
    s.stars(50, 5, ['#c98a86', '#8d4f62'], 50)
    for i in range(46):
        s.cloud(745 + i * 1.6 + math.sin(i / 3) * 4, 98 - i * 2, 12 + i // 2, '#7d3b4c', '#5a2b45', i)
    s.ridge(far, '#7c3546', '#a5484a', '#672c43')
    for y in range(far(745) - 2, 172):
        x = 745 + int(math.sin(y / 5) * 3)
        s.rect(x, y, 3, 1, '#ffd35a' if y % 3 else '#ff7a2f')
    s.glow(745, far(745), 24, '#ff8a3a', .5)
    s.ridge(mid, '#35463c', '#4d5e3f', '#2c3b3b')
    r = random.Random(4)
    for _ in range(60):
        x = r.randrange(W)
        fern(s, x, mid(x) + 2, r.randint(7, 12), ('#26382f', '#3f5a38'))
    s.ground(('#8fae3e', '#4f7a35', '#33542f', '#1d3a30'), '#8fae3e', 1)
    for x, y in ((420, 62), (447, 50), (392, 47)):
        for i in range(8):
            s.px(x + i, y - (i if i < 4 else 7 - i) // 2, '#3b1f3f')
            s.px(x - i, y - (i if i < 4 else 7 - i) // 2, '#3b1f3f')
        s.rect(x - 1, y, 4, 2, '#3b1f3f')
    # young tree: thin trunk and a crown of fronds
    g = hill(TX)
    for j in range(48):
        x = TX + math.sin(j / 16) * 3
        s.rect(int(x) - 2, g + 2 - j, 2, 1, '#a8693f')
        s.rect(int(x), g + 2 - j, 3, 1, '#6d3d31' if j % 4 else '#4f2a2b')
    fern(s, TX, g - 46, 34, ('#2f6b35', '#6aa83c'))
    fern(s, TX, g - 48, 24, ('#4f8c37', '#a9cf4d'))
    for _ in range(34):
        x = r.randrange(W)
        if abs(x - TX) > 14:
            fern(s, x, hill(x) + 3, r.randint(9, 17), ('#2f5a32', '#79a63f'))
    s.save('prehistory')


def ice():
    s = Scene()
    s.sky(['#111b3d', '#1b2f5c', '#27508a', '#3f7fb0', '#7db9d3', '#cbe8ee'])
    s.stars(260, 8, ['#dff4ff', '#8fb8df', '#5b86ba'], 130)
    for x in range(W):
        for band, (yy, col) in enumerate(((44, '#4fd0b0'), (62, '#57a8d8'))):
            y0 = yy + math.sin(x / 47 + band) * 12 + math.sin(x / 19) * 4
            ln = 18 + 12 * noise1(x, 9, 30 + band)
            for j in range(int(ln)):
                if (1 - j / ln) * .62 > (BAYER[int(y0 - j) % 4][x % 4] + 1) / 17:
                    s.px(x, y0 - j, col)
    s.ridge(far, '#4b78a4', '#8db9d2', '#416a98', '#f1fbff')
    s.ridge(mid, '#7ba9c6', '#b8dbe6', '#6c9abb')
    r = random.Random(2)
    for _ in range(46):
        x = r.randrange(W)
        y, hh = mid(x) + 3, r.randint(10, 19)
        for j in range(hh):
            w = 1 + (j % 5 + j // 3)
            s.rect(x - w // 2, y - hh + j, w, 1, '#e8f7fb' if j % 5 < 2 else '#3d6a8c')
    s.ground(('#f6fdff', '#cfe8f1', '#9cc6dc', '#1d3a30'), None, 2)
    for x, k in ((452, 17), (466, 11), (676, 21), (693, 13), (330, 14), (820, 18)):
        g = hill(x) + 3
        for j in range(k):
            w = max(1, round((k - j) * .34))
            s.rect(x - w, g - j, w, 1, '#d4fbff')
            s.rect(x, g - j, w, 1, '#58b3d6')
    tips = s.trunk(('#a9bccb', '#6b7d98', '#46567a'), depth=4, ln=25, th=12)
    for x, y in tips:
        s.rect(int(x) - 2, int(y) - 1, 4, 2, '#f6fdff')
        s.px(x - 1, y + 1, '#a8d8ea')
        s.px(x + 1, y + 2, '#d4fbff')
    for _ in range(420):
        s.px(r.randrange(W), r.randrange(H - 20), '#f6fdff')
    s.save('ice')


def castle(s, x, y, a, b, win):
    for dx, w, hh in ((-22, 9, 30), (-13, 26, 20), (13, 9, 34), (-4, 9, 42)):
        s.rect(x + dx, y - hh, w, hh + 12, a)
        s.rect(x + dx + w - 3, y - hh, 3, hh + 12, b)
        for i in range(0, w, 3):
            s.rect(x + dx + i, y - hh - 2, 2, 2, a)
    for dx, hh in ((13, 34), (-4, 42)):
        for j in range(11):
            s.rect(x + dx + 4 - j // 2, y - hh - 13 + j, 1 + j // 2 * 2, 1, b)
    for dx, dy in ((-18, 22), (0, 32), (17, 25), (-7, 10), (6, 10)):
        s.rect(x + dx, y - dy, 2, 3, win)


def medieval():
    s = Scene()
    s.sky(['#24425a', '#356a72', '#6b9a7c', '#c0b872', '#f0c868', '#ffe6a0'])
    for i, (x, y) in enumerate(((120, 60), (300, 88), (455, 44), (690, 72), (860, 50))):
        s.cloud(x, y, 58, '#f3d79a', '#c7ab7d', i + 60)
    s.ridge(far, '#5d8578', '#8aa87c', '#4e776f')
    castle(s, 690, 158, '#6d7f7a', '#4d6466', '#ffdf83')
    s.ridge(mid, '#3f6b4b', '#6a8f4c', '#355d49')
    r = random.Random(12)
    for _ in range(90):
        x = r.randrange(W)
        k = r.randint(5, 9)
        s.leaves([(x, mid(x) - k + 3, k)], ['#234a3d', '#2f5d42', '#4a7a45', '#7b9c4c'], x)
    s.ground(('#a8bf4a', '#5f8f3e', '#3d6b3a', '#1d3a30'), '#c3cf5c', 3)
    s.trunk(('#a8703f', '#74482f', '#4a2d2a'))
    s.leaves(crown(.94), ['#1d4033', '#2a5a39', '#437a3c', '#6f9f40', '#aabf4c', '#dcd56b'], 4)
    for x in list(range(390, 505, 9)) + list(range(625, 760, 9)):
        g = hill(x)
        s.rect(x, g - 7, 2, 9, '#8a5a38')
        s.rect(x, g - 5, 9, 1, '#a8703f')
        s.rect(x, g - 2, 9, 1, '#74482f')
    s.save('medieval')


def tent(s, x, c1, c2, w=34, hh=20):
    g = hill(x) + 4
    for j in range(hh):
        half = w // 2
        for i in range(-half, half):
            s.px(x + i, g - j, (c1 if (i + 100) // 5 % 2 else c2) if abs(i) > 5 or j > 13 else '#ffd97a')
    for j in range(15):
        half = int((w // 2 + 4) * (1 - j / 15) ** .8)
        for i in range(-half, half + 1):
            s.px(x + i, g - hh - j, c1 if int((i + half) / max(1, half) * 3) % 2 else c2)
    s.rect(x, g - hh - 22, 1, 8, '#e9dfc4')
    s.rect(x + 1, g - hh - 22, 6, 3, '#ffc94d')
    s.glow(x, g - 6, 20, '#ffb13d', .3)


def present():
    s = Scene()
    s.sky(['#0e1b33', '#152a4a', '#1f4264', '#2f6680', '#5a9a96', '#f0b873'])
    s.stars(420, 21, ['#fff6d8', '#a9cbe0', '#5f88a8'], 140)
    for j in range(-13, 14):
        for i in range(-13, 14):
            if i * i + j * j < 165 and (i + 6) ** 2 + (j + 4) ** 2 > 130:
                s.px(738 + i, 46 + j, '#fff0bf')
    s.ridge(far, '#26506a', '#3b7182', '#1f4560')
    s.ridge(mid, '#1f4a50', '#2f6358', '#1a4049')
    r = random.Random(33)
    for _ in range(26):
        x = r.choice([r.randrange(20, 470), r.randrange(650, 940)])
        y = mid(x) + 1
        s.rect(x, y - 7, 11, 9, '#17353f')
        for j in range(5):
            s.rect(x - 1 + j, y - 8 - j, 13 - 2 * j, 1, '#7d3f3a')
        s.rect(x + 3, y - 4, 2, 3, '#ffd064')
        s.rect(x + 7, y - 4, 2, 3, '#ffd064')
    s.ground(('#5f9a55', '#35704f', '#22534a', '#1d3a30'), '#7db35f', 5)
    for x, a, b in ((690, '#d9503f', '#f4e6c6'), (748, '#2f86a8', '#f4e6c6'), (806, '#e0913a', '#f4e6c6'), (410, '#2f86a8', '#f4e6c6'), (352, '#d9503f', '#f4e6c6')):
        tent(s, x, a, b)
    s.trunk(('#8d5b43', '#5d3a38', '#38262f'))
    s.leaves(crown(1.04), ['#0f3038', '#174640', '#236049', '#3a7f50', '#69a558', '#a3c866'], 7)
    for x0, x1 in ((410, 520), (600, 690)):
        for x in range(x0, x1):
            t = (x - x0) / (x1 - x0)
            y = hill(x) - 34 + int(24 * (t - t * t))
            s.px(x, y, '#38262f')
            if (x - x0) % 9 == 4:
                c = ('#d9503f', '#ffc94d', '#6cc3d8')[(x // 9) % 3]
                s.rect(x - 1, y + 1, 4, 2, c)
                s.rect(x, y + 3, 2, 1, c)
    g = hill(TX)
    for x, y in ((-46, -44), (-28, -66), (-8, -50), (16, -78), (30, -52), (49, -42), (-12, -92)):
        s.lantern(TX + x, g + y)
    for dx, c in ((-34, '#d9503f'), (-26, '#2f86a8'), (28, '#e0913a')):
        g = hill(TX + dx)
        s.rect(TX + dx, g - 8, 4, 6, c)
        s.rect(TX + dx, g - 11, 4, 3, '#f2c79c')
        s.rect(TX + dx, g - 12, 4, 2, '#4a2d2a')
        s.rect(TX + dx, g - 2, 1, 3, '#1b2433')
        s.rect(TX + dx + 3, g - 2, 1, 3, '#1b2433')
    s.save('present')


def future():
    s = Scene()
    s.sky(['#1d2229', '#2e3438', '#4a4b46', '#726651', '#a3835a', '#c9a56c'])
    for i in range(16):
        s.cloud(i * 64 + 10, 34 + (i * 37) % 62, 72, '#45484a', '#34393d', i + 90)
    s.ridge(far, '#4c4a47', '#5d5850', '#3f4041')
    r = random.Random(77)
    for x in range(12, W, 27):
        if 505 < x < 610:
            continue
        w, hh, y = r.randint(10, 21), r.randint(24, 78), 194
        for i in range(w):
            cut = int(h2(i // 3, x, 3) * 15)
            for j in range(cut, hh):
                s.px(x + i, y - hh + j, '#2f3336' if i > w * .6 else '#3e4142')
        for wy in range(y - hh + 18, y - 14, 7):
            for wx in range(x + 2, x + w - 2, 4):
                if h2(wx, wy, 5) > .3:
                    s.rect(wx, wy, 2, 3, '#1d2229')
    s.ridge(mid, '#33383a', '#474a47', '#2b3134')
    s.ground(('#7a7059', '#574f45', '#3c3b39', '#1d3a30'), None, 6)
    for x in range(0, W, 13):
        if abs(x - TX) > 24 and h2(x, 3, 8) > .35:
            g = hill(x)
            s.rect(x, g - 2, r.randint(3, 8), 4, '#2b3134')
            s.rect(x + 1, g - 3, 3, 1, '#8b8068')
    tips = s.trunk(('#7d7467', '#514b48', '#2f2f33'), depth=3)
    # sprouts: the hope that it returns
    for x, y in tips[::3] + [(TX - 5, hill(TX) - 24)]:
        s.glow(x, y, 11, '#8fe08a', .32)
        s.rect(int(x) - 2, int(y) - 1, 2, 2, '#6cc46a')
        s.rect(int(x) + 1, int(y) - 2, 2, 2, '#b5f08f')
        s.px(x, y, '#4b8f4f')
    for x, y in tips[1::9]:
        s.lantern(x, y + 2)
    s.save('future')


SCENES = dict(p=prehistory, i=ice, m=medieval, n=present, f=future)
if __name__ == '__main__':
    SCENES[sys.argv[2]]()
