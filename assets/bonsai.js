// The pixel garden, behind the page. On the home page a cherry in blossom, with a vine up its trunk, leans over a tea
// house and its pond in the left margin, and the bonsai stands in its pot in the right one. The scene has one fixed scale,
// so its parts keep their proportions on every screen: only the size of a cell follows the window. Posts have just a small
// bonsai in the corner, fully grown and still, so that nothing moves beside the text.
{
const cv = document.getElementById("pix"), g = cv.getContext("2d"), SIDE = 60, HOME = !!document.querySelector(".hero");
// Leaves from lit (top) to shaded (bottom), and bark from shadow to highlight.
const LEAF = ["#c9efd5", "#9fdcb2", "#6cc489", "#45a56a", "#2e8a53", "#1e6b3f", "#14532d"];
const BARK = ["#3f2c21", "#5c3f2e", "#7a563f", "#9a7356"], STONE = ["#c3c6c9", "#a5a9ae", "#858a91", "#666b74"];
const POT = ["#2d2e3d", "#3a3c4e", "#46485c"], PETAL = ["#f3c9c4", "#e59f98", "#f4efe2"], GLOW = ["#f2d48a", "#f7e2ad"];
const CHERRY = ["#ffeff3", "#fedde6", "#fac6d4", "#f4adc1", "#e993ad", "#d97a98", "#c06384"], TIMBER = ["#3b2b28", "#55413a", "#705850", "#8d7466"], DARK = ["#2b2322", "#3d3230", "#524340", "#6b5853"];
const AZALEA = ["#ff8db8", "#f9609c", "#ee3f84", "#dd2a70", "#c01c5c", "#96174a", "#1e6b3f"], GOLD = ["#eef0a8", "#dfe07e", "#c9cd5c", "#adb548", "#8f9a3c", "#707c33", "#56602a"];
const ROOF = ["#948d84", "#7d766e", "#69635d", "#565150"], WOOD = ["#8a5a42", "#6b4433", "#4a3128"], WATER = ["#7fa99c", "#8fb7aa", "#6d988c"];
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const clamp = x => Math.max(0, Math.min(1, x)), ease = x => 1 - Math.pow(1 - clamp(x), 2);
const still = !HOME || matchMedia("(prefers-reduced-motion: reduce)").matches;
const ROWS = 60;
let S = 0, gap = 1, left = 0, right = 0, cols = 0, t = 0; // cell size in device pixels; margins and window in cells

const cell = (x, y, c) => { g.fillStyle = c; g.fillRect(Math.round(x) * S, Math.round(y) * S, S - gap, S - gap); };
const sway = (i, n = 1) => still ? 0 : Math.round(Math.sin(t * .8 + i) * .55 * n);

// A cloud of leaves: domed top with small bumps, flatter bottom, lit from above.
function cloud(cx, cy, rx, ry, seed, tint = LEAF, holes = 0, green = 0) {
  for (let y = Math.floor(cy - ry * 1.3); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
    const u = x - Math.round(cx), v = y - Math.round(cy), above = y < cy, d = ((x - cx) / rx) ** 2 + ((y - cy) / (ry * (above ? 1.25 : .85))) ** 2;
    if (d > 1 + (above ? (rnd(Math.floor(u / 2) + seed * 31) - .5) * .5 : 0)) continue;
    const i = u * 53 + v * 29 + seed * 7, shade = Math.round((y - (cy - ry * 1.25)) / (ry * 2.1) * 5.4 + (rnd(i) - .5) * 1.6);
    const glint = !still && shade < 3 && Math.sin(t * .9 + rnd(i) * 40) > .97;
    if (rnd(i + 5) >= holes) cell(x, y, (rnd(i + 8) < green ? LEAF : tint)[glint ? 0 : Math.max(0, Math.min(6, shade))]);
  }
}

// The bonsai, k from 0 (a young tree) to 1, in a wide shallow pot on two feet. The trunk lengthens along one fixed path
// and thickens as it goes; a branch leaves it once it is tall enough, and carries its own leaves outward.
const TALL = 25, BRANCHES = [[16.5, -9, 19, 6, 2.4], [14, 9.5, 16.5, 6.4, 2.4], [8.5, -12.5, 10.5, 6, 2.2], [6.5, 12, 8.5, 5.8, 2.2]]; // leaves the trunk at a height, ends at x, height; leaves rx, ry
function bonsai(X, k, z = 1) { // z: its size, in the same pixels
  const low = z < .9 ? 2 : 0, soil = ROWS - 6 + low, box = (y, a, f) => { for (let x = -a; x <= a; x++) cell(X + x, y, f(x)); };
  box(soil, Math.round(9 * z), x => LEAF[3 + Math.abs(x) % 2]);
  [[12, 2], [11, 1], [10, 1], [9, 0]].slice(0, 4 - low).forEach(([w, c], i) => box(soil + 1 + i, Math.round(w * z), () => POT[c])); // a small one has a shallower pot
  for (const x of [-7, -6, 6, 7]) cell(X + Math.round(x * z), ROWS - 1, POT[0]);
  const h = TALL * z * (.34 + .66 * k), row = i => { const q = i / TALL / z, w = Math.max(2, Math.round((4.8 - 2.8 * i / h) * (.5 + .5 * k) * z));
    return [Math.round(X + (3 * Math.sin(q * Math.PI * 1.6) - 1.4 * q) * z - w / 2), w]; };
  const clouds = [];
  BRANCHES.forEach((branch, b) => {
    const [from, dx, to, rx, ry] = branch.map(v => v * z), f = ease((h - from - 1) / 9 / z); if (f <= 0) return;
    const [tx, w] = row(from), dir = Math.sign(dx), x0 = dir < 0 ? tx : tx + w - 1, reach = Math.abs(X + dx - x0), n = Math.round(reach * f);
    let y = soil - from;
    for (let i = 1; i <= n; i++) { const u = i / reach; y = Math.round(soil - from - (to - from) * u + Math.sin(u * Math.PI) * 1.1);
      cell(x0 + dir * i, y, BARK[1 + i % 2]); if (u < .42) cell(x0 + dir * i, y + 1, BARK[0]); }
    clouds.push([x0 + dir * n, y - 1.8 * f * z, 1.5 + (rx - 1.5) * f, 1 + (ry - 1) * f, b + 1]);
  });
  for (let i = 0; i < h; i++) { const [x, w] = row(i);
    for (let q = 0; q < w; q++) cell(x + q, soil - 1 - i, BARK[Math.min(3, Math.floor(q / Math.max(1, w - 1) * 3.2 + (rnd(i * 7 + q) > .8 ? 1 : 0)))]); }
  const [tx, tw] = row(Math.floor(h));
  clouds.push([tx + tw / 2 + 3 * k * z, soil - h - 1.5 * k * z, (3.8 + 3.4 * k) * z, (1.8 + .9 * k) * z, 0]);
  for (const c of clouds) cloud(...c);
}

// The cherry: a bent trunk, four limbs, and twigs that fork off them. The tree itself never changes size. It stands bare when
// the page opens, with a bud wherever blossom will be, and then it flowers from the trunk outward, cluster by cluster.
const curve = ([a, b, c], u) => [0, 1].map(q => (1 - u) ** 2 * a[q] + 2 * u * (1 - u) * b[q] + u * u * c[q]);
const HEART = [[1, 0, 3], [2, -1, 1], [2, 0, 3], [3, 0, 4], [2, 1, 5]];
const TRUNK = [[15, 0], [8, 12], [15, 23]]; // cells from the left edge and above the ground: foot, bend, tip
const LIMBS = [[[11.5, 14], [6, 22], [7, 37], 3], [[14, 21], [13, 34], [20, 48], 4], [[14, 21], [24, 32], [35, 47], 4], [[14, 22], [29, 39], [50, 36], 3.4]];
const TWIGS = [], SITES = []; // every twig as a curve, every cluster as [x, height, radius, when it opens from 0 to 1]
LIMBS.forEach((limb, b) => {
  [.42, .56, .7, .84, 1].forEach((u, n) => {
    const p = curve(limb, u), q = curve(limb, u - .05), seed = b * 40 + n * 7, side = n % 2 ? 1 : -1, way = Math.atan2(p[1] - q[1], p[0] - q[0]);
    for (const s of u === 1 ? [-1, 0, 1] : [side]) { // a fork at the tip, single twigs before it
      const a = way + s * (.65 + rnd(seed + s) * .35), len = 5 + rnd(seed + 2) * 3.5, tip = [p[0] + Math.cos(a) * len, p[1] + Math.sin(a) * len * .8];
      tip[0] = Math.max(4, Math.min(56, tip[0])); tip[1] = Math.min(55, tip[1]);
      TWIGS.push([p, [(p[0] + tip[0]) / 2, (p[1] + tip[1]) / 2 + 1], tip]);
      SITES.push([...tip, 2.7 + rnd(seed + s * 3) * 1.4, u * .8], [(p[0] + tip[0]) / 2, (p[1] + tip[1]) / 2 + 1, 1.9 + rnd(seed + 5), u * .6]);
    }
    SITES.push([p[0], p[1] + 1, 1.9 + rnd(seed + 4), u * .5]);
  });
});
function puff(cx, cy, r, seed, depth) {
  for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
    const u = (x - cx) / r, v = (y - cy) / r, i = (x - Math.round(cx)) * 53 + (y - Math.round(cy)) * 29 + seed * 7;
    if (Math.hypot(u, v) > .95 + (rnd(i) - .5) * .5) continue;
    const shade = 1.6 + depth * 1.7 + u * .8 + v * 1.7 + (rnd(i + 3) - .5) * 1.4; // lit from the upper left
    cell(x, y, CHERRY[!still && shade < 3 && Math.sin(t * .9 + rnd(i) * 40) > .97 ? 0 : Math.max(0, Math.min(6, Math.round(shade)))]);
  }
}
function cherry(k) {
  const limb = (path, w0, w1) => { for (let i = 0; i <= 100; i++) { const u = i / 100, [x, h] = curve(path, u), y = ROWS - 1 - h, w = Math.max(1, Math.round(w0 + (w1 - w0) * u));
    for (let j = 0; j < w; j++) cell(x - w / 2 + j, y, TIMBER[w === 1 ? 1 : Math.max(0, Math.min(3, Math.round(3 - j / (w - 1) * 2.6 + (rnd(Math.round(y) * 5 + j) - .5) * 1.3)))]); } };
  const open = SITES.map(s => ease((k - s[3] * .72) / .4));
  const bloom = (depth, dx, dy, size, every) => SITES.forEach(([x, h, r], i) => { if (i % every === 0 && open[i] > 0) puff(x + dx, ROWS - 1 - h + dy, Math.max(.6, r * size * open[i]), i, depth); });
  bloom(2, .6, 1.6, 1, 1);
  for (const w of TWIGS) limb(w, 1, 1);
  for (const [a, b, c, w] of LIMBS) limb([a, b, c], w, 1);
  limb(TRUNK, 6, 4); limb([[15, 0], [14.2, 1.5], [13, 4]], 10, 6); // and the roots
  SITES.forEach(([x, h], i) => { if (open[i] <= 0) cell(x, ROWS - 1 - h, CHERRY[4]); }); // buds
  bloom(1, 0, 0, .86, 1); bloom(0, -.6, -.9, .62, 2);
  for (let i = 0; i < 20; i++) { const [x, h] = curve(TRUNK, i / 24), o = Math.sin(i / 3.2) * 3, s = o > 0 ? 1 : -1, y = ROWS - 1 - h; cell(x + o, y, LEAF[5]); // the vine
    if (i % 5 === 2) for (const [dx, dy, c] of HEART) cell(x + o + s * dx, y + dy, LEAF[c]); }
}

