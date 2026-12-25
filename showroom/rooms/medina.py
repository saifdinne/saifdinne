"""The traditional rooms, in the manner of the médina and Sidi Bou Saïd."""
from kit import *

pi = math.pi


def balcon():
    x0, x1, y0, y1, h = -2.6, 2.6, -1.35, 1.5, 3.0
    floor(x0, x1, y0, y1)
    door = arch_points(-.5, .62, 1.75, .62)
    wall('y', y0, 1, x0, x1, h + .5, [door, rect_points(1.05, 2.0, 1.0, 2.25)])
    wall('x', x0, 1, y0, y1, h + .5, [arch_points(.25, .5, 1.75, .55, .95)])
    # Open side: low wall and blue railing towards the sea; the right end is a low wall too
    wall('y', y1, -1, x0, x1, .42, thick=.16, group='mur2'); wall('x', x1, -1, y0, y1, .42, thick=.16, group='mur2')
    box(x0, x1 + .2, y1 - .03, y1 + .19, .42, .46, 'marble', .006); box(x1 - .03, x1 + .19, y0, y1 - .03, .42, .46, 'marble', .006)
    def rail(a, b):
        a, b = Vector((*a, 0)), Vector((*b, 0)); L = (b - a).length; n = round(L / .13); d = (b - a) / n
        for z in (.52, 1.02): tube([tuple(a + Vector((0, 0, z))), tuple(b + Vector((0, 0, z)))], .013, 'blue')
        for i in range(n + 1): q = a + d * i; tube([(q.x, q.y, .46), (q.x, q.y, 1.02)], .008 if i % 6 else .02, 'blue')
        e = d.normalized()
        for i in range(n):
            q = a + d * (i + .5)
            for s in (1, -1):
                tube([(q.x + e.x * .05 * (1 - t / 15) * math.cos(t * .62), q.y + e.y * .05 * (1 - t / 15) * math.cos(t * .62), .77 + s * (.09 + .09 * (1 - t / 15) * math.sin(t * .62))) for t in range(14)], .0045, 'blue')
    rail((x0, y1 + .08), (x1 + .08, y1 + .08)); rail((x1 + .08, y1 + .08), (x1 + .08, y0))
    # Pergola: whitewashed posts, blue beams and a reed screen
    for x in (x0 + .12, x1 + .02): box(x - .09, x + .09, y1 - .01, y1 + .17, .46, 2.62, 'lime', .01)
    box(x0 - .1, x1 + .3, y1 + .02, y1 + .14, 2.62, 2.76, 'blue', .008)
    for k in range(9): x = x0 + .15 + k * .62; box(x - .035, x + .035, y0, y1 + .4, 2.76, 2.87, 'blue', .006)
    for k in range(64):
        if k % 9 != 8: cyl((x0 + 2.6, y0 + .03 + k * .046, 2.885), .012, x1 - x0 + .4, 'straw', 'x', 8)
    studded_door('y', y0 - .06, 1, -.5, .62, 2.37); frame('y', y0 + .02, 1, door, .11, .03, M('marble'))
    box(1.05, 2.0, y0 - .16, y0 - .13, 1.0, 2.25, 'black', 0); grille('y', y0, 1, 1.05, 2.0, 1.0, 2.25, .16)
    lattice('x', x0 - .1, -.3, .8, .95, 2.32, .09, 'blue', w=.02)
    # Tiled bench would hide the floor, so a light table and two chairs
    tx, ty = 1.35, .55
    cyl((tx, ty, .72), .33, .025, 'marble', n=60); lathe([(.2, 0), (.19, .02), (.025, .05), (.025, .66), (.14, .705)], 'blue', (tx, ty, 0)); tea_tray(tx, ty, .735)
    lathe([(.05, 0), (.075, .03), (.08, .05), (.076, .05), (.06, .02), (.001, .01)], 'glaze yellow', (tx + .2, ty - .15, .735))
    for cx, cy, r in ((tx - .72, ty + .12, -pi / 2 - .15), (tx + .62, ty - .42, 2.2)):
        R = Matrix.Rotation(r, 3, 'Z'); W = lambda a, b, z: tuple((R @ Vector((a, b, z))) + Vector((cx, cy, 0)))
        cyl((cx, cy, .45), .2, .025, 'straw')
        for a, b in ((-.16, -.14), (.16, -.14), (-.15, .15), (.15, .15)): tube([W(a, b, .44), W(a * 1.2, b * 1.2, 0)], .012, 'blue')
        tube([W(-.17, -.15, .44), W(-.19, -.22, .8), W(0, -.26, .98), W(.19, -.22, .8), W(.17, -.15, .44)], .012, 'blue')
        for a in (-.08, 0, .08): tube([W(a, -.17, .45), W(a * 1.1, -.24, .93)], .007, 'blue')
        cushion(W(0, 0, .49), .36, .36, .08, 'linen', (pi / 2, 0, r))
    # Pots, jasmine, bougainvillea
    orange_tree(-2.15, 1.05, 0, .85); pot(2.25, -1.0, .2, .32, 'glaze blue')
    leaves(blob((2.25, -1.0, .75), (.3, .3, .42), 1100), .08, 'leaf', narrow=.5); [ball(p, .014, 'jasmine') for p in blob((2.25, -1.0, .78), (.32, .32, .44), 60, 4)]
    pot(-1.5, -1.08, .16, .27, 'terracotta'); leaves(blob((-1.5, -1.08, .45), (.22, .22, .2), 500, 3), .07, 'leaf'); [ball(p, .02, 'bract') for p in blob((-1.5, -1.08, .47), (.22, .22, .2), 26, 4)]
    bougainvillea([(x0 + .1, -1.2, .2), (x0 + .1, -1.18, 1.6), (x0 + .16, -1.1, 2.6), (x0 + .6, -1.1, 2.85), (x0 + 1.5, -1.05, 2.9)], (.16, .14, .16), 3000)
    lantern(1.5, -.6, 2.05, 2.8, .95)
    # Beyond: white houses stepping down, the gulf, and a twin-peaked mountain in the manner of Boukornine
    rng = np.random.default_rng(8)
    for k in range(80):
        bx, by = rng.uniform(-30, 34), rng.uniform(6, 34); w, d, t = rng.uniform(2.5, 5), rng.uniform(2.5, 4.5), rng.uniform(2.4, 4.4)
        base = -4.2 - by * .24
        box(bx - w / 2, bx + w / 2, by - d / 2, by + d / 2, base - 8, base + t, 'house', .03)
        box(bx - w / 2 - .03, bx + w / 2 + .03, by - d / 2 - .03, by - d / 2 + .12, base + t, base + t + .35, 'house', 0)
        if rng.random() < .28: ball((bx, by, base + t), min(w, d) * .34, 'house')
        for q in range(2):
            wx = bx + (q - .5) * w * .45; box(wx - .28, wx + .28, by - d / 2 - .03, by - d / 2, base + t - 1.9, base + t - .95, 'blue', 0)
        if rng.random() < .3: leaves(blob((bx + w * .7, by - d * .6, base + t * .6), (1.1, 1.1, 1.5), 500, k), .4, 'leaf', seed=k)
    mesh([(-9000, -15000, -20), (9000, -15000, -20), (9000, 15000, -20), (-9000, 15000, -20)], [(0, 1, 2, 3)], 'sea')
    xs = np.linspace(-2600, 2600, 160)
    e = 330 * np.exp(-((xs - 500) / 260) ** 2) + 285 * np.exp(-((xs - 1000) / 240) ** 2) + 70 * np.exp(-((xs - 700) / 900) ** 2) + 60 * np.exp(-((xs + 1500) / 700) ** 2) + 9 * np.sin(xs / 37) + 6 * np.sin(xs / 17)
    v = [(x, 3300, -20) for x in xs] + [(x, 3300, -20 + max(0, a)) for x, a in zip(xs, e)]
    mesh(v, [(i, i + 1, i + 161, i + 160) for i in range(159)], 'hill')
    world((.10, .27, .70), (.62, .77, .93), 1.1, ((.92, .96, 1), 1.25)); sun((.42, -.50, -.62), 2.7)
    return dict(cam=(-.35, -.35, 1.55), yaw=1.1, pitch=-.2, title='Balcon', second='Muret', heights=[.42, 1.2, 3.5], exposure=.8)


ROOMS = [balcon]
