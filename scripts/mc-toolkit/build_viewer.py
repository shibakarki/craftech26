#!/usr/bin/env python3
"""Builds the 3D data (js/data/world.js) and adds icons to the catalog (js/data/catalog.js).

usage: python3 build_viewer.py <repo> js/data/catalog.js js/data/world.js

* the item catalog (names, inventory icons) is read from catalog.js, so run build_catalog.py first
* the in-world models come from the repo's blockstates/ + models/ (what the game renders when the block is placed)
* chests, shulker boxes, banners, heads, conduit, decorated pot and copper golem statues are drawn by the game from
  entity textures, so they are rebuilt here as plain boxes (same element format as block models)
"""
import json, math, os, re, sys
from collections import OrderedDict

REPO = sys.argv[1] if len(sys.argv) > 1 else '.'
BUILDER = sys.argv[2] if len(sys.argv) > 2 else 'js/data/catalog.js'
VIEWER = sys.argv[3] if len(sys.argv) > 3 else 'js/data/world.js'

try:
    from PIL import Image
except ImportError:
    Image = None


def jload(p):
    with open(p, encoding='utf-8') as f:
        return json.load(f)


def sn(s):
    return s.split(':', 1)[1] if isinstance(s, str) and s.startswith('minecraft:') else s


items_png = {f[:-4] for f in os.listdir(f'{REPO}/items') if f.endswith('.png')}
blocks_png = {f[:-4] for f in os.listdir(f'{REPO}/blocks') if f.endswith('.png')}
ENT_DIR = f'{REPO}/textures/entity'

_mc = {}


def lm(n):
    n = sn(n)
    if n not in _mc:
        p = f'{REPO}/models/{n}.json'
        _mc[n] = jload(p) if os.path.exists(p) else None
    return _mc[n]


def chain(n):
    tx, els, names, cur, g = {}, None, [], sn(n), 0
    while cur and g < 20:
        g += 1
        names.append(cur)
        m = lm(cur)
        if m is None:
            break
        for k, v in (m.get('textures') or {}).items():
            tx.setdefault(k, v)
        if els is None and m.get('elements'):
            els = m['elements']
        cur = sn(m['parent']) if m.get('parent') else None
    return tx, els, names


def deref(tx, ref):
    seen = 0
    if isinstance(ref, dict):
        ref = ref.get('sprite')
    while isinstance(ref, str) and ref.startswith('#') and seen < 10:
        ref = tx.get(ref[1:])
        if isinstance(ref, dict):
            ref = ref.get('sprite')
        seen += 1
    if not isinstance(ref, str) or ref.startswith('#'):
        return None
    return sn(ref)


def tkey(ref):
    if not ref:
        return None
    if ref.startswith('block/') and ref[6:] in blocks_png:
        return 'b:' + ref[6:]
    if ref.startswith('item/') and ref[5:] in items_png:
        return 'i:' + ref[5:]
    return None


# ---------- tints ----------
def colormap(name, temp, down):
    p = f'{REPO}/textures/colormap/{name}.png'
    if Image is None or not os.path.exists(p):
        return None
    im = Image.open(p).convert('RGB')
    temp = max(0., min(1., temp))
    down = max(0., min(1., down)) * temp
    r, g, b = im.getpixel((min(int((1 - temp) * 255), im.width - 1), min(int((1 - down) * 255), im.height - 1)))
    return '#%02x%02x%02x' % (r, g, b)


def tint_color(t):
    ty = sn(t.get('type', ''))
    if ty == 'constant':
        return '#%06x' % (int(t['value']) & 0xFFFFFF)
    if ty in ('grass', 'foliage', 'dry_foliage'):
        if ty == 'dry_foliage' and 'default' in t:
            return '#%06x' % (int(t['default']) & 0xFFFFFF)
        return colormap(ty, float(t.get('temperature', .8)), float(t.get('downfall', .4))) or ('#91bd59' if ty == 'grass' else '#77ab2f')
    if 'default' in t:
        return '#%06x' % (int(t['default']) & 0xFFFFFF)
    return None


def models_of(node, depth=0, tr=None):
    """All model nodes an item definition can show at once (composites) with their translation."""
    if not isinstance(node, dict) or depth > 8:
        return []
    ty = sn(node.get('type', ''))
    t = (node.get('transformation') or {}).get('translation') or tr
    if ty == 'model':
        return [(node['model'], node.get('tints') or [], t if 'transformation' in node else tr)]
    if ty == 'composite':
        out = []
        for m in node.get('models', []):
            out += models_of(m, depth + 1, tr)
        return out
    if ty == 'select':
        if node.get('fallback'):
            return models_of(node['fallback'], depth + 1, tr)
        for c in node.get('cases', []):
            r = models_of(c.get('model'), depth + 1, tr)
            if r:
                return r
    if ty == 'condition':
        for k in ('on_false', 'on_true'):
            if node.get(k):
                r = models_of(node[k], depth + 1, tr)
                if r:
                    return r
    if ty == 'range_dispatch':
        if node.get('fallback'):
            return models_of(node['fallback'], depth + 1, tr)
        for e in node.get('entries', []):
            r = models_of(e.get('model'), depth + 1, tr)
            if r:
                return r
    return []


def special_of(node, depth=0):
    if not isinstance(node, dict) or depth > 8:
        return None
    ty = sn(node.get('type', ''))
    if ty == 'special':
        return node
    for k in ('fallback', 'on_false', 'on_true'):
        if isinstance(node.get(k), dict):
            r = special_of(node[k], depth + 1)
            if r:
                return r
    for c in node.get('cases', []) + node.get('entries', []):
        r = special_of(c.get('model'), depth + 1)
        if r:
            return r
    for m in node.get('models', []):
        r = special_of(m, depth + 1)
        if r:
            return r
    return None


# ---------- default block state ----------
DEFAULT = {'facing': 'north', 'half': 'bottom', 'shape': 'straight', 'open': 'false', 'powered': 'false', 'lit': 'false',
           'waterlogged': 'false', 'type': 'bottom', 'face': 'floor', 'attachment': 'floor', 'axis': 'y', 'age': '0',
           'hinge': 'left', 'part': 'foot', 'up': 'true', 'snowy': 'false', 'extended': 'false', 'occupied': 'false',
           'persistent': 'false', 'distance': '7', 'bites': '0', 'level': '0', 'layers': '1', 'stage': '0',
           'rotation': '0', 'berries': 'false', 'hanging': 'false', 'bottom': 'false', 'in_wall': 'false',
           'inverted': 'false', 'eggs': '1', 'hatch': '0', 'candles': '1', 'charges': '0', 'power': '0', 'delay': '1',
           'locked': 'false', 'mode': 'compare', 'honey_level': '0', 'tilt': 'none', 'orientation': 'north_up',
           'conditional': 'false', 'enabled': 'true', 'triggered': 'false', 'has_book': 'false', 'disarmed': 'false',
           'attached': 'false', 'eye': 'false', 'signal_fire': 'false', 'sculk_sensor_phase': 'inactive',
           'bloom': 'false', 'can_summon': 'false', 'shrieking': 'false', 'dusted': '0', 'cracked': 'false',
           'flower_amount': '1', 'segment_amount': '1', 'vertical_direction': 'up', 'thickness': 'tip',
           'ominous': 'false', 'trial_spawner_state': 'inactive', 'vault_state': 'inactive'}


