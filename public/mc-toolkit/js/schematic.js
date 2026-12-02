/* Schematic viewer. */
(() => {
'use strict';

/* ===================================================================================
   CONFIG — block textures come from your mc-assets repo (same one the other pages use)
   =================================================================================== */
const CDN = window.MC.CDN;
const MAX_CELLS = 60e6;

const $ = (s) => document.querySelector(s);

/* ===================================================================================
   1. NBT + decompression
   =================================================================================== */
const td = new TextDecoder('utf-8');

function readNBT(u8, le) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let p = 0;
  const i8 = () => dv.getInt8(p++);
  const u16 = () => { const v = dv.getUint16(p, le); p += 2; return v; };
  const i16 = () => { const v = dv.getInt16(p, le); p += 2; return v; };
  const i32 = () => { const v = dv.getInt32(p, le); p += 4; return v; };
  const str = () => { const n = u16(); const s = td.decode(u8.subarray(p, p + n)); p += n; return s; };
  function tag(t) {
    switch (t) {
      case 1: return i8();
      case 2: return i16();
      case 3: return i32();
      case 4: { const a = dv.getUint32(p, le), b = dv.getUint32(p + 4, le); p += 8; return (le ? b : a) * 4294967296 + (le ? a : b); }
      case 5: { const v = dv.getFloat32(p, le); p += 4; return v; }
      case 6: { const v = dv.getFloat64(p, le); p += 8; return v; }
      case 7: { const n = i32(); if (n < 0 || p + n > u8.length) throw new Error('bad array'); const r = u8.subarray(p, p + n); p += n; return r; }
      case 8: return str();
      case 9: { const t2 = i8(), n = i32(); if (n < 0 || n > 1e8) throw new Error('bad list'); if (n && t2 === 0) throw new Error('bad list type'); const a = new Array(n); for (let i = 0; i < n; i++) a[i] = tag(t2); return a; }
      case 10: { const o = {}; for (;;) { const tt = i8(); if (tt === 0) break; const k = str(); o[k] = tag(tt); } return o; }
      case 11: { const n = i32(); if (n < 0 || p + n * 4 > u8.length) throw new Error('bad int array'); const a = new Int32Array(n); for (let i = 0; i < n; i++) a[i] = i32(); return a; }
      case 12: {
        const n = i32(); if (n < 0 || p + n * 8 > u8.length) throw new Error('bad long array');
        const out = new Uint32Array(n * 2); // [lo,hi] pairs → contiguous little-endian bit stream
        for (let i = 0; i < n; i++) {
          const a = dv.getUint32(p, le), b = dv.getUint32(p + 4, le); p += 8;
          if (le) { out[2 * i] = a; out[2 * i + 1] = b; } else { out[2 * i] = b; out[2 * i + 1] = a; }
        }
        return out;
      }
    }
    throw new Error('Bad NBT tag ' + t);
  }
  if (i8() !== 10) throw new Error('Root is not a compound');
  str();
  return tag(10);
}

function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.head.appendChild(s); });
}
async function inflate(u8, fmt) {
  if ('DecompressionStream' in window) {
    const stream = new Blob([u8]).stream().pipeThrough(new DecompressionStream(fmt));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  if (!window.pako) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pako/2.1.0/pako.min.js');
  return fmt === 'gzip' ? window.pako.ungzip(u8) : window.pako.inflate(u8);
}
async function maybeInflate(u8) {
  if (u8[0] === 0x1f && u8[1] === 0x8b) return inflate(u8, 'gzip');
  if (u8[0] === 0x78 && ((u8[0] << 8) | u8[1]) % 31 === 0) return inflate(u8, 'deflate');
  return u8;
}

/* ===================================================================================
   2. Format readers → common model { sx, sy, sz, palette:[{n,p}], data:Uint16Array(index=(y*sz+z)*sx+x) }
   =================================================================================== */
function newModel(fmt, sx, sy, sz) {
  const m = { fmt, sx, sy, sz, palette: [], pmap: new Map(), data: null, meta: {} };
  m.add = (name, props) => {
    name = String(name).replace(/^minecraft:/, '');
    const p = {};
    if (props) for (const k of Object.keys(props).sort()) p[k] = String(props[k]);
    const key = name + '[' + Object.entries(p).map(([k, v]) => k + '=' + v).join(',') + ']';
    let i = m.pmap.get(key);
    if (i === undefined) {
      i = m.palette.length;
      if (i > 65535) throw new Error('Too many distinct block states (>65535)');
      m.palette.push({ n: name, p });
      m.pmap.set(key, i);
    }
    return i;
  };
  const cells = sx * sy * sz;
  if (!(cells > 0)) throw new Error('Schematic has no volume');
  if (cells > MAX_CELLS) throw new Error(`Schematic is too large (${sx}×${sy}×${sz})`);
  m.data = new Uint16Array(cells);
  return m;
}
function parseState(s) {
  const i = s.indexOf('['); const n = i < 0 ? s : s.slice(0, i); const p = {};
  if (i >= 0) s.slice(i + 1, s.lastIndexOf(']')).split(',').forEach((kv) => { const j = kv.indexOf('='); if (j > 0) p[kv.slice(0, j).trim()] = kv.slice(j + 1).trim(); });
  return { n, p };
}
const isAirName = (n) => /^(cave_|void_)?air$/.test(n.replace(/^minecraft:/, ''));

function fromSponge(root) {
  const s = root.Schematic || root;
  const W = s.Width, H = s.Height, L = s.Length;
  let pal, bd;
  if (s.Blocks && s.Blocks.Palette) { pal = s.Blocks.Palette; bd = s.Blocks.Data; } else { pal = s.Palette; bd = s.BlockData; }
  if (!pal || !bd) throw new Error('Sponge schematic is missing palette/block data');
  const m = newModel('Sponge .schem v' + (s.Version || '?'), W, H, L);
  const ids = [];
  for (const [state, id] of Object.entries(pal)) { const { n, p } = parseState(state); ids[id] = m.add(n, p); }
  let i = 0, pos = 0; const total = W * H * L;
  while (pos < bd.length && i < total) {
    let v = 0, sh = 0, b;
    do { b = bd[pos++]; v |= (b & 0x7f) << sh; sh += 7; } while (b & 0x80);
    m.data[i++] = ids[v] === undefined ? m.add('air') : ids[v];
  }
  if (s.Metadata) { m.meta.name = s.Metadata.Name; m.meta.author = s.Metadata.Author; }
  if (s.DataVersion) m.meta.dataVersion = s.DataVersion;
  return m;
}

function fromVanilla(root) {
  const [sx, sy, sz] = root.size;
  const pal = root.palette || (root.palettes && root.palettes[0]) || [];
  const m = newModel('Vanilla structure .nbt', sx, sy, sz);
  const map = pal.map((e) => m.add(e.Name, e.Properties));
  const air = m.add('air');
  m.data.fill(air);
  for (const b of root.blocks || []) { const [x, y, z] = b.pos; if (x < sx && y < sy && z < sz) m.data[(y * sz + z) * sx + x] = map[b.state]; }
  if (root.DataVersion) m.meta.dataVersion = root.DataVersion;
  if (root.author) m.meta.author = root.author;
  return m;
}

function getBits(words, start, n) {
  const wi = start >>> 5, off = start & 31;
  let v = words[wi] >>> off;
  if (off + n > 32 && wi + 1 < words.length) v |= words[wi + 1] << (32 - off);
  return v & ((1 << n) - 1);
}
function fromLitematic(root) {
  const regs = Object.entries(root.Regions || {});
  if (!regs.length) throw new Error('Litematic has no regions');
  const info = regs.map(([name, r]) => {
    const sz = r.Size, ps = r.Position;
    return { name, r, ax: Math.abs(sz.x), ay: Math.abs(sz.y), az: Math.abs(sz.z),
      ox: ps.x + (sz.x < 0 ? sz.x + 1 : 0), oy: ps.y + (sz.y < 0 ? sz.y + 1 : 0), oz: ps.z + (sz.z < 0 ? sz.z + 1 : 0) };
  });
  const minx = Math.min(...info.map((i) => i.ox)), miny = Math.min(...info.map((i) => i.oy)), minz = Math.min(...info.map((i) => i.oz));
  const maxx = Math.max(...info.map((i) => i.ox + i.ax)), maxy = Math.max(...info.map((i) => i.oy + i.ay)), maxz = Math.max(...info.map((i) => i.oz + i.az));
  const sx = maxx - minx, sy = maxy - miny, sz = maxz - minz;
  const m = newModel('Litematica .litematic', sx, sy, sz);
  const air = m.add('air'); m.data.fill(air);
  for (const g of info) {
    const pal = g.r.BlockStatePalette || [];
    const map = pal.map((e) => m.add(e.Name, e.Properties));
    const bits = Math.max(2, 32 - Math.clz32(Math.max(1, pal.length - 1)));
    const words = g.r.BlockStates; const total = g.ax * g.ay * g.az, layer = g.ax * g.az;
    for (let i = 0; i < total; i++) {
      const v = getBits(words, i * bits, bits);
      const y = (i / layer) | 0, rem = i - y * layer, z = (rem / g.ax) | 0, x = rem - z * g.ax;
      const gx = g.ox - minx + x, gy = g.oy - miny + y, gz = g.oz - minz + z;
      const pi = map[v]; if (pi === undefined) continue;
      if (pi === air) continue;
      m.data[(gy * sz + gz) * sx + gx] = pi;
    }
  }
  const md = root.Metadata || {};
  m.meta.name = md.Name; m.meta.author = md.Author; if (root.MinecraftDataVersion) m.meta.dataVersion = root.MinecraftDataVersion;
  if (regs.length > 1) m.meta.regions = regs.length;
  return m;
}

const BE_DIR = ['east', 'west', 'south', 'north'];
function bedrockState(name, states) {
  name = name.replace(/^minecraft:/, '');
  const st = {}; const raw = {};
  for (const [k, v] of Object.entries(states || {})) raw[k.replace(/^minecraft:/, '')] = v;
  const color = raw.color;
  const wood = raw.wood_type || raw.old_log_type || raw.new_log_type || raw.old_leaf_type || raw.new_leaf_type || raw.sapling_type;
  const map = { grass: 'grass_block', stonebrick: 'stone_bricks', mob_spawner: 'spawner', web: 'cobweb', stone_stairs: 'cobblestone_stairs', quartz_block: 'quartz_block',
    wooden_door: 'oak_door', fence: (wood || 'oak') + '_fence', reeds: 'sugar_cane', tallgrass: 'short_grass', hardened_clay: 'terracotta', lit_pumpkin: 'jack_o_lantern',
    waterlily: 'lily_pad', noteblock: 'note_block', 'double_plant': 'tall_grass', 'monster_egg': 'stone', 'golden_rail': 'powered_rail', 'sticky_piston': 'sticky_piston' };
  if (name === 'planks') name = (wood || 'oak') + '_planks';
  else if (name === 'log' || name === 'log2') name = (wood || 'oak') + '_log';
  else if (name === 'leaves' || name === 'leaves2') name = (wood || 'oak') + '_leaves';
  else if (name === 'sapling') name = (wood || 'oak') + '_sapling';
  else if (name === 'wool') name = (color || 'white') + '_wool';
  else if (name === 'carpet') name = (color || 'white') + '_carpet';
  else if (name === 'concrete') name = (color || 'white') + '_concrete';
  else if (name === 'stained_glass') name = (color || 'white') + '_stained_glass';
  else if (name === 'stained_glass_pane') name = (color || 'white') + '_stained_glass_pane';
  else if (name === 'stained_hardened_clay') name = (color || 'white') + '_terracotta';
  else if (name === 'stone' && raw.stone_type && raw.stone_type !== 'stone') name = raw.stone_type;
  else if (name === 'sand' && raw.sand_type === 'red') name = 'red_sand';
  else if (name === 'dirt' && raw.dirt_type === 'coarse') name = 'coarse_dirt';
  else if (map[name]) name = map[name];
  for (const [k, v] of Object.entries(raw)) {
    let val = v;
    if (k === 'weirdo_direction') st.facing = BE_DIR[v] || 'north';
    else if (k === 'cardinal_direction' || k === 'facing_direction') st.facing = typeof v === 'string' ? v : ['down', 'up', 'north', 'south', 'west', 'east'][v] || 'north';
    else if (k === 'upside_down_bit') st.half = v ? 'top' : 'bottom';
    else if (k === 'vertical_half') { if (/slab$/.test(name)) st.type = val; else st.half = val; }
    else if (k === 'top_slot_bit') st.type = v ? 'top' : 'bottom';
    else if (k === 'pillar_axis') st.axis = val;
    else if (k.endsWith('_bit')) st[k.slice(0, -4)] = v ? 'true' : 'false';
    else if (typeof v !== 'object') st[k] = String(val);
  }
  return { n: name, p: st };
}
function fromBedrock(root) {
  const [sx, sy, sz] = root.size;
  const m = newModel('Bedrock .mcstructure', sx, sy, sz);
  const pal = (((root.structure || {}).palette || {}).default || {}).block_palette || [];
  const map = pal.map((e) => { const b = bedrockState(e.name, e.states); return m.add(b.n, b.p); });
  const air = m.add('air'); m.data.fill(air);
  const layer = ((root.structure || {}).block_indices || [])[0] || [];
  for (let x = 0; x < sx; x++) for (let y = 0; y < sy; y++) for (let z = 0; z < sz; z++) {
    const v = layer[(x * sy + y) * sz + z];
    if (v >= 0 && map[v] !== undefined) m.data[(y * sz + z) * sx + x] = map[v];
  }
  return m;
}

/* legacy (pre-1.13) numeric block ids */
const LEG_TXT = '1:stone,2:grass_block,3:dirt,4:cobblestone,5:oak_planks,6:oak_sapling,7:bedrock,8:water,9:water,10:lava,11:lava,12:sand,13:gravel,14:gold_ore,15:iron_ore,16:coal_ore,17:oak_log,18:oak_leaves,19:sponge,20:glass,21:lapis_ore,22:lapis_block,23:dispenser,24:sandstone,25:note_block,26:red_bed,27:powered_rail,28:detector_rail,29:sticky_piston,30:cobweb,31:short_grass,32:dead_bush,33:piston,35:white_wool,37:dandelion,38:poppy,39:brown_mushroom,40:red_mushroom,41:gold_block,42:iron_block,43:smooth_stone,44:smooth_stone_slab,45:bricks,46:tnt,47:bookshelf,48:mossy_cobblestone,49:obsidian,50:torch,51:fire,52:spawner,53:oak_stairs,54:chest,55:redstone_wire,56:diamond_ore,57:diamond_block,58:crafting_table,59:wheat,60:farmland,61:furnace,62:furnace,63:oak_sign,64:oak_door,65:ladder,66:rail,67:cobblestone_stairs,68:oak_wall_sign,69:lever,70:stone_pressure_plate,71:iron_door,72:oak_pressure_plate,73:redstone_ore,74:redstone_ore,75:redstone_torch,76:redstone_torch,77:stone_button,78:snow,79:ice,80:snow_block,81:cactus,82:clay,83:sugar_cane,84:jukebox,85:oak_fence,86:pumpkin,87:netherrack,88:soul_sand,89:glowstone,90:nether_portal,91:jack_o_lantern,92:cake,93:repeater,94:repeater,95:white_stained_glass,96:oak_trapdoor,97:stone,98:stone_bricks,99:brown_mushroom_block,100:red_mushroom_block,101:iron_bars,102:glass_pane,103:melon,104:pumpkin_stem,105:melon_stem,106:vine,107:oak_fence_gate,108:brick_stairs,109:stone_brick_stairs,110:mycelium,111:lily_pad,112:nether_bricks,113:nether_brick_fence,114:nether_brick_stairs,115:nether_wart,116:enchanting_table,117:brewing_stand,118:cauldron,120:end_portal_frame,121:end_stone,122:dragon_egg,123:redstone_lamp,124:redstone_lamp,126:oak_slab,127:cocoa,128:sandstone_stairs,129:emerald_ore,130:ender_chest,131:tripwire_hook,133:emerald_block,134:spruce_stairs,135:birch_stairs,136:jungle_stairs,137:command_block,138:beacon,139:cobblestone_wall,140:flower_pot,141:carrots,142:potatoes,143:oak_button,145:anvil,146:trapped_chest,147:light_weighted_pressure_plate,148:heavy_weighted_pressure_plate,149:comparator,150:comparator,151:daylight_detector,152:redstone_block,153:nether_quartz_ore,154:hopper,155:quartz_block,156:quartz_stairs,157:activator_rail,158:dropper,159:white_terracotta,160:white_stained_glass_pane,161:acacia_leaves,162:acacia_log,163:acacia_stairs,164:dark_oak_stairs,165:slime_block,166:barrier,167:iron_trapdoor,168:prismarine,169:sea_lantern,170:hay_block,171:white_carpet,172:terracotta,173:coal_block,174:packed_ice,175:tall_grass,179:red_sandstone,180:red_sandstone_stairs,182:red_sandstone_slab,183:spruce_fence_gate,184:birch_fence_gate,185:jungle_fence_gate,186:dark_oak_fence_gate,187:acacia_fence_gate,188:spruce_fence,189:birch_fence,190:jungle_fence,191:dark_oak_fence,192:acacia_fence,193:spruce_door,194:birch_door,195:jungle_door,196:acacia_door,197:dark_oak_door,198:end_rod,199:chorus_plant,200:chorus_flower,201:purpur_block,202:purpur_pillar,203:purpur_stairs,205:purpur_slab,206:end_stone_bricks,207:beetroots,208:dirt_path,213:magma_block,214:nether_wart_block,215:red_nether_bricks,216:bone_block,217:structure_void,218:observer,251:white_concrete,252:white_concrete_powder';
const LEG = {}; LEG_TXT.split(',').forEach((kv) => { const [k, v] = kv.split(':'); LEG[k] = v; });
const DYES = ['white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray', 'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black'];
const WOODS = ['oak', 'spruce', 'birch', 'jungle', 'acacia', 'dark_oak'];
const STAIR_IDS = new Set([53, 67, 108, 109, 114, 128, 134, 135, 136, 156, 163, 164, 180, 203]);
function legacyState(id, meta) {
  const p = {}; let n = LEG[id];
  if (id === 1) n = ['stone', 'granite', 'polished_granite', 'diorite', 'polished_diorite', 'andesite', 'polished_andesite'][meta] || 'stone';
  else if (id === 3) n = ['dirt', 'coarse_dirt', 'podzol'][meta & 3] || 'dirt';
  else if (id === 5) n = WOODS[meta & 7] + '_planks';
  else if (id === 6) n = WOODS[meta & 7] + '_sapling';
  else if (id === 12) n = meta ? 'red_sand' : 'sand';
  else if (id === 17 || id === 162) {
    const w = WOODS[(id === 17 ? 0 : 4) + (meta & 3)] || 'oak'; const a = (meta >> 2) & 3;
    n = a === 3 ? w + '_wood' : w + '_log'; if (a !== 3) p.axis = ['y', 'x', 'z'][a];
  } else if (id === 18 || id === 161) n = (WOODS[(id === 18 ? 0 : 4) + (meta & 3)] || 'oak') + '_leaves';
  else if (id === 24) n = ['sandstone', 'chiseled_sandstone', 'cut_sandstone'][meta & 3] || 'sandstone';
  else if (id === 179) n = ['red_sandstone', 'chiseled_red_sandstone', 'cut_red_sandstone'][meta & 3] || 'red_sandstone';
  else if (id === 31) n = ['dead_bush', 'short_grass', 'fern'][meta & 3] || 'short_grass';
  else if (id === 35) n = DYES[meta & 15] + '_wool';
  else if (id === 95) n = DYES[meta & 15] + '_stained_glass';
  else if (id === 160) n = DYES[meta & 15] + '_stained_glass_pane';
  else if (id === 159) n = DYES[meta & 15] + '_terracotta';
  else if (id === 171) n = DYES[meta & 15] + '_carpet';
  else if (id === 251) n = DYES[meta & 15] + '_concrete';
  else if (id === 252) n = DYES[meta & 15] + '_concrete_powder';
  else if (id === 98) n = ['stone_bricks', 'mossy_stone_bricks', 'cracked_stone_bricks', 'chiseled_stone_bricks'][meta & 3];
  else if (id === 97) n = ['stone', 'cobblestone', 'stone_bricks'][meta & 7] || 'stone';
  else if (id === 155) { n = ['quartz_block', 'chiseled_quartz_block', 'quartz_pillar', 'quartz_pillar', 'quartz_pillar'][meta] || 'quartz_block'; if (meta >= 2) p.axis = ['y', 'x', 'z'][meta - 2]; }
  else if (id === 168) n = ['prismarine', 'prismarine_bricks', 'dark_prismarine'][meta & 3] || 'prismarine';
  else if (id === 43 || id === 44) { n = ['smooth_stone', 'sandstone', 'oak_planks', 'cobblestone', 'bricks', 'stone_bricks', 'nether_bricks', 'quartz_block'][meta & 7]; if (id === 44) { n = ({ smooth_stone: 'smooth_stone_slab', sandstone: 'sandstone_slab', oak_planks: 'petrified_oak_slab', cobblestone: 'cobblestone_slab', bricks: 'brick_slab', stone_bricks: 'stone_brick_slab', nether_bricks: 'nether_brick_slab', quartz_block: 'quartz_slab' })[n]; p.type = meta & 8 ? 'top' : 'bottom'; } }
  else if (id === 126) { n = WOODS[meta & 7] + '_slab'; p.type = meta & 8 ? 'top' : 'bottom'; }
  else if (id === 182) { n = 'red_sandstone_slab'; p.type = meta & 8 ? 'top' : 'bottom'; }
  else if (id === 205) { n = 'purpur_slab'; p.type = meta & 8 ? 'top' : 'bottom'; }
  else if (id === 8 || id === 9) { p.level = String(meta & 15); }
  else if (id === 50 || id === 75 || id === 76) {
    const wall = meta >= 1 && meta <= 4; const base = id === 50 ? 'torch' : 'redstone_torch';
    n = wall ? (id === 50 ? 'wall_torch' : 'redstone_wall_torch') : base; if (wall) p.facing = ['', 'east', 'west', 'south', 'north'][meta];
  } else if (STAIR_IDS.has(id)) { p.facing = ['east', 'west', 'south', 'north'][meta & 3]; p.half = meta & 4 ? 'top' : 'bottom'; }
  else if (id === 64 || (id >= 193 && id <= 197) || id === 71) { p.half = meta & 8 ? 'upper' : 'lower'; }
  else if (id === 65 || id === 54 || id === 146 || id === 130 || id === 61 || id === 62) { p.facing = ['north', 'north', 'north', 'south', 'west', 'east'][meta & 7] || 'north'; if (id === 62) p.lit = 'true'; }
  else if (id === 175) { n = ['short_grass', 'tall_grass', 'tall_grass', 'tall_grass', 'tall_grass', 'tall_grass'][meta & 7]; }
  if (!n) n = 'stone';
  return { n, p };
}
function fromLegacy(root) {
  const W = root.Width, H = root.Height, L = root.Length;
  const m = newModel('Legacy .schematic', W, H, L);
  const blocks = root.Blocks, data = root.Data, add = root.AddBlocks;
  const cache = new Map(); const total = W * H * L; const airIdx = m.add('air');
  for (let i = 0; i < total; i++) {
    let id = blocks[i];
    if (add) id |= (i & 1 ? (add[i >> 1] & 0xF0) << 4 : (add[i >> 1] & 0x0F) << 8);
    if (id === 0) { m.data[i] = airIdx; continue; }
    const meta = data ? data[i] & 15 : 0; const key = id * 16 + meta;
    let pi = cache.get(key);
    if (pi === undefined) { const s = legacyState(id, meta); pi = m.add(s.n, s.p); cache.set(key, pi); }
    m.data[i] = pi;
  }
  return m;
}

function identify(r) {
  if (!r || typeof r !== 'object') return null;
  const s = r.Schematic || r;
  if (r.Regions && r.Metadata) return 'litematic';
  if (s.Palette && s.BlockData && s.Width !== undefined) return 'sponge';
  if (s.Blocks && s.Blocks.Palette && s.Blocks.Data) return 'sponge';
  if (r.size && (r.palette || r.palettes) && r.blocks) return 'vanilla';
  if (r.structure && r.size && r.format_version !== undefined) return 'bedrock';
  if (s.Blocks instanceof Uint8Array && s.Width !== undefined) return 'legacy';
  return null;
}
async function parseSchematic(buf) {
  const u8 = await maybeInflate(new Uint8Array(buf));
  let root = null, kind = null, firstErr = null;
  for (const le of [false, true]) {
    try { root = readNBT(u8, le); kind = identify(root); if (kind) break; } catch (e) { firstErr = firstErr || e; }
  }
  if (!kind) throw new Error('Unrecognised file. Supported: Sponge .schem, Litematica .litematic, vanilla structure .nbt, legacy .schematic, Bedrock .mcstructure.');
  if (kind === 'sponge') return fromSponge(root);
  if (kind === 'litematic') return fromLitematic(root);
  if (kind === 'vanilla') return fromVanilla(root);
  if (kind === 'bedrock') return fromBedrock(root);
  return fromLegacy(root);
}

/* ===================================================================================
   3. Models — the same system as item_viewer.html: blockstates/ + models/ from the repo
      (variants & multipart → model parts → elements with per-face UVs, rotations, tints)
      resolved live for exactly the blocks the schematic contains.
   =================================================================================== */
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const sn = (s) => (typeof s === 'string' && s.startsWith('minecraft:') ? s.slice(10) : s);
const jcache = new Map();
function fj(path) {
  if (!jcache.has(path)) jcache.set(path, fetch(`${CDN}/${path}`).then((r) => (r.ok ? r.json() : null)).catch(() => null));
  return jcache.get(path);
}
const imgCache = new Map();
function loadImg(path) {
  if (!imgCache.has(path)) imgCache.set(path, new Promise((res) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = `${CDN}/${path}`; }));
  return imgCache.get(path);
}

