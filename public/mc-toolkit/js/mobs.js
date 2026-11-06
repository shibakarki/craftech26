(() => {
'use strict';
/* ===================================================================================
   MOBS — 3D mob viewer. Geometry is defined here (the repo only has the skins, the
   cuboid layout lives in the game's code); skins are loaded from textures/entity.
   Coordinates follow the game's model space: y points down, the mob faces -z.
   =================================================================================== */
const { $, el, CDN } = window.MC;
const PI = Math.PI, H = PI / 2;

// ---- tiny DSL -------------------------------------------------------------------
const B = (ox, oy, oz, w, h, d, u, v, o) => Object.assign({ o: [ox, oy, oz], s: [w, h, d], uv: [u, v] }, o || {});
const P = (name, p, boxes, o) => Object.assign({ name, p, boxes }, o || {});
const SW = (a, ph) => ({ t: 'x', a, ph: ph || 0 });   // walk swing about x

function humanoid(o) {
  o = o || {};
  const arm = o.thin ? [-1, -2, -2, 2, 12, 2] : [-3, -2, -2, 4, 12, 4];
  const armL = o.thin ? [-1, -2, -2, 2, 12, 2] : [-1, -2, -2, 4, 12, 4];
  const leg = o.thin ? [-1, 0, -1, 2, 12, 2] : [-2, 0, -2, 4, 12, 4];
  const legX = o.thin ? 2 : 1.9;
  const raised = o.raised;
  return [
    P('head', [0, 0, 0], [B(-4, -8, -4, 8, 8, 8, 0, 0)]),
    P('body', [0, 0, 0], [B(-4, 0, -2, 8, 12, 4, 16, 16)]),
    P('armR', [o.thin ? -5 : -5, 2, 0], [B(arm[0], arm[1], arm[2], arm[3], arm[4], arm[5], 40, 16)], raised ? { r: [-H, 0, 0], anim: SW(0.06, PI) } : { anim: SW(0.7, PI) }),
    P('armL', [5, 2, 0], [B(armL[0], armL[1], armL[2], armL[3], armL[4], armL[5], 40, 16, { m: 1 })], raised ? { r: [-H, 0, 0], anim: SW(0.06, 0) } : { anim: SW(0.7, 0) }),
    P('legR', [-legX, 12, 0], [B(leg[0], leg[1], leg[2], leg[3], leg[4], leg[5], 0, 16)], { anim: SW(0.85, 0) }),
    P('legL', [legX, 12, 0], [B(leg[0], leg[1], leg[2], leg[3], leg[4], leg[5], 0, 16, { m: 1 })], { anim: SW(0.85, PI) }),
  ];
}

function quadruped(o) {   // pig / cow / sheep skeleton
  const L = (x, z, bx) => P('leg', [x, o.legY, z], [B(-2, 0, -2, 4, o.legH, 4, 0, 16, o.mirrorLeft && x > 0 ? { m: 1 } : null)]);
  return [
    P('leg1', [-o.lx, o.legY, o.lzB], [B(-2, 0, -2, 4, o.legH, 4, 0, 16)], { anim: SW(0.8, 0) }),
    P('leg2', [o.lx, o.legY, o.lzB], [B(-2, 0, -2, 4, o.legH, 4, 0, 16, { m: 1 })], { anim: SW(0.8, PI) }),
    P('leg3', [-o.lx, o.legY, o.lzF], [B(-2, 0, -2, 4, o.legH, 4, 0, 16)], { anim: SW(0.8, PI) }),
    P('leg4', [o.lx, o.legY, o.lzF], [B(-2, 0, -2, 4, o.legH, 4, 0, 16, { m: 1 })], { anim: SW(0.8, 0) }),
  ];
}

const SPIDER_LEGS = (() => {
  const f = 0.7853982, z2 = 0.58119464;
  const yaw = [f, -f, PI / 8, -PI / 8, -PI / 8, PI / 8, -f, f];
  const zr = [-f, f, -z2, z2, -z2, z2, -f, f];
  const zs = [2, 2, 1, 1, 0, 0, -1, -1];
  const out = [];
  for (let i = 0; i < 8; i++) {
    const right = i % 2 === 0;
    out.push(P('leg' + i, [right ? -4 : 4, 15, zs[i]],
      [right ? B(-15, -1, -1, 16, 2, 2, 18, 0) : B(-1, -1, -1, 16, 2, 2, 18, 0)],
      { r: [0, yaw[i], zr[i]], anim: { t: 'spider', i } }));
  }
  return out;
})();

function blazeSticks() {
  const out = [];
  // ring: count, radius, start angle, y, spin per tick (rad), bob phase step
  const ring = (n, r, a0, y, spin, bob) => { for (let i = 0; i < n; i++) out.push(P('rod', [0, y, 0], [B(0, 0, 0, 2, 8, 2, 0, 16)], { anim: { t: 'orbit', r, a0: a0 + i * (PI / 2), y0: y, spin, bob, bi: i } })); };
  ring(4, 9, 0, -2, 0.1 * PI, 0.25);
  ring(4, 7, PI / 4, 2, -0.05 * PI, 0.5);
  ring(4, 5, 0.47123889, 11, 0.03 * PI, 0.5);
  return out;
}

function ghastTentacles() {
  const lens = [10, 12, 9, 13, 11, 8, 12, 10, 14], out = [];
  for (let i = 0; i < 9; i++) {
    const x = ((i % 3) - 0.5 * (Math.floor(i / 3) % 2) + 0.25 - 1) * 5;
    const z = (Math.floor(i / 3) - 1) * 5;
    out.push(P('tent', [x, 24.6, z], [B(-1, 0, -1, 2, lens[i], 2, 0, 0)], { anim: { t: 'x', a: 0.14, ph: i * 1.3, f: 0.5 } }));
  }
  return out;
}

const VILLAGER_JOBS = [['No job', ''], ['Armorer', 'armorer'], ['Butcher', 'butcher'], ['Cartographer', 'cartographer'], ['Cleric', 'cleric'], ['Farmer', 'farmer'], ['Fisherman', 'fisherman'], ['Fletcher', 'fletcher'], ['Leatherworker', 'leatherworker'], ['Librarian', 'librarian'], ['Mason', 'mason'], ['Shepherd', 'shepherd'], ['Toolsmith', 'toolsmith'], ['Weaponsmith', 'weaponsmith'], ['Nitwit', 'nitwit']];
const VILLAGER_BIOMES = ['plains', 'desert', 'jungle', 'savanna', 'snow', 'swamp', 'taiga'].map((b) => [b[0].toUpperCase() + b.slice(1), b]);
const VILLAGER_LEVELS = [['No badge', ''], ['Stone', 'stone'], ['Iron', 'iron'], ['Gold', 'gold'], ['Emerald', 'emerald'], ['Diamond', 'diamond']];
// which of a layer's hat parts the game shows (from each texture's .mcmeta)
const HAT_MODE = { 'villager/profession/butcher': 'partial', 'villager/profession/farmer': 'full', 'villager/profession/fisherman': 'full', 'villager/profession/fletcher': 'full', 'villager/profession/librarian': 'full', 'villager/profession/shepherd': 'full', 'villager/type/desert': 'full', 'villager/type/snow': 'full' };

// ---- helpers for the big mobs (the viewer is flat, so chains are composed here) ----
const offX = (p, rx, o) => { const c = Math.cos(rx), s = Math.sin(rx); return [p[0] + o[0], p[1] + o[1] * c - o[2] * s, p[2] + o[1] * s + o[2] * c]; };

function dragonParts() {
  const out = [], fin = () => B(-1, -9, -3, 2, 4, 6, 48, 0);
  const seg = (name, p, rx, withFin) => P(name, p, [B(-5, -5, -5, 10, 10, 10, 192, 104)].concat(withFin ? [fin()] : []), { r: [rx, 0, 0] });
  out.push(P('body', [0, 0, 0], [B(-12, 0, -16, 24, 24, 64, 0, 0), B(-1, -6, -10, 2, 6, 12, 220, 53), B(-1, -6, 10, 2, 6, 12, 220, 53), B(-1, -6, 30, 2, 6, 12, 220, 53)]));
  for (let i = 0; i < 5; i++) out.push(seg('neck' + i, [0, 11 - i * 1.6, -21 - i * 10], -0.1 - i * 0.03, true));
  const hp = [0, 4, -76];
  out.push(P('head', hp, [B(-8, -8, -10, 16, 16, 16, 112, 30), B(-6, -1, -24, 12, 5, 16, 176, 44), B(-5, -3, -22, 2, 2, 4, 112, 0), B(3, -3, -22, 2, 2, 4, 112, 0)], { r: [-0.12, 0, 0] }));
  out.push(P('jaw', offX(hp, -0.12, [0, 4, -8]), [B(-6, 0, -16, 12, 4, 16, 176, 65)], { r: [-0.12 + 0.28, 0, 0], anim: { t: 'x', a: 0.12, f: 1.4 } }));
  for (let i = 0; i < 9; i++) { const y = 12 + i * i * 0.28; const tl = seg('tail' + i, [0, y, 56 + i * 9.6], -0.25 - i * 0.02, true); tl.anim = { t: 'y', a: 0.05 + i * 0.01, f: 0.7, ph: -i * 0.5 }; out.push(tl); }
  [-1, 1].forEach((sd) => {
    const m = sd > 0 ? { m: 1 } : {}, wx = (a, b) => sd > 0 ? a : b;
    // wings: sd<0 = the model's right (-x) side
    const wp = [12 * sd, 5, 2], wz = -0.38 * sd * -1 * -1;   // raised
    const th = 0.42 * -sd * -1;                               // + raises right wing, - raises left wing
    const ang = sd < 0 ? 0.42 : -0.42;
    out.push(P('wing', wp, [sd < 0 ? B(-56, -4, -4, 56, 8, 8, 112, 88) : B(0, -4, -4, 56, 8, 8, 112, 88, { m: 1 }), sd < 0 ? B(-56, 0, 2, 56, 0, 56, -56, 88) : B(0, 0, 2, 56, 0, 56, -56, 88, { m: 1 })], { r: [0, 0, ang], anim: { t: 'z', a: 0.3, f: 0.7, ph: sd < 0 ? 0 : PI } }));
    const tp = [wp[0] + 56 * sd * Math.cos(ang), wp[1] + 56 * sd * Math.sin(ang), wp[2]];
    const ang2 = sd < 0 ? -0.2 : 0.2;
    out.push(P('wingtip', tp, [sd < 0 ? B(-56, -2, -2, 56, 4, 4, 112, 136) : B(0, -2, -2, 56, 4, 4, 112, 136, { m: 1 }), sd < 0 ? B(-56, 0, 2, 56, 0, 56, -56, 144) : B(0, 0, 2, 56, 0, 56, -56, 144, { m: 1 })], { parent: 'wing', r: [0, 0, ang2], anim: { t: 'z', a: 0.25, f: 0.7, ph: sd < 0 ? -0.9 : PI - 0.9 } }));
    // legs (tucked)
    const fp = [12 * sd, 20, 2], frx = 1.3;
    out.push(P('fleg', fp, [B(-4, -4, -4, 8, 24, 8, 112, 104, m)], { r: [frx, 0, 0] }));
    const ftp = offX(fp, frx, [0, 20, 0]), ftx = frx - 0.5;
    out.push(P('ftip', ftp, [B(-3, -1, -3, 6, 24, 6, 226, 138, m)], { r: [ftx, 0, 0] }));
    const ffp = offX(ftp, ftx, [0, 23, 0]);
    out.push(P('ffoot', ffp, [B(-4, 0, -12, 8, 4, 16, 144, 104, m)], { r: [ftx + 0.75, 0, 0] }));
    const rp = [16 * sd, 16, 42], rrx = 1.0;
    out.push(P('rleg', rp, [B(-8, -4, -8, 16, 32, 16, 0, 0, m)], { r: [rrx, 0, 0] }));
    const rtp = offX(rp, rrx, [0, 32, -4]), rtx = rrx + 0.5;
    out.push(P('rtip', rtp, [B(-6, -2, 0, 12, 32, 12, 196, 0, m)], { r: [rtx, 0, 0] }));
    const rfp = offX(rtp, rtx, [0, 31, 4]);
    out.push(P('rfoot', rfp, [B(-9, 0, -20, 18, 6, 24, 112, 0, m)], { r: [rtx + 0.75, 0, 0] }));
  });
  return out;
}

function witherParts() {
  const rb = 0.36, tp = [-2, 6.9 + 10 * Math.cos(rb), -0.5 + 10 * Math.sin(rb)];
  return [
    P('shoulders', [0, 0, 0], [B(-10, 3.9, -0.5, 20, 3, 3, 0, 16)]),
    P('ribs', [-2, 6.9, -0.5], [B(0, 0, 0, 3, 10, 3, 0, 22), B(-4, 1.5, 0.5, 11, 2, 2, 24, 22), B(-4, 4, 0.5, 11, 2, 2, 24, 22), B(-4, 6.5, 0.5, 11, 2, 2, 24, 22)], { r: [rb, 0, 0] }),
    P('tail', tp, [B(0, 0, 0, 3, 6, 3, 12, 22)], { r: [1.15, 0, 0] }),
    P('head', [0, 0, 0], [B(-4, -4, -4, 8, 8, 8, 0, 0)], { anim: { t: 'y', a: 0.25, f: 0.7 } }),
    P('headL', [-8, 4, 0], [B(-4, -4, -4, 6, 6, 6, 32, 0)], { anim: { t: 'y', a: 0.35, f: 0.9, ph: 1.5 } }),
    P('headR', [10, 4, 0], [B(-4, -4, -4, 6, 6, 6, 32, 0)], { anim: { t: 'y', a: 0.35, f: 0.9, ph: 3.5 } }),
  ];
}

function camelParts(o) {
  const out = [];
  out.push(P('body', [0, 4, 9.5], [B(-7.5, -12, -23.5, 15, 12, 27, 0, 25)]));
  out.push(P('hump', [0, -8, -0.5], [B(-4.5, -5, -5.5, 9, 5, 11, 74, 0)]));
  out.push(P('tail', [0, -5, 13], [B(-1.5, 0, 0, 3, 14, 0, 122, 0)], { anim: { t: 'x', a: 0.12, f: 0.9 } }));
  out.push(P('head', [0, 1, -10], [B(-3.5, -7, -15, 7, 8, 19, 60, 24), B(-3.5, -21, -15, 7, 14, 7, 21, 0), B(-2.5, -21, -21, 5, 5, 6, 50, 0)], { anim: { t: 'x', a: 0.05, f: 0.9, ph: 1 } }));
  out.push(P('earL', [2.5 + 0, -20 + 0, -19.5], [B(-0.5, 0, -0.5, 3, 1, 1, 45, 0)], { parent: 'head' }));
  out.push(P('earR', [-2.5, -20, -19.5], [B(-2.5, 0, -0.5, 3, 1, 1, 67, 0)], { parent: 'head' }));
  const L = (n, x, z, uv, ph) => P(n, [x, 1, z], [B(-2.5, 2, -2.5, 5, 21, 5, uv[0], uv[1])], { anim: SW(0.7, ph) });
  out.push(L('lh', 4.9, 9.5, [58, 16], 0), L('rh', -4.9, 9.5, [94, 16], PI), L('lf', 4.9, -10.5, [0, 26], PI), L('rf', -4.9, -10.5, [0, 0], 0));
  return out;
}

function sniffer() {
  const hy = 14.5, hz = -19.48, out = [];
  out.push(P('body', [0, 5, 0], [B(-12.5, -14, -20, 25, 29, 40, 62, 68), B(-12.5, -14, -20, 25, 24, 40, 62, 0, { g: 0.5 })]));
  out.push(P('head', [0, hy, hz], [B(-6.5, -7.5, -11.5, 13, 18, 11, 8, 15), B(-6.5, 7.5, -11.5, 13, 0, 11, 21, 4), B(-6.5, -6.5, -18.5, 13, 2, 9, 10, 45), B(-6.5, -4.5, -18.5, 13, 12, 9, 10, 57)], { anim: { t: 'x', a: 0.08, f: 0.9 } }));
  out.push(P('earL', [6.51, hy - 7.5, hz - 6], [B(0, 0, -3, 1, 19, 7, 2, 0)], { parent: 'head', anim: { t: 'z', a: 0.08, f: 0.9 } }));
  out.push(P('earR', [-6.51, hy - 7.5, hz - 6], [B(-1, 0, -3, 1, 19, 7, 48, 0)], { parent: 'head', anim: { t: 'z', a: 0.08, f: 0.9, ph: PI } }));
  [-15, 0, 10].forEach((z, i) => {
    out.push(P('legL' + i, [7.5, 15, z], [B(-3.5, -1, -4, 7, 10, 8, 32, 87 + 18 * i)], { anim: SW(0.6, i % 2 ? PI : 0) }));
    out.push(P('legR' + i, [-7.5, 15, z], [B(-3.5, -1, -4, 7, 10, 8, 0, 87 + 18 * i)], { anim: SW(0.6, i % 2 ? 0 : PI) }));
  });
  return out;
}

function wardenParts() {
  return [
    P('body', [0, -21, 0], [B(-9, -13, -4, 18, 21, 11, 0, 0)]),
    P('head', [0, -34, 0], [B(-8, -16, -5, 16, 16, 10, 0, 32)]),
    P('tendrilL', [8, -46, 0], [B(0, -13, 0, 16, 16, 0, 58, 0)]),
    P('tendrilR', [-8, -46, 0], [B(-16, -13, 0, 16, 16, 0, 52, 32)]),
    P('armR', [-13, -34, 1], [B(-4, 0, -4, 8, 28, 8, 44, 50)], { anim: SW(0.5, PI) }),
    P('armL', [13, -34, 1], [B(-4, 0, -4, 8, 28, 8, 0, 58)], { anim: SW(0.5, 0) }),
    P('legR', [-5.9, -13, 0], [B(-3.1, 0, -3, 6, 13, 6, 76, 48)], { anim: SW(0.7, 0) }),
    P('legL', [5.9, -13, 0], [B(-2.9, 0, -3, 6, 13, 6, 76, 76)], { anim: SW(0.7, PI) }),
  ];
}

function creakingParts() {   // head sits over the seam between torso and a higher shoulder block; two long arms, two legs
  return [
    P('head', [0, 10, 0], [B(-4, -10, -3, 6, 10, 6, 0, 0)]),
    P('torso', [0, 10, 0], [B(0, 0, -2.5, 6, 13, 5, 0, 16)]),
    P('shoulders', [0, 9, 0], [B(-6, 0, -2.5, 6, 7, 5, 24, 0)]),
    P('armR', [-7.5, 10, 0], [B(-1.5, 0, -1.5, 3, 21, 3, 22, 13)], { anim: SW(0.5, PI) }),
    P('armL', [7.5, 11, 0], [B(-1.5, 0, -1.5, 3, 19, 3, 0, 34)], { anim: SW(0.5, 0) }),
    P('legR', [1.5, 23, 0], [B(-1.5, 0, -1.5, 3, 16, 3, 30, 40)], { anim: SW(0.6, 0) }),
    P('legL', [4.5, 23, 0], [B(-1.5, 0, -1.5, 3, 16, 3, 42, 40)], { anim: SW(0.6, PI) }),
    P('twigA', [-1, 10, 0], [B(-5.5, -13, 0, 11, 6, 0, 53, 16, { trans: 1 })], { parent: 'head', r: [0, 0.6, 0] }),
    P('twigB', [-3, 9, 0], [B(-5, -3, 0, 10, 4, 0, 52, 22, { trans: 1 })], { parent: 'shoulders', r: [0, -0.7, 0.15] }),
    P('twigC', [3, 10, 0], [B(0, 13, 2.6, 0, 11, 6, 40, 13, { trans: 1 })], { parent: 'torso' }),
  ];
}

// ---- nether mobs ----
function piglinParts(raised) {
  const out = [
    P('head', [0, 0, 0], [B(-5, -8, -4, 10, 8, 8, 0, 0), B(-2, -4, -5, 4, 4, 1, 31, 1), B(2, -2, -5, 1, 2, 1, 2, 4), B(-3, -2, -5, 1, 2, 1, 2, 0)]),
    P('earL', [4.5, -6, 0], [B(0, 0, -2, 1, 5, 4, 51, 6)], { r: [0, 0, -0.5236], anim: { t: 'z', a: 0.12, f: 1.1 } }),
    P('earR', [-4.5, -6, 0], [B(-1, 0, -2, 1, 5, 4, 39, 6)], { r: [0, 0, 0.5236], anim: { t: 'z', a: 0.12, f: 1.1, ph: PI } }),
    P('body', [0, 0, 0], [B(-4, 0, -2, 8, 12, 4, 16, 16)]),
    P('armR', [-5, 2, 0], [B(-3, -2, -2, 4, 12, 4, 40, 16)], raised ? { r: [-H, 0, 0], anim: SW(0.06, PI) } : { anim: SW(0.7, PI) }),
    P('armL', [5, 2, 0], [B(-1, -2, -2, 4, 12, 4, 32, 48)], raised ? { r: [-H, 0, 0], anim: SW(0.06, 0) } : { anim: SW(0.7, 0) }),
    P('legR', [-1.9, 12, 0], [B(-2, 0, -2, 4, 12, 4, 0, 16)], { anim: SW(0.85, 0) }),
    P('legL', [1.9, 12, 0], [B(-2, 0, -2, 4, 12, 4, 16, 48)], { anim: SW(0.85, PI) }),
  ];
  return out;
}

function hoglinParts() {
  const hp = [0, 2, -16], hr = 0.87266, out = [];
  out.push(P('body', [0, 7, 0], [B(-8, -7, -13, 16, 14, 26, 1, 1)]));
  out.push(P('mane', [0, -7, -7], [B(0, 0, -9, 0, 10, 19, 90, 33)]));
  out.push(P('head', hp, [B(-7, -3, -19, 14, 6, 19, 61, 1)], { r: [hr, 0, 0], anim: { t: 'x', a: 0.05, f: 1 } }));
  out.push(P('earR', offX(hp, hr, [-6.5, -2, -3]), [B(-6, -1, 0, 6, 1, 4, 1, 1)], { parent: 'head', r: [hr, 0, -0.6981], ord: 'XYZ' }));
  out.push(P('earL', offX(hp, hr, [6.5, -2, -3]), [B(0, -1, 0, 6, 1, 4, 1, 6)], { parent: 'head', r: [hr, 0, 0.6981], ord: 'XYZ' }));
  out.push(P('hornR', offX(hp, hr, [-7, 2, -12]), [B(-1, -11, -1, 2, 11, 2, 10, 13)], { parent: 'head', r: [hr, 0, 0] }));
  out.push(P('hornL', offX(hp, hr, [7, 2, -12]), [B(-1, -11, -1, 2, 11, 2, 1, 13)], { parent: 'head', r: [hr, 0, 0] }));
  out.push(P('flR', [-4, 10, -8.5], [B(-3, 0, -3, 6, 14, 6, 66, 42)], { anim: SW(0.7, 0) }));
  out.push(P('flL', [4, 10, -8.5], [B(-3, 0, -3, 6, 14, 6, 41, 42)], { anim: SW(0.7, PI) }));
  out.push(P('hlR', [-5, 13, 10], [B(-2.5, 0, -2.5, 5, 11, 5, 21, 45)], { anim: SW(0.7, PI) }));
  out.push(P('hlL', [5, 13, 10], [B(-2.5, 0, -2.5, 5, 11, 5, 0, 45)], { anim: SW(0.7, 0) }));
  return out;
}

function striderParts() {
  const out = [P('body', [0, 1, 0], [B(-8, -6, -8, 16, 14, 16, 0, 0)])];
  out.push(P('legR', [-4, 8, 0], [B(-2, 0, -2, 4, 17, 4, 0, 32)], { anim: SW(0.5, 0) }));
  out.push(P('legL', [4, 8, 0], [B(-2, 0, -2, 4, 17, 4, 0, 55)], { anim: SW(0.5, PI) }));
  [[-3, 0.7], [1, 0.1], [5, -0.5]].forEach(([y, a], i) => {
    out.push(P('hairR' + i, [-8, y, 0], [B(-12, 0, -8, 12, 0, 16, 16, 33)], { r: [0, 0, a], anim: { t: 'z', a: 0.08, f: 1.2, ph: i } }));
    out.push(P('hairL' + i, [8, y, 0], [B(0, 0, -8, 12, 0, 16, 16, 33, { m: 1 })], { r: [0, 0, -a], anim: { t: 'z', a: 0.08, f: 1.2, ph: i + 2 } }));
  });
  return out;
}

// ---- illager-style mobs (villager skeleton, arms crossed) ----
function illagerParts(o) {
  o = o || {};
  return [
    P('head', [0, 0, 0], [B(-4, -10, -4, 8, 10, 8, 0, 0)].concat(o.hat ? [B(-4, -10, -4, 8, 10, 8, 32, 0, { g: 0.45, hat: 1 })] : [])),
    P('nose', [0, -2, 0], [B(-1, -1, -6, 2, 4, 2, 24, 0)]),
    P('body', [0, 0, 0], [B(-4, 0, -3, 8, 12, 6, 16, 20), B(-4, 0, -3, 8, 18, 6, 0, 38, { g: 0.5 })]),
    P('arms', [0, 3, -1], [B(-8, -2, -2, 4, 8, 4, 44, 22), B(4, -2, -2, 4, 8, 4, 44, 22, { m: 1 }), B(-4, 2, -2, 8, 4, 4, 40, 38)], { r: [-0.75, 0, 0] }),
    P('legR', [-2, 12, 0], [B(-2, 0, -2, 4, 12, 4, 0, 22)], { anim: SW(0.8, 0) }),
    P('legL', [2, 12, 0], [B(-2, 0, -2, 4, 12, 4, 0, 22, { m: 1 })], { anim: SW(0.8, PI) }),
  ];
}
function ravagerParts() {
  return [
    P('head', [0, 15, -17], [B(-8, -20, -14, 16, 20, 16, 0, 0), B(-2, -6, -18, 4, 8, 4, 0, 0), B(-8, 0, -16, 16, 3, 16, 0, 36)], { anim: { t: 'x', a: 0.05, f: 1 } }),
    P('hornR', [0, 15, -17], [B(-10, -14, -8, 2, 14, 4, 74, 55)], { parent: 'head', r: [1.0995574, 0, 0] }),
    P('hornL', [0, 15, -17], [B(8, -14, -8, 2, 14, 4, 74, 55, { m: 1 })], { parent: 'head', r: [1.0995574, 0, 0] }),
    P('neck', [0, 3, -6], [B(-5, -1, -18, 10, 10, 18, 68, 73)]),
    P('body', [0, 5, 2], [B(-7, -10, -7, 14, 16, 20, 0, 55), B(-6, 6, -7, 12, 13, 18, 0, 91)], { r: [H, 0, 0] }),
    P('hindR', [-8, -9, 18], [B(-4, 0, -4, 8, 37, 8, 96, 0)], { anim: SW(0.6, 0) }),
    P('hindL', [8, -9, 18], [B(-4, 0, -4, 8, 37, 8, 96, 0, { m: 1 })], { anim: SW(0.6, PI) }),
    P('frontR', [-8, -9, -5], [B(-4, 0, -4, 8, 37, 8, 64, 0)], { anim: SW(0.6, PI) }),
    P('frontL', [8, -9, -5], [B(-4, 0, -4, 8, 37, 8, 64, 0, { m: 1 })], { anim: SW(0.6, 0) }),
  ];
}
function phantomParts() {
  const w = (sd) => { const m = sd < 0 ? { m: 1 } : null; const x = (a, wd) => sd > 0 ? a : -a - wd;
    return [P('wing', [sd > 0 ? 2 : -3, -2, -8], [B(x(0, 6), 0, 0, 6, 2, 9, 23, 12, m)], { r: [0, 0, -0.1 * sd], anim: { t: 'z', a: 0.35, f: 1.6, ph: sd > 0 ? 0 : PI } }),
      P('tip', [sd > 0 ? 8 : -9, -1, -8], [B(x(0, 13), 0, 0, 13, 1, 9, 16, 24, m)], { parent: 'wing', r: [0, 0, -0.1 * sd], anim: { t: 'z', a: 0.2, f: 1.6, ph: sd > 0 ? 0.6 : PI + 0.6 } })]; };
  return [P('body', [0, 0, 0], [B(-3, -2, -8, 5, 3, 9, 0, 8)]), P('head', [0, 1, -7], [B(-4, -2, -5, 7, 3, 5, 0, 0)], { r: [0.2, 0, 0] }),
    P('tail', [0, -2, 1], [B(-2, 0, 0, 3, 2, 6, 3, 20)], { anim: { t: 'x', a: 0.1, f: 1 } }), P('tailtip', [0, -2, 7], [B(-1, 0, 0, 1, 1, 6, 4, 29)], { parent: 'tail', anim: { t: 'x', a: 0.15, f: 1, ph: 1 } })].concat(w(1), w(-1));
}
function vexParts() {
  return [P('head', [0, 0, 0], [B(-2.5, -5, -2.5, 5, 5, 5, 0, 0)]), P('body', [0, 0, 0], [B(-1.5, 0, -1, 3, 4, 2, 0, 10), B(-1.5, 1, -1, 3, 5, 2, 0, 16, { g: -0.2 })]),
    P('armR', [-1.75, 0.25, 0], [B(-1.25, -0.5, -1, 2, 4, 2, 23, 0)], { r: [0, 0, 0.6], anim: { t: 'z', a: 0.15, f: 1.2 } }), P('armL', [1.75, 0.25, 0], [B(-0.75, -0.5, -1, 2, 4, 2, 23, 6, { m: 1 })], { r: [0, 0, -0.6], anim: { t: 'z', a: 0.15, f: 1.2, ph: PI } }),
    P('wingR', [-0.5, 1, 1], [B(-8, 0, 0, 8, 5, 0, 16, 22)], { r: [0, 0.6, 0], anim: { t: 'y', a: 0.5, f: 2 } }), P('wingL', [0.5, 1, 1], [B(0, 0, 0, 8, 5, 0, 16, 22, { m: 1 })], { r: [0, -0.6, 0], anim: { t: 'y', a: 0.5, f: 2, ph: PI } })];
}
function shulkerParts() {
  return [P('base', [0, 24, 0], [B(-8, -8, -8, 16, 8, 16, 0, 28)]), P('lid', [0, 17, 0], [B(-8, -16, -8, 16, 12, 16, 0, 0)]), P('head', [0, 12, 0], [B(-3, 0, -3, 6, 6, 6, 0, 52)], { anim: { t: 'y', a: 0.4, f: 0.6 } })];
}
function horseParts() {
  const out = [P('body', [0, 11, 9], [B(-5, -8, -17, 10, 10, 22, 0, 32)]), P('tail', [0, 3, 14], [B(-1.5, 0, 0, 3, 14, 4, 42, 36)], { r: [0.5236, 0, 0], anim: { t: 'z', a: 0.1, f: 1 } }),
    P('head', [0, 4, -10], [B(-3, -11, -2, 6, 5, 7, 0, 13), B(-2, -11, -7, 4, 5, 5, 0, 25), B(-2, -11, -2, 4, 12, 7, 0, 35), B(-1, -11, 5, 2, 16, 2, 56, 36), B(-2.55, -13, 4, 2, 3, 1, 19, 16), B(0.55, -13, 4, 2, 3, 1, 19, 16)], { r: [0.5236, 0, 0], anim: { t: 'x', a: 0.05, f: 0.9 } })];
  [[-3.5, 10, 0], [3.5, 10, PI], [-3.5, -6, PI], [3.5, -6, 0]].forEach(([x, z, ph], i) => out.push(P('leg' + i, [x, 13, z], [B(-2, 0, -2, 4, 11, 4, 48, 21, x > 0 ? { m: 1 } : null)], { anim: SW(0.7, ph) })));
  return out;
}
// ---- generic helpers for animals ----
const legs4 = (o) => [[-o.x, o.zb, 0], [o.x, o.zb, PI], [-o.x, o.zf, PI], [o.x, o.zf, 0]].map(([x, z, ph], i) =>
  P('leg' + i, [x, o.y, z], [B((o.bs ? o.bs[i] : o.b)[0], (o.bs ? o.bs[i] : o.b)[1], (o.bs ? o.bs[i] : o.b)[2], (o.bs ? o.bs[i] : o.b)[3], (o.bs ? o.bs[i] : o.b)[4], (o.bs ? o.bs[i] : o.b)[5], (o.uvs ? o.uvs[i] : o.uv)[0], (o.uvs ? o.uvs[i] : o.uv)[1], x > 0 && !o.nomirror ? { m: 1 } : null)], { anim: SW(o.sw || 0.7, ph) }));
function fishParts(c) { // c: body [w,h,d,u,v], head, tail
  const out = [P('body', [0, 22, 0], [B(-c.w / 2, -c.h, -c.d / 2, c.w, c.h, c.d, c.u, c.v)], { anim: { t: 'y', a: 0.15, f: 1.5 } })];
  if (c.head) out.push(P('head', [0, 22, -c.d / 2], [B(-c.head[0] / 2, -c.head[1], -c.head[2], c.head[0], c.head[1], c.head[2], c.head[3], c.head[4])], { parent: 'body' }));
  if (c.tail) out.push(P('tail', [0, 22 - c.h / 2, c.d / 2], [B(0, -c.tail[1] / 2, 0, 0, c.tail[1], c.tail[0], c.tail[2], c.tail[3])], { parent: 'body', anim: { t: 'y', a: 0.5, f: 2 } }));
  if (c.dorsal) out.push(P('dorsal', [0, 22 - c.h, 0], [B(0, -c.dorsal[1], -c.dorsal[0] / 2, 0, c.dorsal[1], c.dorsal[0], c.dorsal[2], c.dorsal[3])], { parent: 'body' }));
  return out;
}
function horseParts2(o) {
  o = o || {};
  const p = horseParts();
  if (o.longEars) { const h = p.find((x) => x.name === 'head'); h.boxes = h.boxes.slice(0, 3).concat([B(-2.55, -19, 4, 2, 7, 1, 19, 16), B(0.55, -19, 4, 2, 7, 1, 19, 16)]); }
  return p;
}
function llamaParts() {
  return [P('head', [0, 7, -6], [B(-2, -14, -10, 4, 4, 9, 0, 0), B(-4, -16, -6, 8, 18, 6, 0, 14), B(-4, -19, -4, 3, 3, 2, 17, 0), B(1, -19, -4, 3, 3, 2, 17, 0)], { anim: { t: 'x', a: 0.04, f: 1 } }),
    P('body', [0, 5, 2], [B(-6, -10, -7, 12, 18, 10, 29, 0)], { r: [H, 0, 0] })].concat(legs4({ x: 3.5, y: 10, zb: 5, zf: -5, b: [-2, 0, -2, 4, 14, 4], uv: [29, 29] }));
}
function catParts() {
  return [P('head', [0, 15, -9], [B(-2.5, -2, -3, 5, 4, 5, 0, 0), B(-1.5, 0.001, -4, 3, 2, 2, 0, 24), B(-2, -3, 0, 1, 1, 2, 0, 10), B(1, -3, 0, 1, 1, 2, 6, 10)]),
    P('body', [0, 12, -10], [B(-2, 3, -8, 4, 16, 6, 20, 0)], { r: [H, 0, 0] }),
    P('tail1', [0, 15, 8], [B(-0.5, 0, 0, 1, 8, 1, 0, 15)], { r: [0.9, 0, 0], anim: { t: 'z', a: 0.15, f: 1.2 } }),
    P('tail2', [0, 20, 14], [B(-0.5, 0, 0, 1, 8, 1, 4, 15)], { parent: 'tail1', r: [1.2, 0, 0] }),
    P('hindR', [-1.1, 18, 5], [B(-1, 0, 1, 2, 6, 2, 8, 13)], { anim: SW(0.7, 0) }), P('hindL', [1.1, 18, 5], [B(-1, 0, 1, 2, 6, 2, 8, 13)], { anim: SW(0.7, PI) }),
    P('frontR', [-1.2, 14.1, -5], [B(-1, 0, 0, 2, 10, 2, 40, 0)], { anim: SW(0.7, PI) }), P('frontL', [1.2, 14.1, -5], [B(-1, 0, 0, 2, 10, 2, 40, 0)], { anim: SW(0.7, 0) })];
}
function foxParts() {
  return [P('head', [0, 16.5, -3], [B(-4, -2, -5, 8, 6, 6, 1, 5), B(-4, -5, -4, 2, 2, 1, 8, 1), B(2, -5, -4, 2, 2, 1, 15, 1), B(-2, 2, -8, 4, 2, 3, 6, 18)]),
    P('body', [0, 16, -6], [B(-3, 3.999, -3.5, 6, 11, 6, 24, 15)], { r: [H, 0, 0] }),
    P('tail', [0, 16, 7], [B(-2, 0, -1, 4, 9, 5, 30, 0)], { r: [H, 0, 0], anim: { t: 'z', a: 0.12, f: 1 } })].concat(legs4({ x: 2, y: 17.5, zb: 7, zf: 0, b: [-2, 0, -1, 2, 6, 2], uvs: [[13, 24], [13, 24], [4, 24], [4, 24]], nomirror: 1 }));
}
function rabbitParts() {   // every box fitted against the skin
  return [P('body', [0, 17, 0], [B(-4, -3, -5, 8, 6, 10, 0, 10)]), P('head', [0, 15, -5], [B(-2.5, -4, -5, 5, 5, 5, 0, 16)]),
    P('earR', [-1.5, 11, -7.5], [B(-1, -5, -0.5, 2, 5, 1, 26, 0)], { r: [0, 0, -0.15] }), P('earL', [1.5, 11, -7.5], [B(-1, -5, -0.5, 2, 5, 1, 32, 0)], { r: [0, 0, 0.15] }),
    P('haunchR', [-5, 18, 3.5], [B(-2, -2, -2, 4, 4, 4, 20, 16)], { anim: SW(0.5, 0) }), P('haunchL', [5, 18, 3.5], [B(-2, -2, -2, 4, 4, 4, 20, 16, { m: 1 })], { anim: SW(0.5, PI) }),
    P('footR', [-5, 23, 3.5], [B(-1, 0, -4, 2, 1, 6, 20, 24)], { anim: SW(0.5, 0) }), P('footL', [5, 23, 3.5], [B(-1, 0, -4, 2, 1, 6, 36, 24)], { anim: SW(0.5, PI) }),
    P('frontR', [-2.5, 20, -3.5], [B(-1, 0, -1, 2, 4, 2, 36, 18)], { anim: SW(0.5, PI) }), P('frontL', [2.5, 20, -3.5], [B(-1, 0, -1, 2, 4, 2, 44, 18)], { anim: SW(0.5, 0) })];
}
function pandaParts() {
  return [P('head', [0, 11.5, -17], [B(-6.5, -5, -4, 13, 10, 9, 0, 6), B(-3, 0, -6, 6, 3, 2, 45, 16), B(-8.5, -8, -1, 5, 4, 1, 52, 25), B(3.5, -8, -1, 5, 4, 1, 52, 25)]),
    P('body', [0, 10, 0], [B(-9.5, -13, -6.5, 19, 26, 13, 0, 25)], { r: [H, 0, 0] })].concat(legs4({ x: 5.5, y: 15, zb: 9, zf: -9, b: [-3, 0, -3, 6, 9, 6], uv: [40, 0], sw: 0.6 }));
}
function bearParts() {
  const hind = [-2, 0, -2, 4, 10, 8], fr = [-2, 0, -2, 4, 10, 6];
  return [P('head', [0, 10, -16], [B(-3.5, -3, -3, 7, 7, 7, 0, 0), B(-2.5, 1, -6, 5, 3, 3, 0, 44), B(-4.5, -4, -1, 2, 2, 1, 26, 0), B(2.5, -4, -1, 2, 2, 1, 26, 0)]),
    P('body', [0, 9, 12], [B(-5, -13, -7, 10, 14, 11, 0, 19), B(-4, -25, -7, 8, 12, 10, 39, 0)], { r: [H, 0, 0] })].concat(legs4({ x: 3.5, y: 14, zb: 6, zf: -7, bs: [hind, hind, fr, fr], uvs: [[50, 22], [50, 22], [50, 40], [50, 40]] }));
}
function goatParts() {   // layout verified against the skin (head 34,46 / body 1,1 / legs 36,29 49,29 35,2 49,2 / horns 12,55)
  const hind = [-1.5, 0, -1.5, 3, 6, 3], fr = [-1.5, 0, -1.5, 3, 10, 3];
  return [P('head', [0.5, 14, -1], [B(-2, -8, -9, 5, 7, 10, 34, 46), B(-2.5, -14, -6, 2, 7, 2, 12, 55), B(1.5, -14, -6, 2, 7, 2, 12, 55, { m: 1 })], { anim: { t: 'x', a: 0.05, f: 1 } }),
    P('body', [0, 24, 0], [B(-4.5, -17, -7, 9, 11, 16, 1, 1)])].concat(legs4({ x: 3, y: 18, zb: 7, zf: -4.5, bs: [hind, hind, fr, fr], uvs: [[36, 29], [49, 29], [35, 2], [49, 2]], nomirror: 1 })).map((p) => { if (/^leg[23]$/.test(p.name)) p.p = [p.p[0], 14, p.p[2]]; return p; });
}
function beeParts() {
  return [P('body', [0, 19, 0], [B(-3.5, -4, -5, 7, 7, 10, 0, 0)]),
    P('wingR', [-1.5, 15, -3], [B(-7, 0, 0, 7, 0, 6, 2, 18)], { r: [0, 0, 0.3], anim: { t: 'z', a: 0.6, f: 3 } }), P('wingL', [1.5, 15, -3], [B(0, 0, 0, 7, 0, 6, 9, 24, { m: 1 })], { r: [0, 0, -0.3], anim: { t: 'z', a: 0.6, f: 3, ph: PI } })];
}
function batParts() {   // approximate: the 32x32 bat skin could not be fully decoded, faces are picked from the skin by hand
  const dark = [2, 2, 6, 5], eyes = [1, 9, 6, 3], wing = [16, 2, 6, 10], skin = (r) => ({ front: r, back: r, left: r, right: r, top: r, bottom: r });
  return [P('head', [0, 7, 0], [B(-3, -3, -3, 6, 6, 6, 0, 0, { fu: Object.assign(skin(dark), { front: [1, 8, 6, 5] }) }), B(-4, -6, -2, 3, 4, 0, 0, 0, { fu: skin([16, 15, 6, 4]) }), B(1, -6, -2, 3, 4, 0, 0, 0, { fu: skin([16, 15, 6, 4]) })]),
    P('body', [0, 7, 0], [B(-3, 3, -3, 6, 12, 6, 0, 0, { fu: skin([10, 9, 6, 4]) })]),
    P('wingR', [-3, 8, 1.5], [B(-14, 1, 0, 14, 16, 0, 0, 0, { fu: skin([12, 2, 16, 12]) })], { anim: { t: 'y', a: 0.7, f: 2.5 } }), P('wingL', [3, 8, 1.5], [B(0, 1, 0, 14, 16, 0, 0, 0, { fu: skin([12, 2, 16, 12]) })], { anim: { t: 'y', a: 0.7, f: 2.5, ph: PI } })];
}
function parrotParts() {
  return [P('body', [0, 16.5, -3], [B(-1.5, 0, -1.5, 3, 6, 3, 2, 8)], { r: [0.4, 0, 0] }), P('tail', [0, 21.1, 1.2], [B(-1.5, 0, -1, 3, 4, 1, 22, 1)], { r: [1.0, 0, 0] }),
    P('head', [0, 15.7, -2.8], [B(-1, -1.5, -1, 2, 3, 2, 2, 2), B(-0.5, -1, -2, 1, 2, 1, 10, 0), B(-0.5, -1.5, -1.5, 1, 1, 1, 11, 7)]),
    P('wingR', [-1.5, 16.9, -2.8], [B(-0.5, 0, -1.5, 1, 5, 3, 19, 8)], { r: [0.1, 0, 0.1], anim: { t: 'z', a: 0.2, f: 2 } }), P('wingL', [1.5, 16.9, -2.8], [B(-0.5, 0, -1.5, 1, 5, 3, 19, 8)], { r: [0.1, 0, -0.1], anim: { t: 'z', a: 0.2, f: 2, ph: PI } }),
    P('legR', [-0.9, 22.1, -1.5], [B(-0.5, 0, -0.5, 1, 2, 1, 14, 18)]), P('legL', [0.9, 22.1, -1.5], [B(-0.5, 0, -0.5, 1, 2, 1, 14, 18)])];
}
function frogParts() {   // eyes, arms and hind legs fitted to the skin; body/head are best guesses (proportions follow the in-game look)
  return [P('body', [0, 22.5, 4], [B(-3.5, -2, -8, 7, 3, 9, 10, 1)]), P('head', [0, 22, -3], [B(-3.5, -2, -6, 7, 3, 6, 12, 3)]),
    P('eyeR', [-3, 19.5, -8], [B(-1.5, -2, -1.5, 3, 2, 3, 0, 0)]), P('eyeL', [3, 19.5, -8], [B(-1.5, -2, -1.5, 3, 2, 3, 0, 5)]),
    P('hindR', [-5, 22, 3], [B(-1.5, -1, -2, 3, 3, 4, 0, 25)], { r: [0, 0.5, 0], anim: SW(0.5, 0) }), P('hindL', [5, 22, 3], [B(-1.5, -1, -2, 3, 3, 4, 14, 25)], { r: [0, -0.5, 0], anim: SW(0.5, PI) }),
    P('frontR', [-4.5, 22, -4], [B(-1, -1, -1.5, 2, 3, 3, 0, 32)], { r: [0, 0.4, 0], anim: SW(0.5, PI) }), P('frontL', [4.5, 22, -4], [B(-1, -1, -1.5, 2, 3, 3, 0, 38)], { r: [0, -0.4, 0], anim: SW(0.5, 0) })];
}
function armadilloParts() {
  return [P('body', [0, 21, 0], [B(-4, -8, -6, 8, 8, 12, 0, 40), B(-4.2, -8.4, -6.2, 8.4, 7, 12.4, 0, 20)]), P('head', [0, 17, -6], [B(-1.5, -5, -2, 3, 5, 2, 43, 15)]),
    P('earR', [-1.5, 12, -7], [B(0, -3, -0.5, 0, 3, 1, 43, 10)]), P('earL', [1.5, 12, -7], [B(0, -3, -0.5, 0, 3, 1, 47, 10)]),
    P('tail', [0, 18, 6], [B(-0.5, 0, 0, 1, 6, 1, 44, 53)], { r: [-1.2, 0, 0] })].concat(legs4({ x: 3, y: 21, zb: 4, zf: -4, b: [-1, 0, -1, 2, 3, 2], uvs: [[42, 31], [51, 31], [42, 43], [51, 43]], nomirror: 1 }));
}
function copperGolemParts() {   // boxes from the statue (it faces +z there), turned 180 degrees about the model axis
  const q = (n, py, b, a) => P(n, [0, py, 0], b, Object.assign({ r: [0, PI, 0] }, a || {}));
  return [q('legR', -5, [B(-4, 0, -2, 4, 5, 4, 0, 27)], { anim: SW(0.5, 0) }), q('legL', -5, [B(0, 0, -2, 4, 5, 4, 16, 27)], { anim: SW(0.5, PI) }),
    q('armR', -11, [B(-7, 0, -2, 3, 10, 4, 36, 16)], { anim: SW(0.4, PI) }), q('armL', -11, [B(4, 0, -2, 3, 10, 4, 50, 16)], { anim: SW(0.4, 0) }),
    q('body', 0, [B(-4, -11, -3, 8, 6, 6, 0, 15)]), q('head', 0, [B(-4, -16, -5, 8, 5, 10, 0, 0), B(-1, -13, -7, 2, 4, 2, 56, 0), B(-2, -20, -2, 4, 4, 4, 37, 0)], { r: [0, 0, 0] })];
}
function guardianParts() {
  const out = [P('head', [0, 18, 0], [B(-6, -6, -8, 12, 12, 16, 0, 0), B(-8, -6, -6, 2, 12, 12, 0, 28), B(6, -6, -6, 2, 12, 12, 0, 28, { m: 1 }), B(-6, -8, -6, 12, 2, 12, 16, 40), B(-6, 6, -6, 12, 2, 12, 16, 40), B(-1, -1.5, -8.5, 2, 2, 1, 8, 0)]),
    P('tail1', [0, 18, 8], [B(-2, -2, 0, 4, 4, 8, 40, 0)], { anim: { t: 'y', a: 0.25, f: 1.5 } }), P('tail2', [0, 18, 16], [B(-1.5, -1.5, 0, 3, 3, 7, 0, 54)], { parent: 'tail1', anim: { t: 'y', a: 0.35, f: 1.5, ph: 0.7 } })];
  return out;
}
function dolphinParts() {
  return [P('body', [0, 22, -5], [B(-4, -7, 0, 8, 7, 13, 22, 0)]), P('head', [0, 18, -3], [B(-4, -3, -3, 8, 7, 6, 0, 0), B(-1, 2, -7, 2, 2, 4, 0, 13)]),
    P('dorsal', [0, 15, 4], [B(-0.5, -4, 0, 1, 4, 5, 51, 0)]), P('finR', [-4, 20, -2], [B(-1, 0, 0, 1, 4, 7, 48, 20)], { r: [0.5, 0, 0.5] }), P('finL', [4, 20, -2], [B(0, 0, 0, 1, 4, 7, 48, 20, { m: 1 })], { r: [0.5, 0, -0.5] }),
    P('tail', [0, 19.5, 8], [B(-2, -2.5, 0, 4, 5, 11, 0, 19)], { anim: { t: 'x', a: 0.2, f: 1.5 } }), P('tailfin', [0, 19.5, 19], [B(-5, -0.5, 0, 10, 1, 6, 19, 20)], { parent: 'tail', anim: { t: 'x', a: 0.3, f: 1.5, ph: 0.5 } })];
}
function axolotlParts() {
  return [P('body', [0, 22, 0], [B(-4, -4, -5, 8, 4, 10, 0, 11)]), P('head', [0, 22, -5], [B(-4, -5, -5, 8, 5, 5, 0, 1), B(-8, -6, -3, 4, 5, 0, 3, 37), B(4, -6, -3, 4, 5, 0, 3, 37, { m: 1 })]),
    P('tail', [0, 21, 5], [B(0, -5, 0, 0, 5, 12, 2, 19)], { anim: { t: 'y', a: 0.4, f: 1.5 } }),
    P('legR', [-4, 21, -3], [B(-3, 0, -1, 3, 5, 0, 11, 34)], { r: [0, 0, -0.5] }), P('legL', [4, 21, -3], [B(0, 0, -1, 3, 5, 0, 11, 34, { m: 1 })], { r: [0, 0, 0.5] }),
    P('hindR', [-4, 21, 4], [B(-3, 0, -1, 3, 5, 0, 11, 34)], { r: [0, 0, -0.5] }), P('hindL', [4, 21, 4], [B(0, 0, -1, 3, 5, 0, 11, 34, { m: 1 })], { r: [0, 0, 0.5] })];
}
function turtleParts() {
  return [P('head', [0, 19, -10], [B(-3, -1, -3, 6, 5, 6, 3, 0)], { anim: { t: 'x', a: 0.08, f: 0.9 } }), P('body', [0, 11, -10], [B(-9.5, 3, -10, 19, 20, 6, 7, 37), B(-5.5, 3, -13, 11, 18, 3, 31, 1)], { r: [H, 0, 0] }),
    P('hindR', [-3.5, 22, 11], [B(-2, 0, 0, 4, 1, 10, 1, 23)], { anim: SW(0.4, 0) }), P('hindL', [3.5, 22, 11], [B(-2, 0, 0, 4, 1, 10, 1, 23)], { anim: SW(0.4, PI) }),
    P('frontR', [-5, 21, -4], [B(-13, 0, -2, 13, 1, 5, 27, 30)], { r: [0, 0, 0.1], anim: { t: 'z', a: 0.3, f: 1.2 } }), P('frontL', [5, 21, -4], [B(0, 0, -2, 13, 1, 5, 27, 30)], { r: [0, 0, -0.1], anim: { t: 'z', a: 0.3, f: 1.2, ph: PI } })];
}
function nautilusParts() {   // shell (0,0) is exact; head faces are picked from the skin by hand
  const f = { front: [0, 76, 10, 8], back: [0, 76, 10, 8], right: [3, 68, 10, 8], left: [25, 68, 10, 8], top: [14, 57, 10, 10], bottom: [24, 57, 10, 10] };
  return [P('shell', [0, 12, 3], [B(-7, -9, -8, 14, 9, 16, 0, 0)], { r: [-0.15, 0, 0] }), P('head', [0, 17, -4], [B(-4, -7, -8, 8, 7, 8, 0, 56, { fu: f })], { anim: { t: 'x', a: 0.05, f: 1 } })];
}
function breezeParts() {   // head + three wind rods (the swirling wind is a separate texture)
  return [P('head', [0, 10, 0], [B(-4, -8, -4, 8, 8, 8, 0, 0)], { anim: { t: 'y', a: 0.25, f: 0.7 } })].concat(
    [0, 1, 2].map((i) => P('rod' + i, [Math.cos(i * 2.094 + 0.5) * 5, 18, Math.sin(i * 2.094 + 0.5) * 5], [B(-1, -8, -1, 2, 8, 2, 0, 17)], { r: [0, 0, 0], anim: { t: 'y', a: 0.3, f: 0.8, ph: i } })));
}
function squidParts() {
  const out = [P('body', [0, 8, 0], [B(-6, -8, -6, 12, 16, 12, 0, 0)])];
  for (let i = 0; i < 8; i++) { const a = i * PI / 4, c = Math.cos(a) * 5, d = Math.sin(a) * 5;
    out.push(P('t' + i, [c, 15, d], [B(-1, 0, -1, 2, 18, 2, 48, 0)], { r: [0, -a + PI / 2, 0.15], anim: { t: 'z', a: 0.2, f: 1.2, ph: i } })); }
  return out;
}
function bugParts(segs) {  // silverfish / endermite: [w,h,d,u,v] chained along z
  let z = 0; const out = [];
  const tot = segs.reduce((a, s) => a + s[2], 0);
  segs.forEach((g, i) => { out.push(P('seg' + i, [0, 0, 0], [B(-g[0] / 2, 24 - g[1], z - tot / 2, g[0], g[1], g[2], g[3], g[4])], { anim: { t: 'x', a: 0, f: 1 } })); z += g[2]; });
  return out;
}
function witchParts() {
  return [
    P('head', [0, 0, 0], [B(-4, -10, -4, 8, 10, 8, 0, 0), B(-5, -10.5, -5, 10, 2, 10, 0, 64)]),
    P('hat2', [1.75, -10.3, 1.75], [B(-5, -2, -5, 7, 4, 7, 0, 76)], { r: [-0.05, 0, 0.026] }),
    P('hat3', [1.75, -8.3, 1.75], [B(-5, -4, -5, 4, 4, 4, 0, 87)], { r: [-0.1, 0, 0.052] }),
    P('hat4', [1.75, -4.3, 1.75], [B(-5, -6, -5, 1, 2, 1, 0, 95, { g: 0.25 })], { r: [-0.2, 0, 0.1] }),
    P('nose', [0, -2, 0], [B(-1, -1, -6, 2, 4, 2, 24, 0), B(0, 3, -6.5, 1, 1, 1, 0, 0, { g: -0.25 })]),
    P('body', [0, 0, 0], [B(-4, 0, -3, 8, 12, 6, 16, 20), B(-4, 0, -3, 8, 18, 6, 0, 38, { g: 0.5 })]),
    P('arms', [0, 3, -1], [B(-8, -2, -2, 4, 8, 4, 44, 22), B(4, -2, -2, 4, 8, 4, 44, 22, { m: 1 }), B(-4, 2, -2, 8, 4, 4, 40, 38)], { r: [-0.75, 0, 0] }),
    P('legR', [-2, 12, 0], [B(-2, 0, -2, 4, 12, 4, 0, 22)], { anim: SW(0.8, 0) }),
    P('legL', [2, 12, 0], [B(-2, 0, -2, 4, 12, 4, 0, 22, { m: 1 })], { anim: SW(0.8, PI) }),
  ];
}
const MOBS = [
  { id: 'zombie', name: 'Zombie', cat: 'Undead', size: [64, 64], tex: [['Zombie', 'zombie/zombie']], parts: humanoid({ raised: true }) },
  { id: 'husk', name: 'Husk', cat: 'Undead', size: [64, 64], tex: [['Husk', 'zombie/husk']], parts: humanoid({ raised: true }) },
  { id: 'drowned', name: 'Drowned', cat: 'Undead', size: [64, 64], tex: [['Drowned', 'zombie/drowned']], parts: humanoid({ raised: true }) },
  { id: 'skeleton', name: 'Skeleton', cat: 'Undead', size: [64, 32], tex: [['Skeleton', 'skeleton/skeleton'], ['Stray', 'skeleton/stray']], parts: humanoid({ thin: true }) },
  { id: 'wither_skeleton', name: 'Wither Skeleton', cat: 'Undead', size: [64, 32], scale: 1.2, tex: [['Wither Skeleton', 'skeleton/wither_skeleton']], parts: humanoid({ thin: true }) },
  { id: 'creeper', name: 'Creeper', cat: 'Hostile', size: [64, 32], tex: [['Creeper', 'creeper/creeper']], parts: [
    P('head', [0, 6, 0], [B(-4, -8, -4, 8, 8, 8, 0, 0)]),
    P('body', [0, 6, 0], [B(-4, 0, -2, 8, 12, 4, 16, 16)]),
    P('l1', [-2, 18, 4], [B(-2, 0, -2, 4, 6, 4, 0, 16)], { anim: SW(0.8, 0) }),
    P('l2', [2, 18, 4], [B(-2, 0, -2, 4, 6, 4, 0, 16)], { anim: SW(0.8, PI) }),
    P('l3', [-2, 18, -4], [B(-2, 0, -2, 4, 6, 4, 0, 16)], { anim: SW(0.8, PI) }),
    P('l4', [2, 18, -4], [B(-2, 0, -2, 4, 6, 4, 0, 16)], { anim: SW(0.8, 0) }),
  ] },
  { id: 'spider', name: 'Spider', cat: 'Hostile', size: [64, 32], tex: [['Spider', 'spider/spider']], glow: 'spider/spider_eyes', parts: [
    P('head', [0, 15, -3], [B(-4, -4, -8, 8, 8, 8, 32, 4)]),
    P('neck', [0, 15, 0], [B(-3, -3, -3, 6, 6, 6, 0, 0)]),
    P('body', [0, 15, 9], [B(-5, -4, -6, 10, 8, 12, 0, 12)]),
  ].concat(SPIDER_LEGS) },
  { id: 'cave_spider', name: 'Cave Spider', cat: 'Hostile', size: [64, 32], scale: 0.7, tex: [['Cave Spider', 'spider/cave_spider']], glow: 'spider/spider_eyes', parts: [
    P('head', [0, 15, -3], [B(-4, -4, -8, 8, 8, 8, 32, 4)]),
    P('neck', [0, 15, 0], [B(-3, -3, -3, 6, 6, 6, 0, 0)]),
    P('body', [0, 15, 9], [B(-5, -4, -6, 10, 8, 12, 0, 12)]),
  ].concat(SPIDER_LEGS) },
  { id: 'enderman', name: 'Enderman', cat: 'Hostile', size: [64, 32], tex: [['Enderman', 'enderman/enderman']], glow: 'enderman/enderman_eyes', parts: [
    P('head', [0, -14, 0], [B(-4, -8, -4, 8, 8, 8, 0, 0), B(-4, -8, -4, 8, 8, 8, 0, 16, { g: -0.5 })]),
    P('body', [0, -14, 0], [B(-4, 0, -2, 8, 12, 4, 32, 16)]),
    P('armR', [-5, -12, 0], [B(-1, -2, -1, 2, 30, 2, 56, 0)], { anim: SW(0.5, PI) }),
    P('armL', [5, -12, 0], [B(-1, -2, -1, 2, 30, 2, 56, 0, { m: 1 })], { anim: SW(0.5, 0) }),
    P('legR', [-2, -2, 0], [B(-1, 0, -1, 2, 30, 2, 56, 0)], { anim: SW(0.7, 0) }),
    P('legL', [2, -2, 0], [B(-1, 0, -1, 2, 30, 2, 56, 0, { m: 1 })], { anim: SW(0.7, PI) }),
  ] },
  { id: 'slime', name: 'Slime', cat: 'Hostile', size: [64, 32], tex: [['Slime', 'slime/slime']], parts: [
    P('inner', [0, 0, 0], [B(-3, 17, -3, 6, 6, 6, 0, 16), B(-3.25, 18, -3.5, 2, 2, 2, 32, 0), B(1.25, 18, -3.5, 2, 2, 2, 32, 4), B(0, 21, -3.5, 1, 1, 1, 32, 8)], { anim: { t: 'squish', f: 0.9 } }),
    P('outer', [0, 0, 0], [B(-4, 16, -4, 8, 8, 8, 0, 0, { trans: 1 })], { anim: { t: 'squish', f: 0.9 } }),
  ] },
  { id: 'blaze', name: 'Blaze', cat: 'Hostile', size: [64, 32], tex: [['Blaze', 'blaze/blaze']], parts: [P('head', [0, 0, 0], [B(-4, -4, -4, 8, 8, 8, 0, 0)])].concat(blazeSticks()) },
  { id: 'ghast', name: 'Ghast', cat: 'Hostile', size: [64, 32], tex: [['Ghast', 'ghast/ghast'], ['Ghast (shooting)', 'ghast/ghast_shooting']], parts: [P('body', [0, 17, 0], [B(-8, -8, -8, 16, 16, 16, 0, 0)])].concat(ghastTentacles()) },
  { id: 'iron_golem', name: 'Iron Golem', cat: 'Neutral', size: [128, 128], tex: [['Iron Golem', 'iron_golem/iron_golem']],
    opts: [{ id: 'crack', label: 'Damage', def: '', choices: [['None', ''], ['Low', 'low'], ['Medium', 'medium'], ['High', 'high']] }],
    layers: (o) => [o.crack && { path: 'iron_golem/iron_golem_crackiness_' + o.crack }], parts: [
    P('head', [0, -7, -2], [B(-4, -12, -5.5, 8, 10, 8, 0, 0), B(-1, -5, -7.5, 2, 4, 2, 24, 0)]),
    P('body', [0, -7, 0], [B(-9, -2, -6, 18, 12, 11, 0, 40), B(-4.5, 10, -3, 9, 5, 6, 0, 70, { g: 0.5 })]),
    P('armR', [0, -7, 0], [B(-13, -2.5, -3, 4, 30, 6, 60, 21)], { anim: SW(0.5, PI) }),
    P('armL', [0, -7, 0], [B(9, -2.5, -3, 4, 30, 6, 60, 58)], { anim: SW(0.5, 0) }),
    P('legR', [-4, 11, 0], [B(-3.5, -3, -3, 6, 16, 5, 37, 0)], { anim: SW(0.7, 0) }),
    P('legL', [5, 11, 0], [B(-3.5, -3, -3, 6, 16, 5, 60, 0, { m: 1 })], { anim: SW(0.7, PI) }),
  ] },
  { id: 'snow_golem', name: 'Snow Golem', cat: 'Neutral', size: [64, 64], tex: [['Snow Golem', 'snow_golem/snow_golem']], parts: [
    P('head', [0, 4, 0], [B(-4, -8, -4, 8, 8, 8, 0, 0, { g: -0.5 })]),
    P('upper', [0, 13, 0], [B(-5, -10, -5, 10, 10, 10, 0, 16, { g: -0.5 })]),
    P('lower', [0, 24, 0], [B(-6, -12, -6, 12, 12, 12, 0, 36, { g: -0.5 })]),
    P('armL', [5, 6, 0], [B(-1, 0, -1, 12, 2, 2, 32, 0, { g: -0.5 })]),
    P('armR', [-5, 6, 0], [B(-1, 0, -1, 12, 2, 2, 32, 0, { g: -0.5 })], { r: [0, PI, 0] }),
  ] },
  { id: 'villager', name: 'Villager', cat: 'Passive', size: [64, 64], tex: [['Villager', 'villager/villager']],
    opts: [{ id: 'job', label: 'Job', def: '', choices: VILLAGER_JOBS }, { id: 'biome', label: 'Biome', def: 'plains', choices: VILLAGER_BIOMES }, { id: 'level', label: 'Level', def: '', choices: VILLAGER_LEVELS }],
    layers: (o) => o.baby === '1' ? [{ path: 'villager/baby/' + o.biome }] : [{ path: 'villager/type/' + o.biome }, o.job && { path: 'villager/profession/' + o.job }, o.job && o.job !== 'nitwit' && o.level && { path: 'villager/profession_level/' + o.level, hat: 'none' }],
    parts: [
    P('head', [0, 0, 0], [B(-4, -10, -4, 8, 10, 8, 0, 0), B(-4, -10, -4, 8, 10, 8, 32, 0, { g: 0.51, hat: 1 })]),
    P('rim', [0, 0, 0], [B(-8, -8, -6, 16, 16, 1, 30, 47, { rim: 1 })], { r: [-H, 0, 0] }),
    P('nose', [0, -2, 0], [B(-1, -1, -6, 2, 4, 2, 24, 0)]),
    P('body', [0, 0, 0], [B(-4, 0, -3, 8, 12, 6, 16, 20), B(-4, 0, -3, 8, 18, 6, 0, 38, { g: 0.5 })]),
    P('arms', [0, 3, -1], [B(-8, -2, -2, 4, 8, 4, 44, 22), B(4, -2, -2, 4, 8, 4, 44, 22, { m: 1 }), B(-4, 2, -2, 8, 4, 4, 40, 38)], { r: [-0.75, 0, 0] }),
    P('legR', [-2, 12, 0], [B(-2, 0, -2, 4, 12, 4, 0, 22)], { anim: SW(0.8, 0) }),
    P('legL', [2, 12, 0], [B(-2, 0, -2, 4, 12, 4, 0, 22, { m: 1 })], { anim: SW(0.8, PI) }),
  ] },
  { id: 'wandering_trader', name: 'Wandering Trader', cat: 'Passive', size: [64, 64], tex: [['Wandering Trader', 'wandering_trader/wandering_trader']], parts: [
    P('head', [0, 0, 0], [B(-4, -10, -4, 8, 10, 8, 0, 0)]),
    P('nose', [0, -2, 0], [B(-1, -1, -6, 2, 4, 2, 24, 0)]),
    P('body', [0, 0, 0], [B(-4, 0, -3, 8, 12, 6, 16, 20), B(-4, 0, -3, 8, 18, 6, 0, 38, { g: 0.5 })]),
    P('arms', [0, 3, -1], [B(-8, -2, -2, 4, 8, 4, 44, 22), B(4, -2, -2, 4, 8, 4, 44, 22, { m: 1 }), B(-4, 2, -2, 8, 4, 4, 40, 38)], { r: [-0.75, 0, 0] }),
    P('legR', [-2, 12, 0], [B(-2, 0, -2, 4, 12, 4, 0, 22)], { anim: SW(0.8, 0) }),
    P('legL', [2, 12, 0], [B(-2, 0, -2, 4, 12, 4, 0, 22, { m: 1 })], { anim: SW(0.8, PI) }),
  ] },
  { id: 'pig', name: 'Pig', cat: 'Passive', size: [64, 64], tex: [['Pig', 'pig/pig_temperate']], parts: [
    P('head', [0, 12, -6], [B(-4, -4, -8, 8, 8, 8, 0, 0), B(-2, 0, -9, 4, 3, 1, 16, 16)]),
    P('body', [0, 11, 2], [B(-5, -10, -7, 10, 16, 8, 28, 8)], { r: [H, 0, 0] }),
  ].concat(quadruped({ lx: 3, legY: 18, legH: 6, lzB: 7, lzF: -5 })) },
  { id: 'cow', name: 'Cow', cat: 'Passive', size: [64, 64], tex: [['Cow', 'cow/cow_temperate']], parts: [
    P('head', [0, 4, -8], [B(-4, -4, -6, 8, 8, 6, 0, 0), B(-5, -5, -5, 1, 3, 1, 22, 0), B(4, -5, -5, 1, 3, 1, 22, 0, { m: 1 }), B(-3, 1, -8, 6, 3, 2, 0, 32)]),
    P('body', [0, 5, 2], [B(-6, -10, -7, 12, 18, 10, 18, 4), B(-2, 2, -8, 4, 6, 1, 52, 0)], { r: [H, 0, 0] }),
  ].concat(quadruped({ lx: 4, legY: 12, legH: 12, lzB: 7, lzF: -6 })) },
  { id: 'mooshroom', name: 'Mooshroom', cat: 'Passive', size: [64, 64], tex: [['Red', 'cow/mooshroom_red'], ['Brown', 'cow/mooshroom_brown']], parts: [
    P('head', [0, 4, -8], [B(-4, -4, -6, 8, 8, 6, 0, 0), B(-5, -5, -5, 1, 3, 1, 22, 0), B(4, -5, -5, 1, 3, 1, 22, 0, { m: 1 }), B(-3, 1, -8, 6, 3, 2, 0, 32)]),
    P('body', [0, 5, 2], [B(-6, -10, -7, 12, 18, 10, 18, 4), B(-2, 2, -8, 4, 6, 1, 52, 0)], { r: [H, 0, 0] }),
  ].concat(quadruped({ lx: 4, legY: 12, legH: 12, lzB: 7, lzF: -6 })) },
  { id: 'sheep', name: 'Sheep', cat: 'Passive', size: [64, 32], tex: [['Sheep', 'sheep/sheep']], parts: [
    P('head', [0, 6, -8], [B(-3, -4, -6, 6, 6, 8, 0, 0), B(-3, -4, -4, 6, 6, 6, 0, 0, { g: 0.6, tex: 'sheep/sheep_wool', tint: '#f9fffe' })]),
    P('body', [0, 5, 2], [B(-4, -10, -7, 8, 16, 6, 28, 8), B(-4, -10, -7, 8, 16, 6, 28, 8, { g: 1.75, tex: 'sheep/sheep_wool', tint: '#f9fffe' })], { r: [H, 0, 0] }),
    P('leg1', [-3, 12, 7], [B(-2, 0, -2, 4, 12, 4, 0, 16), B(-2, 0, -2, 4, 6, 4, 0, 16, { g: 0.5, tex: 'sheep/sheep_wool', tint: '#f9fffe' })], { anim: SW(0.8, 0) }),
    P('leg2', [3, 12, 7], [B(-2, 0, -2, 4, 12, 4, 0, 16, { m: 1 }), B(-2, 0, -2, 4, 6, 4, 0, 16, { m: 1, g: 0.5, tex: 'sheep/sheep_wool', tint: '#f9fffe' })], { anim: SW(0.8, PI) }),
    P('leg3', [-3, 12, -5], [B(-2, 0, -2, 4, 12, 4, 0, 16), B(-2, 0, -2, 4, 6, 4, 0, 16, { g: 0.5, tex: 'sheep/sheep_wool', tint: '#f9fffe' })], { anim: SW(0.8, PI) }),
    P('leg4', [3, 12, -5], [B(-2, 0, -2, 4, 12, 4, 0, 16, { m: 1 }), B(-2, 0, -2, 4, 6, 4, 0, 16, { m: 1, g: 0.5, tex: 'sheep/sheep_wool', tint: '#f9fffe' })], { anim: SW(0.8, 0) }),
  ] },
  { id: 'chicken', name: 'Chicken', cat: 'Passive', size: [64, 32], tex: [['Chicken', 'chicken/chicken_temperate']], parts: [
    P('head', [0, 15, -4], [B(-2, -6, -2, 4, 6, 3, 0, 0), B(-2, -4, -4, 4, 2, 2, 14, 0), B(-1, -2, -3, 2, 2, 2, 14, 4)], { anim: { t: 'x', a: 0.12, f: 1, ph: PI / 2 } }),
    P('body', [0, 16, 0], [B(-3, -4, -3, 6, 8, 6, 0, 9)], { r: [H, 0, 0] }),
    P('legR', [-2, 19, 1], [B(-1, 0, -3, 3, 5, 3, 26, 0)], { anim: SW(0.8, 0) }),
    P('legL', [1, 19, 1], [B(-1, 0, -3, 3, 5, 3, 26, 0)], { anim: SW(0.8, PI) }),
    P('wingR', [-4, 13, 0], [B(0, 0, -3, 1, 4, 6, 24, 13)]),
    P('wingL', [4, 13, 0], [B(-1, 0, -3, 1, 4, 6, 24, 13)]),
  ] },
  { id: 'wolf', name: 'Wolf', cat: 'Neutral', size: [64, 32], tex: [['Wolf', 'wolf/wolf'], ['Angry', 'wolf/wolf_angry'], ['Ashen', 'wolf/wolf_ashen'], ['Black', 'wolf/wolf_black']], parts: [
    P('head', [-1, 13.5, -7], [B(-2, -3, -2, 6, 6, 4, 0, 0), B(-2, -5, 0, 2, 2, 1, 16, 14), B(2, -5, 0, 2, 2, 1, 16, 14), B(-0.5, 0, -5, 3, 3, 4, 0, 10)]),
    P('body', [0, 14, 2], [B(-3, -2, -3, 6, 9, 6, 18, 14)], { r: [H, 0, 0] }),
    P('mane', [-1, 14, -3], [B(-3, -3, -3, 8, 6, 7, 21, 0)], { r: [H, 0, 0] }),
    P('leg1', [-2.5, 16, 7], [B(0, 0, -1, 2, 8, 2, 0, 18)], { anim: SW(0.8, 0) }),
    P('leg2', [0.5, 16, 7], [B(0, 0, -1, 2, 8, 2, 0, 18)], { anim: SW(0.8, PI) }),
    P('leg3', [-2.5, 16, -4], [B(0, 0, -1, 2, 8, 2, 0, 18)], { anim: SW(0.8, PI) }),
    P('leg4', [0.5, 16, -4], [B(0, 0, -1, 2, 8, 2, 0, 18)], { anim: SW(0.8, 0) }),
    P('tail', [-1, 12, 8], [B(0, 0, -1, 2, 8, 2, 9, 18)], { r: [0.62831855, 0, 0], anim: { t: 'z', a: 0.35, f: 1.7 } }),
  ] },
  { id: 'ender_dragon', name: 'Ender Dragon', cat: 'Boss', size: [256, 256], scale: 0.45, tex: [['Ender Dragon', 'enderdragon/dragon'], ['Dying', 'enderdragon/dragon_exploding']], glow: 'enderdragon/dragon_eyes', parts: dragonParts() },
  { id: 'wither', name: 'Wither', cat: 'Boss', size: [64, 64], scale: 1.1, tex: [['Wither', 'wither/wither'], ['Invulnerable (spawning)', 'wither/wither_invulnerable']], parts: witherParts() },
  { id: 'warden', name: 'Warden', cat: 'Hostile', size: [128, 128], tex: [['Warden', 'warden/warden']], glow: 'warden/warden_bioluminescent_layer', parts: wardenParts() },
  { id: 'creaking', name: 'Creaking', cat: 'Hostile', size: [64, 64], tex: [['Creaking', 'creaking/creaking']], glow: 'creaking/creaking_eyes', glowNormal: true, parts: creakingParts() },
  { id: 'camel', name: 'Camel', cat: 'Passive', size: [128, 128], tex: [['Camel', 'camel/camel'], ['Camel Husk', 'camel/camel_husk']], parts: camelParts() },
  { id: 'sniffer', name: 'Sniffer', cat: 'Passive', size: [192, 192], tex: [['Sniffer', 'sniffer/sniffer']], parts: sniffer() },
  { id: 'piglin', name: 'Piglin', cat: 'Nether', size: [64, 64], tex: [['Piglin', 'piglin/piglin']], parts: piglinParts(false) },
  { id: 'piglin_brute', name: 'Piglin Brute', cat: 'Nether', size: [64, 64], tex: [['Piglin Brute', 'piglin/piglin_brute']], parts: piglinParts(false) },
  { id: 'zombified_piglin', name: 'Zombified Piglin', cat: 'Nether', size: [64, 64], tex: [['Zombified Piglin', 'piglin/zombified_piglin']], parts: piglinParts(true) },
  { id: 'hoglin', name: 'Hoglin', cat: 'Nether', size: [128, 64], tex: [['Hoglin', 'hoglin/hoglin'], ['Zoglin', 'hoglin/zoglin']], parts: hoglinParts() },
  { id: 'strider', name: 'Strider', cat: 'Nether', size: [64, 128], tex: [['Strider', 'strider/strider'], ['Cold', 'strider/strider_cold']], parts: striderParts() },
  { id: 'magma_cube', name: 'Magma Cube', cat: 'Nether', size: [64, 64], tex: [['Magma Cube', 'slime/magmacube']], parts: [
    P('cube', [0, 0, 0], [[0, 0], [32, 0], [0, 9], [32, 9], [0, 18], [32, 18], [0, 27], [32, 27]].map((uv, i) => B(-4, 16 + i, -4, 8, 1, 8, uv[0], uv[1])).concat([B(-2, 18, -2, 4, 4, 4, 24, 40)]), { anim: { t: 'squish', f: 0.9 } }),
  ] },
  { id: 'stray', name: 'Stray', cat: 'Undead', size: [64, 32], tex: [['Stray', 'skeleton/stray']], layers: () => [{ path: 'skeleton/stray_overlay' }], parts: humanoid({ thin: true }) },
  { id: 'bogged', name: 'Bogged', cat: 'Undead', size: [64, 32], tex: [['Bogged', 'skeleton/bogged']], layers: () => [{ path: 'skeleton/bogged_overlay' }], parts: humanoid({ thin: true }) },
  { id: 'parched', name: 'Parched', cat: 'Undead', size: [64, 64], tex: [['Parched', 'skeleton/parched']], parts: humanoid({ thin: true }) },
  { id: 'zombie_villager', name: 'Zombie Villager', cat: 'Undead', size: [64, 64], tex: [['Zombie Villager', 'zombie_villager/zombie_villager']], parts: illagerParts().filter((p) => p.name !== 'arms').concat([
    P('armR', [-5, 2, 0], [B(-3, -2, -2, 4, 12, 4, 44, 22)], { r: [-H, 0, 0], anim: SW(0.06, PI) }), P('armL', [5, 2, 0], [B(-1, -2, -2, 4, 12, 4, 44, 22, { m: 1 })], { r: [-H, 0, 0], anim: SW(0.06, 0) })]) },
  { id: 'pillager', name: 'Pillager', cat: 'Illager', size: [64, 64], tex: [['Pillager', 'illager/pillager']], parts: illagerParts().filter((p) => p.name !== 'arms').concat([
    P('armR', [-5, 2, 0], [B(-3, -2, -2, 4, 12, 4, 40, 46)], { r: [-0.9, 0.25, 0], anim: SW(0.06, PI) }), P('armL', [5, 2, 0], [B(-1, -2, -2, 4, 12, 4, 40, 46, { m: 1 })], { r: [-1.1, -0.35, 0], anim: SW(0.06, 0) })]) },
  { id: 'ravager', name: 'Ravager', cat: 'Illager', size: [128, 128], tex: [['Ravager', 'illager/ravager']], parts: ravagerParts() },
  { id: 'vindicator', name: 'Vindicator', cat: 'Illager', size: [64, 64], tex: [['Vindicator', 'illager/vindicator']], parts: illagerParts() },
  { id: 'evoker', name: 'Evoker', cat: 'Illager', size: [64, 64], tex: [['Evoker', 'illager/evoker']], parts: illagerParts() },
  { id: 'illusioner', name: 'Illusioner', cat: 'Illager', size: [64, 64], tex: [['Illusioner', 'illager/illusioner']], parts: illagerParts() },
  { id: 'witch', name: 'Witch', cat: 'Hostile', size: [64, 128], tex: [['Witch', 'witch/witch']], parts: witchParts() },
  { id: 'silverfish', name: 'Silverfish', cat: 'Hostile', size: [64, 32], scale: 1.6, tex: [['Silverfish', 'silverfish/silverfish']], parts: bugParts([[3, 2, 2, 0, 0], [4, 3, 2, 0, 4], [6, 4, 3, 0, 9], [3, 3, 3, 0, 16], [2, 2, 3, 0, 22], [2, 1, 2, 11, 0], [1, 1, 2, 13, 4]]) },
  { id: 'endermite', name: 'Endermite', cat: 'Hostile', size: [64, 32], scale: 1.6, tex: [['Endermite', 'endermite/endermite']], parts: bugParts([[4, 3, 2, 0, 0], [6, 4, 5, 0, 5], [3, 3, 1, 0, 14], [1, 2, 1, 0, 18]]) },
  { id: 'squid', name: 'Squid', cat: 'Aquatic', size: [64, 32], tex: [['Squid', 'squid/squid']], parts: squidParts() },
  { id: 'glow_squid', name: 'Glow Squid', cat: 'Aquatic', size: [64, 32], tex: [['Glow Squid', 'squid/glow_squid']], parts: squidParts() },
  { id: 'phantom', name: 'Phantom', cat: 'Hostile', size: [64, 64], scale: 1.4, tex: [['Phantom', 'phantom/phantom']], glow: 'phantom/phantom_eyes', parts: phantomParts() },
  { id: 'vex', name: 'Vex', cat: 'Hostile', size: [32, 32], scale: 2, tex: [['Vex', 'illager/vex'], ['Charging', 'illager/vex_charging']], parts: vexParts() },
  { id: 'shulker', name: 'Shulker', cat: 'Hostile', size: [64, 64], tex: [['Purple', 'shulker/shulker'], ['Magenta', 'shulker/shulker_magenta'], ['Pink', 'shulker/shulker_pink'], ['Red', 'shulker/shulker_red'], ['Orange', 'shulker/shulker_orange'], ['Yellow', 'shulker/shulker_yellow'], ['Lime', 'shulker/shulker_lime'], ['Green', 'shulker/shulker_green'], ['Cyan', 'shulker/shulker_cyan'], ['Light Blue', 'shulker/shulker_light_blue'], ['Blue', 'shulker/shulker_blue'], ['Brown', 'shulker/shulker_brown'], ['Black', 'shulker/shulker_black'], ['Gray', 'shulker/shulker_gray'], ['Light Gray', 'shulker/shulker_light_gray'], ['White', 'shulker/shulker_white']], parts: shulkerParts() },
  { id: 'skeleton_horse', name: 'Skeleton Horse', cat: 'Undead', size: [64, 64], tex: [['Skeleton Horse', 'horse/horse_skeleton']], parts: horseParts() },
  { id: 'zombie_horse', name: 'Zombie Horse', cat: 'Undead', size: [64, 64], tex: [['Zombie Horse', 'horse/horse_zombie']], parts: horseParts() },
  { id: 'horse', name: 'Horse', cat: 'Passive', size: [64, 64], tex: [['Brown', 'horse/horse_brown'], ['Black', 'horse/horse_black'], ['Chestnut', 'horse/horse_chestnut'], ['Creamy', 'horse/horse_creamy'], ['Dark Brown', 'horse/horse_darkbrown'], ['Gray', 'horse/horse_gray'], ['White', 'horse/horse_white']], parts: horseParts2() },
  { id: 'donkey', name: 'Donkey', cat: 'Passive', size: [64, 64], tex: [['Donkey', 'horse/donkey']], parts: horseParts2({ longEars: 1 }) },
  { id: 'mule', name: 'Mule', cat: 'Passive', size: [64, 64], tex: [['Mule', 'horse/mule']], parts: horseParts2({ longEars: 1 }) },
  { id: 'llama', name: 'Llama', cat: 'Neutral', size: [128, 64], tex: [['Brown', 'llama/llama_brown'], ['Creamy', 'llama/llama_creamy'], ['Gray', 'llama/llama_gray'], ['White', 'llama/llama_white']], parts: llamaParts() },
  { id: 'trader_llama', name: 'Trader Llama', cat: 'Neutral', size: [128, 64], tex: [['Brown', 'llama/llama_brown'], ['Creamy', 'llama/llama_creamy'], ['Gray', 'llama/llama_gray'], ['White', 'llama/llama_white']], parts: llamaParts() },
  { id: 'cat', name: 'Cat', cat: 'Passive', size: [64, 32], tex: [['Tabby', 'cat/cat_tabby'], ['Black', 'cat/cat_black'], ['Red', 'cat/cat_red'], ['Siamese', 'cat/cat_siamese'], ['British Shorthair', 'cat/cat_british_shorthair'], ['Calico', 'cat/cat_calico'], ['Persian', 'cat/cat_persian'], ['Ragdoll', 'cat/cat_ragdoll'], ['White', 'cat/cat_white'], ['Jellie', 'cat/cat_jellie'], ['All Black', 'cat/cat_all_black']], parts: catParts() },
  { id: 'ocelot', name: 'Ocelot', cat: 'Passive', size: [64, 32], tex: [['Ocelot', 'cat/ocelot']], parts: catParts() },
  { id: 'fox', name: 'Fox', cat: 'Passive', size: [48, 32], tex: [['Red', 'fox/fox'], ['Snow', 'fox/fox_snow'], ['Red (sleeping)', 'fox/fox_sleep'], ['Snow (sleeping)', 'fox/fox_snow_sleep']], parts: foxParts() },
  { id: 'rabbit', name: 'Rabbit', cat: 'Passive', size: [64, 64], tex: [['Brown', 'rabbit/rabbit_brown'], ['White', 'rabbit/rabbit_white'], ['Black', 'rabbit/rabbit_black'], ['Gold', 'rabbit/rabbit_gold'], ['Salt', 'rabbit/rabbit_salt'], ['Splotched', 'rabbit/rabbit_white_splotched'], ['Toast', 'rabbit/rabbit_toast'], ['Killer Bunny', 'rabbit/rabbit_caerbannog']], parts: rabbitParts() },
  { id: 'panda', name: 'Panda', cat: 'Neutral', size: [64, 64], tex: [['Panda', 'panda/panda']], parts: pandaParts() },
  { id: 'polar_bear', name: 'Polar Bear', cat: 'Neutral', size: [128, 64], tex: [['Polar Bear', 'bear/polarbear']], parts: bearParts() },
  { id: 'goat', name: 'Goat', cat: 'Neutral', size: [64, 64], tex: [['Goat', 'goat/goat']], parts: goatParts() },
  { id: 'bee', name: 'Bee', cat: 'Neutral', size: [64, 64], scale: 1.6, tex: [['Bee', 'bee/bee'], ['Angry', 'bee/bee_angry'], ['With nectar', 'bee/bee_nectar'], ['Angry + nectar', 'bee/bee_angry_nectar']], parts: beeParts() },
  { id: 'bat', name: 'Bat', cat: 'Passive', size: [32, 32], tex: [['Bat', 'bat/bat']], parts: batParts() },
  { id: 'parrot', name: 'Parrot', cat: 'Passive', size: [32, 32], tex: [['Red/Blue', 'parrot/parrot_red_blue'], ['Blue', 'parrot/parrot_blue'], ['Green', 'parrot/parrot_green'], ['Yellow/Blue', 'parrot/parrot_yellow_blue'], ['Grey', 'parrot/parrot_grey']], parts: parrotParts() },
  { id: 'allay', name: 'Allay', cat: 'Passive', size: [32, 32], scale: 2, tex: [['Allay', 'allay/allay']], parts: vexParts() },
  { id: 'frog', name: 'Frog', cat: 'Passive', size: [48, 48], tex: [['Temperate', 'frog/frog_temperate'], ['Warm', 'frog/frog_warm'], ['Cold', 'frog/frog_cold']], parts: frogParts() },
  { id: 'tadpole', name: 'Tadpole', cat: 'Passive', size: [16, 16], scale: 3, tex: [['Tadpole', 'tadpole/tadpole']], parts: [P('body', [0, 22, 0], [B(-1.5, -3, -1.5, 3, 2, 3, 0, 0)]), P('tail', [0, 20.5, 1.5], [B(0, -1.5, 0, 0, 2, 7, 0, 0)], { anim: { t: 'y', a: 0.5, f: 2 } })] },
  { id: 'armadillo', name: 'Armadillo', cat: 'Passive', size: [64, 64], tex: [['Armadillo', 'armadillo/armadillo']], parts: armadilloParts() },
  { id: 'copper_golem', name: 'Copper Golem', cat: 'Passive', size: [64, 64], tex: [['Copper', 'copper_golem/copper_golem'], ['Exposed', 'copper_golem/copper_golem_exposed'], ['Weathered', 'copper_golem/copper_golem_weathered'], ['Oxidized', 'copper_golem/copper_golem_oxidized']], parts: copperGolemParts() },
  { id: 'happy_ghast', name: 'Happy Ghast', cat: 'Passive', size: [128, 128], scale: 0.6, tex: [['Happy Ghast', 'ghast/happy_ghast']], parts: [P('body', [0, 0, 0], [B(-16, -16, -16, 32, 32, 32, 0, 0)])] },
  { id: 'zoglin', name: 'Zoglin', cat: 'Nether', size: [128, 64], tex: [['Zoglin', 'hoglin/zoglin']], parts: hoglinParts() },
  { id: 'guardian', name: 'Guardian', cat: 'Aquatic', size: [64, 64], tex: [['Guardian', 'guardian/guardian']], parts: guardianParts() },
  { id: 'elder_guardian', name: 'Elder Guardian', cat: 'Aquatic', size: [64, 64], scale: 2.35, tex: [['Elder Guardian', 'guardian/guardian_elder']], parts: guardianParts() },
  { id: 'dolphin', name: 'Dolphin', cat: 'Aquatic', size: [64, 64], tex: [['Dolphin', 'dolphin/dolphin']], parts: dolphinParts() },
  { id: 'axolotl', name: 'Axolotl', cat: 'Aquatic', size: [64, 64], tex: [['Lucy', 'axolotl/axolotl_lucy'], ['Wild', 'axolotl/axolotl_wild'], ['Gold', 'axolotl/axolotl_gold'], ['Cyan', 'axolotl/axolotl_cyan'], ['Blue', 'axolotl/axolotl_blue']], parts: axolotlParts() },
  { id: 'turtle', name: 'Turtle', cat: 'Aquatic', size: [128, 64], tex: [['Turtle', 'turtle/turtle']], parts: turtleParts() },
  { id: 'cod', name: 'Cod', cat: 'Aquatic', size: [32, 32], scale: 1.5, tex: [['Cod', 'fish/cod']], parts: fishParts({ w: 2, h: 4, d: 7, u: 0, v: 0, head: [2, 4, 3, 11, 0], tail: [6, 4, 20, 1], dorsal: [6, 1, 20, 0] }) },
  { id: 'salmon', name: 'Salmon', cat: 'Aquatic', size: [32, 32], scale: 1.4, tex: [['Salmon', 'fish/salmon']], parts: [P('front', [0, 22, 0], [B(-1.5, -5, -8, 3, 5, 8, 0, 0)], { anim: { t: 'y', a: 0.1, f: 1.5 } }), P('back', [0, 22, 0], [B(-1.5, -5, 0, 3, 5, 8, 0, 13)], { parent: 'front', anim: { t: 'y', a: 0.2, f: 1.5, ph: 0.6 } }), P('head', [0, 22, -8], [B(-1.5, -4, -3, 3, 4, 3, 22, 0)], { parent: 'front' }), P('tail', [0, 19.5, 8], [B(0, -2.5, 0, 0, 5, 6, 19, 10)], { parent: 'back', anim: { t: 'y', a: 0.4, f: 2 } })] },
  { id: 'pufferfish', name: 'Pufferfish', cat: 'Aquatic', size: [32, 32], scale: 1.6, tex: [['Pufferfish', 'fish/pufferfish']], parts: [P('body', [0, 24, 0], [B(-4, -8, -4, 8, 8, 8, 0, 0)], { anim: { t: 'y', a: 0.15, f: 1 } }), P('eyeR', [0, 24, 0], [B(-4.5, -6, -4.3, 1, 1, 1, 24, 6)]), P('eyeL', [0, 24, 0], [B(3.5, -6, -4.3, 1, 1, 1, 28, 6)])] },
  { id: 'tropical_fish', name: 'Tropical Fish', cat: 'Aquatic', size: [32, 32], scale: 2, tex: [['Type A', 'fish/tropical_a'], ['Type B', 'fish/tropical_b']], parts: fishParts({ w: 2, h: 3, d: 6, u: 0, v: 0, tail: [5, 3, 22, -6], dorsal: [6, 3, 10, 0] }) },
  { id: 'nautilus', name: 'Nautilus', cat: 'Aquatic', size: [128, 128], tex: [['Nautilus', 'nautilus/nautilus']], parts: nautilusParts() },
  { id: 'zombie_nautilus', name: 'Zombie Nautilus', cat: 'Aquatic', size: [128, 128], tex: [['Zombie Nautilus', 'nautilus/zombie_nautilus'], ['Coral', 'nautilus/zombie_nautilus_coral']], parts: nautilusParts() },
  { id: 'breeze', name: 'Breeze', cat: 'Hostile', size: [32, 32], tex: [['Breeze', 'breeze/breeze']], glow: 'breeze/breeze_eyes', parts: breezeParts() },
  { id: 'sulfur_cube', name: 'Sulfur Cube', cat: 'Hostile', size: [128, 128], tex: [['Sulfur Cube', 'sulfur_cube/sulfur_cube_inner']], parts: [P('cube', [0, 0, 0], [B(-8, 8, -8, 16, 16, 16, 0, 36), B(-9, 7, -9, 18, 18, 18, 0, 0, { tex: 'sulfur_cube/sulfur_cube_outer', trans: 1 })], { anim: { t: 'squish', f: 0.9 } })] },
];

/* ===================================================================================
   Geometry
   =================================================================================== */
function boxGeometry(b, tw, th) {
  const g = b.g || 0, [ox, oy, oz] = b.o, [W, Hh, D] = b.s, [u, v] = b.uv;
  const x0 = ox - g, y0 = oy - g, z0 = oz - g, x1 = ox + W + g, y1 = oy + Hh + g, z1 = oz + D + g;
  const w = W, h = Hh, d = D;       // uv extents use the un-inflated size
  const m = !!b.m;
  // face: [origin corner, U vector, V vector, uv rect [ua,va,ub,vb], outward normal]
  const faces = [
    [[x0, y0, z0], [x1 - x0, 0, 0], [0, y1 - y0, 0], [u + d, v + d, u + d + w, v + d + h], [0, 0, -1], 'front'],
    [[x1, y0, z1], [x0 - x1, 0, 0], [0, y1 - y0, 0], [u + 2 * d + w, v + d, u + 2 * d + 2 * w, v + d + h], [0, 0, 1], 'back'],
    [[x0, y0, z1], [0, 0, z0 - z1], [0, y1 - y0, 0], m ? [u + d + w, v + d, u + 2 * d + w, v + d + h] : [u, v + d, u + d, v + d + h], [-1, 0, 0], 'right'],
    [[x1, y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0], m ? [u, v + d, u + d, v + d + h] : [u + d + w, v + d, u + 2 * d + w, v + d + h], [1, 0, 0], 'left'],
    [[x0, y0, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], [u + d, v, u + d + w, v + d], [0, -1, 0], 'top'],
    [[x0, y1, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], [u + d + w, v, u + d + 2 * w, v + d], [0, 1, 0], 'bottom'],
  ];
  const pos = [], uv = [], nor = [], idx = [];
  faces.forEach(([O, U, V, r0, n, fname]) => {
    let r = r0;
    if (b.fu && b.fu[fname]) { const q = b.fu[fname]; r = [q[0], q[1], q[0] + q[2], q[1] + q[3]]; }   // explicit [x,y,w,h] rect for this face
    let o = O.slice(), uu = U.slice();
    if (m) { o = [O[0] + U[0], O[1] + U[1], O[2] + U[2]]; uu = [-U[0], -U[1], -U[2]]; }
    const c = [o, [o[0] + uu[0], o[1] + uu[1], o[2] + uu[2]], [o[0] + uu[0] + V[0], o[1] + uu[1] + V[1], o[2] + uu[2] + V[2]], [o[0] + V[0], o[1] + V[1], o[2] + V[2]]];
    const t = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
    const a = [c[1][0] - c[0][0], c[1][1] - c[0][1], c[1][2] - c[0][2]], bb = [c[2][0] - c[0][0], c[2][1] - c[0][1], c[2][2] - c[0][2]];
    const cr = [a[1] * bb[2] - a[2] * bb[1], a[2] * bb[0] - a[0] * bb[2], a[0] * bb[1] - a[1] * bb[0]];
    if (cr[0] * cr[0] + cr[1] * cr[1] + cr[2] * cr[2] < 1e-9) return;   // zero-area edge of a flat plane: would draw as a hairline
    const flip = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0;
    const base = pos.length / 3;
    c.forEach((p, i) => { pos.push(p[0], p[1], p[2]); uv.push(t[i][0] / tw, 1 - t[i][1] / th); nor.push(n[0], n[1], n[2]); });
    if (flip) idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
    else idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });
  return { pos, uv, nor, idx };
}

/* ===================================================================================
   View
   =================================================================================== */
const stage = $('#mb-stage'), canvas = $('#mb-cv');
const BGS = [['auto', 'Match theme'], ['dark', 'Dark'], ['light', 'Light'], ['green', 'Green screen']];
const LS = 'mc-mob-viewer:v2';
// 'auto' follows the page theme (site light/dark mode).
const siteDark = () => !window.MCT_SITE || document.documentElement.classList.contains('dark');
const stageBg = () => (prefs.bg === 'auto' ? (siteDark() ? 'dark' : 'light') : prefs.bg);
const prefs = { bg: 'auto', orbit: true, speed: 2, walk: false };
try { Object.assign(prefs, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { /* ignore */ }
const savePrefs = () => { try { localStorage.setItem(LS, JSON.stringify(prefs)); } catch (e) { /* ignore */ } };

let fades = [], kfs = [], renderer = null, scene, camera, controls, rig = null, home = null, token = 0, current = null, variant = 0, opt = {}, anims = [], clock = 0, lastT = 0;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100);
  controls = new THREE.OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
  scene.add(camera);
  scene.add(new THREE.AmbientLight(0xffffff, 0.78));
  const key = new THREE.DirectionalLight(0xffffff, 0.5); key.position.set(0.4, 1, 0.8); camera.add(key);
} catch (e) { renderer = null; $('#mb-hintline').textContent = 'WebGL is not available in this browser.'; }

function resize() {
  if (!renderer) return;
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / Math.max(h, 1); camera.updateProjectionMatrix();
}
if (window.ResizeObserver) new ResizeObserver(resize).observe(stage); else window.addEventListener('resize', resize);

const texCache = new Map();
function loadTex(p) {
  if (!texCache.has(p)) texCache.set(p, new Promise((resolve) => {
    new THREE.TextureLoader().setCrossOrigin('anonymous').load(`${CDN}/textures/entity/${p.split('/').map(encodeURIComponent).join('/')}.png`, (t) => {
      t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; resolve(t);
    }, undefined, () => resolve(null));
  }));
  return texCache.get(p);
}

const shadowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
})();

