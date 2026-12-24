"""Contemporary models of each room, as built today in Tunisian villas and apartments."""
from furniture import *

R = rect_points


def day(direction=(.72, -.12, -.62), power=5):
    sky(); sun(direction, power)


# ================================================================ bathrooms

def salle_de_bain_zen():
    """Long room, floating oak, a walk-in shower across the end."""
    x0, x1, y0, y1, h, s = -1.25, 1.25, -1.6, 2.35, 2.7, 1.35
    floor(x0, x1, y0, y1); niche = R(-.35, .75, 1.15, 1.45)
    wall('y', y1, -1, x0, x1, h, [niche], group='mur2', edge='paint'); wall('y', y0, 1, x0, x1, h, [R(-.03, .83, 0, 2.15)], edge='paint')
    for x, f in ((x0, 1), (x1, -1)): wall('x', x, f, y0, s, h, edge='paint'); wall('x', x, f, s, y1, h, group='mur2', edge='paint')
    door(('y', y0, 1), .4); N, W, E = ('y', y1, -1), ('x', x0, 1), ('x', x1, -1)
    wb(N, -.35, .75, -.12, -.1, 1.15, 1.45, 'oak', 0); wb(N, -.33, .73, -.09, -.08, 1.435, 1.445, 'led', 0); bottles(.3, y1 + .05, 1.15); bottles(-.2, y1 + .05, 1.15, ('concrete', 'white lacquer'))
    ceiling(x0, x1, y0, y1, h, .22, [(-.6, 1.85), (.6, 1.85), (.75, .2), (.75, -.8)], 26)
    screen(.0, x1, s - .005, s + .005, 2.1); rain_shower(E, 1.95, hand=-.3); box(x0 + .2, x1 - .2, y1 - .1, y1 - .06, 0, .004, 'black metal', 0)
    vanity(W, -.55, 1.05, 1, z=.48); lit_mirror(W, R(-.45, .95, 1.22, 2.1)); towels(x0 + .26, -.28, .865, 3)
    vase(x0 + .2, .9, .865, 'concrete', .75, 'olive')
    toilet_hung(E, .55)
    bar((x1 - .07, -.75, 1.45), (x1 - .07, -.1, 1.45), .009, 'black metal'); [bar((x1, y, 1.45), (x1 - .07, y, 1.45), .009, 'black metal') for y in (-.72, -.13)]; soft(x1 - .1, x1 - .04, -.62, -.24, .75, 1.46, 'sand cloth', .012)
    big_leaf(x1 - .32, 1.02, 0, .8, 'concrete', 20)
    soft(-.75, .15, .55, 1.1, 0, .02, 'boucle', .008)
    area((.2, 1.85, 2.66), (.2, 1.85, 0), 1.6, .5, 16, (1, .93, .84)); day()
    return dict(cam=(.12, -1.1, 1.5), yaw=-.02, second='Douche', heights=[1.2, 2.1, 2.7])


def salle_de_bain_hotel():
    """A bath under a tall window, double washstand in walnut, black fittings."""
    x0, x1, y0, y1, h = -2.1, 2.1, -1.8, 2.0, 2.9
    floor(x0, x1, y0, y1); win = R(-.2, 1.2, .5, 2.55)
    shell(x0, x1, y0, y1, h, w=[win], s=[R(.37, 1.23, 0, 2.15)], group=dict(n='mur2')); N, W, E = ('y', y1, -1), ('x', x0, 1), ('x', x1, -1)
    bay(W, -.2, 1.2, .5, 2.55, 2, light=95); garden_view(W, -.2, 1.2, 6, 4); curtain(W, -.45, .0, .03, 2.8, waves=6); curtain(W, 1.05, 1.5, .03, 2.8, waves=6); bar((x0 + .1, -.55, 2.8), (x0 + .1, 1.6, 2.8), .01, 'black metal')
    door(('y', y0, 1), .8, m='walnut'); ceiling(x0, x1, y0, y1, h, .4, [(-1.2, 1.7), (-.4, 1.7), (.4, 1.7), (1.2, 1.7)], 34)
    # Bath
    with at(-.62, 1.25):
        loft([(0, 0, 0, .70, .30, 2.8), (0, 0, .05, .74, .33, 2.8), (0, 0, .35, .81, .37, 2.7), (0, 0, .57, .87, .41, 2.6), (0, 0, .58, .865, .405, 2.6), (0, 0, .57, .84, .385, 2.6), (0, 0, .4, .78, .33, 2.6), (0, 0, .16, .62, .24, 2.6), (0, 0, .14, .1, .1, 2)], 'ceramic', n=80)
        cyl((0, 0, .145), .035, .008, 'black metal'); box(-.2, .12, -.46, .46, .585, .605, 'walnuth', .004); bottles(-.1, .3, .605, ('clay', 'ceramic'))
    p = (.42, 1.25); bar((*p, 0), (*p, .95), .014, 'black metal'); tube([(*p, .93), (p[0], p[1], .98), (p[0] - .22, p[1], .98), (p[0] - .22, p[1], .93)], .012, 'black metal', smooth=False); bar((p[0], p[1] - .1, .8), (p[0], p[1] + .1, .8), .014, 'black metal')
    # Washstand
    vanity(E, -.75, 1.05, 2, 'walnut', 'quartz', .46, .4, .52, drawers=2)
    lit_mirror(E, R(-.65, .95, 1.22, 2.25)); bottles(x1 - .2, .1, .885, turn=True)
    for y in (-.72 - .16, 1.05 + .16): pendant(x1 - .24, y, 1.6, h, 'globe', 'bronze', .8)
    drum(.25, .42 + .25, .17, .45, 'travertine'); towels(.25, .67, .45, 3, w=.28, d=.2)
    big_leaf(1.65, 1.62, 0, .95, 'graphite'); rug(-1.35, .05, .1, .75, 'plain')
    for k in range(3): cyl((-1.72 + .0 * k, 1.72 - k * .12, .05 + .03 * k), .04, .1 + .06 * k, 'boucle')
    toilet_hung(('y', y0, 1), -1.4); art(('y', y0, 1), -.45, 1.55, .6, .8, 3, 'black metal'); day((.7, -.05, -.5), 4.5)
    return dict(cam=(.28, -1.15, 1.52), yaw=-.02, second='Fond', heights=[1.2, 2.1, 2.9], exposure=0.86)


def salle_de_bain_compacte():
    """The usual apartment bathroom: under five square metres, bath with a shower."""
    x0, x1, y0, y1, h, t = -.95, .95, -1.35, 1.5, 2.55, .76
    floor(x0, x1, y0, y1)
    wall('y', y1, -1, x0, x1, h, [R(.2, .7, 1.75, 2.3)], group='mur2', edge='paint'); wall('y', y0, 1, x0, x1, h, [R(-.6, .2, 0, 2.1)], edge='paint')
    for x, f in ((x0, 1), (x1, -1)): wall('x', x, f, y0, t, h, edge='paint'); wall('x', x, f, t, y1, h, group='mur2', edge='paint')
    wall('y', t, -1, x0, x1, .54, thick=.06, group='mur2', edge='ceramic'); N, W, E = ('y', y1, -1), ('x', x0, 1), ('x', x1, -1)
    door(('y', y0, 1), -.2, .4, 2.1, 'white lacquer'); bay(N, .2, .7, 1.75, 2.3, 1, 'white lacquer', 32, bar_w=.045)
    # Bath built into the end of the room
    z = .56
    for q in ((x0, x1, t - .01, t + .06), (x0, x1, y1 - .06, y1), (x0, x0 + .08, t, y1), (x1 - .08, x1, t, y1)): box(*q, z - .03, z, 'ceramic', .008)
    loft([(0, 0, .002, .90, .325, 16), (0, 0, -.03, .87, .31, 9), (0, 0, -.25, .82, .28, 6), (0, 0, -.41, .74, .23, 5)], 'ceramic', (0, (t + y1) / 2, z - .004), cap=(False, False)); box(-.8, .8, t + .1, y1 - .1, z - .42, z - .4, 'ceramic', 0)
    box(-.02 - .9, -.12, t + .02, t + .028, z, 2.0, glass(), 0); box(-.125, -.115, t + .015, t + .033, z, 2.0, 'chrome', 0)
    rain_shower(W, 1.12, 'chrome', 2.12, .25)
    vanity(W, -.32, .56, 1, 'sage', 'ceramic', .42, .44, .44, 'chrome', drawers=2)
    lit_mirror(W, pill(.12, 1.18, 2.1, .3), True); toilet_hung(E, .3, 'chrome')
    wb(E, .02, .58, 0, .16, 1.24, 1.265, 'oaky'); vase(x1 - .08, .45, 1.265, 'clay', .5, 'olive'); bottles(x1 - .08, .1, 1.265, ('ceramic', 'sage'), turn=True)
    # Washing machine under a top, by the door
    box(x1 - .6, x1, -1.05, -.42, 0, .86, 'white lacquer', .008); box(x1 - .62, x1, -1.07, -.40, .86, .89, 'oaky'); cylw(('x', x1 - .6, -1), -.735, .45, .19, .02, 'chrome'); cylw(('x', x1 - .6, -1), -.735, .45, .15, .03, 'screen'); lathe([(.14, 0), (.19, .16), (.18, .16), (.13, .02)], 'rattan', (x1 - .3, -.73, .89)); towels(x1 - .3, -.73, .95, 2, w=.24, d=.2)
    soft(-.3, .35, .1, .62, 0, .018, 'sand cloth', .008); ceiling(x0, x1, y0, y1, h, 0, [(-.4, 1.1), (.4, 1.1), (-.4, .1), (.4, .1), (0, -.8)], 24)
    sky()
    return dict(cam=(.12, -.92, 1.5), yaw=-.02, pitch=-.2, second='Baignoire', heights=[1.2, 2.1, 2.55])