/* ---- block state defaults (used when a schematic omits a property) */
const DEFAULT = { facing: 'north', half: 'bottom', shape: 'straight', open: 'false', powered: 'false', lit: 'false', waterlogged: 'false', type: 'bottom', face: 'floor', attachment: 'floor', axis: 'y', age: '0', hinge: 'left', part: 'foot', up: 'true', snowy: 'false', extended: 'false', occupied: 'false', persistent: 'false', distance: '7', bites: '0', level: '0', layers: '1', stage: '0', rotation: '0', berries: 'false', hanging: 'false', bottom: 'false', in_wall: 'false', inverted: 'false', eggs: '1', hatch: '0', candles: '1', charges: '0', power: '0', delay: '1', locked: 'false', mode: 'compare', honey_level: '0', tilt: 'none', orientation: 'north_up', conditional: 'false', enabled: 'true', triggered: 'false', has_book: 'false', disarmed: 'false', attached: 'false', eye: 'false', signal_fire: 'false', sculk_sensor_phase: 'inactive', bloom: 'false', can_summon: 'false', shrieking: 'false', dusted: '0', cracked: 'false', flower_amount: '1', segment_amount: '1', vertical_direction: 'up', thickness: 'tip', ominous: 'false', trial_spawner_state: 'inactive', vault_state: 'inactive' };
const pv = (props, k) => (props[k] !== undefined ? props[k] : DEFAULT[k]);
function score(key, props) { if (key === '') return 0; let s = 0; for (const kv of key.split(',')) { const i = kv.indexOf('='); s += pv(props, kv.slice(0, i)) === kv.slice(i + 1) ? 1 : -1; } return s; }
function pickVariant(vs, props) { let best = null, bs = -1e9; for (const k of Object.keys(vs)) { const s = score(k, props); if (s > bs) { best = k; bs = s; } } return best; }
const first = (v) => (Array.isArray(v) ? v[0] : v);
function whenOk(w, props) {
  if (w.OR) return w.OR.some((x) => whenOk(x, props));
  if (w.AND) return w.AND.every((x) => whenOk(x, props));
  return Object.entries(w).every(([k, v]) => String(v).split('|').includes(String(props[k] !== undefined ? props[k] : DEFAULT[k] !== undefined ? DEFAULT[k] : 'false')));
}
async function blockParts(name, props) {
  const bs = await fj(`blockstates/${name}.json`);
  if (!bs) return null;
  const out = [];
  if (bs.variants) {
    const k = pickVariant(bs.variants, props);
    if (k !== null) { const a = first(bs.variants[k]); out.push({ model: a.model, x: a.x || 0, y: a.y || 0 }); }
  } else if (bs.multipart) {
    for (const pp of bs.multipart) { if (pp.when && !whenOk(pp.when, props)) continue; const a = first(pp.apply); out.push({ model: a.model, x: a.x || 0, y: a.y || 0 }); }
  }
  return out;
}

