// Plays every diagram when it scrolls into view, building it up piece by piece in reading order,
// and replays it when it comes back. Each entry: the pieces to stagger, and how far apart they
// start (ms); long runs are squeezed so the whole diagram takes at most `max` ms.
{
const PARTS = [
  [".nums > div", 90, 900],
  [".toks > div", 110, 1400],
  [".heat i", 6, 1300],
  [".stack > div, .skey span", 160, 1200],
  [".kv .r", 200, 2400],
  [".flow3 .node, .flow3 .arrow, .flow3 .op, .flow3 .out", 220, 3000],
  [".layout > div", 160, 1000],
  [".forge2 .row:not(.head)", 700, 2200],
  [".dot2 .pair, .dot2 .step, .dot2 .arrow", 300, 2200],
  [".chain2 .pf, .chain2 .eq", 380, 2000],
  [".cells i", 20, 1600],
  [".pubs > div", 260, 1400],
];
for (const chart of document.querySelectorAll(".chart")) {
  if (chart.querySelector(".nextanim, .garden, .tflow, .attn, .zk")) continue;   // these animate themselves
  let any = false;
  for (const [sel, step, max] of PARTS) {
    const els = [...chart.querySelectorAll(sel)];
    if (!els.length) continue;
    any = true;
    const gap = Math.min(step, max / els.length);
    els.forEach((el, i) => el.style.setProperty("--d", `${Math.round(i * gap)}ms`));
  }
  if (!any) continue;
  chart.classList.add("anim");
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { chart.classList.remove("go"); void chart.offsetWidth; chart.classList.add("go"); }
    else chart.classList.remove("go");
  }, { threshold: .35 }).observe(chart);
}
}