function disposeRig() {
  if (!rig) return;
  scene.remove(rig);
  rig.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose && !o.userData.keepMat) o.material.dispose(); });
  rig = null; anims = []; fades = []; kfs = [];
}

async function build(mob, vi) {
  const my = ++token;
  $('#mb-spin').hidden = false;
  const [tw, th] = mob.size;
  const paths = new Set([mob.tex[vi][1]]);
  const PARTS = mob.parts.filter((p) => !p.when || p.when(opt, vi));      // parts that depend on an option / skin
  PARTS.forEach((p) => p.boxes.forEach((b) => { if (b.texf) b.tex = b.texf(opt, vi); if (b.tintf) b.tint = b.tintf(opt, vi) || undefined; if (b.tex) paths.add(b.tex); }));
  if (mob.glow) paths.add(mob.glow);
  const layers = (mob.layers ? mob.layers(opt) : []).filter(Boolean).map((l) => Object.assign({}, l, { hat: l.hat || HAT_MODE[l.path] || 'none' }));
  layers.forEach((l) => paths.add(l.path));
  const loaded = {};
  await Promise.all([...paths].map(async (p) => { loaded[p] = await loadTex(p); }));
  if (my !== token) return;
  $('#mb-spin').hidden = true;
  disposeRig();
  const main = loaded[mob.tex[vi][1]];
  const entity = new THREE.Group();
  const mats = new Map();
  const matFor = (b) => {
    const key = (b.tex || '_main') + '|' + (b.tint || '') + '|' + (b.trans ? 't' : '') + '|' + (b.alpha || '');
    if (!mats.has(key)) {
      const map = b.tex ? loaded[b.tex] : main;
      const m = new THREE.MeshLambertMaterial({ map: map || null, transparent: true, alphaTest: b.trans ? 0 : 0.1, depthWrite: !b.trans, side: b.trans ? THREE.FrontSide : THREE.DoubleSide });
      if (b.tint) m.color = new THREE.Color(b.tint);
      if (b.alpha) m.opacity = b.alpha;
      m.userData.keepMat = false;
      mats.set(key, m);
    }
    return mats.get(key);
  };
  const built = [], byId = {};
  PARTS.forEach((part) => {
    const grp = new THREE.Group();
    grp.position.set(part.p[0], part.p[1], part.p[2]);
    grp.rotation.order = part.ord || 'ZYX';
    const r = part.r || [0, 0, 0];
    grp.rotation.set(r[0], r[1], r[2]);
    if (part.sc) grp.scale.set(part.sc[0], part.sc[1], part.sc[2]);
    const buckets = new Map();
    part.boxes.forEach((b) => {
      if (b.hat || b.rim) return;                 // hats only exist on overlay layers
      if (b.dye && opt.color === 'sheared') return;
      if (b.texf && !b.tex) return;
      const g = boxGeometry(b, b.tsz ? b.tsz[0] : tw, b.tsz ? b.tsz[1] : th);
      const flat = b.s[0] === 0 ? 0 : b.s[1] === 0 ? 1 : b.s[2] === 0 ? 2 : -1;   // flat plane: own mesh that fades out when seen edge-on
      const k = flat >= 0 ? matFor(b.dye ? Object.assign({}, b, { tint: DYE[opt.color || 'white'] }) : b).clone() : matFor(b.dye ? Object.assign({}, b, { tint: DYE[opt.color || 'white'] }) : b);
      if (!buckets.has(k)) buckets.set(k, { pos: [], uv: [], nor: [], idx: [], b, flat });
      const bk = buckets.get(k), off = bk.pos.length / 3;
      bk.pos.push(...g.pos); bk.uv.push(...g.uv); bk.nor.push(...g.nor); g.idx.forEach((i) => bk.idx.push(i + off));
    });
    buckets.forEach((bk, mat) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(bk.pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(bk.uv, 2));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(bk.nor, 3));
      geo.setIndex(bk.idx);
      const mesh = new THREE.Mesh(geo, mat);
      if (bk.b.trans) mesh.renderOrder = 2;
      if (bk.flat >= 0) fades.push({ mesh, axis: bk.flat });
      grp.add(mesh);
      if (mob.glow && loaded[mob.glow] && !bk.b.tex) {
        const gm = new THREE.MeshBasicMaterial({ map: loaded[mob.glow], transparent: true, blending: mob.glowNormal ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
        gm.userData.keepMat = false;
        const gl = new THREE.Mesh(geo, gm); gl.renderOrder = 1; grp.add(gl);
      }
    });
    layers.forEach((l) => {
      const t = loaded[l.path]; if (!t) return;
      const bk = { pos: [], uv: [], nor: [], idx: [] };
      part.boxes.forEach((b) => {
        if (b.hat && l.hat === 'none') return;
        if (b.rim && l.hat !== 'full') return;
        const g = boxGeometry(b, tw, th), off = bk.pos.length / 3;
        bk.pos.push(...g.pos); bk.uv.push(...g.uv); bk.nor.push(...g.nor); g.idx.forEach((i) => bk.idx.push(i + off));
      });
      if (!bk.idx.length) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(bk.pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(bk.uv, 2));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(bk.nor, 3));
      geo.setIndex(bk.idx);
      const lm = new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      const lmesh = new THREE.Mesh(geo, lm); lmesh.renderOrder = 1; grp.add(lmesh);
    });
    if (part.par && byId[part.par]) byId[part.par].add(grp); else entity.add(grp);   // geo parts carry local poses inside their parent
    if (part.id) byId[part.id] = grp;
    built.push({ part, grp });
  });
  // parts that move together: `parent: 'name'` hangs a part on the closest earlier part of that name,
  // so it follows the parent's animation (positions stay as authored, attach() keeps the rest pose)
  entity.updateMatrixWorld(true);
  built.forEach((b, i) => {
    if (!b.part.parent) return;
    for (let k = i - 1; k >= 0; k--) if (built[k].part.name === b.part.parent) { built[k].grp.attach(b.grp); break; }
  });
  built.forEach(({ part, grp }) => {
    if (!part.anim) return;
    const t = part.anim.t, base = (t === 'x' || t === 'y' || t === 'z' || t === 'fn') ? [grp.rotation.x, grp.rotation.y, grp.rotation.z] : (part.r || [0, 0, 0]).slice();
    anims.push({ g: grp, base, a: part.anim, p0: t === 'fn' ? grp.position.toArray() : undefined });
  });
  // the game's keyframe animations: bones are found by part name
  const kf = window.MC_ANIM && window.MC_ANIM[opt.baby === '1' ? KF_BABY[mob.id] : KF_MOB[mob.id]];
  if (kf) Object.keys(kf.bones).forEach((bn) => {
    built.filter((b) => b.part.name === bn).forEach((hit) => kfs.push({ g: hit.grp, base: [hit.grp.rotation.x, hit.grp.rotation.y, hit.grp.rotation.z], p0: hit.grp.position.toArray(), ch: kf.bones[bn], len: kf.len, loop: kf.loop }));
  });
  const s = (mob.scale || 1) / 16;
  entity.scale.set(s, -s, -s);              // y down -> up, mob faces +z
  const wrap = new THREE.Group(); wrap.add(entity);
  wrap.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(wrap);
  const size = new THREE.Vector3(), centre = new THREE.Vector3();
  box.getSize(size); box.getCenter(centre);
  entity.position.set(-centre.x, -box.min.y, -centre.z);
  rig = new THREE.Group(); rig.add(wrap);
  const radius = Math.max(size.length() / 2, 0.3);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.2, radius * 2.2), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.005; sh.name = 'shadow'; sh.renderOrder = -1; sh.visible = prefs.bg !== 'green'; sh.material.userData.keepMat = true;
  rig.add(sh);
  scene.add(rig);
  const target = new THREE.Vector3(0, size.y / 2, 0);
  const dist = radius / Math.sin((camera.fov * Math.PI / 180) / 2) * 1.3;
  home = { target, dist, dir: new THREE.Vector3(0.75, 0.45, 1).normalize() };
  controls.minDistance = radius * 0.8; controls.maxDistance = dist * 3;   // limits first, or the previous mob's limits clamp the new camera
  if (!resetView.done) { resetView(); resetView.done = true; } else resetView();
  canvas.style.visibility = 'visible';
  resize();
}
function resetView() {
  if (!home) return;
  controls.target.copy(home.target);
  camera.position.copy(home.target).addScaledVector(home.dir, home.dist);
  camera.lookAt(home.target); controls.update();
}

