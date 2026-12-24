"""The traditional model of each room, in the manner of the médina and Sidi Bou Saïd."""
from kit import *

pi = math.pi


def window(axis, pos, face, u0, u1, z0, z1, out=.2, light=60, screen=None, bars=True, shutters=False):
    """A daylit opening: soft light from outside, frame, glazing, and either a bellied grille or a wooden screen."""
    um, zm = (u0 + u1) / 2, (z0 + z1) / 2
    P = (lambda d, u, z: (u, pos + face * d, z)) if axis == 'y' else (lambda d, u, z: (pos + face * d, u, z))
    area(P(-out - .25, um, zm + .1), P(2, um, zm - .5), u1 - u0, z1 - z0, light, (.92, .96, 1))
    t = .045
    stand(plate(rect_points(u0, u1, z0, z1), [rect_points(u0 + t, um - t / 2, z0 + t, z1 - t), rect_points(um + t / 2, u1 - t, z0 + t, z1 - t)], .04, M('blue')), axis, pos - face * out * .55, face, .04)
    if screen: lattice(axis, pos - face * .05, u0, u1, z0, z1, screen, 'wood', w=.013)
    elif bars: grille(axis, pos - face * (out + .01), -face, u0, u1, z0, z1)
    a, b = P(-out, u0 - .02, z0 - .03), P(.03, u1 + .02, z0)
    box(*sorted((a[0], b[0])), *sorted((a[1], b[1])), z0 - .03, z0, 'marble')
    if shutters:
        for s, u in ((-1, u0), (1, u1)):
            w = (u1 - u0) / 2
            c, d = P(.0, u, z0), P(.035, u + s * w, z1)
            box(*sorted((c[0], d[0])), *sorted((c[1], d[1])), z0, z1, 'blue')
            for k in range(12):
                z = z0 + .06 + (z1 - z0 - .12) * k / 11
                c, d = P(.03, u + s * .05, z), P(.05, u + s * (w - .05), z)
                box(*sorted((c[0], d[0])), *sorted((c[1], d[1])), z - .012, z + .012, 'blue')


def beams(x0, x1, y0, y1, z, n, along='x'):
    """A painted ceiling on round beams."""
    box(x0 - .1, x1 + .1, y0 - .1, y1 + .1, z, z + .1, 'ceiling', 0)
    for i in range(n):
        t = (i + .5) / n
        if along == 'x': cyl(((x0 + x1) / 2, y0 + (y1 - y0) * t, z - .03), .055, x1 - x0, 'woodh', 'x')
        else: cyl((x0 + (x1 - x0) * t, (y0 + y1) / 2, z - .03), .055, y1 - y0, 'woodh', 'y')


def carved_door(axis, pos, face, u0, u1, z0, z1, m='wood', knob='brass'):
    """A cupboard door with an arched panel."""
    c, w = (u0 + u1) / 2, (u1 - u0) / 2 - .012
    stand(plate(rect_points(u0 + .012, u1 - .012, z0 + .012, z1 - .012), [arch_points(c, w * .72, z1 - .06 - w * .72, w * .72, z0 + .07)], .022, M(m)), axis, pos + face * .022, face, .022)
    stand(plate(rect_points(u0 + .012, u1 - .012, z0 + .012, z1 - .012), [], .01, M(m)), axis, pos + face * .006, face, .01)
    P = (lambda u, z, d: (u, pos + face * d, z)) if axis == 'y' else (lambda u, z, d: (pos + face * d, u, z))
    ball(P(u1 - .035, (z0 + z1) / 2, .035), .012, knob)
    r = w * .42; zc = z0 + .07 + (z1 - z0) * .36
    for k in range(4):                                  # an eight-pointed star in relief
        a = k * pi / 4
        tube([P(c - r * math.cos(a), zc - r * math.sin(a), .012), P(c + r * math.cos(a), zc + r * math.sin(a), .012)], .004, m)


