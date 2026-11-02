#!/usr/bin/env python3
"""Evaluate Minecraft's decompiled model classes (createBodyLayer & friends) -> exact part trees as JSON.
usage: java2json.py <src root> <out.json>
A tiny Java-subset interpreter on top of javalang. Failures are reported per statement, not fatal."""
import sys, os, json, math, javalang
from javalang import tree as T

SRC = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/mcsrc'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/home/claude/mobs_geo.json'

class Unsupported(Exception): pass
class Return(Exception):
    def __init__(s, v): s.v = v

# ------------------------------------------------------------------ mock minecraft builders
class Deform:
    def __init__(s, x=0.0, y=None, z=None):
        s.g = [x, x if y is None else y, x if z is None else z]
    def extend(s, a, b=None, c=None):
        if b is None: return Deform(s.g[0] + a, s.g[1] + a, s.g[2] + a)
        return Deform(s.g[0] + a, s.g[1] + b, s.g[2] + c)
Deform.NONE = Deform(0.0)

class Pose:
    def __init__(s, x=0, y=0, z=0, rx=0, ry=0, rz=0, sx=1, sy=1, sz=1): s.v = [x, y, z, rx, ry, rz, sx, sy, sz]
    @staticmethod
    def offset(x, y, z): return Pose(x, y, z)
    @staticmethod
    def rotation(x, y, z): return Pose(0, 0, 0, x, y, z)
    @staticmethod
    def offsetAndRotation(x, y, z, rx, ry, rz): return Pose(x, y, z, rx, ry, rz)
    def translated(s, x, y, z): v = s.v[:]; v[0] += x; v[1] += y; v[2] += z; return Pose(*v)
    def scaled(s, a, b=None, c=None):
        b = a if b is None else b; c = a if c is None else c
        v = s.v; return Pose(v[0] * a, v[1] * b, v[2] * c, v[3], v[4], v[5], v[6] * a, v[7] * b, v[8] * c)
    def withScale(s, a): v = s.v[:]; v[6] = v[7] = v[8] = a; return Pose(*v)
Pose.ZERO = Pose()

class CubeList:
    def __init__(s): s.cubes = []; s.u = 0; s.v = 0; s.mir = False
    def texOffs(s, u, v): s.u, s.v = u, v; return s
    def mirror(s, b=True): s.mir = b; return s
    def addBox(s, *a):
        a = list(a); id_ = None
        if a and isinstance(a[0], str): id_ = a.pop(0)
        nums = a[:6]; rest = a[6:]; g = Deform.NONE; mir = s.mir; ts = [1, 1]; u, v = s.u, s.v
        if rest and isinstance(rest[0], Deform):
            g = rest.pop(0)
            if len(rest) == 2 and id_ is None: ts = rest
            elif len(rest) == 2: u, v = rest; s.u, s.v = u, v
        elif rest and isinstance(rest[0], bool): mir = rest[0]
        elif len(rest) == 2 and all(isinstance(r, (int, float)) for r in rest): u, v = rest; s.u, s.v = u, v
        s.cubes.append(dict(id=id_, uv=[u, v], o=[float(n) for n in nums[:3]], s=[float(n) for n in nums[3:6]], g=g.g, m=bool(mir), ts=ts))
        return s
    @staticmethod
    def create(): return CubeList()

class Part:
    def __init__(s, cubes=None, pose=None): s.cubes = cubes or []; s.pose = pose or Pose.ZERO; s.children = {}
    def addOrReplaceChild(s, name, a, pose=None):
        if isinstance(a, Part): s.children[name] = a; return a
        p = Part([dict(c) for c in a.cubes], pose)
        old = s.children.get(name)
        if old: p.children.update(old.children)
        s.children[name] = p; return p
    def getChild(s, n): return s.children[n]
    def clearChild(s, n): s.children.pop(n, None); return s
    def clearRecursively(s): s.cubes = []; [c.clearRecursively() for c in s.children.values()]; return s
    def retainPartsAndChildren(s, names): pass
    def retainExactParts(s, names): pass
    def transformed(s, fn):
        p = Part(s.cubes, fn(s.pose)); p.children = dict(s.children); return p