// The tea house: a small raised roof over a wide one, posts, paper screens with a light behind them, and a deck.
function house(cx, base) {
  const row = (y, w, f) => { for (let x = 0; x < w; x++) cell(cx - Math.floor(w / 2) + x, base - y, f(x, w)); };
  const tiles = y => (x, w) => ROOF[Math.min(3, (x > w * .62 ? 1 : 0) + (rnd(x * 3 + y * 17) > .6 ? 1 : 0) + (y % 2))];
  row(19, 7, () => ROOF[3]); row(18, 9, tiles(18)); row(17, 11, tiles(17)); row(16, 9, () => WOOD[0]);
  [13, 15, 18, 21, 25].forEach((w, i) => row(15 - i, w, tiles(15 - i))); row(10, 31, x => ROOF[x % 3 ? 2 : 3]); row(9, 27, () => DARK[0]);
  for (let y = 8; y >= 3; y--) row(y, 25, x => x % 6 === 0 ? WOOD[1] : y < 5 ? "#e9d9b0" : x > 6 && x < 18 && x % 6 !== 3 ? GLOW[!still && Math.sin(t * .7 + x) > .9 ? 1 : 0] : DARK[0]);
  row(2, 29, () => WOOD[0]); row(1, 27, x => x % 5 === 1 ? WOOD[2] : LEAF[5]); row(0, 29, x => LEAF[3 + x % 3]);
}
// The pond: three rows of water with slow ripples, and petals resting on it.
function pond(a, b) {
  for (let y = 0; y < 3; y++) for (let x = a + y; x <= b - y; x++) {
    const ripple = Math.sin(x * .55 + y * 2 + (still ? 0 : t * .9)) > .72, petal = rnd(x * 7 + y) > .93;
    cell(x, ROWS - 3 + y, petal ? CHERRY[2] : ripple ? "#c3dcd3" : WATER[Math.floor(rnd(x + y * 40) * 3)]); }
}
const azalea = (x, k, r, seed) => cloud(x, ROWS - 1 - r * .42 * (.6 + .4 * k), r * (.6 + .4 * k), r * .62 * (.6 + .4 * k), seed, AZALEA, 0, .2);