def toilet(x, y, rot):
    loft([(0, -.30, 0, .11, .19, 2.6), (0, -.30, .12, .105, .18, 2.6), (0, -.34, .26, .15, .23, 2.4), (0, -.36, .36, .18, .25, 2.2), (0, -.36, .40, .185, .255, 2.2)], 'ceramic', (x, y, 0), rot)
    loft([(0, -.36, .402, .185, .255, 2.2), (0, -.36, .425, .188, .258, 2.2), (0, -.36, .437, .178, .245, 2.2)], 'ceramic', (x, y, 0), rot)
    loft([(0, -.09, .36, .18, .085, 6), (0, -.09, .74, .19, .09, 6), (0, -.09, .745, .2, .1, 6), (0, -.09, .775, .2, .1, 6), (0, -.09, .782, .19, .09, 6)], 'ceramic', (x, y, 0), rot)
    q = Matrix.Rotation(rot, 3, 'Z') @ Vector((0, -.09, .785)); cyl((x + q.x, y + q.y, .785), .02, .012, 'chrome')


def bidet(x, y, rot):
    loft([(0, -.28, 0, .10, .17, 2.6), (0, -.28, .12, .10, .16, 2.6), (0, -.30, .28, .16, .24, 2.3), (0, -.31, .38, .18, .27, 2.2), (0, -.31, .40, .18, .27, 2.2),
          (0, -.31, .398, .15, .235, 2.2), (0, -.31, .33, .12, .19, 2.1), (0, -.31, .29, .05, .08, 2)], 'ceramic', (x, y, 0), rot)
    q = Matrix.Rotation(rot, 3, 'Z')
    p = [q @ Vector(v) for v in [(0, -.09, .39), (0, -.09, .5), (0, -.12, .52), (0, -.2, .5)]]
    tube([(x + v.x, y + v.y, v.z) for v in p], .012, 'brass')