OV = {}


def score(key):
    if key == '':
        return 0
    s = 0
    for kv in key.split(','):
        k, v = kv.split('=')
        s += 1 if OV.get(k, DEFAULT.get(k)) == v else -1
    return s


def pick_variant(vs, want=None):
    best, bs = None, -99
    for k, v in vs.items():
        if want and not all(f'{a}={b}' in k.split(',') for a, b in want.items()):
            continue
        sc = score(k)
        if sc > bs:
            best, bs = k, sc
    return best


def first(v):
    return v[0] if isinstance(v, list) else v


def when_ok(w):
    if 'OR' in w:
        return any(when_ok(x) for x in w['OR'])
    if 'AND' in w:
        return all(when_ok(x) for x in w['AND'])
    return all(OV.get(k, DEFAULT.get(k, 'false')) in str(v).split('|') for k, v in w.items())


def parts_for(i):
    p = f'{REPO}/blockstates/{i}.json'
    if not os.path.exists(p):
        return []
    j = jload(p)
    parts = []
    if 'variants' in j:
        vs = j['variants']
        if any('half=lower' in k for k in vs) and any('half=upper' in k for k in vs):
            for half, dy in (('lower', 0), ('upper', 1)):
                k = pick_variant(vs, {'half': half})
                if k is not None:
                    a = first(vs[k])
                    parts.append((a['model'], a.get('x', 0), a.get('y', 0), 0, dy, 0))
        else:
            k = pick_variant(vs)
            if k is not None:
                a = first(vs[k])
                parts.append((a['model'], a.get('x', 0), a.get('y', 0), 0, 0, 0))
    else:
        for pp in j['multipart']:
            if 'when' in pp and not when_ok(pp['when']):
                continue
            a = first(pp['apply'])
            parts.append((a['model'], a.get('x', 0), a.get('y', 0), 0, 0, 0))
        if not parts and j['multipart']:
            a = first(j['multipart'][0]['apply'])
            parts.append((a['model'], a.get('x', 0), a.get('y', 0), 0, 0, 0))
    return parts


# ---------- compact model table ----------
TEX = []        # texture keys, referenced by index
TEXI = {}
MODELS = []     # model id -> [elements]
MODELI = {}
FACES = ('north', 'east', 'south', 'west', 'up', 'down')


def ti(k):
    if k not in TEXI:
        TEXI[k] = len(TEX)
        TEX.append(k)
    return TEXI[k]


def num(v):
    v = round(float(v), 3)
    return int(v) if v == int(v) else v


def pack_elements(els, tx):
    out = []
    for el in els:
        faces = []
        any_face = False
        for fn in FACES:
            fd = (el.get('faces') or {}).get(fn)
            if not fd:
                faces.append(0)
                continue
            k = tkey(deref(tx, fd.get('texture')))
            if k is None and isinstance(fd.get('texture'), str):
                k = deref(tx, fd['texture'])
                k = k if k and k.startswith('e:') else None
            if not k:
                faces.append(0)
                continue
            any_face = True
            f = [ti(k)]
            uv = fd.get('uv')
            f.append([num(x) for x in uv] if uv else 0)
            f.append(int(fd.get('rotation', 0) or 0))
            f.append(fd['tintindex'] if fd.get('tintindex') is not None else -1)
            if f[3] == -1:
                f.pop()
                if f[2] == 0:
                    f.pop()
                    if f[1] == 0:
                        f.pop()
            faces.append(f)
        if not any_face:
            continue
        e = [[num(x) for x in el['from']], [num(x) for x in el['to']], faces]
        r = el.get('rotation')
        rot = [[num(x) for x in r['origin']], r['axis'], num(r['angle']), 1 if r.get('rescale') else 0] if (r and r.get('angle')) else 0
        e += [rot, 1 if el.get('shade') is False else 0]
        while e and e[-1] == 0:
            e.pop()
        out.append(e)
    return out


def model_id(name):
    tx, els, names = chain(name)
    if not els:
        return None
    packed = pack_elements(els, tx)
    if not packed:
        return None
    s = json.dumps(packed, separators=(',', ':'))
    if s not in MODELI:
        MODELI[s] = len(MODELS)
        MODELS.append(packed)
    return MODELI[s]


# ---------- entity-drawn blocks as boxes ----------
def etex(path):
    return 'e:' + path if os.path.exists(f'{ENT_DIR}/{path}.png') else None


def esize(path):
    if Image is None:
        return 64, 64
    return Image.open(f'{ENT_DIR}/{path}.png').size


def box(path, pos, size, uv, off=(0, 0, 0), flip_top=False, tint=-1, sheet=None):
    """Entity-model cuboid -> block-model element with the standard cross-shaped UV layout."""
    tw, th = sheet or esize(path)
    x, y, z = pos
    w, h, d = size
    u, v = uv
    k = ti('e:' + path)
    sx, sy = 16.0 / tw, 16.0 / th

    def f(a, b, c, dd):
        return [k, [num(a * sx), num(b * sy), num(c * sx), num(dd * sy)], 0, tint]
    top = f(u + d, v, u + d + w, v + d)
    bot = f(u + d + w, v, u + d + 2 * w, v + d)
    if flip_top:
        top, bot = bot, top
    faces = [f(u + 2 * d + w, v + d, u + 2 * d + 2 * w, v + d + h),   # north
             f(u + d + w, v + d, u + 2 * d + w, v + d + h),           # east
             f(u + d, v + d, u + d + w, v + d + h),                   # south
             f(u, v + d, u + d, v + d + h),                           # west
             top, bot]
    return [[num(x + off[0]), num(y + off[1]), num(z + off[2])], [num(x + w + off[0]), num(y + h + off[1]), num(z + d + off[2])], faces]


def add_model(els):
    s = json.dumps(els, separators=(',', ':'))
    if s not in MODELI:
        MODELI[s] = len(MODELS)
        MODELS.append(els)
    return MODELI[s]