class Mesh:
    def __init__(s): s.root = Part()
    def getRoot(s): return s.root
    def transformed(s, fn): m = Mesh(); m.root = s.root.transformed(fn); return m
    def apply(s, t): return t(s) if callable(t) else s
class Layer:
    def __init__(s, mesh, w, h): s.mesh, s.w, s.h = mesh, w, h
    def apply(s, t): return Layer(t(s.mesh) if callable(t) else s.mesh, s.w, s.h)
    @staticmethod
    def create(mesh, w, h): return Layer(mesh, w, h)
class MeshTransformer:
    @staticmethod
    def scaling(f):
        yo = 24.016 * (1.0 - f)
        return lambda m: m.transformed(lambda p: p.scaled(f).translated(0.0, yo, 0.0))

MeshTransformer.IDENTITY = lambda m: m

class JRandom:
    def __init__(s, seed): s.seed = (seed ^ 0x5DEECE66D) & ((1 << 48) - 1)
    def next(s, bits):
        s.seed = (s.seed * 0x5DEECE66D + 0xB) & ((1 << 48) - 1)
        r = s.seed >> (48 - bits)
        return r - (1 << bits) if r >= (1 << (bits - 1)) else r
    def nextInt(s, bound):
        if bound & -bound == bound: return (bound * s.next(31)) >> 31
        while True:
            bits = s.next(31); val = bits % bound
            if bits - val + (bound - 1) < (1 << 31): return val

class Chan:
    def __init__(s, target, *kfs): s.target, s.kfs = target, list(kfs)
class KF:
    def __init__(s, t, vec, interp): s.t, s.vec, s.interp = t, vec, interp
class AnimB:
    def __init__(s, length): s.length, s.loop, s.bones = length, False, {}
    @staticmethod
    def withLength(l): return AnimB(l)
    def looping(s): s.loop = True; return s
    def addAnimation(s, bone, ch): s.bones.setdefault(bone, []).append(ch); return s
    def build(s): return s
class KAnims:
    @staticmethod
    def posVec(x, y, z): return (x, -y, z)
    @staticmethod
    def degreeVec(x, y, z): return (x * math.pi / 180.0, y * math.pi / 180.0, z * math.pi / 180.0)
    @staticmethod
    def scaleVec(x, y, z): return (x - 1.0, y - 1.0, z - 1.0)

class Dict:
    def __init__(s): s.d = {}
    def put(s, k, v): s.d[k] = v; return s
    def build(s): return s
    def get(s, k): return s.d.get(k)
    def builder(s=None): return Dict()

BUILTIN_CLASSES = {'AnimationChannel': Chan, 'Keyframe': KF, 'KeyframeAnimations': KAnims, 'CubeListBuilder': CubeList, 'CubeDeformation': Deform, 'PartPose': Pose, 'MeshDefinition': Mesh,
                   'LayerDefinition': Layer, 'MeshTransformer': MeshTransformer}

def fnum(x): return float(x) if isinstance(x, int) and not isinstance(x, bool) else x

# ------------------------------------------------------------------ class index
classes = {}   # simple name -> (decl, path)
fails = []
for d, _, fs in os.walk(os.path.join(SRC, 'net/minecraft/client')):
    for f in fs:
        if not f.endswith('.java') or f == 'package-info.java': continue
        p = os.path.join(d, f)
        try:
            t = javalang.parse.parse(open(p, encoding='utf8').read())
        except Exception as e:
            fails.append((p, str(e)[:80])); continue
        for td in t.types:
            classes[td.name] = td
            for m in td.body:
                if isinstance(m, (T.ClassDeclaration, T.EnumDeclaration, T.InterfaceDeclaration)): classes.setdefault(m.name, m)

def find_method(cname, name, nargs, seen=None):
    c = classes.get(cname)
    if not c: return None
    for m in c.body:
        if isinstance(m, T.MethodDeclaration) and m.name == name and len(m.parameters) == nargs: return (cname, m)
    ext = getattr(c, 'extends', None)
    if ext is not None and not isinstance(ext, list): return find_method(ext.name, name, nargs)
    return None

