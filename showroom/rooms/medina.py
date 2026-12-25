"""The traditional rooms, in the manner of the médina and Sidi Bou Saïd."""
from kit import *

pi = math.pi


def patio():
    x0, x1, y0, y1, h = -3.4, 3.4, -2.8, 3.2, 4.2
    g = y1 + 1.7                                        # gallery behind the arcade
    floor(x0, x1, y0, g)
    # Arcade: three horseshoe arches on marble columns
    cs = (-2.2, 0, 2.2)
    holes = [arch_points(c, .93, 2.18, 1.0, 0) for c in cs]
    top = 3.75
    solid = [(x0, 0)]
    for c in cs: solid += arch_points(c, .93, 2.18, 1.0, 0)[::-1]
    solid += [(x1, 0), (x1, top), (x0, top)]
    stand(plate(solid, [], .28, M('lime')), 'y', y1, -1, .28)
    for c in cs: tube([(u, y1 - .005, z) for u, z in arch_points(c, .96, 2.18, 1.04, 1.95)], .02, 'marble', smooth=False)
    for c in (-3.3, -1.1, 1.1, 3.3): box(c - .21, c + .21, y1 - .035, y1 + .315, 1.87, 1.95, 'marble', .01); box(c - .2, c + .2, y1 - .025, y1 + .305, 0, .1, 'marble', .01)
    box(x0, x1, y1 - .06, y1 + .34, top, top + .1, 'lime', .01)
    for k in range(24): box(x0 + .05 + k * .285, x0 + .2 + k * .285, y1 - .1, y1, top - .08, top, mat('tuile', (.03, .16, .075), .2, coat=.5), .01)
    box(x0, x1, y1 + .28, g, 3.45, 3.55, 'ceiling', 0)
    for k in range(16): cyl((x0 + .2 + k * .43, (y1 + .28 + g) / 2, 3.42), .05, g - y1 - .28, 'woodh', 'y')
    wall('y', g, -1, x0, x1, 3.45, [arch_points(0, .62, 1.8, .62), rect_points(-2.6, -1.8, 1.1, 2.2), rect_points(1.8, 2.6, 1.1, 2.2)], group='mur2')
    studded_door('y', g + .05, -1, 0, .62, 2.42); frame('y', g - .02, -1, arch_points(0, .62, 1.8, .62), .11, .03, M('marble'))
    for a in (-2.6, 1.8): box(a, a + .8, g + .12, g + .15, 1.1, 2.2, 'black', 0); grille('y', g, -1, a, a + .8, 1.1, 2.2, .14)
    # Side and rear walls
    wall('x', x0, 1, y0, g, h, [arch_points(.2, .4, 1.55, .4, .62)]); wall('x', x1, -1, y0, g, h)
    wall('y', y0, 1, x0, x1, h, [arch_points(-1.5, .5, 1.7, .5)]); studded_door('y', y0 - .05, 1, -1.5, .5, 2.2)
    for a, b, c, d in [(x0 - .22, x0 + .05, y0, g), (x1 - .05, x1 + .22, y0, g), (x0, x1, y0 - .22, y0 + .05)]: box(a, b, c, d, h, h + .07, 'terracotta', .01)
    # Wall fountain in a niche on the left
    box(x0 - .19, x0 - .17, -.3, .7, .6, 2.1, 'glaze blue', 0)
    lathe([(.3, 0), (.36, .05), (.40, .5), (.44, .56), (.44, .6), (.38, .6), (.36, .5), (.001, .45)], 'marble', (x0 + .32, .2, 0)); cyl((x0 + .32, .2, .53), .37, .01, mat('eau', (.03, .12, .13), .03, coat=1))
    tube([(x0 - .16, .2, 1.05), (x0 + .02, .2, 1.07), (x0 + .08, .2, 1.0)], .016, 'brass'); tube([(x0 + .08, .2, 1.0), (x0 + .11, .2, .8), (x0 + .12, .2, .54)], .006, glass())
    # Central basin
    bx, by = .55, 1.45
    loft([(0, 0, 0, .62, .62, 2), (0, 0, .30, .62, .62, 2), (0, 0, .32, .67, .67, 2), (0, 0, .37, .67, .67, 2), (0, 0, .37, .55, .55, 2), (0, 0, .12, .52, .52, 2)], 'marble', (bx, by, 0), n=8)
    cyl((bx, by, .31), .54, .01, mat('eau', (.03, .12, .13), .03, coat=1), n=8)
    lathe([(.12, 0), (.07, .1), (.06, .45), (.09, .52), (.30, .62), (.33, .68), (.31, .68), (.26, .64), (.001, .6)], 'marble', (bx, by, .2))
    # Planting
    orange_tree(-1.55, 2.35, 0, 1.15); orange_tree(2.45, 2.3, 0, 1.0); tall_plant(-2.85, 2.5, 0, 1.1)
    bougainvillea([(x1 - .12, -.9, .1), (x1 - .12, -.7, 1.4), (x1 - .16, -.3, 2.6), (x1 - .22, .5, 3.4), (x1 - .25, 1.5, 3.9)], (.11, .42, .3), 5200)
    pot(x1 - .3, -.95, .27, .4)
    for k, (px, py, r, c) in enumerate([(-2.95, 1.5, .17, 'terracotta'), (-2.6, 1.75, .13, 'glaze green'), (2.95, 1.25, .16, 'glaze blue'), (2.9, .75, .13, 'terracotta'), (-3.0, -.95, .2, 'terracotta')]):
        pot(px, py, r, r * 1.7, c); leaves(blob((px, py, r * 2.6), (r * 1.3, r * 1.3, r * 1.1), 420, k), .07, 'leaf', narrow=.5, seed=k)
        for p in blob((px, py, r * 2.7), (r * 1.3, r * 1.3, r * 1.1), 26, k + 9): ball(p, .013, 'jasmine' if k % 2 else 'bract')
    jar(-2.95, -1.7, 0, 1.5); jar(-2.5, -2.2, 0, 1.15)
    # Low table with tea in the shade
    cyl((-1.0, .62, .42), .36, .03, 'olive', n=60); lathe([(.16, 0), (.05, .06), (.05, .34), (.13, .405)], 'wood', (-1.0, .62, 0)); tea_tray(-1.0, .62, .435)
    for px, py in ((-1.7, .75), (-.5, 1.15)):
        cyl((px, py, .42), .18, .03, 'straw')
        for b in range(4): c = b * pi / 2 + .6; tube([(px + .13 * math.cos(c), py + .13 * math.sin(c), .41), (px + .18 * math.cos(c), py + .18 * math.sin(c), 0)], .014, 'blue')
    for c in cs: lantern(c, y1 + .95, 2.35, 3.45, .85)
    world((.10, .27, .68), (.55, .72, .92), 1.15, ((.90, .95, 1), 1.0)); sun((.52, .42, -.72), 2.9)
    return dict(cam=(.0, -1.25, 1.55), yaw=0., title='Jardin et patio', second='Galerie', heights=[1.1, 1.6, 4.2], exposure=.8)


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


ROOMS = [patio, balcon]
