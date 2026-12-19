// The drawn figures of the FlashProve post, in the style of zisk.js: the sudoku, the
// three programs, the six steps of a proof, and what the verifier confirms. Red means random, or being looked at now. Each plays once when it scrolls into
// view, holds its last frame, and plays again when it comes back; the button pauses or replays. With reduced motion
// only the last frame is drawn. Illustrations: the squares aren't real data. Markup: <div class="fpx" data-show="lock"></div>.
{
const Z = "#1e6b3f", G0 = "#e8f2eb", G1 = "#a9d9b8", G2 = "#45a56a", G3 = "#14532d", RED = "#b8321a", MUT = "#7c8a80", OFF = "#eef1ee";
const LW = 560, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = t => t < 0 ? 0 : t > 1 ? 1 : t, ease = t => 1 - Math.pow(1 - clamp(t), 3);
const seg = (t, a, b) => ease((t - a) / (b - a)), lin = (t, a, b) => clamp((t - a) / (b - a)), mix = (a, b, p) => a + (b - a) * p;
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const tone = i => [G1, G2, Z][Math.floor(rnd(i) * 3)];
const SERIF = getComputedStyle(document.documentElement).getPropertyValue("--serif").trim() || "serif", MONO = '"SF Mono", Menlo, monospace';

// every scene gets the pen `d` and the time t (ms) and draws the whole picture
const pen = (ctx, big) => {
  const d = {};
  d.fade = (a, f) => { ctx.save(); ctx.globalAlpha *= a; f(); ctx.restore(); };
  d.rect = (x, y, w, h, { fill, stroke, lw = 1.2, dash, a = 1 } = {}) => d.fade(a, () => {
    if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
    if (stroke) { ctx.setLineDash(dash || []); ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeRect(x, y, w, h); }
  });
  d.txt = (s, x, y, { size = 12.5, color = G3, align = "left", bold = false, mono = false, a = 1 } = {}) => d.fade(a, () => {
    ctx.font = `${bold ? "600 " : ""}${(mono ? size - 1.5 : size) * big()}px ${mono ? MONO : SERIF}`; ctx.fillStyle = color;
    ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillText(s, x, y);
  });
  d.title = (s, x, y, o = {}) => d.txt(s, x, y, { size: 13, bold: true, ...o });
  d.label = (s, x, y, o = {}) => d.txt(s, x, y, { size: 11.5, color: MUT, ...o });
  d.line = (x1, y1, x2, y2, { color = G1, lw = 1.2, a = 1, dash } = {}) => d.fade(a, () => {
    ctx.setLineDash(dash || []); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); });
  d.arrow = (x1, y, x2, { a = 1, dash } = {}) => { d.line(x1, y, x2 - 5, y, { color: G2, lw: 1.4, a, dash });
    d.fade(a, () => { ctx.fillStyle = G2; ctx.beginPath(); ctx.moveTo(x2, y); ctx.lineTo(x2 - 6, y - 4); ctx.lineTo(x2 - 6, y + 4); ctx.fill(); }); };
  d.zone = (x, y, w, h, name, { color = G2, tag = Z } = {}) => { d.rect(x, y, w, h, { stroke: color, lw: 1.5 });
    ctx.save(); ctx.font = `600 ${11.5 * big()}px ${SERIF}`; const tw = ctx.measureText(name).width + 14; ctx.restore();
    d.rect(x + 12, y - 7 * big(), tw, 14 * big(), { fill: tag }); d.txt(name, x + 19, y, { size: 11.5, color: "#fff", bold: true }); };
  return d;
};

