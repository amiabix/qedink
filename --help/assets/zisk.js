// What runs inside one stories15M proof, drawn as it happens: inputs arrive, get fingerprinted, each token goes
// through the 6 layers (the dot_bf16 multiplies sweep, attention reads the KV cache, the token's K and V become a
// new cache row), the scores pick the next token until a sentence end, the outputs are fingerprinted, published,
// and linked to the next proof. Plays once it scrolls into view. Markup: <div class="zk"></div>.
{
const Z = "#1e6b3f", G0 = "#e8f2eb", G1 = "#a9d9b8", G2 = "#45a56a", G3 = "#14532d", RED = "#b8321a", MUT = "#7c8a80";
const LW = 560, LH = 300;                       // drawing size; scaled to the column
const clamp = t => t < 0 ? 0 : t > 1 ? 1 : t;
const ease = t => 1 - Math.pow(1 - clamp(t), 3);
const seg = (t, a, b) => ease((t - a) / (b - a)); // progress of a sub-step running from a to b ms
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const bytes = h => h.match(/../g).map(x => parseInt(x, 16));
const MODEL = bytes("42c3788508ea8e80cdc4b031fed3f132411e98578a3bd0dbd8208b66559d70a8");
const KVIN = bytes("df3f619804a92fdb4057192dc43dd748ea778adc52bc498ce80524c014b81119");
// the Pip sentence's own story_out and kv_out (assets/evidence/stories15m-pip-sentence.txt)
const STORY = bytes("f401a4989a4007081f86887ebf19eafc9f6d2203728a47f715461983c581f66f");
const KVOUT = bytes("080fea887688f24d84ad8f5f4ffc55800e8a832d26eed1efb96f321c248a40df");
const css = getComputedStyle(document.documentElement);
const SERIF = css.getPropertyValue("--serif").trim() || "serif";
const MONO = '"SF Mono", Menlo, monospace'; // canvas cannot use ui-monospace from --mono
// a few of the sentence's real tokens: the start of your line (red), and of the reply (green), which ends at "."
const LINE = ["␣Once", "␣upon", "␣a", "␣time"], REPLY = ["␣P", "ip", "."];

const SCENES = [
  ["What goes in", "The guest reads four inputs, and only one of them, the previous story fingerprint, also appears in the public output, as story_in.", 3600],
  ["Fingerprint what came in", "The guest hashes the weights and the empty cache, and both fingerprints shown are this sentence's real bytes.", 4000],
  ["Multiply on dot_bf16", "Each weight multiply is one dot_bf16 call per output number, which rounds the token's numbers to BF16, multiplies them by a row of BF16 weights, sums exactly and rounds once to FP32.", 7600],
  ["Repeat for each layer", "Every layer runs the same nine steps, with its seven weight matrices on dot_bf16 and the rest in FP32, while attention reads the KV cache and the token's K and V join it as a new row, and then the next token goes through all six layers again.", 7400],
  ["Pick the next token", "The classifier adds 32,000 dot_bf16 calls, one score per token, and the highest wins, joins the reply and adds its K and V to the cache, round after round until a sentence end, 17 tokens for our sentence.", 5400],
  ["Fingerprint what goes out", "The story plus the reply becomes story_out, and the grown cache becomes kv_out.", 4200],
  ["Publish", "The guest commits 164 bytes, and with them comes a 412,800-byte proof that checks in milliseconds.", 4200],
  ["Link to the next proof", "The next proof has to start from exactly these outputs, with the same model.", 3800],
];

for (const box of document.querySelectorAll(".zk")) {
  box.innerHTML = `<canvas></canvas><div class="zk-ctl"><div class="zk-bar">${SCENES.map(([h], i) =>
      `<button aria-label="Step ${i + 1}: ${h}"></button>`).join("")}</div><button class="zk-pause">Pause</button></div>
    <div class="zk-cap"><b></b><div><h5></h5><p></p></div></div>`;
  const cv = box.querySelector("canvas"), ctx = cv.getContext("2d"), bars = [...box.querySelectorAll(".zk-bar button")];
  const [num, head, line] = ["b", "h5", "p"].map(s => box.querySelector(`.zk-cap ${s}`)), cap = box.querySelector(".zk-cap");
  let k = 0, t0 = 0, running = false, raf = 0, sc = 1, paused = false, held = 0;

  function size() {
    const w = cv.clientWidth || LW, dpr = devicePixelRatio || 1;
    sc = w / LW; cv.width = Math.round(w * dpr); cv.height = Math.round(LH * sc * dpr); cv.style.height = `${LH * sc}px`;
    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, 0, 0);
  }

  // ---- drawing helpers, in drawing units ----
  const big = () => sc < .8 ? 1.3 : 1;            // on a phone the drawing shrinks, so text is drawn larger
  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
  const rect = (x, y, w, h, { fill, stroke, lw = 1.2, dash, r = 0, a = 1 } = {}) => {
    ctx.save(); ctx.globalAlpha *= a; rr(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.setLineDash(dash || []); ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
    ctx.restore();
  };
  const txt = (s, x, y, { size = 12.5, color = G3, align = "left", bold = false, mono = false, a = 1 } = {}) => {
    ctx.save(); ctx.globalAlpha *= a; ctx.font = `${bold ? "600 " : ""}${(mono ? size - 1.5 : size) * big()}px ${mono ? MONO : SERIF}`; ctx.fillStyle = color;
    ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillText(s, x, y); ctx.restore();
  };
  const sq = (x, y, s, c, a = 1) => { ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = c; ctx.fillRect(x, y, s, s); ctx.restore(); };
  const shade = b => b < 0 ? G0 : `rgb(${Math.round(232 - b * .78)},${Math.round(242 - b * .55)},${Math.round(235 - b * .72)})`;
  // a 32-byte fingerprint as two rows of 16 cells, filled up to `p`
  const strip = (x, y, bs, p = 1, cell = 7) => bs.forEach((b, i) =>
    sq(x + (i % 16) * (cell + 1), y + Math.floor(i / 16) * (cell + 1), cell, i < bs.length * p ? shade(b) : "#f3f5f3"));
  const press = (x, y, hot) => {
    rect(x, y, 84, 30, { fill: hot ? Z : G3 });
    if (hot) rect(x - 3, y - 3, 90, 36, { stroke: G1, lw: 2 });
    txt("SHA-256", x + 42, y + 15, { color: "#fff", align: "center", bold: true });
  };
  const chip = (x, y, s, { c = Z, a = 1 } = {}) => {
    ctx.save(); ctx.font = `${9.5 * big()}px ${MONO}`; const w = Math.max(20, ctx.measureText(s).width + 12); ctx.restore();
    rect(x, y, w, 20, { fill: "#fff", stroke: c, lw: 1.2, a }); txt(s, x + w / 2, y + 10, { size: 11, mono: true, color: c, align: "center", a }); return w;
  };
  const arrow = (x1, y, x2, a = 1) => {
    ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = G2; ctx.fillStyle = G2; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2 - 5, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x2, y); ctx.lineTo(x2 - 6, y - 4); ctx.lineTo(x2 - 6, y + 4); ctx.fill(); ctx.restore();
  };
  // the ZisK boundary: everything inside it is proven; a tag on its edge says so
  const zone = (x, w) => {
    rect(x, 14, w, LH - 20, { stroke: G2, lw: 1.5 });
    ctx.save(); ctx.font = `600 ${11.5 * big()}px ${SERIF}`; const tw = ctx.measureText("inside ZisK, proven").width + 14; ctx.restore();
    rect(x + 12, 7, tw, 14, { fill: Z }); txt("inside ZisK, proven", x + 19, 14, { size: 11.5, color: "#fff", bold: true });
  };
  const outside = (s, x) => txt(s, x, 14, { size: 11.5, color: MUT, bold: true });
  const frame = () => zone(6, LW - 12);
  const label = (s, x, y, a = 1) => txt(s, x, y, { size: 11.5, color: MUT, a });
  const title = (s, x, y, a = 1, color = G3) => txt(s, x, y, { size: 13, bold: true, color, a });
  const weights = (x, y, cols, eaten = 0, rows = 8) => {
    for (let c = Math.ceil(eaten); c < cols; c++) for (let r = 0; r < rows; r++) sq(x + c * 9, y + r * 9, 8, [G1, G2, Z][Math.floor(rnd(c * 9 + r) * 3)]);
  };
  // the KV cache: one row per token, its K and V; `fresh` lands green, attention can light rows
  const cache = (x, y, names, { fresh = -1, reads = null, a = 1, max = 9 } = {}) => {
    title("KV cache", x, y, a); txt("K", x + 79, y, { size: 10, color: MUT, align: "center", a }); txt("V", x + 133, y, { size: 10, color: MUT, align: "center", a });
    const shown = names.slice(-max);
    shown.forEach((n, i) => {
      const yy = y + 14 + i * 15, idx = names.length - shown.length + i, isNew = idx === fresh, lit = reads ? reads(idx) : 0;
      txt(n, x, yy + 5, { size: 11, mono: true, color: n === "BOS" ? MUT : LINE.includes(n) ? RED : Z, a });
      for (const [dx, w] of [[54, 50], [108, 50]]) rect(x + dx, yy, w, 10, { fill: isNew ? G2 : lit ? `rgba(69,165,106,${.25 + .6 * lit})` : G0, a });
    });
    if (names.length > max) label(`+${names.length - max} earlier`, x, y + 14 + shown.length * 15 + 4, a);
    return y + 14 + shown.length * 15;
  };

  // ---- scenes: each draws the whole picture at time t (ms) into the scene ----
  const S = [
    t => { // what goes in: the prover's private inputs cross into ZisK
      zone(226, LW - 232); outside("outside ZisK, guest inputs", 14);
      const items = [
        ["weights file", "30,390,944 bytes, BF16", (x, y) => weights(x, y, 14, 0, 3)],
        ["KV cache so far", "empty: no tokens yet", (x, y) => rect(x, y, 150, 22, { stroke: G1, dash: [3, 3] })],
        ["story so far", "32 bytes, all zero", (x, y) => strip(x, y, Array(32).fill(0))],
        ["your line", "token IDs", (x, y) => { let cx = x; for (const s of LINE) cx += chip(cx, y, s, { c: RED }) + 4; }],
      ];
      items.forEach(([name, sub, draw], i) => {
        const p = seg(t, 700 + i * 350, 1400 + i * 350), x0 = 14 + p * 232, y0 = 40 + i * 64;
        title(name, x0, y0); label(sub, x0, y0 + 13); draw(x0, y0 + 24);
      });
    },
    t => { // fingerprint what came in
      frame();
      const eat = 14 * seg(t, 300, 2300);
      title("weights file", 30, 36); weights(30, 52, 14, eat);
      for (let c = 0; c < 14; c++) { const p = clamp(eat - c); if (p > 0 && p < 1) for (let r = 0; r < 8; r++) sq(30 + c * 9 + p * (226 - 30 - c * 9), 52 + r * 9, 8, G2, 1 - p); }
      press(226, 72, eat > 0 && eat < 14); arrow(314, 88, 344, seg(t, 300, 600));
      title("model_hash", 352, 60, seg(t, 600, 900)); txt("42c3…70a8", 530, 60, { mono: true, size: 11, color: MUT, align: "right", a: seg(t, 2200, 2500) });
      strip(352, 74, MODEL, seg(t, 600, 2400));
      const q = seg(t, 2600, 3500), a = seg(t, 2400, 2700);
      title("KV cache + position count", 30, 178, a); rect(30, 194, 160, 26, { stroke: G1, dash: [3, 3], a });
      txt("0 positions, empty", 110, 207, { size: 10, color: MUT, align: "center", a });
      press(226, 192, q > 0 && q < 1); arrow(314, 208, 344, q);
      title("kv_in", 352, 180, q); txt("df3f…1119", 530, 180, { mono: true, size: 11, color: MUT, align: "right", a: seg(t, 3400, 3700) });
      strip(352, 194, KVIN, q);
    },
    t => { // one weight multiply, as dot_bf16 calls: one call per output number
      frame();
      const N = 12, slow = 3, rowAt = r => r < slow ? 900 + r * 1500 : 900 + slow * 1500 + (r - slow) * 160;
      const r = Math.max(-1, [...Array(N).keys()].filter(i => t >= rowAt(i)).pop() ?? -1), rt = t - rowAt(Math.max(r, 0));
      const fast = r >= slow, bf = seg(t, 200, 800);
      // the token's numbers, rounded to BF16 once
      title("token", 24, 30); txt("as BF16", 24, 45, { size: 11.5, color: RED, a: bf });
      for (let i = 0; i < N; i++) {
        sq(30, 54 + i * 15, 12, [G1, G2, Z][Math.floor(rnd(i + 3) * 3)]);
        if (bf > 0) rect(29, 53 + i * 15, 14, 14, { stroke: RED, lw: 1.2, a: bf });
      }
            // the weights, BF16; the row being used lights red
      title("weights", 90, 30); label("BF16, one row each", 90, 45);
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) sq(90 + j * 11, 54 + i * 15, 10, i === r ? RED : [G0, G1, G2][Math.floor(rnd(i * 13 + j) * 3)]);
      // products, then the exact sum, then one rounding
      if (r >= 0) {
        const pr = fast ? 1 : seg(rt, 0, 600), sum = fast ? 1 : seg(rt, 600, 1000), rnd1 = fast ? 1 : seg(rt, 1000, 1300);
        if (!fast) {
          title("multiply", 238, 30, pr); label("pair by pair", 238, 45, pr);
          for (let j = 0; j < N; j++) if (j < pr * N) sq(238 + j * 9, 55 + r * 15, 8, G2, 1 - sum * .7);
          title("exact sum", 356, 30, sum); rect(356, 52 + r * 15, 64, 14, { stroke: Z, a: sum });
          rect(357, 53 + r * 15, 62 * sum, 12, { fill: G1, a: sum }); label("no rounding", 356, 45, sum);
          txt("round once", 450, 49 + r * 15, { size: 10.5, color: MUT, align: "center", a: rnd1 }); arrow(424, 59 + r * 15, 478, rnd1);
        }
      }
      // the output: one FP32 number per call
      title("result", 486, 30); label("FP32", 486, 45);
      for (let i = 0; i < N; i++) {
        const done = i < r || (i === r && (fast || t - rowAt(i) > 1300));
        sq(486, 54 + i * 15, 12, done ? Z : "#f3f5f3");
      }
      const total = t > rowAt(N - 1) + 300;
      txt(total ? "one call per output number: 2,976 per layer, 17,856 per token" : "one dot_bf16 call: one row of weights times the token's numbers",
        LW / 2, 272, { size: 12.5, color: total ? Z : MUT, align: "center", bold: total });
    },
    t => { // the same sequence in every layer, then again for every token
      frame();
      const ops = [["RMSNorm", 0], ["Q, K, V", 1], ["RoPE", 0], ["attention", 0], ["Wo", 1], ["RMSNorm", 0], ["W1, W3", 1], ["SwiGLU", 0], ["W2", 1]];
      const per = 1000, start = 300, lay = Math.floor((t - start) / per), lt = ((t - start) % per) / per, on = lay >= 0 && lay < 6;
      const done = t > start + 6 * per, cur = on ? Math.floor(lt * ops.length) : -1;
      chip(26, 22, "␣time", { c: RED }); label("one token, every layer:", 84, 32);
      // the layer's steps; green ones are dot_bf16 calls, the rest FP32
      let x = 26; const xs = [];
      ctx.save(); ctx.font = `${11.5 * big()}px ${SERIF}`;
      for (const [n, mm] of ops) { const w = ctx.measureText(n).width + 14; xs.push([x, w]); x += w + 6; }
      ctx.restore();
      const sx = (LW - 26 - x) / 2; // centre the strip
      ops.forEach(([n, mm], i) => {
        const [ox, w] = xs[i], X = ox + sx, act = i === cur;
        rect(X, 50, w, 24, { fill: mm ? (act ? Z : G1) : act ? G0 : "#fff", stroke: mm ? null : act ? Z : G1, lw: act ? 1.6 : 1 });
        txt(n, X + w / 2, 62, { size: 11.5, align: "center", color: mm ? (act ? "#fff" : G3) : act ? Z : MUT, bold: act });
        if (act) rect(X, 78, w, 3, { fill: RED });
      });
      ctx.save(); sq(26 + sx, 96, 9, G1); ctx.restore(); label("dot_bf16", 40 + sx, 100);
      rect(110 + sx, 96, 9, 9, { stroke: G1 }); label("FP32", 124 + sx, 100);
      // which layer, and what repeats
      title("layers", 26, 140);
      for (let i = 0; i < 6; i++) {
        const act = i === lay, past = i < lay || done;
        rect(26 + i * 40, 152, 34, 22, { fill: act ? G0 : past ? G2 : "#fff", stroke: act ? Z : past ? null : G1, lw: act ? 1.6 : 1 });
        txt(String(i + 1), 43 + i * 40, 163, { size: 10, align: "center", color: past && !act ? "#fff" : act ? Z : MUT, bold: act });
      }
      label("the same steps, 6 times", 26, 190);
      if (done) title("↺ then all 6 layers again for the next token", 26, 236, seg(t, start + 6 * per, start + 6 * per + 400), RED);
      // attention reads the cache; at the end this token's K and V land as a new row
      const names = ["BOS", ...LINE.slice(0, 3)], all = done ? [...names, "␣time"] : names, reading = cur === 3;
      cache(330, 140, all, { fresh: done ? all.length - 1 : -1, reads: reading ? j => .3 + .7 * rnd(j + lay * 7) : null });
      if (reading) { const [ox, w] = xs[3]; for (let j = 0; j < names.length; j++) {
        ctx.save(); ctx.strokeStyle = G2; ctx.globalAlpha = .25 + .5 * rnd(j + lay * 7); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(ox + sx + w / 2, 82); ctx.lineTo(384, 158 + j * 15); ctx.stroke(); ctx.restore(); } }
      if (cur === 1) label("its K and V go into the cache", 330, 128);
    },
    t => { // pick the next token, until a sentence end
      frame();
      const R = 1750, round = Math.min(2, Math.floor(t / R)), rt = t - round * R, N = 120, win = [84, 27, 101][round];
      title("scores for all 32,000 tokens", 26, 30);
      for (let i = 0; i < N; i++) {
        if (i >= N * seg(rt, 0, 700)) break;
        const h = i === win ? 74 : 8 + rnd(i + round * 211) * 46;
        ctx.fillStyle = i === win && rt > 800 ? RED : G1; ctx.fillRect(26 + i * 2.6, 124 - h, 1.8, h);
      }
      if (rt > 800) txt("highest", 26 + win * 2.6 + 1, 42, { size: 10, color: RED, align: "center", bold: true });
      title("reply", 26, 156); let x = 26;
      for (let i = 0; i <= round; i++) {
        if (i === round && rt < 1000) break;
        const p = i === round ? seg(rt, 1000, 1300) : 1;
        if (i === 2) x += chip(x, 170, "…", { c: MUT }) + 4;
        ctx.save(); ctx.translate(0, (1 - p) * -36); x += chip(x, 170, REPLY[i], { a: p }) + 4; ctx.restore();
      }
      const added = round + (rt > 1300 ? 1 : 0), names = ["BOS", ...LINE, "…", ...REPLY.slice(0, added)];
      if (added === 3) names.splice(names.length - 1, 0, "…");
      cache(330, 150, names, { fresh: rt > 1300 ? names.length - 1 : -1, max: 7 });
      const last = round === 2 && rt > 1300;
      if (rt > 1300) title(last ? "a sentence end: stop" : "↺ back through the 6 layers", 26, 214, 1, last ? RED : Z);
    },
    t => { // fingerprint what goes out
      frame();
      const p1 = seg(t, 500, 2000), p2 = seg(t, 2300, 3700), a2 = seg(t, 2000, 2300);
      title("story so far + your line + reply", 26, 32);
      strip(26, 44, Array(32).fill(0), 1, 3); let x = 96;
      for (const s of LINE) x += chip(x, 44, s, { c: RED, a: 1 - p1 * .5 }) + 3;
      x += chip(x, 44, "…", { c: MUT, a: 1 - p1 * .5 }) + 3;
      for (const s of REPLY) x += chip(x, 44, s, { a: 1 - p1 * .5 }) + 3;
      press(226, 80, p1 > 0 && p1 < 1); arrow(314, 96, 344, p1);
      title("story_out", 352, 82, p1); txt("f401…f66f", 530, 82, { mono: true, size: 11, color: MUT, align: "right", a: seg(t, 1900, 2200) });
      strip(352, 96, STORY, p1);
      cache(26, 150, ["BOS", ...LINE, "…", "␣P", "ip", "…", "."], { a: a2 * (1 - p2 * .4), max: 6 });
      press(226, 196, p2 > 0 && p2 < 1); arrow(314, 212, 344, p2);
      title("kv_out", 352, 198, p2); txt("080f…40df", 530, 198, { mono: true, size: 11, color: MUT, align: "right", a: seg(t, 3600, 3900) });
      strip(352, 212, KVOUT, p2);
    },
    t => { // publish: the output and the proof form inside, then leave ZisK
      zone(6, 296); outside("outside ZisK, public", 318);
      const out = seg(t, 2700, 3500);
      ctx.save(); ctx.translate(300 * out, 0);
      title("public output, 164 bytes", 20, 40);
      [["model_hash", 32], ["story_in", 32], ["story_out", 32], ["kv_in", 32], ["kv_out", 32], ["position", 4]].forEach(([n, b], i) => {
        const p = seg(t, 200 + i * 250, 450 + i * 250);
        label(n, 20, 60 + i * 20, p); rect(104, 54 + i * 20, b * 4, 12, { fill: i % 2 ? G2 : Z, a: p });
      });
      const q = seg(t, 1700, 2600), cx = 150, cy = 218;
      for (let i = 0; i < 64; i++) {
        const sx = 20 + rnd(i) * 260, sy = 180 + rnd(i + 99) * 90, tx = cx - 32 + (i % 8) * 8, ty = cy - 32 + Math.floor(i / 8) * 8;
        sq(sx + (tx - sx) * q, sy + (ty - sy) * q, 7, q < 1 ? G1 : Z, t > 1600 ? 1 : 0);
      }
      txt("proof, 412,800 bytes", cx, cy + 46, { bold: true, align: "center", a: seg(t, 2400, 2700) });
      ctx.restore();
      txt("✓ checked in about 20 ms", 450, 282, { bold: true, color: Z, align: "center", a: seg(t, 3500, 3900) });
    },
    t => { // link to the next proof, on the verifier's side
      outside("outside ZisK, the verifier", 14);
      const card = (x, name, a = 1) => { rect(x, 36, 220, 190, { stroke: G1, a }); title(name, x + 14, 54, a); };
      card(30, "proof n"); card(310, "proof n+1", seg(t, 200, 600));
      label("story_out", 44, 86); strip(44, 98, STORY); label("kv_out", 44, 150); strip(44, 162, KVOUT);
      label("story_in", 324, 86, seg(t, 200, 600)); label("kv_in", 324, 150, seg(t, 200, 600));
      const p = seg(t, 800, 2100);
      if (p > 0) { ctx.save(); ctx.translate(280 * p, 0); strip(44, 98, STORY); strip(44, 162, KVOUT); ctx.restore(); }
      txt("=", 280, 134, { size: 18, bold: true, color: RED, align: "center", a: seg(t, 2100, 2400) });
      label("same model_hash, sentence after sentence", 160, 252, seg(t, 2400, 2800));
    },
  ];

  function show(i) {
    k = i; t0 = performance.now();
    cap.classList.remove("in"); void cap.offsetWidth; cap.classList.add("in");
    num.textContent = i + 1; head.textContent = SCENES[i][0]; line.textContent = SCENES[i][1];
    bars.forEach((b, j) => b.classList.toggle("on", j <= i));
  }
  function tick(now) {
    if (!running) return;
    let t = now - t0;
    if (t > SCENES[k][2] + 800) { show((k + 1) % SCENES.length); t = 0; }
    ctx.clearRect(0, 0, LW, LH); S[k](t);
    raf = requestAnimationFrame(tick);
  }
  const start = () => { if (running) return; running = true; size(); show(0); raf = requestAnimationFrame(tick); };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  // reader-paced: pause holds the current frame; a step marker jumps to that step (shown complete while paused)
  const btn = box.querySelector(".zk-pause");
  btn.onclick = () => {
    paused = !paused; btn.textContent = paused ? "Play" : "Pause";
    if (paused) { held = performance.now() - t0; stop(); }
    else { running = true; t0 = performance.now() - held; raf = requestAnimationFrame(tick); }
  };
  bars.forEach((b, i) => b.onclick = () => {
    show(i);
    if (paused) { held = SCENES[i][2]; ctx.clearRect(0, 0, LW, LH); S[i](held); }
  });
  addEventListener("resize", () => { if (running) size(); });
  box.show = show;                                // lets a page script (or a screenshot) jump to a scene
  size(); show(0); S[0](0);
  new IntersectionObserver(([e]) => e.isIntersecting ? (paused || start()) : stop(), { threshold: .35 }).observe(box);
}
}