const _fn = new THREE.Vector3(), _fv = new THREE.Vector3();
// sample one keyframe channel [[t,x,y,z,smooth],...] at time t (linear or catmull-rom like the game)
function kfSample(f, t, len) {
  if (!f.length) return [0, 0, 0];
  let i = 0; while (i < f.length - 1 && f[i + 1][0] <= t) i++;
  const a = f[i], b = f[Math.min(i + 1, f.length - 1)];
  if (a === b || b[0] === a[0]) return [a[1], a[2], a[3]];
  const u = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))), r = [0, 0, 0];
  const p0 = f[Math.max(i - 1, 0)], p3 = f[Math.min(i + 2, f.length - 1)];
  for (let c = 0; c < 3; c++) {
    if (a[4] || b[4]) {
      const P0 = p0[c + 1], P1 = a[c + 1], P2 = b[c + 1], P3 = p3[c + 1], u2 = u * u, u3 = u2 * u;
      r[c] = 0.5 * (2 * P1 + (-P0 + P2) * u + (2 * P0 - 5 * P1 + 4 * P2 - P3) * u2 + (-P0 + 3 * P1 - 3 * P2 + P3) * u3);
    } else r[c] = a[c + 1] + (b[c + 1] - a[c + 1]) * u;
  }
  return r;
}
function loop(now) {
  requestAnimationFrame(loop);
  if (!renderer || Hub.current() !== 'mobs') { lastT = now; return; }
  const dt = Math.min(0.05, (now - (lastT || now)) / 1000); lastT = now;
  if (prefs.walk) clock += dt;
  const wp = clock * 5.5;            // walk phase (about 0.9 strides per second)
  fades.forEach(({ mesh, axis }) => {   // a flat plane seen edge-on would show as a hairline: fade it out instead
    mesh.updateWorldMatrix(true, false);
    _fn.set(axis === 0 ? 1 : 0, axis === 1 ? 1 : 0, axis === 2 ? 1 : 0).transformDirection(mesh.matrixWorld);
    _fv.setFromMatrixPosition(mesh.matrixWorld).sub(camera.position).normalize();
    mesh.material.opacity = Math.min(1, Math.max(0, (Math.abs(_fn.dot(_fv)) - 0.1) / 0.2));
    mesh.visible = mesh.material.opacity > 0.01;
  });
  kfs.forEach((k) => {                    // keyframe animation: offsets on top of the rest pose
    let pos = [0, 0, 0], rot = [0, 0, 0], scl = [0, 0, 0];
    if (prefs.walk) {
      const t = k.loop ? clock % k.len : Math.min(clock, k.len);
      k.ch.forEach((c) => { const v = kfSample(c.f, t, k.loop ? k.len : 0); if (c.k === 'pos') pos = pos.map((x, i) => x + v[i]); else if (c.k === 'rot') rot = rot.map((x, i) => x + v[i]); else scl = scl.map((x, i) => x + v[i]); });
    }
    k.g.position.set(k.p0[0] + pos[0], k.p0[1] + pos[1], k.p0[2] + pos[2]);
    k.g.rotation.set(k.base[0] + rot[0], k.base[1] + rot[1], k.base[2] + rot[2]);
    k.g.scale.set(1 + scl[0], 1 + scl[1], 1 + scl[2]);
  });
  anims.forEach(({ g, base, a, p0 }) => {
    const on = prefs.walk;
    if (a.t === 'fn') {
      g.rotation.set(base[0], base[1], base[2]); g.position.set(p0[0], p0[1], p0[2]);
      a.fn(prefs.walk ? clock * 20 : 0, g, base, p0);
    } else if (a.t === 'x' || a.t === 'y' || a.t === 'z') {
      const v = on ? Math.cos(wp * (a.f || 1) + (a.ph || 0)) * a.a : 0;
      g.rotation.set(base[0] + (a.t === 'x' ? v : 0), base[1] + (a.t === 'y' ? v : 0), base[2] + (a.t === 'z' ? v : 0));
    } else if (a.t === 'spider') {
      const k = a.i >> 1, ph = [0, PI, H, 3 * H][k], sg = a.i % 2 === 0 ? 1 : -1;
      const yo = on ? -(Math.cos(2 * wp + ph) * 0.4) : 0, zo = on ? Math.abs(Math.sin(wp + ph) * 0.4) : 0;
      g.rotation.set(base[0], base[1] + sg * yo, base[2] + sg * zo);
    } else if (a.t === 'orbit') {
      const age = on ? clock * 20 : 0;
      const ang = a.a0 + age * a.spin, y = a.y0 + (on ? Math.cos((a.bi * (a.bob === 0.25 ? 2 : 1.5) + age) * a.bob) : 0);
      g.position.set(Math.cos(ang) * a.r, y, Math.sin(ang) * a.r);
    } else if (a.t === 'squish') {
      const sy = on ? 1 + 0.12 * Math.sin(clock * 5 * (a.f || 1)) : 1;
      g.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy)); g.position.y = 24 * (1 - sy);
    }
  });
  controls.autoRotate = prefs.orbit; controls.autoRotateSpeed = prefs.speed;
  controls.update();
  renderer.render(scene, camera);
}