// ---- the encoded table and its Merkle tree, shared by "lock" and "open" ----
const TX = 240, TY = 52, COLS = 16, ROWS = 7, PX = 18, PY = 13, OPEN = [2, 9, 13], LEAF = TY + ROWS * PY + 14;
const colX = c => TX + c * PX + 8, nodeX = (l, i) => (colX(i * 2 ** l) + colX((i + 1) * 2 ** l - 1)) / 2, nodeY = l => LEAF + l * 25;
// Drawn as a real tree, in the pixels of the bonsai: a leaf of hashes under each column, branches that meet two by two
// and thicken on the way down, and a trunk that stands on the root.
const BARK = ["#5c3f2e", "#7a563f", "#9a7356"], LEAFY = [G1, "#6cc489", G2, Z];
const tree = (d, p, hot = -1) => { // p: how many levels have grown (0 to 5); hot: how far the opened columns' paths are lit
  const px = (x, y, w, fill, a = 1, h = 2) => d.rect(Math.round((x - w / 2) / 2) * 2, Math.round(y / 2) * 2, w, h, { fill, a });
  const lit = (l, i) => hot >= l && OPEN.some(c => c >> l === i), faint = hot > -1 ? .45 : 1;
  for (const red of [false, true]) for (let l = 0; l < 4; l++) for (let i = 0; i < COLS >> l; i++) { // lit branches go on top
    const on = lit(l, i) && hot >= l + 1, g = clamp(p - l - .5);
    if (on !== red || g <= 0) continue;
    const x0 = nodeX(l, i), x1 = nodeX(l + 1, i >> 1), y0 = nodeY(l), n = l === 3 ? 26 : 13;
    for (let k = 0; k <= n * g; k++) { const u = k / n; px(mix(x0, x1, u * u * (3 - 2 * u)), y0 + u * 25, [2, 4, 6, 10][l] + (u > .6 ? 2 : 0), on ? RED : BARK[Math.floor(rnd(l * 97 + i * 31 + k) * 3)], on ? 1 : faint, [2, 2, 4, 6][l]); }
  }
  const t = clamp((p - 4) * 1.5), rx = nodeX(4, 0), ry = nodeY(4), on = hot >= 4;
  for (let k = 0; k < 9 * t; k++) px(rx, ry + k * 2, 10 + (k > 5 ? (k - 5) * 4 : 0), on ? RED : BARK[Math.floor(rnd(k + 500) * 3)]);
  for (let c = 0; c < COLS; c++) { // foliage: pixels that open out from the leaf
    const a = ease(clamp(p * 1.6 - c / COLS * .6)), o = lit(0, c); if (a <= 0) continue;
    for (let k = 0; k < 12; k++) { const x = colX(c) + (k % 3 - 1) * 5.4 * a, y = nodeY(0) - 2 + (Math.floor(k / 3) - 1) * 5 * a; if (k === 9 || k === 11 || rnd(c * 12 + k) < .06) continue;
      d.rect(x - 2.4, y - 2.4, 4.8, 4.8, { fill: o ? RED : LEAFY[Math.floor(rnd(c * 13 + k * 7) * 4)], a: o ? 1 : a * (hot > -1 ? .6 : 1) }); }
  }
};

// ---- a sum folding to one term, with the real fold a + r(b - a) ----
const FOLDS = [Array.from({ length: 32 }, (_, i) => 24 + 96 * rnd(i + 5))], RS = [.62, .35, .71, .44, .57];
RS.forEach((r, k) => { const v = FOLDS[k], h = v.length / 2; FOLDS.push(v.slice(0, h).map((a, i) => a + r * (v[i + h] - a))); });
const silu = x => x / (1 + Math.exp(-x));

// ---- a solved sudoku: digits, rows and columns of the standard pattern swapped within their bands, so it stays valid ----
const SUD = (r, c) => [5, 3, 8, 1, 9, 6, 2, 7, 4][([1, 0, 2, 4, 3, 5, 8, 6, 7][r] % 3 * 3 + Math.floor([1, 0, 2, 4, 3, 5, 8, 6, 7][r] / 3) + [2, 0, 1, 3, 5, 4, 7, 8, 6][c]) % 9];
const NINE = [...Array(9).keys()], PICKS = [["row 3", NINE.map(i => [2, i])], ["column 7", NINE.map(i => [i, 6])], ["the middle box", NINE.map(i => [3 + Math.floor(i / 3), 3 + i % 3])]];