def salle_de_bain():
    x0, x1, y0, y1, h = -1.75, 1.75, -1.45, 1.6, 2.9
    sx0, sx1, sy0, sy1 = .42, 1.62, 1.8, 2.75
    floor(x0, x1, y0, sy1)
    arch = arch_points(1.02, .46, 1.72, .53)
    wall('y', y1, -1, x0, x1, h, [arch], through=(1.02, .46, 1.72, .53))
    wall('x', x0, 1, y0, y1, h, [rect_points(-.05, .85, 1.45, 2.4)])
    wall('x', x1, -1, y0, y1, h)
    wall('y', y0, 1, x0, x1, h, [arch_points(-.55, .44, 1.62, .44)])
    for w in [('y', sy1, -1, sx0, sx1), ('x', sx0, 1, sy0, sy1), ('x', sx1, -1, sy0, sy1)]: wall(*w, h, group='mur2')
    box(x0 - .2, x1 + .2, y0 - .2, sy1 + .2, h, h + .1, 'ceiling', 0)
    frame('y', y1 - .018, -1, arch, .05, .02, M('marble'))
    window('x', x0, 1, -.05, .85, 1.45, 2.4, light=75, screen=.075)
    studded_door('y', y0 - .05, 1, -.55, .44, 2.06)
    # Washstand: masonry, marble and carved doors
    vx0, vx1, vy = -1.62, .02, 1.06
    box(vx0, vx1, vy + .04, y1, .1, .80, 'lime', .01); box(vx0 + .03, vx1 - .03, vy + .1, y1, 0, .1, 'black', 0)
    box(vx0 - .03, vx1 + .03, vy, y1 + .0, .80, .845, 'marble', .008)
    n = 4
    for i in range(n): carved_door('y', vy + .04, -1, vx0 + .05 + i * (vx1 - vx0 - .1) / n, vx0 + .05 + (i + 1) * (vx1 - vx0 - .1) / n, .14, .77)
    cx = -.8
    loft([(0, 0, 0, .14, .11, 2), (0, 0, .03, .19, .15, 2), (0, 0, .10, .25, .19, 2), (0, 0, .15, .275, .205, 2), (0, 0, .155, .268, .198, 2), (0, 0, .15, .26, .19, 2), (0, 0, .09, .22, .16, 2), (0, 0, .035, .1, .08, 2)], 'ceramic', (cx, 1.31, .845))
    tap(cx, 1.55, .845, .17, .29)
    m = arch_points(cx, .31, 1.72, .36, 1.17)
    mirror('y', y1 - .012, -1, m); frame('y', y1 - .02, -1, m, .05, .03, M('wood')); frame('y', y1 - .03, -1, m, .012, .03, M('brass'))
    for s in (-1, 1):                                   # wall lamps
        sx = cx + s * .56
        box(sx - .03, sx + .03, y1 - .02, y1, 1.62, 1.78, 'brass')
        tube([(sx, y1 - .02, 1.66), (sx, y1 - .1, 1.64), (sx, y1 - .11, 1.7)], .007, 'brass')
        lathe([(.028, 0), (.05, .05), (.052, .11), (.035, .16), (.033, .16), (.049, .11), (.047, .05), (.02, .005)], mat('opal', (1, .82, .6), .5, emit=3.2), (sx, y1 - .11, 1.7))
    # Things on the washstand
    lathe([(.035, 0), (.05, .05), (.045, .12), (.02, .16), (.022, .19), (.016, .19), (.001, .1)], 'glaze green', (-1.42, 1.4, .845))
    leaves([(-1.42 + dx, 1.4 + dy, .845 + z) for dx, dy, z in np.random.default_rng(2).normal(0, 1, (70, 3)) * [.05, .05, .06] + [0, 0, .3]], .07, 'olive leaf', narrow=.3)
    box(-.35, -.16, 1.22, 1.36, .845, .855, 'olive'); box(-.31, -.2, 1.25, 1.33, .855, .885, mat('savon', (.36, .37, .12), .6), .008)
    for k in range(3): box(-.36, -.08, 1.38, 1.56, .847 + k * .055, .897 + k * .055, ['white cloth', 'blue cloth', 'white cloth'][k], .02)
    # Toilet, bidet
    toilet(x1, .98, -pi / 2); bidet(x1, .42, -pi / 2)
    cyl((x1 - .06, .7, .72), .05, .1, 'white cloth', 'y'); tube([(x1, .64, .78), (x1 - .06, .64, .78), (x1 - .06, .64, .72), (x1 - .06, .76, .72)], .005, 'brass', smooth=False)
    # Shower
    tube([(1.02, sy1, 1.1), (1.02, sy1 - .05, 1.1), (1.02, sy1 - .05, 2.2), (1.02, sy1 - .12, 2.3), (1.02, sy1 - .36, 2.28)], .011, 'brass')
    lathe([(.02, .05), (.03, .02), (.12, .01), (.12, 0), (.001, 0)], 'brass', (1.02, sy1 - .36, 2.23))
    cyl((1.02, sy1 - .03, 1.1), .045, .06, 'brass', 'y'); tube([(1.02, sy1 - .06, 1.1), (1.1, sy1 - .07, 1.1)], .008, 'brass')
    box(sx0 + .02, sx0 + .32, sy1 - .34, sy1 - .04, 0, .4, 'olive'); cyl((1.02, 2.28, .003), .05, .006, 'brass')
    box(sx0 + .04, sx0 + .3, sy1 - .32, sy1 - .06, .4, .45, 'white cloth', .02)
    area((1.02, 2.28, 2.85), (1.02, 2.28, 0), .8, .6, 14, (1, .9, .78))
    # Towels on a rail, basket, mat, lantern
    tube([(x0 + .07, .98, 1.3), (x0 + .07, 1.5, 1.3)], .009, 'brass')
    for a, c in ((1.0, 'white cloth'), (1.26, 'blue cloth')):
        box(x0 + .055, x0 + .062, a, a + .22, .78, 1.31, c, .003); box(x0 + .078, x0 + .086, a, a + .22, .62, 1.31, c, .003); cyl((x0 + .07, a + .11, 1.31), .015, .22, c, 'y')
    lathe([(.17, 0), (.21, .2), (.2, .42), (.18, .42), (.19, .2), (.15, .02)], 'straw', (x0 + .32, .35, 0)); box(x0 + .2, x0 + .44, .24, .46, .3, .47, 'linen', .05)
    r = mat('tapis bain', image=stripes([((.72, .68, .58), 5), ((.03, .1, .26), 1), ((.72, .68, .58), 1), ((.03, .1, .26), 1)]), rough=.95)
    box(-1.25, -.35, .42, .92, 0, .012, 'linen', .004); cloth_plane(-1.25, -.35, .42, .92, .0135, r, True)
    lantern(0, .1, 2.12, h, .95)
    tall_plant(1.4, -1.1, 0, .95, 'glaze blue')
    area((0, .1, 2.86), (0, .1, 0), 2.2, 1.8, 26, (1, .95, .88))
    world((.35, .55, .95), (.8, .88, 1), 1.2); sun((.72, -.12, -.62), 5)
    return dict(cam=(-.02, -.72, 1.5), yaw=.0, title='Salle de bain', second='Douche', heights=[1.2, 2.1, 2.9])