/* ---- exact models: build parts from the layers read out of the game code (js/data/mob-geo.js) ---- */
const BABY_SKIN = { 'camel/camel_husk': 'camel/camel_baby' };
const GEO_SKIP = new Set(['sulfur_cube']);          // still the hand-built version (inner/outer shells)
// walk-cycle rules by the game's own part names (setupAnim: cos(pos*0.6662 [+PI]) * 1.4 * speed for legs)
const GEO_ANIM = [
  [/^(right_hind_leg|left_front_leg|right_hind_leg_(\d)|front_left_leg)$/, SW(0.7, 0)],
  [/^(left_hind_leg|right_front_leg|back_left_leg|front_right_leg)$/, SW(0.7, PI)],
  [/^(right_leg|rightLeg)$/, SW(0.7, 0)], [/^(left_leg|leftLeg)$/, SW(0.7, PI)],
  [/^right_arm$/, SW(0.5, PI)], [/^left_arm$/, SW(0.5, 0)],
  [/^(tail_fin|tail|back_fin)$/, { t: 'y', a: 0.4, f: 1.6 }],
  [/^left_wing$/, { t: 'z', a: 0.5, f: 4, ph: 0 }], [/^right_wing$/, { t: 'z', a: 0.5, f: 4, ph: PI }],
  [/^left_wing_tip$/, { t: 'z', a: 0.35, f: 4, ph: -1 }], [/^right_wing_tip$/, { t: 'z', a: 0.35, f: 4, ph: PI - 1 }],
];
// motion that the game computes in setupAnim (age in ticks): flapping, bobbing, orbiting rods
const D2R = Math.PI / 180;
const GEO_FN = {
  allay: (name) => ({
    root: (a, g, b, p0) => { g.position.y = p0[1] + Math.cos(a * 9 * D2R) * 0.25; },
    right_wing: (a, g) => g.rotation.set(0.43633232, -PI / 4 + Math.cos(a * 20 * D2R) * PI * 0.15, 0),
    left_wing: (a, g) => g.rotation.set(0.43633232, PI / 4 - Math.cos(a * 20 * D2R) * PI * 0.15, 0),
    right_arm: (a, g) => g.rotation.set(0, 0, 0.43633232 - Math.sin(a * 9 * D2R) * PI * 0.075),
    left_arm: (a, g) => g.rotation.set(0, 0, -(0.43633232 - Math.sin(a * 9 * D2R) * PI * 0.075)),
  }[name]),
  vex: (name) => ({
    body: (a, g) => g.rotation.set(PI / 20, 0, 0),
    right_arm: (a, g) => g.rotation.set(0, 0, PI / 5 + Math.cos(a * 5.5 * D2R) * 0.1),
    left_arm: (a, g) => g.rotation.set(0, 0, -(PI / 5 + Math.cos(a * 5.5 * D2R) * 0.1)),
    left_wing: (a, g) => g.rotation.set(0.47123888, 1.0995574 + Math.cos(a * 45.836624 * D2R) * D2R * 16.2, -0.47123888),
    right_wing: (a, g) => g.rotation.set(0.47123888, -(1.0995574 + Math.cos(a * 45.836624 * D2R) * D2R * 16.2), 0.47123888),
  }[name]),
  blaze: (name) => {
    const m = /^part(\d+)$/.exec(name); if (!m) return null;
    const i = +m[1];
    return (a, g) => {
      let ang, y, r;
      if (i < 4) { ang = a * PI * -0.1 + i; y = -2 + Math.cos((i * 2 + a) * 0.25); r = 9; }
      else if (i < 8) { ang = PI / 4 + a * PI * 0.03 + (i - 4); y = 2 + Math.cos((i * 2 + a) * 0.25); r = 7; }
      else { ang = 0.47123894 + a * PI * -0.05 + (i - 8); y = 11 + Math.cos((i * 1.5 + a) * 0.5); r = 5; }
      g.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
    };
  },
  ender_dragon: (name) => {
    if (name === 'head') return (a, g, b, p0) => { g.position.y = p0[1] - 7; g.rotation.x = b[0] + 0.15; };   // sits on top of the raised neck
    const m = /^(tail|neck)(\d+)$/.exec(name); if (!m) return null;
    const i = +m[2], k = m[1] === 'tail' ? 1 : -1;
    return (a, g, b, p0) => { g.position.x = p0[0] + Math.sin(a * 0.07 - i * 0.55) * (i + 1) * 0.5 * (k > 0 ? 1 : 0.4); g.position.y = p0[1] + Math.sin(a * 0.05 - i * 0.4) * (i + 1) * 0.35 + (k > 0 ? i * i * 0.28 : -i * 1.6); g.rotation.x = k > 0 ? -0.02 * i : 0.05 * i; };   // rest curve: tail trails down, neck rises (the game bends them along the flight path)
  },
};