// name: [height, length in ms, drawing]
const SCENES = {
    sudoku: [300, 10200, (d, t) => { // three rounds: point at nine cards, shuffle them, turn them over
      const C = 25, X = 24, Y = 42, at = (r, c) => [X + c * C + 1.5, Y + r * C + 1.5], W = C - 3;
      const back = (x, y, i, a = 1) => { d.rect(x, y, W, W, { fill: tone(i), a }); d.rect(x + 4, y + 4, W - 8, W - 8, { stroke: "#fff", lw: 1, a: a * .55 }); };
      const face = (x, y, n, color = G3, a = 1) => { d.rect(x, y, W, W, { fill: "#fff", stroke: color === G3 ? G1 : color, lw: 1, a }); d.txt(n, x + W / 2, y + W / 2 + 1, { align: "center", bold: true, color, a }); };
      d.title("solved, and face down", X, 20); d.title("shuffled, then turned over", 290, 20);
      const now = PICKS.map((_, k) => t - 700 - k * 3000), away = new Set();
      PICKS.forEach(([, cells], k) => { if (now[k] > 500 && now[k] < 2700) for (const [r, c] of cells) away.add(r * 9 + c); }); // then they're laid out afresh
      for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) { const i = r * 9 + c, [x, y] = at(r, c); d.rect(x, y, W, W, { fill: OFF }); if (away.has(i)) continue;
        rnd(i + 11) < .32 ? face(x, y, SUD(r, c)) : back(x, y, i + 40); }
      for (const k of [0, 3, 6, 9]) { d.line(X + k * C, Y, X + k * C, Y + 9 * C, { color: Z, lw: 1.4 }); d.line(X, Y + k * C, X + 9 * C, Y + k * C, { color: Z, lw: 1.4 }); }
      PICKS.forEach(([name, cells], k) => { const u = now[k], y1 = 66 + k * 72, rs = cells.map(p => p[0]), cs = cells.map(p => p[1]); if (u < 0) return;
        const r0 = Math.min(...rs), c0 = Math.min(...cs), rw = Math.max(...cs) - c0 + 1, rh = Math.max(...rs) - r0 + 1;
        if (u < 2700) d.rect(X + c0 * C - 1, Y + r0 * C - 1, rw * C + 2, rh * C + 2, { stroke: RED, lw: 2, a: seg(u, 0, 250) });
        d.label(`you pick ${name}`, 290, y1 - 10, { a: seg(u, 100, 400), color: u < 2700 ? RED : MUT });
        const order = [...NINE].sort((a, b) => rnd(a * 7 + k * 31) - rnd(b * 7 + k * 31)); // where each card lands
        if (u > 500) cells.forEach(([r, c], i) => { const p = seg(u, 500 + i * 40, 1150 + i * 40), [x, y] = at(r, c), slot = order.indexOf(i), xx = mix(x, 290 + slot * 25.5, p), yy = mix(y, y1 + 2, p);
          u > 1650 + slot * 60 ? face(xx, yy, SUD(r, c)) : back(xx, yy, r * 9 + c + 40); });
        d.txt("✓", 530, y1 + 14, { size: 15, bold: true, color: Z, align: "center", a: seg(u, 2300, 2500) }); });
      d.label("1 to 9 every time, places unknown", 290, 266, { a: seg(t, 9500, 9900) });
    }],
    flow: [300, 8200, (d, t) => { // three programs; the first two outputs become inputs of the third
      const prog = (y, name, on) => { d.rect(250, y - 20, 112, 40, { fill: on ? Z : G3 }); d.txt(name, 306, y, { mono: true, size: 14.5, color: "#fff", align: "center" }); };
      const id = (x, y, a = 1) => { for (let i = 0; i < 32; i++) d.rect(x + (i % 16) * 7, y + Math.floor(i / 16) * 7, 6, 6, { fill: tone(i + 50), a }); };
      const toks = (x, y, a = 1) => { for (let i = 0; i < 9; i++) d.rect(x + i * 12.5, y, 10, 13, { fill: i < 6 ? "#fff" : G2, stroke: G2, a }); };
      const proof = (x, y, p, s = 1) => { for (let i = 0; i < 60; i++) if (i < p * 60) d.rect(x + (i % 12) * 9.4 * s, y + Math.floor(i / 12) * 9.4 * s, 8.2 * s, 8.2 * s, { fill: tone(i + 300) }); };
      const on = (a, b) => t > a && t < b, L = [[50, "once", "provider's GPU"], [150, "each batch", "provider's GPU"], [250, "each proof", "your CPU"]];
      for (const [y, a, b] of L) { d.title(a, 14, y - 8); d.label(b, 14, y + 9); if (y > 50) d.line(14, y - 50, 546, y - 50, { color: G0 }); }
      const eat = lin(t, 300, 1500) * 12;
      for (let c = 0; c < 12; c++) for (let r = 0; r < 5; r++) d.rect(122 + c * 9.4, 22 + r * 9.4, 8.2, 8.2, { fill: Math.abs(c - eat) < .7 ? RED : tone(c * 5 + r) }); d.label("weights", 178, 82, { align: "center" });
      d.arrow(238, 45, 248); prog(45, "cp_commit", on(300, 1900)); d.arrow(366, 45, 378, { a: seg(t, 1600, 1900) }); const a1 = seg(t, 1700, 2100); id(400, 38, a1); d.label("commitment ID", 456, 66, { align: "center", a: a1 });
      const a2 = seg(t, 2400, 2700); toks(122, 139, a2); d.label("prompt and reply", 178, 168, { align: "center", a: a2 });
      d.arrow(238, 146, 248, { a: a2 }); prog(146, "cp_prove", on(2700, 4300)); d.arrow(366, 146, 378, { a: seg(t, 2900, 3200) }); proof(400, 123, lin(t, 3000, 4300)); d.label("proof, 18.78 MB", 456, 182, { align: "center", a: seg(t, 4100, 4400) });
      const m = seg(t, 4800, 5900); // copies of the ID, the tokens and the proof go to your side
      if (t > 4800) { id(mix(400, 122, m), mix(38, 216, m)); toks(122, mix(139, 237, m)); proof(mix(400, 122, m), mix(123, 257, m), 1, mix(1, .6, m)); }
      d.arrow(238, 250, 248, { a: seg(t, 5900, 6200) }); prog(250, "cp_verify", on(6100, 7300)); d.arrow(366, 250, 378, { a: seg(t, 7200, 7500) }); d.txt("YES", 456, 251, { mono: true, size: 20, bold: true, color: Z, align: "center", a: seg(t, 7300, 7700) });
    }],
    lock: [300, 6200, (d, t) => {
      const row = lin(t, 700, 3000) * ROWS;
      d.title("weights", 24, 22); d.title("+ random", 96, 22, { color: RED });
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < 8; c++) d.rect(24 + c * 14 + (c > 5 ? 6 : 0), TY + r * PY, 12, 10, { fill: c > 5 ? RED : tone(r * 8 + c), a: c > 5 ? (.35 + .6 * rnd(r * 8 + c)) * seg(t, 100, 600) : 1 });
      d.title("encoded rows", TX, 22, { a: seg(t, 600, 900) });
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const p = clamp((row - r) * 2.2 - c / COLS); d.rect(TX + c * PX, TY + r * PY, 16, 10, { fill: OFF }); d.rect(TX + c * PX, TY + r * PY, 16, 10, { fill: tone(900 + r * COLS + c), a: p });
      }
      const cur = Math.floor(row); if (row > 0 && cur < ROWS) { d.rect(21, TY + cur * PY - 2, 124, 14, { stroke: Z, lw: 1.5 }); d.arrow(152, TY + cur * PY + 5, TX - 8); }
      tree(d, lin(t, 3200, 5200) * 5);
      d.title("root", nodeX(4, 0) + 22, nodeY(4) + 8, { a: seg(t, 5000, 5400) }); d.label("goes into the commitment ID", nodeX(4, 0), nodeY(4) + 31, { align: "center", a: seg(t, 5200, 5600) });
    }],
    run: [300, 6400, (d, t) => {
      const n = 14, np = 9, x = i => 40 + i * 35, up = lin(t, 400, 2700) * 48, when = i => 3500 + (i - np) * 420;
      d.title("scores for the next token, the highest wins", 40, 14, { a: seg(t, 2600, 2900) });
      for (let i = 0; i < n; i++) { // what comes out at position i scores token i + 1
        const judged = i >= np - 1 && i < n - 1, g = seg(t, 2700 + i * 40, 3200 + i * 40), win = judged ? seg(t, when(i + 1), when(i + 1) + 250) : 0, top = Math.floor(rnd(i + 40) * 5);
        for (let b = 0; b < 5; b++) { const h = (b === top ? 32 : 5 + rnd(i * 5 + b) * 15) * g; d.rect(x(i) + b * 5.4, 64 - h, 4.2, h, { fill: judged ? G1 : G0 }); if (b === top) d.rect(x(i) + b * 5.4, 64 - h, 4.2, h, { fill: Z, a: win }); }
      }
      for (let l = 0; l < 48; l++) d.rect(36, 222 - l * 3.1, 491, 2, { fill: l < up ? (up < 48 && l > up - 4 ? RED : l % 4 === 3 ? Z : G1) : OFF });
      for (let i = 0; i < n; i++) { const p = i < np ? 0 : seg(t, when(i) + 250, when(i) + 600);
        d.rect(x(i), 240, 26, 20, { fill: "#fff", stroke: i < np ? G1 : Z }); if (p) d.rect(x(i), 260 - 20 * p, 26, 20 * p, { fill: Z }); }
      d.title("prompt", 40, 278, { color: MUT }); d.title("reply", x(np), 278);
    }],
    commit: [300, 8000, (d, t) => { // the first piece slowly, the other 24 quickly
      const at = i => i ? 3300 + i * 150 : 300, len = i => i ? 400 : 2900, X = i => i === 24 ? 92 : 92 + Math.floor(i / 2) * 37, Y = i => i === 24 ? 136 : i % 2 ? 94 : 52;
      d.label("the rest", 24, 66); d.label("attention", 24, 108); d.label("tokens", 24, 150);
      for (let g = 0; g < 12; g++) d.label(String(g + 1), 107 + g * 37, 36, { align: "center" });
      let now = -1, done = 0;
      for (let i = 0; i < 25; i++) {
        const p = lin(t, at(i), at(i) + len(i)); if (p > 0) now = i; if (p >= 1) done = i + 1;
        for (let k = 0; k < 9; k++) d.rect(X(i) + 1 + (k % 3) * 10, Y(i) + 1 + Math.floor(k / 3) * 9.4, 8.5, 8, { fill: p > 0 ? tone(i * 9 + k) : OFF });
        if (p > 0 && p < 1) d.rect(X(i) - 2, Y(i) - 2, 33, 31, { stroke: RED, lw: 1.6 });
      }
      const u = t - 300, ph = u < 0 ? -1 : u < 2900 ? Math.floor(u / 967) : 3;
      ["commit", "check", "fold"].forEach((w, i) => { const on = ph === i, x = 206 + i * 112; d.rect(x, 140, 84, 24, { fill: on ? Z : ph > i ? G0 : "#fff", stroke: ph >= i ? Z : G1 }); d.txt(w, x + 42, 152.5, { align: "center", color: on ? "#fff" : ph >= i ? G3 : MUT, bold: on }); if (i) d.arrow(x - 25, 152, x - 4); });
      const cx = j => 40 + j * 20, pos = now < 0 ? 0 : now + (now ? lin(t, at(now), at(now) + 150) - 1 : 0);
      d.line(cx(0), 232, cx(24), 232, { color: G0, lw: 4 }); if (done) { d.line(cx(0), 232, cx(pos), 232, { color: G1, lw: 4 }); d.rect(cx(pos) - 9, 223, 18, 18, { fill: Z }); }
      if (now === 0 && ph === 2) for (let k = 0; k < 9; k++) { const q = ease((u - 1934) / 900 - k * .03); d.rect(mix(93 + (k % 3) * 10, cx(0) - 8 + (k % 3) * 5.5, q), mix(53 + Math.floor(k / 3) * 9.4, 224 + Math.floor(k / 3) * 5.5, q), mix(8.5, 5, q), mix(8, 5, q), { fill: tone(k) }); }
      d.title("one short commitment, carried along", 31, 204); d.label(`${done} of 25 pieces`, 31, 264);
    }],
    sum: [300, 7600, (d, t) => {
      const R = 1300, s = t - 500, k = Math.min(5, Math.max(0, Math.floor(s / R))), u = k < 5 && s > 0 ? (s - k * R) / R : 0;
      const v = FOLDS[k], n = v.length, h = n / 2, P = 15.4, base = 222, slide = ease((u - .3) / .4), left = m => LW / 2 - m * P / 2;
      d.title(k === 5 ? "one term left, small enough to check" : "a long sum", 40, 22); d.label(`${n} ${n > 1 ? "terms" : "term"}`, 520, 22, { align: "right" });
      d.line(40, base + 4, 520, base + 4, { color: G1 });
      if (k > 0) FOLDS[0].forEach((H, i) => d.rect(left(32) + i * P, base - H, 12, H, { fill: OFF })); // where it started
      const x0 = mix(left(n), left(h), slide);
      for (let i = 0; i < n; i++) {
        const right = i >= h && n > 1, to = n > 1 ? FOLDS[k + 1][i % h] : v[0], H = mix(v[i], to, slide);
        d.rect(x0 + (right ? i - h * slide : i) * P, base - H, n > 1 ? 12 : 22, H, { fill: n === 1 ? Z : right ? G1 : G2, a: right ? 1 - slide * .6 : 1 });
      }
      if (k < 5 && s > 0) { const a = seg(u, 0, .2) * (1 - seg(u, .8, 1)); d.rect(LW / 2 - 62, 250, 124, 24, { fill: "#fff", stroke: RED, a }); d.txt(`random: ${RS[k].toFixed(2)}`, LW / 2, 262, { mono: true, color: RED, align: "center", a }); }
      if (k === 5) d.txt("✓ 5 rounds", LW / 2, 262, { bold: true, color: Z, align: "center" });
    }],
    lookup: [300, 6200, (d, t) => {
      const xs = Array.from({ length: 9 }, (_, i) => i - 4), gx = x => 400 + x * 30, gy = y => 226 - y * 40, hit = [6, 2, 8];
      d.title("used in the run", 24, 22); d.title("public table", 162, 22); d.label("in", 182, 42, { align: "center" }); d.label("out", 232, 42, { align: "center" });
      const when = k => 800 + k * 1500, row = i => 54 + i * 24, on = i => hit.some((h, k) => h === i && t > when(k) + 700);
      xs.forEach((x, i) => { const o = on(i); d.rect(160, row(i), 94, 20, { fill: o ? Z : i % 2 ? "#fff" : "#f5f9f6" });
        for (const [s, px] of [[x, 194], [silu(x).toFixed(2), 246]]) d.txt(String(s).replace("-", "−"), px, row(i) + 10.5, { mono: true, align: "right", color: o ? "#fff" : MUT }); });
      d.line(272, gy(0), 528, gy(0), { color: G1 }); d.line(gx(0), 48, gx(0), 250, { color: G1 });
      for (let x = -4; x < 4; x += .1) d.line(gx(x), gy(silu(x)), gx(x + .1), gy(silu(x + .1)), { color: G2, lw: 2 });
      xs.forEach((x, i) => { const o = on(i), s = o ? 11 : 6; d.rect(gx(x) - s / 2, gy(silu(x)) - s / 2, s, s, { fill: o ? Z : G1 }); });
      d.label("the activation curve", 400, 272, { align: "center" });
      hit.forEach((i, k) => { const p = seg(t, when(k), when(k) + 700), x = mix(24, 160, p), y = mix(80 + k * 56, row(i), p);
        d.rect(24, 80 + k * 56, 94, 20, { stroke: G1, dash: [3, 3] });
        if (p < 1) { d.rect(x, y, 94, 20, { fill: "#fff", stroke: RED }); d.txt(`${xs[i]} → ${silu(xs[i]).toFixed(2)}`.replace(/-/g, "−"), x + 47, y + 10.5, { mono: true, color: RED, align: "center" }); } });
    }],
    open: [300, 6800, (d, t) => {
      const pick = lin(t, 1500, 2900) * 3, hot = lin(t, 3200, 4900) * 5 - 1, e = seg(t, 5100, 5500);
      d.title("a batch of requests", 24, 22); d.title("a copy of the table", TX, 22);
      for (let q = 0; q < 5; q++) { const y = 56 + q * 26, p = seg(t, 200 + q * 180, 600 + q * 180);
        for (let c = 0; c < 9; c++) d.rect(24 + c * 11, y, 9.5, 14, { fill: tone(700 + q * 9 + c), a: p });
        d.line(126, y + 7, 160, 115, { color: G1, a: p * (1 - e) }); d.txt("✓", 134, y + 7.5, { bold: true, color: Z, a: e }); }
      d.label("one claim each", 24, 196); d.rect(160, 97, 56, 36, { fill: Z, a: seg(t, 1100, 1400) }); d.txt("test", 188, 115.5, { size: 11.5, color: "#fff", align: "center", bold: true, a: seg(t, 1100, 1400) }); d.arrow(219, 115, TX - 4, { a: seg(t, 1300, 1500) });
      for (let c = 0; c < COLS; c++) { const k = OPEN.indexOf(c), a = k < 0 ? 0 : clamp(pick - k);
        for (let r = 0; r < ROWS; r++) { d.rect(TX + c * PX, TY + r * PY, 16, 10, { fill: "#e3e8e4" }); d.rect(TX + c * PX, TY + r * PY, 16, 10, { fill: tone(900 + r * COLS + c), a }); }
        if (a > 0) d.rect(TX + c * PX - 2, TY - 3, 20, ROWS * PY + 3, { stroke: RED, lw: 1.5, a }); }
      tree(d, 5, t > 3200 ? hot : -1);
      d.txt("✓ same root", nodeX(4, 0) + 22, nodeY(4) + 8, { bold: true, color: Z, a: e }); d.label("the other columns stay hidden", 384, nodeY(4) + 31, { align: "center", a: e });
    }],
    check: [300, 6400, (d, t) => {
      const P = [["header", "names the copy of the table"], ["first chain", "the 25 pieces of the run hold"], ["slot", "the claim was fixed before the opening"], ["shared chain", "the opened columns hash to the root"], ["second chain", "this request's claim fits the table"]];
      d.title("the proof file", 24, 22); d.title("what cp_verify confirms", 226, 22);
      P.forEach(([n, w], i) => { const y = 44 + i * 42, a = 400 + i * 950, p = lin(t, a, a + 750), ok = seg(t, a + 750, a + 950);
        for (let c = 0; c < 14; c++) for (let r = 0; r < 3; r++) d.rect(24 + c * 11, y + r * 11, 9.5, 9.5, { fill: p > 0 ? tone(i * 60 + c * 3 + r) : G0 });
        d.rect(35, y + 5, 131, 21, { fill: "#fff", a: .92 }); d.txt(n, 101, y + 16, { align: "center", bold: true, size: 12 });
        if (p > 0 && p < 1) d.rect(24 + p * 143, y - 2, 11, 35, { stroke: RED, lw: 1.8 });
        d.arrow(188, y + 16, 214, { a: p > 0 ? 1 : .25 }); d.txt(w, 226, y + 16, { color: ok > .5 ? G3 : MUT, a: p > 0 ? 1 : .45 }); d.txt("✓", 530, y + 16, { size: 15, bold: true, color: Z, align: "center", a: ok }); });
      d.line(226, 256, 542, 256, { color: G1 }); d.txt("YES", 226, 277, { mono: true, size: 18, bold: true, color: Z, a: seg(t, 5400, 5800) });
    }],
};