/* ---- models */
const chainCache = new Map();
function chain(name) {
  name = sn(name);
  if (!chainCache.has(name)) chainCache.set(name, (async () => {
    const tx = {}; let els = null, cur = name, g = 0;
    while (cur && g++ < 20) {
      const m = await fj(`models/${cur}.json`); if (!m) break;
      for (const [k, v] of Object.entries(m.textures || {})) if (!(k in tx)) tx[k] = v;
      if (els === null && m.elements) els = m.elements;
      cur = m.parent ? sn(m.parent) : null;
    }
    return { tx, els };
  })());
  return chainCache.get(name);
}
function deref(tx, ref) {
  let seen = 0; if (ref && typeof ref === 'object') ref = ref.sprite;
  while (typeof ref === 'string' && ref.startsWith('#') && seen++ < 10) { ref = tx[ref.slice(1)]; if (ref && typeof ref === 'object') ref = ref.sprite; }
  return typeof ref === 'string' && !ref.startsWith('#') ? sn(ref) : null;
}
function texKey(ref) { if (!ref) return null; if (ref.startsWith('block/')) return 'b:' + ref.slice(6); if (ref.startsWith('item/')) return 'i:' + ref.slice(5); return null; }
const FACES = ['north', 'east', 'south', 'west', 'up', 'down'];
const packedCache = new Map();
function modelEls(name) {
  name = sn(name);
  if (!packedCache.has(name)) packedCache.set(name, (async () => {
    const { tx, els } = await chain(name); if (!els) return null;
    const out = els.map((el) => ({
      F: el.from, T: el.to, rot: el.rotation && el.rotation.angle ? el.rotation : null, shade: el.shade !== false,
      faces: FACES.map((fn) => {
        const fd = el.faces && el.faces[fn]; if (!fd) return null;
        const k = texKey(deref(tx, fd.texture)); if (!k) return null;
        return { k, uv: fd.uv || null, rot: fd.rotation || 0, tint: fd.tintindex !== undefined && fd.tintindex !== null ? fd.tintindex : -1, cull: fd.cullface || null };
      }),
    })).filter((e) => e.faces.some(Boolean));
    return out.length ? out : null;
  })());
  return packedCache.get(name);
}

/* ---- tints (item_definitions tints + colormaps, as build_catalog.py does) */
const cmCache = new Map();
async function colormapData(name) {
  if (!cmCache.has(name)) cmCache.set(name, (async () => {
    const im = await loadImg(`textures/colormap/${name}.png`); if (!im) return null;
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    return x.getImageData(0, 0, im.width, im.height);
  })());
  return cmCache.get(name);
}
const hexOf = (v) => '#' + ('000000' + (Number(v) & 0xFFFFFF).toString(16)).slice(-6);
async function tintColor(t) {
  const ty = sn(t.type || '');
  if (ty === 'constant') return hexOf(t.value);
  if (ty === 'grass' || ty === 'foliage' || ty === 'dry_foliage') {
    if (ty === 'dry_foliage' && 'default' in t) return hexOf(t.default);
    const id = await colormapData(ty);
    if (id) {
      const temp = Math.max(0, Math.min(1, +(t.temperature ?? 0.8))); const down = Math.max(0, Math.min(1, +(t.downfall ?? 0.4))) * temp;
      const x = Math.min(id.width - 1, Math.floor((1 - temp) * 255)), y = Math.min(id.height - 1, Math.floor((1 - down) * 255)); const o = (y * id.width + x) * 4;
      return '#' + [0, 1, 2].map((i) => ('0' + id.data[o + i].toString(16)).slice(-2)).join('');
    }
    return ty === 'grass' ? '#91bd59' : '#77ab2f';
  }
  if ('default' in t) return hexOf(t.default);
  return null;
}
function modelsOf(node, depth = 0) {
  if (!node || typeof node !== 'object' || depth > 8) return [];
  const ty = sn(node.type || '');
  if (ty === 'model') return [{ model: node.model, tints: node.tints || [], tr: node.transformation ? node.transformation.translation : null }];
  if (ty === 'composite') { let o = []; for (const m of node.models || []) o = o.concat(modelsOf(m, depth + 1)); return o; }
  if (ty === 'select') { if (node.fallback) return modelsOf(node.fallback, depth + 1); for (const c of node.cases || []) { const r = modelsOf(c.model, depth + 1); if (r.length) return r; } }
  if (ty === 'condition') { for (const k of ['on_false', 'on_true']) if (node[k]) { const r = modelsOf(node[k], depth + 1); if (r.length) return r; } }
  if (ty === 'range_dispatch') { if (node.fallback) return modelsOf(node.fallback, depth + 1); for (const e of node.entries || []) { const r = modelsOf(e.model, depth + 1); if (r.length) return r; } }
  return [];
}
const hexRGB = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
async function tintsFor(name) {
  const d = await fj(`item_definitions/${name}.json`); if (!d) return [];
  const mods = modelsOf(d.model); if (!mods.length) return [];
  const cols = await Promise.all(mods[0].tints.map(tintColor));
  return cols.map((c) => (c ? hexRGB(c) : null));
}
function fallbackTint(k, props) {
  if (/(grass|fern|sugar_cane|stem)/.test(k)) return hexRGB('#91bd59');
  if (/(leaves|vine)/.test(k)) return hexRGB('#77ab2f');
  if (/lily_pad/.test(k)) return hexRGB('#208030');
  if (/redstone/.test(k)) { const p = +(props.power || 0); return [0.3 + 0.7 * (p / 15), p ? 0.05 : 0, 0]; }
  return [1, 1, 1];
}

/* ---- textures */
const texCache = new Map();
const texPath = (k) => { const kind = k[0], n = k.slice(2).split('/').map(encodeURIComponent).join('/'); return kind === 'e' ? `textures/entity/${n}.png` : `${kind === 'b' ? 'blocks' : 'items'}/${n}.png`; };
function loadTex(k) {
  if (!texCache.has(k)) texCache.set(k, loadImg(texPath(k)).then((im) => {
    if (!im) return null;
    const strip = k[0] !== 'e' && im.height > im.width && im.height % im.width === 0;
    const w = im.width, h = strip ? im.width : im.height;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h, 0, 0, w, h);
    const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapNearestFilter; t.generateMipmaps = true;
    const d = x.getImageData(0, 0, w, h).data; let opaque = true, partial = false;
    for (let i = 3; i < d.length; i += 4) { if (d[i] < 255) { opaque = false; if (d[i] > 0) { partial = true; break; } } }
    return { t, opaque, partial, img: im, fw: w, fh: h };
  }));
  return texCache.get(k);
}

/* ---- entity-drawn blocks (chests, banners, heads...) rebuilt as boxes, like build_viewer.py */
const BANNER_COLORS = { white: '#f9fffe', orange: '#f9801d', magenta: '#c74ebd', light_blue: '#3ab3da', yellow: '#fed83d', lime: '#80c71f', pink: '#f38baa', gray: '#474f52', light_gray: '#9d9d97', cyan: '#169c9c', purple: '#8932b8', blue: '#3c44aa', brown: '#835432', green: '#5e7c16', red: '#b02e26', black: '#1d1d21' };
const num = (v) => Math.round(v * 1000) / 1000;
async function ebox(path, pos, size, uv, off = [0, 0, 0], flipTop = false, tint = -1) {
  const info = await loadTex('e:' + path); if (!info) return null;
  const tw = info.img.width, th = info.img.height; const [x, y, z] = pos, [w, h, d] = size, [u, v] = uv; const sx = 16 / tw, sy = 16 / th; const k = 'e:' + path;
  const f = (a, b, c, dd) => ({ k, uv: [a * sx, b * sy, c * sx, dd * sy], rot: 0, tint, cull: null });
  let top = f(u + d, v, u + d + w, v + d), bot = f(u + d + w, v, u + d + 2 * w, v + d); if (flipTop) [top, bot] = [bot, top];
  const faces = [f(u + 2 * d + w, v + d, u + 2 * d + 2 * w, v + d + h), f(u + d + w, v + d, u + 2 * d + w, v + d + h), f(u + d, v + d, u + d + w, v + d + h), f(u, v + d, u + d, v + d + h), top, bot];
  return { F: [x + off[0], y + off[1], z + off[2]], T: [x + w + off[0], y + h + off[1], z + d + off[2]], rot: null, shade: true, faces };
}
const FACING_RY = { south: 0, west: 90, north: 180, east: 270 };
const BED_RY = { north: 0, east: 90, south: 180, west: 270 };
async function entityShape(n, p) {
  const j = n.replace(/^waxed_/, '');
  const chestMap = { chest: 'normal', trapped_chest: 'trapped', ender_chest: 'ender', copper_chest: 'copper', exposed_copper_chest: 'copper_exposed', weathered_copper_chest: 'copper_weathered', oxidized_copper_chest: 'copper_oxidized' };
  const done = async (els, ry, tints) => { els = (await Promise.all(els)).filter(Boolean); return els.length ? { els, ry, tints: tints || [] } : null; };
  if (chestMap[j]) {
    const t = 'chest/' + chestMap[j];
    if (p.type === 'left' || p.type === 'right') {       // one half of a large chest: the _left / _right skins, 15 px wide, latch on the seam side
      const t2 = t + '_' + p.type, L = p.type === 'left', x = L ? 0 : 1, lk = L ? 0 : 15;   // same layout as the item viewer: the left half's seam is at x=0, the right half's at x=16
      const dbl = await done([ebox(t2, [x, 0, 1], [15, 10, 14], [0, 19], [0, 0, 0], true), ebox(t2, [x, 9, 1], [15, 5, 14], [0, 0], [0, 0, 0], true), ebox(t2, [lk, 8, 15], [1, 4, 1], [0, 0])], FACING_RY[p.facing] ?? 0);
      if (dbl) return dbl;
    }
    return done([ebox(t, [1, 0, 1], [14, 10, 14], [0, 19], [0, 0, 0], true), ebox(t, [1, 9, 1], [14, 5, 14], [0, 0], [0, 0, 0], true), ebox(t, [7, 8, 15], [2, 4, 1], [0, 0])], FACING_RY[p.facing] ?? 0);
  }
  let m = n.match(/^(.*)shulker_box$/);
  if (m) { const c = m[1].slice(0, -1); const t = 'shulker/shulker' + (c ? '_' + c : ''); return done([ebox(t, [0, 0, 0], [16, 8, 16], [0, 28]), ebox(t, [0, 4, 0], [16, 12, 16], [0, 0])], 0); }
  m = n.match(/^(.+)_(wall_)?banner$/);
  if (m && BANNER_COLORS[m[1]]) { const o = [8, 0, 8]; return done([ebox('banner/base', [-1, 0, -1], [2, 42, 2], [44, 0], o), ebox('banner/base', [-10, 42, -1], [20, 2, 2], [0, 42], o), ebox('banner/base', [-10, 2, 1], [20, 40, 1], [0, 0], o, false, 0)], m[2] ? (FACING_RY[p.facing] ?? 0) : (parseInt(p.rotation || '0', 10) * 22.5), [hexRGB(BANNER_COLORS[m[1]])]); }
  const heads = { skeleton_skull: 'skeleton/skeleton', wither_skeleton_skull: 'skeleton/wither_skeleton', creeper_head: 'creeper/creeper', zombie_head: 'zombie/zombie', player_head: 'player/wide/steve' };
  const hm = n.match(/^(.*?)(_wall)?_(head|skull)$/); const hn = hm ? hm[1] + '_' + hm[3] : null;
  const ry = hm && hm[2] ? (FACING_RY[p.facing] ?? 0) : parseInt(p.rotation || '0', 10) * 22.5; const o = [8, 0, 8];
  if (hn && heads[hn]) return done([ebox(heads[hn], [-4, 0, -4], [8, 8, 8], [0, 0], o)], ry);
  if (hn === 'piglin_head') { const t = 'piglin/piglin'; return done([ebox(t, [-5, 0, -4], [10, 8, 8], [0, 0], o), ebox(t, [-2, 1, 4], [4, 4, 1], [31, 1], o), ebox(t, [5, 3, -2], [1, 5, 4], [51, 6], o), ebox(t, [-6, 3, -2], [1, 5, 4], [39, 6], o)], ry); }
  if (hn === 'dragon_head') { const t = 'enderdragon/dragon', o2 = [8, 0, 12]; return done([ebox(t, [-8, 0, -12], [16, 16, 16], [112, 30], o2), ebox(t, [-6, 2, 4], [12, 4, 16], [176, 65], o2), ebox(t, [-6, 6, 4], [12, 5, 16], [176, 44], o2)], ry); }
  if (n === 'conduit') return done([ebox('conduit/base', [5, 5, 5], [6, 6, 6], [0, 0])], 0);
  if (n === 'decorated_pot') {
    const side = 'decorated_pot/decorated_pot_side', base = 'decorated_pot/decorated_pot_base'; const si = await loadTex('e:' + side); if (!si) return null;
    const body = { k: 'e:' + side, uv: [1, 0, 15, 14], rot: 0, tint: -1, cull: null }, lid = { k: 'e:' + base, uv: [0, 6.5, 7, 13.5], rot: 0, tint: -1, cull: null };
    return done([{ F: [1, 0, 1], T: [15, 14, 15], rot: null, shade: true, faces: [body, body, body, body, lid, lid] }, ebox(base, [4, 13, 4], [8, 3, 8], [0, 0]), ebox(base, [5, 15, 5], [6, 1, 6], [0, 5])], 0);
  }
  m = j.match(/^(exposed_|weathered_|oxidized_)?copper_golem_statue$/);
  if (m) {
    const ox = (m[1] || '').slice(0, -1); const t = 'copper_golem/copper_golem' + (ox ? '_' + ox : ''); const o3 = [8, 0, 8];
    return done([ebox(t, [-4, 0, -2], [4, 5, 4], [0, 27], o3), ebox(t, [0, 0, -2], [4, 5, 4], [16, 27], o3), ebox(t, [-7, 1, -2], [3, 10, 4], [36, 16], o3), ebox(t, [-4, 5, -3], [8, 6, 6], [0, 15], o3), ebox(t, [4, 1, -2], [3, 10, 4], [50, 16], o3), ebox(t, [-4, 11, -5], [8, 5, 10], [0, 0], o3), ebox(t, [-1, 12, 5], [2, 4, 2], [56, 0], o3), ebox(t, [-2, 16, -2], [4, 4, 4], [37, 0], o3)], FACING_RY[p.facing] ?? 0);
  }
  return null;
}
function signShape(n, p) {   // signs are drawn by the game from entity models — approximate as plank boards
  const m = n.match(/^(.*?)_(wall_)?(hanging_)?sign$/); if (!m) return null;
  const k = 'b:' + m[1] + '_planks'; const f = { k, uv: null, rot: 0, tint: -1, cull: null }; const faces = [f, f, f, f, f, f];
  const el = (F, T) => ({ F, T, rot: null, shade: true, faces });
  if (m[2]) return { els: [el([0, 4.5, 14], [16, 12.5, 16])], ry: FACING_RY[p.facing] ?? 0, tints: [] };
  return { els: [el([7, 0, 7], [9, 9, 9]), el([0, 8, 7], [16, 16, 9])], ry: parseInt(p.rotation || '0', 10) * 22.5, tints: [] };
}

