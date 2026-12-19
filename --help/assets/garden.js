// Charts as potted pixel plants: each plant's height is its value against the tallest one, and the
// plants grow when the chart scrolls into view. Data: <div class="garden" data-plants='[[label, value, shown, note], ...]'>.
{
const LEAF = ["#1e6b3f", "#2a8150", "#3c9862"], STEM = "#165232", POT = "#14532d", RIM = "#45a56a", BLOOM = "#8fd3a6";
const COLS = 11, ROWS = 30;
const ease = x => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);

function plant(cv, frac, k, seed) {
  const g = cv.getContext("2d"), px = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
  g.clearRect(0, 0, COLS, ROWS);
  const cx = 5, base = ROWS - 5;
  for (let r = 0; r < 4; r++) for (let x = -3 + Math.floor(r / 2); x <= 3 - Math.floor(r / 2); x++) px(cx + x, base + 1 + r, r ? POT : RIM);
  const h = Math.max(1, Math.round((base - 4) * frac * ease(k)));
  for (let y = 0; y < h; y++) {
    px(cx, base - y, STEM);
    if (y > 1 && y % 3 === 0) { const s = (y / 3 + seed) % 2 ? 1 : -1; px(cx + s, base - y, LEAF[y % 3]); px(cx + 2 * s, base - y - 1, LEAF[(y + 1) % 3]); }
  }
  if (k >= 1) { const top = base - h;
    for (const [dx, dy, c] of [[0, -1, BLOOM], [-1, 0, LEAF[0]], [1, 0, LEAF[0]], [0, 0, BLOOM], [-1, -1, LEAF[1]], [1, -1, LEAF[1]], [0, -2, LEAF[2]]]) px(cx + dx, top + dy, c); }
}

for (const garden of document.querySelectorAll(".garden")) {
  const items = JSON.parse(garden.dataset.plants), max = Math.max(...items.map(i => i[1]));
  for (const [label, , shown, note] of items) {
    const item = document.createElement("div");
    item.className = "plant";
    item.innerHTML = `<div class="val"></div><canvas width="${COLS}" height="${ROWS}"></canvas><div class="lab"></div><div class="note"></div>`;
    item.querySelector(".val").textContent = shown;
    item.querySelector(".note").textContent = note;
    const lab = item.querySelector(".lab");
    label.split(/<br\s*\/?>/i).forEach((line, i) => {
      if (i) lab.append(document.createElement("br"));
      lab.append(line);
    });
    garden.append(item);
  }
  const canvases = [...garden.querySelectorAll("canvas")];
  canvases.forEach((c, i) => plant(c, items[i][1] / max, 0, i));
  new IntersectionObserver((entries, obs) => {
    if (!entries[0].isIntersecting) return; obs.disconnect();
    const t0 = performance.now();
    const step = () => { const t = (performance.now() - t0) / 1000;
      canvases.forEach((c, i) => plant(c, items[i][1] / max, (t - i * .25) / 1.6, i));
      if (t < 1.6 + canvases.length * .25 + .1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }, { threshold: .4 }).observe(garden);
}
}