BANNER_COLORS = {
    'white': '#f9fffe', 'orange': '#f9801d', 'magenta': '#c74ebd', 'light_blue': '#3ab3da', 'yellow': '#fed83d',
    'lime': '#80c71f', 'pink': '#f38baa', 'gray': '#474f52', 'light_gray': '#9d9d97', 'cyan': '#169c9c',
    'purple': '#8932b8', 'blue': '#3c44aa', 'brown': '#835432', 'green': '#5e7c16', 'red': '#b02e26', 'black': '#1d1d21'}


def entity_world(i):
    """Returns (parts, tints) for items the game draws itself, or None."""
    j = i[6:] if i.startswith('waxed_') else i
    chest_map = {'chest': 'normal', 'trapped_chest': 'trapped', 'ender_chest': 'ender', 'copper_chest': 'copper',
                 'exposed_copper_chest': 'copper_exposed', 'weathered_copper_chest': 'copper_weathered',
                 'oxidized_copper_chest': 'copper_oxidized'}
    if j in chest_map and not (j == 'chest' and i != 'chest'):
        p = 'chest/' + chest_map[j]
        if not etex(p):
            return None
        return [[add_model([box(p, (1, 0, 1), (14, 10, 14), (0, 19), flip_top=True),
                            box(p, (1, 9, 1), (14, 5, 14), (0, 0), flip_top=True),
                            box(p, (7, 8, 15), (2, 4, 1), (0, 0))]), 0, 180, 0, 0, 0]], []
    m = re.match(r'^(.*)shulker_box$', i)
    if m:
        c = m.group(1)[:-1]
        p = 'shulker/shulker_' + c if c else 'shulker/shulker'
        if not etex(p):
            return None
        return [[add_model([box(p, (0, 0, 0), (16, 8, 16), (0, 28)), box(p, (0, 4, 0), (16, 12, 16), (0, 0))]), 0, 180, 0, 0, 0]], []
    m = re.match(r'^(.+)_banner$', i)
    if m and m.group(1) in BANNER_COLORS:
        p = 'banner/base'
        if not etex(p):
            return None
        return [[add_model([box(p, (-1, 0, -1), (2, 42, 2), (44, 0), (8, 0, 8)),
                            box(p, (-10, 42, -1), (20, 2, 2), (0, 42), (8, 0, 8)),
                            box(p, (-10, 2, 1), (20, 40, 1), (0, 0), (8, 0, 8), tint=0)]), 0, 180, 0, 0, 0]], [BANNER_COLORS[m.group(1)]]
    heads = {'skeleton_skull': 'skeleton/skeleton', 'wither_skeleton_skull': 'skeleton/wither_skeleton',
             'creeper_head': 'creeper/creeper', 'zombie_head': 'zombie/zombie', 'player_head': 'player/wide/steve'}
    if i in heads and etex(heads[i]):
        return [[add_model([box(heads[i], (-4, 0, -4), (8, 8, 8), (0, 0), (8, 0, 8))]), 0, 180, 0, 0, 0]], []
    if i == 'piglin_head' and etex('piglin/piglin'):
        p = 'piglin/piglin'
        return [[add_model([box(p, (-5, 0, -4), (10, 8, 8), (0, 0), (8, 0, 8)), box(p, (-2, 1, 4), (4, 4, 1), (31, 1), (8, 0, 8)),
                            box(p, (5, 3, -2), (1, 5, 4), (51, 6), (8, 0, 8)), box(p, (-6, 3, -2), (1, 5, 4), (39, 6), (8, 0, 8))]), 0, 180, 0, 0, 0]], []
    if i == 'dragon_head' and etex('enderdragon/dragon'):
        p = 'enderdragon/dragon'
        return [[add_model([box(p, (-8, 0, -12), (16, 16, 16), (112, 30), (8, 0, 12)), box(p, (-6, 2, 4), (12, 4, 16), (176, 65), (8, 0, 12)),
                            box(p, (-6, 6, 4), (12, 5, 16), (176, 44), (8, 0, 12))]), 0, 180, 0, 0, 0]], []
    if i == 'conduit' and etex('conduit/base'):
        return [[add_model([box('conduit/base', (5, 5, 5), (6, 6, 6), (0, 0))]), 0, 180, 0, 0, 0]], []
    if i == 'decorated_pot' and etex('decorated_pot/decorated_pot_side') and etex('decorated_pot/decorated_pot_base'):
        return [[add_model(pot_elements()), 0, 180, 0, 0, 0]], []
    m = re.match(r'^(exposed_|weathered_|oxidized_)?copper_golem_statue$', j)
    if m:
        ox = (m.group(1) or '')[:-1]
        p = 'copper_golem/copper_golem' + ('_' + ox if ox else '')
        if not etex(p):
            return None
        o = (8, 0, 8)
        return [[add_model([box(p, (-4, 0, -2), (4, 5, 4), (0, 27), o), box(p, (0, 0, -2), (4, 5, 4), (16, 27), o),
                            box(p, (-7, 1, -2), (3, 10, 4), (36, 16), o), box(p, (-4, 5, -3), (8, 6, 6), (0, 15), o),
                            box(p, (4, 1, -2), (3, 10, 4), (50, 16), o), box(p, (-4, 11, -5), (8, 5, 10), (0, 0), o),
                            box(p, (-1, 12, 5), (2, 4, 2), (56, 0), o), box(p, (-2, 16, -2), (4, 4, 4), (37, 0), o)]), 0, 180, 0, 0, 0]], []
    m = re.match(r'^([a-z_]+)_cushion$', i)
    if m and etex('cushion/' + i):
        return [[add_model([box('cushion/' + i, (0, 0, 0), (16, 4, 16), (0, 0))]), 0, 0, 0, 0, 0]], []
    return entity_boat(i) or entity_misc(i)


def pot_elements():
    side, base = 'decorated_pot/decorated_pot_side', 'decorated_pot/decorated_pot_base'
    ks, kb = ti('e:' + side), ti('e:' + base)
    body = [ks, [1, 0, 15, 14], 0, -1]
    lid = [kb, [0, 6.5, 7, 13.5], 0, -1]
    return [[[1, 0, 1], [15, 14, 15], [body, body, body, body, lid, lid]],
            box(base, (4, 13, 4), (8, 3, 8), (0, 0)),
            box(base, (5, 15, 5), (6, 1, 6), (0, 5))]


# ---------- boats: drawn by the game from entity models, rebuilt here as boxes ----------
# Entity-model space is y-down; the viewer's block space is y-up, which is the rotation D = diag(1, -1, -1)
# (the same frame box() above works in). Parts are placed with their pose (offset + rotation), then centred.
def _mat_mul(a, b):
    return [[sum(a[i][k] * b[k][j] for k in range(3)) for j in range(3)] for i in range(3)]