// ---- more of the game's setupAnim, ported part by part (age a in ticks; walking phase pos = a * 0.275) ----
const POS = (a) => a * 0.275, TRI = (x, p) => (Math.abs(x % p - p * 0.5) - p * 0.25) / (p * 0.25);
const tent = (name) => { const m = /^tentacle(\d)$/.exec(name); if (!m) return null; const i = +m[1]; return (a, g) => g.rotation.x = 0.2 * Math.sin(a * 0.3 + i) + 0.4; };
const sqTent = (name) => /^tentacle\d$/.test(name) ? ((a, g) => g.rotation.x = 0.35 + 0.35 * Math.sin(a * 0.25)) : null;
const fishTail = (part, axis, k) => (name) => name === part ? ((a, g, b) => { g.rotation[axis] = b[axis === 'y' ? 1 : 0] - k * 0.45 * Math.sin(0.6 * a); }) : null;
const squish = (name) => (a, g, b, p0) => {
  const sy = 1 + 0.14 * Math.sin(a * 0.2), sx = 1 / Math.sqrt(sy);
  g.scale.set(sx, sy, sx); g.position.set(p0[0], p0[1] + 24 * (1 - sy), p0[2]);
};
Object.assign(GEO_FN, {
  ghast: tent, happy_ghast: tent, squid: sqTent, glow_squid: sqTent,
  cod: fishTail('tail_fin', 'y', 1), tropical_fish: fishTail('tail', 'y', 1),
  salmon: (name) => name === 'body_back' ? ((a, g) => g.rotation.y = -0.25 * Math.sin(0.6 * a)) : null,
  dolphin: (name) => ({
    body: (a, g, b) => { if (a) g.rotation.x = b[0] - 0.05 - 0.05 * Math.cos(a * 0.3); },
    tail: (a, g, b) => { if (a) g.rotation.x = b[0] - 0.1 * Math.cos(a * 0.3); },
    tail_fin: (a, g, b) => { if (a) g.rotation.x = b[0] - 0.2 * Math.cos(a * 0.3); },
  }[name]),
  axolotl: (name) => name === 'tail' ? ((a, g, b) => g.rotation.y = b[1] + 0.35 * Math.sin(a * 0.2)) : null,
  guardian: (name) => { const m = /^tail(\d)$/.exec(name); return m ? ((a, g) => g.rotation.y = Math.sin(a * 0.3) * PI * 0.05 * (+m[1] + 1)) : null; },
  phantom: (name) => ({
    left_wing_base: (a, g) => g.rotation.z = Math.cos(a * 7.448451 * D2R) * 16 * D2R,
    left_wing_tip: (a, g) => g.rotation.z = Math.cos(a * 7.448451 * D2R) * 16 * D2R,
    right_wing_base: (a, g) => g.rotation.z = -Math.cos(a * 7.448451 * D2R) * 16 * D2R,
    right_wing_tip: (a, g) => g.rotation.z = -Math.cos(a * 7.448451 * D2R) * 16 * D2R,
    tail_base: (a, g) => g.rotation.x = -(5 + Math.cos(a * 14.896902 * D2R) * 5) * D2R,
    tail_tip: (a, g) => g.rotation.x = -(5 + Math.cos(a * 14.896902 * D2R) * 5) * D2R,
  }[name]),
  bee: (name) => ({
    right_wing: (a, g) => g.rotation.set(g.rotation.x, 0, Math.cos(a * 120.32113 * D2R) * PI * 0.15),
    left_wing: (a, g) => g.rotation.set(g.rotation.x, 0, -Math.cos(a * 120.32113 * D2R) * PI * 0.15),
    front_legs: (a, g) => g.rotation.x = PI / 4, middle_legs: (a, g) => g.rotation.x = PI / 4, back_legs: (a, g) => g.rotation.x = PI / 4,
    bone: (a, g, b, p0) => { g.position.y = p0[1] + Math.cos(a * 0.18) * 0.5; },
  }[name]),
  parrot: (name) => ({
    left_wing: (a, g) => g.rotation.z = -0.0873 - (Math.sin(a * 0.35) * 0.5 + 0.1),
    right_wing: (a, g) => g.rotation.z = 0.0873 + (Math.sin(a * 0.35) * 0.5 + 0.1),
  }[name]),
  endermite: (name) => { const m = /^segment(\d)$/.exec(name); if (!m) return null; const i = +m[1];
    return (a, g, b, p0) => { const t = a * 0.9 + i * 0.15 * PI; g.rotation.y = Math.cos(t) * PI * 0.01 * (1 + Math.abs(i - 2)); g.position.x = p0[0] + Math.sin(t) * PI * 0.1 * Math.abs(i - 2); }; },
  silverfish: (name) => { const m = /^(segment|layer)(\d)$/.exec(name); if (!m) return null; const i = m[1] === 'segment' ? +m[2] : [2, 4, 1][+m[2]];
    return (a, g, b, p0) => { const t = a * 0.9 + i * 0.15 * PI; g.rotation.y = Math.cos(t) * PI * 0.01 * (1 + Math.abs(i - 2)); g.position.x = p0[0] + Math.sin(t) * PI * 0.1 * Math.abs(i - 2); }; },
  hoglin: (name) => ({
    right_ear: (a, g) => g.rotation.z = -PI * 2 / 9 - (a ? 0.6 : 0) * Math.sin(POS(a)),
    left_ear: (a, g) => g.rotation.z = PI * 2 / 9 + (a ? 0.6 : 0) * Math.sin(POS(a)),
  }[name]),
  wither: (name) => ({
    ribcage: (a, g) => g.rotation.x = (0.065 + 0.05 * Math.cos(a * 0.1)) * PI,
    tail: (a, g) => { const rx = (0.065 + 0.05 * Math.cos(a * 0.1)) * PI; g.position.set(-2, 6.9 + Math.cos(rx) * 10, -0.5 + Math.sin(rx) * 10); g.rotation.x = (0.265 + 0.1 * Math.cos(a * 0.1)) * PI; },
  }[name]),
  iron_golem: (name) => ({
    right_arm: (a, g) => g.rotation.x = (-0.2 + 1.5 * TRI(a * 0.6, 13)) * 0.6, left_arm: (a, g) => g.rotation.x = (-0.2 - 1.5 * TRI(a * 0.6, 13)) * 0.6,
    right_leg: (a, g) => g.rotation.x = -1.5 * TRI(a * 0.6, 13) * 0.6, left_leg: (a, g) => g.rotation.x = 1.5 * TRI(a * 0.6, 13) * 0.6,
  }[name]),
  shulker: (name) => name === 'lid' ? ((a, g, b, p0) => {
    const peek = 0.3 + 0.2 * Math.sin(a * 0.05), bs = (0.5 + peek) * PI, q = -1 + Math.sin(bs);
    g.position.y = 16 + Math.sin(bs) * 8; g.rotation.y = peek > 0.3 ? q * q * q * q * PI * 0.125 : 0;
  }) : null,
  slime: (name) => squish(name), magma_cube: (name) => squish(name),
});
const spiderFn = (name) => {
  const m = /^(right|left)_(hind|middle_hind|middle_front|front)_leg$/.exec(name); if (!m) return null;
  const sg = m[1] === 'right' ? 1 : -1, ph = { hind: 0, middle_hind: PI, middle_front: PI / 2, front: PI * 1.5 }[m[2]];
  return (a, g, b) => { if (!a) return; const p = POS(a) * 0.6662 * 3; g.rotation.y = b[1] + sg * -(Math.cos(p * 2 + ph) * 0.4); g.rotation.z = b[2] + sg * Math.abs(Math.sin(p + ph) * 0.4); };
};
GEO_FN.spider = spiderFn; GEO_FN.cave_spider = spiderFn;

