// One token through the network, step by step: look up, matrix multiply, remember (KV cache),
// attend, transform, choose. Plays on its own once it scrolls into view; the step tabs jump to a step.
// Data (real stories260K values): <div class="tflow" data-d='{...}'>.
{
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shade = (v, m) => v >= 0 ? `rgba(30,107,63,${Math.min(1, .12 + Math.abs(v) / m * 1.4)})` : `rgba(184,50,26,${Math.min(1, .12 + Math.abs(v) / m * 1.4)})`;
const vec = (vals, m, cls = "") => `<div class="tf-vec ${cls}">${vals.map(v => `<i style="background:${shade(v, m)}"></i>`).join("")}</div>`;
const STEPS = ["look up", "multiply", "remember", "attend", "transform", "choose"];

for (const box of document.querySelectorAll(".tflow")) {
  const D = JSON.parse(box.dataset.d);
  const x16 = D.emb.slice(0, 16), xm = Math.max(...D.emb.map(Math.abs));
  box.innerHTML = `<div class="tf-tabs">${STEPS.map((s, i) => `<button data-i="${i}"><b>${i + 1}</b> ${s}</button>`).join("")}</div>
    <div class="tf-stage"></div><div class="tf-cap"></div>`;
  const stage = box.querySelector(".tf-stage"), cap = box.querySelector(".tf-cap"), tabs = [...box.querySelectorAll("button")];
  let run = 0;

  const scenes = [
    // 1. look up
    async (id) => {
      cap.textContent = `The token "␣g" is ID 298, and its row in the embedding table is a list of 64 numbers, 16 shown here, green for positive and red for negative.`;
      stage.innerHTML = `<div class="tf-row"><code class="tf-tok">␣g</code><span class="tf-ar">→</span><code class="tf-id">298</code><span class="tf-ar">→</span>
        <div class="tf-table">${Array.from({ length: 24 }, (_, i) => `<i class="${i === 14 ? "hit" : ""}"></i>`).join("")}<span>embedding table, 512 rows</span></div>
        <span class="tf-ar">→</span><div class="tf-col"><span class="tf-l">x</span>${vec(x16, xm, "v")}</div></div>`;
      await sleep(3800);
    },
    // 2. matrix multiply
    async (id) => {
      cap.textContent = `Each output number is one row of a weight table times x, multiplied number by number and added up, which turns x into q, the query, in 4,096 multiplies for this 64 × 64 table, a 16 × 16 corner of it shown.`;
      const W = D.wq.slice(0, 16), wm = .9;
      stage.innerHTML = `<div class="tf-row"><div class="tf-col"><span class="tf-l">W<sub>q</sub></span><div class="tf-mat">${W.map((r, i) => `<div class="tf-mr" data-r="${i}">${r.map(v => `<i style="background:${shade(v, wm)}"></i>`).join("")}</div>`).join("")}</div></div>
        <span class="tf-op">×</span><div class="tf-col"><span class="tf-l">x</span>${vec(x16, xm, "v")}</div><span class="tf-op">=</span>
        <div class="tf-col"><span class="tf-l">q</span><div class="tf-vec v out">${Array.from({ length: 16 }, () => "<i></i>").join("")}</div></div></div>`;
      const rows = stage.querySelectorAll(".tf-mr"), out = stage.querySelectorAll(".out i");
      for (let r = 0; r < 16; r++) {
        if (id !== run) return;
        rows[r].classList.add("on");
        const v = W[r].reduce((a, w, c) => a + w * x16[c], 0);
        out[r].style.background = shade(v, .5);
        await sleep(170);
        rows[r].classList.remove("on");
      }
      await sleep(1200);
    },
    // 3. remember
    async (id) => {
      cap.textContent = `The same multiply with two more tables makes k, the key, and v, the value, which are kept as a new row of the KV cache so later tokens can look back at "␣g" without recomputing it.`;
      const names = D.names;
      stage.innerHTML = `<div class="tf-row"><div class="tf-col"><span class="tf-l">k, v for "␣g"</span><div class="tf-kvnew"><div class="tf-vec plain">${"<i></i>".repeat(8)}</div><div class="tf-vec plain">${"<i></i>".repeat(8)}</div></div></div>
        <span class="tf-ar">→</span><div class="tf-cache"><span class="tf-l">KV cache, 1,280 bytes per token</span>${names.map((n, i) =>
          `<div class="tf-cr ${i === names.length - 1 ? "new" : ""}"><code></code><span class="k"></span><span class="vv"></span></div>`).join("")}</div></div>`;
      stage.querySelectorAll(".tf-cr code").forEach((node, i) => { node.textContent = names[i]; });
      await sleep(3800);
    },
    // 4. attend
    async (id) => {
      cap.textContent = `q is compared with every key in the cache, its own included, giving one score each, and softmax turns the scores into shares that add up to 1, so the new vector is that mix of the values.`;
      stage.innerHTML = `<div class="tf-att">${D.names.map((n, i) => `<div class="tf-ar2"><code></code><span class="s">${D.scores[i].toFixed(2)}</span>
        <span class="bar"><i></i></span><span class="w">${D.shares[i].toFixed(2)}</span></div>`).join("")}</div>`;
      stage.querySelectorAll(".tf-ar2 code").forEach((node, i) => { node.textContent = D.names[i]; });
      const rows = stage.querySelectorAll(".tf-ar2");
      for (const r of rows) { if (id !== run) return; r.classList.add("sc"); await sleep(110); }
      await sleep(500);
      rows.forEach((r, i) => { r.classList.add("sm"); r.querySelector(".bar i").style.width = `${D.shares[i] * 300}%`; });
      await sleep(3000);
    },
    // 5. transform, ×5 layers
    async (id) => {
      cap.textContent = `The feed-forward widens the 64 numbers to 172 with two tables, gates them, and brings them back to 64 with a third, and then the next of the 5 layers starts again from step 2.`;
      stage.innerHTML = `<div class="tf-row"><div class="tf-col"><span class="tf-l">64</span>${vec(x16, xm, "v")}</div><span class="tf-ar">→</span>
        <div class="tf-col"><span class="tf-l">172</span><div class="tf-vec v wide plain">${"<i></i>".repeat(43)}</div></div>
        <span class="tf-ar">→</span><div class="tf-col"><span class="tf-l">64</span><div class="tf-vec v plain">${"<i></i>".repeat(16)}</div></div>
        <div class="tf-layers">${[1, 2, 3, 4, 5].map(l => `<span data-l="${l}">layer ${l}</span>`).join("")}</div></div>`;
      const ls = stage.querySelectorAll(".tf-layers span");
      for (const l of ls) { if (id !== run) return; l.classList.add("on"); await sleep(650); }
      await sleep(900);
    },
    // 6. choose
    async (id) => {
      cap.textContent = `The final 64 numbers are compared with the rows of all 512 tokens, one score each, and the highest score is the next token, shown here as probabilities.`;
      stage.innerHTML = `<div class="tf-choose">${D.logits.map(([w, z], i) => `<div class="tf-ch"><code></code><span class="z">${z.toFixed(2)}</span>
        <span class="bar"><i></i></span><span class="p">${D.probs[i].toFixed(3)}</span></div>`).join("")}</div>
        <div class="tf-out">…a little g<b>ir</b></div>`;
      stage.querySelectorAll(".tf-ch code").forEach((node, i) => { node.textContent = D.logits[i][0]; });
      const rows = stage.querySelectorAll(".tf-ch");
      for (const r of rows) { if (id !== run) return; r.classList.add("sc"); await sleep(160); }
      await sleep(500);
      rows.forEach((r, i) => { r.classList.add("sm"); r.querySelector(".bar i").style.width = `${D.probs[i] * 100}%`; });
      await sleep(900);
      rows[0].classList.add("win"); stage.querySelector(".tf-out").classList.add("on");
      await sleep(2600);
    },
  ];

  async function play(from = 0) {
    const id = ++run;
    for (let i = from; ; i = (i + 1) % scenes.length) {
      tabs.forEach((t, k) => t.classList.toggle("on", k === i));
      await scenes[i](id);
      if (id !== run) return;
    }
  }
  tabs.forEach(t => t.onclick = () => play(+t.dataset.i));
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); play(); } }, { threshold: .3 }).observe(box);
}
}
