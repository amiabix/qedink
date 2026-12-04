// A pixel bonsai in the bottom-right corner, drawn as separate square cells: a seed drops into a
// shallow pot, a thick twisting trunk rises, branches reach out, and five tiered pads of leaves fill
// in, lit from above (light on top, dark underneath), with air between them. Then a few leaves shimmer.
{
const cv = document.getElementById("pix"), g = cv.getContext("2d");
const COLS = 56, ROWS = 58, CELL = 10, GAP = 1;
cv.width = COLS * CELL; cv.height = ROWS * CELL;
// Leaves from lit (top) to shaded (bottom), and bark from shadow to highlight.
const LEAF = ["#c9efd5", "#9fdcb2", "#6cc489", "#45a56a", "#2e8a53", "#1e6b3f", "#14532d"];
const BARK = ["#3f2c21", "#5c3f2e", "#7a563f", "#9a7356"];
const POT = ["#2d2e3d", "#3a3c4e", "#46485c"], MOSS = ["#2e8a53", "#45a56a"];
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const ease = x => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
const t0 = performance.now();
const cell = (x, y, c) => { g.fillStyle = c; g.fillRect(x * CELL, y * CELL, CELL - GAP, CELL - GAP); };

// Trunk: from the soil (row 39) up to row 9, swaying left and right, six cells wide at the base and
// two at the top, shaded dark on the left and lit on the right.
const trunk = [];
for (let y = 51; y >= 12; y--) {
  const k = (51 - y) / 39, c = 28 + 3.2 * Math.sin(k * Math.PI * 1.6) - 1.5 * k, w = Math.max(2, Math.round(6.5 - 4.5 * k));
  trunk.push([Math.round(c - w / 2), y, w]);
}
const at = y => trunk[51 - y];
// Branches: from the trunk out to each pad, drooping slightly, two cells thick near the trunk.
const reach = (y0, x1, y1) => { const [tx, , tw] = at(y0), x0 = x1 < tx ? tx : tx + tw - 1, n = Math.abs(x1 - x0), p = [];
  for (let i = 1; i <= n; i++) { const f = i / n; p.push([x0 + Math.sign(x1 - x0) * i, Math.round(y0 + (y1 - y0) * f + Math.sin(f * Math.PI) * 1.2)]); } return p; };
// Pads: [centre x, centre y, half width, half height] and the branch that feeds each one.
const pads = [[28, 9, 10.5, 3.6], [14, 20, 9, 3.2], [42, 23, 9.5, 3.2], [9, 33, 8.5, 3], [46, 36, 8.5, 3]];
const branches = [reach(14, 28, 11), reach(25, 15, 22), reach(28, 41, 25), reach(37, 9, 35), reach(40, 45, 38)];
const padCells = pads.map(([cx, cy, rx, ry], p) => {
  const cells = [];
  for (let y = Math.floor(cy - ry * 1.3); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
    const above = y < cy, d = ((x - cx) / rx) ** 2 + ((y - cy) / (ry * (above ? 1.25 : .85))) ** 2;
    // a cloud: domed top with small bumps, flatter bottom
    const bump = above ? (rnd(Math.floor(x / 2) + p * 31) - .5) * .5 : 0;
    if (d > 1 + bump || x < 0 || x >= COLS || y < 0) continue;
    const lit = (y - (cy - ry * 1.25)) / (ry * 2.1);                 // 0 at the top, 1 at the bottom
    const shade = Math.max(0, Math.min(LEAF.length - 1, Math.round(lit * 5.4 + (rnd(x * 13 + y * 7 + p) - .5) * 1.6)));
    cells.push([x, y, shade, Math.hypot(x - cx, (y - cy) * 2)]);
  }
  return cells.sort((a, b) => a[3] - b[3]);
});

function draw() {
  g.clearRect(0, 0, cv.width, cv.height);
  const t = (performance.now() - t0) / 1000;

  // a wide, shallow pot on two feet, with moss on the soil
  for (let x = 12; x <= 44; x++) cell(x, 52, POT[2]);
  for (let r = 0; r < 3; r++) for (let x = 13 + r; x <= 43 - r; x++) cell(x, 53 + r, POT[r === 2 ? 0 : 1]);
  for (const x of [17, 18, 38, 39]) cell(x, 56, POT[0]);
  if (t > 1) for (let x = 16; x <= 40; x++) if (rnd(x) > .55) cell(x, 51, MOSS[x % 2]);

  if (t < 1) { cell(28, Math.round(-2 + 53 * ease(t)), BARK[2]); return; }

  const shown = Math.floor(ease((t - 1.1) / 2.6) * trunk.length);
  for (let i = 0; i < shown; i++) {
    const [x, y, w] = trunk[i];
    for (let k = 0; k < w; k++) cell(x + k, y, BARK[Math.min(3, Math.floor((k / Math.max(1, w - 1)) * 3.2 + (rnd(y * 7 + k) > .8 ? 1 : 0)))]);
  }

  branches.forEach((path, b) => {
    const n = Math.floor(ease((t - 3 - b * .35) / 1.1) * path.length);
    for (let k = 0; k < n; k++) { const [x, y] = path[k]; cell(x, y, BARK[1 + (k % 2)]); if (k < path.length * .45) cell(x, y + 1, BARK[0]); }
  });

  padCells.forEach((cells, p) => {
    const n = Math.floor(ease((t - 4 - p * .35) / 1.6) * cells.length);
    for (let k = 0; k < n; k++) {
      const [x, y, shade] = cells[k], i = x * 53 + y * 29 + p;
      // once grown, a few lit leaves catch the light now and then
      const glint = t > 8 && shade < 3 && Math.sin(t * .9 + rnd(i) * 40) > .97;
      cell(x, y, LEAF[glint ? 0 : shade]);
    }
  });
}
setInterval(draw, 80);
}