def salle_de_bain_spa():
    """Today's take on the hammam: one plain arch, a warm bench and light from above."""
    x0, x1, y0, y1, h = -1.8, 1.8, -1.7, 1.7, 2.8; a0, a1, ay = -1.3, 1.3, 3.5
    floor(x0, x1, y0, ay); o = arch_points(0, .85, 1.45, .85)
    wall('y', y1, -1, x0, x1, h, [o], through=(0, .85, 1.45, .85), edge='paint'); wall('x', x0, 1, y0, y1, h, edge='paint'); wall('x', x1, -1, y0, y1, h, edge='paint'); wall('y', y0, 1, x0, x1, h, [R(-.43, .43, 0, 2.15)], edge='paint')
    wall('y', ay, -1, a0, a1, h, group='mur2', edge='paint'); wall('x', a0, 1, y1 + .2, ay, h, group='mur2', edge='paint'); wall('x', a1, -1, y1 + .2, ay, h, group='mur2', edge='paint')
    wall('y', ay - .55, -1, a0, a1, .42, thick=.06, group='mur2', edge='quartz'); surfaces.append(dict(axis='z', pos=.45, face=1, u=[a0, a1], z=[ay - .57, ay], group='mur2')); box(a0, a1, ay - .57, ay, .42, .45, tile(), 0)
    box(a0, a1, ay - .53, ay - .5, .39, .405, 'led', 0); door(('y', y0, 1), 0, m='walnut')
    ceiling(x0, x1, y0, y1, h, .35, [(-1.3, 1.3), (1.3, 1.3)], 30); box(a0 - .2, a1 + .2, y1 + .2, ay + .2, 2.65, 2.85, 'paint', 0)
    for i in range(5):
        for j in range(3): cyl((-.8 + .4 * i, 2.25 + .42 * j, 2.648), .06, .006, 'spot')
    area((0, 2.7, 2.6), (0, 2.7, 0), 1.8, 1.2, 24, (1, .84, .64)); N, W, E = ('y', y1, -1), ('x', x0, 1), ('x', x1, -1)
    # Washing bowl in stone with a brass tap
    lathe([(.17, 0), (.15, .3), (.25, .5), (.27, .62), (.25, .62), (.22, .52), (.001, .46)], 'travertine', (.92, 3.15 - .55, 0)); wall_tap(('x', a1, -1), 2.55, .95, 'brass', .28); lathe([(.05, 0), (.09, .05), (.085, .05), (.045, .008), (.001, .006)], 'brass', (-.6, ay - .3, .45)); towels(-.95, ay - .28, .45, 3)
    # Washstand in travertine, tall arched mirror
    vanity(W, -.55, .85, 1, 'travertine', 'travertine', .55, .22, .5, 'brass', 'travertine'); m = arch_points(.15, .42, 1.75, .42, 1.12); lit_mirror(W, m, True); vase(x0 + .2, .62, .795, 'ceramic', .7, 'pampas')
    box(x0 + .06, x0 + .46, -.4, .7, .2, .23, 'walnut'); lathe([(.14, 0), (.18, .2), (.17, .2), (.13, .02)], 'rattan', (x0 + .26, .5, .23)); towels(x0 + .26, -.1, .23, 3, w=.3)
    # Bench, towels and plant on the right
    box(x1 - .42, x1 - .02, -.7, .85, .4, .45, 'walnut'); [box(x1 - .4, x1 - .04, y - .03, y + .03, 0, .4, 'walnut') for y in (-.6, .75)]; towels(x1 - .22, .5, .45, 4); soft(x1 - .4, x1 - .04, -.6, .1, .45, .5, 'sand cloth', .02)
    for k in range(3): bar((x1, -.45 + .35 * k, 1.65), (x1 - .07, -.45 + .35 * k, 1.65), .012, 'brass')
    soft(x1 - .1, x1 - .035, -.6, -.3, .75, 1.66, 'white cloth', .02); soft(x1 - .1, x1 - .035, .08, .42, .8, 1.66, 'rust cloth', .02); tall_plant(1.42, 1.3, 0, 1.0, 'concrete')
    area((-.3, -.4, 2.75), (0, 0, 0), 1.4, 1.2, 14, (1, .92, .82)); day()
    return dict(cam=(0, -1.15, 1.5), yaw=0., second='Hammam', heights=[1.1, 2.0, 2.8])


# ================================================================ kitchens

def cuisine_en_l():
    """An apartment kitchen in sage green: two walls used to the full and a small table."""
    x0, x1, y0, y1, h = -1.6, 1.6, -2.0, 1.55, 2.7
    floor(x0, x1, y0, y1); shell(x0, x1, y0, y1, h, n=[R(-.55, .55, 1.12, 2.2)], s=[R(.4, 1.26, 0, 2.15)], group=dict(n='mur2', w='mur2'))
    N, W, E, S = ('y', y1, -1), ('x', x0, 1), ('x', x1, -1), ('y', y0, 1); bay(N, -.55, .55, 1.12, 2.2, 2, 'white lacquer', 70); door(S, .83, m='white lacquer')
    units(N, x0, x1, 5, 'fronts low', top='worktop', drawers=(3,)); units(W, -1.15, y1 - .6, 3, 'fronts low', top='worktop', drawers=(1,))
    uppers(W, -1.15, -.42, 2, 'fronts high', 1.5, 2.3); uppers(W, .2, y1, 3, 'fronts high', 1.5, 2.3); uppers(N, .72, x1, 2, 'fronts high', 1.5, 2.3); hob(x0 + .3, -.11, .89, .46, .56); wb(W, -.41, .19, 0, .3, 1.62, 1.68, 'steel'); wb(W, -.25, .03, 0, .24, 1.68, h, 'steel')
    sink(N, 0, .89, .7, 'ceramic', 'brass'); oven(W, -.40, .18, .22, .6, .56)
    lathe([(.1, 0), (.115, .02), (.115, .12), (.11, .125), (.02, .135), (.02, .16), (.001, .16)], 'rust cloth', (x0 + .3, -.02, .9)); board(1.05, y1 - .3, .89, .2); bottles(-1.35, y1 - .16, .89, ('olive', 'clay', 'ceramic')); vase(.72, y1 - .2, .89, 'glaze green', .7, 'olive'); fruit_bowl(x0 + .3, .62, .89, 'ceramic', 'orange', .15)
    # Pots of herbs in the window
    for k in range(3): pot(-.35 + k * .35 + (.0), y1 + .05, .05, .09, 'clay', 1.12); bush(-.35 + k * .35, y1 + .05, 1.2, .07, .15, 120, 'leaf', .04, k)
    tall(E, .1, .8, 1, 'fronts high', 2.3, .62); round_table(.95, -.72, .42, .74, 'oakh', 'oak'); chair(.42, -.62, pi / 2 + .15, 'sand cloth'); chair(.98, -1.36, pi, 'sand cloth'); vase(1.05, -.62, .74, 'ceramic', .6, 'olive', 3); pendant(.95, -.72, 1.62, h, 'rattan', 'oak', .85)
    wb(E, -1.35, -.15, 0, .2, 1.6, 1.63, 'oaky'); dishes(E, -1.3, -.2, .1, 1.63, 5)
    ceiling(x0, x1, y0, y1, h, 0, [(-.7, .7), (.3, .7), (-.7, -.5), (-.7, -1.5)], 34); day((-.25, -.72, -.5), 4)
    return dict(cam=(.25, -1.35, 1.55), yaw=-.22, second='Crédence', heights=[1.5, 2.2, 2.7])


def cuisine_jardin():
    """Open to the garden: plaster hood, soft arches, clay-coloured fronts."""
    x0, x1, y0, y1, h = -2.3, 2.3, -2.3, 2.0, 2.95
    floor(x0, x1, y0, y1); nich = [arch_points(c, .34, 1.98, .34, 1.35) for c in (-1.65, 1.65)]
    shell(x0, x1, y0, y1, h, n=nich, e=[R(-1.5, 1.1, 0, 2.4)], s=[R(-1.3, -.4, 0, 2.2)], group=dict(n='mur2')); N, W, E, S = ('y', y1, -1), ('x', x0, 1), ('x', x1, -1), ('y', y0, 1)
    bay(E, -1.5, 1.1, 0, 2.4, 3, 'white lacquer', 150); garden_view(E, -1.5, 1.1, 9, 9); door(S, -.85, .45, 2.2)
    for k, c in enumerate((-1.65, 1.65)):
        box(c - .4, c + .4, y1 + .17, y1 + .2, 1.3, 2.4, 'paint', 0)
        for z in (1.35, 1.72, 2.03): box(c - .34, c + .34, y1 + .01, y1 + .17, z - .025, z, 'oakh', .002)
        for z in (1.35, 1.72): dishes(N, c - .33, c + .33, -.08, z, 3 + k + int(z * 9))
    for k in range(6): box(x0, x1, y0 + .35 + k * .72, y0 + .47 + k * .72, h - .14, h, 'oakh', .004)
    ceiling(x0, x1, y0, y1, h, 0, [], 52)
    units(N, x0, -.45, 3, 'fronts low', top='worktop', drawers=(2,)); units(N, .45, x1, 3, 'fronts low', top='worktop', drawers=(0,)); units(W, -.9, y1 - .6, 4, 'fronts low', top='worktop')
    # Cooker between the cupboards, under a rounded hood
    box(-.445, .445, y1 - .63, y1, .08, .9, 'white lacquer', .008); oven(N, -.41, .41, .2, .63, .52); hob(0, y1 - .3, .9, .86, .52); [cylw(('y', y1 - .63, -1), -.3 + k * .15, .82, .02, .035, 'brass') for k in range(5)]
    loft([(0, 0, 1.68, .58, .29, 10), (0, 0, 1.9, .58, .29, 10), (0, .03, 2.15, .46, .25, 7), (0, .05, h, .36, .22, 6)], 'paint', (0, y1 - .29, 0)); area((0, y1 - .3, 1.66), (0, y1 - .3, .9), .5, .2, 5, (1, .84, .64))
    sink(W, .35, .89, .7, 'ceramic', 'brass'); wb(W, -.8, 1.2, 0, .22, 1.55, 1.59, 'oaky'); dishes(W, -.75, 1.15, .11, 1.59, 12)
    lathe([(.09, 0), (.125, .03), (.13, .1), (.1, .16), (.105, .165), (.13, .25), (.135, .28), (.125, .285), (.09, .32), (.012, .35), (.014, .38), (.001, .385)], 'steel', (.2, y1 - .25, .906)); board(-.85, y1 - .3, .89, .1); fruit_bowl(1.05, y1 - .3, .89, 'ceramic'); vase(-2.0, y1 - .3, .89, 'ceramic', .9, 'olive'); bottles(.62, y1 - .14, .89, ('olive', 'clay'))
    # Family table towards the garden
    box(.35, 1.75, -.75, .15, .71, .75, 'oakh', .008); [box(x - .035, x + .035, y - .035, y + .035, 0, .71, 'oak') for x in (.45, 1.65) for y in (-.65, .05)]
    for x in (.72, 1.38): chair(x, .35, 0, 'boucle'); chair(x, -.95, pi, 'boucle')
    vase(1.25, -.3, .75, 'clay', .8, 'olive', 4); lathe([(.1, 0), (.17, .04), (.2, .08), (.19, .08), (.001, .02)], 'glaze green', (.8, -.3, .75)); pendant(1.05, -.3, 1.6, h, 'rattan', 'oak', 1.25); tall_plant(-1.9, -1.3, 0, 1.15, 'clay')
    day((-.70, .05, -.55), 5)
    return dict(cam=(-.55, -1.75, 1.58), yaw=.16, second='Crédence', heights=[1.6, 2.2, 2.95], exposure=0.86)


def plaster_hood(x, y1, top, h, w=1.16):
    loft([(0, 0, top, w / 2, .29, 10), (0, 0, top + .22, w / 2, .29, 10), (0, .03, top + .47, w * .4, .25, 7), (0, .05, h, w * .31, .22, 6)], 'paint', (x, y1 - .29, 0)); area((x, y1 - .3, top - .02), (x, y1 - .3, .9), .5, .2, 5, (1, .84, .64))