Object.assign(GEO_FN, {
  chicken: (name) => /_wing$/.test(name) ? (() => {}) : null,                  // wings only flap in the air
  turtle: (name) => ({
    right_hind_leg: (a, g, b) => { if (a) g.rotation.x = b[0] + Math.cos(POS(a) * 0.6662 * 0.6) * 0.35; },
    left_hind_leg: (a, g, b) => { if (a) g.rotation.x = b[0] - Math.cos(POS(a) * 0.6662 * 0.6) * 0.35; },
    right_front_leg: (a, g, b) => { if (a) g.rotation.z = b[2] - Math.cos(POS(a) * 0.6662 * 0.6) * 0.35; },
    left_front_leg: (a, g, b) => { if (a) g.rotation.z = b[2] + Math.cos(POS(a) * 0.6662 * 0.6) * 0.35; },
  }[name]),
  strider: (name) => ({
    right_leg: (a, g, b) => { if (a) { g.rotation.x = Math.sin(POS(a) * 0.75 + PI) * 0.5; g.rotation.z = PI / 18 * Math.cos(POS(a) * 0.75 + PI) * 0.25; } },
    left_leg: (a, g, b) => { if (a) { g.rotation.x = Math.sin(POS(a) * 0.75) * 0.5; g.rotation.z = PI / 18 * Math.cos(POS(a) * 0.75) * 0.25; } },
    body: (a, g, b) => { g.rotation.z = a ? 0.1 * Math.sin(POS(a) * 1.5) * 1.0 : 0; },
  }[name]),
});
const KF_BABY = { camel: 'CamelBabyAnimation.CAMEL_BABY_WALK', rabbit: 'BabyRabbitAnimation.HOP', armadillo: 'BabyArmadilloAnimation.ARMADILLO_BABY_WALK' };
const KF_MOB = { breeze: 'BreezeAnimation.IDLE', nautilus: 'NautilusAnimation.SWIMMING', zombie_nautilus: 'NautilusAnimation.SWIMMING', bat: 'BatAnimation.BAT_FLYING', frog: 'FrogAnimation.FROG_WALK', camel: 'CamelAnimation.CAMEL_WALK', sniffer: 'SnifferAnimation.SNIFFER_WALK',
  armadillo: 'ArmadilloAnimation.ARMADILLO_WALK', copper_golem: 'CopperGolemAnimation.COPPER_GOLEM_WALK', creaking: 'CreakingAnimation.CREAKING_WALK', rabbit: 'RabbitAnimation.HOP' };