def salon():
    x0, x1, y0, y1, h = -2.5, 2.5, -2.1, 2.2, 3.2
    ay = y1 + 1.35                                      # the kbou, a raised alcove behind a triple arch
    floor(x0, x1, y0, ay)
    cen = arch_points(0, .95, 1.75, 1.05)
    wall('y', y1, -1, x0, x1, h, [cen], through=(0, .95, 1.75, 1.05))
    wall('x', x0, 1, y0, y1, h, [rect_points(-.55, .65, 1.05, 2.35)])
    wall('x', x1, -1, y0, y1, h, [arch_points(.1, .28, 1.95, .28, 1.35)])
    wall('y', y0, 1, x0, x1, h, [arch_points(0, .55, 1.7, .55)])
    for w in [('y', ay, -1, -1.3, 1.3), ('x', -1.3, 1, y1 + .2, ay), ('x', 1.3, -1, y1 + .2, ay)]: wall(*w, h, group='mur2')
    beams(x0, x1, y0, y1, h, 9, 'y'); box(-1.4, 1.4, y1, ay + .2, h - .25, h, 'ceiling', 0)
    studded_door('y', y0 - .05, 1, 0, .55, 2.25)
    frame('y', y1 - .02, -1, cen, .07, .02, M('marble')); frame('y', y1 - .03, -1, arch_points(0, 1.02, 1.75, 1.12), .02, .03, M('lime'))
    for s in (-1, 1): column(s * 1.04, y1 - .09, 1.62, r=.075)
    box(x1 + .16, x1 + .18, -.3, .5, 1.2, 2.4, 'lime', 0); box(x1, x1 + .16, -.18, .38, 1.33, 1.35, 'marble', 0)
    jar(x1 + .08, .1, 1.35, .8, 'glaze green')
    window('x', x0, 1, -.55, .65, 1.05, 2.35, light=150)
    # Low benches in a U inside the alcove and along the right wall
    stripe = mat('klim', image=stripes([((.33, .035, .028), 6), ((.68, .57, .40), 1), ((.03, .09, .22), 2), ((.68, .57, .40), 1), ((.55, .27, .05), 1)], reps=5), rough=.95)
    def bench(bx0, bx1, by0, by1, back):
        box(bx0, bx1, by0, by1, 0, .24, 'wood', .008); box(bx0 + .01, bx1 - .01, by0 + .01, by1 - .01, .24, .43, 'linen', .05)
        cols = ['blue cloth', 'red cloth', 'linen', 'ochre cloth', stripe]
        horizontal = back in ('y+', 'y-'); L = (bx1 - bx0) if horizontal else (by1 - by0); n = max(2, round(L / .56))
        for i in range(n):
            t = (i + .5) / n; c = cols[(i * 2 + len(back)) % len(cols)]
            if back == 'y+': cushion((bx0 + L * t, by1 - .12, .66), L / n * .97, .46, .17, c, (-.16, 0, 0))
            if back == 'x+': cushion((bx1 - .12, by0 + L * t, .66), L / n * .97, .46, .17, c, (-.16, 0, -pi / 2))
            if back == 'x-': cushion((bx0 + .12, by0 + L * t, .66), L / n * .97, .46, .17, c, (-.16, 0, pi / 2))
    bench(-1.28, 1.28, ay - .68, ay - .01, 'y+')
    bench(x1 - .72, x1 - .01, -1.5, 1.7, 'x+')
    # Rug, brass tray table, poufs
    rug = mat('margoum', image=margoum(), rough=.98)
    box(-1.05, 1.05, -.35, 1.75, 0, .012, 'linen', .003); cloth_plane(-1.05, 1.05, -.35, 1.75, .0135, rug)
    rx, ry = .35, .95
    for a in range(3):
        c = a * 2 * pi / 3; tube([(rx + .26 * math.cos(c), ry + .26 * math.sin(c), .01), (rx - .2 * math.cos(c), ry - .2 * math.sin(c), .42)], .014, 'wood')
    lathe([(.3, 0), (.4, .008), (.42, .035), (.41, .035), (.39, .014), (.001, .012)], 'brass', (rx, ry, .42)); tea_tray(rx - .02, ry, .435, .17)
    for px, py, c in [(-.72, .55, 'red cloth'), (-.5, 1.35, mat('cuir', (.30, .13, .05), .55, bump=(60, .3)))]:
        lathe([(.2, 0), (.27, .04), (.29, .15), (.27, .27), (.15, .32), (.001, .325)], c, (px, py, .013))
    # Chest under the window, lamp, plant
    box(x0 + .02, x0 + .5, -.55, .65, 0, .55, 'wood', .012); [carved_door('x', x0 + .5, 1, -.53 + .39 * k, -.14 + .39 * k, .05, .5) for k in range(3)]
    jar(x0 + .26, .45, .55, .62, 'glaze blue'); lathe([(.12, 0), (.2, .05), (.23, .1), (.22, .1), (.18, .05), (.001, .02)], 'glaze yellow', (x0 + .27, -.25, .55))
    tall_plant(x0 + .42, 1.65, 0, 1.25)
    plates = [('glaze blue', .17), ('glaze green', .13), ('glaze yellow', .13)]
    for (c, r), (y, z) in zip(plates, [(1.25, 1.95), (.86, 2.12), (1.2, 2.38)]):
        o = lathe([(r * .5, 0), (r, .02), (r * .98, .026), (r * .6, .012), (.001, .01)], c, (0, 0, 0)); o.rotation_euler = (0, -pi / 2, 0); o.location = (x1 - .004, y, z)
        for k, m in ((.62, 'glaze white'), (.35, c)):
            q = lathe([(r * k, 0), (r * k * .98, .004), (.001, .004)], m, (0, 0, 0)); q.rotation_euler = (0, -pi / 2, 0); q.location = (x1 - .012 - (.62 - k) * .02, y, z)
    lantern(0, .7, 2.05, h, 1.35); lantern(0, y1 + .7, 2.05, h - .25, .8)
    area((0, 0, 3.0), (0, 0, 0), 3.2, 2.8, 60, (1, .94, .86)); area((0, y1 + .75, 2.9), (0, y1 + .75, 0), 1.8, .8, 20, (1, .9, .78))
    world((.35, .55, .95), (.8, .88, 1), 1.2); sun((.72, .16, -.5), 5)
    return dict(cam=(-.35, -1.0, 1.5), yaw=.1, title='Salon', second='Alcôve', heights=[.9, 1.4, 3.2])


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


ROOMS = [salle_de_bain, salon, patio, balcon]