/* ---- shapes: precompute per-face templates for each distinct block state */
const D2R = Math.PI / 180;
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const FACE_N = { north: [0, 0, -1], east: [1, 0, 0], south: [0, 0, 1], west: [-1, 0, 0], up: [0, 1, 0], down: [0, -1, 0] };
const FACE_I = { north: 0, east: 1, south: 2, west: 3, up: 4, down: 5 };
const NDIR = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 1, 0], [0, -1, 0]];
function corners(F, T) {
  return {
    north: [[T[0], T[1], F[2]], [F[0], T[1], F[2]], [F[0], F[1], F[2]], [T[0], F[1], F[2]]],
    east: [[T[0], T[1], T[2]], [T[0], T[1], F[2]], [T[0], F[1], F[2]], [T[0], F[1], T[2]]],
    south: [[F[0], T[1], T[2]], [T[0], T[1], T[2]], [T[0], F[1], T[2]], [F[0], F[1], T[2]]],
    west: [[F[0], T[1], F[2]], [F[0], T[1], T[2]], [F[0], F[1], T[2]], [F[0], F[1], F[2]]],
    up: [[F[0], T[1], F[2]], [T[0], T[1], F[2]], [T[0], T[1], T[2]], [F[0], T[1], T[2]]],
    down: [[F[0], F[1], T[2]], [T[0], F[1], T[2]], [T[0], F[1], F[2]], [F[0], F[1], F[2]]],
  };
}
function autoUV(face, F, T) {
  switch (face) {
    case 'north': return [16 - T[0], 16 - T[1], 16 - F[0], 16 - F[1]];
    case 'south': return [F[0], 16 - T[1], T[0], 16 - F[1]];
    case 'east': return [16 - T[2], 16 - T[1], 16 - F[2], 16 - F[1]];
    case 'west': return [F[2], 16 - T[1], T[2], 16 - F[1]];
    case 'up': return [F[0], F[2], T[0], T[2]];
    default: return [F[0], 16 - T[2], T[0], 16 - F[2]];
  }
}
/** parts: [{els, rx, ry}], tints: [[r,g,b]|null], → face templates in block space (0..1) */
function makeTemplates(parts, tints, name, props) {
  const out = [];
  for (const part of parts) {
    const { els, rx = 0, ry = 0 } = part;
    els.forEach((e, ei) => {
      const F = e.F, T = e.T, cs = corners(F, T);
      FACES.forEach((fn, fi) => {
        const f = e.faces[fi]; if (!f) return;
        const uvIn = f.uv || autoUV(fn, F, T); const rotUV = (f.rot || 0) / 90;
        const uvc = [[uvIn[0], uvIn[1]], [uvIn[2], uvIn[1]], [uvIn[2], uvIn[3]], [uvIn[0], uvIn[3]]];
        const off = ei * 0.02, nrm = FACE_N[fn];
        const pts = cs[fn].map((c) => {
          const v = new THREE.Vector3(c[0] + nrm[0] * off, c[1] + nrm[1] * off, c[2] + nrm[2] * off);
          if (e.rot) {
            const o = V3(e.rot.origin); v.sub(o).applyAxisAngle(AX[e.rot.axis], e.rot.angle * D2R);
            if (e.rot.rescale) { const s = 1 / Math.cos(e.rot.angle * D2R); if (e.rot.axis !== 'x') v.x *= s; if (e.rot.axis !== 'y') v.y *= s; if (e.rot.axis !== 'z') v.z *= s; }
            v.add(o);
          }
          v.subScalar(8);
          if (rx) v.applyAxisAngle(AX.x, -rx * D2R);
          if (ry) v.applyAxisAngle(AX.y, -ry * D2R);
          v.addScalar(8);
          return v.multiplyScalar(1 / 16);
        });
        const n = new THREE.Vector3().subVectors(pts[3], pts[0]).cross(new THREE.Vector3().subVectors(pts[1], pts[0]));
        if (n.lengthSq() < 1e-12) return; n.normalize();
        const sh = e.shade ? n.x * n.x * 0.6 + n.y * n.y * (n.y > 0 ? 1 : 0.5) + n.z * n.z * 0.8 : 1;
        const tc = f.tint >= 0 ? (tints[f.tint] || fallbackTint(f.k, props)) : [1, 1, 1];
        let cull = -1;
        if (f.cull && FACE_N[f.cull]) {
          const cv = V3(FACE_N[f.cull]); if (rx) cv.applyAxisAngle(AX.x, -rx * D2R); if (ry) cv.applyAxisAngle(AX.y, -ry * D2R);
          let best = -1, bd = 0.5; NDIR.forEach((d, i) => { const dd = cv.x * d[0] + cv.y * d[1] + cv.z * d[2]; if (dd > bd) { bd = dd; best = i; } }); cull = best;
        }
        const pos = new Float32Array(12), uv = new Float32Array(8);
        pts.forEach((p, i) => { pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; const u = uvc[(i - rotUV + 8) % 4]; uv[i * 2] = u[0] / 16; uv[i * 2 + 1] = 1 - u[1] / 16; });
        out.push({ k: f.k, p: pos, uv, c: [Math.min(255, sh * tc[0] * 255), Math.min(255, sh * tc[1] * 255), Math.min(255, sh * tc[2] * 255)], cull, up: fn === 'up' && !part.ry });
      });
    });
  }
  return out;
}
const NO_MODEL = new Set(['air', 'cave_air', 'void_air', 'light', 'barrier', 'structure_void', 'moving_piston', 'nether_portal', 'end_portal', 'end_gateway']);
const WATER_PLANTS = new Set(['kelp', 'kelp_plant', 'seagrass', 'tall_seagrass']);
const shapeCache = new Map();
function buildShape(name, props) {
  const key = name + '|' + JSON.stringify(props);
  if (!shapeCache.has(key)) shapeCache.set(key, (async () => {
    const sh = { name, props, tpl: [], vis: false, opaque: false, full: false, fluid: null, water: false, swatch: null, missing: false, fullKeys: null };
    if (NO_MODEL.has(name)) return sh;
    if (name === 'bubble_column') { sh.fluid = 'water'; sh.vis = true; sh.water = true; sh.swatch = 'b:water_still'; return sh; }       // water with bubbles (drawn as water + rising bubbles)
    if (name === 'water' || name === 'lava') { sh.fluid = name; sh.vis = true; sh.water = name === 'water'; sh.swatch = name === 'water' ? 'b:water_still' : 'b:lava_still'; return sh; }
    if (props.waterlogged === 'true' || WATER_PLANTS.has(name)) sh.water = true;
    let parts = null, tints = [];
    const ent = (await entityShape(name, props)) || signShape(name, props);
    if (ent) { parts = [{ els: ent.els, rx: 0, ry: ent.ry }]; tints = ent.tints; }
    else {
      const bp = await blockParts(name, props);
      if (bp === null) { sh.missing = true; return sh; }
      parts = [];
      for (const bpt of bp) { const els = await modelEls(bpt.model); if (els) parts.push({ els, rx: bpt.x, ry: bpt.y }); }
      if (!parts.length) {   // beds etc.: use the item definition's own models (head / foot halves)
        const d = await fj(`item_definitions/${name}.json`);
        if (d) {
          const mods = modelsOf(d.model);
          const want = name.endsWith('_bed') ? (props.part === 'head' ? '_head' : '_foot') : null;
          for (const mdl of mods) { if (want && !sn(mdl.model).endsWith(want)) continue; const els = await modelEls(mdl.model); if (els) parts.push({ els, rx: 0, ry: want ? (BED_RY[props.facing] ?? 0) : 0 }); }
        }
      }
      tints = await tintsFor(name);
    }
    if (!parts || !parts.length) { sh.missing = !sh.water; sh.vis = sh.water; return sh; }
    sh.tpl = makeTemplates(parts, tints, name, props);
    sh.vis = sh.tpl.length > 0 || sh.water;
    const up = sh.tpl.find((t) => t.up) || sh.tpl[0]; sh.swatch = up ? up.k : null;
    // full opaque cube? (checked against texture alpha once textures are loaded)
    for (const part of parts) for (const e of part.els) {
      if (!e.rot && e.F.every((v) => v <= 0.01) && e.T.every((v) => v >= 15.99) && e.faces.every(Boolean)) { sh.full = true; sh.fullKeys = e.faces.map((f) => f.k); break; }
    }
    return sh;
  })());
  return shapeCache.get(key);
}

/* ===================================================================================
   4. Mesher — one bucket per texture, faces culled by each element's cullface
   =================================================================================== */
class FB { constructor(Type, n) { this.a = new Type(n); this.n = 0; } push(v) { if (this.n >= this.a.length) { const b = new this.a.constructor(this.a.length * 2); b.set(this.a); this.a = b; } this.a[this.n++] = v; } done() { return this.a.subarray(0, this.n); } }
function fluidTemplates(kind, h) {
  const F = [0, 0, 0], T = [16, h, 16]; const cs = corners(F, T); const k = kind === 'water' ? 'b:water_still' : 'b:lava_still';
  const col = kind === 'water' ? hexRGB('#3f76e4') : [1, 1, 1];
  return FACES.map((fn, fi) => {
    const uvIn = autoUV(fn, F, T); const uvc = [[uvIn[0], uvIn[1]], [uvIn[2], uvIn[1]], [uvIn[2], uvIn[3]], [uvIn[0], uvIn[3]]];
    const pos = new Float32Array(12), uv = new Float32Array(8);
    cs[fn].forEach((c, i) => { pos[i * 3] = c[0] / 16; pos[i * 3 + 1] = c[1] / 16; pos[i * 3 + 2] = c[2] / 16; uv[i * 2] = uvc[i][0] / 16; uv[i * 2 + 1] = 1 - uvc[i][1] / 16; });
    const n = FACE_N[fn]; const sh = n[0] * n[0] * 0.6 + n[1] * n[1] * (n[1] > 0 ? 1 : 0.5) + n[2] * n[2] * 0.8;
    return { k, p: pos, uv, c: col.map((v) => Math.min(255, v * sh * 255)), cull: fi };
  });
}
const WATER_RGB = hexRGB('#3f76e4');
const FLUID = { water: { 16: fluidTemplates('water', 16), 14: fluidTemplates('water', 14) }, lava: { 16: fluidTemplates('lava', 16), 14: fluidTemplates('lava', 16) } };

