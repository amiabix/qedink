// The next-token figure, animated: for each step the text so far, the model's top candidates as
// probability bars growing from zero, the winner turning green and joining the text. Loops.
{
const sleep = ms => new Promise(r => setTimeout(r, ms));
const show = t => t.replace(/ /g, "␣");
for (const box of document.querySelectorAll(".nextanim")) {
  const data = JSON.parse(box.dataset.steps), steps = data.steps || data, start = data.start || "";
  box.innerHTML = `<div class="na-text"></div><div class="na-status"></div><div class="na-bars"></div><div class="na-count"></div>`;
  const text = box.querySelector(".na-text"), status = box.querySelector(".na-status"), bars = box.querySelector(".na-bars"), count = box.querySelector(".na-count");
  let started = false;
  async function play() {
    for (;;) {
      const prefix = document.createElement("span");
      prefix.className = start ? "na-you" : "na-start";
      prefix.textContent = start || "(start)";
      text.replaceChildren(prefix);
      for (let i = 0; i < steps.length; i++) {
        const top = steps[i].top;
        count.textContent = `token ${i + 1} of ${steps.length}`;
        status.textContent = "scoring all 512 tokens…";
        bars.innerHTML = top.map(([w, p]) => `<div class="na-row"><code></code><span class="na-bar"><i></i></span><span class="na-p">0.00</span></div>`).join("");
        [...bars.children].forEach((row, k) => { row.querySelector("code").textContent = show(top[k][0]); });
        await sleep(450);
        status.textContent = "the scores, shown as probabilities";
        const rows = [...bars.children];
        rows.forEach((r, k) => { r.querySelector("i").style.width = `${top[k][1] * 100}%`; r.querySelector(".na-p").textContent = top[k][1].toFixed(2); });
        await sleep(900);
        status.textContent = "pick the highest";
        rows[0].classList.add("win");
        await sleep(650);
        const w = top[0][0], tok = document.createElement("span"); tok.className = "na-new"; tok.textContent = w.trimStart();
        text.querySelector(".na-start")?.remove();
        text.querySelectorAll(".na-new").forEach(e => e.className = "na-old");
        if (w.startsWith(" ") && text.textContent) text.append(" ");
        text.append(tok);
        await sleep(700);
      }
      status.textContent = "and so on, one token at a time";
      await sleep(2600);
    }
  }
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting && !started) { started = true; o.disconnect(); play(); } }, { threshold: .3 }).observe(box);
}
}