static_cache = {}
def find_field(cname, name):
    key = (cname, name)
    if key in static_cache: return static_cache[key]
    c = classes.get(cname)
    if not c: raise Unsupported('no class ' + cname)
    for m in c.body:
        if isinstance(m, T.FieldDeclaration):
            for d in m.declarators:
                if d.name == name and d.initializer is not None:
                    v = ev(d.initializer, {'__cls': cname}); static_cache[key] = v; return v
    ext = getattr(c, 'extends', None)
    if ext is not None and not isinstance(ext, list): return find_field(ext.name, name)
    raise Unsupported('no field %s.%s' % (cname, name))

# ------------------------------------------------------------------ evaluator
def lit(v):
    if v in ('true', 'false'): return v == 'true'
    if v == 'null': return None
    if v[0] in '"\'': return v[1:-1]
    s = v.rstrip('fFdDlL') if not v.lower().startswith('0x') else v
    if v.lower().startswith('0x'): return int(v, 16)
    if any(ch in s for ch in '.eE') or v[-1] in 'fFdD': return float(s)
    return int(s)

MATH = {'sin': math.sin, 'cos': math.cos, 'sqrt': math.sqrt, 'abs': abs, 'min': min, 'max': max, 'floor': math.floor,
        'ceil': math.ceil, 'atan2': math.atan2, 'toRadians': math.radians, 'pow': math.pow, 'clamp': lambda v, a, b: max(a, min(b, v)),
        'lerp': lambda t, a, b: a + t * (b - a), 'square': lambda x: x * x}