async function buildGeometry(model, shapes, hiddenNames, lo, hi, tick, anim) {
  const { sx, sy, sz, data, palette } = model; const P = palette.length; const layer = sx * sz;
  const vis = new Uint8Array(P), opq = new Uint8Array(P), wat = new Uint8Array(P), lav = new Uint8Array(P);
  for (let i = 0; i < P; i++) {
    const s = shapes[i]; const hid = hiddenNames.has(palette[i].n);
    vis[i] = s.vis && !hid ? 1 : 0; opq[i] = vis[i] && s.opaque ? 1 : 0; wat[i] = vis[i] && s.water ? 1 : 0; lav[i] = vis[i] && s.fluid === 'lava' ? 1 : 0;
  }
  // liquids: kind per palette entry (1 water, 2 lava) and surface height from the block's level (0 = source)
  const kindP = new Uint8Array(P), hP = new Float32Array(P);
  for (let i = 0; i < P; i++) {
    const s = shapes[i]; if (!vis[i]) continue;
    const kd = s.fluid === 'lava' ? 2 : (s.fluid === 'water' || wat[i] ? 1 : 0); kindP[i] = kd;
    if (kd) { const lv = s.fluid ? (parseInt(palette[i].p.level, 10) || 0) : 0; hP[i] = lv >= 8 ? 1 : (8 - lv) / 9; }
  }
  const cornerH = (x, y, z, cx, cz, kd) => {       // the game's rule: a weighted mean of the four cells around a corner
    let sum = 0, w = 0;
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
      const nx = x + cx - 1 + a, nz = z + cz - 1 + b;
      if (nx < 0 || nz < 0 || nx >= sx || nz >= sz) { w += 1; continue; }
      const ni = (y * sz + nz) * sx + nx, q = data[ni];
      if (kindP[q] === kd) {
        if (y + 1 <= hi && kindP[data[ni + layer]] === kd) return 1;
        const wt = hP[q] >= 0.8 ? 10 : 1; sum += hP[q] * wt; w += wt;
      } else if (!opq[q]) w += 1;
    }
    return w ? sum / w : 0;
  };
  // bubble columns: water sources above soul sand (bubbles rise) or magma blocks (they sink), and the columns the game already stored
  const bubbles = [];
  {
    const up = new Uint8Array(P), dn = new Uint8Array(P), src = new Uint8Array(P), col = new Uint8Array(P);
    let any = false;
    for (let i = 0; i < P; i++) {
      const n = palette[i].n, s = shapes[i];
      if (n === 'soul_sand') up[i] = 1; else if (n === 'magma_block') dn[i] = 1;
      if (n === 'bubble_column') { col[i] = palette[i].p.drag === 'true' ? 2 : 1; any = true; }
      if (vis[i] && n === 'water' && !(parseInt(palette[i].p.level, 10) > 0)) src[i] = 1;
      if (up[i] || dn[i]) any = true;
    }
    if (any) {
      const dir = new Uint8Array(data.length);               // 0 none, 1 rises, 2 sinks
      for (let y = 0; y < sy; y++) for (let z = 0; z < sz; z++) { let i = (y * sz + z) * sx; for (let x = 0; x < sx; x++, i++) {
        const q = data[i]; if (!vis[q]) continue;
        let d = col[q];
        if (!d && src[q] && y > 0) { const b = data[i - layer]; d = up[b] ? 1 : dn[b] ? 2 : (dir[i - layer] && (src[b] || col[b])) ? dir[i - layer] : 0; }
        if (d) { dir[i] = d; if (y >= lo && y <= hi) bubbles.push(x, y, z, d); }
      } }
    }
  }
  // animation: number every visible cell in build order (bottom layer first, then row by row)
  let seqArr = null, cellOrder = null, counter = 0;
  if (anim) {
    seqArr = new Uint32Array(data.length);
    for (let y = lo; y <= hi; y++) for (let z = 0; z < sz; z++) { let i = (y * sz + z) * sx; for (let x = 0; x < sx; x++, i++) if (vis[data[i]]) seqArr[i] = ++counter; }
    cellOrder = new Uint32Array(counter);
    for (let i = 0; i < seqArr.length; i++) if (seqArr[i]) cellOrder[seqArr[i] - 1] = i;
  }
  const buckets = new Map();
  const emit = (t, x, y, z, sq) => {
    let b = buckets.get(t.k);
    if (!b) { b = { pos: new FB(Float32Array, 1 << 12), uv: new FB(Float32Array, 1 << 11), col: new FB(Uint8Array, 1 << 12), seq: new FB(Uint32Array, 1 << 10), nq: 0 }; buckets.set(t.k, b); }
    const p = t.p; for (let i = 0; i < 12; i += 3) { b.pos.push(p[i] + x); b.pos.push(p[i + 1] + y); b.pos.push(p[i + 2] + z); }
    for (let i = 0; i < 8; i++) b.uv.push(t.uv[i]);
    for (let i = 0; i < 4; i++) { b.col.push(t.c[0]); b.col.push(t.c[1]); b.col.push(t.c[2]); }
    b.nq++; if (anim) b.seq.push(sq);
  };
  let quads = 0;
  for (let y = lo; y <= hi; y++) {
    if ((y & 3) === 0) { const ok = await tick((y - lo) / (hi - lo + 1)); if (ok === false) return null; }
    for (let z = 0; z < sz; z++) {
      let i = (y * sz + z) * sx;
      for (let x = 0; x < sx; x++, i++) {
        const pi = data[i]; if (!vis[pi]) continue;
        const s = shapes[pi]; const cur = anim ? seqArr[i] : 0;
        for (const t of s.tpl) {
          if (t.cull >= 0) {
            const d = NDIR[t.cull]; const nx = x + d[0], ny = y + d[1], nz = z + d[2];
            if (nx >= 0 && ny >= lo && nz >= 0 && nx < sx && ny <= hi && nz < sz) {
              const ni = (ny * sz + nz) * sx + nx; const q = data[ni];
              if ((opq[q] || (s.full && shapes[q].name === s.name && vis[q])) && (!anim || seqArr[ni] < cur)) continue;
            }
          }
          emit(t, x, y, z, cur); quads++;
        }
        const fk = kindP[pi];
        if (fk) {
          const full = ((y + 1 <= hi) && kindP[data[i + layer]] === fk);       // liquid above: a full column
          const hs = [0, 0, 0, 0];                                              // corner heights NW, NE, SE, SW (blocks)
          for (let c = 0; c < 4; c++) hs[c] = full ? 1 : cornerH(x, y, z, c === 1 || c === 2 ? 1 : 0, c >= 2 ? 1 : 0, fk);
          const gx = (hs[1] + hs[2] - hs[0] - hs[3]) / 2, gz = (hs[3] + hs[2] - hs[0] - hs[1]) / 2, gl = Math.hypot(gx, gz);
          const kS = fk === 1 ? 'b:water_still' : 'b:lava_still', kF = fk === 1 ? 'b:water_flow' : 'b:lava_flow', col = fk === 1 ? WATER_RGB : [1, 1, 1];
          const skip = (dx, dy, dz) => {                                         // hidden by an opaque block or by the same liquid next to it
            const nx = x + dx, ny = y + dy, nz = z + dz;
            if (nx < 0 || ny < lo || nz < 0 || nx >= sx || ny > hi || nz >= sz) return false;
            const ni = (ny * sz + nz) * sx + nx, q = data[ni];
            return (opq[q] || kindP[q] === fk) && (!anim || seqArr[ni] < cur);
          };
          const mk = (k, P, uvs, sh) => { const p = new Float32Array(12), uv = new Float32Array(8); for (let v = 0; v < 4; v++) { p[v * 3] = P[v][0]; p[v * 3 + 1] = P[v][1]; p[v * 3 + 2] = P[v][2]; uv[v * 2] = uvs[v][0] / 16; uv[v * 2 + 1] = 1 - uvs[v][1] / 16; } return { k, p, uv, c: col.map((v) => Math.min(255, v * sh * 255)) }; };
          if (!skip(0, 1, 0)) {
            let uvs, k = kS;
            if (gl > 1e-4) {                                                      // sloped: the flow texture, turned downhill
              k = kF; const dx = -gx / gl, dz = -gz / gl, rx = dz, rz = -dx;
              uvs = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(([ox, oz]) => [8 + 8 * (ox * rx + oz * rz), 8 + 8 * (ox * dx + oz * dz)]);
            } else uvs = [[0, 0], [16, 0], [16, 16], [0, 16]];
            emit(mk(k, [[0, hs[0], 0], [1, hs[1], 0], [1, hs[2], 1], [0, hs[3], 1]], uvs, 1), x, y, z, cur); quads++;
          }
          if (!skip(0, -1, 0)) { emit(mk(kF, [[0, 0, 1], [1, 0, 1], [1, 0, 0], [0, 0, 0]], [[0, 0], [8, 0], [8, 8], [0, 8]], 0.5), x, y, z, cur); quads++; }
          // walls towards anything that is not the same liquid or an opaque block
          for (let d = 0; d < 4; d++) {
            const dd = NDIR[d]; if (skip(dd[0], 0, dd[2])) continue;
            let P, h1, h2;
            if (d === 0) { P = [[1, hs[1], 0], [0, hs[0], 0], [0, 0, 0], [1, 0, 0]]; h1 = hs[1]; h2 = hs[0]; }
            else if (d === 1) { P = [[1, hs[2], 1], [1, hs[1], 0], [1, 0, 0], [1, 0, 1]]; h1 = hs[2]; h2 = hs[1]; }
            else if (d === 2) { P = [[0, hs[3], 1], [1, hs[2], 1], [1, 0, 1], [0, 0, 1]]; h1 = hs[3]; h2 = hs[2]; }
            else { P = [[0, hs[0], 0], [0, hs[3], 1], [0, 0, 1], [0, 0, 0]]; h1 = hs[0]; h2 = hs[3]; }
            const hm = Math.max(h1, h2, 0.01);
            emit(mk(kF, P, [[0, (hm - h1) * 8], [8, (hm - h2) * 8], [8, hm * 8], [0, hm * 8]], d % 2 ? 0.6 : 0.8), x, y, z, cur); quads++;
          }
        }
      }
    }
  }
  return { buckets, quads, vis, total: counter, cellOrder, bubbles };
}

/* ===================================================================================
   6. Scene
   =================================================================================== */
const stage = $('#sv-stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, logarithmicDepthBuffer: true, preserveDrawingBuffer: false });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
stage.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 5000);
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.08; controls.screenSpacePanning = true;
// smooth zoom: the wheel sets a target distance and every frame eases the camera toward it
let zoomT = null;
renderer.domElement.addEventListener('wheel', (e) => {
  e.preventDefault(); e.stopImmediatePropagation();
  const dy = Math.max(-300, Math.min(300, e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1)));
  const cur = camera.position.distanceTo(controls.target);
  if (zoomT === null) zoomT = cur;
  zoomT = Math.min(controls.maxDistance, Math.max(controls.minDistance, zoomT * Math.exp(dy * 0.0013)));
}, { passive: false, capture: true });
function stepZoom(dt) {
  if (zoomT === null) return;
  const cur = camera.position.distanceTo(controls.target);
  let nd = cur + (zoomT - cur) * (1 - Math.exp(-dt * 9));
  if (Math.abs(zoomT - cur) < cur * 0.0008) { nd = zoomT; zoomT = null; }
  camera.position.sub(controls.target).setLength(nd).add(controls.target);
}
const world = new THREE.Group(); scene.add(world);
let helpers = new THREE.Group(); scene.add(helpers);
const sel = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)), new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, opacity: 0.9 }));
sel.visible = false; sel.renderOrder = 10; scene.add(sel);

let M = null;                 // current model
let shapes = [];              // render shape per palette entry
let texInfos = new Map();
const hidden = new Set();
let visArr = null;
let animMode = false, animPlaying = false, animN = 0, animInfo = null;
let layerMin = 0, layerMax = 0;
let showTrans = true;
let gridHelper = null, boxHelper = null;

function resize() { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(stage); resize();

const keys = new Set();
addEventListener('keydown', (e) => { if (Hub.current() !== 'schem' || $('#v-schem').hidden || /input|select|textarea/i.test(e.target.tagName)) return; keys.add(e.code); });
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  if (Hub.current() !== 'schem') { clock.getDelta(); return; }
  const dt = Math.min(clock.getDelta(), 0.1);
  if (M && keys.size) {
    const sc = Math.max(M.sx, M.sy, M.sz) * (keys.has('ShiftLeft') ? 1.2 : 0.4) * dt;
    const f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; if (f.lengthSq() < 1e-6) f.set(0, 0, -1); f.normalize();
    const r = new THREE.Vector3().crossVectors(f, camera.up).normalize(); const mv = new THREE.Vector3();
    if (keys.has('KeyW')) mv.addScaledVector(f, sc); if (keys.has('KeyS')) mv.addScaledVector(f, -sc);
    if (keys.has('KeyD')) mv.addScaledVector(r, sc); if (keys.has('KeyA')) mv.addScaledVector(r, -sc);
    if (keys.has('KeyE')) mv.y += sc; if (keys.has('KeyQ')) mv.y -= sc;
    camera.position.add(mv); controls.target.add(mv);
  }
  animStep(dt);
  stepZoom(dt);
  if (bubbleMesh) { bubbleMesh.material.uniforms.uT.value = performance.now() / 1000; bubbleMesh.material.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)); }
  controls.autoRotate = $('#sv-tRotate').checked; controls.autoRotateSpeed = 1.2;
  controls.update();
  renderer.render(scene, camera);
}
frame();

