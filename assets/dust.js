// The page's ground and air, behind the content: a strip of moss and soil along the bottom of the
// window for the bonsai to stand on, pale pixel dust drifting up, and now and then a leaf that comes
// off the bonsai and drifts left across the page.
{
const cv = document.getElementById("dust"), g = cv.getContext("2d"), CELL = 8, dust = [], leaves = [];
const SHADES = ["#efede7", "#ebe9e2", "#e4efe8", "#d6ebdd"];
const MOSS = ["#45a56a", "#2e8a53", "#6cc489", "#1e6b3f"], SOIL = ["#5c3f2e", "#7a563f", "#4a3324"];
const LEAF = ["#2e8a53", "#45a56a", "#6cc489", "#9fdcb2"];
const PETAL = ["#f8cfd9", "#f3bfcc", "#eaabbb"];
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const px = (x, y, c) => { g.fillStyle = c; g.fillRect(Math.floor(x), Math.floor(y), 1, 1); };

function draw() {
  const cols = Math.floor(innerWidth / CELL), rows = Math.floor(innerHeight / CELL);
  if (cv.width !== cols || cv.height !== rows) { cv.width = cols; cv.height = rows; }
  g.clearRect(0, 0, cols, rows);

  if (dust.length < 50 && Math.random() < .2)
    dust.push({ x: Math.random() * cols, y: rows - 3, v: .02 + Math.random() * .05, c: SHADES[Math.floor(Math.random() * SHADES.length)] });
  for (const d of dust) { d.y -= d.v; d.x += Math.sin(d.y / 9) * .02; px(d.x, d.y, d.c); }
  dust.splice(0, dust.length, ...dust.filter(d => d.y > 0));

  // a leaf leaves the bonsai (bottom right) every few seconds and drifts left, sinking slowly
  const size = window.gardenCell / 6; // 0 when the window has no room for the garden
  if (size && leaves.length < 6 && Math.random() < .012)
    leaves.push({ x: cols - (16 + Math.random() * 20) * size, y: rows - (17 + Math.random() * 9) * size, t: 0, c: LEAF[Math.floor(Math.random() * 4)] });
  // and petals come off the cherry (bottom left) and drift right
  if (size && performance.now() > 6000 && leaves.length < 14 && Math.random() < .03) // once it is in bloom
    leaves.push({ x: (3 + Math.random() * 38) * size, y: rows - (24 + Math.random() * 12) * size, t: 0, c: PETAL[Math.floor(Math.random() * 3)], right: true });
  for (const l of leaves) { l.t += 1; l.x += l.right ? .16 : -.18; l.y += .04 + Math.sin(l.t / 14) * .05; px(l.x, l.y, l.c); }
  leaves.splice(0, leaves.length, ...leaves.filter(l => l.x > 0 && l.x < cols && l.y < rows - 3));

}

// The ground: a ragged line of moss on a strip of soil, the full width of the window, drawn on its
// own strip above the content so it runs unbroken under the bonsai.
const ground = document.getElementById("ground"), gg = ground.getContext("2d");
function drawGround() {
  const cols = Math.floor(innerWidth / CELL);
  ground.width = cols; ground.height = 3;
  const put = (x, y, c) => { gg.fillStyle = c; gg.fillRect(x, y, 1, 1); };
  for (let x = 0; x < cols; x++) {
    put(x, 2, SOIL[Math.floor(rnd(x) * 3)]);
    put(x, 1, rnd(x + 99) > .25 ? MOSS[Math.floor(rnd(x + 7) * 4)] : SOIL[1]);
    if (rnd(x + 31) > .82) put(x, 0, MOSS[Math.floor(rnd(x + 13) * 4)]);
  }
}
drawGround();
addEventListener("resize", drawGround);
setInterval(draw, 60);
}