def cooker(x, y1, w=.445):
    N = ('y', y1, -1); box(x - w, x + w, y1 - .63, y1, .08, .9, 'white lacquer', .008); oven(N, x - w + .035, x + w - .035, .2, .63, .52); hob(x, y1 - .3, .9, w * 1.93, .52); [cylw(('y', y1 - .63, -1), x - .3 + k * .15, .82, .02, .035, 'brass') for k in range(5)]


def couscous_pot(x, y, z):
    lathe([(.09, 0), (.125, .03), (.13, .1), (.1, .16), (.105, .165), (.13, .25), (.135, .28), (.125, .285), (.09, .32), (.012, .35), (.014, .38), (.001, .385)], 'steel', (x, y, z))


def cuisine_en_u():
    """An apartment kitchen in warm sand, worktops on three sides around a window."""
    x0, x1, y0, y1, h = -1.55, 1.55, -2.1, 1.6, 2.7
    floor(x0, x1, y0, y1); shell(x0, x1, y0, y1, h, n=[R(-.65, .65, 1.12, 2.2)], s=[R(-.43, .43, 0, 2.15)], group=dict(n='mur2', w='mur2', e='mur2')); N, W, E, S = ('y', y1, -1), ('x', x0, 1), ('x', x1, -1), ('y', y0, 1)
    bay(N, -.65, .65, 1.12, 2.2, 2, 'white lacquer', 80); door(S, 0, m='white lacquer')
    units(N, x0, x1, 5, 'fronts low', top='worktop', drawers=(3,)); units(W, -.95, y1 - .6, 3, 'fronts low', top='worktop', drawers=(0,)); units(E, -.95, y1 - .6, 3, 'fronts low', top='worktop', drawers=(2,)); sink(N, 0, .89, .7, 'ceramic', 'brass')
    hob(x0 + .3, .07, .89, .46, .58); oven(W, -.25, .35, .22, .6, .56); wb(W, -.25, .37, 0, .3, 1.62, 1.68, 'steel'); wb(W, -.08, .2, 0, .24, 1.68, h, 'steel'); uppers(W, -.95, -.26, 2, 'fronts high', 1.5, 2.3); uppers(W, .38, y1, 3, 'fronts high', 1.5, 2.3)
    [wb(E, -.9, 1.5, 0, .22, z, z + .035, 'oaky') for z in (1.5, 1.92)]; wb(E, -.85, 1.45, .08, .095, 1.49, 1.5, 'led', 0); dishes(E, -.85, .3, .11, 1.535, 21); dishes(E, .5, 1.45, .11, 1.535, 22); dishes(E, -.4, 1.2, .11, 1.955, 23); vase(x1 - .11, -.7, 1.955, 'clay', .55, 'olive')
    lathe([(.1, 0), (.115, .02), (.115, .12), (.11, .125), (.02, .135), (.02, .16), (.001, .16)], 'glaze green', (x0 + .3, .2, .9)); board(x1 - .3, .15, .89, 1.4); fruit_bowl(x1 - .3, -.55, .89, 'ceramic'); vase(1.15, y1 - .2, .89, 'ceramic', .75, 'olive'); bottles(-1.3, y1 - .16, .89, ('olive', 'clay', 'ceramic'))
    for k in range(3): pot(-.4 + k * .4, y1 + .05, .05, .09, 'clay', 1.12); bush(-.4 + k * .4, y1 + .05, 1.2, .07, .15, 120, 'leaf', .04, k)
    rug(-.42, .42, -.9, .75, 'lines'); pendant(0, .2, 1.95, h, 'rattan', 'oak', .95); tall_plant(-1.2, -1.6, 0, .9, 'clay')
    ceiling(x0, x1, y0, y1, h, 0, [(-.6, .9), (.6, .9), (-.6, -.7), (.6, -.7)], 34); day((-.25, -.72, -.5), 4)
    return dict(cam=(0, -1.55, 1.56), yaw=0., pitch=-.16, second='Crédence', heights=[1.5, 2.2, 2.7])


def cuisine_bleue():
    """Soft blue, a plaster hood, open oak shelves and a round table."""
    x0, x1, y0, y1, h, c = -2.1, 2.1, -2.2, 1.7, 2.85, -.35
    floor(x0, x1, y0, y1); shell(x0, x1, y0, y1, h, w=[R(-.55, .75, 1.12, 2.3)], s=[R(-1.4, -.5, 0, 2.2)], group=dict(n='mur2', w='mur2')); N, W, E, S = ('y', y1, -1), ('x', x0, 1), ('x', x1, -1), ('y', y0, 1)
    bay(W, -.55, .75, 1.12, 2.3, 2, 'white lacquer', 95); garden_view(W, -.55, .75, 8, 5); door(S, -.95, .45, 2.2)
    units(N, x0, c - .45, 2, 'fronts low', top='worktop', drawers=(1,)); units(N, c + .45, 1.2, 2, 'fronts low', top='worktop', drawers=(0,)); units(W, -1.2, y1 - .6, 4, 'fronts low', top='worktop', drawers=(1,)); tall(N, 1.2, x1, 2, 'fronts high', 2.35, .62)
    cooker(c, y1); plaster_hood(c, y1, 1.7, h); couscous_pot(c + .2, y1 - .25, .906); sink(W, .1, .89, .7, 'ceramic', 'brass')
    for u0, u1 in ((x0 + .05, c - .68), (c + .68, 1.15)): [wb(N, u0, u1, 0, .22, z, z + .035, 'oakh') for z in (1.5, 1.92)]
    dishes(N, x0 + .1, c - .7, .11, 1.535, 31); dishes(N, x0 + .3, c - .7, .11, 1.955, 32); dishes(N, c + .7, 1.1, .11, 1.535, 33); vase(.95, y1 - .11, 1.955, 'clay', .55, 'olive'); books(N, c + .72, .11, 1.955, 7, 4)
    board(-1.2, y1 - .3, .89, .1); fruit_bowl(.75, y1 - .32, .89, 'ceramic'); bottles(.2, y1 - .14, .89, ('olive', 'clay')); vase(x0 + .3, 1.35, .89, 'ceramic', .75, 'olive')
    for k in range(3): pot(x0 - .05, -.3 + k * .4, .05, .09, 'clay', 1.12); bush(x0 - .05, -.3 + k * .4, 1.2, .07, .15, 120, 'leaf', .04, k)
    tx, ty = 1.1, -.45; round_table(tx, ty, .52); [chair(tx + .78 * math.cos(a), ty + .78 * math.sin(a), a - pi / 2, 'boucle') for a in (pi * .55, pi * 1.08, -.25)]; vase(tx + .05, ty + .05, .74, 'clay', .7, 'olive', 4); pendant(tx, ty, 1.62, h, 'rattan', 'oak', 1.15); art(E, -.45, 1.65, .7, .9, 6)
    ceiling(x0, x1, y0, y1, h, 0, [(-1.4, .8), (-.3, .8), (.7, .8), (-1.2, -.8)], 48); day((.70, .08, -.52), 4.5)
    return dict(cam=(-.3, -1.65, 1.57), yaw=.06, pitch=-.1, second='Crédence', heights=[1.5, 2.2, 2.85], exposure=.92)


def cuisine_banquette():
    """Cream and oak along one wall, a bench to eat on and an arched window."""
    x0, x1, y0, y1, h = -2.3, 2.3, -2.3, 1.8, 2.9
    aw = arch_points(-.15, .75, 1.6, .75, 0); floor(x0, x1, y0, y1); shell(x0, x1, y0, y1, h, e=[aw], s=[R(-1.7, -.8, 0, 2.2)], group=dict(n='mur2')); N, W, E, S = ('y', y1, -1), ('x', x0, 1), ('x', x1, -1), ('y', y0, 1)
    stand(plate(aw, [arch_points(-.15 + s * .36, .3, 1.95, .3, .06) for s in (-1, 1)], .05, M('white lacquer')), 'x', x1 + .12, -1, .05); wb(E, -.9, .6, -.17, -.165, 0, 2.4, glass(), 0); area((x1 + .6, -.15, 1.35), (0, -.15, .5), 1.4, 2.2, 120, (.93, .97, 1)); garden_view(E, -.9, .6, 9, 8)
    door(S, -1.25, .45, 2.2); [box(x0, x1, y0 + .4 + k * .9, y0 + .52 + k * .9, h - .14, h, 'oakh', .004) for k in range(5)]; ceiling(x0, x1, y0, y1, h, 0, [], 54)
    tall(N, x0, -1.5, 2, 'oak', 2.3, .62); units(N, -1.5, .15, 3, 'fronts low', top='worktop', drawers=(1,)); units(N, 1.05, x1, 2, 'fronts low', top='worktop', drawers=(1,)); cooker(.6, y1); plaster_hood(.6, y1, 1.7, h, 1.1)
    wb(N, -1.45, -.05, 0, .22, 1.52, 1.555, 'oakh'); wb(N, -1.4, -.1, .08, .095, 1.51, 1.52, 'led', 0); wb(N, 1.25, x1 - .05, 0, .22, 1.52, 1.555, 'oakh'); dishes(N, -1.4, -.35, .11, 1.555, 41); vase(-.2, y1 - .11, 1.555, 'clay', .5, 'olive'); dishes(N, 1.3, 2.2, .11, 1.555, 42)
    sink(N, -.72, .89, .7, 'ceramic', 'brass'); couscous_pot(.8, y1 - .25, .906); board(-1.25, y1 - .3, .89, .1); fruit_bowl(1.45, y1 - .32, .89, 'glaze green'); bottles(1.9, y1 - .15, .89, ('olive', 'clay', 'ceramic')); [bar((-1.5 + .55 * k + .47, y1 - .625, .62), (-1.5 + .55 * k + .47, y1 - .625, .76), .007, 'brass') for k in (0, 2)]
    # Bench with cushions along the left wall, table and two chairs
    box(x0, x0 + .5, -1.35, .75, 0, .4, 'oak', .004); soft(x0 + .02, x0 + .5, -1.33, .73, .4, .47, 'sand cloth', .03); [cushion((x0 + .12, y, .69), .43, .43, .14, c, (-.2, 0, pi / 2)) for y, c in ((-1.05, 'rust cloth'), (-.55, 'boucle'), (.0, 'green cloth'), (.48, 'boucle'))]
    box(x0 + .55, x0 + 1.3, -1.0, .45, .71, .75, 'oaky', .008); [box(x - .03, x + .03, y - .03, y + .03, 0, .71, 'oak') for x in (x0 + .63, x0 + 1.22) for y in (-.9, .35)]; [chair(x0 + 1.55, y, -pi / 2, 'boucle') for y in (-.62, .1)]
    vase(x0 + .9, -.05, .75, 'ceramic', .75, 'olive', 4); lathe([(.1, 0), (.17, .04), (.2, .08), (.19, .08), (.001, .02)], 'clay', (x0 + .92, -.55, .75)); pendant(x0 + .92, -.27, 1.6, h, 'rattan', 'oak', 1.2); art(W, -.3, 1.7, 1.0, .7, 7); tall_plant(1.85, -1.3, 0, 1.1, 'clay')
    day((-.70, .06, -.55), 5)
    return dict(cam=(.75, -1.8, 1.58), yaw=-.36, pitch=-.1, second='Crédence', heights=[1.5, 2.2, 2.9], exposure=.88)