/* ---- UI helpers */
let busyTimer = 0;
function busy(msg, frac) {
  const b = $('#sv-busy'); b.style.display = 'grid'; $('#sv-busyMsg').textContent = msg; $('#sv-bar i').style.width = Math.round((frac || 0) * 100) + '%';
}
function idle() { $('#sv-busy').style.display = 'none'; }
function toast(msg, kind) { const t = $('#sv-toast'); t.textContent = msg; t.className = 'show' + (kind ? ' ' + kind : ''); clearTimeout(busyTimer); busyTimer = setTimeout(() => (t.className = ''), 6000); }
const nextFrame = () => new Promise((r) => setTimeout(r, 0));
const pretty = (n) => n.split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
const fmtN = (n) => n.toLocaleString('en-US');

/* ---- load pipeline */
async function loadModel(model, label) {
  exitAnim(true);
  M = model;
  busy('Resolving blocks…', 0.02); await nextFrame();
  busy('Reading block models…', 0.05);
  shapes = await Promise.all(model.palette.map((e) => buildShape(e.n, e.p)));
  busy('Loading textures…', 0.2);
  const keys = new Set(['b:water_still', 'b:lava_still', 'b:water_flow', 'b:lava_flow']);
  shapes.forEach((sh) => sh.tpl.forEach((t) => keys.add(t.k)));
  const infos = new Map(); await Promise.all([...keys].map(async (k) => infos.set(k, await loadTex(k))));
  texInfos = infos;
  shapes.forEach((sh) => { sh.opaque = !!(sh.full && sh.fullKeys.every((k) => infos.get(k) && infos.get(k).opaque)); });
  const missing = [...new Set(shapes.filter((sh) => sh.missing && !isAirName(sh.name)).map((sh) => sh.name))];
  if (missing.length) toast(`${missing.length} block type(s) have no model in the repo and are skipped: ${missing.slice(0, 6).join(', ')}${missing.length > 6 ? '…' : ''}`);
  const lostTex = [...keys].filter((k) => !infos.get(k)).length;
  if (lostTex && lostTex === keys.size) toast('Textures could not be loaded — check your connection.');

  // counts per palette entry
  const counts = new Float64Array(model.palette.length);
  for (let i = 0; i < model.data.length; i++) counts[model.data[i]]++;
  model.counts = counts;
  let solid = 0; model.palette.forEach((e, i) => { if (!isAirName(e.n)) solid += counts[i]; });
  model.solid = solid;

  hidden.clear();
  setupLayers();
  await rebuild();
  M.ready = true;
  fitCamera();
  populateInfo(label);
  populateBlocks();
  $('#sv-drop').classList.add('hidden');
  ['#sv-infoSec', '#sv-viewDock', '#sv-layerDock', '#sv-animDock', '#sv-blocksSec'].forEach((s) => ($(s).hidden = false));
  idle();
}

/* ---- build animation: blocks appear one by one, bottom layer first (air is skipped) */
const animSel = new THREE.LineSegments(sel.geometry, new THREE.LineBasicMaterial({ color: 0x6ee7a8, depthTest: false, transparent: true, opacity: 0.95 }));
animSel.visible = false; animSel.renderOrder = 11; scene.add(animSel);
function upperBound(a, v) { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] <= v) lo = m + 1; else hi = m; } return lo; }
function applyAnimRange() {
  if (!animInfo) return; const n = Math.floor(animN);
  for (const m of meshes) { const sq = m.userData.seq; if (sq) m.geometry.setDrawRange(0, upperBound(sq, n) * 6); }
  if (n > 0 && n < animInfo.total) {
    const c = animInfo.cellOrder[n - 1]; const x = c % M.sx, z = Math.floor(c / M.sx) % M.sz, y = Math.floor(c / (M.sx * M.sz));
    animSel.position.set(x + 0.5, y + 0.5, z + 0.5); animSel.visible = true;
  } else animSel.visible = false;
  $('#sv-animSl').value = Math.round((animN / animInfo.total) * 1000);
  $('#sv-animVal').textContent = `${fmtN(n)} / ${fmtN(animInfo.total)}`;
}
function animUI() {
  const b = $('#sv-animBtn'); const done = animInfo && animN >= animInfo.total;
  b.textContent = !animMode ? '▶ Build animation' : animPlaying ? '❚❚ Pause' : done ? '↻ Replay' : '▶ Resume';
  $('#sv-animStop').hidden = !animMode; $('#sv-animCtl').hidden = !animMode;
}
function animStep(dt) {
  if (!animMode || !animPlaying || !animInfo) return;
  const rate = +$('#sv-animDur').value || 20; animN = Math.min(animInfo.total, animN + rate * dt);
  applyAnimRange();
  if (animN >= animInfo.total) { animPlaying = false; animUI(); }
}
async function startAnim() {
  if (!M || !M.ready) return;
  animMode = true; animN = 0; animPlaying = false; hideTip();
  busy('Preparing animation…', 0.1); await nextFrame();
  await rebuild(false); idle();
  if (!animMode) return;
  animN = 0; applyAnimRange(); animPlaying = true; animUI();
}
function exitAnim(skipRebuild) {
  if (!animMode) return;
  animMode = false; animPlaying = false; animInfo = null; animSel.visible = false; animUI();
  if (!skipRebuild && M) rebuild(true);
}
function onAnimBtn() {
  if (!animMode) return startAnim();
  if (animPlaying) { animPlaying = false; } else { if (animInfo && animN >= animInfo.total) animN = 0; animPlaying = true; }
  animUI();
}

let meshes = [];
let rbToken = 0;
async function rebuild(silent) {
  const my = ++rbToken;
  const res = await buildGeometry(M, shapes, hidden, layerMin, layerMax, async (f) => { if (!silent) busy('Building mesh…', 0.4 + 0.6 * f); await nextFrame(); return my === rbToken; }, animMode);
  if (!res || my !== rbToken) return;
  for (const m of meshes) { world.remove(m); m.geometry.dispose(); m.material.dispose(); }
  meshes = [];
  for (const [k, b] of res.buckets) {
    const info = texInfos.get(k); if (!info || !b.nq) continue;
    const idx = new Uint32Array(b.nq * 6);
    for (let q = 0, v = 0, o = 0; q < b.nq; q++, v += 4, o += 6) { idx[o] = v; idx[o + 1] = v + 3; idx[o + 2] = v + 2; idx[o + 3] = v; idx[o + 4] = v + 2; idx[o + 5] = v + 1; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(b.pos.done(), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(b.uv.done(), 2));
    g.setAttribute('color', new THREE.BufferAttribute(b.col.done(), 3, true));
    g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
    const isWater = k === 'b:water_still' || k === 'b:water_flow', trans = info.partial || isWater;
    const mat = new THREE.MeshBasicMaterial({ map: info.t, vertexColors: true, alphaTest: trans ? 0.01 : 0.5, transparent: trans, depthWrite: !trans, opacity: isWater ? 0.72 : 1 });
    const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.userData.trans = trans; if (trans) mesh.renderOrder = 2; mesh.visible = !trans || showTrans;
    mesh.userData.seq = animMode ? b.seq.done() : null;
    world.add(mesh); meshes.push(mesh);
  }
  if (bubbleMesh) { world.remove(bubbleMesh); bubbleMesh.geometry.dispose(); bubbleMesh.material.dispose(); bubbleMesh = null; }
  if (res.bubbles && res.bubbles.length) bubbleMesh = await makeBubbles(res.bubbles);
  if (bubbleMesh) { bubbleMesh.visible = showTrans; world.add(bubbleMesh); }
  visArr = res.vis; M.quads = res.quads; animInfo = animMode ? { total: res.total, cellOrder: res.cellOrder } : null;
  if (animMode) applyAnimRange();
  const q = $('#sv-statQuads'); if (q) q.textContent = fmtN(res.quads);
}

/* ---- bubble columns: small bubbles drift through the water (up over soul sand, down over magma) */
let bubbleMesh = null, bubbleTex = null;
async function makeBubbles(list) {
  if (!bubbleTex) { const im = await loadImg('textures/particle/bubble.png'); if (!im) return null; bubbleTex = new THREE.Texture(im); bubbleTex.magFilter = bubbleTex.minFilter = THREE.NearestFilter; bubbleTex.needsUpdate = true; }
  const PER = 5, n = list.length / 4 * PER, pos = new Float32Array(n * 3), ph = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let k = 0;
  for (let c = 0; c < list.length; c += 4) for (let j = 0; j < PER; j++, k++) {
    const r = (a) => { const v = Math.sin((list[c] * 73856093 ^ list[c + 1] * 19349663 ^ list[c + 2] * 83492791) + j * 12.9898 + a * 78.233) * 43758.5453; return v - Math.floor(v); };
    pos[k * 3] = list[c] + 0.15 + r(1) * 0.7; pos[k * 3 + 1] = list[c + 1]; pos[k * 3 + 2] = list[c + 2] + 0.15 + r(2) * 0.7;
    ph[k * 3] = r(3); ph[k * 3 + 1] = 0.6 + r(4) * 0.8; ph[k * 3 + 2] = list[c + 3] === 2 ? -1 : 1;
    const g = list[c + 3] === 2 ? 0.55 : 1; col[k * 3] = g; col[k * 3 + 1] = g; col[k * 3 + 2] = g;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uTex: { value: bubbleTex }, uScale: { value: 600 } }, transparent: true, depthWrite: false,
    vertexShader: 'attribute vec3 aPh; attribute vec3 aCol; uniform float uT; uniform float uScale; varying vec3 vC; void main(){ float f = fract(uT * 0.45 * aPh.y + aPh.x); float y = aPh.z > 0.0 ? f : 1.0 - f; vec3 p = position + vec3(sin(uT * 2.0 + aPh.x * 20.0) * 0.06, y * 0.9, cos(uT * 1.7 + aPh.x * 15.0) * 0.06); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = 0.1 * uScale / max(0.1, -mv.z); vC = aCol * (0.5 + 0.5 * sin(f * 3.14159)); }',
    fragmentShader: 'uniform sampler2D uTex; varying vec3 vC; void main(){ vec4 t = texture2D(uTex, gl_PointCoord); if (t.a < 0.1) discard; gl_FragColor = vec4(t.rgb * vC + 0.15, t.a * 0.9); }'
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 3; return pts;
}
function fitCamera() {
  zoomT = null;
  const { sx, sy, sz } = M; const c = new THREE.Vector3(sx / 2, sy / 2, sz / 2); const r = Math.max(sx, sy, sz);
  controls.target.copy(c);
  camera.position.set(c.x + r * 0.95, c.y + r * 0.7, c.z + r * 1.15);
  camera.near = 0.05; camera.far = Math.max(2000, r * 40); camera.updateProjectionMatrix();
  controls.maxDistance = r * 12; controls.minDistance = 0.5;
  controls.update();
  rebuildHelpers();
}
function rebuildHelpers() {
  helpers.clear(); gridHelper = boxHelper = null;
  const { sx, sy, sz } = M; const r = Math.max(sx, sz);
  const size = Math.ceil(r * 1.6 / 2) * 2;
  gridHelper = new THREE.GridHelper(size, size, 0xffffff, 0xffffff);
  gridHelper.material.transparent = true; gridHelper.material.opacity = 0.14; gridHelper.position.set(sx / 2, -0.01, sz / 2);
  boxHelper = new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(sx, sy, sz)), 0x6ee7a8);
  helpers.add(gridHelper, boxHelper);
  gridHelper.visible = $('#sv-tGrid').checked; boxHelper.visible = $('#sv-tBox').checked;
}

function setupLayers() {
  const top = $('#sv-topSl'), bot = $('#sv-botSl'); const max = M.sy - 1;
  top.max = bot.max = max; top.value = max; bot.value = 0; applyLayers();
}
function applyLayers() {
  const top = $('#sv-topSl'), bot = $('#sv-botSl');
  let t = +top.value, b = +bot.value; if (b > t) { if (document.activeElement === bot) { t = b; top.value = t; } else { b = t; bot.value = b; } }
  layerMin = b; layerMax = t;
  $('#sv-topVal').textContent = 'y ' + t; $('#sv-botVal').textContent = 'y ' + b;
  if (M && M.ready) { exitAnim(true); clearTimeout(layTimer); layTimer = setTimeout(() => { rebuild(true); if (window.__embedPost) window.__embedPost(); }, 90); }
}
let layTimer = 0;

function populateInfo() {
  const rows = [['Format', M.fmt], ['Size', `${M.sx} × ${M.sy} × ${M.sz}`], ['Blocks', fmtN(M.solid)]];
  const names = new Set(M.palette.filter((e, i) => M.counts[i] > 0 && !isAirName(e.n)).map((e) => e.n));
  rows.push(['Block types', names.size]);
  rows.push(['Faces drawn', fmtN(M.quads)]);
  if (M.meta.name) rows.push(['Name', M.meta.name]);
  if (M.meta.author) rows.push(['Author', M.meta.author]);
  if (M.meta.regions) rows.push(['Regions', M.meta.regions]);
  if (M.meta.dataVersion) rows.push(['Data version', M.meta.dataVersion]);
  const host = $('#sv-info');
  host.replaceChildren();
  for (const [key, value] of rows) {
    const label = document.createElement('span');
    label.textContent = String(key);
    const content = document.createElement('span');
    content.textContent = String(value);
    if (key === 'Faces drawn') content.id = 'sv-statQuads';
    host.append(label, content);
  }
  if (window.__embedPost) window.__embedPost(rows);
}

