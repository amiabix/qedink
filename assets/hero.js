// stories15M writing the Pip sentence: for each token, show the candidates it scored (real
// probabilities from the proven BF16 model), pick the top one, and write it. Tokens that continue
// a word ("P" + "ip") join it, and the word shows the product of its tokens' probabilities.
const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));

function word(text, cls) {
  const w = document.createElement("span"); w.className = `tok ${cls}`;
  const t = document.createElement("span"); t.textContent = text; w.append(t, document.createElement("small"));
  $("line").append(w); return w;
}

async function play(HERO) {
  const cands = $("cands"), status = $("status"), proof = $("proof"), tick = document.querySelector(".hero-side .rule i");
  $("line").innerHTML = ""; $("line").classList.remove("proven", "proving"); proof.style.opacity = 0;
  for (const w of HERO.prompt.trim().split(" ")) word(w, "user");
  let cur = null, p = 1;
  const total = HERO.steps.length;
  for (let i = 0; i < total; i++) {
    const step = HERO.steps[i];
    tick.style.left = `${(i / (total - 1)) * 100}%`;
    status.textContent = "RECORDED SCORES"; cands.innerHTML = "";
    await sleep(70);
    status.textContent = "TOP CANDIDATES";
    for (const [w, q] of step.top) {
      const d = document.createElement("div"); d.innerHTML = "<span></span><span></span>";
      d.firstChild.textContent = w.trim() || "␣"; d.lastChild.textContent = q.toFixed(2); cands.append(d); await sleep(12);
    }
    await sleep(90);
    cands.firstChild.classList.add("pick"); status.textContent = "GREEDY PICK";
    await sleep(70);
    if (!cur || step.word.startsWith(" ")) { cur = word(step.word.trim(), "new"); p = 1; }
    else cur.firstChild.textContent += step.word;
    p *= step.top[0][1];
    cur.lastChild.textContent = p.toFixed(2);
    await sleep(170);
  }
  // This sentence was proven; show it the way zkStories does: marching green dashes, then solid.
  cands.innerHTML = ""; status.textContent = "PROVING";
  $("line").classList.add("proving");
  await sleep(2600);
  $("line").classList.remove("proving");
  status.textContent = "PROVEN";
  $("line").classList.add("proven");
  await sleep(3200);
  play(HERO);
}
fetch(new URL("hero.json", document.currentScript.src))
  .then(response => {
    if (!response.ok) throw new Error("Replay unavailable");
    return response.json();
  })
  .then(play)
  .catch(() => { $("status").textContent = "Replay unavailable"; });