# ================================================================ living rooms

def salon_villa():
    """A villa's reception room: stone wall between oak battens, garden and pool behind glass."""
    x0, x1, y0, y1, h = -3.3, 3.3, -2.9, 2.9, 3.1
    floor(x0, x1, y0, y1); a = 1.45
    wall('y', y1, -1, x0, -a, h, edge='paint'); wall('y', y1, -1, a, x1, h, edge='paint'); wall('y', y1 - .06, -1, -a, a, h, thick=.26, group='mur2', edge='paint')
    shell(x0, x1, y0, y1, h, w=[R(-2.2, 2.1, 0, 2.7)], s=[R(1.0, 2.2, 0, 2.5)], skip='n'); N, W, E, S = ('y', y1 - .06, -1), ('x', x0, 1), ('x', x1, -1), ('y', y0, 1)
    bay(W, -2.2, 2.1, 0, 2.7, 3, light=230); garden_view(W, -2.2, 2.1, 11, 3, True); curtain(W, 2.1, 2.8, .02, 3.0, waves=8); curtain(W, -2.8, -2.2, .02, 3.0, waves=8); door(S, 1.6, .6, 2.5, 'oak')
    slats(('y', y1, -1), -a - .85, -a, 0, h, 'oak'); slats(('y', y1, -1), a, a + .85, 0, h, 'oak'); ceiling(x0, x1, y0, y1, h, .6, [(-2.7, 2.6), (-.9, 2.6), (0, 2.6), (.9, 2.6), (2.7, 2.6)], 75)
    tv(N, 0, 1.45, 1.75); wb(N, -a - .3, a + .3, 0, .42, .28, .62, 'white lacquer'); wb(N, -a - .32, a + .32, 0, .44, .62, .65, 'oakh'); wb(N, -a - .2, a + .2, .06, .08, .262, .276, 'led', 0); books(N, -1.55, .2, .65, 9, 3); vase(1.45, y1 - .3, .65, 'clay', .9, 'pampas'); lathe([(.1, 0), (.16, .04), (.15, .04), (.001, .02)], 'graphite', (-1.0, y1 - .27, .65))
    rug(-1.7, 1.45, -.55, 1.85, 'berber')
    with at(2.75, .75, -pi / 2): sofa(2.9, 1.0, 'boucle', 3, pillows=('sand cloth', 'rust cloth'))
    with at(-1.75, .95, pi / 2 + .25): lounge_chair('tan leather', 'walnut')
    with at(-1.7, -.35, pi / 2 - .15): lounge_chair('tan leather', 'walnut')
    drum(.35, .75, .5, .32, 'travertine'); drum(-.3, .3, .32, .42, 'walnut'); fruit_bowl(.45, .85, .32, 'graphite', 'orange', .16); box(.1, .38, .45, .65, .32, .345, 'clay'); box(.12, .36, .47, .64, .345, .365, 'boucle'); tea_tray(-.3, .3, .42, .15)
    floor_lamp(2.7, 2.35, 1.65); tree(-2.75, 2.45, .3, .62, n=2600, trunk=1.5); round_pot(-2.75, 2.45, .24, .42, 'concrete'); pendant(0, .6, 2.35, h, 'ring', 'black metal', 1.5); art(E, .75, 1.75, 1.5, 1.0, 11, 'oak')
    day((.70, .10, -.5), 5)
    return dict(cam=(.1, -1.9, 1.55), yaw=-.02, pitch=-.1, second='Mur TV', heights=[1.0, 1.4, 3.1], exposure=0.86)


def salon_appartement():
    """The living room of a city apartment, with its dining corner and balcony door."""
    x0, x1, y0, y1, h = -2.3, 2.3, -2.4, 2.1, 2.7
    floor(x0, x1, y0, y1); shell(x0, x1, y0, y1, h, e=[R(-.9, 1.1, 0, 2.3)], s=[R(-1.9, -1.04, 0, 2.15)], group=dict(n='mur2')); N, W, E, S = ('y', y1, -1), ('x', x0, 1), ('x', x1, -1), ('y', y0, 1)
    bay(E, -.9, 1.1, 0, 2.3, 2, 'white lacquer', 120); curtain(E, -1.35, -.9, .02, 2.62, waves=6); curtain(E, 1.1, 1.65, .02, 2.62, waves=6); door(S, -1.47, m='white lacquer')
    wb(E, -2.6, 2.8, -1.5, -.2, -.1, 0, 'travertine'); wb(E, -2.6, 2.8, -1.5, -1.42, 0, 1.0, 'facade'); [bush(x1 + 1.2, y, 0, .3, 1.1, 700, 'leaf', .08, int(9 + y * 3), 'bract') for y in (-.5, .9)]
    with at(-.1, y1 - .06): sofa(2.5, .95, 'grey cloth', 3, pillows=('rust cloth', 'boucle', 'ochre cloth'))
    wall_lamp(N, -1.65, 1.55); wall_lamp(N, 1.45, 1.55); rug(-1.35, 1.25, -.35, 1.45, 'lines')
    drum(.15, .45, .42, .36, 'oak'); cyl((.15, .45, .37), .42, .02, 'oakh', n=80); drum(-.45, .15, .26, .28, 'black metal'); vase(.25, .52, .38, 'ceramic', .65, 'olive'); box(-.05, .15, .28, .42, .38, .40, 'clay'); lathe([(.035, 0), (.04, .06), (.036, .06), (.001, .01)], 'ceramic', (-.45, .12, .28))
    with at(1.55, .15, -pi / 2 - .5 + .0): lounge_chair('boucle', 'oak')
    # Media unit and shelves
    wb(W, -1.1, 1.0, 0, .38, .2, .5, 'oak'); tv(W, -.05, 1.3, 1.3); [wb(W, 1.1, 1.95, 0, .3, z, z + .03, 'oaky') for z in (.2, .65, 1.1, 1.55, 2.0)]; [wb(W, u, u + .025, 0, .3, .2, 2.03, 'black metal', 0) for u in (1.08, 1.95)]
    books(W, 1.15, .15, .68, 12, 2); books(W, 1.4, .15, 1.13, 9, 4); dishes(W, 1.15, 1.9, .15, 1.58, 7); dishes(W, 1.12, 1.4, .15, 1.13, 8); vase(x0 + .15, 1.5, 2.03, 'clay', .6, 'pampas'); blades(x0 + .2, -.9, .55, .1, .5, 24, 'leaf', .05, 3, .25); round_pot(x0 + .2, -.9, .1, .14, 'clay', .5)
    big_leaf(1.95, 1.75, 0, 1.1, 'concrete'); round_table(1.45, -1.65, .5, .74); [chair(1.45 + .78 * math.cos(a), -1.65 + .72 * math.sin(a), a - pi / 2, 'sand cloth') for a in (pi / 2 + .5, pi + .25)]; pendant(1.45, -1.65, 1.65, h, 'dome', 'clay', 1.3)
    ceiling(x0, x1, y0, y1, h, .4, [(-1.6, 1.75), (-.5, 1.75), (.5, 1.75), (1.6, 1.75)], 48); sky(); sun((-.70, .12, -.5), 4.5)
    return dict(cam=(-.15, -1.5, 1.52), yaw=.06, pitch=-.13, second='Accent', heights=[1.0, 1.4, 2.7], exposure=0.86)


def salon_arches():
    """Plain plaster arches and a curved sofa: the Tunisian arch without the ornament."""
    x0, x1, y0, y1, h = -2.7, 2.7, -2.5, 2.4, 3.0
    floor(x0, x1, y0, y1); cen = arch_points(0, .95, 1.65, .95); side = [arch_points(c, .42, 1.95, .42, .55) for c in (-1.85, 1.85)]
    shell(x0, x1, y0, y1, h, w=[arch_points(c, .52, 1.75, .52, 0) for c in (-.9, .75)], s=[R(-.5, .5, 0, 2.3)], skip='n'); wall('y', y1, -1, x0, x1, h, [cen, *side], thick=.42, through=(0, .95, 1.65, .95), edge='paint')
    floor(-1.0, 1.0, y1, y1 + .4); wall('y', y1 + .4, -1, -1.0, 1.0, 2.8, thick=.1, group='mur2', edge='paint'); N, W, E, S = ('y', y1, -1), ('x', x0, 1), ('x', x1, -1), ('y', y0, 1)
    pts = [(u, z) for u, z in arch_points(0, .93, 1.65, .93, .02)]; tube([(u, y1 + .37, z) for u, z in pts], .012, 'led', smooth=False); area((0, y1 + .2, 2.45), (0, y1 + .35, 0), 1.2, .15, 9, (1, .80, .56))
    for c in (-1.85, 1.85):
        box(c - .5, c + .5, y1 + .3, y1 + .34, .5, 2.5, 'paint', 0)
        for z in (.55, 1.05, 1.5, 1.95): box(c - .42, c + .42, y1 + .01, y1 + .3, z - .035, z, 'paint' if z < .6 else 'oakh', .002)
        for k, z in enumerate((.55, 1.05, 1.5, 1.95)):
            if (k + (c > 0)) % 2: dishes(N, c - .4, c + .4 - .1 * (z > 1.9), -.15, z, int(20 + k + c))
            else: books(N, c - .34, -.15, z, 9, int(30 + k + c)); vase(c + .22, y1 + .15, z, 'clay', .55 if z < 1.9 else .5, 'olive')
        area((c, y1 + .1, 2.3), (c, y1 + .3, 1), .4, .1, 2.2, (1, .82, .6))
    door(S, 0, .5, 2.3, 'oak')
    for c in (-.9, .75):                                 # arched windows
        stand(plate(arch_points(c, .52, 1.75, .52, 0), [arch_points(c + s * .25, .2, 2.0 - .05, .2, .06) for s in (-1, 1)], .05, M('white lacquer')), 'x', x0 - .12, 1, .05); wb(W, c - .52, c + .52, -.17, -.165, 0, 2.3, glass(), 0); area((x0 - .6, c, 1.3), (1, c, .4), 1.0, 2.1, 80, (.93, .97, 1))
    garden_view(W, -1.4, 1.3, 9, 12)
    with at(.15, -.35): arc_sofa(1.25, pi * .16, pi * .84, 'boucle', .92); [cushion((1.72 * math.cos(a), 1.72 * math.sin(a), .66), .44, .44, .15, c, (-.3, 0, a - pi / 2)) for a, c in ((pi * .28, 'rust cloth'), (pi * .36, 'sand cloth'), (pi * .72, 'ochre cloth'))]
    rug(-1.55, 1.85, -1.05, 1.0, 'plain'); drum(.1, .05, .42, .3, 'travertine'); drum(.62, -.3, .26, .42, 'travertine'); tea_tray(.1, .05, .30, .17); vase(.62, -.3, .42, 'ceramic', .6, 'olive')
    with at(-1.75, -.65, pi * .72): lounge_chair('rust cloth', 'oak')
    lathe([(.22, 0), (.3, .06), (.31, .2), (.26, .34), (.001, .36)], 'sand cloth', (1.55, -.85, .016)); tall_plant(-2.25, 1.85, 0, 1.35, 'clay'); pendant(.15, .1, 2.0, h, 'rattan', 'oak', 1.9); art(E, .3, 1.65, .9, 1.2, 14)
    ceiling(x0, x1, y0, y1, h, 0, [], 72); day((.72, .12, -.5), 5)
    return dict(cam=(.05, -1.8, 1.55), yaw=0., pitch=-.1, second='Alcôve', heights=[1.0, 1.5, 3.0], exposure=0.86)