function populateBlocks() {
  const byName = new Map();
  M.palette.forEach((e, i) => { if (isAirName(e.n) || !M.counts[i]) return; const o = byName.get(e.n) || { n: e.n, c: 0, i }; o.c += M.counts[i]; if (M.counts[i] > M.counts[o.i]) o.i = i; byName.set(e.n, o); });
  const list = [...byName.values()].sort((a, b) => b.c - a.c);
  M.blockList = list;
  $('#sv-blkTotal').textContent = `· ${list.length} types`;
  renderBlockList();
}
function renderBlockList() {
  const q = $('#sv-blkSearch').value.trim().toLowerCase().replace(/\s+/g, '_');
  const host = $('#sv-blockList'); host.innerHTML = '';
  for (const b of M.blockList) {
    if (q && !b.n.includes(q)) continue;
    const row = document.createElement('div'); row.className = 'sblk' + (hidden.has(b.n) ? ' off' : '');
    const cv = document.createElement('canvas'); cv.width = cv.height = 16;
    const info = shapes[b.i].swatch ? texInfos.get(shapes[b.i].swatch) : null;
    if (info) { const cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false; cx.drawImage(info.img, 0, 0, info.fw, info.fh, 0, 0, 16, 16); }
    const nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = pretty(b.n); nm.title = b.n;
    const ct = document.createElement('div'); ct.className = 'ct'; ct.textContent = fmtN(b.c);
    const vw = document.createElement('button'); vw.className = 'vw'; vw.type = 'button'; vw.title = 'View in Item viewer'; vw.textContent = '↗';
    vw.onclick = (ev) => {
      ev.stopPropagation();
      const it = itemsFor(b.n, M.palette[b.i].p)[0];
      const id = it && MC.byKey.has(it.id) ? it.id : (MC.byKey.has(b.n) ? b.n : null);
      if (id) Hub.show('items', id); else toast('No item entry for ' + pretty(b.n));
    };
    row.append(cv, nm, ct, vw);
    row.onclick = (e) => {
      if (e.shiftKey) { hidden.clear(); for (const o of M.blockList) if (o.n !== b.n) hidden.add(o.n); }
      else if (hidden.has(b.n)) hidden.delete(b.n); else hidden.add(b.n);
      renderBlockList(); scheduleRebuild();
    };
    host.appendChild(row);
  }
}
let rbTimer = 0;
function scheduleRebuild() { exitAnim(true); clearTimeout(rbTimer); rbTimer = setTimeout(async () => { await rebuild(true); }, 120); }

/* ---- picking (voxel DDA, so it works with the merged mesh) */
const ray = new THREE.Raycaster();
function pick(ev) {
  if (!M || animMode) return null;
  const r = renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), camera);
  const o = ray.ray.origin, d = ray.ray.direction; const dim = [M.sx, M.sy, M.sz]; const oo = [o.x, o.y, o.z], dd = [d.x, d.y, d.z];
  let t0 = 0, t1 = 1e9;
  for (let a = 0; a < 3; a++) {
    if (Math.abs(dd[a]) < 1e-9) { if (oo[a] < 0 || oo[a] > dim[a]) return null; continue; }
    let ta = (0 - oo[a]) / dd[a], tb = (dim[a] - oo[a]) / dd[a]; if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) return null;
  }
  const t = t0 + 1e-4; const p = [oo[0] + dd[0] * t, oo[1] + dd[1] * t, oo[2] + dd[2] * t];
  const c = p.map((v, a) => Math.min(dim[a] - 1, Math.max(0, Math.floor(v))));
  const step = dd.map((v) => (v > 0 ? 1 : -1)); const tD = dd.map((v) => (Math.abs(v) < 1e-9 ? Infinity : Math.abs(1 / v)));
  const tM = dd.map((v, a) => (Math.abs(v) < 1e-9 ? Infinity : ((step[a] > 0 ? c[a] + 1 : c[a]) - oo[a]) / v));
  for (let n = 0; n < dim[0] + dim[1] + dim[2] + 4; n++) {
    if (c[0] < 0 || c[1] < 0 || c[2] < 0 || c[0] >= dim[0] || c[1] >= dim[1] || c[2] >= dim[2]) return null;
    if (c[1] >= layerMin && c[1] <= layerMax) {
      const pi = M.data[(c[1] * M.sz + c[2]) * M.sx + c[0]];
      if (visArr[pi] && (showTrans || !(shapes[pi].fluid === 'water' || shapes[pi].tpl.some((t) => { const i = texInfos.get(t.k); return i && i.partial; })))) return { c: c.slice(), pi };
    }
    let a = tM[0] < tM[1] ? (tM[0] < tM[2] ? 0 : 2) : (tM[1] < tM[2] ? 1 : 2);
    if (tM[a] > t1) return null;
    c[a] += step[a]; tM[a] += tD[a];
  }
  return null;
}
let pickPending = null;
renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.buttons) { hideTip(); return; }
  pickPending = e; if (pickPending._q) return; pickPending._q = 1;
  requestAnimationFrame(() => {
    const ev = pickPending; const h = pick(ev); const tip = $('#sv-tip');
    if (!h) { hideTip(); return; }
    const e2 = M.palette[h.pi]; const props = Object.entries(e2.p).map(([k, v]) => `${k}=${v}`).join(', ');
    tip.style.display = 'block';
    { const b = document.createElement('b'); b.textContent = pretty(e2.n);
      const sm = document.createElement('small'); sm.textContent = `${h.c.join(', ')}${props ? ' · ' + props : ''}`;
      tip.replaceChildren(b, sm); }
    sel.visible = true; sel.position.set(h.c[0] + 0.5, h.c[1] + 0.5, h.c[2] + 0.5);
  });
});
renderer.domElement.addEventListener('pointerleave', hideTip);
function hideTip() { $('#sv-tip').style.display = 'none'; sel.visible = false; }

/* ---- sample build */
function makeSample() {
  const sx = 44, sy = 28, sz = 44; const m = newModel('Built-in sample', sx, sy, sz);
  const air = m.add('air'); m.data.fill(air);
  const S = (s) => { const { n, p } = parseState(s); return m.add(n, p); };
  const set = (x, y, z, id) => { if (x >= 0 && y >= 0 && z >= 0 && x < sx && y < sy && z < sz) m.data[(y * sz + z) * sx + x] = id; };
  const box = (x0, y0, z0, x1, y1, z1, id) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) set(x, y, z, id); };
  const stone = S('stone'), dirt = S('dirt'), grass = S('grass_block'), sand = S('sand'), water = S('water'), sb = S('stone_bricks'), msb = S('mossy_stone_bricks'), csb = S('cracked_stone_bricks');
  const planks = S('oak_planks'), log = S('oak_log[axis=y]'), logx = S('oak_log[axis=x]'), logz = S('oak_log[axis=z]'), leaves = S('oak_leaves'), glass = S('glass_pane[east=true,west=true]'), glassN = S('glass_pane[north=true,south=true]');
  const cob = S('cobblestone');
  box(0, 0, 0, sx - 1, 1, sz - 1, stone); box(0, 2, 0, sx - 1, 2, sz - 1, dirt); box(0, 3, 0, sx - 1, 3, sz - 1, grass);
  // pond
  for (let z = 30; z < 41; z++) for (let x = 5; x < 17; x++) { const dx = x - 11, dz = z - 35.5; if (dx * dx / 36 + dz * dz / 30 < 1) { set(x, 3, z, water); set(x, 2, z, water); } else if (dx * dx / 50 + dz * dz / 42 < 1) set(x, 3, z, sand); }
  // path
  for (let z = 14; z < 44; z++) { set(23, 3, z, S('dirt_path')); set(22, 3, z, S('dirt_path')); }
  // keep (stone bricks, hollow) 20..34 × 8..22
  const kx0 = 17, kx1 = 31, kz0 = 8, kz1 = 22;
  for (let y = 4; y <= 12; y++) for (let z = kz0; z <= kz1; z++) for (let x = kx0; x <= kx1; x++) {
    const edge = x === kx0 || x === kx1 || z === kz0 || z === kz1; if (!edge) continue;
    const r = (x * 7 + y * 13 + z * 5) % 11; set(x, y, z, r === 0 ? msb : r === 1 ? csb : sb);
  }
  box(kx0 + 1, 4, kz0 + 1, kx1 - 1, 4, kz1 - 1, planks);
  // windows
  for (const y of [7, 8]) for (const x of [20, 24, 28]) { set(x, y, kz0, glass); set(x, y, kz1, glass); }
  for (const y of [7, 8]) for (const z of [12, 16, 20]) { set(kx0, y, z, glassN); set(kx1, y, z, glassN); }
  // door
  set(24, 4, kz1, S('oak_door[facing=south,half=lower,hinge=left,open=false]')); set(24, 5, kz1, S('oak_door[facing=south,half=upper,hinge=left,open=false]'));
  set(24, 4, kz1 + 1, S('stone_brick_stairs[facing=south,half=bottom]')); set(23, 4, kz1 + 1, S('stone_brick_slab[type=bottom]')); set(25, 4, kz1 + 1, S('stone_brick_slab[type=bottom]'));
  // battlements
  for (let z = kz0; z <= kz1; z++) for (let x = kx0; x <= kx1; x++) { if (!(x === kx0 || x === kx1 || z === kz0 || z === kz1)) continue; if ((x + z) % 2 === 0) set(x, 13, z, sb); else set(x, 13, z, S('stone_brick_slab[type=bottom]')); }
  box(kx0 + 1, 13, kz0 + 1, kx1 - 1, 13, kz1 - 1, S('stone_brick_slab[type=bottom]'));
  // corner towers
  for (const [cx, cz] of [[kx0, kz0], [kx1, kz0], [kx0, kz1], [kx1, kz1]]) {
    for (let y = 4; y <= 17; y++) for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      const d2 = dx * dx + dz * dz; if (d2 > 5 || d2 < 3) continue; set(cx + dx, y, cz + dz, y % 5 === 0 ? csb : sb);
    }
    for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) { const d2 = dx * dx + dz * dz; if (d2 <= 10 && d2 >= 5) set(cx + dx, 18, cz + dz, S('stone_brick_slab[type=bottom]')); }
    set(cx, 18, cz, sb); set(cx, 19, cz, S('stone_brick_wall[up=true,north=none,south=none,east=none,west=none]')); set(cx, 20, cz, S('stone_brick_wall[up=true,north=none,south=none,east=none,west=none]'));
    set(cx, 21, cz, S('lantern[hanging=false]')); set(cx + 3, 19, cz, S('torch'));
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) set(cx + dx, 4, cz + dz, planks);
    set(cx, 11, cz + (cz === kz0 ? 2 : -2), S('glass_pane[north=true,south=true]'));
  }
  // gable roof of oak stairs over the keep centre
  for (let z = kz0 + 3; z <= kz1 - 3; z++) {
    set(20, 14, z, S('oak_stairs[facing=east,half=bottom]')); set(28, 14, z, S('oak_stairs[facing=west,half=bottom]'));
    set(21, 15, z, S('oak_stairs[facing=east,half=bottom]')); set(27, 15, z, S('oak_stairs[facing=west,half=bottom]'));
    set(22, 16, z, S('oak_stairs[facing=east,half=bottom]')); set(26, 16, z, S('oak_stairs[facing=west,half=bottom]'));
    set(23, 17, z, S('oak_stairs[facing=east,half=bottom]')); set(25, 17, z, S('oak_stairs[facing=west,half=bottom]')); set(24, 18, z, S('oak_slab[type=bottom]'));
    for (let x = 21; x <= 27; x++) if (x < 24 ? x >= 21 : true) set(x, 14, z, planks);
  }
  // porch with fence + logs
  for (const x of [20, 28]) for (const z of [26, 30]) { box(x, 4, z, x, 8, z, log); }
  box(20, 9, 26, 28, 9, 26, logx); box(20, 9, 30, 28, 9, 30, logx); box(20, 9, 26, 20, 9, 30, logz); box(28, 9, 26, 28, 9, 30, logz);
  for (let x = 21; x <= 27; x++) { set(x, 4, 30, S('oak_fence[north=false,south=false,east=true,west=true]')); }
  set(24, 4, 30, S('oak_fence_gate[facing=south,open=false]'));
  // fences along path
  for (let z = 32; z < 44; z += 2) { set(21, 4, z, S('oak_fence')); set(21, 5, z, S('torch')); set(25, 4, z, S('oak_fence')); set(25, 5, z, S('lantern[hanging=false]')); }
  // tree
  const tx = 36, tz = 34; box(tx, 4, tz, tx, 9, tz, log);
  for (let dy = 0; dy < 4; dy++) { const r = dy < 2 ? 2 : 1; for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { if (dx * dx + dz * dz > r * r + 1) continue; if (!(dx === 0 && dz === 0 && dy < 2)) set(tx + dx, 7 + dy, tz + dz, leaves); } }
  // flowers & grass
  const fl = ['poppy', 'dandelion', 'cornflower', 'azure_bluet', 'short_grass', 'short_grass', 'fern', 'allium'];
  for (let i = 0; i < 90; i++) { const h = hash('f' + i); const x = h % sx, z = (h >> 8) % sz; if (m.data[(4 * sz + z) * sx + x] === air && m.data[(3 * sz + z) * sx + x] === grass && !(x > 14 && x < 34 && z > 5 && z < 34)) set(x, 4, z, S(fl[(h >> 16) % fl.length])); }
  // boulder / cobble stairs / chest
  box(3, 4, 4, 5, 4, 6, cob); box(4, 5, 5, 4, 5, 5, S('mossy_cobblestone')); set(3, 5, 4, S('cobblestone_stairs[facing=east,half=bottom,shape=straight]'));
  set(18, 5, 11, S('chest[facing=east,type=left]')); set(18, 5, 12, S('chest[facing=east,type=right]')); set(30, 5, 12, S('crafting_table')); set(29, 5, 12, S('furnace[facing=west,lit=false]'));
  set(19, 5, 20, S('white_bed[facing=east]')); set(24, 5, 10, S('red_carpet'));
  m.meta.name = 'Castle keep (sample)'; m.meta.author = 'Schematic Viewer';
  return m;
}