def _mat_vec(m, v):
    return [sum(m[i][k] * v[k] for k in range(3)) for i in range(3)]


def _rx(a):
    c, s = math.cos(a), math.sin(a)
    return [[1, 0, 0], [0, c, -s], [0, s, c]]


def _ry(a):
    c, s = math.cos(a), math.sin(a)
    return [[c, 0, s], [0, 1, 0], [-s, 0, c]]


_D = [[1, 0, 0], [0, -1, 0], [0, 0, -1]]
_FACE_DIRS = {'north': (0, 0, -1), 'east': (1, 0, 0), 'south': (0, 0, 1), 'west': (-1, 0, 0), 'up': (0, 1, 0), 'down': (0, -1, 0)}


def _default_corners(fn, F, T):
    """The viewer's corner order (top-left, top-right, bottom-right, bottom-left) for each block-model face."""
    return {
        'north': [(T[0], T[1], F[2]), (F[0], T[1], F[2]), (F[0], F[1], F[2]), (T[0], F[1], F[2])],
        'east': [(T[0], T[1], T[2]), (T[0], T[1], F[2]), (T[0], F[1], F[2]), (T[0], F[1], T[2])],
        'south': [(F[0], T[1], T[2]), (T[0], T[1], T[2]), (T[0], F[1], T[2]), (F[0], F[1], T[2])],
        'west': [(F[0], T[1], F[2]), (F[0], T[1], T[2]), (F[0], F[1], T[2]), (F[0], F[1], F[2])],
        'up': [(F[0], T[1], F[2]), (T[0], T[1], F[2]), (T[0], T[1], T[2]), (F[0], T[1], T[2])],
        'down': [(F[0], F[1], T[2]), (T[0], F[1], T[2]), (T[0], F[1], F[2]), (F[0], F[1], F[2])]}[fn]


def _local_faces(pos, size, uv):
    (x0, y0, z0), (w, h, d), (u, v) = pos, size, uv
    x1, y1, z1 = x0 + w, y0 + h, z0 + d
    return [
        # (corner TL, TR, BR, BL in entity space, texture rect in pixels, outward normal in entity space)
        ([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)], (u + d, v + d, u + d + w, v + d + h), (0, 0, -1)),
        ([(x1, y0, z0), (x1, y0, z1), (x1, y1, z1), (x1, y1, z0)], (u + d + w, v + d, u + 2 * d + w, v + d + h), (1, 0, 0)),
        ([(x1, y0, z1), (x0, y0, z1), (x0, y1, z1), (x1, y1, z1)], (u + 2 * d + w, v + d, u + 2 * d + 2 * w, v + d + h), (0, 0, 1)),
        ([(x0, y0, z1), (x0, y0, z0), (x0, y1, z0), (x0, y1, z1)], (u, v + d, u + d, v + d + h), (-1, 0, 0)),
        ([(x0, y0, z1), (x1, y0, z1), (x1, y0, z0), (x0, y0, z0)], (u + d, v, u + d + w, v + d), (0, -1, 0)),
        ([(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], (u + d + w, v, u + d + 2 * w, v + d), (0, 1, 0))]


def boat_cuboid(tex, sheet, pos, size, uv, offset, yaw=0.0, pitch=0.0, tilt=0.0):
    """One entity cuboid -> (raw block-space element, pivot, tilt) before centring.
    pose: entity offset, rotation pitch (x) / yaw (y) in multiples of 90 deg, plus a small tilt about z applied afterwards."""
    base = _mat_mul(_ry(yaw), _rx(pitch))
    base = [[int(round(x)) for x in r] for r in base]
    M = _mat_mul(_D, base)
    pw = _mat_vec(_D, offset)
    faces = _local_faces(pos, size, uv)
    allc = [_mat_vec(M, c) for f in faces for c in f[0]]
    F = [min(c[i] for c in allc) + pw[i] for i in range(3)]
    T = [max(c[i] for c in allc) + pw[i] for i in range(3)]
    k = ti('e:' + tex)
    tw, th = sheet
    out = [0] * 6
    order = ['north', 'east', 'south', 'west', 'up', 'down']
    for corners, rect, nrm in faces:
        wn = _mat_vec(M, nrm)
        fn = max(_FACE_DIRS, key=lambda n: sum(a * b for a, b in zip(_FACE_DIRS[n], wn)))
        cpos = [[a + b for a, b in zip(_mat_vec(M, c), pw)] for c in corners]
        dflt = _default_corners(fn, F, T)
        rot = None
        for i0 in range(4):
            # tex corner 0 sits at world corner i0; the others must follow in order
            ok = all(all(abs(cpos[j][a] - dflt[(i0 + j) % 4][a]) < 1e-6 for a in range(3)) for j in range(4))
            if ok:
                rot = i0
                break
        assert rot is not None, (tex, pos, fn)
        sx, sy = 16.0 / tw, 16.0 / th
        out[order.index(fn)] = [k, [num(rect[0] * sx), num(rect[1] * sy), num(rect[2] * sx), num(rect[3] * sy)], 90 * rot, -1]
    return {'F': F, 'T': T, 'faces': out, 'pivot': pw, 'tilt': tilt}


def boat_model(cuboids, ret_shift=False):
    """Centre a list of raw cuboids on the block (x/z) and stand it on y=0, then register it as one model."""
    lo = [min(c['F'][i] for c in cuboids) for i in range(3)]
    hi = [max(c['T'][i] for c in cuboids) for i in range(3)]
    sh = [8 - (lo[0] + hi[0]) / 2, -lo[1], 8 - (lo[2] + hi[2]) / 2]
    els = []
    for c in cuboids:
        e = [[num(c['F'][i] + sh[i]) for i in range(3)], [num(c['T'][i] + sh[i]) for i in range(3)], c['faces']]
        if c['tilt']:
            e.append([[num(c['pivot'][i] + sh[i]) for i in range(3)], 'z', num(-c['tilt'] * 180 / math.pi), 0])
        els.append(e)
    mid = add_model(els)
    return (mid, sh) if ret_shift else mid