const LANTERN = ["     1     ", "    011    ", "  0011122  ", " 001111223 ", "00111122233", "  1     3  ", "  1 LLL 3  ", "  1 LLL 3  ", "  1111223  ", "   11223   ", "    123    ", "    123    ", "    123    ", "    123    ", "   11223   ", "  0111223  "];
function lantern(X) {
  LANTERN.forEach((r, y) => [...r].forEach((c, x) => {
    const inside = y > 4 && y < 8 && x > 2 && x < 8;
    if (c === "L") cell(X + x, ROWS - 16 + y, GLOW[!still && Math.sin(t * 2.1 + x) > .6 ? 1 : 0]); else if (c !== " ") cell(X + x, ROWS - 16 + y, STONE[+c]); else if (inside) cell(X + x, ROWS - 16 + y, STONE[3]);
  }));
}
function stone(X, w, h) {
  for (let x = 0; x < w; x++) { const top = Math.round(h * Math.sqrt(1 - ((x - (w - 1) / 2) / (w / 2)) ** 2));
    for (let y = 0; y < top; y++) cell(X + x, ROWS - 1 - y, STONE[Math.min(3, (y < top - 1 ? 1 : 0) + (x > w * .6 ? 1 : 0) + (y === 0 ? 1 : 0))]); }
}
function fern(X, k, r, seed) {
  for (const a of [-1, -.6, -.2, .25, .65, 1]) { const n = Math.round(r * (.45 + .55 * k) * (1.1 - Math.abs(a) * .2));
    for (let i = 0; i < n; i++) { const u = i / r; cell(X + a * i * .95 + (u > .5 ? sway(seed) : 0), ROWS - 1 - (u * 1.7 - u * u * (.7 + Math.abs(a) * .5)) * r * .85, LEAF[i % 2 ? 3 : 4 + (i % 4 ? 0 : 1)]); } }
}
function flower(X, k, h, seed) {
  const n = Math.max(2, Math.round(h * (.4 + .6 * k))), s = sway(seed), c = PETAL[seed % 3], y = ROWS - 1 - n;
  for (let i = 0; i < n; i++) cell(X + (i > n / 2 ? s : 0), ROWS - 1 - i, LEAF[4]);
  if (n > 3) { cell(X - 1, ROWS - 2, LEAF[3]); cell(X + 1, ROWS - 3, LEAF[3]); }
  if (k < .55) return cell(X + s, y, LEAF[2]); // still a bud
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) cell(X + s + dx, y + dy, c);
  cell(X + s, y, GLOW[0]);
}
const grass = (X, k, seed) => { for (let b = 0; b < 4; b++) { const n = Math.round((2 + rnd(seed + b) * 4) * (.5 + .5 * k)); for (let i = 0; i < n; i++) cell(X + b + (i > 2 ? sway(seed + b) : 0), ROWS - 1 - i, LEAF[3 + (b + seed) % 3]); } };