def salon_cheminee():
    """High room around a stone-clad chimney, two sofas face to face."""
    x0, x1, y0, y1, h = -2.9, 2.9, -2.6, 2.8, 3.5; a, d = .95, .5
    floor(x0, x1, y0, y1); shell(x0, x1, y0, y1, h, e=[R(-1.4, 1.7, .4, 3.0)], s=[R(-.55, .55, 0, 2.4)]); N, W, E, S = ('y', y1, -1), ('x', x0, 1), ('x', x1, -1), ('y', y0, 1); C_ = ('y', y1 - d, -1)
    fire = R(-.62, .62, .42, .92); wall('y', y1 - d, -1, -a, a, h, [fire], thick=.12, group='mur2', edge='graphite'); wall('x', -a, -1, y1 - d, y1, h, thick=.05, group='mur2', edge='paint'); wall('x', a, 1, y1 - d, y1, h, thick=.05, group='mur2', edge='paint')
    box(-.7, .7, y1 - .1, y1 - .05, .3, 1.0, 'graphite', 0); box(-.7, .7, y1 - d + .1, y1 - .05, .36, .42, 'graphite', 0); box(-.7, .7, y1 - d + .1, y1 - .05, .92, .98, 'graphite', 0); frame(*C_[:1], C_[1] - .012, -1, fire, .02, .02, M('black metal'))
    g = np.random.default_rng(4)
    for k in range(4): bar((-.4 + k * .06, y1 - .3 + .04 * (k % 2), .46 + .045 * (k // 2)), (.35 + k * .03, y1 - .24 - .05 * (k % 2), .46 + .045 * (k // 2)), .03, 'bark')
    for k in range(15): x = -.42 + k * .06; q = .09 + .13 * g.random(); lathe([(.012, 0), (.024, q * .3), (.012, q * .7), (.001, q)], 'fire', (x, y1 - .27 + g.uniform(-.05, .05), .5))
    area((0, y1 - .3, .7), (0, 0, .3), 1.0, .3, 14, (1, .5, .2)); wb(C_, -1.6, 1.6, 0, .32, .1, .16, 'dark stone')
    for s in (-1, 1):                                    # shelves on each side, logs below
        u0, u1 = sorted((s * (a + .02), s * 2.55)); [wb(N, u0, u1, 0, .32, z, z + .04, 'walnuth') for z in (1.15, 1.75, 2.35)]; [wb(N, u0 + .04, u1 - .04, .02, .035, z - .01, z, 'led', 0) for z in (1.15, 1.75, 2.35)]
        books(N, u0 + .1, .16, 1.19, 14, 5 + s); dishes(N, u0 + .75, u1 - .1, .16, 1.19, 40 + s); dishes(N, u0 + .1, u0 + .8, .16, 1.79, 42 + s); books(N, u0 + .95, .16, 1.79, 10, 8 + s); vase(s * 1.5, y1 - .16, 2.39, 'clay', .8, 'pampas'); wb(N, u0, u1, 0, .42, 0, .55, 'walnut')
    bay(E, -1.4, 1.7, .4, 3.0, 3, light=190); garden_view(E, -1.4, 1.7, 9, 15); door(S, 0, .55, 2.4, 'walnut'); rug(-1.5, 1.5, -.75, 1.55, 'grey')
    with at(-2.35, .4, pi / 2): sofa(2.3, .95, 'sand cloth', 2, pillows=('boucle', 'green cloth'))
    with at(2.3, .4, -pi / 2): sofa(2.3, .95, 'sand cloth', 2, pillows=('rust cloth', 'boucle'))
    box(-.6, .6, .0, .75, .3, .36, 'dark stone', .006); [box(x - .02, x + .02, .05, .7, 0, .3, 'black metal') for x in (-.5, .5)]; vase(-.3, .45, .36, 'graphite', .75, 'olive'); fruit_bowl(.25, .35, .36, 'walnut', 'orange', .17); box(.0, .22, .1, .24, .36, .385, 'clay')
    pendant(0, .4, 2.55, h, 'ring', 'brass', 1.7); floor_lamp(-2.5, -1.15, 1.6, 'brass'); big_leaf(2.45, -1.6, 0, 1.3, 'graphite'); art(W, .4, 1.8, 1.3, .95, 21, 'black metal')
    ceiling(x0, x1, y0, y1, h, .55, [(-2.2, 2.4), (-.5, 2.0), (.5, 2.0), (2.2, 2.4)], 78); day((-.70, .12, -.55), 4.5)
    return dict(cam=(0, -1.85, 1.55), yaw=0., pitch=-.06, second='Cheminée', heights=[1.0, 1.5, 3.5], exposure=0.86)


# ================================================================ gardens

def interior_glow(x0, x1, y, h, depth=3.4, side=1):
    """The lit room behind a large window; `side` is the direction in which it lies along y."""
    Y = lambda a, b: sorted((y + side * a, y + side * b)); u0, u1, top, m = x0 - .6, x1 + .6, h + .3, (x0 + x1) / 2
    box(u0, u1, *Y(depth, depth + .1), -.1, top, 'paint', 0); box(u0, u1, *Y(.2, depth), -.12, 0, 'oakh', 0); box(u0, u1, *Y(.2, depth), top, top + .08, 'paint', 0)
    for u in (u0 - .1, u1): box(u, u + .1, *Y(.2, depth), -.1, top, 'paint', 0)
    area((m, y + side * depth / 2, top - .05), (m, y + side * depth / 2, 0), 2, 1.5, 70, (1, .83, .62))
    with at(m, y + side * (depth - .1), 0 if side > 0 else pi): sofa(min(2.4, x1 - x0), .9, 'sand cloth', 3)
    pendant(m, y + side * depth * .5, 1.9, top, 'globe', s=1.4); art(('y', y + side * depth, -side), m, 1.7, 1.2, .8, 9)


def villa_front(y, x0, x1, holes, h=3.3, upper=None, thick=.3):
    """A white cubic house front; the ground floor can be tiled."""
    wall('y', y, -1, x0, x1, h, holes, thick=thick, group='mur2', edge='facade'); box(x0 - .1, x1 + .1, y - 1.1, y + 8, h, h + .28, 'facade', .01)
    if upper: a, b = upper; box(a, b, y + .5, y + 8, h + .28, h + 3.5, 'facade', .01); box(a - .15, b + .15, y + .3, y + 8, h + 3.5, h + 3.68, 'facade', .01)


def garden_walls(x0, x1, y0, y1, h=2.1):
    wall('x', x0, 1, y0, y1, h, edge='facade'); wall('x', x1, -1, y0, y1, h, edge='facade'); wall('y', y0, 1, x0, x1, h, [R(-.6, .6, 0, h)], edge='facade'); box(-.6, .6, y0 - .1, y0 - .05, 0, h, 'black metal')
    for q in ((x0 - .22, x0 + .03, y0, y1), (x1 - .03, x1 + .22, y0, y1), (x0, x1, y0 - .22, y0 + .03)): box(*q, h, h + .06, 'travertine', .005)


def jardin_piscine():
    """A pool in front of a white villa in the manner of La Marsa or Hammamet."""
    x0, x1, y0, y1 = -5.2, 5.2, -3.6, 6.2; px0, px1, py0, py1 = -1.3, 4.0, .2, 3.4
    for q in ((-3.6, x1, y0 + 1.0, py0), (-3.6, x1, py1, y1), (-3.6, px0, py0, py1), (px1, x1, py0, py1)): floor(*q)
    lawn(x0, -3.6, y0, y1, 0, 900, 1); lawn(-3.6, x1, y0, y0 + 1.0, 0, 900, 2); garden_walls(x0, x1, y0, y1, 2.2)
    doors = R(-1.7, 2.6, 0, 2.6); villa_front(y1, x0, x1, [doors, R(3.5, 4.5, .9, 2.4)], upper=(-1.2, 5.2)); N = ('y', y1, -1); bay(N, -1.7, 2.6, 0, 2.6, 3); bay(N, 3.5, 4.5, .9, 2.4, 1); box(3.3, 4.7, y1 + .6, y1 + .7, .5, 2.8, 'graphite', 0); interior_glow(-1.7, 2.6, y1, 2.6)
    U = ('y', y1 + .5, -1); wb(U, .2, 3.6, 0, .02, 4.0, 6.2, 'window glass'); [wb(U, u, u + .05, 0, .04, 4.0, 6.2, 'alu') for u in (.2, 1.9, 3.55)]; claustra(U, -1.0, .0, 3.7, 6.6, 'facade', .33, -.02, .1)
    wb(U, -.9, 4.9, .0, .02, 3.6, 3.62, 'alu'); [bar((x, y1 - 1.0, 3.58), (x, y1 - 1.0, 4.5), .012, 'alu') for x in (-1.0, 1.1, 3.2, 5.2)]; box(-1.0, 5.2, y1 - 1.005, y1 - .995, 3.62, 4.46, glass(), 0); box(-1.0, 5.2, y1 - 1.03, y1 - .97, 4.46, 4.5, 'alu')
    # Pool: pale walls below the waterline
    pm = mat('pool', (.10, .42, .46), .3); box(px0, px1, py0, py1, -1.5, -1.4, pm, 0)
    for q in ((px0 - .1, px0, py0, py1), (px1, px1 + .1, py0, py1), (px0, px1, py0 - .1, py0), (px0, px1, py1, py1 + .1)): box(*q, -1.5, -.02, pm, 0)
    for q in ((px0 - .3, px1 + .3, py0 - .3, py0 + .02), (px0 - .3, px1 + .3, py1 - .02, py1 + .3), (px0 - .3, px0 + .02, py0, py1), (px1 - .02, px1 + .3, py0, py1)): box(*q, 0, .035, 'quartz', .008)
    w = D.materials.new('pool water'); w.use_nodes = True; p = next(n for n in w.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); p.inputs['Base Color'].default_value = (.05, .36, .42, 1); p.inputs['Roughness'].default_value = .02; p.inputs['Alpha'].default_value = .55
    nt = w.node_tree; nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2.6; bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .12; bp.inputs['Distance'].default_value = .05; co = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(co.outputs['Object'], nz.inputs['Vector']); nt.links.new(nz.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], p.inputs['Normal'])
    mesh([(px0, py0, -.09), (px1, py0, -.09), (px1, py1, -.09), (px0, py1, -.09)], [(0, 1, 2, 3)], w)
    for k, y in enumerate((1.0, 2.1)):
        with at(-3.15, y + .35, pi / 2 * .0 + pi / 2): lounger('boucle')
    drum(-2.6, 1.95 - .05, .2, .38, 'travertine'); lathe([(.04, 0), (.05, .12), (.045, .12), (.001, .01)], glass(), (-2.6, 1.9, .38)); bar((-3.35, 1.95, 0), (-3.35, 1.95, 2.6), .025, 'teak'); loft([(0, 0, 0, 1.35, 1.35, 2), (0, 0, .42, .04, .04, 2)], 'boucle', (-3.35, 1.95, 2.25), n=8, cap=(False, True)); cyl((-3.35, 1.95, .05), .3, .1, 'concrete')
    palm(-4.4, 4.6, 5.4, 0, 1.15, 2); palm(-4.6, -1.0, 4.2, 0, 1.0, 5); hedge(x0 + .1, x0 + .6, .2, 3.6, 1.3, 3); [blades(-4.4 + .25 * (k % 2), .6 + .7 * k, 0, .3, .75, 90, 'olive leaf', .02, k, .6) for k in range(4)]
    bougainvillea([(x1 - .15, 4.9, .1), (x1 - .15, 4.4, 1.3), (x1 - .2, 3.6, 2.2), (x1 - .2, 2.2, 2.4)], (.12, .4, .25), 3600); planter(4.45, x1 - .05, -.8, 1.9, .45, 'concrete'); [bush(4.8, -.45 + .7 * k, .4, .32, .7, 800, 'leaf', .07, k, 'jasmine') for k in range(4)]
    round_pot(-2.15, 5.7, .3, .55, 'concrete'); tree(-2.15, 5.7, .4, .72, n=2600, trunk=1.0); round_pot(3.05, 5.75, .28, .5, 'concrete'); blades(3.05, 5.75, .45, .3, .95, 60, 'leaf', .06, 4, .45); [wall_lamp(N, u, 2.05) for u in (-2.6, 3.05)]
    sky(); sun((.50, .38, -.74), 2.9)
    return dict(cam=(-1.9, -1.75, 1.6), yaw=.24, pitch=-.1, second='Façade', heights=[1.1, 1.6, 2.2], exposure=.8)


def jardin_pergola():
    """A garden terrace with a pergola, a summer kitchen and a long sofa."""
    x0, x1, y0, y1, h = -3.4, 3.8, -3.0, 2.9, 2.5
    floor(x0, 3.0, y0 + .6, y1); lawn(3.0, 12, y0 - 6, 12, 0, 700, 1); lawn(x0, 3.0, y0, y0 + .6, 0, 900, 3)
    wall('y', y1, -1, x0, 3.0, h, group='mur2', edge='facade'); wall('x', x0, 1, y0, y1, h, edge='facade'); wall('y', y0, 1, x0, 3.0, 2.0, edge='facade'); box(x0 - .2, 3.05, y1 - .03, y1 + .22, h, h + .06, 'travertine', .004); box(x0 - .2, x0 + .03, y0, y1, h, h + .06, 'travertine', .004)
    pergola(x0 + .12, 2.85, -.35, y1 - .12, 2.7, 'black metal', 'teaky', 30, posts=((1, 0), (1, 1), (0, 0)))
    N, W = ('y', y1, -1), ('x', x0, 1); units(N, -1.1, 2.4, 5, 'teak', top='dark stone', drawers=(1,), d=.65); box(-1.14, -1.1, y1 - .67, y1, 0, .89, 'dark stone'); box(2.4, 2.44, y1 - .67, y1, 0, .89, 'dark stone')
    box(.35, 1.25, y1 - .62, y1 - .06, .89, 1.0, 'steel', .01); o = loft([(0, 0, 0, .45, .27, 6), (0, 0, .12, .44, .25, 5), (0, 0, .22, .38, .16, 4)], 'graphite', (.8, y1 - .34, 1.0)); bar((.45, y1 - .66, 1.06), (1.15, y1 - .66, 1.06), .013, 'steel'); sink(N, -.55, .89, .5); board(.0, y1 - .3, .89, .1); fruit_bowl(1.75, y1 - .32, .89, 'ceramic'); bottles(2.1, y1 - .2, .89, ('olive', 'clay'))
    wb(N, -1.0, 2.3, 0, .22, 1.6, 1.64, 'teak'); dishes(N, -.95, .7, .11, 1.64, 6); [blades(1.1 + k * .4, y1 - .11, 1.76, .1, .32, 40, 'leaf', .02, k, .9) for k in range(3)]; [round_pot(1.1 + k * .4, y1 - .11, .08, .13, 'clay', 1.64) for k in range(3)]; wb(N, -.95, 2.25, .1, .112, 1.592, 1.6, 'led', 0)
    with at(x0 + .45, .95, pi / 2): outdoor_sofa(2.7, 'teak', 'boucle', ('rust cloth', 'sand cloth', 'green cloth'))
    rug(-2.45, .55, -.1, 1.75, 'lines'); box(-1.65, -.55, .45, 1.2, .28, .33, 'teak'); [box(x - .03, x + .03, y - .03, y + .03, 0, .28, 'teak') for x in (-1.58, -.62) for y in (.52, 1.13)]; tea_tray(-1.15, .8, .33, .17); vase(-.8, .95, .33, 'clay', .55, 'olive')
    with at(.35, .55, -pi / 2 - .2): lounge_chair('boucle', 'teak')
    [pendant(x, 1.0, 1.95, 2.72, 'rattan', 'teak', 1.15) for x in (-1.9, -.3)]; string_lights([(x0, -.35, 2.6), (.0, -.35, 2.65), (2.85, -.35, 2.7)], .2)
    planter(2.5, 3.0, -.0, 1.7, .5, 'concrete'); hedge(2.55, 2.95, .05, 1.65, .5, 4, .45); tree(5.2, 1.6, 0, 1.3, seed=3); palm(8.2, 5.0, 5.5, 0, 1.2, 3); box(12, 12.2, -8, 14, 0, 2.2, 'facade', 0); box(3, 12, 12, 12.2, 0, 2.2, 'facade', 0); [bush(11.2, -4 + 1.7 * k, 0, .9, 1.6, 900, 'leaf', .13, k, 'bract' if k % 3 == 1 else None) for k in range(9)]; [bush(4 + 1.6 * k, 11.3, 0, .9, 1.5, 900, 'leaf', .13, k + 20, 'jasmine' if k % 2 else None) for k in range(5)]
    round_pot(x0 + .45, 2.35, .28, .5, 'clay'); tree(x0 + .45, 2.35, .35, .62, n=2200, trunk=.95); bougainvillea([(x0 + .12, -1.9, .1), (x0 + .12, -1.6, 1.4), (x0 + .15, -1.0, 2.4), (x0 + .3, .2, 2.75)], (.1, .3, .2), 2600)
    sky(); sun((-.45, .40, -.72), 2.9)
    return dict(cam=(.35, -2.0, 1.58), yaw=-.12, pitch=-.1, second='Cuisine', heights=[1.1, 1.6, 2.5], exposure=.85)


def jardin_patio():
    """The courtyard house redrawn: glass on one side, a sheet of water, one olive tree."""
    x0, x1, y0, y1, h = -2.8, 2.8, -2.9, 2.9, 3.4
    floor(x0, x1, y0, y1); wall('y', y1, -1, x0, x1, h, [R(-.6, 2.4, 0, 2.6)], thick=.3, edge='facade'); wall('x', x0, 1, y0, y1, h, group='mur2', edge='facade'); wall('x', x1, -1, y0, y1, h, edge='facade'); wall('y', y0, 1, x0, x1, h, [R(-.5, .5, 0, 2.4)], edge='facade')
    N, W, E, S = ('y', y1, -1), ('x', x0, 1), ('x', x1, -1), ('y', y0, 1); door(S, 0, .5, 2.4, 'oak'); bay(N, -.6, 2.4, 0, 2.6, 2); interior_glow(-.6, 2.4, y1, 2.6)
    for q in ((x0 - .25, x0 + .04, y0, y1), (x1 - .04, x1 + .25, y0, y1), (x0, x1, y0 - .25, y0 + .04), (x0, x1, y1 - .04, y1 + .3)): box(*q, h, h + .08, 'travertine', .005)
    box(x0, x1, y1 + .4, y1 + 5, h, h + 2.6, 'facade', 0); wb(('y', y1 + .4, -1), -1.6, 1.8, 0, .02, 4.2, 5.4, 'window glass'); claustra(('y', y1 + .4, -1), 1.9, 2.7, 3.6, 5.8, 'facade', .27, 0, .1)
    # Water: a slot in the wall and a long black basin
    planter(x0, x0 + .62, -.9, 2.0, .38, 'dark stone'); box(x0 + .04, x0 + .58, -.86, 1.96, .31, .325, 'water', 0); wb(W, .0, 1.1, 0, .16, 2.05, 2.12, 'bronze')
    fm = D.materials.new('film'); fm.use_nodes = True; p = next(n for n in fm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); p.inputs['Base Color'].default_value = (.85, .93, .95, 1); p.inputs['Alpha'].default_value = .22; p.inputs['Roughness'].default_value = .05
    mesh([(x0 + .15 + .008 * math.sin(k * 1.7), .02 + 1.06 * k / 30, z) for k in range(31) for z in (.33, 2.06)], [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(30)], fm, True); area((x0 + .3, .55, .45), (x0, .55, 1.6), 1.0, .06, 1.8, (1, .85, .65))
    # Olive tree in a square bed with pebbles and light
    planter(-.55, .75, .55, 1.85, .4, 'travertine'); box(-.5, .7, .6, 1.8, .37, .385, 'gravel', 0); tree(.1, 1.2, .35, .95, n=5200, seed=6, trunk=1.45); [blades(.1 + .42 * math.cos(a), 1.2 + .42 * math.sin(a), .38, .13, .36, 45, 'olive leaf', .012, int(a * 5), .8) for a in np.linspace(0, 6.28, 6)]
    box(-.52, .72, .535, .55, .02, .035, 'led', 0)
    # Bench along the right wall, table
    box(x1 - .55, x1, -1.2, 1.9, .36, .42, 'teaky'); box(x1 - .5, x1, -1.15, 1.85, 0, .36, 'facade'); soft(x1 - .53, x1 - .02, -1.1, 1.8, .42, .5, 'boucle', .03); [cushion((x1 - .13, y, .72), .44, .44, .15, c, (-.22, 0, -pi / 2)) for y, c in ((-.7, 'rust cloth'), (-.15, 'boucle'), (1.3, 'green cloth'), (.8, 'sand cloth'))]
    drum(1.55, .15, .3, .4, 'travertine'); tea_tray(1.55, .15, .4, .15)
    with at(1.0, -.85, pi * .82): lounge_chair('boucle', 'teak')
    round_pot(-2.35, 2.45, .24, .45, 'concrete'); blades(-2.35, 2.45, .4, .25, 1.1, 40, 'leaf', .07, 8, .35); big_leaf(2.4, 2.45, 0, 1.2, 'concrete'); round_pot(-2.35, -1.5, .22, .4, 'clay'); bush(-2.35, -1.5, .35, .32, .6, 800, 'leaf', .07, 3, 'jasmine'); [wall_lamp(E, y, 2.1) for y in (-.9, 1.6)]
    sky(); sun((.42, .42, -.80), 2.9)
    return dict(cam=(-.35, -1.95, 1.55), yaw=-.42, pitch=-.08, second='Mur d’eau', heights=[1.1, 1.8, 3.4], exposure=.85)


def jardin_entree():
    """The front of the house: path, drive, planted beds and the façade that visitors see first."""
    x0, x1, y0, y1 = -5.0, 4.6, -3.4, 4.2
    floor(-1.2, 1.2, y0, y1); floor(-5.0, -1.9, y0, y1); floor(1.2, x1, y1 - 1.4, y1); lawn(1.2, x1, y0, y1 - 1.4, 0, 900, 1); lawn(-1.9, -1.2, y0, y1, 0, 900, 2)
    garden_walls(x0, x1, y0, y1, 2.0); villa_front(y1, x0, x1, [R(-4.6, -2.1, 0, 2.4), R(-.65, .65, 0, 2.6), R(1.9, 4.0, .5, 2.5)], upper=(-1.6, 4.6)); N = ('y', y1, -1)
    for k in range(8): wb(N, -4.6, -2.1, -.12, -.08, .3 * k + .004, .3 * (k + 1) - .004, 'graphite', .003)
    slats(('y', y1 + .1, -1), -.65, .45, 0, 2.6, 'walnut', .06, .05); wb(N, .45, .65, -.12, -.1, 0, 2.6, 'window glass', 0); bar((.3, y1 - .0, .7), (.3, y1 - .0, 1.9), .016, 'brass'); [wb(N, .285, .315, -.06, .0, z, z + .03, 'brass') for z in (.75, 1.82)]; frame('y', y1 - .03, -1, R(-.65, .65, 0, 2.6), .09, .05, M('black metal'))
    bay(N, 1.9, 4.0, .5, 2.5, 2); box(1.6, 4.3, y1 + 1.6, y1 + 1.7, 0, 3.2, 'paint', 0); area((2.95, y1 + .9, 2.9), (2.95, y1 + 1, 0), 1.5, .8, 30, (1, .83, .62)); curtain(('y', y1 + .3, -1), 1.9, 2.5, .4, 2.6, d=.0); curtain(('y', y1 + .3, -1), 3.4, 4.0, .4, 2.6, d=.0)
    U = ('y', y1 + .5, -1); wb(U, 1.2, 3.8, 0, .02, 4.2, 6.2, 'window glass'); [wb(U, u, u + .05, 0, .04, 4.2, 6.2, 'alu') for u in (1.2, 2.5, 3.75)]; claustra(U, -1.35, .45, 3.75, 6.6, 'facade', .36, -.02, .12); wb(U, -1.35, .45, -.1, -.05, 3.7, 6.7, 'graphite', 0)
    [wall_lamp(N, u, 1.95) for u in (-1.05, 1.05)]; [wb(N, .8, 1.0, 0, .02, 1.2, 1.4, 'black metal') for _ in (0,)]; soft(-.45, .45, y1 - .7, y1 - .15, 0, .02, 'graphite', .008)
    for q in ((1.2, 1.5, y0, y1 - 1.4), (-1.5, -1.2, y0, y1 - .3)):                                  # low planting along the path
        for k in range(12): y = q[2] + .3 + k * .52; (y < q[3] - .1) and blades((q[0] + q[1]) / 2, y, 0, .16, .42, 60, 'olive leaf' if k % 2 else 'leaf', .012, k, .8)
    for y in (-2, -.4, 1.2, 2.6): [box(x - .04, x + .04, y - .04, y + .04, 0, .5, 'black metal') or box(x - .042, x + .042, y - .042, y + .042, .42, .47, 'opal lamp', 0) for x in (1.32,)]
    tree(3.2, .7, 0, 1.15, n=6000, seed=4, trunk=1.3); cyl((3.2, .7, .01), .6, .03, 'gravel'); palm(4.0, 2.0 - .3, 4.6, 0, 1.0, 7); round_pot(1.35, y1 - .4, .24, .5, 'concrete'); tree(1.35, y1 - .4, .42, .5, n=1800, trunk=1.0); hedge(x1 - .5, x1 - .1, -2.9, 1.0, 1.1, 5); [bush(2.1 + .45 * (k % 3), -1.2 + .5 * k, 0, .28, .5, 600, 'leaf', .06, k, ('bract', 'jasmine')[k % 2]) for k in range(4)]
    bougainvillea([(x0 + .15, -1.8, .1), (x0 + .15, -1.4, 1.4), (x0 + .2, -.6, 2.05), (x0 + .2, .9, 2.2)], (.12, .4, .22), 3000)
    sky(); sun((.40, .48, -.72), 2.9)
    return dict(cam=(.45, -1.9, 1.6), yaw=-.03, pitch=-.03, second='Façade', heights=[1.1, 1.5, 2.0], exposure=.8)


# ================================================================ balconies

def glass_rail(a, b, z=0., h=1.05, m='alu'):
    """Frameless glass set in a metal foot, with a slim handrail."""
    a, b = Vector((*a, z)), Vector((*b, z)); d = (b - a).normalized(); L = (b - a).length; n = max(1, round(L / 1.25)); x = abs(d.x) > .5
    def seg(p, q, w, z0, z1, mm, bv=.003): box(min(p.x, q.x) - (0 if x else w), max(p.x, q.x) + (0 if x else w), min(p.y, q.y) - (w if x else 0), max(p.y, q.y) + (w if x else 0), z0, z1, mm, bv)
    seg(a, b, .03, z, z + .1, m); seg(a, b, .022, z + h - .02, z + h + .015, m)
    for i in range(n): p, q = a + d * (L * i / n + .012), a + d * (L * (i + 1) / n - .012); seg(p, q, .005, z + .1, z + h - .02, glass(), 0)


def balcon_mer():
    """A deep villa balcony with a glass rail over the gulf."""
    x0, x1, y0, y1, h = -2.8, 2.8, -1.5, 1.6, 2.8
    floor(x0, x1, y0, y1); wall('y', y0, 1, x0, x1, h, [R(-1.3, 1.9, 0, 2.45)], edge='facade'); wall('x', x0, 1, y0, y1, h, group='mur2', edge='facade'); S = ('y', y0, 1); bay(S, -1.3, 1.9, 0, 2.45, 2); interior_glow(-1.3, 1.9, y0, 2.45, side=-1); curtain(('y', y0 - .25, 1), -1.3, -.6, 0, 2.5, d=0); curtain(('y', y0 - .25, 1), 1.2, 1.9, 0, 2.5, d=0)
    box(x0 - .3, x1 + .3, y0 - .3, y1 + .15, h, h + .25, 'facade', .01); [(cyl((x, .6, h - .002), .05, .006, 'black metal'), cyl((x, .6, h - .005), .036, .006, 'spot')) for x in (-1.8, -.6, .6, 1.8)]
    box(x0 - .3, x1 + .1, y1, y1 + .12, -.3, 0, 'facade', .004); glass_rail((x0, y1 + .05), (x1 + .05, y1 + .05)); glass_rail((x1 + .05, y1 + .05), (x1 + .05, y0)); box(x1, x1 + .12, y0, y1 + .12, -.3, 0, 'facade', .004)
    with at(x0 + .12, .1, pi / 2): outdoor_sofa(2.3, 'teak', 'boucle', ('rust cloth', 'sand cloth', 'night cloth'))
    rug(-1.85, .25, -.75, 1.0, 'lines'); drum(-1.05, .2, .38, .3, 'travertine'); tea_tray(-1.05, .2, .3, .17); drum(-.62, -.35, .22, .42, 'teak')
    with at(.35, .75, -pi / 2 + .35): lounge_chair('boucle', 'teak')
    round_pot(x0 + .4, 1.28, .22, .45, 'concrete'); tree(x0 + .4, 1.28, .35, .55, n=2200, trunk=1.0); round_pot(2.4, 1.15, .24, .48, 'concrete'); blades(2.4, 1.15, .42, .28, .85, 55, 'leaf', .06, 5, .5); round_pot(2.42, .55, .17, .32, 'clay'); bush(2.42, .55, .3, .26, .5, 600, 'leaf', .06, 6, 'jasmine'); wall_lamp(('x', x0, 1), 1.15 - 2.4, 1.9)
    r = np.random.default_rng(8)
    for k in range(70):
        bx, by = r.uniform(-34, 40), r.uniform(12, 42); w, d, t = r.uniform(4, 8), r.uniform(4, 7), r.uniform(3, 6.2); base = -7 - by * .28; box(bx - w / 2, bx + w / 2, by - d / 2, by + d / 2, base - 8, base + t, 'house', .02); box(bx - w * .35, bx + w * .2, by - d / 2 - .03, by - d / 2, base + t - 2.6, base + t - .7, 'window glass', 0)
        if r.random() < .45: leaves(blob((bx + w * .7, by - d * .6, base + t * .5), (1.6, 1.6, 2), 500, k), .5, 'leaf', seed=k)
    sea(); coast(); sky(); sun((.35, -.55, -.60), 2.8)
    return dict(cam=(.75, -.75, 1.52), yaw=-.92, pitch=-.12, second='Fond', heights=[1.1, 1.8, 2.8], exposure=.82)


def balcon_ville():
    """The narrow balcony of a city apartment: two chairs, plants, the street below."""
    x0, x1, y0, y1, h = -1.9, 1.9, -.85, .85, 2.7; p = .55
    floor(x0, x1, y0, y1); wall('y', y0, 1, x0, x1, h, [R(-.6, 1.2, 0, 2.3)], edge='facade'); wall('x', x0, 1, y0, y1, h, edge='facade'); wall('x', x1, -1, y0, y1, h, edge='facade'); wall('y', y1, -1, x0, x1, p, thick=.14, group='mur2', edge='facade')
    box(x0, x1, y1 - .03, y1 + .17, p, p + .035, 'travertine', .004); box(x0 - .2, x1 + .2, y0 - .2, y1 + .2, h, h + .2, 'facade', 0); S = ('y', y0, 1); bay(S, -.6, 1.2, 0, 2.3, 2, 'white lacquer'); interior_glow(-.6, 1.2, y0, 2.3, side=-1); curtain(('y', y0 - .22, 1), -.6, .0, 0, 2.35, d=0)
    for z in (p + .12, 1.05): box(x0, x1, y1 + .05, y1 + .09, z, z + .03, 'black metal', .003)
    for k in range(31): x = x0 + .06 + k * .122; box(x - .007, x + .007, y1 + .06, y1 + .08, p + .14, 1.06, 'black metal', 0)
    # Folding table and chairs
    tx, ty = .55, .32; cyl((tx, ty, .72), .3, .02, 'teak', n=60); [bar((tx + s * .2, ty - .18, .71), (tx - s * .2, ty + .18, 0), .01, 'black metal') for s in (-1, 1)]; tea_tray(tx, ty, .73, .14)
    for cx, cy, r in ((-.12, .3, pi / 2 + .1), (1.22, .3, -pi / 2 - .1)):
        with at(cx, cy, r):
            [box(-.2, .2, -.19 + k * .075, -.13 + k * .075, .44, .455, 'teak', .003) for k in range(5)]; [box(-.2, .2, .18, .195, .62 + k * .1, .69 + k * .1, 'teak', .003) for k in range(2)]
            for s in (-1, 1): bar((s * .21, .2, .86), (s * .21, -.2, 0), .009, 'black metal'); bar((s * .19, -.18, .45), (s * .19, .22, 0), .009, 'black metal')
            soft(-.19, .19, -.19, .17, .455, .49, 'rust cloth', .015)
    for k, (x, m, f) in enumerate([(-1.45, 'black metal', 'bract'), (-.75, 'black metal', None), (.0, 'black metal', 'jasmine')]):
        box(x - .3, x + .3, y1 + .1, y1 + .27, .82, 1.0, m, .004); [bush(x - .18 + q * .18, y1 + .18, .96, .13, .28, 300, 'leaf', .045, k * 4 + q, f) for q in range(3)]
    round_pot(-1.55, .45, .2, .4, 'concrete'); tree(-1.55, .45, .33, .5, n=1900, trunk=1.0); round_pot(-1.1, .55, .13, .24, 'clay'); blades(-1.1, .55, .22, .14, .5, 30, 'leaf', .045, 2, .25); round_pot(1.62, .55, .16, .3, 'clay'); bush(1.62, .55, .27, .24, .45, 500, 'leaf', .055, 4, 'jasmine')
    W = ('x', x0, 1); [wb(W, -.5, .4, 0, .16, z, z + .025, 'teaky') for z in (1.25, 1.7)]; [(round_pot(x0 + .08, y, .06, .1, 'clay', z), blades(x0 + .08, y, z + .09, .08, .22, 40, 'leaf', .014, int(y * 10 + z + 9), 1.1)) for y, z in ((-.35, 1.275), (0, 1.275), (.28, 1.275), (-.2, 1.725), (.2, 1.725))]
    rug(-.75, 1.7, -.55, .1, 'lines'); string_lights([(x0, .7, 2.6), (0, .7, 2.62), (x1, .7, 2.6)], .14, 7); wall_lamp(S, 1.5, 1.95)
    city(-13, 16, 90, 75, 3, 46); sky(); sun((.42, -.50, -.62), 2.7)
    return dict(cam=(-.25, -.52, 1.52), yaw=.30, pitch=-.3, second='Muret', heights=[1.1, 1.8, 2.7], exposure=.82)


def balcon_loggia():
    """A balcony closed by glazing, made into a small winter garden for reading."""
    x0, x1, y0, y1, h = -1.8, 1.8, -1.05, 1.0, 2.65; p = .75
    floor(x0, x1, y0, y1); wall('y', y0, 1, x0, x1, h, [R(-.35, 1.35, 0, 2.25)], edge='paint'); wall('x', x0, 1, y0, y1, h, edge='paint'); wall('x', x1, -1, y0, y1, h, edge='paint'); wall('y', y1, -1, x0, x1, p, thick=.16, group='mur2', edge='paint')
    N, S, W, E = ('y', y1, -1), ('y', y0, 1), ('x', x0, 1), ('x', x1, -1); box(x0, x1, y1 - .06, y1 + .18, p, p + .035, 'oakh', .004); bay(N, x0, x1, p + .035, h, 4, 'black metal', 42); bay(S, -.35, 1.35, 0, 2.25, 2, 'black metal'); interior_glow(-.35, 1.35, y0, 2.25, side=-1)
    ceiling(x0, x1, y0, y1, h, 0, [(-1.0, .3), (1.0, .3)], 9)
    # Daybed at the left end, with drawers and books above
    box(x0, x0 + .82, y0 + .02, y1 - .02, 0, .34, 'oak'); [box(x0 + .82, x0 + .835, y0 + .03 + k * .67, y0 + .69 + k * .67, .04, .32, 'oak', .003) for k in range(3)]; soft(x0 + .01, x0 + .82, y0 + .03, y1 - .03, .34, .48, 'boucle', .045); [cushion((x0 + .14, y, .72), .46, .46, .16, c, (-.2, 0, pi / 2)) for y, c in ((-.7, 'green cloth'), (-.2, 'boucle'), (.3, 'rust cloth'), (.72, 'sand cloth'))]
    wb(W, -.9, .85, 0, .2, 1.7, 1.73, 'oaky'); books(W, -.8, .1, 1.73, 16, 6); vase(x0 + .1, .55, 1.73, 'clay', .55, 'olive'); wall_lamp(W, 0, 1.45, h=.18)
    drum(-.62, .2, .22, .42, 'travertine'); tea_tray(-.62, .2, .42, .13); rug(-.85, 1.0, -.65, .55, 'berber')
    with at(1.25, -.1, -pi / 2 - .35 + .1): lounge_chair('tan leather', 'oak')
    big_leaf(1.5, .72, 0, 1.05, 'clay'); round_pot(.85, .72, .15, .28, 'concrete'); blades(.85, .72, .25, .16, .6, 34, 'leaf', .05, 3, .22); [(round_pot(x, y1 + .02, .06, .1, m, p + .035), bush(x, y1 + .02, p + .12, .09, .2, 160, 'leaf', .04, k, f)) for k, (x, m, f) in enumerate([(-.75, 'clay', 'jasmine'), (-.35, 'concrete', None), (.05, 'clay', 'bract'), (.45, 'ceramic', None)])]
    pendant(.35, .55, 1.95, h, 'rattan', 'oak', .9)
    city(-13, 18, 95, 75, 5, 46); sky(); sun((-.38, -.55, -.62), 3.6)
    return dict(cam=(.45, -.62, 1.5), yaw=-.42, pitch=-.24, second='Allège', heights=[1.1, 1.8, 2.65])


def balcon_toit():
    """A roof terrace: pergola, long sofa and barbecue above the white town and the sea."""
    x0, x1, y0, y1, p = -4.0, 4.0, -3.0, 3.2, .95
    floor(x0, x1, y0, y1); wall('y', y0, 1, x0, x1, 2.9, [R(-.55, .55, 0, 2.2)], edge='facade'); wall('x', x0, 1, y0, y1, 2.4, edge='facade'); door(('y', y0, 1), 0, .55, 2.2, 'graphite')
    wall('y', y1, -1, x0, x1, p, thick=.18, group='mur2', edge='facade'); wall('x', x1, -1, y0, y1, p, thick=.18, group='mur2', edge='facade'); box(x0, x1 + .22, y1 - .04, y1 + .22, p, p + .05, 'travertine', .005); box(x1 - .04, x1 + .22, y0, y1, p, p + .05, 'travertine', .005); box(x0 - .22, x0 + .03, y0, y1 + .2, 2.4, 2.46, 'travertine', .005); box(x0 - .2, x1 + .3, y0 - 3, y0 + .5, 2.9, 3.1, 'facade', .01)
    pergola(-3.75, .35, .15, 2.95, 2.55, 'black metal', 'teaky', 24, posts=((0, 0), (0, 1), (1, 1)))
    with at(-1.75, 2.75): outdoor_sofa(3.2, 'teak', 'boucle', ('rust cloth', 'sand cloth', 'green cloth'))
    with at(-3.55, 1.0, pi / 2): outdoor_sofa(1.55, 'teak', 'boucle', ('sand cloth',))
    rug(-3.0, .1, .1, 2.0, 'berber'); drum(-1.45, 1.15, .45, .32, 'travertine'); drum(-.75, .75, .28, .42, 'travertine'); tea_tray(-1.45, 1.15, .32, .18); vase(-.75, .75, .42, 'clay', .55, 'olive')
    with at(.1, .75, -pi / 2 - .35): lounge_chair('boucle', 'teak')
    pendant(-1.7, 1.4, 1.95, 2.6, 'rattan', 'teak', 1.5); string_lights([(.35, .15, 2.65), (2.2, 1.5, 2.6), (4.0, 3.2, 2.5)], .2, 9); bar((4.08, 3.28, p), (4.08, 3.28, 2.5), .02, 'black metal')
    # Dining side
    box(1.35, 3.05, .35, 1.25, .71, .75, 'teak', .006); [box(x - .035, x + .035, y - .035, y + .035, 0, .71, 'black metal') for x in (1.45, 2.95) for y in (.45, 1.15)]
    for x in (1.8, 2.6): chair(x, 1.5, 0, 'sand cloth', 'teak'); chair(x, .1, pi, 'sand cloth', 'teak')
    fruit_bowl(2.2, .8, .75, 'clay'); lathe([(.04, 0), (.05, .16), (.03, .22), (.032, .25), (.001, .25)], 'glaze green', (1.75, .85, .75))
    planter(1.0, 3.5, 2.75, 3.15, .55, 'concrete'); [blades(1.2 + .3 * k, 2.95, .5, .2, .7, 60, 'olive leaf' if k % 2 else 'leaf', .016, k, .7) for k in range(8)]; round_pot(3.55, -.6, .28, .52, 'concrete'); tree(3.55, -.6, .42, .72, n=2600, trunk=1.0); round_pot(3.6, 1.95, .24, .45, 'clay'); bush(3.6, 1.95, .4, .36, .7, 900, 'leaf', .07, 3, 'bract'); round_pot(-3.55, -.6, .26, .48, 'clay'); bush(-3.55, -.6, .42, .4, .8, 900, 'leaf', .07, 9, 'jasmine'); [wall_lamp(('y', y0, 1), u, 1.9) for u in (-1.0, 1.0)]
    r = np.random.default_rng(8)
    for k in range(80):
        bx, by = r.uniform(-40, 46), r.uniform(9, 44); w, d, t = r.uniform(4, 8), r.uniform(4, 7), r.uniform(3, 6.2); base = -7.5 - by * .22; box(bx - w / 2, bx + w / 2, by - d / 2, by + d / 2, base - 8, base + t, 'house', .02); box(bx - w * .35, bx + w * .2, by - d / 2 - .03, by - d / 2, base + t - 2.6, base + t - .7, 'window glass', 0)
        if r.random() < .4: leaves(blob((bx + w * .7, by - d * .6, base + t * .5), (1.6, 1.6, 2), 500, k), .5, 'leaf', seed=k)
    sea(); coast(); sky(); sun((.42, -.48, -.66), 2.8)
    return dict(cam=(.45, -1.7, 1.6), yaw=-.12, pitch=-.12, second='Muret', heights=[1.1, 1.6, 2.9], exposure=.82)


ROOMS = [salle_de_bain_zen, salle_de_bain_hotel, salle_de_bain_compacte, salle_de_bain_spa, cuisine_en_l, cuisine_jardin, cuisine_en_u, cuisine_bleue, cuisine_banquette,
         salon_villa, salon_appartement, salon_arches, salon_cheminee, jardin_piscine, jardin_pergola, jardin_patio, jardin_entree, balcon_mer, balcon_ville, balcon_loggia, balcon_toit]