/* ---- file loading */
async function openFile(file) {
  // Cancelling a file picker or an empty bridge call should not start the pipeline.
  if (!file || typeof file.arrayBuffer !== 'function') return;
  try {
    busy('Reading ' + file.name + '…', 0.02); await nextFrame();
    const buf = await file.arrayBuffer();
    busy('Parsing…', 0.05); await nextFrame();
    const model = await parseSchematic(buf);
    if (!model.meta.name) model.meta.name = file.name.replace(/\.[^.]+$/, '');
    await loadModel(model, file.name);
  } catch (e) {
    console.error(e); idle(); toast(e.message || String(e));
  }
}
async function openSample() { try { busy('Building sample…', 0.02); await nextFrame(); await loadModel(makeSample(), 'sample'); } catch (e) { console.error(e); idle(); toast(e.message || String(e)); } }

const fileIn = $('#sv-file');
['#sv-openBtn', '#sv-openBtn2'].forEach((s) => $(s).addEventListener('click', () => fileIn.click()));
['#sv-sampleBtn', '#sv-sampleBtn2'].forEach((s) => $(s).addEventListener('click', openSample));
fileIn.addEventListener('change', () => { if (fileIn.files[0]) openFile(fileIn.files[0]); fileIn.value = ''; });
let dragDepth = 0;
addEventListener('dragenter', (e) => { e.preventDefault(); dragDepth++; document.body.classList.add('dragging'); });
addEventListener('dragleave', (e) => { e.preventDefault(); if (--dragDepth <= 0) { dragDepth = 0; document.body.classList.remove('dragging'); } });
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => { e.preventDefault(); dragDepth = 0; document.body.classList.remove('dragging'); const f = e.dataTransfer.files[0]; if (f) { Hub.show('schem'); openFile(f); } });

document.querySelectorAll('#v-schem .dock-h').forEach((hd) => hd.addEventListener('click', (e) => { if (e.target.closest('button, input, select')) return; hd.parentElement.classList.toggle('collapsed'); }));
if (matchMedia('(max-width: 820px)').matches) document.querySelectorAll('#v-schem .dock').forEach((d) => { if (d.id !== 'sv-fileDock') d.classList.add('collapsed'); });
$('#sv-uiToggle').onclick = () => { const off = $('#v-schem').classList.toggle('sv-ui-off'); $('#sv-uiToggle').textContent = off ? 'Show panels' : 'Hide panels'; };
$('#sv-tGrid').onchange = (e) => { if (gridHelper) gridHelper.visible = e.target.checked; };
$('#sv-tBox').onchange = (e) => { if (boxHelper) boxHelper.visible = e.target.checked; };
$('#sv-tTrans').onchange = (e) => { showTrans = e.target.checked; meshes.forEach((m) => { if (m.userData.trans) m.visible = showTrans; }); if (bubbleMesh) bubbleMesh.visible = showTrans; };
$('#sv-topSl').oninput = applyLayers; $('#sv-botSl').oninput = applyLayers;
document.querySelectorAll('[data-lstep]').forEach((btn) => { btn.onclick = () => { const [k, d] = btn.dataset.lstep.split(':'); const sl = $('#sv-' + k + 'Sl'); const v = Math.max(0, Math.min(+sl.max, +sl.value + +d)); if (v === +sl.value) return; sl.value = v; sl.focus(); applyLayers(); }; });
$('#sv-bgSel').onchange = (e) => { stage.className = e.target.value; };
$('#sv-resetView').onclick = () => { if (M) fitCamera(); };
$('#sv-showAll').onclick = () => { hidden.clear(); if (M) { renderBlockList(); scheduleRebuild(); } };
$('#sv-blkSearch').oninput = () => { if (M) renderBlockList(); };
$('#sv-shot').onclick = () => {
  renderer.render(scene, camera);
  const a = document.createElement('a'); a.download = ((M && M.meta.name) || 'schematic') + '.png'; a.href = renderer.domElement.toDataURL('image/png'); a.click();
};

$('#sv-animBtn').onclick = onAnimBtn; $('#sv-animStop').onclick = () => exitAnim(false);
$('#sv-animSl').oninput = (e) => { if (!animMode || !animInfo) return; animPlaying = false; animN = (+e.target.value / 1000) * animInfo.total; applyAnimRange(); animUI(); };
window.SchemView = { startAnim, get anim() { return { animMode, animN, animInfo }; }, cam: (p, t) => { camera.position.set(...p); controls.target.set(...t); controls.update(); }, openFile, openSample, parseSchematic, loadModel, get model() { return M; }, get shapes() { return shapes; }, THREE };
  /* ---------- Bridge: schematic → material list / item viewer ---------- */
  const MC = window.MC;
  const FLUID_OR_TECH = new Set(['air', 'cave_air', 'void_air', 'water', 'lava', 'bubble_column', 'fire', 'soul_fire', 'nether_portal', 'end_portal', 'end_gateway', 'moving_piston', 'piston_head', 'structure_void', 'frosted_ice']);
  const ITEM_OF = {
    redstone_wire: 'redstone', wall_torch: 'torch', soul_wall_torch: 'soul_torch', redstone_wall_torch: 'redstone_torch', copper_wall_torch: 'copper_torch',
    wheat: 'wheat_seeds', beetroots: 'beetroot_seeds', melon_stem: 'melon_seeds', attached_melon_stem: 'melon_seeds', pumpkin_stem: 'pumpkin_seeds', attached_pumpkin_stem: 'pumpkin_seeds',
    carrots: 'carrot', potatoes: 'potato', cocoa: 'cocoa_beans', sweet_berry_bush: 'sweet_berries', kelp_plant: 'kelp', tall_seagrass: 'seagrass', bamboo_sapling: 'bamboo',
    tripwire: 'string', farmland: 'dirt', water_cauldron: 'cauldron', lava_cauldron: 'cauldron', powder_snow_cauldron: 'cauldron',
    cave_vines: 'glow_berries', cave_vines_plant: 'glow_berries', weeping_vines_plant: 'weeping_vines', twisting_vines_plant: 'twisting_vines',
    big_dripleaf_stem: 'big_dripleaf', pitcher_crop: 'pitcher_pod', torchflower_crop: 'torchflower_seeds', powder_snow: 'powder_snow_bucket',
  };
  const POT_PLANT = { azalea_bush: 'azalea', flowering_azalea_bush: 'flowering_azalea', mangrove_propagule: 'mangrove_propagule' };
  const COUNT_PROP = ['pickles', 'candles', 'eggs', 'layers', 'flower_amount', 'segment_amount'];
  /** palette entry → [{id, mult}] item ids and how many of them one block of this state costs */
  function itemsFor(name, p) {
    if (FLUID_OR_TECH.has(name)) return [];
    if (p.half === 'upper') return [];                       // top half of doors / tall plants
    if (p.part === 'head' && /_bed$/.test(name)) return [];  // head half of a bed
    let mult = 1;
    if (p.type === 'double') mult = 2;
    for (const k of COUNT_PROP) if (p[k] !== undefined) mult *= Math.max(1, parseInt(p[k], 10) || 1);
    let n = name, m;
    if (ITEM_OF[n]) n = ITEM_OF[n];
    else if (/_wall_(sign|hanging_sign|banner|head|skull)$/.test(n)) n = n.replace('_wall_', '_');
    else if ((m = n.match(/^potted_(.+)$/))) return [{ id: 'flower_pot', mult: 1 }, { id: POT_PLANT[m[1]] || m[1], mult: 1 }];
    return [{ id: n, mult }];
  }
  function collectMaterials() {
    const cnt = new Float64Array(M.palette.length);
    const layer = M.sx * M.sz;
    for (let y = layerMin; y <= layerMax; y++) { const base = y * layer; for (let i = base; i < base + layer; i++) cnt[M.data[i]]++; }
    const out = new Map(), skipped = new Map(); let blocks = 0;
    M.palette.forEach((e, pi) => {
      if (!cnt[pi] || isAirName(e.n) || hidden.has(e.n)) return;
      for (const { id, mult } of itemsFor(e.n, e.p)) {
        if (!MC.byKey.has(id)) { skipped.set(e.n, (skipped.get(e.n) || 0) + cnt[pi]); continue; }
        out.set(id, (out.get(id) || 0) + cnt[pi] * mult); blocks += cnt[pi];
      }
    });
    return { entries: [...out].sort((a, b) => b[1] - a[1]).map(([key, qty]) => ({ key, qty })), skipped, blocks };
  }
  let sendArmed = 0;
  function sendToMaterials() {
    if (!M || !M.ready) return;
    const btn = $('#sv-sendBtn'); const mats = Hub.api('materials');
    if (mats.hasEntries() && !sendArmed) {
      btn.textContent = 'Replace current list? Click again';
      sendArmed = setTimeout(() => { sendArmed = 0; btn.textContent = 'Send to material list'; }, 3000);
      return;
    }
    clearTimeout(sendArmed); sendArmed = 0; btn.textContent = 'Send to material list';
    const { entries, skipped } = collectMaterials();
    if (!entries.length) { toast('Nothing to send: no visible blocks map to items.'); return; }
    mats.replace(entries, (M.meta.name || 'Build') + ' materials');
    const sk = [...skipped.keys()];
    Hub.show('materials');
    mats.say(`Sent ${entries.length} item types from the schematic.` + (sk.length ? ` Skipped (no matching item): ${sk.slice(0, 5).join(', ')}${sk.length > 5 ? '…' : ''}` : ''));
  }
  $('#sv-sendBtn').addEventListener('click', sendToMaterials);

Hub.register('schem', { show() { window.dispatchEvent(new Event('resize')); } });

/* ---- CrafTech site mode: the tool lives inside the site page (window.MCT_SITE), not its own page. */
(function () {
  if (!window.MCT_SITE) return;
  let lastRows = [];
  window.__embedPost = (rows) => {
    if (rows) lastRows = rows.map(([k, v]) => [k, String(v)]);
    if (!M) return;
    const { entries, blocks } = collectMaterials();
    const items = entries.map((e) => ({ id: e.key, name: (MC.byKey.get(e.key) || {}).name || e.key, qty: e.qty, stack: MC.stackSize(MC.byKey.get(e.key)) }));
    window.dispatchEvent(new CustomEvent('mct:model', { detail: { info: lastRows, items, blocks, name: M.meta.name || '' } }));
  };
  // The site shows its own material list below the viewer, so the in-viewer send button is hidden.
  const send = document.querySelector('#v-schem .ssend'); if (send) send.style.display = 'none';
  // Small screens: start with panels tucked away so the build is visible; "Show panels" brings them back.
  if (innerWidth < 900) {
    document.querySelectorAll('#v-schem .dock').forEach((d) => d.classList.add('collapsed'));
    if (innerWidth < 640) { $('#v-schem').classList.add('sv-ui-off'); $('#sv-uiToggle').textContent = 'Show panels'; }
  }
  async function openUrl(url) {
    try {
      busy('Downloading…', 0.01); await nextFrame();
      const r = await fetch(url);
      if (!r.ok) throw new Error('Download failed (' + r.status + ')');
      const blob = await r.blob();
      let name = 'schematic';
      try { name = decodeURIComponent(new URL(url, location.href).pathname.split('/').pop() || name).replace(/^\d{10,}-/, ''); } catch (e) { /* keep default */ }
      await openFile(new File([blob], name));
    } catch (e) { console.error(e); idle(); toast(e.message || String(e)); }
  }
  window.SchemView.openUrl = openUrl;
  // Transparent thumbnail from the current camera angle: hides grid/box helpers, crops to the build,
  // and centres it on a 16:9 transparent canvas so cards can paint a theme background behind it.
  window.SchemView.captureThumbnail = (outW = 1280, outH = 720, pad = 0.08) => new Promise((resolve) => {
    if (!M) return resolve(null);
    const hv = helpers.visible; helpers.visible = false;
    const prevAlpha = renderer.getClearAlpha(); renderer.setClearAlpha(0);
    renderer.render(scene, camera);
    const src = renderer.domElement, w = src.width, h = src.height;
    const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
    const tc = tmp.getContext('2d'); tc.drawImage(src, 0, 0);
    helpers.visible = hv; renderer.setClearAlpha(prevAlpha);
    const px = tc.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return resolve(null);
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
    const s = Math.min((outW * (1 - 2 * pad)) / cw, (outH * (1 - 2 * pad)) / ch);
    const out = document.createElement('canvas'); out.width = outW; out.height = outH;
    const oc = out.getContext('2d'); oc.imageSmoothingEnabled = true; oc.imageSmoothingQuality = 'high';
    const dw = cw * s, dh = ch * s;
    oc.drawImage(tmp, x0, y0, cw, ch, (outW - dw) / 2, (outH - dh) / 2, dw, dh);
    out.toBlob((b) => resolve(b), 'image/png');
  });
})();
})();