// parts the game hides in the default pose (set from setupAnim's .visible / skipDraw)
const GEO_HIDE = { armadillo: ['cube'], frog: ['croaking_body'], turtle: ['egg_belly'], llama: ['left_chest', 'right_chest'], trader_llama: ['left_chest', 'right_chest'],
  donkey: ['left_chest', 'right_chest'], mule: ['left_chest', 'right_chest'], evoker: ['arms', 'hat'], illusioner: ['arms', 'hat'], pillager: ['arms', 'hat'], vindicator: ['arms', 'hat'] };
const ZOMBIE_ARMS = new Set(['zombie', 'husk', 'drowned', 'zombie_villager', 'zombified_piglin']);
const DYE = { white: '#f9fffe', orange: '#f9801d', magenta: '#c74ebd', light_blue: '#3ab3da', yellow: '#fed83d', lime: '#80c71f', pink: '#f38baa', gray: '#474f52', light_gray: '#9d9d97', cyan: '#169c9c', purple: '#8932b8', blue: '#3c44aa', brown: '#835432', green: '#5e7c16', red: '#b02e26', black: '#1d1d21' };
// extra model layers the game draws on top of the base model (wool, slime shell, drowned clothes, breeze wind)
const CLR = (k) => DYE[k] || '#ffffff';
const HORSE_MARK = { white: 'horse_markings_white', whitefield: 'horse_markings_whitefield', whitedots: 'horse_markings_whitedots', blackdots: 'horse_markings_blackdots' };
const GEO_EXTRA = {
  sheep: [{ layer: 'SHEEP_WOOL_UNDERCOAT', tex: 'sheep/sheep_wool_undercoat', dye: 1 }, { layer: 'SHEEP_WOOL', tex: 'sheep/sheep_wool', dye: 1 }],
  slime: [{ layer: 'SLIME_OUTER', tex: 'slime/slime', trans: 1 }],
  drowned: [{ layer: 'DROWNED_OUTER_LAYER', tex: 'zombie/drowned_outer_layer' }],
  stray: [{ layer: 'STRAY_OUTER_LAYER', tex: 'skeleton/stray_overlay' }],
  bogged: [{ layer: 'BOGGED_OUTER_LAYER', tex: 'skeleton/bogged_overlay' }],
  breeze: [{ layer: 'BREEZE_WIND', tex: 'breeze/breeze_wind', trans: 1 }],
  creeper: [{ layer: 'CREEPER_ARMOR', tex: 'creeper/creeper_armor', trans: 1, tintf: () => '#9fb4ff', alpha: 0.4, when: (o) => o.charged === '1' }],
  cat: [{ layer: 'CAT_COLLAR', tex: 'cat/cat_collar', tintf: (o) => CLR(o.collar), when: (o) => !!o.collar }],
  wolf: [{ layer: 'WOLF', tex: 'wolf/wolf_collar', tintf: (o) => CLR(o.collar), when: (o) => !!o.collar }, { layer: 'WOLF_ARMOR', tex: 'equipment/wolf_body/armadillo_scute', when: (o) => o.armor === 'scute' }],
  horse: [
    { layer: 'HORSE', texf: (o) => HORSE_MARK[o.marking] ? 'horse/' + HORSE_MARK[o.marking] : null, when: (o) => !!o.marking },
    { layer: 'HORSE_ARMOR', texf: (o) => o.armor ? 'equipment/horse_body/' + o.armor : null, when: (o) => !!o.armor, tintf: (o) => o.armor === 'leather' ? '#a06540' : null },
    { layer: 'HORSE_SADDLE', tex: 'equipment/horse_saddle/saddle', when: (o) => o.saddle === '1' },
  ],
};
// choices the viewer offers on top of the skins
const COLOR_CH = [['None', '']].concat(Object.keys(DYE).map((k) => [k.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()), k]));
const GEO_OPTS = {
  creeper: [{ id: 'charged', label: 'Charged', def: '', choices: [['No', ''], ['Yes', '1']] }],
  cat: [{ id: 'collar', label: 'Collar', def: '', choices: COLOR_CH }],
  wolf: [{ id: 'collar', label: 'Collar', def: '', choices: COLOR_CH }, { id: 'armor', label: 'Armor', def: '', choices: [['None', ''], ['Armadillo scute', 'scute']] }],
  horse: [{ id: 'marking', label: 'Markings', def: '', choices: [['None', ''], ['White', 'white'], ['White field', 'whitefield'], ['White dots', 'whitedots'], ['Black dots', 'blackdots']] },
    { id: 'armor', label: 'Armor', def: '', choices: [['None', ''], ['Leather', 'leather'], ['Copper', 'copper'], ['Iron', 'iron'], ['Gold', 'gold'], ['Diamond', 'diamond'], ['Netherite', 'netherite']] },
    { id: 'saddle', label: 'Saddle', def: '', choices: [['No', ''], ['Yes', '1']] }],
  pufferfish: [{ id: 'size', label: 'Size', def: 'big', choices: [['Small', 'small'], ['Medium', 'medium'], ['Big', 'big']] }],
  tropical_fish: [{ id: 'pattern', label: 'Pattern', def: '1', choices: [1, 2, 3, 4, 5, 6].map((n) => ['Pattern ' + n, String(n)]) },
    { id: 'body', label: 'Body', def: 'orange', choices: Object.keys(DYE).map((k) => [k.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()), k]) },
    { id: 'patcol', label: 'Pattern colour', def: 'white', choices: Object.keys(DYE).map((k) => [k.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()), k]) }],
};
// whole base models that depend on an option (pufferfish size) or on the skin (tropical fish A / B)
const GEO_BASE = {
  pufferfish: [['PUFFERFISH_SMALL', (o) => o.size === 'small'], ['PUFFERFISH_MEDIUM', (o) => o.size === 'medium'], ['PUFFERFISH_BIG', (o) => o.size !== 'small' && o.size !== 'medium']],
  tropical_fish: [['TROPICAL_FISH_SMALL', (o, vi) => vi === 0, 'tropical_a'], ['TROPICAL_FISH_LARGE', (o, vi) => vi === 1, 'tropical_b']],
};
function geoParts(layer, id, x) {
  x = x || {};
  const out = [], eq = id === 'horse' || id === 'donkey' || id === 'mule' || id === 'skeleton_horse' || id === 'zombie_horse', px = x.px || '';
  const hide = new Set(GEO_HIDE[id] || []);
  const walk = (name, n, par, path) => {
    if (hide.has(name)) return;
    const pid = px + path;
    const p = { name, id: pid, p: n.p.slice(), r: n.r ? n.r.slice() : [0, 0, 0], par, geo: 1,
      boxes: (n.c || []).map((c) => { const b = { o: c.o, s: c.s, uv: c.uv, g: c.g || 0, m: c.m ? 1 : 0 }; if (x.tex || x.texf) { b.tex = x.tex; b.tsz = layer.tex; if (x.texf) b.texf = x.texf; } if (x.trans) b.trans = 1; if (x.dye) b.dye = 1; if (x.tintf) b.tintf = x.tintf; if (x.alpha) b.alpha = x.alpha; if (x.baby) b.baby = 1; if (x.hatflags && name === 'hat') b.hat = 1; if (x.hatflags && name === 'hat_rim') b.rim = 1; return b; }) };
    if (x.when) p.when = x.when;
    if (n.sc) p.sc = n.sc;
    for (let i = 0; i < GEO_ANIM.length; i++) if (GEO_ANIM[i][0].test(name)) { p.anim = Object.assign({}, GEO_ANIM[i][1]); break; }
    if (p.anim && /_leg$/.test(name) && eq) p.anim.a = 0.6;
    if (p.anim && id === 'enderman') p.anim.a = Math.min(p.anim.a, 0.3);
    if (p.anim && id === 'ender_dragon' && /wing/.test(name)) { p.anim.f = 1.3; p.anim.a = /tip/.test(name) ? 0.3 : 0.4; }
    if (ZOMBIE_ARMS.has(id) && /_arm$/.test(name)) { p.r = [-1.45, 0, 0]; p.anim = { t: 'x', a: 0.06, f: 1.2, ph: name[0] === 'l' ? 0 : PI }; }   // zombies hold their arms out
    const fn = GEO_FN[id] && GEO_FN[id](name); if (fn) p.anim = { t: 'fn', fn };
    if (x.baby ? KF_BABY[id] : KF_MOB[id]) delete p.anim;                                                        // keyframe animation drives these mobs instead
    out.push(p);
    Object.keys(n.k || {}).forEach((k) => walk(k, n.k[k], pid, pid + '/' + k));
  };
  const root = layer.root, hasRoot = (root.p[0] || root.p[1] || root.p[2]) || root.sc;
  if (hasRoot) out.push({ name: px + 'root', id: px + 'root', p: root.p.slice(), r: [0, 0, 0], boxes: [], geo: 1, sc: root.sc, when: x.when });
  Object.keys(root.k || {}).forEach((k) => walk(k, root.k[k], hasRoot ? px + 'root' : null, k));
  return out;
}
(() => {
  const G = window.MC_GEO; if (!G) return;
  MOBS.forEach((m) => {
    const key = G.map[m.id], L = key && G.layers[key];
    if (!L || GEO_SKIP.has(m.id)) return;
    m.oldParts = m.parts; m.parts = geoParts(L, m.id, { hatflags: m.id === 'villager' }); m.geo = true; m.size = L.tex; delete m.scale;   // the game's own scale is inside the model
    if (GEO_BASE[m.id]) {
      m.parts = [];
      GEO_BASE[m.id].forEach((b, i) => { const bl = G.layers[b[0]]; if (bl) m.parts = m.parts.concat(geoParts(bl, m.id, { px: 'b' + i + '_', when: b[1], tintf: m.id === 'tropical_fish' ? (o) => CLR(o.body) : null })); });
    }
    (GEO_EXTRA[m.id] || []).forEach((e, i) => {
      const el2 = G.layers[e.layer]; if (!el2) return;
      m.parts = m.parts.concat(geoParts(el2, m.id, { px: 'x' + i + '_', tex: e.tex, texf: e.texf, trans: e.trans, dye: e.dye, tintf: e.tintf, alpha: e.alpha, when: e.when }));
    });
    if (m.id === 'tropical_fish') (() => {   // pattern layer of the matching shape, tinted by the pattern colour
      [['TROPICAL_FISH_SMALL_PATTERN', 0, 'a'], ['TROPICAL_FISH_LARGE_PATTERN', 1, 'b']].forEach(([ln, v, ch]) => {
        if (G.layers[ln]) m.parts = m.parts.concat(geoParts(G.layers[ln], m.id, { px: 'p' + v + '_', tex: 'fish/tropical_' + ch, texf: (o) => 'fish/tropical_' + ch + '_pattern_' + o.pattern, tintf: (o) => CLR(o.patcol), when: (o, vi) => vi === v }));
      });
    })();
    
    if (GEO_OPTS[m.id]) m.opts = (m.opts || []).concat(GEO_OPTS[m.id]);
    // baby models: the game has a separate model + skin for each (not a scaled adult)
    const bk = G.layers[m.id.toUpperCase() + '_BABY'];
    if (bk && m.id !== 'sniffer') {
      const BABY_EXTRA = { sheep: [['SHEEP_BABY_WOOL', 'sheep/sheep_wool_baby', 1]], drowned: [['DROWNED_BABY_OUTER_LAYER', 'zombie/drowned_outer_layer_baby']], cat: [['CAT_BABY_COLLAR', 'cat/cat_collar_baby']] };
      m.parts.forEach((q) => { const w = q.when; q.when = (o, vi) => o.baby !== '1' && (!w || w(o, vi)); });
      const bw = (o) => o.baby === '1';
      m.parts = m.parts.concat(geoParts(bk, m.id, { px: 'B_', baby: 1, texf: (o, vi) => BABY_SKIN[m.tex[vi][1]] || m.tex[vi][1] + '_baby', when: bw, hatflags: m.id === 'villager' }));
      (BABY_EXTRA[m.id] || []).forEach((e, i) => { if (G.layers[e[0]]) m.parts = m.parts.concat(geoParts(G.layers[e[0]], m.id, { px: 'Bx' + i + '_', baby: 1, tex: e[1], dye: e[2], tintf: m.id === 'cat' ? (o) => CLR(o.collar) : null, when: m.id === 'cat' ? (o) => bw(o) && !!o.collar : bw })); });
      if (m.id === 'wolf') m.parts = m.parts.concat(geoParts(bk, m.id, { px: 'Bw_', baby: 1, tex: 'wolf/wolf_collar_baby', tintf: (o) => CLR(o.collar), when: (o) => bw(o) && !!o.collar }));
      if (m.id === 'horse') m.parts = m.parts.concat(geoParts(bk, m.id, { px: 'Bh_', baby: 1, texf: (o) => HORSE_MARK[o.marking] ? 'horse/' + HORSE_MARK[o.marking] + '_baby' : null, when: (o) => bw(o) && !!o.marking }));
      m.opts = [{ id: 'baby', label: 'Age', def: '', choices: [['Adult', ''], ['Baby', '1']] }].concat(m.opts || []);
    }
    if (/nautilus/.test(m.id)) m.parts.forEach((q) => { if (/^(B_)?root$/.test(q.name)) q.r = [0, PI, 0]; });

    if (m.id === 'sheep') m.opts = (m.opts || []).concat([{ id: 'color', label: 'Wool', def: 'white', choices: Object.keys(DYE).map((k) => [k.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()), k]).concat([['Sheared', 'sheared']]) }]);
  });
})();