def entity_boat(i):
    if i.endswith('minecart'):
        return entity_minecart(i)
    m = re.match(r'^(.+?)_(chest_)?(boat|raft)$', i)
    if not m:
        return None
    wood, chest, kind = m.group(1), bool(m.group(2)), m.group(3)
    if kind == 'raft' and wood != 'bamboo':
        return None
    tex = ('chest_boat/' if chest else 'boat/') + wood
    if not etex(tex):
        return None
    sheet = esize(tex)
    P = math.pi
    c = []
    if kind == 'boat':
        b = lambda pos, size, uv, off, yaw=0, pitch=0, tilt=0: c.append(boat_cuboid(tex, sheet, pos, size, uv, off, yaw, pitch, tilt))
        b((-14, -9, -3), (28, 16, 3), (0, 0), (0, 3, 1), pitch=P / 2)
        b((-13, -7, -1), (18, 6, 2), (0, 19), (-15, 4, 4), yaw=3 * P / 2)
        b((-8, -7, -1), (16, 6, 2), (0, 27), (15, 4, 0), yaw=P / 2)
        b((-14, -7, -1), (28, 6, 2), (0, 35), (0, 4, -9), yaw=P)
        b((-14, -7, -1), (28, 6, 2), (0, 43), (0, 4, 9))
        for off, uv, yaw in (((3, -5, 9), (62, 0), 0), ((3, -5, -9), (62, 20), P)):
            b((-1, 0, -5), (2, 2, 18), uv, off, yaw=yaw, tilt=P / 16)
            b((0.001, -3, 8), (1, 6, 7), uv, off, yaw=yaw, tilt=P / 16)
        if chest:
            b((0, 0, 0), (12, 8, 12), (0, 76), (-2, -5, -6), yaw=-P / 2)
            b((0, 0, 0), (12, 4, 12), (0, 59), (-2, -9, -6), yaw=-P / 2)
            b((0, 0, 0), (2, 4, 1), (0, 59), (-1, -6, -1), yaw=-P / 2)
    else:   # bamboo raft: two stacked bamboo layers and shorter paddles
        b = lambda pos, size, uv, off, yaw=0, pitch=0, tilt=0: c.append(boat_cuboid(tex, sheet, pos, size, uv, off, yaw, pitch, tilt))
        b((-14, -11, -4), (28, 20, 4), (0, 0), (0, -2.1, 1), pitch=P / 2)
        b((-14, -9, -8), (28, 16, 4), (0, 0), (0, -2.1, 1), pitch=P / 2)
        for off, uv, yaw in (((3, -4, 9), (0, 24), 0), ((3, -4, -9), (40, 24), P)):
            b((-1, 0, -5), (2, 2, 18), uv, off, yaw=yaw, tilt=P / 16)
            b((0.001, -3, 8), (1, 6, 7), uv, off, yaw=yaw, tilt=P / 16)
        if chest:
            b((0, 0, 0), (12, 8, 12), (0, 76), (-2, -10.1, -6), yaw=-P / 2)
            b((0, 0, 0), (12, 4, 12), (0, 59), (-2, -14.1, -6), yaw=-P / 2)
            b((0, 0, 0), (2, 4, 1), (0, 59), (-1, -11.1, -1), yaw=-P / 2)
    return [[boat_model(c), 0, 0, 0, 0, 0]], []



def _scale_model(mid, s=0.75):
    f = lambda v: [num(8 + (a - 8) * s) for a in v]
    out = []
    for e in MODELS[mid]:
        ne = [f(e[0]), f(e[1]), e[2]]
        if len(e) > 3:
            r = e[3]
            ne.append([f(r[0]), r[1], r[2], r[3]] if r else 0)
        if len(e) > 4:
            ne.append(e[4])
        out.append(ne)
    return add_model(out)


def entity_minecart(i):
    m = re.match(r'^(?:(chest|furnace|hopper|tnt|command_block|spawner)_)?minecart$', i)
    tex = 'minecart/minecart'
    if not m or not etex(tex):
        return None
    sheet = esize(tex)
    P = math.pi
    c = []
    b = lambda pos, size, uv, off, yaw=0, pitch=0: c.append(boat_cuboid(tex, sheet, pos, size, uv, off, yaw, pitch))
    b((-10, -8, -1), (20, 16, 2), (0, 10), (0, 4, 0), pitch=P / 2)
    b((-8, -9, -1), (16, 8, 2), (0, 0), (-9, 4, 0), yaw=3 * P / 2)
    b((-8, -9, -1), (16, 8, 2), (0, 0), (9, 4, 0), yaw=P / 2)
    b((-8, -9, -1), (16, 8, 2), (0, 0), (0, 4, -7), yaw=P)
    b((-8, -9, -1), (16, 8, 2), (0, 0), (0, 4, 7))
    cart, sh = boat_model(c, ret_shift=True)
    parts = [[cart, 0, 0, 0, 0, 0]]
    kind = m.group(1)
    if kind:
        contents = None
        if kind == 'chest':
            ew = entity_world('chest')
            contents = ew[0] if ew else None
        elif kind != 'spawner':
            OV.clear()
            if kind == 'hopper':
                OV['facing'] = 'down'
            contents = []
            for mdl, x, y, dx, dy, dz in parts_for(kind):
                mid = model_id(mdl)
                if mid is not None:
                    contents.append([mid, x, y, dx, dy, dz])
            OV.clear()
        # the game draws the block at 0.75 scale, resting 1.5px below the cart's origin
        for mid, x, y, dx, dy, dz in contents or []:
            parts.append([_scale_model(mid), x, y, dx, dy + ((sh[1] - 1.5) - 2) / 16.0, dz])
    return parts, []



