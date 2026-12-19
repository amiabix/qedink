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

function prompt(HERO) {
  const p = document.createElement("span"); p.className = "prompt"; p.textContent = HERO.prompt.trim(); $("line").append(p);
}

// Write the whole sentence once, invisibly, and reserve its height so the page below never moves or gets covered.
function reserve(HERO) {
  const line = $("line");
  line.style.minHeight = ""; line.style.visibility = "hidden"; line.innerHTML = "";
  prompt(HERO);
  let cur = null;
  for (const step of HERO.steps) {
    if (!cur || step.word.startsWith(" ")) { cur = word(step.word.trim(), "new"); cur.lastChild.textContent = "0.00"; }
    else cur.firstChild.textContent += step.word;
  }
  line.style.minHeight = `${line.offsetHeight}px`; line.innerHTML = ""; line.style.visibility = "";
}

async function play(HERO) {
  const cands = $("cands"), status = $("status"), proof = $("proof"), tick = document.querySelector(".hero-side .rule i");
  reserve(HERO);
  $("line").innerHTML = ""; $("line").classList.remove("proven", "proving"); proof.style.opacity = 0;
  prompt(HERO);
  let cur = null, p = 1;
  const total = HERO.steps.length;
  for (let i = 0; i < total; i++) {
    const step = HERO.steps[i];
    tick.style.left = `${(i / (total - 1)) * 100}%`;
    status.textContent = "RECORDED SCORES"; cands.innerHTML = "";
    await sleep(40);
    status.textContent = "TOP CANDIDATES";
    for (const [w, q] of step.top) {
      const d = document.createElement("div"); d.innerHTML = "<span></span><span></span>";
      d.firstChild.textContent = w.trim() || "␣"; d.lastChild.textContent = q.toFixed(2); cands.append(d); await sleep(6);
    }
    await sleep(50);
    cands.firstChild.classList.add("pick"); status.textContent = "GREEDY PICK";
    await sleep(40);
    if (!cur || step.word.startsWith(" ")) { cur = word(step.word.trim(), "new"); p = 1; }
    else cur.firstChild.textContent += step.word;
    p *= step.top[0][1];
    cur.lastChild.textContent = p.toFixed(2);
    await sleep(80);
  }
  // This sentence was proven; show it the way zkStories does: marching green dashes, then solid.
  status.textContent = "RECORDED PROOF";
  $("line").classList.add("proving");
  await sleep(2600);
  $("line").classList.remove("proving");
  status.textContent = "SENTENCE COMPLETE";
  $("line").classList.add("proven");
  await sleep(3200);
  play(HERO);
}
addEventListener("resize", () => { if ($("line").classList.contains("proven")) $("line").style.minHeight = ""; });
fetch(new URL("hero.json", document.currentScript.src))
  .then(response => {
    if (!response.ok) throw new Error("Replay unavailable");
    return response.json();
  })
  .then(play)
  .catch(() => { $("status").textContent = "Replay unavailable"; });