def binop(op, a, b):
    if op == '+':
        if isinstance(a, str) or isinstance(b, str): return str(a if not isinstance(a, float) or a != int(a) else int(a)) + str(b if not isinstance(b, float) or b != int(b) else int(b))
        return a + b
    if op == '-': return a - b
    if op == '*': return a * b
    if op == '/': return (a // b if isinstance(a, int) and isinstance(b, int) else a / b)
    if op == '%': return a % b
    if op == '<': return a < b
    if op == '>': return a > b
    if op == '<=': return a <= b
    if op == '>=': return a >= b
    if op == '==': return a == b
    if op == '!=': return a != b
    if op == '&&': return a and b
    if op == '||': return a or b
    raise Unsupported('op ' + op)

def apply_ops(node, v):
    for op in (getattr(node, 'prefix_operators', None) or []):
        v = -v if op == '-' else (not v) if op == '!' else v
    return v

def ev(n, env):
    if n is None: return None
    if isinstance(n, T.Literal): return apply_ops(n, lit(n.value))
    if isinstance(n, T.BinaryOperation):
        a = ev(n.operandl, env)
        if n.operator == '&&' and not a: return False
        if n.operator == '||' and a: return True
        return binop(n.operator, a, ev(n.operandr, env))
    if isinstance(n, T.Cast):
        v = ev(n.expression, env); t = n.type.name
        if t in ('float', 'double'): v = float(v)
        elif t in ('int', 'long', 'short', 'byte'): v = int(v)
        return apply_ops(n, v)
    if isinstance(n, T.TernaryExpression): return ev(n.if_true if ev(n.condition, env) else n.if_false, env)
    if isinstance(n, T.MemberReference):
        v = member_ref(n, env)
        return apply_ops(n, sel(n, v, env))
    if isinstance(n, T.MethodInvocation): return apply_ops(n, sel(n, call(n, env), env))
    if isinstance(n, T.ClassCreator):
        name = n.type.name; args = [ev(a, env) for a in n.arguments]
        if name in BUILTIN_CLASSES: return sel(n, BUILTIN_CLASSES[name](*args), env)
        raise Unsupported('new ' + name)
    if isinstance(n, T.Assignment):
        v = ev(n.value, env)
        t = n.expressionl
        if n.type != '=': v = binop(n.type[:-1], ev(t, env), v)
        if isinstance(t, T.MemberReference) and not t.qualifier and t.selectors and isinstance(t.selectors[0], T.ArraySelector):
            arr = env[t.member]
            for sl in t.selectors[:-1]: arr = arr[int(ev(sl.index, env))]
            arr[int(ev(t.selectors[-1].index, env))] = v
        elif isinstance(t, T.MemberReference) and not t.qualifier: env[t.member] = v
        else: raise Unsupported('assign target')
        return v
    if isinstance(n, T.This): return sel(n, None, env)
    if isinstance(n, T.LambdaExpression):
        names = [getattr(p, 'name', None) or getattr(p, 'member', None) or p for p in n.parameters]
        def fn(*a, _n=n, _env=env, _names=names):
            e = dict(_env)
            for k, v in zip(_names, a): e[k] = v
            if isinstance(_n.body, list):
                try: exec_block(_n.body, e)
                except Return as r: return r.v
                return None
            return ev(_n.body, e)
        return fn
    if isinstance(n, T.ArrayCreator):
        if n.initializer is not None: return ev(n.initializer, env)
        return [None] * int(ev(n.dimensions[0], env))
    if isinstance(n, T.ArrayInitializer): return [ev(i, env) for i in n.initializers]
    raise Unsupported(type(n).__name__)

def sel(n, v, env):
    for s in (getattr(n, 'selectors', None) or []):
        if isinstance(s, T.MethodInvocation): v = invoke(v, s.member, [ev(a, env) for a in s.arguments])
        elif isinstance(s, T.ArraySelector): v = v[int(ev(s.index, env))]
        elif isinstance(s, T.MemberReference) and s.member == 'length': v = len(v)
        else: raise Unsupported('selector')
    return v

def invoke(obj, name, args):
    if isinstance(obj, (Dict,)) and name in ('put', 'build', 'get'): return getattr(obj, name)(*args)
    if hasattr(obj, name): return getattr(obj, name)(*args)
    raise Unsupported('method %s on %s' % (name, type(obj).__name__))

def member_ref(n, env):
    q, m = n.qualifier, n.member
    if not q:
        if m in env: return env[m]
        return find_field(env.get('__cls'), m)
    if q in ('ModelLayers', 'Direction', 'AnimationChannel.Targets', 'AnimationChannel.Interpolations'): return m
    if q == 'PartPose' and m == 'ZERO': return Pose.ZERO
    if q in ('Math',) and m == 'PI': return math.pi
    if q in ('Mth',) and m in ('PI', 'HALF_PI'): return math.pi if m == 'PI' else math.pi / 2
    if q in BUILTIN_CLASSES: return getattr(BUILTIN_CLASSES[q], m)
    if q in env: return getattr(env[q], m) if not isinstance(env[q], dict) else env[q][m]
    if q in classes: return find_field(q, m)
    raise Unsupported('ref %s.%s' % (q, m))

def call(n, env):
    q, m = n.qualifier, n.member
    args = [ev(a, env) for a in n.arguments]
    if not q:
        r = find_method(env.get('__cls'), m, len(args))
        if not r: raise Unsupported('method ' + m)
        return run_method(r[0], r[1], args)
    if q == 'AnimationDefinition.Builder': return getattr(AnimB, m)(*args)
    if '.' in q:
        base = q.split('.')[0]; rest = q.split('.')[1:]
        v = member_ref(T.MemberReference(qualifier=base, member=rest[0]), env) if len(rest) == 1 else None
        if v is None: raise Unsupported('dotted ' + q)
        return invoke(v, m, args)
    if q == 'Set' and m == 'of': return list(args)
    if q == 'RandomSource': return JRandom(args[0])
    if q in env: return invoke(env[q], m, args)
    if q in ('Math', 'Mth'):
        if m in MATH: return MATH[m](*args)
        if m == 'cos' : return math.cos(args[0])
        raise Unsupported('Math.' + m)
    if q in BUILTIN_CLASSES:
        return getattr(BUILTIN_CLASSES[q], m)(*args)
    if q == 'ImmutableMap': return Dict()
    if q in classes:
        r = find_method(q, m, len(args))
        if r: return run_method(r[0], r[1], args)
    raise Unsupported('call %s.%s' % (q, m))

def run_method(cname, md, args):
    env = {'__cls': cname}
    for p, a in zip(md.parameters, args): env[p.name] = a
    try: exec_block(md.body, env)
    except Return as r: return r.v
    return None

def exec_block(stmts, env):
    for s in stmts or []: exec_stmt(s, env)

def exec_stmt(s, env):
    if isinstance(s, T.LocalVariableDeclaration):
        for d in s.declarators:
            env[d.name] = ev(d.initializer, env) if d.initializer is not None else None
    elif isinstance(s, T.StatementExpression): ev(s.expression, env)
    elif isinstance(s, T.ReturnStatement): raise Return(ev(s.expression, env))
    elif isinstance(s, T.BlockStatement): exec_block(s.statements, env)
    elif isinstance(s, T.IfStatement):
        if ev(s.condition, env): exec_stmt(s.then_statement, env)
        elif s.else_statement: exec_stmt(s.else_statement, env)
    elif isinstance(s, T.ForStatement):
        c = s.control
        if not isinstance(c, T.ForControl): raise Unsupported('foreach')
        init = c.init
        if isinstance(init, T.VariableDeclaration):
            for d in init.declarators: env[d.name] = ev(d.initializer, env)
        elif init:
            for i in init: ev(i, env)
        n = 0
        while ev(c.condition, env) if c.condition is not None else True:
            exec_stmt(s.body, env)
            for u in (c.update or []):
                if isinstance(u, T.MemberReference):
                    ops = (u.postfix_operators or []) + (u.prefix_operators or [])
                    env[u.member] += 1 if '++' in ops else -1
                else: ev(u, env)
            n += 1
            if n > 1000: raise Unsupported('loop')
    else: raise Unsupported(type(s).__name__)

# ------------------------------------------------------------------ serialise
def r3(x): return round(float(x), 4)
def ser(p):
    v = p.pose.v
    d = dict(p=[r3(v[0]), r3(v[1]), r3(v[2])])
    if any(v[3:6]): d['r'] = [r3(v[3]), r3(v[4]), r3(v[5])]
    if v[6:9] != [1, 1, 1]: d['sc'] = [r3(a) for a in v[6:9]]
    if p.cubes:
        d['c'] = [dict(uv=[r3(c['uv'][0]), r3(c['uv'][1])], o=[r3(a) for a in c['o']], s=[r3(a) for a in c['s']],
                       **({'g': r3(sum(c['g']) / 3)} if any(c['g']) else {}), **({'m': 1} if c['m'] else {}),
                       **({'ts': c['ts']} if c['ts'] != [1, 1] else {})) for c in p.cubes]
    if p.children: d['k'] = {k: ser(c) for k, c in p.children.items()}
    return d

def main():
    res, errs = {}, []
    ld = classes['LayerDefinitions']
    env = {'__cls': 'LayerDefinitions', 'result': Dict()}
    body = None
    for m in ld.body:
        if isinstance(m, T.MethodDeclaration) and 'Map' in str(m.return_type.name if m.return_type else ''): body = m
    if body is None: sys.exit('createRoots not found')
    for s in body.body:
        try: exec_stmt(s, env)
        except Unsupported as e: errs.append((getattr(s, 'position', None) and s.position.line, str(e)[:70]))
        except Return: pass
        except Exception as e: errs.append((None, 'ERR ' + repr(e)[:70]))
    for k, lay in env['result'].d.items():
        if isinstance(lay, Layer): res[k] = dict(tex=[lay.w, lay.h], root=ser(lay.mesh.root))
    json.dump(res, open(OUT, 'w'), separators=(',', ':'))
    anims = {}
    TK = {'POSITION': 'pos', 'ROTATION': 'rot', 'SCALE': 'scl'}
    for cn, c in classes.items():
        if not cn.endswith('Animation') or cn == 'KeyframeAnimations': continue
        for m in c.body:
            if isinstance(m, T.FieldDeclaration) and 'AnimationDefinition' in str(m.type.name):
                for d in m.declarators:
                    try: a = ev(d.initializer, {'__cls': cn})
                    except Exception as e: errs.append((cn + '.' + d.name, str(e)[:60])); continue
                    if not isinstance(a, AnimB): continue
                    anims[cn + '.' + d.name] = dict(len=a.length, loop=a.loop, bones={b: [dict(k=TK.get(ch.target, ch.target), f=[[round(k.t, 4)] + [round(float(v), 5) for v in k.vec] + [1 if 'CATMULL' in k.interp else 0] for k in ch.kfs]) for ch in chs] for b, chs in a.bones.items()})
    json.dump(anims, open(OUT.replace('.json', '_anims.json'), 'w'), separators=(',', ':'))
    print('animations', len(anims))
    print('layers', len(res), 'errors', len(errs), 'parse fails', len(fails))
    for e in errs: print(' ', e)
    for f in fails: print(' parsefail', f)

main()