def entity_misc(i):
    P = math.pi
    def mk(tex, specs):
        if not etex(tex): return None
        sheet = esize(tex)
        return boat_model([boat_cuboid(tex, sheet, *sp) for sp in specs])
    if i == 'shield':
        mid = mk('shield/shield_base_nopattern', [((-6, -11, -2), (12, 22, 1), (0, 0), (0, 0, 0)),
                                                  ((-1, -3, -1), (2, 6, 6), (26, 0), (0, 0, 0))])
        return ([[mid, 0, 0, 0, 0, 0]], []) if mid is not None else None
    if i == 'trident':
        mid = mk('trident/trident', [((-0.5, 2, -0.5), (1, 25, 1), (0, 6), (0, 0, 0)),
                                     ((-1.5, 0, -0.5), (3, 2, 1), (4, 0), (0, 0, 0)),
                                     ((-2.5, -3, -0.5), (1, 4, 1), (4, 3), (0, 0, 0)),
                                     ((-0.5, -4, -0.5), (1, 4, 1), (0, 0), (0, 0, 0)),
                                     ((1.5, -3, -0.5), (1, 4, 1), (4, 3), (0, 0, 0))])
        return ([[mid, 0, 0, 0, 0, 0]], []) if mid is not None else None
    if i == 'end_crystal':
        tex = 'end_crystal/end_crystal'
        if not etex(tex): return None
        sheet = esize(tex)
        one = lambda pos, size, uv: boat_model([boat_cuboid(tex, sheet, pos, size, uv, (0, 0, 0))])
        kb = ti('b:bedrock')
        fc = lambda: [kb, [0, 0, 16, 16], 0, -1]
        base = add_model([[[2, 0, 2], [14, 4, 14], [fc(), fc(), fc(), fc(), fc(), fc()]]])
        glass = one((-4, -8, -4), (8, 8, 8), (0, 0))
        core = one((-4, -8, -4), (8, 8, 8), (32, 0))
        up = 12 / 16.0
        return ([[base, 0, 0, 0, 0, 0], [_scale_model(core, 1.5), 0, 0, 0, up, 0],
                 [_scale_model(glass, 1.75), 0, 0, 0, up, 0], [_scale_model(glass, 2.0), 0, 0, 0, up, 0]], [])
    if i == 'elytra':
        tex = 'equipment/wings/elytra'
        if not etex(tex): return None
        sheet = esize(tex)
        mid = boat_model([boat_cuboid(tex, sheet, (-10, 0, 0), (10, 20, 2), (22, 0), (-0.5, 0, 0)),
                          boat_cuboid(tex, sheet, (0, 0, 0), (10, 20, 2), (22, 0), (0.5, 0, 0))])
        return [[mid, 0, 0, 0, 0, 0]], []
    if i == 'armor_stand':
        tex = 'armorstand/armorstand'
        if not etex(tex): return None
        sheet = esize(tex)
        mid = boat_model([boat_cuboid(tex, sheet, *sp) for sp in [
            ((-1, -7, -1), (2, 7, 2), (0, 0), (0, 1, 0)),
            ((-6, 0, -1.5), (12, 3, 3), (0, 26), (0, 0, 0)),
            ((-3, 3, -1), (2, 7, 2), (16, 0), (0, 0, 0)),
            ((1, 3, -1), (2, 7, 2), (48, 16), (0, 0, 0)),
            ((-4, 10, -1), (8, 2, 2), (0, 48), (0, 0, 0)),
            ((-1, 0, -1), (2, 11, 2), (8, 0), (-1.9, 12, 0)),
            ((-1, 0, -1), (2, 11, 2), (40, 16), (1.9, 12, 0)),
            ((-6, 0, -6), (12, 1, 12), (0, 32), (0, 23, 0))]])
        return [[mid, 0, 0, 0, 0, 0]], []
    return None


# ---------- main ----------
with open(BUILDER, encoding='utf-8') as f:
    bhtml = f.read()
m = re.search(r'/\*CATALOG_START\*/(.*?)/\*CATALOG_END\*/', bhtml, re.S)
if not m:
    sys.exit('catalog block not found in ' + BUILDER)
cat_block = m.group(0)
ids = re.findall(r'"id":"([^"]+)"', cat_block)

WORLD = OrderedDict()
stats = {'blocks': 0, 'entity': 0, 'none': 0}
for i in ids:
    dp = f'{REPO}/item_definitions/{i}.json'
    d = jload(dp) if os.path.exists(dp) else None
    parts, tints = [], []
    if d:
        mods = models_of(d.get('model'))
        if mods:
            tints = [tint_color(t) for t in mods[0][1]]
    got = []
    OV.clear()
    if re.search(r'(_fence|_pane|_bars|^iron_bars)$', i):
        OV.update({'east': 'true', 'west': 'true'})
    elif re.search(r'(amethyst_cluster|_bud|lightning_rod|^end_rod$)', i):
        OV.update({'facing': 'up'})
    elif re.search(r'_wall$', i):
        OV.update({'east': 'low', 'west': 'low'})
    for mdl, x, y, dx, dy, dz in parts_for(i):
        mid = model_id(mdl)
        if mid is not None:
            got.append([mid, x, y, dx, dy, dz])
    if not got and d and os.path.exists(f'{REPO}/blockstates/{i}.json'):
        # beds and other composite block models: use the item's own model parts
        for mdl, tt, tr in models_of(d.get('model')):
            mid = model_id(mdl)
            if mid is not None:
                tr = tr or [0, 0, 0]
                got.append([mid, 0, 0, tr[0], tr[1], tr[2]])
    if got:
        stats['blocks'] += 1
        WORLD[i] = {'p': got, 't': [c or '#ffffff' for c in tints]}
        continue
    ew = entity_world(i)
    if ew:
        stats['entity'] += 1
        WORLD[i] = {'p': ew[0], 't': ew[1]}
    else:
        stats['none'] += 1


# ---------- extra WORLD entries: large (double) chests ----------
def large_chest(tex_l, tex_r, kind):
    """Double chest as two halves. Pieces are the vanilla double-chest layers, left half on the viewer's right (like the game)."""
    if not (etex(tex_l) and etex(tex_r)):
        return None
    # texture check: the _left file has no west-face region and the _right file no east-face region, so the
    # seam sits on the left half's low-x side and the right half's high-x side
    left = add_model([box(tex_l, (0, 0, 1), (15, 10, 14), (0, 19), flip_top=True),
                      box(tex_l, (0, 9, 1), (15, 5, 14), (0, 0), flip_top=True),
                      box(tex_l, (0, 8, 15), (1, 4, 1), (0, 0))])
    right = add_model([box(tex_r, (1, 0, 1), (15, 10, 14), (0, 19), flip_top=True),
                       box(tex_r, (1, 9, 1), (15, 5, 14), (0, 0), flip_top=True),
                       box(tex_r, (15, 8, 15), (1, 4, 1), (0, 0))])
    return [[left, 0, 180, -0.5, 0, 0], [right, 0, 180, 0.5, 0, 0]], []

LARGE = OrderedDict()      # new item id -> (base id, display name)
for _base, _name, _pfx in [('chest', 'Large Chest', 'chest/normal'), ('trapped_chest', 'Large Trapped Chest', 'chest/trapped'),
                           ('copper_chest', 'Large Copper Chest', 'chest/copper'),
                           ('exposed_copper_chest', 'Large Exposed Copper Chest', 'chest/copper_exposed'),
                           ('weathered_copper_chest', 'Large Weathered Copper Chest', 'chest/copper_weathered'),
                           ('oxidized_copper_chest', 'Large Oxidized Copper Chest', 'chest/copper_oxidized')]:
    _w = large_chest(_pfx + '_left', _pfx + '_right', _base)
    if _w:
        LARGE['large_' + _base] = (_base, _name)
        WORLD['large_' + _base] = {'p': _w[0], 't': _w[1]}

# ---------- isometric icons (same maths as the viewer's buildBuckets, drawn with Pillow) ----------
_FACES = ['north', 'east', 'south', 'west', 'up', 'down']
_FN = {'north': (0, 0, -1), 'east': (1, 0, 0), 'south': (0, 0, 1), 'west': (-1, 0, 0), 'up': (0, 1, 0), 'down': (0, -1, 0)}