// hip pivot: a swinging leg turns about its top edge (where it meets the body), like the creeper's
(() => {
  MOBS.forEach((m) => m.parts.forEach((p) => {
    if (p.geo || !p.anim || p.anim.t !== 'x' || p.hip || /^haunch/i.test(p.name) || !/^(leg|l\d|l[fh]$|r[fh]$|hind|front|fl|hl|foot|rleg|fleg)/i.test(p.name)) return;
    const mn = Math.min.apply(null, p.boxes.map((b) => b.o[1]));
    p.hip = 1;
    if (Math.abs(mn) < 0.01) return;
    p.p = [p.p[0], p.p[1] + mn, p.p[2]];
    p.boxes.forEach((b) => { b.o = [b.o[0], b.o[1] - mn, b.o[2]]; });
  }));
})();

// legs sit a little higher so the hip joint stays inside the body while they swing
(() => {
  MOBS.forEach((m) => m.parts.forEach((p) => {
    if (p.geo || !p.anim || p.anim.t !== 'x' || p.legUp || !/^(leg|l\d|l[fh]$|r[fh]$|hind|front|fl|hl|haunch|foot|rleg|fleg)/i.test(p.name)) return;
    const h = Math.max.apply(null, p.boxes.map((b) => b.s[1]));
    p.p = [p.p[0], p.p[1] - Math.min(1.2, Math.max(0.3, h * 0.1)), p.p[2]]; p.legUp = 1;
  }));
})();
// placeholders for every mob that has no 3D model yet (registry: js/data/mob-list.js)
(() => {
  const have = new Set(MOBS.map((m) => m.id));
  (window.MC_MOB_LIST || []).forEach(([id, name, cat]) => { if (!have.has(id)) MOBS.push({ id, name, cat, pending: true, size: [64, 64], tex: [], parts: [] }); });
  MOBS.sort((a, b) => a.name.localeCompare(b.name));
})();

/* ---- list + selection ------------------------------------------------------- */
let cat = 'all';
const results = () => {
  const q = $('#mb-search').value.trim().toLowerCase();
  return MOBS.filter((m) => (cat === 'all' || m.cat === cat) && (!q || m.name.toLowerCase().includes(q) || m.id.includes(q)));
};
function renderList() {
  const box = $('#mb-results'); box.textContent = '';
  const rs = results();
  const done = rs.filter((m) => !m.pending).length;
  $('#mb-resultCount').textContent = rs.length + (rs.length === 1 ? ' mob' : ' mobs') + ' · ' + done + ' with 3D';
  rs.forEach((m) => {
    const b = el('button', 'btn small mb-item' + (m.pending ? ' mb-pending' : ''), m.name);
    b.type = 'button'; if (m.pending) b.title = 'No 3D model yet'; b.dataset.id = m.id;
    b.setAttribute('aria-pressed', current && current.id === m.id ? 'true' : 'false');
    b.addEventListener('click', () => select(m));
    box.appendChild(b);
  });
}
function select(m, noHash) {
  current = m; variant = 0;
  $('#mb-showName').textContent = m.name;
  $('#mb-showId').textContent = 'minecraft:' + m.id;
  const badges = $('#mb-badges'); badges.textContent = '';
  badges.appendChild(el('span', 'badge', m.cat));
  if (m.pending) badges.appendChild(el('span', 'badge', 'No 3D model yet'));
  $('#mb-hintline').textContent = m.pending ? 'Texture, 3D model and animation for this mob are coming later' : 'Drag to orbit, scroll to zoom';
  const sel = $('#mb-variant'); sel.textContent = '';
  m.tex.forEach((t, i) => { const o = el('option', '', t[0]); o.value = i; sel.appendChild(o); });
  sel.hidden = m.tex.length < 2; $('#mb-variantLbl').hidden = m.tex.length < 2;
  opt = {};
  const oc = $('#mb-opts'); oc.textContent = '';
  (m.opts || []).forEach((o) => {
    opt[o.id] = o.def;
    const lab = el('span', 'spd', o.label + ' ');
    const se = el('select', 'field'); se.style.cssText = 'width:auto;padding:2px 6px';
    o.choices.forEach((c) => { const op = el('option', '', c[0]); op.value = c[1]; se.appendChild(op); });
    se.value = o.def;
    se.addEventListener('change', () => { opt[o.id] = se.value; if (current && renderer) build(current, variant); });
    lab.appendChild(se); oc.appendChild(lab);
  });
  document.querySelectorAll('#mb-results .mb-item').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === m.id ? 'true' : 'false'));
  if (!noHash && Hub.current() === 'mobs') { try { history.replaceState(null, '', '#mobs/' + m.id); } catch (e) { /* sandbox */ } }
  if (m.pending) { token++; $('#mb-spin').hidden = true; if (renderer) disposeRig(); return; }
  if (renderer) build(m, 0);
}
function step(d) {
  const rs = results(); if (!rs.length) return;
  let i = rs.indexOf(current); i = i < 0 ? 0 : (i + d + rs.length) % rs.length; select(rs[i]);
}

/* ---- controls ------------------------------------------------------------------ */
function applyPrefs() {
  $('#mb-orbitBtn').setAttribute('aria-pressed', prefs.orbit ? 'true' : 'false');
  $('#mb-walkBtn').setAttribute('aria-pressed', prefs.walk ? 'true' : 'false');
  $('#mb-speed').value = prefs.speed;
  stage.dataset.bg = stageBg();
  $('#mb-bgBtn').textContent = 'Background: ' + (BGS.find((b) => b[0] === prefs.bg) || BGS[0])[1];
  if (rig) { const s = rig.getObjectByName('shadow'); if (s) s.visible = prefs.bg !== 'green'; }
}
new MutationObserver(() => { if (prefs.bg === 'auto') applyPrefs(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
$('#mb-orbitBtn').addEventListener('click', () => { prefs.orbit = !prefs.orbit; applyPrefs(); savePrefs(); });
$('#mb-walkBtn').addEventListener('click', () => { prefs.walk = !prefs.walk; applyPrefs(); savePrefs(); });
$('#mb-speed').addEventListener('input', (e) => { prefs.speed = parseFloat(e.target.value); savePrefs(); });
$('#mb-resetBtn').addEventListener('click', resetView);
$('#mb-bgBtn').addEventListener('click', () => { const i = BGS.findIndex((b) => b[0] === prefs.bg); prefs.bg = BGS[(i + 1) % BGS.length][0]; applyPrefs(); savePrefs(); });
$('#mb-variant').addEventListener('change', (e) => { variant = +e.target.value; if (current && renderer) build(current, variant); });
$('#mb-prevBtn').addEventListener('click', () => step(-1));
$('#mb-nextBtn').addEventListener('click', () => step(1));
$('#mb-pngBtn').addEventListener('click', () => {
  if (!renderer || !rig || !current) return;
  const sh = rig.getObjectByName('shadow'); if (sh) sh.visible = false;
  renderer.render(scene, camera);
  canvas.toBlob((blob) => {
    if (sh) sh.visible = prefs.bg !== 'green';
    if (!blob) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = current.id + '-3d.png';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
});
let st = 0;
$('#mb-search').addEventListener('input', () => { clearTimeout(st); st = setTimeout(renderList, 100); });
$('#mb-search').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const r = results()[0]; if (r) select(r); } });
document.querySelectorAll('#v-mobs [data-cat]').forEach((b) => b.addEventListener('click', () => {
  cat = b.dataset.cat;
  document.querySelectorAll('#v-mobs [data-cat]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
  renderList();
}));
document.addEventListener('keydown', (e) => {
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '') || Hub.current() !== 'mobs' || $('#v-mobs').hidden) return;
  if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
  else if (e.key === ' ') { e.preventDefault(); prefs.orbit = !prefs.orbit; applyPrefs(); savePrefs(); }
});

const cats = [...new Set(MOBS.map((m) => m.cat))];
const tabs = $('#mb-tabs');
cats.forEach((c) => { const b = el('button', 'btn small', c); b.type = 'button'; b.dataset.cat = c; b.setAttribute('aria-pressed', 'false'); tabs.appendChild(b); b.addEventListener('click', () => {
  cat = c; document.querySelectorAll('#v-mobs [data-cat]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); renderList(); }); });

Hub.register('mobs', {
  init(id) {
    applyPrefs(); renderList(); resize();
    if (renderer) requestAnimationFrame(loop);
    select(MOBS.find((m) => m.id === id) || MOBS[0], true);
  },
  show(id) { resize(); if (id) { const m = MOBS.find((x) => x.id === id); if (m && m !== current) select(m); } },
  hash: () => 'mobs' + (current ? '/' + current.id : ''),
});
window.MC.MOBS = MOBS;
})();