for (const box of document.querySelectorAll(".fpx")) {
  const [LH, END, scene] = SCENES[box.dataset.show];
  box.innerHTML = `<canvas aria-hidden="true"></canvas>${still ? "" : `<button type="button">Pause</button>`}`;
  const cv = box.querySelector("canvas"), ctx = cv.getContext("2d"), btn = box.querySelector("button");
  let sc = 1, t = still ? END : 0, last = 0, raf = 0, paused = still;
  const d = pen(ctx, () => sc < .8 ? 1.3 : 1);
  const draw = () => { ctx.clearRect(0, 0, LW, LH); scene(d, t); };
  const size = () => { const w = cv.clientWidth || LW, r = devicePixelRatio || 1; sc = w / LW; cv.width = Math.round(w * r); cv.height = Math.round(LH * sc * r);
    cv.style.height = `${LH * sc}px`; ctx.setTransform(r * sc, 0, 0, r * sc, 0, 0); draw(); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const tick = now => { t = Math.min(END, t + Math.min(50, now - last)); last = now; draw(); if (t < END) raf = requestAnimationFrame(tick); else { raf = 0; btn.textContent = "Replay"; } };
  const go = () => { if (raf || paused) return; if (t >= END) t = 0; btn.textContent = "Pause"; last = performance.now(); raf = requestAnimationFrame(tick); };
  if (btn) btn.onclick = () => { if (raf) { paused = true; btn.textContent = "Play"; stop(); } else { paused = false; go(); } };
  addEventListener("resize", size); size();
  new IntersectionObserver(([e]) => e.isIntersecting ? go() : stop(), { threshold: .35 }).observe(box);
}
}