def _autouv(fn, F, T):
    return {'north': [16 - T[0], 16 - T[1], 16 - F[0], 16 - F[1]], 'south': [F[0], 16 - T[1], T[0], 16 - F[1]],
            'east': [16 - T[2], 16 - T[1], 16 - F[2], 16 - F[1]], 'west': [F[2], 16 - T[1], T[2], 16 - F[1]],
            'up': [F[0], F[2], T[0], T[2]]}.get(fn, [F[0], 16 - T[2], T[0], 16 - F[2]])

def _rot_axis(v, axis, deg):
    """three.js applyAxisAngle for the x/y/z axes."""
    t = math.radians(deg); c, s = math.cos(t), math.sin(t)
    x, y, z = v
    if axis == 'x':
        return (x, y * c - z * s, y * s + z * c)
    if axis == 'y':
        return (x * c + z * s, y, -x * s + z * c)
    return (x * c - y * s, x * s + y * c, z)

def iso_icon(item, size=96, ss=4, yaw=0):
    """Render a WORLD item as a vanilla-style isometric GUI icon. Returns PNG bytes or None."""
    if Image is None:
        return None
    import io
    w_item = WORLD[item]
    tints = []
    for t in w_item.get('t', []):
        t = (t or '#ffffff').lstrip('#')
        tints.append(tuple(int(t[i:i + 2], 16) / 255 for i in (0, 2, 4)))
    c30, s30, r2 = math.cos(math.radians(30)), math.sin(math.radians(30)), math.sqrt(2)
    def view(p):   # camera yaw, then the isometric projection
        x, y, z = _rot_axis((p[0] - 8, p[1], p[2] - 8), 'y', yaw)
        return (x, y, z)
    def proj(p):
        x, y, z = p
        return ((x - z) / r2, -(y * c30 - ((x + z) / r2) * s30)), ((x + z) / r2) * c30 + y * s30
    g = (c30 / r2, s30, c30 / r2)
    faces = []
    for mid, rx, ry, dx, dy, dz in w_item['p']:
        for ei, e in enumerate(MODELS[mid]):
            F, T = e[0], e[1]
            rot = e[3] if len(e) > 3 and e[3] else None
            cs = {fn: c for fn, c in zip(_FACES, [_default_corners(fn, F, T) for fn in _FACES])}
            for fi, fn in enumerate(_FACES):
                f = e[2][fi]
                if not f:
                    continue
                uvr = f[1] if len(f) > 1 and f[1] else _autouv(fn, F, T)
                rotuv = (f[2] if len(f) > 2 and f[2] else 0) // 90
                ti = f[3] if len(f) > 3 else -1
                pts = []
                for c in cs[fn]:
                    v = tuple(c)
                    if rot:
                        o = rot[0]
                        v = _rot_axis(tuple(v[i] - o[i] for i in range(3)), rot[1], rot[2])
                        if len(rot) > 3 and rot[3]:
                            sc = 1 / math.cos(math.radians(rot[2]))
                            v = tuple(v[i] * (sc if 'xyz'[i] != rot[1] else 1) for i in range(3))
                        v = tuple(v[i] + o[i] for i in range(3))
                    v = tuple(x - 8 for x in v)
                    if rx: v = _rot_axis(v, 'x', -rx)
                    if ry: v = _rot_axis(v, 'y', -ry)
                    v = (v[0] + 8 + dx * 16, v[1] + 8 + dy * 16, v[2] + 8 + dz * 16)
                    pts.append(view(v))
                a_, b_ = [pts[1][i] - pts[0][i] for i in range(3)], [pts[3][i] - pts[0][i] for i in range(3)]
                n = (b_[1] * a_[2] - b_[2] * a_[1], b_[2] * a_[0] - b_[0] * a_[2], b_[0] * a_[1] - b_[1] * a_[0])
                nl = math.sqrt(sum(x * x for x in n))
                if nl < 1e-9:
                    continue
                n = tuple(x / nl for x in n)
                if sum(n[i] * g[i] for i in range(3)) <= 1e-6:
                    continue
                sh = n[0] ** 2 * 0.6 + n[1] ** 2 * (1 if n[1] > 0 else 0.5) + n[2] ** 2 * 0.8
                if e[4:5] and e[4]:
                    sh = 1
                tc = tints[ti] if ti is not None and 0 <= ti < len(tints) else (1, 1, 1)
                uvc = [(uvr[0], uvr[1]), (uvr[2], uvr[1]), (uvr[2], uvr[3]), (uvr[0], uvr[3])]
                faces.append((pts, [uvc[(i - rotuv) % 4] for i in range(4)], TEX[f[0]], sh, tc))
    if not faces:
        return None
    allp = [proj(p)[0] for f in faces for p in f[0]]
    minx, maxx = min(p[0] for p in allp), max(p[0] for p in allp)
    miny, maxy = min(p[1] for p in allp), max(p[1] for p in allp)
    big = size * ss
    k = (big * 0.92) / max(maxx - minx, maxy - miny)
    cx, cy = (minx + maxx) / 2, (miny + maxy) / 2
    S = lambda q: ((q[0] - cx) * k + big / 2, (q[1] - cy) * k + big / 2)
    canvas = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    texcache = {}
    faces.sort(key=lambda f: sum(proj(p)[1] for p in f[0]) / 4)
    for pts, uvc, tk, sh, tc in faces:
        path = (f'{REPO}/blocks/{tk[2:]}.png' if tk.startswith('b:') else
                f'{REPO}/items/{tk[2:]}.png' if tk.startswith('i:') else
                f'{REPO}/textures/entity/{tk[2:]}.png' if tk.startswith('e:') else None)
        if not path or not os.path.exists(path):
            continue
        if path not in texcache:
            im = Image.open(path).convert('RGBA')
            if im.height > im.width and im.height % im.width == 0:
                im = im.crop((0, 0, im.width, im.width))      # animated strip: first frame
            texcache[path] = im
        im = texcache[path]
        tw, th = im.size
        umin, umax = min(c[0] for c in uvc), max(c[0] for c in uvc)
        vmin, vmax = min(c[1] for c in uvc), max(c[1] for c in uvc)
        box_ = (round(umin * tw / 16), round(vmin * th / 16), round(umax * tw / 16), round(vmax * th / 16))
        if box_[2] <= box_[0] or box_[3] <= box_[1]:
            continue
        tile = im.crop(box_)
        if sh < 1 or tc != (1, 1, 1):
            r, gch, b, a = tile.split()
            m = (sh * tc[0], sh * tc[1], sh * tc[2])
            tile = Image.merge('RGBA', (r.point([min(255, int(i * m[0])) for i in range(256)]),
                                        gch.point([min(255, int(i * m[1])) for i in range(256)]),
                                        b.point([min(255, int(i * m[2])) for i in range(256)]), a))
        P0 = S(proj(pts[0])[0]); P1 = S(proj(pts[1])[0]); P3 = S(proj(pts[3])[0])
        ux, uy, vx, vy = P1[0] - P0[0], P1[1] - P0[1], P3[0] - P0[0], P3[1] - P0[1]
        det = ux * vy - uy * vx
        if abs(det) < 1e-6:
            continue
        # texture coords of the face corners, in tile pixels
        sx_, sy_ = tw / 16.0, th / 16.0
        t0 = ((uvc[0][0] - umin) * sx_, (uvc[0][1] - vmin) * sy_)
        tu = ((uvc[1][0] - uvc[0][0]) * sx_, (uvc[1][1] - uvc[0][1]) * sy_)
        tv = ((uvc[3][0] - uvc[0][0]) * sx_, (uvc[3][1] - uvc[0][1]) * sy_)
        # (X,Y) -> (a,b) = M^-1 (X-P0);  tile = t0 + a*tu + b*tv
        ia, ib = vy / det, -vx / det
        ic_, id_ = -uy / det, ux / det
        # a = ia*(X-P0x) + ib*(Y-P0y);  b = ic_*(X-P0x) + id_*(Y-P0y)
        ax = ia * tu[0] + ic_ * tv[0]; ay = ib * tu[0] + id_ * tv[0]
        bx = ia * tu[1] + ic_ * tv[1]; by = ib * tu[1] + id_ * tv[1]
        cx0 = t0[0] - (ax * P0[0] + ay * P0[1]); cy0 = t0[1] - (bx * P0[0] + by * P0[1])
        layer = tile.transform((big, big), Image.AFFINE, (ax, ay, cx0, bx, by, cy0), Image.NEAREST)
        # keep only the face's own parallelogram
        mask = Image.new('L', (big, big), 0)
        from PIL import ImageDraw
        ImageDraw.Draw(mask).polygon([S(proj(p)[0]) for p in pts], fill=255)
        layer.putalpha(Image.composite(layer.getchannel('A'), Image.new('L', (big, big), 0), mask))
        canvas.alpha_composite(layer)
    out = canvas.resize((size, size), Image.BOX)
    buf = io.BytesIO()
    out.save(buf, 'PNG')
    return buf.getvalue()