function draw() {
  if (!S) return;
  g.clearRect(0, 0, cv.width, cv.height);
  if (!HOME) return bonsai(cols - 27, 1);
  house(40, ROWS - 4); pond(18, 52);
  cherry(still ? 1 : clamp((t - .8) / 9));
  stone(19, 5, 4); stone(45, 4, 3);
  azalea(5, 1, 8, 21); azalea(52, 1, 5.5, 22);
  const z = Math.min(1, 4 * (devicePixelRatio || 1) / S); // as large as in the posts, but in this garden's own pixels
  bonsai(cols - Math.round(27 * z), 1, z);
  for (let x = SIDE; x < left - 12; x += 8) { const k = 1, kind = rnd(x + 3); // wide windows have room before the text
    kind < .35 ? fern(x + 3, k, 6, x) : kind < .6 ? stone(x, 5, 2) : kind < .8 ? azalea(x + 3, k, 4.5, x) : grass(x, k, x); }
}

function fit() {
  const dpr = devicePixelRatio || 1, w = innerWidth; // measured against everything in the text column
  const boxes = [...document.querySelectorAll(".body, .list, .intro, .body .chart")].map(e => e.getBoundingClientRect()).filter(r => r.width);
  const l = Math.min(...boxes.map(r => r.left)), r = w - Math.max(...boxes.map(r => r.right));
  const css = Math.min(HOME ? 7 : 4, Math.floor(innerHeight * .43 / ROWS * 2) / 2, Math.floor((Math.min(l, r) - 24) / SIDE * 2) / 2);
  S = css < 3 ? 0 : Math.round(css * dpr); gap = Math.max(1, Math.round(S / 10));
  window.gardenCell = HOME ? S / dpr : 0; // dust.js drops petals and leaves on the home page only
  cols = S ? Math.floor(w * dpr / S) : 0;  left = Math.floor(l * dpr / (S || 1)); right = Math.floor(r * dpr / (S || 1));
  cv.width = cols * S; cv.height = ROWS * S; cv.style.width = cols * S / dpr + "px"; cv.style.height = cv.height / dpr + "px";
  draw();
}
const t0 = performance.now();
fit(); addEventListener("resize", fit); addEventListener("load", fit);
if (!still) setInterval(() => { t = (performance.now() - t0) / 1000; draw(); }, 80);
}