import base64
ICON_IDS = OrderedDict()    # item id -> yaw
for _i in list(WORLD):
    if re.match(r'^[a-z_]+_bed$', _i) or _i in ('grindstone', 'lectern') or re.search(r'lightning_rod$', _i):
        ICON_IDS[_i] = 0
    elif _i in LARGE:
        ICON_IDS[_i] = 180
NEW_ICONS = {}
for _i, _yaw in ICON_IDS.items():
    try:
        _png = iso_icon(_i, yaw=_yaw)
    except Exception as _e:
        print('icon failed', _i, _e)
        _png = None
    if _png:
        NEW_ICONS[_i] = 'data:image/png;base64,' + base64.b64encode(_png).decode()
if NEW_ICONS:
    # existing entries: point them at the rendered icon
    def _fix_entry(m):
        ent = m.group(0)
        bid = re.search(r'"id":"([^"]+)"', ent).group(1)
        if bid in NEW_ICONS and bid not in LARGE:
            ent = re.sub(r'"L":\[\[[^\]]*\]\]', '"L":[["d:' + bid + '"]]', ent, count=1)
        return ent
    cat_block = re.sub(r'\{[^{}]*"id":"[a-z_]+"[^{}]*\}', _fix_entry, cat_block)
    # new viewer-only entries (large chests), placed right after their single chest; re-runs replace them
    cat_block = re.sub(r',?\{"t":"f","L":\[\["d:large_[a-z_]+"\]\][^{}]*"vo":1\}', '', cat_block)
    for _new, (_base, _name) in LARGE.items():
        if _new not in NEW_ICONS:
            continue
        _ent = '{"t":"f","L":[["d:%s"]],"dr":1,"id":"%s","n":"%s","b":1,"vo":1}' % (_new, _new, _name)
        _m = re.search(r'\{[^{}]*"id":"%s"[^{}]*\}' % re.escape(_base), cat_block)
        if _m:
            cat_block = cat_block[:_m.end()] + ',' + _ent + cat_block[_m.end():]
    for _k in NEW_ICONS:       # drop icons from an earlier run so they are always re-rendered
        cat_block = re.sub(r'"%s":"data:image/png;base64,[A-Za-z0-9+/=]*",?' % re.escape(_k), '', cat_block)
    _ic = ''.join('"%s":"%s",' % (k, v) for k, v in NEW_ICONS.items())
    cat_block = cat_block.replace('const ICONS = {', 'const ICONS = {' + _ic, 1)
    print('rendered icons:', len(NEW_ICONS), '| large chests:', len(LARGE))

world_json = json.dumps({'tex': TEX, 'models': MODELS, 'items': WORLD}, separators=(',', ':'))
with open(VIEWER, encoding='utf-8') as f:
    vhtml = f.read()
commit_line = re.search(r'const CATALOG_COMMIT = [^;]*;', cat_block).group(0)
new = re.sub(r'/\*CATALOG_START\*/.*?/\*CATALOG_END\*/', lambda _: cat_block, vhtml, count=1, flags=re.S)
new, n = re.subn(r'/\*WORLD_START\*/.*?/\*WORLD_END\*/', lambda _: '/*WORLD_START*/\n  const WORLD = ' + world_json + ';\n  /*WORLD_END*/', new, count=1, flags=re.S)
if n != 1:
    sys.exit('WORLD markers not found in ' + VIEWER)
with open(VIEWER, 'w', encoding='utf-8') as f:
    f.write(new)
if os.path.abspath(BUILDER) != os.path.abspath(VIEWER):
    # catalog and 3D data live in separate files: write the (icon-extended) catalog block back too
    cat_new = re.sub(r'/\*CATALOG_START\*/.*?/\*CATALOG_END\*/', lambda _: cat_block, bhtml, count=1, flags=re.S)
    with open(BUILDER, 'w', encoding='utf-8') as f:
        f.write(cat_new)
print(len(ids), 'items |', stats, '| models', len(MODELS), '| textures', len(TEX), '| world json KB', len(world_json) // 1024)
print('no 3D:', [i for i in ids if i not in WORLD and os.path.exists(f'{REPO}/blockstates/{i}.json')])
